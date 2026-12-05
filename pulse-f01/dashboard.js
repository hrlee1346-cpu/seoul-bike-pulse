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
function kpi(label,value,description,method) {
  const group = element('div',undefined,'kpi');
  const term = element('dt',label);
  const info = element('button','?','info');
  info.type = 'button';
  addTip(info, method, label+' 지표 설명');
  term.append(info);
  group.append(term,element('dd',value),element('p',description));
  byId('kpis').append(group);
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
  all:['두 방향의 대여 건수 합계가 큰 순서','대여 건수']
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
function orientation(r,mode=state.mode) {
  return mode==='two' ? Number(r[5]>r[4]) : Number(r[3]>r[2]);
}
function rankValue(r) {
  if(state.mode==='one')return Math.abs(r[2]-r[3]);
  return state.mode==='two'?Math.max(r[4],r[5]):r[2]+r[3];
}
function rankRows() {
  const terms=byId('station-search').value.trim().toLocaleLowerCase('ko').split(/\s+/).filter(Boolean);
  const district=byId('district').value;
  const strict=state.mode==='one'&&byId('strict').checked;
  const order=orders[state.mode];
  state.results=terms.length||district||strict?order.filter(id=>{
    const p=id*8, a=rankData[p], b=rankData[p+1];
    return (!strict||Math.min(rankData[p+2],rankData[p+3])===0)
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
    const label=state.mode==='all'?a[1]+' ↔ '+b[1]:title;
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
    button.addEventListener('click',event=>{
      selectRoute(id);
      if(event.detail&&matchMedia('(max-width:980px)').matches) scrollToDetail();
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
    plot.append(button);
    const label=element('span',spec.labels[index]);
    label.style.gridColumn=index+1;
    ticks.append(label);
  }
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
    ['당일 매칭',n(match[0])+'쌍 · '+(valuesByDirection[0]?pct(match[0],valuesByDirection[0]):'—')],
    ['매칭 발생일',n(match[3])+' / '+n(days)+'일'],
    ['60분 이내 / 제한 재매칭',match[0]?pct(match[1],match[0])+' / '+pct(match[2],match[0]):'—']
  ];
  byId('route-kpis').replaceChildren(...result.map(([key,value])=>{
    const item=element('span',key+' ');
    item.append(element('b',value));
    return item;
  }));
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
  byId('flow-finding').textContent=hourly.map((series,i)=>['A → B','B → A'][i]+(series[peaks[i]]?' '+peaks[i]+'시가 가장 많았습니다('+d(series[peaks[i]])+(q.date?'건':'건/일')+').':'의 거래가 없습니다.')).join(' ');

  const stock=detail.stocks.map(value=>stockSummary(value,q.days));
  const observations=stock.map(hours=>hours.map(v=>v.obs?(q.date?v.qty:100*v.zero/v.obs):null));
  byId('stock-subtitle').textContent=q.date?'정시 가용 자전거 · 대':'유효 정시 관측 중 가용 자전거 0대 · %';
  drawChart(byId('stock-chart'),{ariaLabel:'양쪽 대여소 시간별 재고',labels:hourLabels,values:observations,max:q.date?ceilScale(observations):100,hourly:true,percent:!q.date,colors:['stock-a','stock-b'],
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
function scrollToDetail() {
  const target=byId('route-detail');
  if(parent===window)target.scrollIntoView({block:'start'});
  else parent.postMessage({type:'pulse-f01-scroll',offset:target.getBoundingClientRect().top},'*');
}
async function start() {
  const [pairs,trips,matched,strict]=meta.summary;
  kpi('전체 경로',n(pairs)+'개','대여가 기록된 대여소 쌍',flowMethod);
  kpi('당일 대여',n(trips)+'건','서로 다른 대여소의 두 방향 합계',flowMethod);
  kpi('양방향 매칭 경로',n(matched)+'개','당일 순서 매칭이 한 건 이상',matchMethod);
  kpi('역방향 0건 경로',n(strict)+'개','한쪽 방향에서만 기록된 대여소 쌍',flowMethod);
  addTip(byId('rank-help'),matchMethod+'\n단방향 우세는 많은 방향 거래−적은 방향 거래. 양방향은 두 방향 중 큰 순서 매칭값.');
  addTip(byId('calendar-help'),flowMethod+'\n월·일 차트는 선택 요일 합계. 월이나 날짜를 눌러 상세를 바꿀 수 있습니다.');
  addTip(byId('flow-help'),flowMethod);
  addTip(byId('stock-help'),stockMethod+'\n특정 날짜 선택 시 시간별 가용 대수를 표시합니다.');
  try {
    const blob=await loadAsset('index',0);
    const size=pairs*8;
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
    for(const button of document.querySelectorAll('.modes button'))
      button.addEventListener('click',()=>{state.mode=button.dataset.mode;rankRows();});
    for(const id of ['district','strict'])byId(id).addEventListener('change',rankRows);
    byId('station-search').addEventListener('input',()=>{
      clearTimeout(searchTimer);
      searchTimer=setTimeout(rankRows,100);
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
      selectRoute(meta.example);scrollToDetail();
    });
    rankRows();
  }catch(error){
    byId('status').textContent='경로 순위를 열 수 없습니다. 페이지와 함께 제공된 데이터 폴더를 확인해 주세요.';
    console.error(error);
  }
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
