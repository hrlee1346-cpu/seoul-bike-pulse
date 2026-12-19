"use strict";
// Fixed comparisons introduce each page. The charts below keep their own filters.
const Reader=(()=>{
  const bike=`<svg viewBox="0 0 40 28" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round"><circle cx="8" cy="19" r="6.5"/><circle cx="32" cy="19" r="6.5"/><path d="M8 19l8-12 5 12H8m13 0 7-12H16m16 12L27 3h-4m-11 1h6"/></svg>`;
  const bikes=n=>`<span class="rd-bikes" aria-hidden="true">${bike.repeat(n)}</span>`;
  const strip=(a,b,ratio)=>`<div class="rd-strip" style="--share:${ratio}%"><span></span></div><div class="rd-label"><span>${a}</span><span>${b}</span></div>`;
  const bars=(a,b)=>[a,b].map(([label,value,width])=>`<div class="rd-row"><span>${label}</span><i><em style="width:${width}%"></em></i><b>${value}</b></div>`).join('');
  function truckDiagram(){
    const station=(name)=>`<div class="truck-stop">${bike}<b>${name}</b></div>`;
    return `<div id="truckDiagram">
      <b>① 같은 자전거 번호를 따라가면</b>
      <div class="truck-link">
        ${station('A에 반납')}
        <div class="truck-gap">
          <svg viewBox="0 0 144 36" aria-hidden="true">
            <path d="M0 23H137" stroke="#699ac9" stroke-width="2" stroke-dasharray="4 4"/>
            <path d="m134 18 7 5-7 5" fill="none" stroke="#005aaa" stroke-width="2.5"/>
            <rect x="48" y="3" width="33" height="21" rx="3" fill="#1767b2"/>
            <path d="M83 10h10l7 9v5H83z" fill="#72b5e7"/>
            <path d="M86 13h6l4 5H86z" fill="white"/>
            <g fill="#143d67" stroke="#fff" stroke-width="2"><circle cx="59" cy="25" r="6"/><circle cx="91" cy="25" r="6"/></g>
            <text x="64" y="19" text-anchor="middle" font-weight="bold" fill="white" font-size="16">?</text>
          </svg>
          <span>중간 대여 기록 없음</span>
        </div>
        ${station('B에서 대여')}
      </div>
      <b>② 같은 대여소의 한 시간 전후 재고를 비교하면</b>
      <div class="truck-math"><span>09시 10대 − 대여 8대 + 반납 3대</span><b>예상 5대</b></div>
      <div class="truck-stock"><span>${bikes(2)}${bikes(3)}</span><b>10시 실측 2대</b><strong>예상보다 3대 적음</strong></div>
    </div>`;
  }
  const chapters={
    A1:['서울 전체 · 평일','아침에 새로 빈 대여소 10곳 중 약 6곳은 한 시간 뒤에도 비어 있었습니다.',
      '평일에는 아침보다 저녁에 자전거를 약 66만 건 더 빌렸습니다. 그런데 대여소는 아침에 더 자주 비었고, 다시 채워지는 데도 더 오래 걸렸습니다.',
      '새로 빈 대여소에 한 시간 뒤 자전거가 있었던 비율',
      bars(['아침 07~09시','39.47%',39.47],['저녁 18~20시','48.92%',48.92]),
      '매시 정각에 자전거가 한 대도 없던 비율은 아침 11.47%, 저녁 9.85%였습니다.',
      ['부족과 회복','아침과 저녁 비교'],['자치구 비교','자치구별 차이']],
    A2:['서울 전체 · 주변 대여소','대여소가 비었을 때, 네 번 중 한 번은 500m 안에서도 자전거를 찾기 어려웠습니다.',
      '대안이 없던 476,919회 중에는 가까운 대여소 자체가 드문 곳도 있습니다. 이런 곳은 대여소 이전이나 신설을 검토하고, 주변 대여소가 함께 비는 곳은 자전거를 먼저 보충합니다.',
      '500m 안에서 대안을 찾을 수 있던 경우는 74.98%입니다',
      strip('있음 74.98%','<button class="rd-sites" type="button" data-section="대여소 재배치" aria-label="없음 25.02%, 대여소 재배치 후보 보기">없음 25.02% ↓</button>',74.98),
      '서울에서 500m 대체 여부를 판정한 단기 0대 1,906,365회 기준입니다. 아래 세 반경 비교는 공통으로 판정된 1,886,956회만 사용해 대체 불가율이 25.14%입니다.',
      ['대여소 재배치','대여소 재배치 후보'],['반경별 대체','거리별 비교'],['공급 지도','주변 대여소 지도']],
    A3:['서울 전체 · 대여 건수 하위 20%','대여가 적은 곳도 자주 비었습니다.',
      '빌릴 자전거가 없어서 대여가 적었을 수도 있습니다. 한산해 보이는 곳에서 거치대를 빼기 전에, 자전거가 얼마나 자주 떨어졌는지 살펴봤습니다.',
      '판정 가능한 505곳 중 56.2%가 평균보다 자주 비었습니다',
      strip('평균보다 자주 빔 284곳','평균 이하 221곳',100*284/505),
      '하위 560곳 중 기록이 부족한 55곳과 하루 이상 계속 비어 있던 시간은 제외했습니다.',
      ['재고 취약성','비교 기준과 결과'],['대여소별 진단','대여소별 기록']],
    A4:['서울 전체 · 기온과 시간대가 비슷한 287시간','비가 올 때 대여량은 비가 오지 않을 때의 5분의 1 수준이었습니다.',
      '대여는 80.8% 줄었습니다. 반면 대여소가 비어 있던 비율은 1.74%포인트 낮아졌습니다. 비가 온다고 보충 인력을 대여량에 맞춰 줄이기는 어렵습니다.',
      '건조 시간 대여량을 100으로 보면 강수 때는 19.2입니다',
      bars(['비가 안 올 때','100',100],['비가 올 때','19.2',19.2]),
      '예를 들어 빈 비율이 10%에서 8.26%로 내려가면 1.74%포인트 차이입니다.',
      ['강수와 대여 변화','비가 온 시간의 대여량'],['보정 모형과 제외일','비교한 날과 제외한 날']],
    A5:['서울 전체 · 트럭 재배치 추정','반납한 자전거가 다른 대여소에서 다시 대여된 기록은 약 171만 건입니다.',
      '트럭이 자전거를 옮겨도 이용자의 대여 기록은 남지 않습니다. 그래서 같은 자전거의 위치가 바뀐 기록과 대여·반납만으로 설명되지 않는 재고 변화를 따로 살펴봤습니다.',
      '트럭 재배치를 추정하는 두 단서 · 예시',
      truckDiagram(),
      '정비나 기록 지연도 영향을 줍니다. 재고 차이는 ±1대를 제외하고 2대 이상부터 집계합니다.',
      ['월별 추이','월별 추이'],['요일·시각','요일별 분포'],['위치 변경 후보','경로 지도']],
    A7:['서울 전체 · 연간 대여 이력','6월에는 1월보다 자전거를 2.4배 많이 빌렸습니다.',
      '서울 전체의 계절 변화를 먼저 보고, 대여소를 선택해 같은 패턴이 나타나는지 비교하세요. 특정 날짜를 누르면 대여와 반납이 엇갈린 시각까지 볼 수 있습니다.',
      '6월과 9월 대여는 각각 약 400만 건입니다 · 단위 만 건',
      '<div class="rd-months">'+[170,163,288,363,386,402,354,356,399,341,319,197].map((v,i)=>`<div aria-label="${i+1}월 ${v}만 건"><b>${v}</b><i style="height:${v/5}px"></i><span>${i+1}</span></div>`).join('')+'</div>',
      '월별 합계는 영업일 수와 날씨의 영향을 함께 받습니다.',
      ['대여소 추이','대여소 검색'],['캘린더','날짜별 달력'],['시간별 지표','시간별 그래프']],
    A8:['서울 전체 · 평일 연간 · 권장 기준 90백분위','평일 재고가 권장량에 못 미친 비율은 15.7%입니다.',
      '주말을 포함한 연간 미달률은 15.1%입니다. 아래 상세 조회는 전체 요일로 시작합니다. 평일만 비교하려면 요일을 평일로 선택하세요.',
      '비교 가능한 평일 관측의 84.3%는 권장량을 충족했습니다',
      strip('권장 이상 84.3%','권장 미달 15.7%',84.3),
      '예를 들어 권장 5대에 실제 3대라면 2대 미달이지만 대여는 가능합니다.',
      ['지역 순위','지역별 비교'],['0대 기록 점검','실제로 빈 기록'],['권장 재고','시간별 권장 대수']],
    A6:['서울 전체 · 2025년 이용자 거래','같은 날 반대 방향으로 이어진 거래를 경로별로 비교합니다.',
      '먼저 A에서 B로 반납한 거래와 이후 B에서 A로 출발한 거래를 한 쌍씩 연결합니다. 같은 사람이나 같은 자전거의 왕복인지는 알 수 없습니다.',
      '신정보도육교와 오목교역에서는 당일 왕복 후보가 12,484쌍입니다',
      bars(['육교 → 역','16,943건',100],['역 → 육교','13,040건',100*13040/16943]),
      '아래에서 출발지와 도착지를 지정해 편도 쏠림과 시간별 재고를 함께 확인하세요.',
      ['왕복 후보','왕복 순위'],['특정 경로 이동','두 지점 검색']]
  };
  const cards={
    A2:[['500m 대체 가능','74.98%','반경별 대체','단기 0대 중 5대 이상 남은 곳이 있음'],['500m 대체 불가','25.02%','대여소 재배치','476,919회 · 위치와 재고를 구분'],['위치 점검 후보','47곳','대여소 재배치','연간 기본 조건 · 500m 내 이웃 없음'],['1km 내 대안 없음','45,043회','공급 지도','세 반경 공통 표본 · 1km 내 대안 없음']],
    A3:[['연말 대여소','2,799곳','배분 현황','12월 말 등록 대여소 기준'],['등록 거치대','33,780칸','수급 비교','거치대 한 칸당 이용 횟수 비교'],['하위 20% 대여소','560곳','재고 취약성','연간 대여 건수 순 · 505곳 판정 가능'],['평균보다 자주 빔','284곳','우선 점검','장기 0대 제외 · 이전 전 공급 확인']],
    A4:[['비가 온 시간','287시간','강수와 대여 변화','4~10월 08~23시 · 조건을 맞춘 표본'],['시간당 대여 변화','−80.8%','강수와 대여 변화','유사한 건조 시간 대비'],['0대율 차이','−1.74%p','강수와 대여 변화','같은 조건에서 빈 비율의 차이'],['비·눈 관측일 일평균','−31.5%','강수일 평균','연간 118일과 나머지 247일 비교']],
    A5:[['위치 변경 후보','1,708,708건','위치 변경 후보','같은 자전거의 직전 반납소와 다음 대여소가 다름'],['거리·시간 선별','252,116건','월별 추이','300m 이상 · 6시간 이내'],['시간별 재고 불일치',truckHourly.balance.changed.toLocaleString('ko-KR')+'건','이동·재고 대조','대여소별로 한 시간 뒤 예상과 실측이 2대 이상 차이 난 구간'],['시간별 증감 대응량',(truckHourly.balance.paired/10000).toFixed(1)+'만 대분','요일·시각','매시간 서울 전체 초과·미달 중 작은 값을 연간 합산']],
    A7:[['연간 대여','3,737만 건','대여소 추이','대여 이력 37,372,654건'],['하루 평균','102,391건','날짜별 진단','365일 기준'],['대여가 가장 많은 달','6월','대여소 추이','4,024,309건'],['대여가 가장 적은 달','2월','캘린더','1,629,474건 · 28일']],
    A8:[['비교 관측','1,711만 회','지역 순위','평일 17,108,372회 · 권장량과 실제 재고 모두 확인'],['권장 미달','268만 회','권장 재고','평일 2,683,114회 · 실제 재고가 권장량보다 적은 때'],['권장 미달률','15.7%','평일·주말','평일 기준 · 주말과 비교'],['미달 시 평균 부족','2.31대','시간별 집계','부족 대수 합계 ÷ 권장 미달 횟수']],
  };
  function display(id){
    const root=document.getElementById('reader'),nav=document.getElementById('analysisJump');
    root.classList.toggle("rd-overview",!!cards[id]);
    root.hidden=archiveMode||nav.hidden||!document.getElementById('diagnosisTour').hidden||!chapters[id];
    root.replaceChildren();
    document.getElementById('du-action')?.remove();
    if(root.hidden)return;
    const [scope,title,body,label,chart,note,...actions]=chapters[id];
    root.innerHTML=`<div class="rd-copy"><small>2025년 · ${scope}${cards[id]?" · 기준값 고정":""}</small><h2>${title}</h2><p>${body}</p></div>
      <figure ${id==='A5'?'id="truckConcept"':''}><figcaption>${label}</figcaption>${chart}<p>${note}</p></figure>
      ${cards[id]?'<div class="rd-metrics">'+cards[id].map(([k,v,section,desc])=>`<button type="button" data-section="${section}"><span>${k} <i aria-hidden="true">↘</i></span><strong>${v}</strong><small>${desc}</small></button>`).join('')+'</div>':''}
      <footer><b>더 알아보기</b>${actions.map(([key,name])=>`<button type="button" data-section="${key}">${name} ↓</button>`).join('')}</footer>`;
    if(cards[id])DecisionUI.setup(root,id);
    if(id==='A6')root.querySelector('footer').insertAdjacentHTML('beforeend','<a href="#view=briefing&page=A5">트럭 재배치 추정 →</a>');
    root.onclick=e=>{
      const button=e.target.closest('[data-section]');
      if(!button)return;
      const target=Array.from(nav.children).find(b=>b.textContent===button.dataset.section);
      if(id==='A8'&&target?.hidden){
        Array.from(nav.children).find(b=>b.textContent==='조회 조건')?.click();
      }else target?.click();
    };
  }
  return {display};
})();
