"""Recompute v2.1 comparison rows from the dashboard's embedded 2025 aggregates."""
import base64
import csv
import gzip
import json
import struct
from pathlib import Path

root = Path(__file__).resolve().parents[1]
html = (root / 'index.html').read_text()
def data(key):
    return json.JSONDecoder().raw_decode(html.split(f'id="{key}"')[1].split('>', 1)[1])[0]

def unpack(value):
    return gzip.decompress(base64.b64decode(value))

def percent(n, d):
    return round(100*n/d, 4) if d else None

def weekday(t):
    return (t//24 + 2) % 7 < 5

def rush(t):
    return weekday(t) and t % 24 in (7, 8, 9, 17, 18, 19)

def output(scope, name, hours, evening=None):
    total = lambda i: sum(r[i] for r in hours)
    peak = [r for t, r in enumerate(hours) if rush(t)]
    full = sum(r[0] for r in peak)
    empty = sum(r[1] for r in peak)
    long = sum(r[2] for r in peak)
    loss = sum(r[1]*r[4]/(r[0]-r[1]) for r in hours if r[0]>r[1])*.75/365
    values=[scope,name,total(4),full,empty,percent(empty,full),percent(empty-long,full-long),
            round(loss,2),percent(total(15)-total(16),total(15)),percent(total(13)-total(12),total(13)),
            percent(total(1),total(0)),total(2)]
    return values+(evening or ['', '', ''])

records=[]
for area, encoded, *_ in data('overviewData')['areas']:
    hours=list(struct.iter_unpack('<17I',unpack(encoded)))
    records.append(output('서울' if not records else '자치구',area,hours))
    if area=='서울 전체':
        assert sum(r[4] for r in hours)==37372654
        print('08/18', [sum(r[4] for t,r in enumerate(hours) if weekday(t) and t%24==h) for h in (8,18)])
        print('10시',percent(sum(r[1] for r in hours[10::24]),sum(r[0] for r in hours[10::24])))
d=data('hubData')
N=8760
for hub,_,_,_,_,stations in d['hubs']:
    hours=[[0]*17 for _ in range(N)]
    z=obs=alt=known=follow=recover=0
    for code,dist in stations:
        if dist>500: continue
        buf=unpack(d['stations'][code][4])
        stock=struct.unpack_from('<8760H',buf)
        rentals=struct.unpack_from('<8760H',buf,2*N)
        flags=buf[18*N:19*N]
        access=buf[19*N:]
        for t,a in enumerate(hours):
            a[4]+=rentals[t]
            if stock[t]==65535: continue
            a[0]+=1
            night=weekday(t) and 18<=t%24<=20
            if stock[t]:
                obs+=night
                continue
            a[1]+=1
            a[2]+=flags[t]&1
            next_ok=t<N-1 and stock[t+1]!=65535
            if t and 0<stock[t-1]<65535 and next_ok:
                a[15]+=1
                a[16]+=stock[t+1]>0
            if flags[t]&1:continue
            if access[t]&8:
                a[13]+=1
                a[12]+=bool(access[t]&4)
                if night:
                    known+=1
                    alt+=bool(access[t]&4)
            if night:
                obs+=1
                z+=1
                if next_ok:
                    follow+=1
                    recover+=stock[t+1]>0
    records.append(output('역권 500m',hub,hours,[percent(z,obs),percent(alt,known),percent(recover,follow)]))
with (root/'docs/report-v21-data.csv').open('w',encoding='utf-8-sig',newline='') as f:
    w=csv.writer(f,lineterminator='\n')
    w.writerow(['단위','지역','연 대여','피크 관측','피크 0대','K1 %','장기 0대 제외 K1 %','K2 근사 건/일','K3 %','K4 %','전체 0대율 %','장기 0대 관측','AX 평일 18~20시 0대율 %','AX 저녁 대체 가능 %','AX 저녁 다음 정시 회복 %'])
    w.writerows(records)
print('K4 > 서울', [r[1] for r in records if r[0]=='역권 500m' and r[9]>records[0][9]])

# Regression checks for fixed dashboard cards. Keep populations separate.
overview=data('overviewData')
rows=list(struct.iter_unpack('<17I',unpack(overview['areas'][0][1])))
assert len(rows)==len(overview['weather'])==8760
assert sum(r[0]==0 for r in rows)==54
assert max(sum(r[4] for r in rows[i:i+24]) for i in range(0,8760,24))==176009
assert [sum(r[i] for r in rows) for i in (0,1,2,13,12)]==[24188026,2585440,646393,1906365,1429446]
assert records[0][5:10]==[10.6125,8.2059,9338.69,58.7313,25.0172]
inventory=data('pulseManifest')['inventory']
audit={r['id']:r for r in inventory['audit']['cases']}
dec=[audit[s[0]] for s in inventory['stations'] if s[6]=='2025-12-31' and s[5] and s[0] in audit]
def valid(r):
    return r['observed']>=.9*8760 and r['observed']>r['long']
def empty_rate(group):
    return sum(r['zero']-r['long'] for r in group)/sum(r['observed']-r['long'] for r in group)
benchmark=empty_rate(list(filter(valid,dec)))
low=sorted(dec,key=lambda r:(-r['rentals'],r['id']))[-560:]
eligible=list(filter(valid,low))
assert (len(dec),len(eligible),sum(empty_rate([r])>benchmark for r in eligible))==(2799,505,284)
for direction in overview['hourlyMoves']['서울 전체'][:2]:
    bins=list(map(sum,zip(*(v for day in direction for v in day))))
    assert sum(bins)==1708708
    assert sum(bins[d*5+g] for d in range(1,6) for g in (0,1))==252116
od=root/'pulse-f01'
meta=json.loads((od/'meta.js').read_text().split('=',1)[1].strip(';\n'))
pairs=unpack((od/'index.js').read_text().split('"')[3])
station_ids={s[0]:k for k,s in enumerate(meta['stations'])}
od_rows=struct.iter_unpack('<8I',pairs[:32*meta['summary'][0]])
i,j,ab,ba,forward,reverse,*_=next(r for r in od_rows if r[:2]==(station_ids['4543'],station_ids['781']))
assert (meta['stations'][i][0],meta['stations'][j][0],ab,ba,max(forward,reverse))==('4543','781',13040,16943,12484)
def p90(day):
    return list(map(sum,zip(*inventory['ranks'][day]['screened']['90'])))
wd,we=p90('wd'),p90('we')
assert (wd[0],wd[1],wd[3])==(17108372,2683114,6208183)
# Pooling all days re-fits P90, so only observed counts are additive.
assert (we[0],we[1],we[3])==(6868974,811032,1456730)
assert wd[6]+we[6]==sum(r[0] for r in rows)
print('Dashboard reference totals verified')
