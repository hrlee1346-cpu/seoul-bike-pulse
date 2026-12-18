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
