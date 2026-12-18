"use strict";
const HourlyBalance=(()=>{
  const fmt=n=>n.toLocaleString('ko-KR'), sign=n=>(n>0?'+':'')+fmt(n);
  const rate=(n,d)=>d?100*n/d:null;
  const pct=x=>x==null?'—':x.toFixed(2)+'%';
  const hour=h=>String(h).padStart(2,'0')+'시';
  const days=['전체 요일','평일','주말'];
  const labels=['직전 반납','다음 대여','시민 대여','시민 반납','예상 증감','실제 증감','불일치율'];
  const series=[
    ['이동 후보의 두 기록 시각','건',[0,1],'직전 반납은 출발지, 다음 대여는 도착지의 시각입니다. 두 지점 사이의 실제 이동 시각은 알 수 없습니다.'],
    ['시민 대여와 반납','건',[2,3],'양쪽 정시의 재고를 모두 확인한 대여소에서 발생한 거래만 합산합니다.'],
    ['예상 증감과 실제 재고 증감','대',[4,5],'예상 증감은 반납에서 대여를 뺀 값입니다. 실제 증감은 다음 정시 재고에서 시작 재고를 뺀 값입니다.'],
    ['재고 불일치율','%',[6],'대여소마다 실제 증감과 예상 증감의 차이를 먼저 계산한 뒤 절댓값이 기준 이상인 구간을 셉니다.']
  ];
  let selected=8, current;
  function prepare(c,threshold,area,week){
    const region=overviewData.areas[area][0],parts=week?[week-1]:[0,1];
    const basis=overviewData.hourlyMoves[region];
    const dist=movementDistances[c?1:0][2],gap=movementGaps[[0,2,1][c]][2];
    const cut=[1,5,10][threshold];
    const rows=Array.from({length:24},(_,h)=>{
      const counts=basis.map(b=>parts.reduce((n,w)=>n+movementTotal(b[w][h],dist,gap),0));
      const intervals=gap.map(g=>[movementGapLabels[g],...[1,0].map(k=>parts.reduce((n,w)=>n+movementTotal(basis[k][w][h],dist,[g]),0))]);
      const data=parts.map(w=>pulseHourly[region][w][h]);
      const total=i=>data.reduce((n,r)=>n+r[i],0);
      const [n,start,end,rent,ret,diff,plus,minus,added,removed,five,ten]=Array.from({length:12},(_,i)=>total(i));
      const hits=[diff,five,ten][threshold];
      const example=data.map(r=>r[12]).filter(Boolean).sort((a,b)=>Math.abs(b[6])-Math.abs(a[6]))[0];
      const [next,prev,same]=counts,expected=ret-rent,actual=end-start;
      return {h,n,start,end,rent,ret,hits,plus,minus,added,removed,example,next,prev,same,expected,actual,intervals,allRent:total(13),allRet:total(14),
        gap:next-prev,residual:actual-expected,ratio:rate(hits,n),v:[prev,next,rent,ret,expected,actual,rate(hits,n)]};
    });
    const max=fn=>rows.reduce((best,r)=>fn(r)>fn(best)?r:best);
    const peak=max(r=>r.ratio??-1),wide=max(r=>Math.abs(r.gap));
    const scope=region+' · '+days[week];
    current={rows,cut,scope,c};
    return {rows,cut,scope,judgment:!peak.n?'선택 범위에서 비교할 수 있는 재고 관측이 없습니다.':
      scope+'에서 예상보다 자전거가 '+cut+'대 이상 많거나 적었던 비율은 '+hour(peak.h)+'에 '+pct(peak.ratio)+'로 가장 높았습니다. 직전 반납과 다음 대여의 건수 차이는 '+hour(wide.h)+'에 가장 컸습니다. '+(peak.h===wide.h?'시각이 같아도 동일한 작업인지는 확인이 필요합니다.':'기록 시각의 차이만으로 재고 변화를 설명하기 어렵습니다.')};
  }
  function chart(rows,index){
    const [title,unit,keys,description]=series[index],values=rows.flatMap(r=>keys.map(k=>r.v[k])).filter(x=>x!=null);
    const hi=Math.max(...values,0)||1,lo=Math.min(...values,0),x=h=>55+h*20,y=v=>17+122*(hi-v)/(hi-lo);
    const axis=v=>unit==='%'?v.toFixed(1)+'%':fmt(Math.round(v));
    const ticks=lo<0?[lo,0,hi]:[0,hi/2,hi];
    const svg=`<svg viewBox="0 0 530 166" aria-hidden="true">
      ${ticks.map(v=>`<line x1="45" x2="525" y1="${y(v)}" y2="${y(v)}" stroke="${v?'#dce7f2':'#91a6bd'}"/><text x="41" y="${y(v)+4}" text-anchor="end">${axis(v)}</text>`).join('')}
      ${keys.map((key,i)=>`<path class="hb-line hb-s${i}" d="${rows.map((r,h)=>r.v[key]==null?'':(h&&rows[h-1].v[key]!=null?'L':'M')+x(h)+' '+y(r.v[key])).join(' ')}"/>`).join('')}
      ${rows.map(({h,v})=>`<g data-hb-slot="${h}"><rect x="${x(h)-10}" width="20" y="8" height="135"/>${keys.map((k,i)=>v[k]==null?'':`<circle class="hb-s${i}" cx="${x(h)}" cy="${y(v[k])}" r="3.5"/>`).join('')}${h%3===0||h===23?`<text x="${x(h)}" text-anchor="middle" y="157">${h}시</text>`:''}</g>`).join('')}
    </svg>`;
    return `<section class="panel bp-card hb-chart"><h2>${title} · ${unit}</h2>
      <div class="hb-values">${keys.map((k,i)=>`<span class="hb-s${i}">${labels[k]} <b data-hb-value="${k}"></b></span>`).join('')}</div>
      <div class="hb-plot">${svg}`+rows.map(r=>`<button type="button" data-hb-hour="${r.h}" style="left:${100*(45+r.h*20)/530}%" title="${hour(r.h)} · ${keys.map(k=>labels[k]+' '+format(r,k)).join(' / ')}" aria-label="${title} ${hour(r.h)} 선택"></button>`).join('')+`</div><p>${description}</p></section>`;
  }
  function format(r,k){
    return k===6?pct(r.ratio):k>=4?sign(r.v[k])+'대':fmt(r.v[k])+'건';
  }
  function render(model,choose,table){
    const {rows,cut,scope}=model;
    const headers=['시작 시각','직전 반납','다음 대여','다음 − 직전','같은 한 시간','전체 대여','전체 반납','비교 대여','비교 반납','시작 재고','종료 재고','예상 증감','실제 증감','실제 − 예상','초과 대수','미달 대수','유효 구간',cut+'대 이상 차이','불일치율'];
    const values=rows.map(r=>[hour(r.h),...['prev','next','gap','same','allRent','allRet','rent','ret','start','end','expected','actual','residual','added','removed','n','hits'].map(k=>fmt(r[k])),pct(r.ratio)]);
    return `<section id="hb" class="lens-section" tabindex="-1">
      <div class="panel bp-card hb-head"><h2>시간대별 이동과 재고 대조</h2>
      <p>2025년 · ${scope} · 시작 정시부터 다음 정시 직전까지 합산했습니다. 그래프에서 같은 시각을 선택해 네 지표를 함께 읽어 보세요.</p>
      <div class="bp-controls">${choose('balanceArea','시간대 비교 지역',overviewData.areas.map(a=>a[0]))}${choose('balanceWeek','시간대 비교 요일',days)}
      <label>비교 시작 시각<select id="hb-hour">${rows.map(r=>`<option value="${r.h}">${hour(r.h)} → ${hour((r.h+1)%24)}</option>`).join('')}</select></label>
      <button type="button" id="hb-peak">불일치율 최고 시각</button><button type="button" id="hb-reset">비교 초기화</button></div>
      <div id="hb-read" aria-live="polite"></div></div>
      <div class="bp-grid">${series.map((_,i)=>chart(rows,i)).join('')}</div>
      <details open class="panel bp-raw"><summary>선택 시각의 직전 반납과 다음 대여 사이 간격</summary><div id="hb-intervals"></div></details>
      <section class="panel bp-card"><h2>실제 거래와 재고가 어긋난 사례</h2><div id="hb-example"></div></section>
      <details open class="panel bp-raw"><summary>24시간 원수치와 계산 기준 · ${scope}</summary>
        <p>이동 후보는 반납과 다음 대여가 다른 대여소에서 발생한 동일 자전거 기록입니다. 지역·요일은 각 기록 시점에 따릅니다. ‘같은 한 시간’은 두 기록이 같은 날짜의 같은 시 구간에 속한 건수로, 두 기록 간격이 60분 이내인 조건보다 좁습니다.</p>
        <p>거래량과 재고는 두 정시의 재고가 모두 있는 대여소만 비교합니다. 23시는 다음 날 0시와 대조하며 연도 밖 구간은 제외합니다. 시작·종료 재고는 여러 날의 대여소별 재고 합계입니다. 초과와 미달 대수는 1대 이상 차이를 방향별로 더하며 필터 기준은 불일치 구간 수와 비율에만 적용합니다.</p>${table(headers,values)}</details>
    </section>`;
  }
  function bind(){
    const root=document.getElementById('hb');
    if(!root)return;
    const {rows,cut}=current, select=root.querySelector('#hb-hour');
    function show(h){
      selected=h;select.value=h;
      const r=rows[h];
      root.querySelectorAll('[data-hb-slot]').forEach(el=>el.classList.toggle('is-current',+el.dataset.hbSlot===h));
      root.querySelectorAll('[data-hb-hour]').forEach(el=>el.tabIndex=+el.dataset.hbHour===h?0:-1);
      root.querySelectorAll('[data-hb-value]').forEach(el=>el.textContent=hour(h)+' · '+format(r,+el.dataset.hbValue));
      const field=(label,value,note)=>`<div><span>${label}</span><b>${value}</b><small>${note}</small></div>`;
      root.querySelector('#hb-read').innerHTML=field('다음 대여 − 직전 반납',sign(r.gap)+'건',fmt(r.next)+' − '+fmt(r.prev)+'건')+
        field('실제 증감 − 예상 증감',sign(r.residual)+'대','초과 '+fmt(r.added)+'대 · 미달 '+fmt(r.removed)+'대')+
        field(cut+'대 이상 불일치',pct(r.ratio),fmt(r.hits)+' / '+fmt(r.n)+'구간');
      root.querySelector('#hb-intervals').innerHTML=`<p>${hour(h)}에 직전 반납이 있었던 후보와 다음 대여가 있었던 후보를 각 거래 사이의 경과 시간으로 나눕니다. 이 간격에는 대기 시간이 포함됩니다.</p>
        <div class="bp-table"><table><thead><tr><th>기록 간격</th><th>직전 반납 기준</th><th>다음 대여 기준</th><th>다음 − 직전</th></tr></thead>
        <tbody>${r.intervals.map(([label,p,n])=>`<tr><td>${label}</td><td>${fmt(p)}건</td><td>${fmt(n)}건</td><td>${sign(n-p)}건</td></tr>`).join('')}</tbody></table></div>`;
      const tradeNote=root.querySelectorAll('.hb-chart p')[1];
      tradeNote.textContent=hour(h)+' 전체 대여 '+fmt(r.allRent)+'건, 반납 '+fmt(r.allRet)+'건 중 두 정시 모두 관측된 대여소의 거래만 그래프와 재고 비교에 사용합니다.';
      const sample=root.querySelector('#hb-example');
      if(!r.example||Math.abs(r.example[6])<cut){sample.textContent='이 시각에는 선택 기준에 해당하는 사례가 없습니다.';return}
      const [i,t,start,rent,ret,end,delta]=r.example,[code,name]=pulseBalance.stations[i];
      const expected=start-rent+ret;
      sample.innerHTML=`<strong></strong><p>시작 재고 ${start}대 − 대여 ${rent}건 + 반납 ${ret}건 = 예상 ${expected}대입니다. 다음 정시에는 실제 ${end}대로 기록돼 <b>예상보다 ${Math.abs(delta)}대 ${delta>0?'많았습니다':'적었습니다'}.</b></p>
        <p>선택 시각에서 절대 차이가 가장 큰 사례입니다. 정비·재배치나 기록 시차를 구분하려면 작업 이력이 필요합니다. <a href="inventory-balance/index.html?station=${encodeURIComponent(code)}&date=${hDates[Math.floor(t/24)]}#detail" target="_blank" rel="noopener">이 대여소의 당일 불일치 기록 보기 ↗</a></p>`;
      sample.querySelector('strong').textContent=hDates[Math.floor(t/24)]+' · '+hour(h)+' · '+name+' ('+code+')';
    }
    select.onchange=()=>show(+select.value);
    root.querySelector('#hb-reset').onclick=()=>{
      selected=8;
      root.querySelector('[data-param="balanceArea"]').value='0';
      root.querySelector('[data-param="balanceWeek"]').value='0';
      root.dispatchEvent(new CustomEvent('reset-balance',{bubbles:true}));
    };
    root.querySelector('#hb-peak').onclick=()=>show(rows.reduce((best,r)=>r.ratio>best.ratio?r:best).h);
    for(const b of root.querySelectorAll('[data-hb-hour]')){
      b.onclick=()=>show(+b.dataset.hbHour);
      b.onkeydown=e=>{
        if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
        e.preventDefault();show((+b.dataset.hbHour+(e.key==='ArrowLeft'?23:1))%24);
        b.parentElement.querySelector('[data-hb-hour="'+selected+'"]').focus();
      };
    }
    show(selected);
  }
  return {prepare,render,bind};
})();
