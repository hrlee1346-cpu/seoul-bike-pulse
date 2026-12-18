"use strict";
// Fixed comparisons introduce each page. The charts below keep their own filters.
const Reader=(()=>{
  const bike=`<svg viewBox="0 0 40 28" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round"><circle cx="8" cy="19" r="6.5"/><circle cx="32" cy="19" r="6.5"/><path d="M8 19l8-12 5 12H8m13 0 7-12H16m16 12L27 3h-4m-11 1h6"/></svg>`;
  const bikes=n=>`<span class="rd-bikes" aria-hidden="true">${bike.repeat(n)}</span>`;
  const strip=(a,b,ratio)=>`<div class="rd-strip" style="--share:${ratio}%"><span></span></div><div class="rd-label"><span>${a}</span><span>${b}</span></div>`;
  const bars=(a,b)=>[a,b].map(([label,value,width])=>`<div class="rd-row"><span>${label}</span><i><em style="width:${width}%"></em></i><b>${value}</b></div>`).join('');
  const chapters={
    A1:['서울 전체 · 평일','아침에 새로 빈 대여소 10곳 중 약 6곳은 한 시간 뒤에도 비어 있었습니다.',
      '평일에는 아침보다 저녁에 자전거를 약 66만 건 더 빌렸습니다. 그런데 대여소는 아침에 더 자주 비었고, 다시 채워지는 데도 더 오래 걸렸습니다.',
      '새로 빈 대여소에 한 시간 뒤 자전거가 있었던 비율',
      bars(['아침 07~09시','39.47%',39.47],['저녁 18~20시','48.92%',48.92]),
      '매시 정각에 자전거가 한 대도 없던 비율은 아침 11.47%, 저녁 9.85%였습니다.',
      ['부족과 회복','아침과 저녁 비교'],['자치구 비교','자치구별 차이']],
    A2:['서울 전체 · 주변 대여소','대여소가 비었을 때, 네 번 중 한 번은 500m 안에서도 자전거를 찾기 어려웠습니다.',
      '주변에 자전거가 5대 이상 남은 곳을 찾았습니다. 범위를 1km로 넓혀도 그런 곳이 없으면 열 번 중 여덟 번은 다음 정각에도 원래 대여소가 비어 있었습니다.',
      '500m 안에 자전거가 5대 이상 남은 곳이 있었나?',
      strip('있음 74.86%','없음 25.14%',74.86),
      '세 거리에서 모두 확인할 수 있었던 1,886,956번의 기록을 비교했습니다. 1~4대 남은 곳은 제외했습니다.',
      ['반경별 대체','거리별 비교'],['공급 지도','주변 대여소 지도']],
    A3:['서울 전체 · 대여 건수 하위 20%','대여가 적은 곳도 자주 비었습니다.',
      '빌릴 자전거가 없어서 대여가 적었을 수도 있습니다. 한산해 보이는 곳에서 거치대를 빼기 전에, 자전거가 얼마나 자주 떨어졌는지 살펴봤습니다.',
      '505곳 중 서울 평균보다 자주 빈 대여소',
      strip('평균보다 자주 빔 284곳','평균 이하 221곳',100*284/505),
      '하위 560곳 중 기록이 부족한 55곳과 하루 이상 계속 비어 있던 시간은 제외했습니다.',
      ['재고 취약성','비교 기준과 결과'],['대여소별 진단','대여소별 기록']],
    A4:['서울 전체 · 기온과 시간대가 비슷한 287시간','비가 올 때 대여량은 비가 오지 않을 때의 5분의 1 수준이었습니다.',
      '대여는 80.8% 줄었습니다. 반면 대여소가 비어 있던 비율은 1.74%포인트 낮아졌습니다. 비가 온다고 보충 인력을 대여량에 맞춰 줄이기는 어렵습니다.',
      '비가 오지 않을 때 대여량을 100으로 놓고 비교',
      bars(['비가 안 올 때','100',100],['비가 올 때','19.2',19.2]),
      '예를 들어 빈 비율이 10%에서 8.26%로 내려가면 1.74%포인트 차이입니다.',
      ['강수와 대여 변화','비가 온 시간의 대여량'],['보정 모형과 제외일','비교한 날과 제외한 날']],
    A5:['서울 전체 · 대여와 반납 기록','오전 9시에 예상과 실제 자전거 수가 가장 자주 달랐습니다.',
      '오전 9시 기록의 11.29%에서 한 대 이상 차이가 났습니다. 자전거를 한 대씩 추적해 보니 직전 반납 장소와 다음 대여 장소가 다른 경우도 연간 약 171만 건이었습니다. 정비나 기록 지연도 있어 트럭이 옮긴 횟수로 볼 수는 없습니다.',
      '예시 · 7대에서 4대를 빌리고 2대를 반납했다면',
      `<div class="rd-equation"><div>${bikes(5)}<b>예상 5대</b></div><span>→</span><div>${bikes(5)}${bikes(2)}<b>실제 7대</b></div></div>`,
      '거래 기록으로 계산한 것보다 자전거가 2대 더 있습니다.',
      ['이동·재고 대조','시간별 재고 차이'],['위치 변경 후보','이동 경로 지도']],
    A6:['대여소와 날짜별 조회','어느 날, 어느 대여소에서 이용량이 달라졌나요?',
      '대여소 이름이나 번호를 검색하면 그곳의 이용 추이를 볼 수 있습니다. 특정 날짜가 궁금하면 달력에서 하루를 골라 시간별 대여와 반납을 비교하세요.',
      '두 가지 조회 방법',
      '<div class="rd-path">대여소 검색 <span>→</span> 기간별 이용량</div><div class="rd-path">날짜 선택 <span>→</span> 하루 24시간 비교</div>',
      '대여소와 날짜 조회에서 지역을 따로 선택할 수 있습니다.',
      ['대여소 추이','대여소 검색'],['캘린더','날짜별 달력'],['시간별 지표','시간별 그래프']],
    A7:['대여소별 재고 · 계산 예시','권장 대수보다 적어도 빌릴 자전거가 남아 있을 수 있습니다.',
      '권장 대수는 과거 대여와 반납 기록으로 계산한 준비 수량입니다. 자전거가 실제로 없었던 때와, 있긴 했지만 권장 대수보다 적었던 때를 나눠 볼 수 있습니다.',
      '예시 · 권장 대수가 5대인 대여소',
      `<div class="rd-equation"><div>${bikes(5)}<b>권장 5대</b></div><span>→</span><div>${bikes(3)}<b>실제 3대</b></div></div>`,
      '2대가 모자라지만 3대는 빌릴 수 있습니다.',
      ['지역 순위','지역별 비교'],['0대 기록 점검','실제로 빈 기록'],['권장 재고','시간별 권장 대수']],
    A8:['강서구 · 9~12월 평일 오전 9시','학교 앞에 반납하고 마곡역까지 돌아가려면 약 9분을 걸어야 합니다.',
      '공항초등학교 건너편이 비었던 43일 중 42일은 마곡역에 5대 이상 남아 있었습니다. 역에서 환승할 사람보다 학교 쪽으로 가는 사람에게 먼저 반납 장소를 제안해 볼 만합니다.',
      '공항초등학교 건너편에 자전거가 없던 비율',
      bars(['실제 기록','50.6%',50.6],['반납 변경 가정','27.3%',27.3]),
      '27.3%는 예상치입니다. 300원을 주면 10명 중 1명이 수락한다고 가정했습니다. 실제로 몇 명이 응할지는 아직 모릅니다.',
      ['아침 실측','두 곳의 실제 재고'],['이동 경로','걸어가는 길'],['모의 근거','27.3% 계산 과정'],['전체 비교','16건 비교']]
  };
  function display(id){
    const root=document.getElementById('reader'),nav=document.getElementById('analysisJump');
    root.hidden=archiveMode||nav.hidden||!document.getElementById('diagnosisTour').hidden||!chapters[id];
    root.replaceChildren();
    if(root.hidden)return;
    const [scope,title,body,label,chart,note,...actions]=chapters[id];
    root.innerHTML=`<div class="rd-copy"><small>2025년 · ${scope}</small><h2>${title}</h2><p>${body}</p></div>
      <figure><figcaption>${label}</figcaption>${chart}<p>${note}</p></figure>
      <footer><b>더 알아보기</b>${actions.map(([key,name])=>`<button type="button" data-section="${key}">${name} ↓</button>`).join('')}</footer>`;
    root.onclick=e=>{
      const button=e.target.closest('[data-section]');
      if(!button)return;
      const target=Array.from(nav.children).find(b=>b.textContent===button.dataset.section);
      if(target)target.click();
    };
  }
  return {display};
})();
