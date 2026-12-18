"""Build the offline hourly inventory reconciliation dataset from the Seoul DuckDB."""
import argparse
import base64
import csv
import gzip
import json
from pathlib import Path
import struct
import tempfile

import duckdb

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("database", type=Path)
args = parser.parse_args()
out = Path(__file__).resolve().parent
data = out / "data"
data.mkdir(exist_ok=True)
db = duckdb.connect(str(args.database), read_only=True)
spill = tempfile.TemporaryDirectory(prefix="pulse-balance-")
db.execute("SET threads=5; SET memory_limit='2GB'")
db.execute("SET temp_directory=?", [spill.name])
db.execute("""
CREATE TEMP TABLE snapshots AS
SELECT station_number, observation_date + hour*INTERVAL '1 hour' AS ts,
       min(available_bikes) AS bikes, count(*) AS rows
FROM d04_hourly_inventory
WHERE observation_date >= DATE '2025-01-01' AND observation_date < DATE '2026-01-01'
  AND station_number IS NOT NULL AND hour BETWEEN 0 AND 23
GROUP BY 1,2;
CREATE TEMP TABLE stations AS
WITH latest AS (
  SELECT station_number,station_name,district FROM d03_bike_station_snapshots
  QUALIFY row_number() OVER (PARTITION BY station_number ORDER BY reference_date DESC)=1
), names AS (
  SELECT station_number,mode(station_name) AS name FROM d04_hourly_inventory
  GROUP BY 1
)
SELECT (row_number() OVER (ORDER BY s.station_number)-1)::INTEGER AS i,
       s.station_number,coalesce(m.station_name,n.name,s.station_number) AS name,m.district
FROM (SELECT DISTINCT station_number FROM snapshots) s
LEFT JOIN latest m USING(station_number) LEFT JOIN names n USING(station_number)
ORDER BY i;
""")
print("Station catalog built.", flush=True)
quality=db.execute("""
SELECT count(*),count_if(rows<>1),count_if(rows=1 AND (bikes<0 OR bikes IS NULL)),
count(DISTINCT date_diff('hour', TIMESTAMP '2025-01-01', ts))
FROM snapshots
""").fetchone()
assert db.execute("""SELECT count(*)=count(DISTINCT (station_id,rental_hour))
FROM d09_hourly_station_trips""").fetchone()[0]
db.execute("""
CREATE TEMP TABLE aligned AS
WITH timed AS (
 SELECT station_number,ts,bikes,rows,
        lead(ts) OVER w AS end_ts,lead(bikes) OVER w AS end_bikes,lead(rows) OVER w AS end_rows
 FROM snapshots WINDOW w AS (PARTITION BY station_number ORDER BY ts)
)
SELECT s.i, t.ts, date_diff('hour',TIMESTAMP '2025-01-01',t.ts)::INTEGER AS slot,
       month(t.ts) AS month, t.bikes AS start_bikes,t.end_bikes,
       t.end_bikes-t.bikes AS stock_change,
       coalesce(r.hourly_rental_count,0)::INTEGER AS rents,
       coalesce(r.hourly_return_count,0)::INTEGER AS returns,
       t.end_bikes-t.bikes-returns+rents AS residual
FROM timed t JOIN stations s USING(station_number)
LEFT JOIN d09_hourly_station_trips r ON r.station_id=t.station_number AND r.rental_hour=t.ts
WHERE t.rows=1 AND t.end_rows=1 AND t.bikes>=0 AND t.end_bikes>=0
AND t.end_ts=t.ts+INTERVAL '1 hour'
""")
print("Valid consecutive hours aligned.",flush=True)
catalog=db.execute("SELECT * EXCLUDE(i) FROM stations ORDER BY i").fetchall()
def summaries(keys):
    return db.execute(f"""
    SELECT {keys},count(*) AS compared,count_if(residual<>0) AS different,
    count_if(residual>0) AS positive_hours,count_if(residual<0) AS negative_hours,
    sum(greatest(residual,0))::BIGINT AS added,sum(greatest(-residual,0))::BIGINT AS removed,
    count_if(abs(residual)>=5) AS five,count_if(abs(residual)>=10) AS ten
    FROM aligned GROUP BY {keys} ORDER BY {keys}
    """).fetchall()
city=summaries("month")
station=summaries("i,month")
week=summaries("isodow(ts),hour(ts)")
daily_thresholds = (1, 2, 3, 5, 10, 20, 50)
daily_counts = ",\n       ".join(
    f"count_if(greatest(extra, missing)>={threshold}), "
    f"count_if(extra>={threshold}), count_if(missing>={threshold})"
    for threshold in daily_thresholds
)
daily = db.execute(f"""
WITH station_days AS (
  SELECT ts::DATE AS day, i,
         max(residual) AS extra, max(-residual) AS missing
  FROM aligned GROUP BY 1,2
), totals AS (
  SELECT day, count(*) AS compared, [{daily_counts}] AS counts
  FROM station_days GROUP BY day
)
SELECT strftime(calendar.day, '%Y-%m-%d'), coalesce(compared,0),
       counts
FROM generate_series(DATE '2025-01-01', DATE '2025-12-31', INTERVAL '1 day') AS calendar(day)
LEFT JOIN totals ON totals.day=calendar.day
ORDER BY calendar.day
""").fetchall()
assert len(daily)==365
assert sum(r[1] for r in city)==sum(r[2] for r in station)==sum(r[2] for r in week)
assert sum(r[2] for r in city)==sum(r[3] for r in station)
print("City monthly",city,flush=True)

# Sparse details hold only differences; the monthly counters retain matched hours.
# A shard has a uint32 row count for each station, then rows of five uint16 values.
size=48
with tempfile.TemporaryDirectory() as folder:
    temp=Path(folder)/"discrepancies.csv"
    db.execute("""COPY (SELECT i,slot,start_bikes,end_bikes,rents,returns FROM aligned
                        WHERE residual<>0 ORDER BY i,slot) TO ? (HEADER false)""",[str(temp)])
    written=0
    with temp.open() as file:
        entries=iter(csv.reader(file))
        current=next(entries,None)
        for base in range(0,len(catalog),size):
            payload=bytearray()
            for i in range(base,min(base+size,len(catalog))):
                offset=len(payload)
                payload.extend(struct.pack("<I",0))
                count=0
                while current is not None and int(current[0])==i:
                    values=tuple(map(int,current[1:]))
                    payload.extend(struct.pack("<5H",*values))
                    current=next(entries,None)
                    count+=1
                struct.pack_into("<I",payload,offset,count)
                written+=count
            encoded=base64.b64encode(gzip.compress(payload,compresslevel=5,mtime=0)).decode()
            shard=base//size
            (data/f"{shard}.js").write_text(f'window.registerBalanceShard({shard},"{encoded}");\n')
        assert current is None and written==sum(r[2] for r in city)
payload={"stations":catalog,"city":city,"stationMonths":station,"week":week,"daily":daily,
         "dailyThresholds":daily_thresholds,"quality":quality,"shardSize":size}
(out/"summary.js").write_text("window.pulseBalance="+json.dumps(payload,ensure_ascii=False,separators=(",",":"))+";\n")
print(f"{len(catalog)} stations and {written:,} nonzero residual records exported.",flush=True)

db.close()
spill.cleanup()
