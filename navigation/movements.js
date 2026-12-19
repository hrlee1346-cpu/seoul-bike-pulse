"use strict";
const Movements=(()=>{
  const root=()=>document.getElementById('flowExplorer');
  const nf=new Intl.NumberFormat('ko-KR');
  const fmt=n=>nf.format(n);
  const pct=(a,b)=>b?(100*a/b).toFixed(2)+'%':'—';
  const esc=v=>String(v??'미연결').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const sum=(a,k)=>a.reduce((t,r)=>t+r[k],0);
  const idxMax=a=>a.indexOf(Math.max(...a));
  const mName=i=>i?i+'월':'연간';
  const cell=(v,unit)=>v==null?'—':fmt(v)+unit;
  function plot(v,unit,dec=1){
    const max=Math.max(...v,0.01);
    return `<div class="mv-columns">${v.map((n,i)=>`<div title="${i+1}월 · ${fmt(n)}${unit}"><b>${n.toFixed(dec)}</b><i class="${i===idxMax(v)?'mv-peak':''}" style="height:${n/max*76}%"></i><span>${i+1}월</span></div>`).join('')}</div>`;
  }
  function line(v,unit){
    const lo=Math.floor(Math.min(...v)*10)/10-.2,hi=Math.ceil(Math.max(...v)*10)/10+.2;
    const x=i=>24+i*46,y=n=>137-106*(n-lo)/(hi-lo);
    return `<div class="mv-chart"><svg role="img" aria-label="월별 재고 차이 비율" viewBox="0 0 554 174">
      ${[31,66,101,137].map(t=>`<path d="M12 ${t} H542" stroke="#e2e8f0"/>`).join('')}
      <polyline points="${v.map((n,i)=>[x(i),y(n)].join(',')).join(' ')}" stroke="#005aaa" stroke-width="2.6" fill="none"/>
      ${v.map((n,i)=>`<g><title>${i+1}월 · ${n.toFixed(2)}${unit}</title><circle cx="${x(i)}" cy="${y(n)}" r="4" fill="${i===idxMax(v)?'#004191':'#1487c8'}"/><text x="${x(i)}" y="${y(n)-11}">${n.toFixed(2)}</text><text x="${x(i)}" y="163">${i+1}월</text></g>`).join('')}</svg></div>`;
  }
  function heat(labels,cols,values,style){
    const max=Math.max(...values.flat(),1e-9);
    return `<div class="mv-heatwrap"><div class="mv-heat" style="--cols:${cols.length};min-width:${120+cols.length*(cols.length>10?27:96)}px"><span></span>${cols.map(c=>`<span>${c}</span>`).join('')}
      ${values.map((row,i)=>`<strong>${labels[i]}</strong>`+row.map((n,j)=>{
        const level=Math.sqrt(n/max);
        return `<span title="${labels[i]} · ${cols[j]} · ${style(n)}" style="background:rgba(0,74,155,${.045+.93*level});color:${level>.59?'white':'#192b42'}">${style(n)}</span>`;
      }).join('')).join('')}</div></div>`;
  }
  let reading={};
  function summary({values,c,rides,threshold,area,weekFilter,metrics,grid,card,table,insights,controls,choose}){
    const {city,week}=truckHourly;
    const model=HourlyBalance.prepare(c,threshold,area,weekFilter);
    const total=sum(city,1),changed=sum(city,2),n=values.reduce((a,b)=>a+b,0);
    const col=[2,7,8][threshold],cut=['2대','5대','10대'][threshold];
    const rates=city.map(r=>100*r[col]/r[1]);
    const intensity=values.map((v,i)=>1000*v/rides[i]);
    const top=idxMax(values),risk=idxMax(rates),high=idxMax(intensity);
    const countByHour=Array.from({length:7},()=>Array(24).fill(0));
    for(const r of week)countByHour[r[0]-1][r[1]]=100*r[col+1]/r[2];
    const hourPeak=idxMax(countByHour.flat());
    const days=['월','화','수','목','금','토','일'];
    const mode=['전체','300m 이상 · 6시간 이내','300m 이상 · 1시간 이내'][c];
    reading={
      '월별 위치':[top+1+'월에 위치 변경 후보가 가장 많습니다','서울 전체 · '+mode+' 후보 '+fmt(values[top])+'건입니다.','거래량이 많으면 연결할 수 있는 기록도 늘어납니다.','대여 1천 건당 후보 순위와 대조하세요.'],
      '월별 재고':[risk+1+'월에 재고 불일치율이 가장 높습니다',cut+' 이상 차이가 난 비율은 '+rates[risk].toFixed(2)+'%입니다.','시민 거래 외에 정비나 집계 지연도 영향을 줍니다.','해당 월의 작업 이력을 먼저 확인하세요.'],
      '대여 1천':[high+1+'월은 대여 규모를 감안해도 후보가 가장 많습니다','대여 1천 건당 '+intensity[high].toFixed(1)+'건입니다.','거래량의 영향을 줄여도 계절별 정비 수요는 남습니다.','해당 월의 반복 경로를 배차 일지와 대조하세요.'],
      '재고 차이의 방향':['2대 이상 차이 중 예상보다 재고가 많았던 비율은 '+pct(sum(city,3),changed)+'입니다','연간 불일치 구간은 '+fmt(changed)+'개입니다.','늘어난 구간과 줄어든 구간을 합산하면 서로 상쇄됩니다.','양쪽 지점의 차이가 반대 방향으로 나타나는지 확인하세요.'],
      '요일별 재고':[days[Math.floor(hourPeak/24)]+'요일 '+hourPeak%24+'시에 불일치율이 가장 높습니다',cut+' 이상 차이가 난 비율은 '+countByHour.flat()[hourPeak].toFixed(2)+'%입니다.','정시를 기준으로 묶어 실제 이동 시각에는 오차가 있습니다.','앞뒤 한 시간의 작업 기록도 함께 확인하세요.']
    };
    return insights('시간대 비교 · '+model.scope+' · 2025년',[
      `서울 전체 · ${mode} 후보는 ${top+1}월 ${fmt(values[top])}건으로 가장 많고, 대여 1천 건당으로는 ${high+1}월이 가장 높습니다.`,
      `재고가 예상과 ${cut} 이상 차이 난 비율은 ${risk+1}월 ${rates[risk].toFixed(2)}%로 가장 높았습니다.`,
      `요일·시간별로는 ${days[Math.floor(hourPeak/24)]}요일 ${hourPeak%24}시 시작 구간이 ${countByHour.flat()[hourPeak].toFixed(2)}%로 가장 높았습니다.`],[
        '이동 후보는 동일 자전거의 반납과 다음 대여를 연결한 건수입니다. 재고 차이율은 유효한 대여소별 시간 구간을 분모로 계산합니다.',
        `${risk+1}월의 반복 경로와 ${days[Math.floor(hourPeak/24)]}요일 ${hourPeak%24}시의 재고 차이를 각각 점검하고, 양쪽에 자주 등장하는 대여소를 추려 보세요.`,
        `${cut} 이상 차이가 난 구간의 배차·정비 기록을 대조하세요. 후보 건수만으로 실제 차량 운행 횟수나 비용을 산정할 수 없습니다.`],[
        '직전 반납과 다음 대여가 몰리는 시간이 다르면 재고도 예상과 다르게 변할까요? 시간대별 거래와 실제 자전거 대수를 대조했습니다.',
        model.judgment,
        '같은 대여소 사이에서 이동이 반복되는지 보려고 출발·도착지와 기록 일수를 연결했습니다.'+(c===2?' 1시간 조건의 상세 자료가 없어 전체 후보를 엽니다.':''),
        '위치 변경 후보로 이동','#view=briefing&page=A5&tab=routes&basis='+(c===1?'tight':'all')
      ])+
      '<div id="truckTrends" class="hb-city"><strong>서울 전체 · 월별 추이와 요일별 분포</strong><p>위치가 바뀐 자전거가 많은 달과 재고 차이가 잦은 요일·시각을 비교하세요. 한 시간 뒤 예상보다 1대 많거나 적은 경우는 불일치에서 제외합니다. 비율의 분모는 양쪽 정시 재고를 확인한 전체 구간입니다.</p></div>'+
      controls(choose('flowCase','위치 변경 조건',['전체 후보','300m 이상 · 6시간 이내','300m 이상 · 1시간 이내']),choose('residualCut','재고 차이 절댓값',['2대 이상','5대 이상','10대 이상']))+
      metrics(['서울 연간 위치 변경 후보',fmt(n)+'건'],['대여 1천 건당 후보',(1000*n/rides.reduce((a,b)=>a+b,0)).toFixed(1)+'건'],['재고 차이 '+cut+' 이상',fmt(sum(city,col))+'구간'],['비교 가능 구간 대비',pct(sum(city,col),total)])+
      grid(card('월별 위치 변경 후보 · 천 건',plot(values.map(x=>x/1000),'천 건'),'같은 자전거의 직전 반납소와 다음 대여소가 다른 기록입니다.　<a href="#view=briefing&page=A5&tab=routes">전체 경로 분석 →</a>'),
        card('월별 재고 차이 비율 · %',line(rates,'%'),'정시 재고 증감에서 시민 반납 − 대여를 뺀 값의 절댓값이 '+cut+' 이상인 비율입니다.　<a href="#view=workbench&section=flows&doc=inventoryBalance">재고 원자료 →</a>'))+
      card('요일별 재고 차이 집중 시간 · '+cut+' 이상',heat(days,Array.from({length:24},(_,i)=>i+'시'),countByHour,v=>v.toFixed(1)),'단위 % · 시작 시각 기준입니다. 양쪽 정시 재고가 모두 유효한 구간만 비교했습니다. 색이 진할수록 비율이 높습니다.')+
      grid(card('대여 1천 건당 후보',plot(intensity,'건'),'월별 후보 수 ÷ 같은 달 대여 건수 × 1,000. 대여 규모가 다른 달을 비교하세요.'),
        card('재고 차이의 방향 · 연간 2대 이상 고정',`<div class="mv-split"><i style="width:${100*sum(city,3)/changed}%"></i></div>`+
        table(['거래로 예상한 재고 대비','대여소·시간','차이 구간 중'],[['실제 재고가 많음',fmt(sum(city,3)),pct(sum(city,3),changed)],['실제 재고가 적음',fmt(sum(city,4)),pct(sum(city,4),changed)]]),'2대 이상 차이 기준 · 전체 '+fmt(total)+'개 구간 중 '+pct(changed,total)+'에서 차이가 났습니다. 동일한 사건으로 간주해 후보 수와 합산하지 않습니다.'))+
      '<details open class="panel bp-raw"><summary>월별 후보와 재고 차이 원수치</summary>'+table(['월','위치 변경 후보','대여','재고 비교 가능','차이 '+cut+' 이상','비율'],city.map((r,i)=>[mName(i+1),fmt(values[i]),fmt(rides[i]),fmt(r[1]),fmt(r[col]),pct(r[col],r[1])]))+'</details>'+
      HourlyBalance.render(model,choose,table);
  }

  let pending,db,active=[],focus=null,page=0;
  const size=20;
  const id=k=>document.getElementById('mv-'+k);
  const dataLink='#view=workbench&section=flows&doc=';
  const table=(headers,body)=>`<div class="mv-scroll"><table><thead><tr>${headers.map(t=>'<th>'+t+'</th>').join('')}</tr></thead><tbody>${body.map(r=>'<tr>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`;
  const options=arr=>arr.map((v,i)=>`<option value="${i}">${esc(v)}</option>`).join('');
  const districts=['전체 자치구'];
  let residual;
  async function load(){
    if(!window.pulseMovementData){
      await new Promise((resolve,reject)=>{
        const el=document.createElement('script');
        el.src='navigation/movement-data.js';el.onload=resolve;el.onerror=reject;document.head.append(el);
      });
    }
    const bytes=Uint8Array.from(atob(window.pulseMovementData),c=>c.charCodeAt(0));
    const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    db=await new Response(stream).json();
    delete window.pulseMovementData;
    districts.push(...[...new Set(db.stations.map(s=>s[2]||'미연결'))].sort((a,b)=>a.localeCompare(b,'ko')));
    db.labels=db.stations.map(s=>(s[0]+' '+s[1]).replaceAll(' ','').toLowerCase());
    residual=new Map(pulseBalance.stations.map(([key])=>[key,Array.from({length:13},()=>[0,0])]));
    for(const [i,m,n] of pulseBalance.stationMonths){
      const diff=truckHourly.stationHits[i][m-1];
      const series=residual.get(pulseBalance.stations[i][0]);
      for(const j of [0,m]){series[j][0]+=n;series[j][1]+=diff}
    }
  }
  const select=(key,label,values)=>`<label>${label}<select id="mv-${key}">${options(values)}</select></label>`;
  const keyFor=r=>r[0]*db.stations.length+r[1];
  function mount(initialCase){
    const r=root();
    r.innerHTML=`<aside class="pulse-advice" aria-live="polite"><h2>핵심 인사이트</h2><ul class="pulse-insight-list" id="mv-insights"></ul></aside>
      <section class="panel mv-controls">
      ${select('month','집계 기간',['2025년 전체',...Array.from({length:12},(_,i)=>mName(i+1))])}
      ${select('case','후보 기준',['전체 후보','300m 이상 · 6시간 이내'])}
      ${select('from','직전 반납 지역',districts)}${select('to','다음 대여 지역',districts)}
      ${select('dist','직선거리',['전체 거리',...movementDistanceLabels])}
      <label>대여소 이름 또는 번호<input id="mv-search" type="search" placeholder="예: 응암, 3513"></label>
      ${select('order','경로 정렬',['후보 많은 순','기록일 많은 순','거리 긴 순'])}
      <div class="mv-actions"><button id="mv-reset">초기화</button><button id="mv-export">검색 결과 CSV ↓</button></div></section>
      <nav class="mv-jumps" aria-label="분석 위치"><button data-jump="result">지도와 지역</button><button data-jump="pair">선택 경로</button><button data-jump="areas">유입·유출 순위</button><button data-jump="list-panel">전체 경로 조회</button><button data-jump="time">시간대와 거리</button></nav>
      <div id="mv-result"></div>
      <section class="panel" id="mv-list-panel"><div class="mv-heading"><h2>전체 경로 조회</h2><span id="mv-count"></span></div><div id="mv-list"></div>
        <div class="mv-pages"><button id="mv-first">처음</button><button id="mv-prev">이전</button><label>페이지 <input type="number" min="1" id="mv-page"></label><span id="mv-pages"></span><button id="mv-next">다음</button><button id="mv-last">끝</button></div></section>
      <div id="mv-time"></div>
      <section class="panel"><h2>원본 도구와 검증 자료</h2><div class="mv-links">${pulseManifest.sections.flows.files.map(k=>`<a href="${dataLink+k}">${esc(pulseFlowPages[k]?.title||pulseManifest.files[k].title)} →</a>`).join('')}</div><p>동일 자전거의 두 거래를 연결한 후보입니다. 실제 운송 수단과 이동 시각은 작업 로그가 있어야 확인할 수 있습니다.</p></section>`;
    const helpNotes={
      month:'선택한 달의 후보만 지도, 순위, 경로 표에 표시합니다. 맨 아래 시간 분포는 연간 자료입니다.',
      case:'전체는 두 대여소가 다른 모든 연속 거래입니다. 300m 이상·6시간 이내는 가까운 이동과 긴 공백을 제외해도 같은 경로가 반복되는지 확인하는 조건입니다.',
      from:'시민이 자전거를 마지막으로 반납한 곳입니다. 이곳에서 다른 곳으로 옮겨졌을 가능성을 유출로 셉니다.',
      to:'같은 자전거가 다음에 대여된 곳입니다. 이곳으로 옮겨졌을 가능성을 유입으로 셉니다.',
      dist:'두 대여소의 좌표로 계산한 직선거리입니다. 차량이 운행한 도로 길이와 다를 수 있습니다.',
      order:'전체 경로 표의 순서입니다. 지도와 지역 순위는 후보 건수 기준으로 유지합니다.'
    };
    for(const [key,desc] of Object.entries(helpNotes)){
      const field=id(key),label=field.parentElement;
      const help=pulseHelpButton(label.firstChild.textContent,desc);
      const wrap=document.createElement('div');wrap.className='read-field';
      label.replaceWith(wrap);wrap.append(label,help);
    }
    let timer;
    r.querySelector('.mv-controls').onchange=e=>{if(e.target.tagName==='SELECT')refresh()};
    id('search').oninput=()=>{clearTimeout(timer);timer=setTimeout(refresh,180)};
    id('reset').onclick=()=>{r.querySelectorAll(':scope > .mv-controls select').forEach(s=>s.selectedIndex=0);id('search').value='';refresh()};
    id('export').onclick=exportRows;
    id('first').onclick=()=>showPage(0);id('prev').onclick=()=>showPage(page-1);
    id('next').onclick=()=>showPage(page+1);id('last').onclick=()=>showPage(Math.ceil(active.length/size)-1);
    id('page').onchange=()=>showPage(+id('page').value-1);
    r.onclick=e=>{
      const jump=e.target.closest('[data-jump]');
      if(jump)(id(jump.dataset.jump)||id('result')).scrollIntoView({block:'start'});
      if(e.target.closest('[data-clear-area]'))return chooseArea('','');
      const zone=e.target.closest('[data-zone]');
      if(zone){
        const [x,y]=zone.dataset.zone.split(' → ');
        chooseArea(x,y);
      }
      const btn=e.target.closest('[data-pair]');
      if(btn){focus=active[+btn.dataset.pair];renderPair();showPage(page);id('pair').scrollIntoView({block:'start'})}
    };
    renderTime();
    id('list-panel').querySelector('h2').append(pulseHelpButton('전체 경로 조회','방향이 반대인 경로는 별개로 집계합니다. 기록일은 후보가 한 번 이상 나타난 날입니다. 간격 중앙값은 실제 운행 시간이 아닙니다. 출발지 이름을 누르면 상세 비교로 이동합니다.'));
    if(!requestedBasis()){id('case').value=initialCase===1?'1':'0';refresh();}
  }
  function requestedBasis(){
    const basis=new URLSearchParams(location.hash.slice(1)).get('basis');
    if(!['tight','all'].includes(basis))return false;
    root().querySelectorAll(':scope > .mv-controls select').forEach(s=>s.selectedIndex=0);
    id('case').value=basis==='tight'?'1':'0';
    id('search').value='';
    refresh();
    return true;
  }
  const choice=k=>+id(k).value;
  const distanceIndex=v=>v==null?6:[300,500,1000,2000,5000].filter(edge=>v>=edge).length;
  const station=i=>db.stations[i];
  const name=i=>esc(station(i)[1])+' ('+esc(station(i)[0])+')';
  const region=i=>station(i)[2]||'미연결';
  const mode=()=>choice('case');
  function rDisabled(empty){
    for(const btn of root().querySelectorAll('[data-jump]'))btn.disabled=empty&&btn.dataset.jump!=='time';
  }
  function chooseArea(from,to){
    hideAccessTooltip();
    id('from').selectedIndex=from?districts.indexOf(from):0;
    id('to').selectedIndex=to?districts.indexOf(to):0;
    refresh();
    id('routeMap')?.scrollIntoView({block:'start'});
  }
  function refresh(){
    const m=choice('month'),c=mode(),from=choice('from'),to=choice('to'),dist=choice('dist');
    const q=id('search').value.trim().toLowerCase().replaceAll(' ','');
    const order=choice('order'),col=2+c;
    const matches=r=>r[col]&&(!dist||distanceIndex(r[7])===dist-1)&&(!q||db.labels[r[0]].includes(q)||db.labels[r[1]].includes(q));
    const byRegion=(x,y)=>db.routes[m].filter(r=>(!x||region(r[0])===districts[x])&&(!y||region(r[1])===districts[y])&&matches(r));
    active=byRegion(from,to);
    const reverse=from&&to&&from!==to?sum(byRegion(to,from),col):null;
    active.sort((a,b)=>(order===2?(b[7]??-1)-(a[7]??-1):order===1?b[4+c]-a[4+c]:0)||b[col]-a[col]||a[0]-b[0]);
    const n=sum(active,col),total=sum(db.routes[m],col);
    const froms=new Map(),tos=new Map(),bins=Array(7).fill(0);
    let across=0,known=0,top=null;
    const add=(map,key,v)=>map.set(key,(map.get(key)||0)+v);
    for(const row of active){
      const [a,b]=row,v=row[col],x=region(a),y=region(b);
      add(froms,a,v);add(tos,b,v);bins[distanceIndex(row[7])]+=v;
      if(x!=='미연결'&&y!=='미연결'&&!x.includes('미연결')&&!y.includes('미연결')){known+=v;if(x!==y)across+=v}
      if(!top||v>top[col])top=row;
    }
    focus=top;id('export').disabled=!n;
    id('insights').innerHTML=(n?[
      `${mName(m)} 선택 경로는 ${fmt(active.length)}개, 후보는 ${fmt(n)}건입니다. 같은 기간·기준의 서울 전체 중 ${pct(n,total)}입니다.`,
      `두 지역이 확인된 ${fmt(known)}건 중 자치구 경계를 넘은 후보는 ${fmt(across)}건(${pct(across,known)})입니다.`,
      `최다 경로는 ${name(top[0])} → ${name(top[1])}입니다. ${fmt(top[col])}건이 ${top[4+c]}일에 걸쳐 기록됐습니다.`
    ]:['선택 조건에 맞는 경로가 없습니다. 지역·거리·검색 조건을 넓히거나 초기화하세요.']).map(t=>'<li>'+t+'</li>').join('');
    AnalysisStory.render(id('insights').closest('aside'),[
      '같은 자전거가 반납한 곳과 다른 곳에서 다시 대여됐다면 누가 옮겼을까요? 트럭 재배치 가능성을 살피려고 방향별 건수와 반복 일수를 함께 봤습니다.',
      n?`${station(top[0])[1]} → ${station(top[1])[1]} 경로는 ${fmt(top[col])}건이 ${top[4+c]}일에 걸쳐 나타났습니다. `+(top[4+c]>1?'여러 날 관측된 만큼 양쪽 재고를 먼저 점검할 만합니다.':'하루 기록으로 정기 배차를 판단하기 어렵습니다.'):'선택 조건에 맞는 경로가 없습니다. 거리나 지역 조건을 넓혀 보세요.',
      n?'출발지에서 보낼 여유가 있었는지 선택 시각의 재고와 주변 대여소를 확인합니다.':'월별 후보 규모와 기준을 다시 비교합니다.',
      n?'출발지 공급 지도 보기':'월별 추이 보기',n?'#view=axmap&station='+encodeURIComponent(station(top[0])[0])+'&area='+encodeURIComponent('d'+station(top[0])[2]):'#view=briefing&page=A5'
    ]);
    const rank=(map,fn)=>[...map].sort((a,b)=>b[1]-a[1]).slice(0,6).map(([key,v])=>[fn(key),v]);
    const bars=items=>`<div class="mv-bars">${items.map(([key,v])=>`<div><span>${key}</span><i><b style="width:${100*v/Math.max(1,...items.map(r=>r[1]))}%"></b></i><strong>${fmt(v)}</strong></div>`).join('')}</div>`;
    id('result').innerHTML=n?`<div class="bp-kpi">${[['후보',fmt(n)+'건'],['방향별 경로',fmt(active.length)+'개'],['유출 대여소',fmt(froms.size)+'곳'],['유입 대여소',fmt(tos.size)+'곳']].map(([k,v])=>`<div><span>${k}</span><b>${v}</b></div>`).join('')}</div>
      <section class="panel" id="mv-routeMap"></section>
      <div id="mv-pair" class="panel"></div>
      <div class="bp-grid mv-areas" id="mv-areas"><section class="panel"><h2>유출 대여소 · 상위 6곳</h2>${bars(rank(froms,name))}</section><section class="panel"><h2>유입 대여소 · 상위 6곳</h2>${bars(rank(tos,name))}</section></div>
      <section class="panel"><h2>직선거리별 후보 수</h2>${bars(movementDistanceLabels.map((k,i)=>[k,bins[i]]))}<p>유입과 유출은 같은 후보의 두 끝점입니다. 둘을 합산하면 두 번 계산됩니다.</p></section>`:'';
    if(n){
      id('areas').querySelectorAll('section').forEach((panel,i)=>{
        const group=i?tos:froms;
        DecisionUI.explain(panel,(i?'유입':'유출')+' 최상위 지점에 '+fmt(Math.max(...group.values()))+'건이 모였습니다',fmt(group.size)+'곳에서 총 '+fmt(n)+'건을 확인했습니다.','같은 자전거의 두 거래를 연결한 기록이라 운송 수단은 알 수 없습니다.','반대 방향의 이동과 정시 재고가 함께 바뀌었는지 확인하세요.');
      });
      DecisionUI.explain(id('areas').nextElementSibling,movementDistanceLabels[idxMax(bins)]+' 구간에 후보가 가장 많습니다',fmt(n)+'건 중 '+fmt(Math.max(...bins))+'건입니다.','직선거리에는 도로 우회가 반영되지 않습니다.','경로 지도의 실제 연결 도로를 확인한 뒤 작업 시간을 추정하세요.');
      RouteMap.draw({root:id('routeMap'),active,reverse,from:from?districts[from]:'',to:to?districts[to]:'',col,station,region,esc,choose:chooseArea});
      renderPair();
      const facts=['같은 자전거의 직전 반납소와 다음 대여소가 달랐던 횟수입니다. 실제 트럭 운행 횟수가 아닙니다.','같은 두 지점이라도 A에서 B와 B에서 A를 별개로 셉니다.','직전 반납소로 한 번 이상 나타난 대여소 수입니다.','다음 대여소로 한 번 이상 나타난 대여소 수입니다.'];
      id('result').querySelectorAll('.bp-kpi>div').forEach((el,i)=>el.append(pulseHelpButton(el.firstChild.textContent,facts[i])));
      const tips=[
        '직전 반납소에서 발생한 후보 수입니다. 시민 대여 자체가 아닙니다.',
        '다음 대여소에서 발생한 후보 수입니다. 시민 반납 자체가 아닙니다.',
        '경로별 직선거리 기준입니다. 도보·차량 이동거리는 별도 자료가 필요합니다.'
      ];
      id('result').querySelectorAll(':scope > .mv-areas h2, :scope > section:not(#mv-routeMap) h2').forEach((h,i)=>h.append(pulseHelpButton(h.textContent,tips[i])));
    }
    else id('result').innerHTML='<p class="panel">조건에 맞는 경로가 없습니다. 출발·도착 지역 또는 거리 필터를 바꿔 보세요. <button data-clear-area>지역 선택 해제</button></p>';
    rDisabled(!n);
    showPage(0);
  }

  const headers=['직전 반납소','다음 대여소','후보 건수','기록일','직선거리(m)','간격 중앙값(시간)'];
  function fields(r,c){
    return [r[2+c],r[4+c],r[7]??'—',r[c?8:6]==null?'—':(r[c?8:6]/3600).toFixed(2)];
  }
  function showPage(p){
    const count=Math.ceil(active.length/size);
    page=Math.max(0,Math.min(count-1,Math.floor(p)||0));
    const start=page*size,c=mode();
    id('count').textContent=active.length?fmt(start+1)+'–'+fmt(Math.min(start+size,active.length))+' / '+fmt(active.length)+'개':'검색 결과 없음';
    id('list').innerHTML=table(headers,active.slice(start,start+size).map((r,i)=>[
      `<button data-pair="${start+i}" aria-pressed="${r===focus}">${name(r[0])}</button>`,name(r[1]),...fields(r,c)]));
    if(!archiveMode)DetailTables.update(id('list'));
    id('page').value=count?page+1:'';id('page').max=Math.max(count,1);id('page').disabled=!count;
    id('pages').textContent='/ '+fmt(count);
    id('prev').disabled=id('first').disabled=!page;
    id('next').disabled=id('last').disabled=page+1>=count;
  }
  function exportRows(){
    const c=mode(),m=mName(choice('month'));
    const csvrow=values=>values.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',');
    const lines=[csvrow(['기간','후보 기준','유출 ID','유입 ID','유출 지역','유입 지역',...headers])];
    for(const r of active){
      const a=station(r[0]),b=station(r[1]);
      lines.push(csvrow([m,id('case').selectedOptions[0].textContent,a[0],b[0],region(r[0]),region(r[1]),a[1],b[1],...fields(r,c)]));
    }
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob(['\ufeff',lines.join('\r\n')],{type:'text/csv;charset=utf-8'}));
    a.download='따릉이-위치변경-'+m+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  }
  function renderPair(){
    const [a,b]=focus,c=mode(),m=choice('month');
    for(const mark of root().querySelectorAll('.mv-map g[data-pair]'))mark.classList.toggle('mv-picked',active[+mark.dataset.pair]===focus);
    root().querySelectorAll('.rm-side [data-pair]').forEach(btn=>btn.setAttribute('aria-pressed',String(active[+btn.dataset.pair]===focus)));
    const monthly=db.routes.slice(1).map(list=>list.find(r=>keyFor(r)===keyFor(focus))?.[2+c]||0);
    const stationRow=i=>{
      const r=station(i),period=m?[db.flow[i][m-1]]:db.flow[i],counts=residual.get(r[0])?.[m];
      return [name(i),fmt(sum(period,c*2)),fmt(sum(period,c*2+1)),fmt(sum(period,4)),fmt(sum(period,5)),counts?pct(counts[1],counts[0]):'미연결',counts?fmt(counts[0]):'—'];
    };
    const f=fields(focus,c);
    const reverse=db.routes[m].find(r=>r[0]===b&&r[1]===a)?.[2+c]||0;
    id('pair').innerHTML=`<h2>선택 경로　${name(a)} → ${name(b)}</h2>
      <p>${mName(m)} 정방향 ${fmt(f[0])}건 · 반대 방향 ${fmt(reverse)}건 · 기록 ${f[1]}일 · 직선 ${cell(focus[7],'m')} · 기록 간격 중앙값 ${f[3]}시간</p>
      <div class="bp-grid"><div><h3>월별 후보 건수 · 12개월</h3>${plot(monthly,'건',0)}</div>
      <div><h3>두 대여소의 전체 거래와 재고 차이 · ${mName(m)}</h3>${table(['대여소','유입','유출','시민 대여','시민 반납','재고 차이율','유효 구간'],[stationRow(a),stationRow(b)])}
      <p>유입·유출은 각 대여소의 모든 상대 경로를 포함합니다. 재고 차이율은 거래로 설명되지 않는 2대 이상 차이가 난 구간 비중입니다. 선택 경로가 원인인지 확인하려면 작업 기록이 필요합니다.</p></div></div>`;
    DecisionUI.explain(id('pair'),idxMax(monthly)+1+'월에 이 방향 후보가 가장 많습니다','연간 월 최대 '+fmt(Math.max(...monthly))+'건, 선택 기간 반대 방향 '+fmt(reverse)+'건입니다.','두 지점을 오간 기록에는 정비 후 재투입도 포함될 수 있습니다.','동일 시간대에 출발지 감소와 도착지 증가가 겹쳤는지 대조하세요.');
    if(!archiveMode)DetailTables.wrap(id('pair').querySelector('.mv-scroll'),'두 대여소의 거래와 재고 차이');
    id('pair').querySelector('h2').append(pulseHelpButton('선택 경로','정방향과 반대 방향은 같은 기간과 후보 기준으로 비교합니다. 기록일은 이 방향의 후보가 한 번 이상 나타난 날 수입니다. 간격 중앙값에는 대기 시간도 포함됩니다.'));
  }
  function renderTime(){
    id('time').innerHTML=`<section class="panel"><h2>시간대와 거리·간격 · 별도 연간 집계</h2>
      <p>아래는 연간 시각별 집계입니다. 위 경로 검색 조건과 독립적으로 비교할 지역과 시점, 요일을 지정하세요.</p>
      <div class="mv-controls">${select('area','지역',overviewData.areas.map(r=>r[0]))}${select('basis','시각 기준',['다음 대여 · 유입','직전 반납 · 유출','두 기록이 같은 한 시간'])}${select('week','요일',['전체','평일','주말'])}</div>
      <div id="mv-timeBody"></div></section>`;
    function update(){
      const area=overviewData.areas[choice('area')][0],basis=choice('basis'),week=choice('week');
      const matrix=overviewData.hourlyMoves[area][basis].filter((_,i)=>!week||i===week-1);
      const bins=Array.from({length:7},()=>Array(5).fill(0));
      const hourly=Array(24).fill(0);
      for(const day of matrix)day.forEach((values,h)=>values.forEach((n,i)=>{hourly[h]+=n;bins[Math.floor(i/5)][i%5]+=n}));
      const top=idxMax(hourly);
      DecisionUI.at('mv-timeBody',hourly[top]?top+'시에 후보가 가장 많습니다':'선택 조건에 해당하는 기록이 없습니다','시간당 최대 '+fmt(hourly[top])+'건입니다.','기록 간격에는 다음 대여까지의 대기도 포함됩니다.','가까운 경로 중 짧은 간격으로 반복되는 거래부터 대조하세요.');
      id('timeBody').innerHTML=`<p>${esc(area)} · 총 ${fmt(hourly.reduce((a,b)=>a+b,0))}건 · ${hourly[top]?top+'시에 '+fmt(hourly[top])+'건으로 가장 많았습니다.':'일치하는 후보가 없습니다.'}</p>
        <div class="mv-scroll"><div class="mv-hour">${hourly.map((v,h)=>`<div tabindex="0" title="${h}시 · ${fmt(v)}건" aria-label="${h}시 ${fmt(v)}건"><i style="height:${v/Math.max(1,hourly[top])*80}%"></i><span>${h}</span></div>`).join('')}</div></div>
        <h3>직선거리 × 기록 간격 · 건</h3>${heat(movementDistanceLabels,movementGapLabels,bins,fmt)}`;
    }
    id('time').querySelector('h2').append(pulseHelpButton('별도 연간 집계','두 기록이 같은 한 시간 조건은 직전 반납과 다음 대여가 같은 정시 구간에 있는 경우입니다. 1시간 이내 조건보다 좁습니다. 간격은 두 거래 사이의 시간입니다.'));
    id('time').onchange=update;update();
  }
  async function open(initialCase=0){
    if(id('result')){requestedBasis();return;}
    root().innerHTML='<p role="status">서울 전체 경로를 불러오는 중입니다.</p>';
    try{
      await (pending??=load());
      if(!id('result'))mount(initialCase);
    }catch(error){
      pending=null;
      root().innerHTML='<p>경로 집계를 불러오지 못했습니다. <a href="'+dataLink+'flows">기존 경로 자료 열기</a></p>';
      console.error(error);
    }
  }
  return {open,summary,notes:()=>reading};
})();
