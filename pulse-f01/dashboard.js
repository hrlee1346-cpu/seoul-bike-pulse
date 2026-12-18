'use strict';
const byId = id => document.getElementById(id);
const count = new Intl.NumberFormat('ko-KR');
const decimal = new Intl.NumberFormat('ko-KR',{minimumFractionDigits:1,maximumFractionDigits:1});
const n = value => count.format(value);
const d = value => decimal.format(value);
const pct = (a,b) => b ? d(100*a/b)+'%' : '미관측';
const signed = value => (value > 0 ? '+' : '') + d(value);
const sum = values => values.reduce((a,b)=>a+b,0);
const time = h => String(h).padStart(2,'0');
const period = '기간 2025.01.01–12.31 · KST';
const matchMethod = '출처 D01 서울시 따릉이 대여이력\n'+period+'\n같은 날 A→B 도착 이후 B→A 출발을 선입선출로 1대1 대응. 동시각은 도착 먼저.';
const flowMethod = '출처 D01 서울시 따릉이 대여이력\n'+period+'\n같은 날 시작·종료한 유효 거래의 출발 시각별 건수를 선택 구간 전체 달력일로 나눔.';
const stockMethod = '출처 D04 서울시 대여 가능 수량 · D03 대여소 메타데이터\n'+period+'\n유효 정시 관측의 0대 건수 ÷ 유효 관측 수. 관측률은 유효 관측 ÷ 선택 구간 기대 정시.';
const ranges = [[7,10,'아침 07–09시'],[17,20,'저녁 17–19시']];
let tipOwner;
const tip = byId('tooltip');

function addTip(el, value, label) {
  el.dataset.tip = value;
  if(label) el.setAttribute('aria-label',label);
}
function showTip(el) {
  tipOwner = el;
  tip.textContent = el.dataset.tip;
  tip.hidden = false;
  el.setAttribute('aria-describedby','tooltip');
  const box = el.getBoundingClientRect();
  const left = Math.max(10, Math.min(box.left + (box.width-tip.offsetWidth)/2, innerWidth-tip.offsetWidth-10));
  const top = box.top > tip.offsetHeight+12 ? box.top-tip.offsetHeight-7 : box.bottom+7;
  tip.style.left = left+'px';
  tip.style.top = Math.max(7, Math.min(top, innerHeight-tip.offsetHeight-7))+'px';
}
function hideTip() {
  tipOwner?.removeAttribute('aria-describedby');
  tipOwner = undefined;
  tip.hidden = true;
}
document.addEventListener('pointerover',event=>{
  const trigger = event.target.closest?.('[data-tip]');
  if(trigger && event.pointerType!=='touch' && trigger!==tipOwner) {
    hideTip();
    showTip(trigger);
  }
});
document.addEventListener('pointerout',event=>{
  if(event.pointerType!=='touch' && tipOwner?.contains(event.target) && !tipOwner.contains(event.relatedTarget) && tipOwner!==document.activeElement) hideTip();
});
document.addEventListener('focusin',event=>{
  if(event.target.dataset.tip) {
    hideTip();
    showTip(event.target);
  }
});
document.addEventListener('focusout',event=>{if(event.target===tipOwner) hideTip();});
document.addEventListener('click',event=>{
  const el = event.target.closest?.('[data-tip]');
  hideTip();
  if(el) showTip(el);
});
window.addEventListener('scroll',hideTip,{passive:true});
window.addEventListener('resize',hideTip);
document.addEventListener('keydown',event=>{if(event.key==='Escape') hideTip();});

function element(tag, text, classes) {
  const node = document.createElement(tag);
  if(text !== undefined) node.textContent = text;
  if(classes) node.className = classes;
  return node;
}

const meta = window.F01_META;
const stationKeys = meta.stations.map(([id,name,district])=>[id,name,district].join(' ').toLocaleLowerCase('ko'));
const dateStart = Date.UTC(2025,0,1);
const calendar = Array.from({length:365},(_,i)=>{
  const date=new Date(dateStart+i*864e5);
  return {day:i,iso:date.toISOString().slice(0,10),month:date.getUTCMonth()+1,
    num:date.getUTCDate(),weekend:date.getUTCDay()===0||date.getUTCDay()===6};
});
const dateByIso = new Map(calendar.map(item=>[item.iso,item]));
const pageSize=12;
const choices = {
  two:['반대 방향 출발과 연결된 당일 매칭이 많은 순서','매칭 쌍'],
  one:['두 방향 거래 건수의 차이가 큰 순서','거래 차이'],
  all:['두 방향 합계 순 · 출발지와 도착지를 입력하면 지정한 방향부터 표시합니다','대여 건수']
};
const state = {mode:'two',page:0,selected:-1,orientation:0,detail:null,revision:0};
const loading = new Map();
const caches={route:new Map(),stock:new Map()};
let rankData,orders;
let searchTimer;
let stockLinks;

async function unzip(encoded) {
  const bytes = Uint8Array.fromBase64 ? Uint8Array.fromBase64(encoded) : Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).arrayBuffer();
}
window.registerF01 = (kind,id,encoded)=>{
  loading.get(kind+id)?.resolve(unzip(encoded));
};
function loadAsset(kind,id) {
  const cache=caches[kind];
  if(cache?.has(id)) {
    const promise=cache.get(id);
    cache.delete(id);
    cache.set(id,promise);
    return promise;
  }
  const key=kind+id;
  if(loading.has(key)) return loading.get(key).promise;
  const path=kind==='index'?'index.js':kind+'-data/'+id+'.js';
  const script=element('script');
  script.src=path;
  const entry={};
  const promise=new Promise((resolve,reject)=>{
    entry.resolve=resolve;
    script.onerror=()=>reject(new Error(path+' 로딩 실패'));
  }).finally(()=>{loading.delete(key);script.remove();});
  entry.promise=promise;
  loading.set(key,entry);
  if(cache) {
    cache.set(id,promise);
    if(cache.size>5) cache.delete(cache.keys().next().value);
    promise.catch(()=>{if(cache.get(id)===promise)cache.delete(id);});
  }
  document.head.append(script);
  return promise;
}

function row(id) {
  return rankData.subarray(id*8,id*8+8);
}
let pairFilters=null;
function pairFits(a,b){
  return pairFilters[0].has(a)&&pairFilters[1].has(b);
}
function stationSet(field){
  const q=byId(field).value.trim().toLowerCase();
  return new Set(meta.stations.flatMap(([code,name],i)=>{
    if(!q)return [i];
    const ok=/^\d+$/.test(q)?code===q:stationKeys[i].includes(q)||(code+' · '+name).toLowerCase()===q;
    return ok?[i]:[];
  }));
}
function orientation(r,mode=state.mode) {
  if(mode==='all'&&pairFilters)return pairFits(r[0],r[1])?0:1;
  return mode==='two' ? Number(r[5]>r[4]) : Number(r[3]>r[2]);
}
function rankValue(r) {
  if(state.mode==='one')return Math.abs(r[2]-r[3]);
  return state.mode==='two'?Math.max(r[4],r[5]):r[2]+r[3];
}
function rankRows() {
  const custom=state.mode==='all';
  byId('pair-fields').hidden=!custom;
  byId('station-search').parentElement.hidden=custom;
  pairFilters=custom&&(byId('pair-a').value.trim()||byId('pair-b').value.trim())?[stationSet('pair-a'),stationSet('pair-b')]:null;
  const terms=custom?[]:byId('station-search').value.trim().toLocaleLowerCase('ko').split(/\s+/).filter(Boolean);
  const district=byId('district').value;
  const strict=state.mode==='one'&&byId('strict').checked;
  const order=orders[state.mode];
  state.results=pairFilters||terms.length||district||strict?order.filter(id=>{
    const p=id*8, a=rankData[p], b=rankData[p+1];
    return (!pairFilters||pairFits(a,b)||pairFits(b,a))
      && (!strict||Math.min(rankData[p+2],rankData[p+3])===0)
      && (!district||meta.stations[a][2]===district||meta.stations[b][2]===district)
      && terms.every(term=>stationKeys[a].includes(term)||stationKeys[b].includes(term));
  }):order;
  state.page=0;
  if(!state.results.includes(state.selected)) {
    if(state.results.length) selectRoute(state.results[0]);
    else displayEmpty();
  } else if(orientation(row(state.selected))!==state.orientation) {
    selectRoute(state.selected);
  }
  drawList();
}
function drawList() {
  const total=state.results.length;
  const start=state.page*pageSize;
  const visible=state.results.slice(start,start+pageSize);
  const max=total?rankValue(row(state.results[0])):1;
  const buttons=[];
  for(const [index,id] of visible.entries()){
    const r=row(id),dir=orientation(r), a=meta.stations[r[dir]], b=meta.stations[r[1-dir]];
    const title=a[1]+' → '+b[1];
    const label=state.mode==='all'&&!pairFilters?a[1]+' ↔ '+b[1]:title;
    const value=rankValue(r), button=element('button',undefined,'rank-row');
    button.type='button';
    button.dataset.route=id;
    button.setAttribute('aria-pressed',String(id===state.selected));
    button.setAttribute('aria-controls','route-detail');
    const desc=element('span');
    const bar=element('span',undefined,'rank-bar'), fill=element('i');
    fill.style.width=100*value/max+'%';
    bar.setAttribute('aria-hidden','true');
    bar.append(fill);
    desc.append(element('span',label,'rank-name'),element('small','A→B '+n(r[2+dir])+' · B→A '+n(r[3-dir])),bar);
    button.append(element('span',n(start+index+1),'rank-index'),desc,element('span',n(value),'rank-value'));
    addTip(button,title+'\nA→B '+n(r[2+dir])+'건 · B→A '+n(r[3-dir])+'건\n당일 '+n(r[4+dir])+'쌍 · 발생 '+n(r[6+dir])+'일\n'+matchMethod);
    button.addEventListener('click',()=>{
      selectRoute(id);
      if(singleColumn.matches){
        byId('rank-panel').open=false;
        byId('route-title').focus({preventScroll:true});
        scrollToDetail();
      }
    });
    buttons.push(button);
  }
  byId('ranking').replaceChildren(...(buttons.length?buttons:[element('p','조건에 맞는 경로가 없습니다.','rank-zero')]));
  byId('rank-summary').textContent=n(total)+'개 경로'+(total?' · '+n(start+1)+'–'+n(start+visible.length)+'위':'');
  byId('rank-description').textContent=choices[state.mode][0];
  byId('rank-unit').textContent=choices[state.mode][1];
  const maximum=Math.ceil(total/pageSize);
  byId('page-label').textContent='/ '+n(maximum)+'쪽';
  byId('page-number').disabled=!maximum;
  byId('page-number').max=Math.max(1,maximum);
  byId('page-number').value=state.page+1;
  byId('prev').disabled=!state.page;
  byId('next').disabled=start+visible.length>=total;
  byId('strict-field').hidden=state.mode!=='one';
  for(const button of document.querySelectorAll('.modes button'))
    button.setAttribute('aria-pressed',String(button.dataset.mode===state.mode));
}

function decodeRoute(buffer,local) {
  const bytes=new Uint8Array(buffer);
  let pos=0;
  function read() {
    let value=0,shift=0;
    for(;;) {
      const byte=bytes[pos++];
      if(byte===undefined||shift>28)throw new Error('경로 데이터 손상');
      value|=(byte&127)<<shift;
      if(byte<128)return value;
      shift+=7;
    }
  }
  for(let i=0;i<local;i++) {
    read();
    const length=read();
    pos+=length;
  }
  const size=read(), length=read(), end=pos+length;
  let day=-1;
  const result=[];
  for(let i=0;i<size;i++) {
    day+=read();
    const matches=Array.from({length:6},read);
    const bins=Array.from({length:read()},()=>[read(),read()]);
    result.push({day,matches,bins});
  }
  if(pos!==end)throw new Error('경로 데이터 길이 불일치');
  return result;
}
function readStation(buffer,id) {
  return new Uint16Array(buffer,(id%48)*8760*6,8760*3);
}
function displayEmpty() {
  ++state.revision;
  state.selected=-1;
  state.detail=null;
  byId('route-title').textContent='경로 상세';
  byId('route-meta').textContent='';
  byId('status').textContent='선택할 경로가 없습니다.';
  byId('route-content').hidden=true;
}
async function selectRoute(id) {
  const r=row(id), dir=orientation(r), a=r[dir], b=r[1-dir];
  state.selected=id;
  state.orientation=dir;
  const token=++state.revision;
  state.detail=null;
  byId('route-title').tabIndex=-1;
  byId('route-title').textContent=meta.stations[a][1]+' → '+meta.stations[b][1];
  byId('route-meta').textContent='A '+meta.stations[a][0]+' · '+(meta.stations[a][2]||'자치구 미연결')+'  /  B '+meta.stations[b][0]+' · '+(meta.stations[b][2]||'자치구 미연결');
  for(const button of byId('ranking').querySelectorAll('button'))
    button.setAttribute('aria-pressed',String(+button.dataset.route===id));
  byId('route-content').hidden=true;
  byId('status').textContent='경로와 대여소 재고를 불러오는 중입니다.';
  try{
    const routeData=await loadAsset('route',Math.floor(id/4096));
    if(token!==state.revision)return;
    state.detail={days:decodeRoute(routeData,id%4096),stocks:[null,null],stations:[a,b],stockStatus:'loading'};
    renderDetail();
    const stocks=await Promise.allSettled([a,b].map(s=>loadAsset('stock',Math.floor(s/48))));
    if(token!==state.revision)return;
    state.detail.stocks=stocks.map((response,j)=>response.status==='fulfilled'?readStation(response.value,[a,b][j]):null);
    state.detail.stockStatus=stocks.some(response=>response.status==='rejected')?'error':'ok';
    renderDetail();
  }catch(error){
    if(token!==state.revision)return;
    byId('status').textContent='경로를 여는 중 오류가 발생했습니다. 항목을 다시 선택해 주세요.';
    console.error(error);
  }
}

function requested() {
  const date=dateByIso.get(byId('date').value);
  const month=+(date?.month||byId('month').value);
  const week=byId('week').value;
  const eligible=calendar.filter(item=>week==='all'||item.weekend===(week==='we'));
  const days=date?[date]:eligible.filter(item=>!month||item.month===month);
  return {date, month, week, eligible,days};
}
function chooseDate(iso) {
  const day=dateByIso.get(iso);
  if(!day)return;
  byId('date').value=iso;
  byId('month').value=day.month;
  const week=byId('week');
  if(week.value!=='all'&&day.weekend!==(week.value==='we'))week.value='all';
  renderDetail();
}
function flowSummary(detail,chosen) {
  const chosenDays=new Set(chosen.days.map(item=>item.day));
  const flow=Array.from({length:2},()=>Array(24).fill(0));
  const bins=chosen.month?new Date(Date.UTC(2025,chosen.month,0)).getUTCDate():12;
  const periods=Array.from({length:2},()=>Array(bins).fill(0));
  const match=[0,0,0,0];
  for(const entry of detail.days) {
    const date=calendar[entry.day];
    const inPeriod=(!chosen.month||date.month===chosen.month)&&(chosen.week==='all'||date.weekend===(chosen.week==='we'));
    const inSelected=chosenDays.has(entry.day);
    if(!inPeriod&&!inSelected)continue;
    const slot=chosen.month?date.num-1:date.month-1;
    for(const [bin,count] of entry.bins){
      const dir=Number(bin>=24)^state.orientation;
      if(inPeriod)periods[dir][slot]+=count;
      if(inSelected)flow[dir][bin%24]+=count;
    }
    if(inSelected){
      const offset=state.orientation*3;
      for(let i=0;i<3;i++)match[i]+=entry.matches[offset+i];
      match[3]+=Number(entry.matches[offset]>0);
    }
  }
  return {periods,flow,match};
}
function stockSummary(stock,days) {
  return Array.from({length:24},(_,hour)=>{
    let obs=0, zero=0, net=0,qty=0;
    if(stock)for(const d of days){
      const slot=(d.day*24+hour)*3;
      if(!stock[slot])continue;
      qty=stock[slot]-1;
      obs++;
      zero+=Number(qty===0);
      net+=stock[slot+1]-stock[slot+2];
    }
    return {obs,zero,net,qty};
  });
}
function ceilScale(values) {
  const max=Math.max(0,...values.flat().filter(v=>v!==null));
  if(max<=4)return 4;
  const unit=10**Math.floor(Math.log10(max/4));
  return 4*unit*Math.ceil(max/(4*unit));
}
function recommendationLines(series,max) {
  const svgNS='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(svgNS,'svg');
  svg.classList.add('goal-lines');
  svg.setAttribute('viewBox','0 0 24 100');
  svg.setAttribute('preserveAspectRatio','none');
  svg.setAttribute('aria-hidden','true');
  series.forEach((values,i)=>{
    let penUp=true;
    const points=values.flatMap((value,h)=>{
      if(value===null){penUp=true;return [];}
      const point=(penUp?'M':'L')+(h+(i===0?.25:.75))+' '+(100-100*value/max);
      penUp=false;
      return [point];
    });
    const path=document.createElementNS(svgNS,'path');
    path.setAttribute('d',points.join(' '));
    path.setAttribute('vector-effect','non-scaling-stroke');
    path.classList.add(i===0?'goal-a':'goal-b');
    svg.append(path);
  });
  return svg;
}

function drawChart(host, spec) {
  const grid=element('div',undefined,'chart-grid');
  grid.setAttribute('role','group');
  grid.setAttribute('aria-label',spec.ariaLabel);
  const axis=element('div',undefined,'axis');
  const plot=element('div',undefined,'plot period');
  const ticks=element('div',undefined,'ticks period');
  const length=spec.labels.length;
  grid.style.setProperty('--bins',length);
  axis.setAttribute('aria-hidden','true');
  ticks.setAttribute('aria-hidden','true');
  for(let i=0;i<=4;i++){
    const tick=element('span',n(spec.max*(4-i)/4)+(spec.percent?'%':''));
    tick.style.top=i*25+'%';
    axis.append(tick);
  }
  for(let index=0;index<length;index++){
    const peak=spec.hourly&&(index>=7&&index<=9||index>=17&&index<=19);
    const button=element('button',undefined,'hour'+(peak?' peak':''));
    button.type='button';
    const text=spec.detail(index);
    addTip(button,text+'\n'+spec.method,text);
    if(spec.select){
      button.setAttribute('aria-pressed',String(index===spec.active));
      button.addEventListener('click',()=>spec.select(index));
    }
    for(let j=0;j<2;j++){
      const val=spec.values[j][index];
      const bar=element('i',undefined,val===null?'missing':spec.colors[j]);
      if(val!==null)bar.style.height=val>0?'max(2px, '+100*val/spec.max+'%)':'0';
      bar.setAttribute('aria-hidden','true');
      button.append(bar);
    }
      for(const [series,goals] of (spec.goals??[]).entries()){
      const value=goals[index];
      if(value===null)continue;
      const mark=element('i',undefined,'goal '+(series===0?'goal-a':'goal-b'));
      mark.style.bottom=100*value/spec.max+'%';
      mark.setAttribute('aria-hidden','true');
      button.append(mark);
    }
    plot.append(button);
    const label=element('span',spec.labels[index]);
    label.style.gridColumn=index+1;
    ticks.append(label);
  }
  if(spec.goals)plot.append(recommendationLines(spec.goals,spec.max));
  grid.append(axis,plot,ticks);
  host.replaceChildren(grid);
}
const hourLabels=Array.from({length:24},(_,h)=>h%3===0||h===23?time(h):'');
function renderDetail() {
  const detail=state.detail;
  if(!detail)return;
  const q=requested();
  const {periods,flow,match}=flowSummary(detail,q);
  const days=q.days.length;
  const basis=q.date?q.date.iso:(q.month?q.month+'월':'2025년')+' · '+days+'일';
  const valuesByDirection=flow.map(sum);
  const result=[
    ['선택 기간',basis],['A→B / B→A',valuesByDirection.map(n).join(' / ')+'건'],
    ['당일 왕복 후보',n(match[0])+'쌍 · '+(valuesByDirection[0]?pct(match[0],valuesByDirection[0]):'—')],
    ['매칭 발생일',n(match[3])+' / '+n(days)+'일'],
    ['60분 이내 / 제한 재매칭',match[0]?pct(match[1],match[0])+' / '+pct(match[2],match[0]):'—']
  ];
  byId('route-kpis').replaceChildren(...result.map(([key,value])=>{
    const item=element('div',undefined,'route-stat');
    item.append(element('span',key),element('b',value));
    return item;
  }));
  const diff=valuesByDirection[0]-valuesByDirection[1];
  byId('pair-difference').textContent=(!sum(valuesByDirection)?'선택 기간에 이 구간을 오간 대여가 없습니다.':diff?
    (diff>0?'A → B':'B → A')+' 방향이 반대 방향보다 '+n(Math.abs(diff))+'건 많았습니다. '+(diff>0?'A':'B')+'에서 자전거가 자주 비었는지 아래 시간별 재고를 확인하세요.':
    '두 방향 대여 건수가 같습니다. 출발과 반납 시각이 다르면 한쪽이 일시적으로 빌 수 있습니다.');
  byId('clear-date').disabled=!q.date;
  byId('status').textContent=detail.stockStatus==='loading'?'재고를 불러오는 중입니다.':detail.stockStatus==='error'?'일부 재고 자료를 열 수 없습니다.':'';
  byId('route-content').hidden=false;

  const periodLabels=periods[0].map((_,i)=>!q.month||i%5===0||i===periods[0].length-1?String(i+1):'');
  byId('calendar-subtitle').textContent=q.month?q.month+'월 일별 대여 건수 · 막대를 누르면 날짜별 상세':'월별 대여 건수 · 막대를 누르면 월별 상세';
  const focusPeriod=periods[0].map((v,i)=>v+periods[1][i]);
  const high=focusPeriod.indexOf(Math.max(...focusPeriod));
  byId('calendar-finding').textContent=focusPeriod[high]?(q.month?q.month+'월 ':'')+(high+1)+(q.month?'일':'월')+'의 양방향 합계가 '+n(focusPeriod[high])+'건으로 가장 많았습니다.':'선택한 조건에서 집계된 거래가 없습니다.';
  drawChart(byId('calendar-chart'),{
    ariaLabel:'기간별 양방향 대여 건수',labels:periodLabels,values:periods,max:ceilScale(periods),colors:['flow-a','flow-b'],
    detail:i=>(q.month?q.month+'월 '+(i+1)+'일':(i+1)+'월')+' · A→B '+n(periods[0][i])+'건 · B→A '+n(periods[1][i])+'건',
    select:i=>{
      if(q.month)chooseDate('2025-'+time(q.month)+'-'+time(i+1));
      else{byId('month').value=i+1;renderDetail();}
      byId('calendar-chart').querySelectorAll('button')[q.month?i:0]?.focus({preventScroll:true});
    },
    active:q.date?q.date.num-1:-1,method:flowMethod+' 월·일 차트는 선택 요일의 거래 합계.'
  });

  const hourly=flow.map(series=>series.map(v=>v/days));
  byId('flow-subtitle').textContent=q.date?'시간대별 출발 · 건':'시간대별 일평균 출발 · 건/일';
  drawChart(byId('flow-chart'),{ariaLabel:'시간별 두 방향 출발',labels:hourLabels,values:hourly,max:ceilScale(hourly),hourly:true,colors:['flow-a','flow-b'],
    detail:h=>time(h)+'시 · A→B '+d(hourly[0][h])+' · B→A '+d(hourly[1][h])+(q.date?'건':'건/일'),
    method:flowMethod});
  const peaks=hourly.map(series=>series.indexOf(Math.max(...series)));
  byId('flow-finding').textContent=hourly.map((series,i)=>['A → B','B → A'][i]+(series[peaks[i]]?' '+peaks[i]+'시 최대 '+d(series[peaks[i]])+(q.date?'건':'건/일'):' 거래 0건')).join(' · ');

  const stock=detail.stocks.map(value=>stockSummary(value,q.days));
  const observations=stock.map(hours=>hours.map(v=>v.obs?(100*v.zero/v.obs):null));
  byId('stock-subtitle').textContent=q.date?'정시 가용 자전거 0대 여부':'유효 정시 관측 중 가용 자전거 0대 · %';
  drawChart(byId('stock-chart'),{ariaLabel:'양쪽 대여소 시간별 재고',labels:hourLabels,values:observations,max:Math.min(100,Math.max(20,ceilScale(observations))),hourly:true,percent:true,colors:['stock-a','stock-b'],
    detail:h=>time(h)+'시 정시\n'+stock.map((series,i)=>{
      const v=series[h];
      return ['A','B'][i]+' · '+(!v.obs?'미관측':q.date?n(v.qty)+'대':pct(v.zero,v.obs)+' ('+n(v.zero)+'/'+n(v.obs)+'회)')+' · 관측률 '+pct(v.obs,days);
    }).join('\n'),method:stockMethod});
  const windows=ranges.flatMap(([lo,hi,label])=>stock.map((series,i)=>{
    const span=series.slice(lo,hi);
    const [obs,zero,net]=['obs','zero','net'].map(key=>sum(span.map(v=>v[key])));
    return {obs,zero,net,label,station:i,expected:days*(hi-lo)};
  }));
  const highest=windows.filter(w=>w.obs).sort((a,b)=>b.zero/b.obs-a.zero/a.obs)[0];
  byId('stock-finding').textContent=highest?(highest.zero?meta.stations[detail.stations[highest.station]][1]+' '+highest.label+'의 0대율이 두 비교 구간 중 가장 높습니다('+pct(highest.zero,highest.obs)+').':'아침·저녁의 유효 재고 관측에서 0대가 없었습니다.'):'아침·저녁에 표시할 유효 관측이 없습니다.';
  byId('windows').replaceChildren(...windows.map(w=>{
    const tr=element('tr'), th=element('th',['A','B'][w.station]+' · '+w.label);
    th.scope='row';
    const zero=element('td');
    zero.append(element('b',pct(w.zero,w.obs)),element('br'),element('span',n(w.zero)+'/'+n(w.obs)));
    tr.append(th,zero,element('td',pct(w.obs,w.expected)),element('td',w.obs?signed(w.net/w.obs):'—'));
    return tr;
  }));
  refreshRecommendation();
  byId('inventory-links').replaceChildren(...detail.stations.flatMap((station,i)=>{
    const code=meta.stations[station][0];
    if(stockLinks&&!stockLinks.has(code))return [];
    const a=element('a',['A','B'][i]+' 대여소 재고 계획');
    const params = new URLSearchParams({view:'inventory',station:code,period:q.date?'day':String(q.month),week:q.week});
    if(q.date)params.set('date',q.date.iso);
    a.href='../index.html#'+params.toString();
    a.target=parent===window?'_self':'_parent';
    return [a];
  }));
}
function scrollToPanel(target) {
  if(parent===window)target.scrollIntoView({block:'start'});
  else parent.postMessage({type:'pulse-f01-scroll',offset:target.getBoundingClientRect().top},'*');
}
function scrollToDetail() {
  scrollToPanel(byId('route-detail'));
}
const singleColumn=matchMedia('(max-width:900px)');
function syncRankingLayout(){
  byId('rank-panel').open=!singleColumn.matches;
}
singleColumn.addEventListener('change',syncRankingLayout);
syncRankingLayout();

async function start() {
  addTip(byId('rank-help'),matchMethod+'\n단방향 우세는 많은 방향 거래−적은 방향 거래. 양방향은 두 방향 중 큰 순서 매칭값.');
  addTip(byId('calendar-help'),flowMethod+'\n월·일 차트는 선택 요일 합계. 월이나 날짜를 눌러 상세를 바꿀 수 있습니다.');
  addTip(byId('flow-help'),flowMethod);
  addTip(byId('recommended-help'),recommendationMethod);
  addTip(byId('stock-help'),stockMethod+'\n특정 날짜 선택 시 0대 관측 여부를 표시합니다.');
  try {
    const blob=await loadAsset('index',0);
    const size=meta.summary[0]*8;
    rankData=new Uint32Array(blob,0,size);
    orders={};
    let index=size;
    for(const [i,mode] of ['one','two','all'].entries()){
      orders[mode]=new Uint32Array(blob,index*4,meta.sortLengths[i]);
      index+=meta.sortLengths[i];
    }
    const districts=[...new Set(meta.stations.map(r=>r[2]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ko'));
    for(const district of districts)byId('district').append(new Option(district,district));
    for(let month=1;month<=12;month++)byId('month').append(new Option(month+'월',month));
    function showRanking() {
      byId('rank-panel').open=true;
      rankRows();
    }
    const opts=document.createDocumentFragment();
    for(const [code,name,district] of meta.stations)opts.append(new Option(district,code+' · '+name));
    byId('station-options').append(opts);
    function setMode(mode){
      clearTimeout(searchTimer);
      state.mode=mode;
      state.selected=-1;
      showRanking();
    }
    for(const button of document.querySelectorAll('.modes button'))
      button.addEventListener('click',()=>setMode(button.dataset.mode));
    window.addEventListener('message',e=>{
      if(e.source!==parent||e.data?.type!=='pulse-f01-mode'||!['all','two'].includes(e.data.mode))return;
      setMode(e.data.mode);
      parent.postMessage({type:'pulse-f01-applied',mode:e.data.mode},'*');
    });
    if(parent!==window)parent.postMessage({type:'pulse-f01-ready'},'*');
    const a=byId('pair-a'),b=byId('pair-b');
    for(const input of [a,b])input.addEventListener('input',()=>{
      clearTimeout(searchTimer);
      searchTimer=setTimeout(showRanking,130);
    });
    byId('reverse-pair').onclick=()=>{[a.value,b.value]=[b.value,a.value];showRanking()};
    byId('clear-pair').onclick=()=>{a.value=b.value=byId('district').value='';setMode('all')};
    for(const id of ['district','strict'])byId(id).addEventListener('change',showRanking);
    byId('station-search').addEventListener('input',()=>{
      clearTimeout(searchTimer);
      searchTimer=setTimeout(showRanking,100);
    });
    for(const [id,delta] of [['prev',-1],['next',1]])
      byId(id).addEventListener('click',()=>{state.page+=delta;drawList();});
    byId('page-number').addEventListener('change',event=>{
      const value=Math.trunc(event.currentTarget.valueAsNumber);
      state.page=Math.min(+event.currentTarget.max-1,Math.max(0,Number.isFinite(value)?value-1:state.page));
      drawList();
    });
    byId('month').addEventListener('change',()=>{byId('date').value='';renderDetail();});
    byId('week').addEventListener('change',()=>{
      const date=dateByIso.get(byId('date').value);
      if(date&&byId('week').value!=='all'&&date.weekend!==(byId('week').value==='we'))byId('date').value='';
      renderDetail();
    });
    byId('date').addEventListener('change',()=>{
      const dateValue=byId('date').value;
      if(dateByIso.has(dateValue))chooseDate(dateValue);
      else{byId('date').value='';renderDetail();}
    });
    byId('clear-date').addEventListener('click',()=>{byId('date').value='';renderDetail();});
    byId('example').addEventListener('click',()=>{
      byId('week').value='wd';byId('month').value=0;byId('date').value='';
      byId('station-search').value=byId('district').value='';setMode('two');selectRoute(meta.example);scrollToDetail();
    });
    rankRows();
  }catch(error){
    byId('status').textContent='경로 순위를 열 수 없습니다. 페이지와 함께 제공된 데이터 폴더를 확인해 주세요.';
    console.error(error);
  }
}
const recommendationMethod='출처 · 재고 계획(D01 대여이력, D04 정시 재고).\n2025년 KST. 한 시간 안에서 누적 대여가 누적 반납을 가장 많이 앞선 대수의 90번째 백분위수(P90). 품절 의심 표본 제외. 월 표본 12개 미만이면 계절, 이후 연간으로 넓힙니다. 날짜 선택 시 그날은 권장 산출에서 제외됩니다.';
let recommendationKey='';
let recommendationResult=null;
let recommendationRequest=0;

function refreshRecommendation(){
  const q=requested(), detail=state.detail;
  if(!detail)return;
  const codes=detail.stations.map(id=>meta.stations[id][0]);
  const date=q.date?.iso??'';
  const key=[...codes,q.month,q.week,date].join('|');
  byId('stock-table-a').textContent='A · '+meta.stations[detail.stations[0]][1];
  byId('stock-table-b').textContent='B · '+meta.stations[detail.stations[1]][1];
  byId('recommended-subtitle').textContent=q.date?'실제 정시 재고와 P90 권장 · 대':'실제 정시 재고 중앙값과 P90 권장 · 대';
  if(key!==recommendationKey){
    recommendationKey=key;
    recommendationResult=null;
    recommendationRequest++;
    if(parent!==window)parent.postMessage({type:'pulse-f01-recommend',id:recommendationRequest,codes,month:q.month,week:q.week,date},'*');
  }
  drawRecommendation();
}
function renderRecommendationTable(table,series){
  const rows=hourLabels.map((_,hour)=>{
    const row=element('tr');
    const timeCell=element('th',time(hour)+'시');
    timeCell.scope='row';
    row.append(timeCell);
    for(const values of series){
      const [actual,target]=values?.[hour]??[null,null];
      const difference=actual===null||target===null?null:actual-target;
      row.append(element('td',actual===null?'—':d(actual)));
      row.append(element('td',target===null?'—':d(target),'target'));
      row.append(element('td',difference===null?'—':signed(difference),difference<0?'short':''));
    }
    return row;
  });
  table.replaceChildren(...rows);
}

function drawRecommendation(){
  const chart=byId('recommended-chart');
  const table=byId('recommendation-rows');
  if(!recommendationResult||recommendationResult.error)table.replaceChildren();
  const finding=byId('recommended-finding');
  if(!recommendationResult){
    chart.replaceChildren();
    finding.textContent=parent===window?'통합 대시보드의 당일 양방향 이동에서 권장 재고를 조회할 수 있습니다.':'재고 계획의 권장값을 불러오는 중입니다.';
    return;
  }
  if(recommendationResult.error){
    chart.replaceChildren();
    finding.textContent='권장 재고 자료를 열 수 없습니다.';
    return;
  }
  const series=recommendationResult.rows;
  renderRecommendationTable(table,series);
  const actual=series.map(rows=>hourLabels.map((_,i)=>rows?.[i][0]??null));
  const goals=series.map(rows=>hourLabels.map((_,i)=>rows?.[i][1]??null));
  drawChart(chart,{ariaLabel:'대여소별 실제·권장 정시 재고',labels:hourLabels,values:actual,goals,max:ceilScale([...actual,...goals]),hourly:true,colors:['stock-a','stock-b'],
    detail:h=>time(h)+'시 정시\n'+series.map((rows,i)=>{
      const tag=['A','B'][i];
      if(!rows)return tag+' · 재고 계획 자료 없음';
      const [observed,goal,sample,scope,observations]=rows[h];
      const real=observed===null?'미관측':d(observed)+'대 ('+n(observations)+'회)';
      const recommended=goal===null?'산출 표본 없음':n(goal)+'대 ('+scope+' · '+n(sample)+'개 표본)';
      const diff=observed!==null&&goal!==null?' · 실제 − 권장 '+signed(observed-goal)+'대':'';
      return tag+' · 실제 '+real+' · 권장 '+recommended+diff;
    }).join('\n'),method:recommendationMethod});
  const comparable=series.flatMap((rows,station)=>(rows??[]).flatMap(([actual,goal],hour)=>
    actual!==null&&goal!==null?[{station,hour,short:goal-actual}]:[]));
  const biggest=comparable.sort((a,b)=>b.short-a.short)[0];
  finding.textContent=!biggest?'실제와 권장을 함께 비교할 수 있는 정시가 없습니다.':
    biggest.short<=0?'실제와 권장이 확인된 시간대에서 권장 미달이 없었습니다.':
    ['A','B'][biggest.station]+' 대여소 '+time(biggest.hour)+'시, 실제가 권장보다 '+d(biggest.short)+'대 적었습니다.';
}
window.addEventListener('message',event=>{
  if(event.source!==parent||event.data?.type!=='pulse-f01-recommend-result'||event.data.id!==recommendationRequest)return;
  recommendationResult=event.data;
  drawRecommendation();
});

for(const link of document.querySelectorAll('.overview-head nav a')){
  link.addEventListener('click',event=>{
    event.preventDefault();
    const section=byId(link.hash.slice(1));
    section.open=true;
    scrollToPanel(section);
    section.querySelector('summary').focus({preventScroll:true});
  });
}
window.addEventListener('message',event=>{
  if(event.source!==parent||event.data?.type!=='pulse-f01-stations'||!Array.isArray(event.data.ids))return;
  stockLinks=new Set(event.data.ids);
  renderDetail();
});
if(parent!==window){
  document.body.classList.add('embedded');
  let previousHeight=0;
  new ResizeObserver(()=>{
    const height=Math.ceil(document.querySelector('main').getBoundingClientRect().height+26);
    if(previousHeight!==height){previousHeight=height;parent.postMessage({type:'pulse-f01-height',height},'*');}
  }).observe(document.querySelector('main'));
}
start();
