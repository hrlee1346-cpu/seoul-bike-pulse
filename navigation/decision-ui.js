"use strict";
const DecisionUI=(()=>{
  const el=id=>document.getElementById(id);
  const num=x=>x==null?'미관측':x.toLocaleString('ko-KR',{maximumFractionDigits:2});
  // Keep the original metric name for section links, exports and glossary lookups.
  function explain(panel,title,obs,why,act){
    if(!panel||archiveMode)return;
    const heading=panel.querySelector('h2,h3');
    if(!heading)return;
    let lead=panel.querySelector(':scope > .du-lead');
    let note=panel.querySelector(':scope > .du-note');
    if(!lead){
      lead=document.createElement('div');lead.className='du-lead';lead.setAttribute('role','heading');lead.setAttribute('aria-level',heading.tagName==='H2'?'3':'4');
      let anchor=heading;
      while(anchor.parentElement!==panel)anchor=anchor.parentElement;
      anchor.after(lead);
      note=document.createElement('dl');note.className='du-note';
      for(const s of ['관찰','해석','운영 제안']){
        const row=document.createElement('div'),dt=document.createElement('dt');
        dt.textContent=s;row.append(dt,document.createElement('dd'));note.append(row);
      }
      panel.append(note);
    }
    lead.textContent=title;
    note.querySelectorAll('dd').forEach((d,i)=>d.textContent=[obs,why,act][i]);
  }
  function at(id,...args){
    const panel=el(id)?.closest('figure.access-box,div.access-box,section.panel,.inventory-main,.status-panel');
    explain(panel,...args);
  }
  function cards(root,data){
    for(const panel of root.querySelectorAll('.bp-card')){
      const title=panel.querySelector('h2')?.textContent||'';
      const key=Object.keys(data).find(k=>title.startsWith(k));
      if(key)explain(panel,...data[key]);
    }
  }
  function series(id,labels,series,unit){
    const hints={
      dateCalendar:['월별 최고값은 특정 행사나 날씨의 영향을 받을 수 있습니다.','달력에서 해당 날짜를 눌러 수요가 몰린 시각을 확인하세요.'],
      dateTrend:['같은 요일이라도 강수나 휴일에 따라 값이 달라집니다.','달력에서 해당 날짜와 전주 같은 요일을 골라 시간별 차이를 확인하세요.'],
      dateHourChart:['하루 합계에서는 특정 시간에만 생긴 부족이 가려집니다.','정점 직전의 재고와 반납을 확인하고 반복되는 시간에 보충하세요.'],
      statusChart:['기간 합계에는 날짜 수와 운영 중단일의 영향이 섞입니다.','해당 기간의 일별 기록과 운영일 수를 확인한 뒤 배차 규모를 조정하세요.'],
      summaryMoves:['두 거래 사이에 정비와 대기가 포함될 수 있습니다.','해당 시간의 이동 후보를 배차 일지와 대조하세요.'],
      wxEvent:['강수 전후에는 출퇴근 시간의 영향도 섞입니다.','비가 그친 뒤 실제 대여가 회복되는 시각을 확인해 대기 인력을 배치하세요.']
    };
    if(!hints[id]||archiveMode)return;
    const [name,v]=series[0]||['',[]],valid=v.filter(Number.isFinite);
    if(!valid.length)return at(id,'이 조건에서는 비교를 보류합니다','유효 관측 0건','누락을 0으로 해석할 수 없습니다.','기간이나 지역을 넓혀 다시 확인하세요.');
    const hi=Math.max(...valid),lo=Math.min(...valid),i=v.indexOf(hi);
    const fmt=x=>num(x)+unit;
    if(id==='wxEvent'){
      const after=series[1][1];
      return at(id,'비가 그친 뒤 첫 두 시간의 대여 지수는 '+num(after[4])+'와 '+num(after[5])+'입니다',
        '건조 시간 기준은 100입니다. 마지막 강수 시각의 지수는 '+num(after[3])+'입니다.',...hints[id]);
    }
    const metric=id==='summaryMoves'?'평일 위치 변경 후보':name;
    const when=String(labels[i]).replace(/^(\d{2})-(\d{2})$/,'$1월 $2일');
    const headline=hi===lo?metric+' 값은 '+fmt(hi)+'로 같습니다':metric+' · '+when+'에 '+fmt(hi)+'로 가장 '+(unit==='%'?'높았습니다':'많았습니다');
    at(id,headline,valid.length+'개 구간에서 최저 '+fmt(lo)+', 최고 '+fmt(hi)+'입니다.',...hints[id]);
  }
  function setup(root,id){
    const metrics=root.querySelector('.rd-metrics');
    const line=document.createElement('div');line.className='du-switch';
    line.innerHTML='<label>핵심 지표 <select aria-label="핵심 지표 기준"><option value="0">주제 요약</option>'+Array.from({length:12},(_,i)=>'<option value="'+(12-i)+'">서울 전체 · '+(12-i)+'월</option>').join('')+'</select></label><span>월을 고르면 서울 공통 지표 4개를 전월과 비교합니다. 아래 상세 조건은 유지됩니다.</span>';
    const month=document.createElement('div');month.className='du-month';month.hidden=true;
    metrics.before(line);metrics.after(month);
    const select=line.querySelector('select');
    select.onchange=async()=>{
      const m=Number(select.value);month.hidden=!m;metrics.hidden=!!m;
      if(!m)return;
      month.textContent='월별 집계 중…';
      try{
        const html=await A1Pilot.monthly(m);
        if(+select.value===m)month.innerHTML=html;
      }catch{month.textContent='월별 원자료를 불러오지 못했습니다.'}
    };
    const footer=root.querySelector('footer');
    const link=document.createElement('button');link.type='button';link.textContent='운영 판단 ↓';
    link.onclick=()=>{
      const target=el('du-action');
      if(!target)return;
      target.tabIndex=-1;
      target.focus({preventScroll:true});
      const reveal=()=>target.scrollIntoView({block:'start',behavior:'instant'});
      reveal();
      if(id!=='A5')return;
      // The embedded route tool reports its final height after its data loads.
      const observer=new ResizeObserver(()=>{
        if(document.activeElement===target)reveal();
        else stop();
      });
      const controls=new AbortController();
      function stop(){observer.disconnect();controls.abort()}
      for(const event of ['wheel','touchstart','pointerdown','keydown','blur'])
        window.addEventListener(event,stop,{once:true,passive:true,signal:controls.signal});
      observer.observe(el('pulseMain'));
      setTimeout(stop,6000);
    };
    footer.append(link);
    el('du-action')?.remove();
    const action=document.createElement('section');action.id='du-action';
    const [title,obs,why,act,url,next]=actions[id];
    action.innerHTML='<h2>운영 판단 · 2025년 기준</h2>';
    explain(action,title,obs,why,act);
    const a=document.createElement('a');a.href=url;a.textContent=next+' →';action.append(a);
    el('pulseMain').append(action);
  }
  const actions={
    A2:['주변 대여소가 드문 곳과 함께 비는 곳을 나눠 대응합니다','500m 안에 대안이 없던 476,919회 중에는 이웃 대여소가 없는 경우도 포함됩니다.','인근 대여소가 없으면 보충만으로 도보 접근성이 개선되지 않습니다.','기본 조건의 47곳은 보행로와 설치 공간을 조사하세요. 이웃도 함께 비는 곳은 시간대별 공급을 먼저 조정하세요.','#view=briefing&page=A3','거치대를 옮겨도 될지 확인'],
    A3:['자주 비는 대여소는 거치대 이전을 보류합니다','대여 하위군 505곳 중 284곳이 장기 공백을 빼도 평균보다 자주 비었습니다.','적은 대여 건수에 공급 제약이 섞여 있을 수 있습니다.','보충 전후 칸당 대여를 같은 요일에 비교하고 여유가 지속되는 곳만 이전 후보로 남기세요.','#view=inventory','권장량과 실제 재고 비교'],
    A4:['비가 올 때는 순회 순서를 먼저 조정합니다','비슷한 조건의 287시간에 대여량은 80.8% 적었고 0대율 차이는 −1.74%p였습니다.','대여 감소만으로 미처리 보충 건수를 추정하기 어렵습니다.','회복이 느린 곳은 순회를 유지하고 비가 그친 뒤 재고를 다시 확인하세요.','#view=inventory','부족 지역 확인'],
    A5:['이동 후보와 재고 차이가 겹치는 구간부터 점검합니다','09시 시작 구간의 불일치율은 2대 이상 기준으로 4.95%입니다.','정비와 집계 지연도 같은 차이를 만들 수 있습니다.','반납·다음 대여 사이에 차량 방문이 있었는지 대조하고 확인된 건만 실적으로 집계하세요.','#view=inventory','보충이 필요했던 시각 확인'],
    A7:['월별 수요가 달라져도 모든 지점의 배차를 똑같이 바꾸지 않습니다','서울의 6월 대여는 402만 건, 2월은 163만 건입니다.','월 길이와 날씨가 달라 총량만으로 필요한 자전거 수를 정하기 어렵습니다.','동일 요일과 시간에 순유출과 0대가 반복되는 대여소부터 보충하세요.','#view=inventory','시간별 권장량 확인'],
    A8:['권장량에 미달하면 실제로 비는 시각부터 확인합니다','평일 90백분위 기준 미달률은 15.7%, 미달 시 평균 부족은 2.31대입니다.','여전히 자전거가 남은 시간도 미달에 포함됩니다.','반복해서 비는 곳부터 배차하고, 한 대를 옮긴 뒤 공급지 재고가 하한보다 작으면 보류하세요.','#view=briefing&page=A5','재고 변화 대조'],
  };
  return {setup,explain,at,cards,series};
})();
