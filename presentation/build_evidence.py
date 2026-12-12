"""Refresh the presentation evidence section from the local 2025 DuckDB."""
from argparse import ArgumentParser
from html import escape
from pathlib import Path
import math
import re
import duckdb

parser = ArgumentParser(description=__doc__)
parser.add_argument('database', type=Path)
args = parser.parse_args()
page = Path(__file__).resolve().parents[1] / 'index.html'
db = duckdb.connect(str(args.database), read_only=True)

def query(sql):
    return db.execute(sql).fetchall()

def one(sql):
    return query(sql)[0]

def n(value):
    return f'{value:,}'

def pct(part, whole):
    return f'{100 * part / whole:.2f}%'

def link(fragment, label):
    return f'<a href="#{escape(fragment, quote=True)}">{escape(label)}</a>'

def table(caption, headings, rows):
    heads = ''.join(f'<th scope="col">{escape(v)}</th>' for v in headings)
    body = ''.join('<tr>' + f'<th scope="row">{escape(str(row[0]))}</th>'
                   + ''.join(f'<td>{escape(str(cell))}</td>' for cell in row[1:]) + '</tr>'
                   for row in rows)
    return f'<div class="presentation-table" role="region" aria-label="{escape(caption)}" tabindex="0"><table><caption>{escape(caption)}</caption><thead><tr>{heads}</tr></thead><tbody>{body}</tbody></table></div>'

def block(topic, headline, slide, extra, content):
    return (f'<section class="panel presentation-block" id="presentation-{topic}">'
            f'<header><div><p class="small">{slide}쪽</p><h2>{headline}</h2></div>{extra}</header>{content}</section>')

def bars(rows, maximum, decimals=0, unit=''):
    return '<ol class="presentation-bars">' + ''.join(
        f'<li><span>{escape(str(label))}</span><span class="presentation-track" aria-hidden="true"><i style="width:{100 * value / maximum:.4f}%"></i></span><strong>{value:,.{decimals}f}{unit}</strong></li>'
        for label,value in rows) + '</ol>'

def hourly_chart(rows):
    maximum = math.ceil(max(max(a,b) for _,a,b in rows)/500000)*500000
    labels = ''.join(f'<span style="grid-column:{hour+1}">{hour:02d}</span>' for hour in range(0,24,3))
    elements = []
    for hour, regular, other in rows:
        desc = f'{hour:02d}시 · 정기권 {n(regular)}건 · 기타 {n(other)}건'
        elements.append(f'<div class="presentation-hour" title="{desc}" aria-label="{desc}" role="img"><i style="height:{100*regular/maximum:.4f}%"></i><i style="height:{100*other/maximum:.4f}%"></i></div>')
    ticks = ''.join(f'<span>{i * maximum / 40000:g}</span>' for i in range(4,-1,-1))
    return ('<div class="presentation-hourly" role="group" aria-label="월요일부터 금요일까지 시간대별 권종 이용 합계">'
            f'<div class="presentation-axis" aria-hidden="true">{ticks}</div><div class="presentation-plot">{"".join(elements)}</div>'
            f'<div class="presentation-ticks" aria-hidden="true">{labels}</div></div>')

rentals, observed, zeros = one('SELECT sum(rentals),sum(observed),sum(zero_observations) FROM presentation.monthly_actual')
month = query('SELECT m,rentals,observed,zero_observations FROM presentation.monthly_actual ORDER BY m')
assert (rentals,observed,zeros)==(37372654,24188026,2585440) and len(month)==12
peak = max(month,key=lambda r:r[3]/r[2])
near_count, near_one, near_three, near_five, near_avg, near_within = one('FROM presentation.station_neighborhood_summary')
near_bins = query("""SELECT CASE WHEN nearest_straight_m>700 THEN 800 ELSE greatest(100,ceil(nearest_straight_m/100)*100)::INT END AS upper,count(*) FROM presentation.station_neighborhood GROUP BY 1 ORDER BY 1""")
racks = query('SELECT intensity_decile,stations,racks,departures,mean_station_trips_per_rack_day,rack_share_pct,trip_share_pct FROM presentation.rack_use_intensity_summary ORDER BY 1')
assert near_count==2799 and near_one==2790 and len(racks)==10
assert [x[1] for x in near_bins[:6]]==[704,979,667,308,89,36]
assert round(racks[-1][4]/racks[0][4])==22
passes, _, pass_share = one("SELECT rentals,months,share_pct FROM presentation.annual_pass_use WHERE pass_type='정기권'")
pass_all, months = one('SELECT sum(rentals),count(DISTINCT month_date) FROM presentation.monthly_pass_use')
hours = query("""SELECT hour,sum(CASE WHEN pass_type='정기권' THEN rentals ELSE 0 END),
 sum(CASE WHEN pass_type<>'정기권' THEN rentals ELSE 0 END)
 FROM presentation.hourly_pass_use WHERE weekday_iso<=5 GROUP BY 1 ORDER BY 1""")
days, workdays = one('SELECT count(DISTINCT service_date),count(DISTINCT service_date) FILTER (WHERE weekday_iso<=5) FROM presentation.hourly_pass_use')
assert len(hours)==24 and days==337 and months==12 and workdays==241
assert passes == 31168924 and hours[8][1:]==(2377618,145086) and hours[18][1:]==(2509686,371436)
cover = query('SELECT month,loaded_days,monthly_file_rentals,daily_file_rentals,d01_rentals FROM presentation.pass_source_comparison ORDER BY month')
access = query('SELECT radius_m,all_zero_observations,available,unavailable,unknown,prolonged_zero FROM presentation.published_access_audit ORDER BY radius_m')
assert all(a+b+c+d==total for _,total,a,b,c,d in access)
_, total_500, available_500, unavailable_500, _, long_500 = access[1]
case = one("""SELECT available_bikes,hourly_rental_count,hourly_return_count,rack_capacity
FROM presentation.sindorim_case_actual WHERE hour=8 ORDER BY reference_date LIMIT 1""")
assert case==(58,12,39,15)
weather_days, wet, comparison = one("""WITH w AS (
 SELECT *,coalesce(reported_precip_mm>0,false) OR coalesce(peak_new_snow_cm>0,false) AS wet
 FROM presentation.daily_weather_actual)
 SELECT count(*) FILTER(WHERE wet),avg(rentals) FILTER(WHERE wet),avg(rentals) FILTER(WHERE NOT wet) FROM w""")
displayed_cost = one('SELECT computed FROM presentation.scenario_arithmetic_audit WHERE slide=17')[0]
cases = [
 ('4·22', '확인', '연 대여 3,737만, 0대율 10.69%, 9월 12.66%', f'{n(rentals)}건, {pct(zeros,observed)}, {peak[0]}월 {pct(peak[3],peak[2])}'),
 ('6', '모형 원표 필요', '못 탐 339만, 넘침 349만, 출퇴근 45%, 220곳에 35%', '기존 화면의 정시 재고 관측과 별도로 91일 모형의 시간·대여소별 출력을 확인해야 함'),
 ('7', '분모 명시', '근접 평균 188m, 700m 내 99.7%', f'700m 내 후보가 있는 {n(near_one)}곳 평균 {near_within:.1f}m, 전체 {n(near_count)}곳 평균 {near_avg:.1f}m'),
 ('8', '일부 확인', '칸당 이용 22배, 상위 10% 넘침 39%', '칸당 대여량 기준 분위로 22배 재현. 넘침 39%는 동일 모형의 대여소별 출력 필요'),
 ('9', '원천 차이', '2월 158만, 악천후 97일·감소 40%·467만', f'2월 D01 {n(cover[1][4])}건, 월별 {n(cover[1][2])}건, 일별 {n(cover[1][3])}건. 악천후 분류·추정식 필요'),
 ('10·18', '일부 확인', '연간 정기권 83%, 월–금 08시 94%, 08시 243만·18시 256만', f'연간 {pass_share:.2f}%. 비교 가능한 11개월에서 08시 {pct(hours[8][1],sum(hours[8][1:]))}, 08시 {n(hours[8][1])}건·18시 {n(hours[18][1])}건. 2월 시간대 미확보'),
 ('13', '관측·가정 구분', '신도림역 3번출구 시작 15대, 27대 넘침', f'08시 정시 {case[0]}대·대여 {case[1]}건·반납 {case[2]}건. 시작 {case[3]}대와 넘침 27대는 발표 모형의 조건·산출값'),
 ('14~15', '모형 원표 필요', '참여 35%·재배치 효과, 거치대 이전 효과', '참여율·이동 거리·추천 후보·배치별 결과 파일을 확보해 동일 조건으로 재현'),
 ('16~21', '가정·재검산', '절감 23.4억, LG 92%·44%, 관리형이 셔틀의 절반 이하', f'17쪽 표시 항목 합계 {displayed_cost:.1f}억. 18쪽 예시의 기본형 30%, 관리형 54%. LG 정류장 원표 필요'),
 ('23', '분모 명시', '300m 31.3%, 500m 55.3%, 대체 없음 25.0%', f'500m 없음은 전체 0대 중 {pct(unavailable_500,total_500)}, 단기 판정 가능 중 {pct(unavailable_500,available_500+unavailable_500)}. 장기 0대 비중 {pct(long_500,total_500)}'),
 ('24~30', '가정·재검산', '매일 자동 갱신, 연 순개선 24.4억과 5.4개월', '2025년 고정 집계. 실제 운영 갱신·비용 절감은 시범 자료 필요. 모형 입력 기준 단순 회수 5.41개월. 회당 290→234원은 연도·대여 건수 분모가 필요'),
]

access_rows = [(f'{radius}m', f'{n(available)} / {n(total)} · {pct(available,total)}',
                f'{n(unavailable)} / {n(total)} · {pct(unavailable,total)}',
                f'{n(unavailable)} / {n(available+unavailable)} · {pct(unavailable,available+unavailable)}',
                n(unknown), n(prolonged)) for radius,total,available,unavailable,unknown,prolonged in access]

def monthly_chart():
    return bars([(f'{m}월',r/10000) for m,r,_,_ in month], max(r for _,r,_,_ in month)/10000, 1, '만')

def stock_probe():
    return table('신도림역 3번출구 · 2025년 7월 10일 08시', ['자료','대수·건수'], [
        ('정시 가용자전거',f'{case[0]}대'),('08시~09시 전 대여',f'{case[1]}건'),
        ('08시~09시 전 반납',f'{case[2]}건'),('등록 거치대',f'{case[3]}칸'),
        ('발표 모형의 시작 재고와 넘침','15대 시작 가정 · 27대 산출')])

heat = query("""SELECT weekday_iso,hour,observed,zero_observed
FROM presentation.observed_inventory_week_hour ORDER BY 1,2""")
assert len(heat)==168 and sum(row[2] for row in heat)==observed and sum(row[3] for row in heat)==zeros
highest = max(v[3]/v[2] for v in heat)
heat_rows = []
for offset, name in enumerate('월화수목금토일'):
    cells = []
    for _,h,den,num in heat[offset*24:(offset+1)*24]:
        rate = num/den
        label = f'{name} {h:02d}시 · {pct(num,den)} · {n(num)}/{n(den)}회'
        level = round(5*rate/highest)
        cells.append(f'<td class="tone-{level}" title="{label}">{pct(num,den).removesuffix("%")}</td>')
    heat_rows.append(f'<tr><th scope="row">{name}</th>{"".join(cells)}</tr>')
heat_head = ''.join(f'<th scope="col">{h:02d}</th>' for h in range(24))
heat_markup = f'''<div class="presentation-table" role="region" aria-label="요일별·시간별 정시 0대율" tabindex="0">
<table class="presentation-heat"><caption>요일×시간 정시 0대율 (%)</caption><thead><tr><th scope="col">요일</th>{heat_head}</tr></thead><tbody>{''.join(heat_rows)}</tbody></table></div>'''

colors = '<span class="presentation-key"><i></i>정기권</span> <span class="presentation-key other"><i></i>기타 이용권</span>'
parts = [
    block('overview','서울 운영 개요와 주변 대체','4·22·23',link('view=overview&focus=access','주변 대체 화면 열기'),f'''
      <dl class="presentation-kpis"><div><dt>연간 대여</dt><dd>{n(rentals)}건</dd></div><div><dt>정시 0대율</dt><dd>{pct(zeros,observed)}</dd></div><div><dt>0대율 최고 월</dt><dd>{peak[0]}월 {pct(peak[3],peak[2])}</dd></div></dl>
      <p>0대율의 분모는 유효 정시 재고 관측 {n(observed)}회입니다. 반경은 직선거리이며, 동시에 주변 대여소에서 5대 이상 확인됐을 때 대체 가능으로 집계합니다.</p>
      {table('주변 대체 · 서울 2025년', ['반경','가능 / 전체 0대','없음 / 전체 0대','없음 / 단기 판정 가능','판정 불가','24정시 이상 연속 0대'],access_rows)}'''),
    block('inventory','요일·시간 재고와 신도림 사례','6·13',link('view=inventory&station=3939&period=day&date=2025-07-10&hour=8','신도림역 3번출구 재고 계획'),f'''
       <p>정시 0대율은 아래 관측에서 확인할 수 있습니다. 발표의 339만·349만과 집중도는 91일 모형의 연 환산치이므로 모형 출력으로 대사해야 합니다.</p>
       {heat_markup}{stock_probe()}'''),
    block('stations','가까운 대여소와 칸당 이용','7·8·15',link('view=inventory','대여소 재고 계획'),f'''
      <p>2025년 12월 말 대여소 {n(near_count)}곳 중 {n(near_one)}곳({pct(near_one,near_count)})은 직선 700m 안에 이웃이 있습니다. 3곳 이상은 {pct(near_three,near_count)}, 5곳 이상은 {pct(near_five,near_count)}입니다. 가장 가까운 이웃까지는 전체 평균 {near_avg:.1f}m, 700m 내 이웃이 있는 곳만 보면 {near_within:.1f}m입니다.</p>
      <div class="presentation-chart-grid"><div><h3>가장 가까운 이웃까지의 직선거리</h3>{bars([(f'{m}m 이하' if i==0 else f'{m-100}m 초과~{m}m' if m<800 else '700m 초과',count) for i,(m,count) in enumerate(near_bins)],max(count for _,count in near_bins),unit='곳')}</div>
      <div><h3>칸당 하루 대여 · 칸당 이용량 기준 10분위</h3>{bars([(f'{r[0]}분위',r[4]) for r in racks],max(r[4] for r in racks),2,'회')}</div></div>
      {table('칸당 이용량 분위별 등록 거치대와 대여 비중',['분위','대여소','등록 거치대','거치대 비중','대여 비중','칸당 하루 대여'],[(r[0],n(r[1]),n(r[2]),f'{r[5]:.2f}%',f'{r[6]:.2f}%',f'{r[4]:.3f}회') for r in racks])}
      <p class="small">분위별 칸당 대여는 대여소별 비율의 평균입니다. 등록 거치대와 직선거리는 실제 반납 가능 공간 및 보행 경로와 구분합니다.</p>'''),
    block('weather','월별 대여와 비·눈 관측 비교','9·16',link('view=weather','기온·강수 화면 열기'),f'''
       <div class="presentation-chart-grid"><div><h3>월별 대여이력 · D01</h3>{monthly_chart()}</div>
       <div><h3>일평균 대여 비교 · 서울 ASOS 108</h3>
       {table('기록된 강수량 또는 신적설이 양수인 날',['분류','일수','일평균 대여'],[('보고 강수·신적설 있음',weather_days,f'{wet:,.0f}건'),('이 기준의 양수 기록 없음',365-weather_days,f'{comparison:,.0f}건')])}
       <p>이 분류에서 일평균 대여는 {(1-wet/comparison)*100:.1f}% 적었습니다. 계절·요일 등을 통제한 효과나 유실된 대여량을 추정하려면 별도의 비교 설계가 필요합니다. 발표의 97일과 467만 건에는 해당 분류·추정식이 필요합니다.</p>
       <p>2월은 대여이력 {n(cover[1][4])}건, 서울시 월별 이용정보 {n(cover[1][2])}건, 일별 공개파일 {n(cover[1][3])}건입니다. 월별 대여 차트는 D01을 사용했습니다.</p></div></div>'''),
    block('passes','정기권 이용 비중과 시간대','10·18',link('view=hub','개별 역권 화면 열기'),f'''
       <dl class="presentation-kpis"><div><dt>연간 정기권 이용 비중 · 12개월</dt><dd>{pass_share:.2f}%</dd></div><div><dt>월–금 08시 정기권 비중 · 11개월</dt><dd>{pct(hours[8][1],sum(hours[8][1:]))}</dd></div></dl>
       <p>연간 분모는 월별 이용정보 {n(pass_all)}건이며, 정기권은 {n(passes)}건입니다. 아래 차트는 2월을 제외한 월–금 {workdays}일의 이용 건수 합계입니다. 이용 횟수로 결제액·고유 구매자 수·통근 목적을 확인할 수 없습니다.</p>
       <h3>월–금 시간대별 대여 · 만 건</h3><p class="presentation-legend">{colors}</p>{hourly_chart(hours)}
       <details><summary>시간대별 수치와 월별 수집 범위</summary>
       {table('월–금 · 11개월 시간대별 이용', ['시각','정기권','기타 이용권','정기권 비중'],[(f'{h:02d}시',n(a),n(b),pct(a,a+b)) for h,a,b in hours])}
       {table('공개파일 수집 범위',['월','시간대 파일 관측 일수','월별 공개파일 이용','D01 대여이력'], [(f'{m}월',d,n(monthly),n(original)) for m,d,monthly,_,original in cover])}</details>
       <p class="small">2월 시간대 다운로드는 별도 재고 CSV를 반환했습니다. 2월 일별 파일은 시간대가 없어 월–금 08시·18시 합계에 보태지 않았습니다.</p>
       <p class="presentation-link-list"><a href="https://data.seoul.go.kr/dataList/OA-15248/F/1/datasetView.do" target="_blank" rel="noopener">서울시 월별 이용정보</a><a href="https://data.seoul.go.kr/dataList/OA-15245/F/1/datasetView.do" target="_blank" rel="noopener">서울시 시간대별 이용정보</a></p>'''),
    block('scenarios','시뮬레이션·사업성 근거','14~21·25~30',link('view=workbench&section=simulation','시민 재배치 모의 열기'),'''
       <p>기존 모의 화면은 반납 위치를 바꿀 때의 조건을 탐색할 수 있습니다. 발표의 참여율별 효과, 거치대 이전, 기업권 확대 효과를 재현하려면 발표에 사용한 시나리오 원표가 필요합니다.</p>
       <ul><li>시민 재배치·거치대 이전은 91일 검증 구간과 참여율·추천 거리·초기 재고·거치대 상한을 맞춰 비교합니다.</li>
       <li>인력·트럭 절감은 근무표, 임금·차량 원장, 재배치 작업량에 연결합니다. 연 24.4억 원은 기본 시나리오의 기대값입니다.</li>
       <li>기업권의 92% 접근·44% 만차는 LG전자 정류장 위치·운행 시각과 당시 반납공간 자료로 재검증해야 합니다. 셔틀 1억 원을 가정하면 기본형은 30%, 관리형은 54%입니다.</li></ul>'''),
    block('checks','발표 수치 대조표','2~30',link('view=workbench&section=reports','보고서·사업성 열기'),
          table('발표 주장과 대조 결과',['슬라이드','판정','발표 수치 또는 주장','확인값 / 추가 근거'],[
              ('2·3','외부 근거','연도별 적자·요금·광고·설문','서울시 공식 요금은 확인. 적자는 기간이 다른 공단 자료 인용 보도. 광고 공모 결과·설문 표본·공단 결산 원표 필요'),
              *cases])+
          '<p class="presentation-link-list"><a href="https://news.seoul.go.kr/traffic/archives/33719" target="_blank" rel="noopener">서울시 공식 요금</a><a href="https://www.newsis.com/view/NISX20250904_0003315987" target="_blank" rel="noopener">공단 자료 인용 적자 보도</a></p>'),
]
nav = [('overview','운영·주변 대체'),('inventory','재고 관측'),('stations','대여소·거치대'),('weather','날씨'),('passes','정기권'),('scenarios','시나리오'),('checks','수치 대조표')]
content = f'''
<!-- presentation-evidence:start -->
<section id="pulsePresentationPane" aria-label="발표 근거와 수치 검증" hidden>
  <header class="panel presentation-top">
    <h2>발표 근거와 수치 검증</h2>
    <p>2025년 서울 대여·재고 관측과 발표 수치를 대조했습니다. 2월 시간대 자료와 발표 모형의 원표가 필요한 항목은 수치 대조표에서 확인할 수 있습니다.</p>
    <nav aria-label="발표 근거 항목">{''.join(link('view=presentation&topic='+key,label) for key,label in nav)}</nav>
  </header>
  {''.join(parts)}
  <p class="small presentation-foot">근거 스냅샷 · 2025년 Seoul Bike Pulse DuckDB의 presentation 스키마 · KST</p>
</section>
<!-- presentation-evidence:end -->
'''
existing = page.read_text()
pattern = r'\n<!-- presentation-evidence:start -->.*?<!-- presentation-evidence:end -->\n'
if '<!-- presentation-evidence:start -->' in existing:
    updated,replacements=re.subn(pattern,lambda _: content,existing,flags=re.S)
    assert replacements==1
else:
    assert existing.count('</main>')==1
    updated=existing.replace('</main>',content+'</main>')
page.write_text(updated)
print(f'Updated {page} with 7 evidence sections and {len(cases)+1} audit rows.')
