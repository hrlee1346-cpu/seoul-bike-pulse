"use strict";
const archiveMode=new URLSearchParams(location.search).get('archive')==='1';
// CSS selectors address fixed panels. Heading prefixes resolve recreated chart cards.
const AnalysisSections=(()=>{
  const groups={
    S1:[['운영 적자','연간 운영 적자'],['건당 적자','대여 한 건당'],['연도별 대여','연도별 대여량'],['수입 대안','수입 확대']],
    A1:[['지역별 추이','#bpTrend'],['월별 원수치','월별 집계와 계산 기준'],['자치구 비교','자치구 비교'],['시간대별 대체','시간대별 대체'],['부족과 회복','시간대별 부족'],['요일·시각','요일·시각별'],['연속 0대','연속 길이별'],['수치 해석',archiveMode?'별도 재고':'0대율과 회복률의 해석']],
    A2:[['반경별 대체','#accessAreaLabel'],['자치구 비교','#accessRank'],['대여소별 부족','#accessStationDetails'],['지도 조건','#axMapPane'],['공급 지도','#axMapStation'],['대여소 순위','#axMapKpi'],['반복 부족','#axTargetTitle'],['공급 조건 검증','#axHistorical'],['대체 경로','#accessPairDetails'],['공급망 순위','#accessNetworkMode']],
    A3:[['배분 현황','이용 순위별'],['수급 비교','이용 집단별'],['재고 취약성','거치대 이전 전'],['우선 점검','우선 점검 대여소'],['대여 집중도','대여 집중도'],['대여소별 진단','대여소별 이용'],['집계 기준',archiveMode?'기존 사업안':'집계 기준과 표본 차이']],
    A4:[['강수와 대여 변화','#wxRainGroup'],['기온과 계절 분포','#wxSeasonGroup'],['자치구 비교','#wxDistrictGroup'],['보정 모형과 제외일','#wxModelGroup']],
    A5:[['이동·재고 대조','#hb'],['불일치 사례','실제 거래와 재고'],['24시간 원수치','24시간 원수치'],['월별 추이','월별 위치'],['대여량 보정','대여 1천'],['요일·시각','요일별 재고'],['거래 대조','위치 변경 가능 시간'],['위치 변경 후보','#flowExplorer']],
    M1:[['시범 조건','반납 안내 시범'],['대상지 효과','대상지 정시'],['공급지 영향','공급지 영향'],['예산 계산','추가 예산']],
    M2:[['제공지','제공지 ·'],['수용지','수용지 ·'],['이전 수량과 비용','이전 수량']],
    M3:[['월별 대여','서울 월별'],['강수·신적설','강수·신적설'],['교대 계획','교대 계획']],
    M4:[['판단 기준','편익 실현률별'],['손익 변화','연간 손익'],['시나리오','사업 시나리오'],['현금흐름','누적 현금']],
    O1:[['이용 추이','#statusTrendTitle'],['자치구 비교','#summaryMap'],['위치 변경 후보','#summaryMoves'],['시간별 수치','#summaryMoveTable'],['거리와 간격','#summaryDistanceTable']],
    O2:[['일별 추이','#datePane .date-grid section'],['캘린더','#dateCalTitle'],['시간별 지표','#dateHourlyTitle'],['24시간 수치','#dateHourTable'],['일별 집계표','#dateTable']],
    O3:[['지역 순위','#inventoryRankHelp'],['0대 기록 점검','#inventoryAudit'],['조회 조건','#inventoryStationPanel'],['권장 재고','.inventory-main'],['주변 잉여','#inventoryNearPanel'],['평일·주말','#inventoryWeekCompare'],['부족일','#inventoryShortagePanel'],['주변 공급','#inventoryDonorPanel'],['시간별 집계','#inventoryHourTableTitle'],['기준 검증','#inventoryTestPanel']],
    O4:[['단계별 조건','실적 수집 전'],['평가 지표','시범 평가'],['점검 주기','운영 점검']],
    R1:[['데이터 정리','#pulseCoveragePane'],['추가 자료와 분석 가정','#sourceExtras']]
  };
  groups.A6=[['대여소 추이','#pulseStatus'],...groups.O1.slice(1),['날짜별 진단','#datePane'],...groups.O2];
  groups.A8=[['아침 실측','평일 아침 실측'],['이동 경로','반납지를 바꾸면 얼마나'],['모의 근거','27.3%를 만든'],['전체 비교','전체 16건'],['선정 기준','어느 경로부터'],['대안별 근거','진단에 따라'],['16건 검증','경로별 검증']];
  groups.A7=groups.O3;
  if(!archiveMode){
    groups.A2.splice(1,0,['대여소 재배치','#accessSites']);
    groups.A5.splice(1,0,['왕복 후보','#pulseF01Pane'],['특정 경로 이동','#pulseF01Pane']);
    groups.A4.splice(1,0,['강수일 평균','#wxDayComparison']);
    groups.A1.splice(2,0,['연도별 대여','서울 연도별 대여']);
  }
  const bar=()=>document.getElementById('analysisJump');
  function target(key){
    if(!/^[#.]/.test(key)){
      const heading=[...document.querySelectorAll('#planPage .bp-card h2,#planPage details.bp-raw>summary')].find(h=>h.textContent.includes(key));
      return heading?.closest('details,section');
    }
    const el=document.querySelector(key);
    if(!el)return;
    if(key==='#accessRank'){
      const chart=el.closest('.dt-fold')?.previousElementSibling;
      if(chart?.matches('.dt-preview'))return chart;
    }
    if(el.matches('canvas,#inventoryRankHelp,#axHistorical,#axMapStation,#axTargetTitle,#accessNetworkMode,#dateTable'))return el.closest('.access-box,section.panel')||el;
    if(el.matches('#summaryMoveTable,#summaryDistanceTable,#dateHourTable'))return el.closest('details');
    return el;
  }
  function jump(el){
    if(!el)return;
    if(el.matches('details'))el.open=true;
    const region=el.closest('details');
    if(region)region.open=true;
    if(region?.matches('.dt-fold'))el=region;
    if(!el.hasAttribute('tabindex'))el.tabIndex=-1;
    el.focus({preventScroll:true});
    const offset=document.querySelector(".pulse-top").offsetHeight+bar().offsetHeight+document.getElementById('diagnosisTour').offsetHeight+14;
    window.scrollBy(0,el.getBoundingClientRect().top-offset);
  }
  let observer;
  // Preserve the clicked label only while the corresponding section is in view.
  let selected;
  window.addEventListener('scroll',()=>{
    if(!selected)return;
    const rect=selected.getBoundingClientRect();
    if(rect.bottom<bar().getBoundingClientRect().bottom||rect.top>=innerHeight){
      bar().querySelector('[aria-current]')?.removeAttribute('aria-current');
      selected=null;
    }
  },{passive:true});
  function show(id){
    const nav=bar();
    selected=null;
    observer?.disconnect();
    nav.replaceChildren();
    nav.hidden=!groups[id];
    nav.dataset.page=id||'';
    if(nav.hidden)return;
    for(const [name,key] of (id==='A1'&&document.body.classList.contains('pilot')?A1Pilot.menu:groups[id])){
      const btn=document.createElement('button');
      btn.type='button';
      btn.textContent=name;
      btn.onclick=()=>{
        if(key==='#pulseF01Pane')openBikePair(name==='왕복 후보'?'two':'all');
        const el=target(key);
        if(!el)return;
        if(['시간별 집계','일별 집계표','대여소별 진단','16건 검증','공급망 순위','추가 자료와 분석 가정','우선 점검','부족일'].includes(name)){
          const panel=el.matches('section,details')?el:el.closest('section');
          const fold=el.closest('details')||panel?.querySelector('.dt-fold');
          if(fold)fold.open=true;
        }
        jump(el);
        selected=el;
        nav.querySelector('[aria-current]')?.removeAttribute('aria-current');
        btn.setAttribute('aria-current','location');
      };
      nav.append(btn);
    }
    const top=document.createElement('button');
    top.textContent='맨 위 ↑';
    top.type='button';
    top.onclick=()=>{
      nav.querySelector('[aria-current]')?.removeAttribute('aria-current');
      window.scrollTo(0,0);
      nav.firstElementChild.focus({preventScroll:true});
    };
    nav.append(top);
    if(id==='O3'||id==='A7'){
      const sync=()=>groups[id].forEach(([,key],i)=>nav.children[i].hidden=!!target(key)?.closest('[hidden]'));
      observer=new MutationObserver(sync);
      observer.observe(document.getElementById('inventoryPane'),{subtree:true,attributes:true,attributeFilter:['hidden']});
      sync();
    }
  }
  return {show,jump,target};
})();

const Briefing = (() => {
  const groups = archiveMode ? [
    ['서울 이용 현황','A1','S1'],
    ['원인 분석','A2','A3','A4','A5'],
    ['대안 시뮬레이션','M1','M2','M3','M4'],
    ['운영과 성과','O1','O2','O3','O4'],
    ['근거 자료','R1']
  ] : [['분석 순서','A1','A2','A3','A4','A5','A8'],['직접 조회','A6','A7'],['근거 자료','R1']];
  const names = {
    S1:'적자와 비용 구조',S2:'지역·시간대별 수급 진단',
    A1:'지역·시간대별 수급 진단',A2:'주변 대체와 공급 지도',A3:'거치대 배분과 이용 효율',A4:'기상과 수요 변화',A5:'이동 경로와 재고 차이',A6:'대여소·일자별 이용 추이',A7:'재고 부족과 권장량 검증',A8:'운영 대안의 선정 근거',
    M1:'반납 안내와 포인트',M2:'거치대 이전',M3:'날씨별 인력 배치',M4:'통합 손익과 투자 회수',
    O1:'운영 종합 현황',O2:'날짜별 기록과 진단',O3:'권장 재고와 작업 계획',O4:'시범 성과와 확대 판단',
    R1:'데이터 정리'
  };
  const native = {A2:'access',A4:'weather',A6:'overview',A7:'inventory',O1:'overview',O2:'date',O3:'inventory',R1:'catalog'};
  const parent = {flows:'A5',story:'A1',operations:'O4',stock:'O1',hub:'A2',jung:'A2',zero:'A1',f01:'A5',presentation:'R1',simulation:'M1',reports:'M4'};
  const link = id => (id==='sources'||id==='R1')?'#topic=A06&table=30':pulseScreens[native[id] || id]?.href || '#view=briefing&page='+id;
  const title = id => id==='sources'?'데이터 정리':id==='presentation'?'세부 근거표':names[id] || pulseScreens[id].title;
  const go = (id,label=title(id)) => `<a href="${link(id)}">${label} →</a>`;
  const search = () => groups.flatMap(([group,...ids])=>ids.map(id=>[names[id],id+' '+group+' '+({
    A1:'지역별 수요와 재고 시간 집중 연도별 대여',A2:'대여소 진단과 공급 지도 역권',A4:'강수일 기온',A5:'왕복 후보 양방향 특정 경로 이동 편도 대여소 쌍',A6:'대여 반납 월별 일별 날짜 달력',A7:'권장 재고 부족 검증',A8:'반납지 변경 직접 이동 공급지 시범 후보'
  }[id]||''),link(id)]));
  let current;
  const get = id => document.getElementById(id);
  const page = () => get('planPage');
  async function showMovements(routes,basis){
    if(routes){
      const params=new URLSearchParams({view:'briefing',page:'A5',tab:'routes'});
      if(basis)params.set('basis',basis);
      if(!get('diagnosisTour').hidden)params.set('tour','4');
      history.replaceState(null,'','#'+params);
    }
    get('flowExplorer').hidden=false;
    get('a5BasisNote').hidden=state.flowCase!==2;
    await Movements.open(state.flowCase);
    if(routes&&current==='A5')AnalysisSections.jump(get('flowExplorer'));
  }
  function install(){
    const brand=get('pulseSidebar').querySelector('.pulse-brand');
    brand.querySelector('strong').textContent=archiveMode?'따릉이 아카이브':'따릉이 수급 분석';
    brand.href=archiveMode?'archive.html':'#view=briefing&page=A1';
    get('archiveLink').textContent=archiveMode?'아카이브 목록 ↗':'아카이브 ↗';
    if(archiveMode)get('returnAnalysis').hidden=false;
    get('planMenu').innerHTML=groups.map(([group,...items],i)=>
      `<div class="pulse-nav-label">${archiveMode?'0'+(i+1)+'　':''}${group}</div>`+
      items.map(id=>`<a href="${link(id)}" data-plan="${id}"><span aria-hidden="true">${id}</span>${names[id]}</a>`).join('')).join('');
    get('pulseSidebar').querySelector('.pulse-brand').addEventListener('click',()=>{if(matchMedia('(max-width:930px)').matches)pulseCloseMenu()});
    page().addEventListener('reset-balance',()=>{
      state.balanceArea=state.balanceWeek=0;
      draw();
    });
    page().addEventListener('input',e=>{
      if(e.target.matches('[data-param]')){
        state[e.target.dataset.param]=Number(e.target.value);
        draw();
      }
    });
    page().addEventListener('click',e=>{
      const pathButton=e.target.closest('[data-path]');
      if(pathButton){
        const geo=pathButton.closest('.magok-geo');
        if(geo){
          geo.dataset.layer=pathButton.dataset.path;
          geo.querySelectorAll('[data-path]').forEach(b=>b.setAttribute('aria-pressed',String(b===pathButton)));
          return;
        }
      }
      const routes=e.target.closest('a[href*="page=A5&tab=routes"]');
      if(routes&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){
        e.preventDefault();
        showMovements(true,new URLSearchParams(routes.hash.slice(1)).get('basis'));
        return;
      }
      const reset=e.target.closest('[data-reset]');
      if(reset){
        for(const field of reset.parentElement.querySelectorAll('[data-param]')){
          const key=field.dataset.param;
          state[key]=defaults[key];
        }
        draw();
      }
      if(e.target.closest('[data-export]'))download();
    });
  }
  const tourSteps=[
  [
    "A1",
    "0:00–0:35",
    "언제 보충해야 할까요?",
    "시간대별 부족과 회복 · 평일 아침과 저녁",
    "자전거를 가장 많이 빌리는 시간에 보충하면 될까요? 평일 저녁에는 아침보다 약 66만 건 더 빌렸습니다. 그런데 대여소가 비어 있던 비율은 아침이 11.47%로 더 높았습니다. 새로 0대가 되면 다음 정시까지 다시 채워지는 비율도 아침에는 39%에 그쳤습니다. 그래서 저는 아침에 오래 비는 곳부터 봤습니다. 그때 근처에서라도 빌릴 수 있었을까요?"
  ],
  [
    "A2",
    "0:35–1:15",
    "근처 안내로 해결될까요?",
    "세 반경 공통 표본 · 500m와 1km 비교",
    "빈 대여소 주변에서 다섯 대 이상 남은 곳을 찾았습니다. 세 반경을 모두 비교할 수 있는 관측 중 약 4분의 1은 500미터 안에 그런 곳이 없었습니다. 1킬로미터까지 넓혀도 대안이 없으면 열 번 중 여덟 번은 다음 정시에도 비어 있었습니다. 가까이 자전거가 있으면 그쪽을 안내할 수 있습니다. 주변까지 비었다면 밖에서 자전거가 들어와야 합니다. 그렇다면 거치대를 옮기면 해결될까요?"
  ],
  [
    "A3",
    "1:15–1:45",
    "거치대를 옮기기 전에 무엇을 봐야 할까요?",
    "거치대 이전 전 재고 취약성 · 284곳",
    "대여 상위 10%에 대여의 30.7%가 몰렸는데, 거치대 비중은 12.8%였습니다. 이용이 적은 곳에서 거치대를 옮기면 될까요? 하위권 505곳 중 284곳도 평균보다 자주 비었습니다. 이런 곳은 빌릴 자전거가 없어 실적이 낮았을 수 있습니다. 먼저 자전거 자체를 어떻게 채울지 살펴봤습니다."
  ],
  [
    "A4",
    "1:45–2:05",
    "보충 인력은 날씨에 맞춰 줄여도 될까요?",
    "강수 287시간과 건조 비교군",
    "날씨에 따라 보충 인력을 조정할 수 있을까요? 조건을 맞춘 강수 287시간에서 대여는 약 81% 적었고 0대율은 1.74%포인트 낮았습니다. 대여 감소만으로 실제 보충 업무가 얼마나 줄었는지 판단하기 어렵습니다."
  ],
  [
    "A5",
    "2:05–2:25",
    "오전 9시 재고는 거래만으로 설명될까요?",
    "오전 9시 · 1대 이상 재고 불일치율",
    "거래로 계산한 재고와 실제 재고가 한 대 이상 다른 비율은 오전 9시에 11.29%로 가장 높았습니다. 정비와 기록 지연도 섞일 수 있습니다. 그래서 같은 아침에 두 곳의 재고가 어떻게 달라지는지 직접 봤습니다."
  ],
  [
    "A8",
    "2:25–4:00",
    "출근길에 누가 반납지를 바꿀까요?",
    "아침 실측 → 이동 경로 → 모의 근거 → 전체 비교",
    "9월 3일 오전 9시, 공항초등학교 건너편은 0대인데 마곡역 7번 출구에는 82대가 있었습니다. 학교 쪽이 빈 43일 중 42일은 역에 다섯 대 이상이 있었습니다. 그렇다면 역에 반납할 사람이 학교까지 갈까요? 두 곳은 직선으로 475미터지만 학교에 반납하고 역까지 걸어오면 약 645미터, 9분 가까이 걸립니다. 환승이 급한 사람보다는 학교 방향으로 계속 갈 사람에게 먼저 제안하는 게 합리적입니다. 그럼 화면의 27.3%는 어떻게 나왔을까요? 85일 중 37일에 반납 변경을 권할 수 있다고 보고, 완료당 300원, 수락률 10%, 하루 최대 한 대, 아침 9시까지 남을 확률 80%를 가정했습니다. 모의 결과를 일수로 바꾸면 43일이던 빈 날이 약 23일로 줄어듭니다. 그래서 실측 50.6%와 모의 27.3%가 나온 겁니다. 전체 16건에서도 공급지 부족을 늘리지 않고 개선한 사례가 반납지 변경은 여덟 건 중 일곱 건, 직접 이동은 다섯 건이었습니다. 다만 300원에 실제로 열 명 중 한 명이 응할지는 모릅니다. 그래서 우회 시간별로 안내만 한 경우와 포인트를 더한 경우의 완료율을 비교하자는 제안입니다."
  ]
];
  function diagnosisTour(p){
    const bar=get('diagnosisTour');
    const step=tourSteps.findIndex(row=>row[0]===current);
    const active=!archiveMode&&p.get('tour')==='4'&&step>=0;
    get('startDiagnosis').hidden=active||!['S2','A1'].includes(current);
    get('fullBrief').hidden=!archiveMode||current!=='A1';
    if(archiveMode)get('startDiagnosis').hidden=true;
    bar.hidden=!active;
    bar.replaceChildren();
    bar.setAttribute('aria-label','수급 불균형 진단 · 4분');
    if(!archiveMode&&p.has('evidence'))return AnalysisPath.sync(p,bar);
    if(!active)return;
    const [,time,question,caption,script]=tourSteps[step];
    const jump=(n,label)=>`<a href="${link(tourSteps[n][0])}&tour=4">${label}</a>`;
    bar.innerHTML=`<div><strong>${time}　${question}</strong>
      <nav aria-label="수급 불균형 진단 순서">
      ${step?jump(step-1,'이전'):''}
      <button type="button" aria-expanded="false" aria-controls="diagnosisScript">대본</button>
      ${step<tourSteps.length-1?jump(step+1,tourSteps[step+1][0]+' '+names[tourSteps[step+1][0]]+' →'):''}
      <a href="${link(current)}">${step===tourSteps.length-1?"발표 마침":"종료"}</a></nav></div>
      <small>${step+1} / ${tourSteps.length}　${caption}</small><p id="diagnosisScript" hidden>${script}</p>`;
    const chart={A1:'시간대별 부족과 회복',A2:'#axMapStation',A3:'거치대 이전 전',A4:'#wxKpis',A5:'#hb',A8:'평일 아침 실측'}[current];
    if(chart){
      const jumpChart=document.createElement('button');
      jumpChart.textContent='차트로 이동 ↓';
      jumpChart.onclick=()=>{
        const target=chart.startsWith('#')?document.querySelector(chart):[...page().querySelectorAll('.bp-card h2')].find(h=>h.textContent.startsWith(chart));
        if(target)AnalysisSections.jump(current==='A2'?target.closest('section'):target);
      };
      bar.querySelector('small').append(jumpChart);
    }
    const button=bar.querySelector('nav button');
    button.onclick=()=>{
      const text=get('diagnosisScript');
      text.hidden=!text.hidden;
      button.setAttribute('aria-expanded',String(!text.hidden));
    };
    window.scrollTo(0,0);
  }
  function sync(view,screen,p){
    const custom=view==='briefing';
    const requested=p.get('page');
    current=custom ? (Object.hasOwn(names,requested)&&!Object.hasOwn(native,requested)?requested:'A1')
      : view==='axhub'||view==='hub'?'A2':parent[screen]||Object.keys(native).find(k=>native[k]===screen)||'R1';
    if(current==='S2')current='A1';
    if(['date','overview','stock'].includes(screen))current=archiveMode?(screen==='date'?'O2':'O1'):'A6';
    if(screen==='inventory')current=archiveMode?'O3':'A7';
    const trend=!archiveMode&&current==='A6'&&screen!=='stock';
    for(const el of get('planMenu').querySelectorAll('a')){
      if(el.dataset.plan===current)el.setAttribute('aria-current','page');
      else el.removeAttribute('aria-current');
    }
    diagnosisTour(p);
    document.body.classList.toggle('pilot',!archiveMode&&custom&&current==='A1'&&p.get('tour')!=='4');
    const a5=custom&&current==='A5';
    get('a5Intro').hidden=!a5;
    if(a5&&!archiveMode){
      get('pulseF01Pane').hidden=false;
      loadBikePairs();
    }
    AnalysisSections.show(custom||trend||screen===native[current]||screen==='jung'?current:null);
    const heading=get('pulseSectionLabel');
    if(custom||trend||screen===native[current]||screen==='jung')heading.textContent=names[current];
    if(screen==='catalog'&&p.get('topic')==='A06')heading.textContent='데이터 정리';
    if(screen==='presentation')heading.textContent='세부 근거표와 산출 기준';
    document.title=heading.textContent+(archiveMode?' | 따릉이 아카이브':' | 따릉이 수급 분석');
    AnalysisHelp.screen(heading,current);
    Reader.display(document.body.classList.contains('pilot')?null:current);
  }
  function open(p){
    if(document.body.classList.contains('pilot')){
      A1Pilot.open(page(),{rows,num},p);
      window.scrollTo(0,0);
      return;
    }
    if(p.get('tour')==='4'||p.has('evidence')){
      const keys={A8:['minGain','morningDay'],A1:['area','rank','metric','heat'],A3:['rackArea','coverage','rackOrder'],A5:['balanceArea','balanceWeek','residualCut','flowCase']};
      for(const key of keys[current]||[])state[key]=defaults[key];
    }
    draw();
    if(current==='A5'){
      const tab=p.get('tab');
      showMovements(tab==='routes',p.get('basis')).then(()=>{
        if(current==='A5'&&!archiveMode&&['pair','round'].includes(tab)){
          openBikePair(tab==='pair'?'all':'two');
          AnalysisSections.jump(get('pulseF01Pane'));
        }
      });
    }
    window.scrollTo(0,0);
  }
  const rows = id => data.tables.find(t=>t.id===String(id)).rows;
  const num = v => parseFloat(v.replaceAll(',',''));
  const fmt = (v,d=0)=>v.toLocaleString('ko-KR',{maximumFractionDigits:d,minimumFractionDigits:d});
  const card = (heading,body,foot='')=>`<section class="panel bp-card"><h2>${heading}</h2>${body}${foot?`<div class="bp-foot">${foot}</div>`:''}</section>`;
  const grid = (...items)=>`<div class="bp-grid">${items.join('')}</div>`;
  const note = (t,...ids)=>`<div class="bp-note"><strong>${t}</strong>${ids.length?`<details class="story-more"><summary>관련 분석 더 보기</summary>${ids.map(id=>go(id)).join('')}</details>`:''}</div>`;
  const metrics = (...items)=>`<div class="bp-kpi">${items.map(([label,v,id])=>`<${id?'a href="'+link(id)+'"':'div'}><span>${label}</span><b>${v}</b></${id?'a':'div'}>`).join('')}</div>`;
  const table = (cols,body)=>`<div class="bp-table"><table><thead><tr>${cols.map(c=>`<th>${c}</th>`).join('')}</tr></thead><tbody>${body.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const bars = (items,max=Math.max(...items.map(i=>Math.abs(i[1]))))=>`<div class="bp-bars">${items.map(([k,n,v])=>`<div><span>${k}</span><i><b style="width:${100*Math.abs(n)/(max||1)}%" class="${n<0?'negative':''}"></b></i><strong>${v}</strong></div>`).join('')}</div>`;
  function columns(labels,values,unit,places=0){
    const max=Math.max(...values);
    return `<div class="bp-cols">${values.map((v,i)=>`<div title="${labels[i]} · ${fmt(v,places)}${unit}"><b>${fmt(v,places)}</b><i class="${v===max?'peak':''}" style="height:${v/(max||1)*78}%"></i><span>${labels[i]}</span></div>`).join('')}</div>`;
  }
  const defaults={morningDay:morningStock.findIndex(r=>r[0]==="2025-09-03"),minGain:0,rackArea:0,coverage:0,rackOrder:0,flowCase:0,residualCut:0,balanceArea:0,balanceWeek:0,flowWeek:0,area:0,rank:0,heat:0,route:0,reward:150,response:35,exposures:10000,shift:30,limit:2023,flex:50,work:12.5,realized:100,expense:1.7235,metric:0,phase:0};
  const state={...defaults};
  const choose=(key,label,values)=>`<label>${label}<select data-param="${key}">${values.map((v,i)=>`<option value="${i}" ${state[key]===i?'selected':''}>${v}</option>`).join('')}</select></label>`;
  const slider=(key,label,max,unit,step=1)=>`<label>${label} <output>${state[key]}${unit}</output><input type="range" min="0" max="${max}" step="${step}" data-param="${key}" value="${state[key]}"></label>`;
  const controls=(...fields)=>`<div class="bp-controls">${fields.join('')}<button data-reset>기본값</button></div>`;
  const months=()=>rows(2).map(r=>r[0].replace('월',''));
  const demand=()=>rows(2).map(r=>num(r[1])/10000);
  const rates=()=>rows(2).map(r=>num(r[4]));
  function summary(){
    const area=state.area, label=overviewData.areas[area][0];
    const districts=rows(5).filter(r=>r[0].endsWith('구'));
    const k=[2,5,8,9][state.rank];
    const sortNames=['연간 0대율 높은 순','다음 정시 회복률 낮은 순','평일 아침 0대율 높은 순','평일 저녁 0대율 높은 순'];
    const sorted=districts.slice().sort((a,b)=>(num(b[k])-num(a[k]))*(k===5?-1:1));
    const selected=sorted.findIndex(r=>r[0]===label);
    const subset=sorted.slice(0,5);
    if(selected>=5)subset.push(sorted[selected]);
    const context=selected<0? '서울 전체와 비교하려면 자치구를 선택하세요.':
      `${label}은 25개 구 중 ${selected+1}번째입니다. 평일 아침 ${sorted[selected][8]}, 저녁 ${sorted[selected][9]}로 시간대별 부족 정도가 다릅니다.`;
    return controls(choose('area','분석 지역',overviewData.areas.map(a=>a[0])),choose('rank','자치구 비교 기준',sortNames))+
      '<div id="bpTrend" aria-live="polite">지역별 관측 자료를 계산하고 있습니다.</div>'+
      (archiveMode?'':card('서울 연도별 대여량 · 만 건',bars([['2023년',4491,'4,491만'],['2024년',4385,'4,385만'],['2025년',3737,'3,737만']]),
      '서울 전체 연간 대여는 2023년보다 2025년에 약 754만 건(16.8%) 적었습니다. 연도별 수치는 최종보고서 31쪽의 만 건 단위 반올림값이며 위 지역 필터를 적용하지 않습니다.'))+
      grid(card('자치구 비교 · '+sortNames[state.rank],bars(subset.map(r=>[(sorted.indexOf(r)+1)+'위 '+r[0],num(r[k]),r[k]])),context+'　'+go('stock','재고 상세')),
      card('시간대별 대체 없음률 · 서울 전체',bars(rows(3).map(r=>{
        const [no,total]=r[5].split('/').map(num);
        return [r[0],100*no/total,fmt(100*no/total,2)+'%'];
      })),'시간대는 서로 겹칩니다. 단기 0대 중 500m 내 재고 5대 이상인 곳이 없는 비율입니다.　<a href="#view=overview&focus=access&area='+encodeURIComponent(label)+'">'+label+' 반경별 비교 →</a>'))+
      timing();
  }
  async function loadTrend(){
    const root=get('bpTrend'),idx=state.area;
    if(!root||current!=='A1')return;
    const exportButton=page().querySelector('[data-export]');
    exportButton.disabled=true;
    try{
      const {name,days,annual:a}=await loadOverviewArea(idx);
      if(!root.isConnected)return;
      const monthly=Array.from({length:12},()=>oVec());
      days.forEach((row,d)=>{
        const m=new Date(Date.UTC(2025,0,d+1)).getUTCMonth();
        row.forEach((x,k)=>monthly[m][k]+=x);
      });
      const rides=monthly.map(r=>r[4]/10000),zero=monthly.map(r=>oRate(r[1],r[0]));
      const peak=v=>v.indexOf(Math.max(...v))+1;
      const peakDay=days.reduce((best,row,d)=>{
        if(row[0]&&hMonths[d]===peak(zero)&&(!best||row[1]/row[0]>best.value))return {date:hDates[d],value:row[1]/row[0]};
        return best;
      },null);
      const dateLink='#view=date&area='+idx+'&month='+peak(zero)+(peakDay?'&date='+peakDay.date:'');
      const diff=oRate(a[1],a[0])-100*2585440/24188026;
      const ratio=(x,y)=>y?fmt(100*x/y,2)+'%':'판정 보류';
      root.innerHTML=metrics(['연간 대여',fmt(a[4])+'건'],['자전거가 없던 비율',ratio(a[1],a[0])],['한 시간 뒤 다시 채워진 비율',ratio(a[16],a[15])],['500m 안에 5대 이상 남은 곳 없음',ratio(a[13]-a[12],a[13])])+
        note(`${name}의 대여는 ${peak(rides)}월, 정시 0대율은 ${peak(zero)}월에 가장 높았습니다. ${idx?`연간 0대율은 서울 전체보다 ${fmt(Math.abs(diff),2)}%p ${diff>0?'높습니다':'낮습니다'}.`:'장기 0대를 제외하면 연간 0대율이 10.69%에서 8.24%로 낮아집니다.'}`)+
        grid(card(name+' · 월별 대여량',columns(months(),rides,'만 건',idx?1:0),'단위 만 건 · 월별 일수와 기상 조건을 함께 확인하세요.　'+go('A4')),
        card(name+' · 월별 정시 0대율',columns(months(),zero,'%',1),`유효 정시 관측 ${fmt(a[0])}회 중 0대 ${fmt(a[1])}회　<a href="${dateLink}">가장 자주 빈 달의 기록 →</a>`))+
        '<details open class="panel bp-raw"><summary>월별 집계와 계산 기준 보기</summary>'+table(['월','대여','0대 / 유효 관측','회복 / 후속 관측','대체 없음 / 판정'],monthly.map((r,i)=>[i+1+'월',fmt(r[4]),fmt(r[1])+' / '+fmt(r[0]),fmt(r[16])+' / '+fmt(r[15]),fmt(r[13]-r[12])+' / '+fmt(r[13])]))+'</details>';
      const msg=root.querySelector('.bp-note');
      const near=ratio(a[13]-a[12],a[13]);
      const action=idx?(diff>0?'서울 평균보다 0대율이 높은 지역입니다. 회복이 느린 대여소부터 500m 안의 대체 재고를 점검하세요.':'지역 평균에 가려지는 출퇴근 시간대의 부족을 대여소별로 확인하세요.'):'아래 자치구 비교에서 0대율이 높은 지역을 선택하고 다음 정시 회복률도 낮은지 확인하세요.';
      root.insertAdjacentHTML('afterbegin',insights(name,[...msg.innerText.trim().split(/(?<=다\.)\s+/),'다음 정시 회복률 '+ratio(a[16],a[15])+' · 500m 안에 5대 이상 남은 곳이 없는 비율 '+near],[
        '신규 0대 중 다음 정시까지 확인한 '+fmt(a[15])+'회에서 '+fmt(a[16])+'회 재고가 회복됐습니다.',
        action,
        '대체 없음은 단기 0대 중 500m 판정 '+fmt(a[13])+'회 기준입니다. 반경별 비교에서는 세 거리 모두 관측된 경우만 사용합니다.'
      ]));
      msg.remove();
      AnalysisStory.render(root.querySelector('.lens-summary'),[
        '가장 많이 빌린 달과 대여소가 가장 자주 빈 달이 같았을까요?',
        name+'에서 가장 많이 빌린 달은 '+peak(rides)+'월, 대여소가 가장 자주 빈 달은 '+peak(zero)+'월입니다. '+(idx?'새로 빈 대여소 중 한 시간 뒤에 자전거가 있던 비율은 '+ratio(a[16],a[15])+'입니다. '+action:'아침에 자주 비고 다시 채워지는 데 오래 걸리는 곳부터 살펴보세요.'),
        '하루 미만으로 비었던 때 중 500m 안에 5대 이상 남은 곳이 없었던 비율은 '+near+'입니다. 주변까지 부족한 구역을 찾아 지도에서 공급 후보를 확인합니다.',
        name+' 주변 대체와 공급 지도 보기',link('A2')+'&area='+encodeURIComponent(name)
      ]);
      AnalysisHelp.attach(root,current);
      exportButton.disabled=false;
    }catch(err){root.textContent='지역별 관측 자료를 불러오지 못했습니다. 일자별 기록을 확인하세요.';console.error(err)}
  }

  function finance(){
    const years=['2023','2024','2025'];
    const alternatives=card('수입 확대 방안의 제약',table(['방안','기초자료','추가 확인'],[['요금 인상','약 40%가 이용 포기 의향','설문 표본과 실제 이탈률'],['광고 유치','2022년 시범 공모 유찰','당시 조건과 신규 수요']]),'사업안 3쪽 인용 · 결산 원표와 조사 문항 확인 필요');
    return grid(card('연간 운영 적자 · 억 원',columns(years,[109,127,176],'억 원'),'사업 기초자료 · 2년간 67억 원 증가'),card('대여 한 건당 평균 적자 · 원',columns(years,[243,290,471],'원'),'연간 적자 ÷ 대여 건수 · 추가 대여의 한계비용과 구분'))+
      card('연도별 대여량',bars(years.map((y,i)=>[y,[4491,4385,3737][i],fmt([4491,4385,3737][i])+'만 건'])))+
      alternatives+note('이용량이 줄고 운영 적자는 증가했습니다. 재배치 작업과 인력 비용을 각각 검토하세요.','S2','M4');
  }
  function heatCard(){
    return card('요일·시각별 관측 · 서울 전체',choose('heat','비교할 지표',['정시 0대율','시간당 평균 대여','500m 대체 없음률'])+
      '<div class="ov-heat-scroll"><div id="planHeat" class="ov-heat"></div></div><p id="planHeatDetail" aria-live="polite">관측 자료를 불러오는 중입니다.</p>',
      '진할수록 값이 큽니다. 칸을 선택해 관측 분모를 확인하세요. 빈칸은 판정 가능한 관측이 없는 경우입니다.');
  }
  function loadHeat(){
    const target=get('planHeat'), detail=get('planHeatDetail'), metric=state.heat;
    if(!target)return;
    loadOverviewArea(0).then(source=>{
      if(target.isConnected && metric===state.heat)renderSummaryHeat(source,['zero','rent','near'][metric],target,detail);
    }).catch(()=>{detail.textContent='정시 관측을 읽을 수 없습니다. 날짜별 기록에서 확인하세요.'});
  }
  function timing(){
    const sets=[rates(),demand(),rows(2).map(r=>num(r[6]))], units=['%','만 건','만 건'];
    const i=state.metric,v=sets[i],top=v.indexOf(Math.max(...v));

    return '<h2 class="analysis-break">서울 전체의 시간대별 부족과 회복</h2>'+
      card('시간대별 부족과 회복',table(['시간대','대여','0대율','다음 정시 회복'],rows(3).map(r=>[r[0],r[2],r[3],r[6]])),
        '평일 아침은 저녁보다 대여가 66만 건 적지만 0대율은 1.62%p 높고 다음 정시 회복률은 9.45%p 낮습니다. 시간 구간끼리 겹치므로 합산하지 않습니다.　'+go('date')+'　'+go('overview'))+
      heatCard()+
      '<h2 class="analysis-break">서울 전체의 월별 지표와 장기 0대</h2>'+
      controls(choose('metric','월별 지표',['정시 0대율','대여량','위치 변경 후보']))+
      metrics(['정시 0대율','10.69%'],['장기 0대 제외','8.24%'],['다음 정시 회복','41.27%'],['유효 관측','2,418.8만 회'])+
      grid(card('서울 월별 비교 · '+units[i],columns(months(),i===2?v.map(n=>n/10000):v,units[i],i===0?1:0),`${top+1}월이 ${fmt(i===2?v[top]/10000:v[top],2)}${units[i]}로 가장 높습니다.　${go('stock')}`),
      card('연속 길이별 0대 관측 비중',bars(rows(6).map(r=>[r[0],num(r[3]),r[3]])),'24회 이상 연속 관측은 휴지·정비 이력을 확인하세요.　'+go('zero')))+
      note(i===2?'위치 변경 후보에는 정비와 회수도 포함될 수 있습니다. 배차 기록과 대조하세요.':'24회 이상 연속 0대를 제외하면 서울 0대율이 2.45%p 낮아집니다. 장기 휴지·정비 이력을 먼저 점검하세요.','A3','A4','A6')+
      (archiveMode?'<details open class="panel bp-raw"><summary>별도 재고 모형의 추정치</summary>연간 대여 불가 339만 회, 넘침 349만 회로 추정하며 넘침의 45%는 평일 6개 시간대에 집중됩니다. 재현에는 91일 모형 원표가 필요합니다.</details>':
       card('0대율과 회복률의 해석','0대율은 유효한 정시 관측에서 자전거가 없던 비율입니다. 회복률은 새로 0대가 된 뒤 다음 정시에 재고가 다시 생긴 비율입니다. 두 지표의 분모는 다릅니다.','정시 사이의 재고 변화와 대여 포기 인원은 이 두 지표로 확인할 수 없습니다.'));
  }
  let story;
  function insights(scope,items,advice,narrative){
    if(narrative)story=narrative;
    return `<aside class="pulse-advice lens-summary" aria-live="polite"><h2>분석 결과 <small>${scope}</small></h2><ul class="pulse-insight-list">${items.map(x=>`<li>${x}</li>`).join('')}</ul>${advice?`<details open><summary>해석과 제언</summary><dl>${['근거와 해석','운영 제언','검증할 것'].map((label,i)=>`<div><dt>${label}</dt><dd>${advice[i]}</dd></div>`).join('')}</dl></details>`:''}</aside>`;
  }
  let racks;
  function stationSample(){
    if(racks)return racks;
    const {audit,stations}=pulseManifest.inventory;
    const records=new Map(audit.cases.map(r=>[r.id,r]));
    racks=stations.filter(s=>s[6]==='2025-12-31'&&s[5]>0&&records.has(s[0])).map(([id,name,district,,,slots])=>{
      const {rentals,returns,observed,zero,long}=records.get(id);
      return {id,name,district,slots,rentals,returns,observed,zero,long,use:rentals/slots/365};
    });
    return racks;
  }
  const sumKey=(arr,k)=>arr.reduce((sum,r)=>sum+r[k],0);
  const share=(x,y)=>y?fmt(x*100/y,2)+'%':'미관측';
  const safe=str=>str.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  function capacity(){
    const scope=overviewData.areas[state.rackArea][0];
    const base=stationSample().filter(r=>!state.rackArea||r.district===scope);
    const sample=base.filter(r=>!state.coverage||r.observed>=.9*8760);
    const slots=sumKey(sample,'slots'),trips=sumKey(sample,'rentals');
    const total=sumKey;
    const group=arr=>{
      const n=total(arr,'slots'),rides=total(arr,'rentals');
      return {n,rides,rate:rides/n/365,cap:n/slots*100,demand:rides/trips*100,
        zero:share(total(arr,'zero'),total(arr,'observed'))};
    };
    const ranked=[...sample].sort((a,b)=>b.rentals-a.rentals||a.id.localeCompare(b.id));
    const upper=Math.round(ranked.length*.1),lower=Math.round(ranked.length*.2);
    const buckets=[ranked.slice(0,upper),ranked.slice(upper,-lower),ranked.slice(-lower)];
    const [high,mid,low]=buckets.map(group),avg=trips/slots/365;
    const deciles=[...sample].sort((a,b)=>a.use-b.use||a.id.localeCompare(b.id));
    const splits=Array.from({length:11},(_,i)=>Math.floor(sample.length/10)*i+Math.min(i,sample.length%10));
    const bottom=group(deciles.slice(0,lower)), upperByUse=group(deciles.slice(Math.ceil(sample.length*.9)));
    const means=splits.slice(0,10).map((v,i)=>total(deciles.slice(v,splits[i+1]),'use')/(splits[i+1]-v));
    const accum=[10,20,30,40,50,60,70,80,90,100].map(p=>group(ranked.slice(0,Math.round(p*ranked.length/100))));
    const sorted=[...sample].sort([(a,b)=>b.use-a.use,(a,b)=>a.use-b.use,(a,b)=>(b.observed?b.zero/b.observed:-1)-(a.observed?a.zero/a.observed:-1),(a,b)=>b.returns-b.rentals-a.returns+a.rentals][state.rackOrder]);
    const indexes=['상위 10%','중간 70%','하위 20%'];
    const links=r=>`<a href="#view=axmap&area=${encodeURIComponent('d'+r.district)}&station=${r.id}" title="지도에서 확인">${safe(r.name)} ↗</a>`;
    const grouped=[high,mid,low];
    // Require consistent coverage before comparing exposure to short stockouts.
    const reliable=r=>r.observed>=.9*8760&&r.observed>r.long;
    const rate=r=>(r.zero-r.long)/(r.observed-r.long);
    const stable=ranked.filter(reliable);
    const benchmark=(total(stable,'zero')-total(stable,'long'))/(total(stable,'observed')-total(stable,'long'));
    const exposure=buckets.map((bucket,i)=>{
      const valid=bucket.filter(reliable);
      const risk=valid.filter(r=>rate(r)>benchmark).sort((a,b)=>rate(b)-rate(a));
      return {valid,risk,missing:bucket.length-valid.length,label:indexes[i]};
    });
    const protect=exposure[2];
    const strict=r=>r.observed-r.long>=8760*.9;
    const strictSet=stable.filter(strict),strictLow=protect.valid.filter(strict);
    const strictRate=(total(strictSet,'zero')-total(strictSet,'long'))/(total(strictSet,'observed')-total(strictSet,'long'));
    const strictCount=strictLow.filter(r=>rate(r)>strictRate).length;
    const strictText=strictLow.length?
      `장기 0대를 뺀 뒤에도 연간 90% 이상의 관측이 남은 대여소만 비교하면 하위군 ${strictLow.length}곳 중 ${strictCount}곳(${share(strictCount,strictLow.length)})이 이 표본의 평균 ${fmt(strictRate*100,2)}%를 넘습니다.`:
      '장기 0대 제외 후 관측률 90%를 충족하는 하위군이 없어 추가 비교를 보류합니다.';
    const review=exposure.flatMap(({risk,label},i)=>risk.slice(0,4).map(r=>[label,links(r),fmt(r.use,2),share(r.zero-r.long,r.observed-r.long),fmt(r.returns-r.rentals),!strict(r)?'운영 이력 확인':i===2?'이전 보류 검토':'시간별 보충 검토']));
    const riskLabel=r=>!reliable(r)?'판정 보류':rate(r)>benchmark?'평균 초과':'평균 이하';

    const balance=grouped.map((g,i)=>`<div class="lens-row"><strong>${indexes[i]}</strong><div><i style="width:${g.cap}%"></i><i style="width:${g.demand}%"></i></div><span>${fmt(g.cap,1)}%<br>${fmt(g.demand,1)}%</span></div>`).join('');
    return insights(scope+' · 연말 등록 기준',[
      `대여 상위 ${upper}곳에 전체 칸의 ${fmt(high.cap,1)}%가 있고, 대여의 ${fmt(high.demand,1)}%가 발생했습니다.`,
      `칸당 일평균 대여는 상위군 ${fmt(high.rate,2)}회, 하위군 ${fmt(low.rate,2)}회입니다.`,
      `하위군 정시 0대율은 ${low.zero}입니다. 대여가 적은 원인이 재고 부족인지 먼저 확인하세요.`],[
        `상위군의 대여 비중과 등록 칸 비중 차이는 ${fmt(high.demand-high.cap,1)}%p입니다. 연말 칸 수로 계산해 연중 증설은 반영하지 못합니다.`,
        high.demand>high.cap?'상위군 중 반납이 몰리는 곳은 거치 공간 확대를, 0대가 잦은 곳은 자전거 보충을 먼저 검토하세요.':'상위군 일괄 증설을 보류하고 대여소별 순반납과 시간대별 재고를 확인하세요.',
        strictText],[
        '거치대가 수요에 맞게 배분됐는지 보려고 대여 상위 10%의 이용 비중을 등록 칸 비중과 비교했습니다.',
        `${scope}에서 대여가 많은 상위 10% 대여소가 전체 대여의 ${fmt(high.demand,1)}%를 차지합니다. 이곳에 설치된 거치대는 전체의 ${fmt(high.cap,1)}%입니다. `+(high.demand>high.cap?'거치대를 옮기기 전에 반납할 자리가 실제로 모자란지 확인해야 합니다.':'상위군 일괄 증설을 뒷받침할 격차가 보이지 않습니다.'),
        protect.valid.length?`대여 하위군 중 비교 가능한 ${protect.valid.length}곳에서 ${protect.risk.length}곳은 장기 0대를 뺀 뒤에도 선택 지역 평균보다 자주 비었습니다. 이곳은 칸을 옮기기 전에 공급 부족부터 확인합니다.`:'하위군에서 관측률 90%를 충족하고 장기 0대를 제외할 수 있는 대여소가 없어 이전 판단을 보류합니다.',
        scope==='서울 전체'?'대여소 진단과 공급 지도 보기':scope+' 공급 지도 보기',scope==='서울 전체'?'#view=workbench&section=map':'#view=axmap&area='+encodeURIComponent('d'+scope)
      ])+
      controls(choose('rackArea','분석 지역',overviewData.areas.map(r=>r[0])),choose('coverage','관측 범위',['연말 등록 전체','연간 정시 관측 90% 이상']),choose('rackOrder','대여소 정렬',['칸당 대여 높은 순','칸당 대여 낮은 순','0대율 높은 순','순반납 많은 순']))+
      metrics(['분석 대여소',fmt(sample.length)+'곳'],['등록 거치대',fmt(slots)+'칸'],['연간 대여',fmt(trips)+'건'],['칸당 일평균',fmt(avg,2)+'회'])+
      grid(card('이용 순위별 거치대와 대여 비중','<div class="lens-key">등록 칸 비중　<span>대여 비중</span></div>'+balance,'총대여 기준으로 정렬했습니다. 두 비중의 격차가 큰 집단부터 공급 여력을 확인하세요.'),
        card('칸당 이용량 순 10분위 · 회',columns(means.map((_,i)=>i+1),means,'회',2),'각 대여소의 칸당 일평균을 낮은 순으로 배열한 뒤 10개 집단 안에서 평균을 냈습니다.'))+
      card('칸당 이용 하위 20%가 차지한 거치대와 대여',bars([['거치대 비중',bottom.cap,fmt(bottom.cap,1)+'%'],['대여 비중',bottom.demand,fmt(bottom.demand,1)+'%']],Math.max(20,bottom.cap,bottom.demand)),
        '칸당 대여 상위 '+fmt(sample.length-Math.ceil(sample.length*.9))+'곳은 '+fmt(upperByUse.n)+'칸으로 대여의 '+fmt(upperByUse.demand,1)+'%를 담당했습니다. 칸당 하루 대여가 가장 적은 '+fmt(lower)+'곳에 '+fmt(bottom.n)+'칸이 있고 연간 '+fmt(bottom.rides)+'건을 빌렸습니다. 아래 총대여 순위와는 대상이 다릅니다. 자주 비었던 곳은 칸을 옮기기 전에 공급 부족부터 확인하세요.')+
      card('이용 집단별 수급 비교',table(['대여 순위','대여소','등록 칸','연간 대여','대여 비중 − 칸 비중','칸당 일평균','정시 0대율'],grouped.map((g,i)=>[indexes[i],fmt(buckets[i].length),fmt(g.n),fmt(g.rides),fmt(g.demand-g.cap,2)+'%p',fmt(g.rate,2)+'회',g.zero])),
        '집단의 총대여 ÷ 등록 칸 합계 ÷ 365일입니다. 양의 격차는 칸 수보다 이용이 집중됐다는 뜻이며 반납 실패를 직접 측정하지 않습니다.')+
      card('거치대 이전 전 재고 취약성 점검',table(['대여 순위','판정 가능','평균 초과','초과 비율','판정 보류'],exposure.map(({label,valid,risk,missing})=>[label,fmt(valid.length)+'곳',fmt(risk.length)+'곳',share(risk.length,valid.length),fmt(missing)+'곳'])),
        '선택 범위의 연간 관측률 90% 이상 대여소에서 24회 이상 연속 0대를 분자와 분모에서 제외했습니다. 기준은 유효 관측을 합산한 0대율 '+(stable.length?fmt(benchmark*100,2)+'%':'산출 불가')+'입니다. 평균 초과는 현장 확인을 위한 선별 기준입니다.')+
      grid(card('장기 0대 제외 후 평균을 넘는 대여소 비율',bars(exposure.map(({label,risk,valid})=>[label,valid.length?risk.length*100/valid.length:0,share(risk.length,valid.length)]),100),
        '각 집단에서 판정 가능한 대여소를 분모로 사용합니다. 대여량이 적은 지점도 자전거가 부족하면 추가 대여가 어려워집니다.'),
      card('관측 기준을 더 엄격하게 적용하면',table(['하위군 기준','평균 초과 / 판정','비율'],[['장기 0대 제외 전 관측률 90% 이상',protect.risk.length+' / '+protect.valid.length,share(protect.risk.length,protect.valid.length)],['제외 후 관측률 90% 이상',strictCount+' / '+strictLow.length,share(strictCount,strictLow.length)]]),strictText))+
      card('우선 점검 대여소 · 집단별 최대 4곳',review.length?table(['대여 순위','지도에서 확인','칸당 일 대여','장기 제외 0대율','반납 − 대여','점검 방향'],review):'평균을 초과한 대여소가 없습니다.',
        '장기 제외 0대율이 높은 순입니다. 연간 순반납이 양수여도 출근 시간에는 비어 있을 수 있습니다. 지점명을 눌러 시간별 기록과 주변 공급 후보를 확인하세요.')+
      grid(card('대여 집중도 · 상위 누적 비중',columns(accum.map((_,i)=>(i+1)*10+'%'),accum.map(r=>r.demand),'%',1),'대여소 상위 20%가 대여의 '+fmt(accum[1].demand,1)+'%를 차지합니다. 가로축은 대여량 순 누적 대여소 비율입니다.'),
        card('대여 순위별 칸당 일평균 · 회',columns(indexes,grouped.map(g=>g.rate),'회',2),'같은 그룹에서 칸 수가 큰 대여소의 영향이 더 큽니다. 칸당 이용량 순 10분위와 집계 방식이 다릅니다.'))+
      card('대여소별 이용과 부족 진단','<div class="lens-scroll">'+table(['대여소 · 지도 연결','자치구','등록 칸','대여','반납 − 대여','칸당 하루','0대율','장기 제외','관측률','지역 기준'],sorted.map(r=>[links(r),r.district,r.slots,fmt(r.rentals),fmt(r.returns-r.rentals),fmt(r.use,2),share(r.zero,r.observed),share(r.zero-r.long,r.observed-r.long),share(r.observed,8760),riskLabel(r)]))+'</div>',
        `${fmt(sample.length)}곳 표시 · 관측 조건으로 ${base.length-sample.length}곳 제외. 대여소 이름을 누르면 해당 지점의 시간별 재고와 주변 공급 후보를 확인합니다.`)+
      (archiveMode?(      '<details open class="panel bp-raw"><summary>기존 사업안과 집계 기준 비교 · 서울 고정</summary>'+
      table(['구분','상위 10%','중간 70%','하위 20%'],[
        ['사업안 칸당 일평균','9.5회','2.9회','0.7회'],
        ['사업안 등록 칸','2,877칸','—','6,712칸'],
        ['사업안 대여량','996만 건','—','167만 건'],
        ['사업안 칸 비중','8.5%','—','19.9%']
      ])+'<p class="bp-foot">위 분석은 12월 말 등록 2,799곳의 대여 37,118,915건을 총대여 순으로 재분류했습니다. 기존 사업안은 서울 전체 대여 37,372,654건을 기준으로 인용했으며, 그룹별 원표가 없어 분류 차이는 확정할 수 없습니다. 거치대 이전 모의는 기존 사업안의 하위군 6,712칸을 사용합니다.</p></details>'):card('집계 기준과 표본 차이',table(['2025년 서울 전체','대여 건수'],[['전체 대여 이력','37,372,654'],['연말 등록 대여소와 연결','37,118,915'],['연말 표본 밖 거래','253,739']]),'연말 등록 기준으로 전체 거래의 99.32%를 연결했습니다. 연중 운영을 종료한 지점 등 표본 밖 거래는 순위에서 제외합니다.'))+
      note('12월 31일 등록 대여소와 연간 거래를 연결했습니다. 연중 신설·이전과 칸 수 변동을 반영하지 못하므로 관측률을 바꿔 순위가 유지되는지 확인하세요. 서울 전체 거래에는 연말 표본 밖 거래도 포함됩니다.','A2','A7','sources');
  }
  function flows(){
    const c=state.flowCase,values=rows(2).map(r=>num(r[c+6]));
    const bands=rows(18).filter(r=>r[0]===['평일','주말'][state.flowWeek]);
    return (archiveMode?'':'<div class="bp-note"><strong>반납할 곳을 바꾸면 아침에 빈 대여소가 줄어들까요?</strong>'+go('A8')+'</div>')+Movements.summary({values,c,rides:rows(2).map(r=>num(r[1])),threshold:state.residualCut,area:state.balanceArea,weekFilter:state.balanceWeek,metrics,grid,card,table,insights,controls,choose})+
      controls(choose('flowWeek','3시간 구간 비교 요일',['평일','주말']))+
      grid(card('위치 변경 가능 시간 · '+['평일','주말'][state.flowWeek],columns(bands.map(r=>r[1].slice(0,2)),bands.map(r=>num(r[c===2?3:2])),'건'),`${c===2?'300m 이상 · 1시간 이내':'300m 이상 · 6시간 이내'} 중 양 끝이 같은 3시간 구간에 있는 기록입니다. 가로축은 시작 시각입니다.　<a href="#view=workbench&section=flows&doc=timing">자치구별 시간 →</a>`),
        card('재고 차이와 시민 거래',table(['비교 대상','확인 방법'],[['재고 차이','다음 정시 재고 − 시작 재고 − 순반납'],['시민 양방향','같은 날 반대 방향 거래를 시간순으로 짝지어 비교'],['현장 검증','정비·운행 기록으로 실제 이동 대수와 비용 확인']]),'<a href="#view=workbench&section=flows&doc=inventoryBalance">재고 차이 →</a>　'+go('f01')))+
      note('같은 날 양방향 거래가 많아도 두 거래 사이에 부족이 생길 수 있습니다. 경로별 재고를 함께 확인하세요.','A2','A7');
  }

  function evidence(){
    const all=rows(27),cut=[0,5,10,15][state.minGain];
    const enough=r=>num(r[5])>0&&num(r[5])>=cut;
    const safe=r=>enough(r)&&num(r[6])<=0;
    const route=all.find(r=>r[0]==='반납지 변경'&&r[1].includes('(5052)')&&r[1].includes('(1162)')&&r[2]==='평일 08→09시');
    const valid=morningStock.filter(r=>r[3]>=0),empty=valid.filter(r=>r[3]===0);
    const paired=empty.filter(r=>r[6]>=5).length;
    const day=morningStock[state.morningDay],stock=v=>v<0?'미관측':v+'대';
    const base=100*empty.length/valid.length,after=morningModel.zero;
    const methods=['반납지 변경','직접 이동'];
    const average=xs=>xs.reduce((a,b)=>a+b,0)/xs.length;
    const median=xs=>{const v=xs.slice().sort((a,b)=>a-b);return (v[Math.floor((v.length-1)/2)]+v[Math.floor(v.length/2)])/2};
    const stats=methods.map(method=>{
      const group=all.filter(r=>r[0]===method);
      const morning=group.filter(r=>/→0[789]시$/.test(r[2]));
      const gain=group.map(r=>num(r[5])),cost=group.map(r=>num(r[7]));
      const protectedCount=rs=>rs.filter(r=>num(r[5])>0&&num(r[6])<=0).length;
      return {method,n:group.length,base:average(group.map(r=>num(r[4]))),gain:average(gain),middle:median(gain),
        kept:protectedCount(group),am:protectedCount(morning)+' / '+morning.length,
        cost:average(cost),typical:median(cost),selected:group.filter(safe).length};
    });
    const [change,direct]=stats;
    const compare=(label,value)=>[label,...stats.map(value)];
    const count=all.filter(safe).length;
    const criteria=[
      ['A1','평일 아침에는 0대율이 11.47%이고 다음 정시 회복률은 39.47%입니다.','아침에 반복해서 비는 곳을 먼저 찾습니다. 대여가 많은 저녁만 보면 오래 비는 곳을 놓칩니다.'],
      ['A2','단기 0대 중 500m 내 대체 불가율은 25.02%입니다. 세 반경 공통 표본만 쓰면 25.14%입니다.','근처에 재고가 있으면 대여 장소를 안내합니다. 여유가 있는 곳으로 반납이 몰린다면 일부를 부족한 곳으로 유도합니다. 주변도 비면 외부 보충을 검토합니다.'],
      ['A3','하위 대여소 505곳 중 284곳은 장기 0대 기록을 제외해도 평균보다 자주 빕니다.','거치대 이전은 반납 공간이 반복해서 부족하고 제공지에 여유가 확인될 때 검토합니다. 빈 곳에 칸만 늘려도 자전거는 늘지 않습니다.'],
      ['A4','조건을 맞춘 강수 시각에 대여는 80.8% 적고 0대율은 1.74%p 낮습니다.','날씨별로 보충 순서를 조정하되 근무 시간 조정은 실제 작업량과 미처리 건수를 확인한 뒤 판단합니다.'],
      ['A5','09시 재고 불일치율은 11.29%입니다. 정비와 기록 지연도 포함될 수 있습니다.','기존 운송과 겹치는지 배차 일지로 대조합니다. 반납 유도로 줄일 수 있는 운행 횟수는 아직 알 수 없습니다.']
    ];
    return insights('평일 아침 · D04 실측과 표 27 모의',['1~8월 후보 선정 · 9~12월 검증','반납지 변경은 예정된 반납을 다른 곳으로 유도하고, 직접 이동은 공급지에 있는 자전거를 옮깁니다.'],null,[
      '오전 9시 공항초등학교 건너편이 빈 '+empty.length+'일 중 '+paired+'일은 마곡역 7번 출구에 5대 이상이 있었습니다. 역으로 향하는 반납 일부를 학교 쪽으로 유도하면 어떨까요?',
      '전체 모의에서 반납지 변경은 평균 개선 폭이 더 크고, 공급지 부족을 늘리지 않은 경우도 '+change.kept+'건으로 직접 이동 '+direct.kept+'건보다 많았습니다. 다만 학교에서 역까지 걸어서 약 9분입니다. 최종 목적지가 학교 쪽이고 우회가 짧은 이용자부터 시험합니다.',
      '같은 아침 구간에서 안내만 할 때와 보상을 더할 때의 완료율, 양쪽 0대율과 비용을 비교합니다.','주변 잉여 재고 확인',link('A7')])+
      grid(card('평일 아침 실측 · 두 대여소의 재고',controls(choose('morningDay','관측일',morningStock.map(r=>r[0])))+
        '<div class="dt-stock"><span>시각</span><b>학교 앞</b><b>마곡역</b>'+[1,2,3].map(i=>'<span>0'+(6+i)+'시</span>'+[day[i],day[i+3]].map(v=>'<b style="--level:'+Math.max(0,v)*100/Math.max(1,...day.slice(1))+'%">'+stock(v)+'</b>').join('')).join('')+'</div>'+
        table(['대여소','07시','08시','09시'],[['공항초등학교 건너편',...day.slice(1,4).map(stock)],['마곡역 7번 출구',...day.slice(4).map(stock)]]),
        'D04 · 2025년 9~12월 월~금 '+morningStock.length+'일 중 학교의 09시 재고가 관측된 '+valid.length+'일을 집계했습니다. 역의 5대 기준은 A2와 같은 비교 기준이며 실제로 옮길 수 있는 수량은 별도 확인이 필요합니다.'),
      card('08→09시 반납지를 바꾸면','<strong>'+route[1]+'</strong>'+bars([['09시 실측',base,fmt(base,1)+'%'],['변경 모의',after,fmt(after,1)+'%']],100)+
        '<strong>학교 0대율 '+route[5]+'%p 개선 · 역 0대율 변화 '+route[6]+'%p</strong>',
        '표 27 · 85일 전체 기준입니다. 선택 날짜는 실측 표에만 적용됩니다. 08~09시 마곡역에 반납할 이용자를 학교 쪽으로 유도한다는 가정입니다.'))+
      card('반납지를 바꾸면 얼마나 걸을까',`<div class="magok-layout">
        <div class="magok-geo">
        <div class="magok-switch" role="group" aria-label="지도에 표시할 경로">
        <button type="button" data-path="both" aria-pressed="true">두 경로</button>
        <button type="button" data-path="bike" aria-pressed="false">자전거</button>
        <button type="button" data-path="walk" aria-pressed="false">도보</button></div>
        ${magokMap}
        <small>© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a> · <a href="https://routing.openstreetmap.de/" target="_blank" rel="noopener">OSRM</a> · <a href="https://www.openstreetmap.org/#map=17/37.5612/126.8231" target="_blank" rel="noopener">주변 지도 열기 ↗</a></small></div>
        <div class="magok-info"><strong>두 대여소 직선거리 475m</strong>
        <div><b>자전거　역 → 학교</b><strong>약 1.08km · 4분 53초</strong>역에서 출발하면 공항대로를 따라 마곡중앙로 쪽으로 돌아 마곡서1로로 진입합니다.</div>
        <div><b>도보　학교 → 역</b><strong>약 645m · 8분 38초</strong>학교 쪽에 반납하고 역 대여소로 돌아오는 길입니다. 승강장까지 걸리는 시간은 별도입니다.</div>
        <p>지하철을 타려는 사람에게는 돌아오는 길이 부담입니다. 학교 쪽으로 계속 가는 사람에게는 걷는 거리가 줄 수도 있습니다. 반납 전에 최종 목적지까지의 추가 시간을 보여주고 선택을 받습니다.</p></div></div>`,
        '대여소 간 예시 경로입니다. 실제 이용자의 출발지와 최종 목적지가 없어 개인별 우회 시간은 알 수 없습니다. 두 시간을 일괄 합산하지 않습니다. 도로망 연결점은 대여소에서 각각 약 10m 떨어져 있으며, 현장 신호 대기와 통행 여건에 따라 달라집니다.')+
      card('마곡 사례와 서울시 전체 사업안의 조건은 다릅니다','<p>마곡 사례는 300원·10%, 서울 전체 사업안은 150원·35%를 가정했습니다.</p>'+table(['범위','보상','반응률','결과'],[['마곡역 → 학교','300원','10%','09시 0대율 50.6% → 27.3%'],['서울 반납 안내 단독','150원','35%','연간 넘침 92.8만 회 감소 추정']]),'두 결과 모두 모의실험입니다. 서울 전체 효과는 보고서 26쪽의 연간 환산값입니다.')+
      grid(card('27.3%를 만든 모의 조건','<p>하루 최대 1대 · 제안 수락률 10% · 보상 300원 · 다음 정시까지 남을 확률 80%</p>'+table(['표 27 원자료','마곡역 → 공항초등학교 건너편'],[
        ['후보 선정 / 검증','1~8월 / 9~12월 평일 08→09시'],['관측 / 권유 가능',valid.length+'일 중 '+morningModel.eligible+'일 권유 가능'],
        ['반납 변경 수락률','10% 가정 · 직접 이동은 15%'],['완료 보상 / 이동 한도','300원 · 하루 최대 1대'],['다음 정시까지 잔존','80% 가정'],['기대 이동량',fmt(morningModel.expected,2)+'대 · 검증 기간 합계']]),
        '수락률 10%는 300원을 지급하면 실제로 관측되는 참여율이 아닙니다. 하루 여러 이용자에게 제안할 수 있어 권유 가능일에 10%를 곱한 값과 기대 이동량은 다릅니다.'),
        card('실측 43일에서 기대 23.21일로',bars([['실제 0대',43,'43일'],['모의 후',23.21,'23.21일']],85)+table(['오전 9시 학교 재고','계산'],[
          ['실측 0대율','43 ÷ 85 = 50.6%'],['모의 후 0대 기대 일수','85 × 27.3025% ≈ 23.21일'],
          ['0대를 피한 기대 일수','43 − 23.21 ≈ 19.79일'],['개선 1회당 보상','33.36 × 300원 ÷ 19.79 ≈ 506원'],
          ['역에 미친 영향','0대율 +0.00%p · 저재고율 +'+fmt(morningModel.low,2)+'%p']]),
          '학교가 원래 비었을 날에 변경된 자전거가 09시까지 남아야 0대가 해소됩니다. 기대 이동 33.36대 전부가 개선으로 이어지지는 않습니다.'))+
      card('참여가 부족하면 효과는 얼마나 줄어들까',
        bars([['실측',base,fmt(base,1)+'%'],['기대 개선 절반',base-(base-after)/2,fmt((base+after)/2,1)+'%'],['기본 모의',after,fmt(after,1)+'%']],100),
        '실제로 막은 0대 일수가 기본 기대치의 절반이면 0대율은 약 38.9%입니다. 수락률 5%를 재실행한 결과와는 구분합니다. 원표에 일별 제안 수와 권유 판정식이 없어 27.3%에서 기대 일수를 역산했습니다. 현장에서는 우회 시간별 제안·수락·완료와 다음 정시 재고를 기록해야 합니다. <a href="navigation/morning-source.csv" download rel="noopener">원표 16건 CSV ↓</a>')+
      grid(card('전체 16건 · 대상지 0대율 평균 개선 폭',bars(stats.map(v=>[v.method,v.gain,fmt(v.gain,1)+'%p']),20)+
        table(['방식별 8건',...methods],[compare('기존 0대율 평균',v=>fmt(v.base,1)+'%'),compare('개선 폭 중앙값',v=>fmt(v.middle,2)+'%p'),compare('개선 1회당 평균 보상',v=>fmt(v.cost)+'원'),compare('보상 중앙값',v=>fmt(v.typical)+'원')]),
        '각 모의에 같은 가중치를 줬습니다. 반납지 변경은 개선 폭의 중앙값도 크지만 평균 보상은 더 높습니다. 보상은 0대 관측 개선 1회당 모의 금액이며 전체 운영비와 다릅니다.'),
      card('공급지 부족까지 확인한 결과',bars(stats.map(v=>[v.method,v.kept,v.kept+' / '+v.n+'건']),8)+table(['대상지 개선 및 공급지 유지',...methods],[compare('전체',v=>v.kept+' / '+v.n),compare('평일 아침 정시',v=>v.am),compare('전체 중 공급지 악화',v=>(v.n-v.kept)+'건')])+
        '<p>아침은 A1의 07·08·09시 재고에 맞춰 종료 시각으로 분류했습니다. 08→09시 영등포역 사례는 대상지가 22.1%p 개선돼도 공급지가 1.0%p 악화돼 보류합니다.</p>',
        '수락률도 반납 변경 10%, 직접 이동 15%로 다르게 가정했습니다. 방식별 지역과 시간, 기존 부족 수준이 다릅니다. 아침에는 동일 경로·시각의 두 방식 비교가 없어 이 결과는 시범 순서를 정하는 근거로만 사용합니다.'))+
      card('어느 경로부터 시험할까',controls(choose('minGain','대상지 0대율 개선 기준',['개선 폭 > 0%p','5%p 이상','10%p 이상','15%p 이상']))+
        bars(stats.map(v=>[v.method,v.selected,v.selected+' / '+v.n+'건']),8),
        '공급지 0대율이 오르지 않은 경우 중 선택 기준을 충족한 건수입니다. 이 기준은 아래 경로별 판정에도 적용됩니다. 위의 전체 비교는 고정입니다.')+
      card('진단에 따라 달라지는 운영 대안','<div class="evidence-list">'+criteria.map(([id,obs,action])=>'<div><a href="'+link(id)+'">'+id+' '+title(id)+' ↗</a><p>'+obs+'</p><strong>'+action+'</strong></div>').join('')+'</div>',
      '서울 전체 관측치로 판단 기준을 정리했습니다. 강서구 사례는 아침 재고의 차이가 반복된 한 구간입니다. 다른 시간대와 지역에서도 같은 효과가 날지는 별도로 확인해야 합니다.')+
      card('경로별 검증 결과 · '+count+'건 우선 검토',table(['방식','공급지 → 대상지','시각','검증일','대상지 기존 → 모의','개선폭','공급지 변화','개선 1회당 보상','판정'],all.map(r=>[...r.slice(0,5),r[5]+'%p',r[6]+'%p',r[7],safe(r)?'시범 후보':num(r[6])>0?'공급지 악화':'기준 미달'])),
      '표 27 · 개선폭은 원표를 사용해 반올림한 비율의 차와 다를 수 있습니다. 각 방식의 후보 지역과 시간이 달라 통과 건수로 방식의 우열을 판단할 수 없습니다. 보상 금액별 참여율과 실제 운행 절감은 현장 검증이 필요합니다.');
  }
  function reward(){
    const routes=rows(27),r=routes[state.route],count=Math.round(state.exposures*state.response/100);
    const pair=r[4].split('→').map(num);
    return card('반납 안내 시범 · 가정',metrics(['평일 집중 시각','07~09 · 17~19시'],['넘침 상위 220곳','사업안 35%'],['추천 반경','700m 이내'],['평균 추천 거리','344m']),'평일 6개 시각에 넘침의 44.9%, 상위 220곳에 넘침의 35%가 집중됐습니다. 안내 반응률 35%는 별도 가정입니다.')+
      controls(choose('route','기존 모의 경로',routes.map((r,i)=>(i+1)+'. '+r[0]+' · '+r[1])))+
      grid(card('대상지 정시 0대율',bars([['기존',pair[0],pair[0]+'%'],['모의',pair[1],pair[1]+'%']],100),r[2]+' · 검증 '+r[3]+'일 · 표 27'),
      card('공급지 영향과 지급 효율',table(['항목','기존 모의 결과'],[['대상지 개선',r[5]+'%p'],['공급지 0대율 변화',r[6]+'%p'],['개선 1회당 보상',r[7]]]),num(r[6])>0?'공급지 부족이 늘었습니다. 다른 경로와 비교하세요.':'공급지 변화와 도착 시점의 반납 여력을 함께 확인하세요.'))+
      card('추가 예산 계산 · 선택 경로의 기존 모의와 별도',controls(slider('exposures','추천 노출',100000,'회',1000),slider('response','추천지 완료율',100,'%',1),slider('reward','완료 보상',500,'원',10))+
        metrics(['예상 완료',fmt(count)+'회'],['총 포인트',fmt(count*state.reward)+'원'],['100원 대비 차액',fmt(count*(state.reward-100))+'원']),
        '노출 × 완료율 × 보상. 기본 완료율 35%는 예산 계산용 가정입니다. 포인트 변경에 따른 행동 효과는 현장 검증이 필요합니다.')+
      note('서울 전역 모의와 문정역 사례에서 이동 경로, 보상과 우회 조건을 비교하세요.','simulation','A5','M4');
  }
  function move(){
    const want=Math.round(6712*state.shift/100),n=Math.min(want,state.limit);
    return card('보고서 기준 · 2,023칸을 줄이고 860칸을 더합니다',metrics(['기존','33,780칸'],['사업안','32,617칸'],['순감','1,163칸']),'보고서 23쪽의 대여소별 배정안입니다. 아래는 총량을 유지할 때의 별도 비교입니다.')+
      controls(slider('shift','하위군 이전 비율',50,'%',.1),slider('limit','수용 가능한 칸',3500,'칸'))+
      metrics(['이전 요청',fmt(want)+'칸'],['이전 가능 가정',fmt(n)+'칸'],['한도 초과',fmt(want-n)+'칸'],['이전비 추정',(n*6.1/2023).toFixed(2)+'억 원'])+
      grid(card('제공지 · 하위 20%',bars([['기존',6712,'6,712칸'],['이전 후',6712-n,fmt(6712-n)+'칸']],6712),'생활권별 최소 거치대와 운영 중단 여부를 확인하세요.'),
      card('수용지 · 상위 10%',bars([['기존',2877,'2,877칸'],['이전 후',2877+n,fmt(2877+n)+'칸']],6712),'이 비교 계산기에서만 총량을 33,780칸으로 유지합니다. 현장 설치 여력은 미확인입니다.'))+
      card('이전 수량과 비용의 근거',table(['구분','계산 방식'],[['사업 시나리오','2,023칸 · 6.1억 원'],['총량 일괄 반올림','6,712칸 × 30% ≈ 2,014칸'],['위 계산기','요청과 한도 중 작은 값 × 사업안의 칸당 평균 이전비']]),'대여소별 정수 배정표 확인 전에는 모의 수량으로 표시합니다.')+
      note(n<want?'설치 한도가 부족합니다. 추가 수용지를 확인하세요.':'이전 전후 같은 시간의 넘침과 제공지 0대율을 함께 비교하세요.','A3','A2','O3');
  }
  function staffing(){
    const saved=(117-12.7)*state.work/100*state.flex/100;
    return controls(slider('work','날씨 영향 비중',30,'%',.5),slider('flex','조정 가능 비중',100,'%'))+
      metrics(['잔여 인건비','104.3억 원'],['연간 조정 가정',saved.toFixed(2)+'억 원'],['관측일 대여 차이','−31.5%'])+
      grid(card('서울 월별 대여 · 만 건',columns(months(),demand(),'만 건'),'6월과 1월의 월간 총량 차이 · 2월 대여이력 162.9만 건'),
      card('강수·신적설 관측별 일평균',bars([['양수 118일',78088,'78,088건'],['그 외 247일',114001,'114,001건']]),'서울 ASOS 108 · 단순 평균 차이. 사업안의 −40%는 분류 기준 확인 필요'))+
      card('교대 계획 검증',table(['단계','확인할 정보','판단'],[['전날','예보·요일·예상 작업량','권역별 교대안 작성'],['당일','실제 강수·복구 작업','최소 근무량과 복귀 시각 확인'],['다음 날','유급시간·초과근무·미처리','조정 가능한 비용 재산정']]),'근무표·작업 원장이 없어 인원수는 산출하지 않습니다.')+
      note('총 117억 원에서 재배치 인건비 12.7억 원을 뺀 뒤 두 비중을 적용했습니다. 실제 줄어든 유급시간만 절감액으로 인정하세요.','weather','M4');
  }
  function waterfall(labels, amounts, net){
    let balance=0;
    const points=amounts.map((delta,i)=>{
      const start=balance;
      balance+=delta;
      return [labels[i],start,balance,delta];
    });
    points.push(['순효과',0,net,net]);
    const high=Math.max(0,...points.map(p=>p[2])),low=Math.min(0,...points.map(p=>p[2]));
    const x=value=>100*(value-low)/(high-low||1);
    return '<div class="bp-water">'+points.map(([label,a,b,delta],i)=>
      `<div><span>${label}</span><i style="--baseline:${x(0)}%"><b style="left:${x(Math.min(a,b))}%;width:${x(Math.max(a,b))-x(Math.min(a,b))}%;background:${i===6?'var(--pulse-brand-dark)':delta<0?'#a3512d':'var(--pulse-brand-blue)'}"></b></i><strong>${delta>0&&i<6?'+':''}${delta.toFixed(2)}</strong></div>`).join('')+'</div>';
  }
  function cashflow(net){
    const months=[0,3,6,9,12],value=m=>net*m/12-11.1;
    const lo=Math.min(value(0),value(12)),hi=Math.max(0,value(12));
    const x=m=>36+m*44, y=v=>30+115*(hi-v)/(hi-lo);
    const crosses=value(12)>=0;
    const label=crosses?'약 '+(133.2/net).toFixed(1)+'개월에 회수':'12개월 이내 미회수';
    return `<div class="bp-table"><svg class="bp-flow" role="img" aria-label="월별 누적 현금흐름, ${label}" viewBox="0 0 600 190">
      <line x1="20" x2="580" y1="${y(0)}" y2="${y(0)}" stroke="#8295aa" stroke-dasharray="5 4"/>
      <path d="M36 ${y(value(0))} L564 ${y(value(12))}" stroke="var(--pulse-brand-medium)" stroke-width="3" fill="none"/>
      ${months.map(m=>`<circle cx="${x(m)}" cy="${y(value(m))}" r="4" fill="var(--pulse-brand-medium)"/>
        <text x="${x(m)}" y="${y(value(m))-11}">${value(m).toFixed(2)}</text>
        <text x="${x(m)}" y="178">${m}개월</text>`).join('')}
      ${crosses?`<circle cx="${x(133.2/net)}" cy="${y(0)}" r="6" fill="white" stroke="#004191" stroke-width="3"/>`:''}
      </svg></div><strong>${label} · 점선은 손익분기선</strong>`;
  }
  function economics(){
    const f=state.realized/100;
    const labor=1058000*.5*4000*.6/1e8;
    const benefits=[labor,labor/2,(117-labor)*.125*.5,415000*.5*167/1e8];
    const amounts=[...benefits.map(x=>x*f),-state.expense,-.75],net=amounts.reduce((a,b)=>a+b,0);
    const cost=state.expense+.75, gross=benefits.reduce((a,b)=>a+b,0);
    const threshold=initial=>(100*(cost+initial)/gross).toFixed(2)+'%';
    const verdict=net<=0?'연간 순효과가 양수가 아니므로 초기 투자비를 회수할 수 없습니다.':net<11.1?'첫해 말 미회수액은 '+fmt(11.1-net,2)+'억 원입니다.':'첫해 말 투자비 차감 후 '+fmt(net-11.1,2)+'억 원이 남습니다.';
    return {amounts,net,threshold,verdict};
  }
  function returnsModel(){
    const {amounts,net,threshold}=economics();
    const labels=['작업 인건비','차량비','인력 조정','요금 수입','포인트','앱 운영'];
    return controls(slider('realized','편익 실현률',150,'%'),slider('expense','연간 포인트',5,'억 원',.0001))+
      metrics(['연간 순효과',net.toFixed(2)+'억 원'],['176억 대비',(net/176*100).toFixed(1)+'%'],['초기 투자','11.1억 원'],['단순 회수 기간',net>0?(133.2/net).toFixed(1)+'개월':'미회수'])+
      card('편익 실현률별 판단 기준',table(['판단 기준','필요 실현률','현재 조건'],[
        ['연간 운영비 충당',threshold(0),net>=0?'충당 가능':'운영 손실'],
        ['12개월 내 초기 투자 회수',threshold(11.1),net>=11.1?'회수 가능':'첫해 미회수']
      ]),'연간 총편익 가정 25.91억 원에 실현률을 적용합니다. 포인트와 앱 운영비를 충당한 뒤 첫해에 11.1억 원이 남아야 투자비를 회수합니다. 기준은 소수 둘째 자리로 반올림했습니다.')+
      grid(card('연간 손익 변화 · 억 원',waterfall(labels,amounts,net),'사업안 기준 편익에 실현률을 곱하고 포인트와 운영비를 차감합니다.'),
      card('사업 시나리오 · 연간 순효과',bars([['보수',8.2,'8.2억'],['기본',23.4,'23.4억'],['낙관',51.8,'51.8억']]),'2025년 적자 176억 원 대비 4.7% · 13.3% · 29.4%. 위 조정과 독립적인 사업 기초자료값입니다.'))+
      card('누적 현금흐름 · 억 원',cashflow(net),'앱 개발 5억 + 이전 6.1억 · 즉시 정상 가동 가정. 음수는 아직 회수하지 못한 금액입니다.')+
      note('보고서 26쪽 기본안은 연 23.44억 원입니다. 운영비 절감 23.09억 원에 추가 요금 0.35억 원을 더했습니다. 기업권 확대 순증 0.98억 원까지 실현되면 발표자료 25쪽의 약 24.4억 원입니다.','reports','R1','O4');
  }
  function pilot(){
    const phases=[
      ['0~6개월','반납 안내 시범','추천 노출·수락·완료와 반납 실패 원인','비교 권역 대비 실패율이 줄고 주변 부족이 허용 범위 이내일 때'],
      ['6~12개월','거치대와 교대 조정','설치 비용·유급시간·차량 작업 원장','실제 지출 기준 순효과가 양수이고 서비스 기준을 충족할 때'],
      ['12개월 이후','권역별 확대','월간 순효과·민원·인접 권역 0대율','실적과 추정의 차이를 설명할 수 있고 주변 피해가 없을 때']
    ];
    const p=phases[state.phase];
    const measures=[
      ['반납 실패율','실패한 반납 시도 ÷ 전체 반납 시도','시범 지역과 비교 지역의 도입 전후 실패율 변화 차이'],
      ['월간 순절감액','감소한 유급시간 비용과 차량비 − 추가 운영비','실제 원장과 대조하고 이전 설치비는 일회성으로 분리'],
      ['인접 권역 정시 0대율','인접 권역의 0대 관측 ÷ 유효 정시 관측','동일 요일과 시간에 비교 권역보다 부족이 늘었는지 확인']
    ];
    return controls(choose('phase','검토 단계',phases.map(r=>r[0]+' · '+r[1])))+
      card(p[1]+' · 실적 수집 전',table(['검토 항목','판단 기준'],[['필요한 기록',p[2]],['확대 조건',p[3]],['보류 조건','표본 부족이나 로그 누락 시 관측 기간 연장']]),'도입 전 추세가 비슷한 권역을 선정하고 도입 전후 변화 차이를 비교합니다.')+
      card('시범 평가 지표 · 전체 단계',table(['단계','지표','계산 기준','비교 방법'],measures.map((m,i)=>[phases[i][0],...m])),'시범 전 평가 기간, 최소 표본 수와 허용 악화 폭을 정하고 결과가 나온 뒤에는 기준을 바꾸지 않습니다.')+
      card('운영 점검 주기',table(['주기','담당','검토할 내용'],[['매일','운영팀',go('O2','부족·회복과 전날 조치')],['매주','시범 담당',go('M1','반응률·공급지 영향')],['매월','팀장',go('M4','실제 원가와 계획의 차이')]]))+
      note('첫 승인 범위는 출퇴근 시간 반납 안내와 운영 대시보드입니다. 시범 이후에 단가와 효과를 다시 계산하세요.','operations','O1','R1');
  }
  const views={S1:finance,A1:summary,A3:capacity,A5:flows,A8:evidence,M1:reward,M2:move,M3:staffing,M4:returnsModel,O4:pilot};
  function decision(id,scenario){
    const follow=(q,d,n,target)=>[q,d,n,title(target)+' 보기',link(target)];
    switch(id){
      case 'S1':return follow('적자가 늘어난 이유를 파악하려고 총액과 대여 한 건당 부담을 나눠 봤습니다.',
        '2023~2025년 대여는 줄었는데 건당 적자는 243원에서 471원으로 올랐습니다. 이용량 회복만으로 적자를 얼마나 줄일 수 있는지는 불확실합니다.',
        '운영비를 줄이면 투자비까지 회수할 수 있을지, 필요한 편익 실현률을 계산합니다.','M4');
      case 'M1':{
        const r=rows(27)[state.route],harm=num(r[6])>0;
        return follow('반납지를 바꾸면 한 곳의 부족을 다른 곳으로 옮기게 될까요? 경로 양쪽의 0대율을 비교했습니다.',
          '선택 경로에서 대상지 0대율은 '+r[5]+'%p 개선됐습니다. '+(harm?'공급지도 '+r[6]+'%p 악화되어 이 경로의 확대는 보류합니다.':'공급지 0대율은 늘지 않아 시범 검토 대상으로 볼 수 있습니다.'),
          '시범 운영에서 반납 실패율과 인접 지역의 재고를 함께 추적해야 실제 효과를 판별할 수 있습니다.','O4');
      }
      case 'M2':{
        const want=Math.round(6712*state.shift/100),n=Math.min(want,state.limit);
        return follow('정해진 칸 수 안에서 어디까지 옮길 수 있을지 요청량과 수용 한도를 비교했습니다.',
          want>n?'요청량 중 '+fmt(want-n)+'칸은 수용할 곳이 없습니다. 이전 비율을 높여도 설치 여력이 먼저 확보돼야 합니다.':'계산상 '+fmt(n)+'칸을 옮길 수 있습니다. 다만 하위군의 낮은 대여량만으로 여유 공간을 확정할 수 없습니다.',
          '이전비를 포함한 기본 투자안이 첫해에 회수되려면 편익이 얼마나 실현돼야 하는지 확인합니다. 계산기 입력값은 별도로 유지됩니다.','M4');
      }
      case 'M3':return follow('비가 온 날 거래가 줄어든 만큼 실제 인건비를 줄일 수 있을까요?',
        '선택 조건으로 조정 가능한 금액은 연 '+fmt(104.3*state.work*state.flex/10000,2)+'억 원입니다. 유급시간이 그대로라면 절감액은 발생하지 않습니다.',
        '기본 투자안에서 인력 조정액과 재배치 인건비를 중복 계산하지 않았는지 비용 항목을 대조합니다.','M4');
      case 'M4':return follow('매년 운영비를 충당하는 것과 첫해에 투자비까지 회수하는 것을 구분해 계산했습니다.',
        '연간 순효과는 '+fmt(scenario.net,2)+'억 원입니다. '+scenario.verdict,
        '예상 편익이 실제 지출 감소로 이어지는지 검증하려고 시범 단계별 측정 지표를 정했습니다.','O4');
      case 'O4':return follow('시범사업을 확대해도 될지 판단하려고 단계별로 어떤 기록이 필요한지 구분했습니다.',
        ['완료 건수만으로는 실패가 줄었는지 알 수 없습니다. 반납을 시도한 전체 건수도 기록해야 합니다.','작업 시간이 줄어도 급여와 차량비가 그대로면 순절감으로 인정할 수 없습니다.','시범 지역만 좋아지고 주변 부족이 늘었다면 확대를 보류해야 합니다.'][state.phase],
        '효과를 판단하기 전에 원천 자료로 확인 가능한 항목과 추가로 수집할 기록을 구분합니다.','R1');
    }
  }
  function draw(){
    const active=document.activeElement;
    const key=active?.dataset?.param;
    const scenario=current==='M4'?economics():null;
    const summaries={
      S1:['2023~2025년 대여는 4,491만 건에서 3,737만 건으로 줄었습니다.','건당 적자는 243원에서 471원으로 늘었습니다.','평균 부담과 실제 추가 운행 비용을 구분하세요.'],
      M1:[rows(27)[state.route][1],'대상지 0대율 개선 '+rows(27)[state.route][5]+'%p · 공급지 변화 '+rows(27)[state.route][6]+'%p','선택한 노출·완료율 기준 예산은 '+fmt(Math.round(state.exposures*state.response/100)*state.reward)+'원입니다. 기존 경로 모의와 별도입니다.'],
      M2:['하위군 6,712칸 중 '+state.shift+'%를 이전하는 조건입니다.','수용 상한은 '+fmt(state.limit)+'칸입니다.','이전 후 제공지의 0대율이 악화되는지 확인하세요.'],
      M3:['비·눈 관측일의 일평균 대여는 31.5% 적었습니다.','날씨 영향 '+state.work+'%, 실제 조정 가능 비중 '+state.flex+'% 가정입니다.','기상에 따른 거래 변화와 유급시간 변화를 구분하세요.'],
      M4:current==='M4'?['편익 실현률 '+state.realized+'%, 연간 포인트 '+state.expense+'억 원에서 연간 순효과는 '+fmt(scenario.net,2)+'억 원입니다.',scenario.verdict,'작업 인건비와 인력 조정액이 같은 근무시간을 중복 반영하는지 원장에서 확인하세요.']:null,
      O4:['실적 수집 전의 평가 계획입니다.',['반납 시도와 실패를 모두 기록해 실패율 변화를 비교하세요.','실제 지출과 근무시간으로 순절감액을 검증하세요.','인접 지역의 정시 0대율이 악화되지 않았는지 비교하세요.'][state.phase],'주변 대여소에서 부족이 늘면 확대를 보류하세요.'],
    };
    story=null;
    const content=(summaries[current]?insights(names[current],summaries[current]):'')+views[current]();
    const box=document.createElement('div');
    box.innerHTML=`<div class="bp-meta"><span>${current==='A1'?overviewData.areas[state.area][0]:current==='A3'?overviewData.areas[state.rackArea][0]:'서울'}　/　${current==='S1'?'2023~2025년':current==='O4'?'시범 도입 후':'2025년'}　·　${current[0]==='M'?'시나리오 검토':current==='O4'?'운영 제안':current.startsWith('A')?'원인 분석':'자료와 산출 기준'}</span><button data-export>표·지표 CSV ↓</button></div>`+content;
    if(current.startsWith('A')&&current!=='A1')box.prepend(box.querySelector('.lens-summary'));
    if(current!=='A1'){
      AnalysisStory.render(box.querySelector('.lens-summary'),story||decision(current,scenario));
    }
    AnalysisHelp.attach(box,current);
    if(!archiveMode&&['A3','A5','A8'].includes(current))DetailTables.plan(box);
    if(key && active.type==='range'){
      const next=box.querySelector('[data-param="'+key+'"]');
      if(next){
        // Preserve the live input and pointer capture during a slider drag.
        const children=[...page().children];
        [...box.children].forEach((node,i)=>{
          const old=children[i];
          if(!old.contains(active))old.replaceWith(node);
          else {
            const output=active.parentElement.querySelector('output');
            if(output)output.textContent=next.parentElement.querySelector('output').textContent;
            const kpi=old.querySelector('.bp-kpi');
            if(kpi)kpi.replaceWith(node.querySelector('.bp-kpi'));
          }
        });
        loadTrend();loadHeat();
        return;
      }
    }
    page().replaceChildren(...box.children);
    if(current==='A5'){HourlyBalance.bind();get('a5BasisNote').hidden=state.flowCase!==2;}
    if(key)page().querySelector('[data-param="'+key+'"]')?.focus({preventScroll:true});
    loadTrend();
    loadHeat();
  }
  function download(){
    const lines=[[names[current],page().querySelector('.bp-meta span').textContent],...Array.from(page().querySelectorAll('[data-param]'),el=>[el.closest('label').firstChild.textContent.trim(),el.selectedOptions?.[0]?.textContent||el.value])];
    for(const el of page().querySelectorAll('h2,.local-finding,.evidence-list>div,.story-grid>div,.lens-summary li,.lens-summary dl>div,tr,.bp-kpi > *, .bp-water > div, .bp-bars > div, .bp-cols > div,.bp-foot,.bp-note strong')){
      if(el.matches('.bp-cols > div')){lines.push([el.querySelector('span').textContent,el.querySelector('b').textContent]);continue;}
      lines.push(el.matches('h2,.local-finding,li,.bp-foot,strong')?[el.textContent.replace(/\?$/,'')]:Array.from(el.children,c=>{if(c.matches('button'))return '';const copy=c.cloneNode(true);copy.querySelectorAll('button').forEach(b=>b.remove());return copy.textContent.trim()}).filter(Boolean));
    }
    if(current==='A8')lines.push(['이동 거리와 소요 시간',page().querySelector('.magok-info').innerText]);
    if(current==='A5')lines.push(['선택 시각',get('hb-hour').selectedOptions[0].textContent],['불일치 사례',get('hb-example').textContent],['재고 요일(1=월)','시각','유효 구간','차이','양수 구간','음수 구간','증가 대수','감소 대수','5대 이상','10대 이상'],...pulseBalance.week.map(row=>row.map(String)));
    const flow=page().querySelectorAll('.bp-flow text');
    for(let i=0;i<flow.length;i+=2)lines.push([flow[i+1].textContent,flow[i].textContent]);
    for(const cell of page().querySelectorAll('#planHeat button'))lines.push([cell.dataset.tip||cell.title]);
    const csv=lines.map(row=>row.map(s=>'"'+s.replaceAll('"','""')+'"').join(',')).join('\r\n');
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));
    a.download=names[current]+'-'+(current==='S1'?'2023-2025':current==='O4'?'평가계획':'2025')+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);
  }
  return {install,open,sync,search};
})();
