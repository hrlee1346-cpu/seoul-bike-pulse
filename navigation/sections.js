"use strict";
(() => {
  const wx=$('weatherPane'),grid=wx.querySelector('.overview-grid');
  const sections=[...grid.children];
  const seasonal=document.createElement('section');
  seasonal.id='wxSeason';
  seasonal.className='panel overview-wide';
  seasonal.innerHTML='<h2>계절별 대여 추이 · 12개월 비교</h2><div class="bp-cols"></div><p class="small"></p>';
  const groups=[
    ['wxRainGroup','강수와 대여 변화',sections[0],sections[3]],
    ['wxSeasonGroup','기온과 계절 분포',seasonal,sections[1],sections[2]],
    ['wxDistrictGroup','자치구 비교',sections[4]],
    ['wxModelGroup','보정 모형과 제외일',sections[5],sections[6]]
  ];
  for(const [id,label,...panels] of groups){
    const title=document.createElement('h2');
    title.id=id;
    title.className='weather-group';
    title.textContent=label;
    for(const panel of panels)panel.classList.add('overview-wide');
    grid.append(title,...panels);
  }
  if(!archiveMode){
    const daily=document.createElement('section');
    daily.id='wxDayComparison';
    daily.className='panel overview-wide';
    daily.innerHTML='<h2>강수·신적설 관측일의 일평균 대여 · 서울 연간 고정</h2><div class="bp-bars"><div><span>비·눈 관측 118일</span><i><b style="width:68.50%"></b></i><strong>78,088건</strong></div><div><span>그 외 247일</span><i><b style="width:100%"></b></i><strong>114,001건</strong></div></div><p>비나 눈이 관측된 날은 그 외 날보다 일평균 대여가 31.5% 적었습니다. 보고서 16쪽은 평일 평상 119일과 비·눈 95일을 비교해 128,322건에서 90,109건으로 약 30% 감소했습니다. 발표 9쪽의 악천후 97일·40% 감소는 날짜 목록이 없어 검증을 보류합니다. 시간별 차트는 비슷한 기온과 시각만 맞춰 비교합니다.</p>';
    daily.querySelector('h2').append(pulseHelpButton('강수일 일평균','서울 ASOS 108에서 강수량 또는 신적설이 양수인 날과 나머지 날의 하루 대여 건수를 단순 평균했습니다. 월·지역·시간 필터는 적용하지 않습니다.'));
    DecisionUI.explain(daily,'비나 눈이 관측된 날은 일평균 대여가 31.5% 적었습니다','비·눈 관측 118일과 나머지 247일을 비교했습니다.','하루 중 비가 그친 시간까지 포함하므로 시간별 감소 폭과 다릅니다.','교대 계획에는 일별 수요를, 순회 시작 시각에는 시간별 재고를 쓰세요.');
    $('wxSeasonGroup').before(daily);
  }
  wx.append(wx.querySelector('.presentation-context'));

  const map=$('axMapPane');

  const rank=$('axMapRank').closest('section');
  const geo=$('axMapStation').closest('section');
  const pattern=$('axTargetTitle').closest('section');
  const historyPanel=$('axHistorical').closest('section');
  map.querySelector('.ax-filter').after($('axMapInsight'));
  map.append(map.querySelector('.ax-access-nav'));
  rank.before(geo);
  const heading=geo.querySelector('.ax-heading');
  heading.firstElementChild.after($('axMapArea').parentElement,$('axMapRadius').parentElement);
  $('axLocalHeading').append($('axNearRadius').parentElement);
  rank.before($('axMapKpi'));
  rank.after(pattern,historyPanel);
  rank.querySelector('h2').textContent='지역 내 우선 점검 대여소';
  rank.querySelector('p').textContent='대여소를 선택하면 상단 지도가 바뀝니다. 개입 점수는 미충족 발생률과 재고 확보 시 평균 대여의 곱입니다. 유효 관측 30회 또는 양수 재고 관측 10회 미만은 계산에서 제외합니다.';
  pattern.querySelector('.ax-cal').nextElementSibling.textContent='적갈색 0대 · 주황 1~4대 · 파랑 5대 이상 · 회색 미관측. 날짜와 시각을 선택하면 상단 지도가 바뀝니다.';
  map.querySelector('.ax-access-nav a').remove();
  $('axMapInsight').setAttribute('aria-live','polite');
  $('pulseAdvice').setAttribute('aria-live','polite');
})();

// Cross-page references belong in a disclosure, never in local view controls.
for(const row of document.querySelectorAll('.ax-access-nav,.presentation-context')){
  const refs=document.createElement('details');
  refs.className='story-more';
  const caption=document.createElement('summary');
  caption.textContent='관련 자료 더 보기';
  refs.append(caption,...row.querySelectorAll('a:not([aria-current])'));
  if(refs.children.length>1)row.replaceChildren(refs);
  row.classList.remove('ax-access-nav','presentation-context');
  if(row.tagName==='NAV'){
    const container=row.parentElement;
    row.remove();
    container.append(refs);
  }
}


// Use the same floating surface for chart marks and HTML/SVG data labels.
function dataHint(event){
  const el=event.target.closest?.('[data-tip],[title],svg g:has(>title),svg circle:has(>title)');
  if(!el||!el.closest('#pulseMain')||el.closest('.access-metric-help')||el.matches('iframe'))return;
  const svg=el.querySelector(':scope > title');
  const note=el.dataset.tip||el.getAttribute('title')||svg?.textContent;
  if(!note)return;
  if(!el.dataset.tip){
    el.dataset.tip=note;
    el.removeAttribute('title');
    if(svg)svg.remove();
  }
  if(accessMethodUI.tooltipTrigger===el)return;
  showMetricTooltip(el,note,event.type==='pointerover'?event:null);
}
for(const event of ['pointerover','focusin'])document.addEventListener(event,dataHint);
for(const event of ['pointerout','focusout'])document.addEventListener(event,e=>{
  const target=accessMethodUI.tooltipTrigger;
  if(target?.dataset.tip&&target.contains(e.target)&&!target.contains(e.relatedTarget))hideAccessTooltip();
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')hideAccessTooltip()});
document.addEventListener('click',hideAccessTooltip,true);

const tourHeight=new ResizeObserver(()=>{
  document.documentElement.style.setProperty('--jump-offset',$('analysisJump').offsetHeight+'px');
  document.documentElement.style.setProperty('--header-offset',document.querySelector('.pulse-top').offsetHeight+'px');
  document.documentElement.style.setProperty('--tour-offset',$('diagnosisTour').offsetHeight+'px');
});
tourHeight.observe($('diagnosisTour'));
tourHeight.observe(document.querySelector('.pulse-top'));
tourHeight.observe($('analysisJump'));
