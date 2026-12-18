"""Build the local dashboard reconciliation pack. Standard library only."""
import csv, json, re, runpy, struct, zipfile
from datetime import date, timedelta
from pathlib import Path

base=Path(__file__).resolve().parent
ctx=runpy.run_path(str(base/'check-v21.py'))
data,html=ctx['data'],ctx['html']
dest=base.parent/'docs'/'processed'
dest.mkdir(exist_ok=True)
def save(name,header,rows):
    with (dest/(name+'.csv')).open('w',encoding='utf-8-sig',newline='') as f:
        w=csv.writer(f,lineterminator='\n')
        w.writerow(header.split('|'))
        w.writerows(rows)

def embedded(label):
    table=html.split('<caption>'+label+'</caption>')[1].split('</tbody>')[0]
    return [[int(v.replace(',','')) for v in re.findall(r'<td>([0-9,]+)</td>',r)] for r in table.split('<tbody>')[1].split('</tr>')[:-1]]

def agg(rows):
    v=list(map(sum,zip(*rows)))
    return [v[4],v[0],v[1],round(v[1]*100/v[0],4),v[2],v[15],v[16],v[13],v[13]-v[12]]
area,payload,*_=data('overviewData')['areas'][0]
h=list(struct.iter_unpack('<17I',ctx['unpack'](payload)))
assert area=='서울 전체' and len(h)==8760
dates=[date(2025,1,1)+timedelta(days=i//24) for i in range(len(h))]
cols='대여 건|재고 관측 회|0대 회|0대율 %|장기 0대 회|후속 관측 회|회복 회|500m 판정 회|대체 불가 회'
monthly=embedded('공개파일 수집 범위')
tickets=embedded('월–금 · 11개월 시간대별 이용')
assert len(monthly)==12 and len(tickets)==24
slide=[170,158,288,363,386,402,354,356,399,341,319,197]
m=[]
for month,(days,passes,original) in enumerate(monthly,1):
    v=agg([r for d,r in zip(dates,h) if d.month==month])
    assert v[0]==original
    m.append([month,*v,passes,passes-original,days,slide[month-1],round(original/10000),round(original/10000)-slide[month-1]])
save('months','월|'+cols+'|이용정보 건|이용정보-D01 건|시간대 파일 일수|발표 만 건|채택 만 건|표시 차이 만 건',m)
hour=[]
for i,(regular,other) in enumerate(tickets):
    full=agg([r for d,r in zip(dates[i::24],h[i::24]) if d.weekday()<5])
    same=sum(r[4] for d,r in zip(dates[i::24],h[i::24]) if d.weekday()<5 and d.month!=2)
    hour.append([i,*full,same,regular,other,regular+other,round(100*regular/(regular+other),4),regular+other-same])
save('weekdays','시|'+cols+'|D01 2월 제외 건|정기권 11개월 건|기타 11개월 건|전체 이용권 11개월 건|정기권 %|같은 기간 이용권-D01 건',hour)
inv=data('pulseManifest')['inventory']
counts={r['id']:r['rentals'] for r in inv['audit']['cases']}
st=[[r[0],r[1],r[5],counts[r[0]]] for r in inv['stations'] if r[6]=='2025-12-31' and r[5]>0 and r[0] in counts]
assert len(st)==len(set(r[0] for r in st))==2799
st.sort(key=lambda r:(r[3]/r[2],r[0]))
def segment(i):
    return '하위 20%' if i<560 else '중간 70%' if i<2520 else '상위 10%'
save('stations','대여소 번호|대여소명|칸|대여 건|칸당 일평균|오름차순 순번|집단',[[*r,round(r[3]/r[2]/365,6),i+1,segment(i)] for i,r in enumerate(st)])
groups=[]
for a,b in [(0,560),(560,2520),(2520,2799)]:
    slots=sum(r[2] for r in st[a:b])
    rides=sum(r[3] for r in st[a:b])
    groups.append([segment(a),b-a,slots,rides,round(slots/33780*100,4),round(rides/37118915*100,4),round(rides/slots/365,4)])
save('capacity','칸당 대여 순|대여소 수|칸|대여 건|칸 비중 %|연말 표본 대여 비중 %|칸당 일평균',groups)
assert [r[2] for r in groups]==[6712,24191,2877] and sum(r[3] for r in groups)==37118915
assert sum(r[1] for r in m)==37372654 and sum(r[10] for r in m)==37373054
assert [hour[i][1] for i in [8,18]]==[2655748,3017813]
assert sum(r[9] for r in m)==476919 and sum(r[8] for r in m)==1906365
# Report p26: values in KRW 100 million. Do not round intermediate savings.
labor=1058000*.5*4000*.6/1e8
vehicle=1058000*.5*2000*.6/1e8
weather=(117-labor)*.125*.5
point=1149000*150/1e8
fee=415000*.5*167/1e8
net=labor+vehicle+weather-point-.75+fee
extra=5.4-1.2-1.8-1.42
assert round(net,2)==23.44 and round(net+extra,1)==24.4
save('effects','구분|금액 억 원|계산 근거|출처',[
 ['재배치 인건비',round(labor,6),'105.8만 × 50% × 4000원 × 60%','보고서 26쪽'],
 ['차량비',round(vehicle,6),'105.8만 × 50% × 2000원 × 60%','보고서 26쪽'],
 ['날씨 조정',round(weather,6),'(117억 − 재배치 인건비) × 12.5% × 50%','보고서 26쪽'],
 ['포인트',round(-point,6),'114.9만 × 150원 차감','보고서 26쪽'],
 ['앱 운영',-.75,'5억 × 15% 차감','보고서 26쪽'],
 ['운영비 절감 소계',round(net-fee,6),'위 다섯 항목 합계','보고서 26쪽'],
 ['추가 요금',round(fee,6),'41.5만 × 50% × 167원','보고서 26쪽'],
 ['기본 순개선',round(net,6),'운영비 절감 + 추가 요금','보고서 26쪽'],
 ['기업권 확대 순증',round(extra,6),'5.4 − 1.2 − 1.8 − 1.42','보고서 28쪽 및 부록 B'],
 ['확대 시 합계',round(net+extra,6),'기본 순개선 + 기업권 순증. 동시 실현 가정','발표 25쪽 범위']])
print('D01 / 정기권 / 기타 / 합계 / 정기권 비중 / 차이',hour[8][-6:],hour[18][-6:],groups,net)
decisions=[line.split('\t') for line in (base/'decisions.tsv').read_text().splitlines()]
assert all(len(r)==6 for r in decisions)
save('decisions','|'.join(decisions[0]),decisions[1:])
with zipfile.ZipFile(dest.parent/'seoul-bike-2025.zip','w',zipfile.ZIP_DEFLATED) as z:
    for file in sorted(dest.glob('*.csv'))+[dest.parent/'report-v21-data.csv',dest/'README.md']:
        z.write(file,file.name)
# Publish a file:// compatible, searchable comparison without fetching local CSV.
from html import escape
style=(dest.parent/'report-v21.html').read_text().split('<style>')[1].split('</style>')[0]
def render_row(row,tag):
    return '<tr>'+''.join(f'<{tag}>{escape(x)}</{tag}>' for x in row)+'</tr>'
rows=''.join(render_row(r,'td') for r in decisions[1:])
page="""<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>발표자료 · 최종보고서 · 대시보드 | 2025년 기준값</title><style>"""+style+"""
body{max-width:1460px}th:first-child{width:7%}th:nth-child(2){width:11%}th:last-child{width:29%}td:nth-child(5){color:#00479d;font-weight:bold;background:#f4f9ff}td,th{padding:12px 9px}input{padding:9px;border:1px solid #b0c7df;border-radius:5px;font-size:16px}nav{justify-content:flex-start;gap:16px}header{margin:20px 0}
@media(max-width:850px){table,tbody,tr,td{display:block;width:100%}thead{display:none}tr{padding:12px;border-bottom:2px solid #dee7f1}td{border:none}td:nth-child(1):before{content:"발표 쪽　"}td:nth-child(2):before{content:"지표　"}td:nth-child(3):before{content:"발표자료　"}td:nth-child(4):before{content:"최종보고서　"}td:nth-child(5):before{content:"채택　"}}
</style><nav><a href="../index.html#view=briefing&page=A1">← A1 연간 요약</a><a href="report-v21.html">보고서 상세 대조 52항목 →</a><a href="seoul-bike-2025.zip" download>가공 결과 전체 다운로드 ↓</a></nav>
<h1>2025년 따릉이 수치 기준표</h1><p>발표자료 30쪽 · 최종보고서 v2.1 34쪽 · 대시보드 집계</p>
<aside><b>대여량은 대여 이력, 이용권 비중은 이용정보, 사업 효과는 보고서 기본안을 사용합니다.</b>
<p>2월 대여는 162만 9,474건입니다. 강수일 대여는 전체 비교에서 31.5%, 보고서의 평일 비교에서 약 30% 적습니다. 기본안은 연 23.44억 원의 적자 개선을 예상하며 기업권 확대를 포함하면 약 24.4억 원입니다. 실제 절감액은 시범 운영 후 확인합니다.</p></aside>
<nav>"""+''.join(f'<a href="{url}" download>{name} ↓</a>' for url,name in [('processed/README.md','가공 방법'),('processed/decisions.csv','대조표'),('processed/months.csv','월별'),('processed/weekdays.csv','평일 시간대'),('processed/stations.csv','대여소'),('processed/capacity.csv','거치대 집단'),('report-v21-data.csv','지역 KPI'),('processed/effects.csv','비용 산식')])+"""</nav>
<header><label>항목 검색　<input type="search" placeholder="강수, 대여, 기업권 등"></label><b id="count" aria-live="polite"></b></header>
<table><thead>"""+render_row(decisions[0],'th')+'</thead><tbody>'+rows+"""</tbody></table>
<script>
const search=document.querySelector('input'), rows=[...document.querySelectorAll('tbody tr')];
function filter(){for(const r of rows)r.hidden=!r.textContent.toLowerCase().includes(search.value.toLowerCase().trim());document.querySelector('#count').textContent=rows.filter(r=>!r.hidden).length+' / '+rows.length+'개 항목'}
search.oninput=filter;filter()
</script></html>"""
(dest.parent/'align-2025.html').write_text(page)
