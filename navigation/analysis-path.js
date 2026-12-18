"use strict";
const AnalysisPath=(()=>{
  const home='#view=briefing&page=A1';
  const charts={
    data:['#topic=A06&table=30','#pulseCoveragePane','원천 자료와 범위'],
    time:[home,'#a1hours','시간대별 대여와 0대율'],
    near:['#view=overview&focus=access&area=서울 전체','#accessAreaLabel','반경별 대체 가능성'],
    slots:['#view=briefing&page=A3','칸당 이용 하위','하위 20%의 거치대와 대여'],
    season:[home,'#a1months','월별 대여 추이'],
    rain:['#view=weather&area=0&month=0&day=all','#wxDayComparison','강수일과 그 외 날 비교'],
    example:['#view=briefing&page=A8','평일 아침 실측','마곡역과 학교 앞 재고'],
    route:['#view=briefing&page=A8','반납지를 바꾸면 얼마나','실제 이동 거리와 경로'],
    test:['#view=briefing&page=A8','27.3%를 만든','반납 변경 모의실험 가정'],
    compare:['#view=briefing&page=A8','전체 16건','16개 시나리오 비교'],
    protect:['#view=briefing&page=A3','거치대 이전 전','이전 전 공급 부족 점검'],
    adjust:['#view=weather&area=0&month=0&day=all','#wxModelGroup','기상 보정과 제외일']
  };
  function sync(p,bar){
    const key=p.get('evidence');
    if(!Object.hasOwn(charts,key))return;
    const hash=location.hash;
    const order=Object.keys(charts),i=order.indexOf(key);
    const next=order[i+1];
    const href=k=>charts[k][0]+'&evidence='+k;
    bar.hidden=false;
    bar.setAttribute('aria-label','연관 그래프 이동');
    bar.innerHTML=`<div><strong>${charts[key][2]}</strong><nav><a href="${home}">연간 요약</a>${i?'<a href="'+href(order[i-1])+'">이전 근거</a>':''}${next?'<a href="'+href(next)+'">'+charts[next][2]+' →</a>':''}</nav></div>`;
    let tries=0;
    function seek(){
      if(hash!==location.hash)return;
      const target=AnalysisSections.target(charts[key][1]);
      if(target?.getClientRects().length)AnalysisSections.jump(target);
      else if(++tries<100)requestAnimationFrame(seek);
    }
    requestAnimationFrame(()=>requestAnimationFrame(seek));
  }
  return {sync};
})();
