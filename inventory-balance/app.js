"use strict";
const {stations,city,stationMonths,week,quality,shardSize}=window.pulseBalance;
const el=id=>document.getElementById(id);
const nf=new Intl.NumberFormat("ko-KR");
const n=value=>nf.format(value);
const signed=value=>value>0?"+"+n(value):n(value);
const pct=(part,total)=>total?(100*part/total).toFixed(2)+"%":"—";
const times=Array.from({length:8760},(_,i)=>new Date(Date.UTC(2025,0,1,i)).toISOString().slice(0,13).replace("T"," "));
const label=slot=>times[slot]+":00";
const months=times.map(iso=>Number(iso.slice(5,7)));
const rankSize=10,detailSize=18;
const state={month:0,station:-1,rankPage:0,detailPage:0,request:0,rows:null,filtered:[]};
const sums=Array.from({length:stations.length},()=>Array(13).fill(null));
const citySums=Array(13).fill(null);
function add(a,b){return b.map((value,i)=>value+(a?.[i]??0));}
for(const [month,...values] of city){
  citySums[month]=values;
  citySums[0]=add(citySums[0],values);
}
for(const [station,month,...values] of stationMonths){
  sums[station][month]=values;
  sums[station][0]=add(sums[station][0],values);
}
function node(tag,text,cls){
  const element=document.createElement(tag);
  if(text!==undefined)element.textContent=text;
  if(cls)element.className=cls;
  return element;
}
function button(text,cb){
  const element=node("button",text);
  element.type="button";
  element.addEventListener("click",cb);
  return element;
}
function showCity(){
  const [valid,unequal,,,plus,minus,five,ten]=citySums[state.month];
  el("scope").textContent=(state.month?state.month+"월":"2025년 연간")+" · 시작·다음 정시가 모두 확인된 대여소–시간";
  const metrics=[
    ["비교 가능 구간",n(valid)+"회"],
    ["차이 있는 구간",n(unequal)+"회 · "+pct(unequal,valid)],
    ["실제가 더 많은 차이 합계","+"+n(plus)+"대"],
    ["실제가 더 적은 차이 합계","−"+n(minus)+"대"]
  ];
  el("metrics").replaceChildren(...metrics.map(([heading,value])=>{
    const card=node("div");
    card.append(node("dt",heading),node("dd",value));
    return card;
  }));
  el("thresholds").textContent="절댓값 5대 이상 "+n(five)+"회 · 10대 이상 "+n(ten)+"회";
  const largest=Math.max(1,...city.flatMap(row=>row.slice(5,7)));
  el("months").replaceChildren(...city.map(([month,,,,,added,removed])=>{
    const btn=button(undefined,()=>{el("month").value=state.month===month?"0":String(month);changeMonth();});
    btn.setAttribute("aria-pressed",String(state.month===month));
    btn.setAttribute("aria-label",month+"월 · ＋"+n(added)+"대 · −"+n(removed)+"대");
    btn.title=btn.getAttribute("aria-label");
    const bars=[node("i",undefined,"up"),node("i",undefined,"down")];
    [added,removed].forEach((value,i)=>bars[i].style.height=(100*value/largest)+"%");
    btn.append(...bars,node("span",month+"월"));
    return btn;
  }));
}
function rankMetric(values,key){
  const [valid,unequal,,,plus,minus]=values;
  if(key==="positive")return plus;
  if(key==="negative")return minus;
  if(key==="rate")return unequal/Math.max(1,valid);
  return plus+minus;
}
function rankItems(){
  const q=el("search").value.trim().toLocaleLowerCase("ko");
  const district=el("district").value;
  const key=el("rank-by").value;
  return stations.flatMap(([id,name,area],i)=>{
    const vals=sums[i][state.month];
    if(!vals||district&&district!==(area??"미연결")||q&&!(id+" "+name).toLocaleLowerCase("ko").includes(q))return [];
    return [{i,id,name,area,vals,value:rankMetric(vals,key)}];
  }).sort((a,b)=>b.value-a.value||b.vals[0]-a.vals[0]||a.i-b.i);
}
function setPaging(prefix,page,total,size){
  el(prefix+"-prev").disabled=page===0;
  el(prefix+"-next").disabled=(page+1)*size>=total;
  el(prefix+"-page").textContent=total?n(page+1)+" / "+n(Math.ceil(total/size)):"—";
}
function renderRanking(resetSelection=false){
  const ranked=rankItems();
  const start=state.rankPage*rankSize;
  el("ranking-count").textContent=n(ranked.length)+"곳 · "+(el("rank-by").value==="rate"?"차이 구간 ÷ 비교 가능 구간":"대여소별 비교 구간의 차이 합계");
  if(resetSelection&&!ranked.some(row=>row.i===state.station))selectStation(ranked[0]?.i??-1);
  el("stations").replaceChildren(...ranked.slice(start,start+rankSize).map((item,index)=>{
    const b=button(undefined,()=>{
      selectStation(item.i);
      renderRanking();
      if(matchMedia("(max-width:790px)").matches)el("detail").scrollIntoView({block:"start"});
    });
    b.setAttribute("aria-pressed",String(item.i===state.station));
    const identity=node("span");
    identity.append(node("strong",(start+index+1)+". "+item.name),node("small",item.id+" · "+(item.area??"미연결")+" · 비교 "+n(item.vals[0])+"회"));
    const value=el("rank-by").value==="rate"?pct(item.vals[1],item.vals[0]):n(item.value)+"대";
    b.append(identity,node("b",value));
    return b;
  }));
  if(!ranked.length)el("stations").append(node("p","조건에 맞는 비교 대여소가 없습니다.","muted"));
  setPaging("rank",state.rankPage,ranked.length,rankSize);
}
const queue=new Map(),shards=new Map();
window.registerBalanceShard=async(id,encoded)=>{
  const pending=queue.get(id);
  if(!pending)return;
  try{
    const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
    const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
    pending.resolve(await new Response(stream).arrayBuffer());
  }catch(error){pending.reject(error);}
};
function loadShard(id){
  if(shards.has(id))return shards.get(id);
  const script=node("script");
  script.src="data/"+id+".js";
  const task=new Promise((resolve,reject)=>{
    queue.set(id,{resolve,reject});
    script.onerror=()=>reject(new Error("상세 파일을 읽지 못했습니다."));
    document.head.append(script);
  }).finally(()=>{script.remove();queue.delete(id);});
  shards.set(id,task);
  if(shards.size>5)shards.delete(shards.keys().next().value);
  task.catch(()=>{if(shards.get(id)===task)shards.delete(id);});
  return task;
}
function decode(buffer,localIndex){
  const view=new DataView(buffer);
  let offset=0;
  for(let i=0;i<localIndex;i++)offset+=4+10*view.getUint32(offset,true);
  const rows=view.getUint32(offset,true);
  offset+=4;
  return Array.from({length:rows},(_,i)=>{
    const [slot,start,end,rent,returned]=Array.from({length:5},(_,j)=>view.getUint16(offset+10*i+2*j,true));
    const expected=start+returned-rent;
    return {slot,start,end,rent,returned,expected,delta:end-expected};
  });
}
async function selectStation(i){
  state.station=i;
  const seq=++state.request;
  state.rows=null;
  state.detailPage=0;
  renderDetail();
  if(i<0)return;
  try{
    const buffer=await loadShard(Math.floor(i/shardSize));
    if(seq!==state.request)return;
    state.rows=decode(buffer,i%shardSize);
    renderDetail();
  }catch(error){
    if(seq!==state.request)return;
    el("detail-status").textContent="상세 파일을 불러올 수 없습니다. 대여소를 다시 선택하세요.";
  }
}
function detailRow(row){
  const tr=node("tr");
  const time=node("th",label(row.slot));
  time.scope="row";
  tr.append(time,...[row.start,row.end,row.rent,row.returned,row.expected].map(value=>node("td",n(value))),node("td",signed(row.delta),row.delta>0?"pos":"neg"));
  return tr;
}
function renderDetail(){
  const id=state.station;
  const validSelection=id>=0;
  const [code,name,district]=validSelection?stations[id]:[];
  const values=validSelection?sums[id][state.month]:null;
  el("detail-title").textContent=validSelection?name:"대여소 상세";
  el("detail-context").textContent=validSelection?code+" · "+(district??"자치구 미연결")+" · "+(state.month?state.month+"월":"연간"):"";
  el("detail-summary").textContent=values?"선택 기간 비교 "+n(values[0])+"회 중 차이 "+n(values[1])+"회("+pct(values[1],values[0])+") · 5대 이상 "+n(values[6])+"회 · 10대 이상 "+n(values[7])+"회":"이 조건에서 비교할 대여소 또는 유효 구간이 없습니다.";
  const filterDate=el("date").value;
  const sign=el("sign").value;
  const min=+el("minimum").value;
  const sort=el("detail-sort").value;
  const filtered=(state.rows??[]).filter(row=>(!state.month||months[row.slot]===state.month)&&(!filterDate||times[row.slot].startsWith(filterDate))&&Math.abs(row.delta)>=min&&(sign==="both"||(sign==="pos"?row.delta>0:row.delta<0)));
  filtered.sort((a,b)=>sort==="latest"?b.slot-a.slot:Math.abs(b.delta)-Math.abs(a.delta)||a.slot-b.slot);
  state.filtered=filtered;
  el("detail-status").textContent=!validSelection?"대여소를 선택하세요.":!state.rows?"상세 데이터를 불러오는 중입니다.":filtered.length?"조건에 맞는 차이 "+n(filtered.length)+"건":"조건에 맞는 차이 기록이 없습니다. 재고 미관측 구간은 이 표에 포함되지 않습니다.";
  el("detail-data").replaceChildren(...filtered.slice(state.detailPage*detailSize,(state.detailPage+1)*detailSize).map(detailRow));
  el("export").disabled=!filtered.length;
  setPaging("detail",state.detailPage,filtered.length,detailSize);
}
function changeMonth(){
  state.month=+el("month").value;
  el("date").value="";
  state.rankPage=0;
  state.detailPage=0;
  showCity();renderRanking(true);renderDetail();
}
for(let month=1;month<=12;month++)el("month").append(new Option(month+"월",month));
for(const name of [...new Set(stations.map(row=>row[2]??"미연결"))].sort((a,b)=>a.localeCompare(b,"ko")))el("district").append(new Option(name,name));
el("month").addEventListener("change",changeMonth);
for(const id of ["search","district","rank-by"])el(id).addEventListener(id==="search"?"input":"change",()=>{state.rankPage=0;renderRanking(true);});
for(const id of ["date","sign","minimum","detail-sort"])el(id).addEventListener("change",()=>{state.detailPage=0;renderDetail();});
for(const [prefix,draw] of [["rank",renderRanking],["detail",renderDetail]]){
  for(const [dir,amount] of [["prev",-1],["next",1]])el(prefix+"-"+dir).addEventListener("click",()=>{state[prefix+"Page"]+=amount;draw();});
}
el("export").addEventListener("click",()=>{
  const [code]=stations[state.station];
  const rows=[["대여소번호","KST 시작","시작 재고","다음 재고","대여","반납","거래 기준 예상 재고","차이"],...state.filtered.map(r=>[code,label(r.slot),r.start,r.end,r.rent,r.returned,r.expected,r.delta])];
  const url=URL.createObjectURL(new Blob(["\uFEFF"+rows.map(r=>r.join(",")).join("\n")],{type:"text/csv;charset=utf-8"}));
  const a=node("a");a.href=url;a.download="stock-balance-"+code+".csv";a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
});
function showHeat(){
  const dayNames=["월","화","수","목","금","토","일"];
  const data=Array.from({length:7},()=>Array(24).fill(null));
  for(const [day,h,total,different] of week)data[day-1][h]=[total,different];
  const peak=week.reduce((max,row)=>row[3]/row[2]>max[3]/max[2]?row:max,week[0]);
  const maxRate=peak[3]/peak[2];
  const head=node("tr");
  for(const text of ["요일",...Array.from({length:24},(_,h)=>String(h).padStart(2,"0"))]){
    const th=node("th",text);
    th.scope="col";
    head.append(th);
  }
  el("heat-head").replaceChildren(head);
  el("heat-data").replaceChildren(...data.map((cells,day)=>{
    const row=node("tr");
    const th=node("th",dayNames[day]);
    th.scope="row";
    row.append(th);
    for(const [hour,tuple] of cells.entries()){
      const [total,different]=tuple??[0,0];
      const td=node("td",total?pct(different,total).slice(0,-1):"—");
      if(total){
        td.classList.add("heat-"+Math.round(5*different/total/maxRate));
        td.title=dayNames[day]+" "+hour+"시 · "+n(different)+" / "+n(total)+"회";
      }
      row.append(td);
    }
    return row;
  }));
  el("heat-note").textContent="연간 차이율은 "+dayNames[peak[0]-1]+"요일 "+peak[1]+"시에 가장 높았습니다("+pct(peak[3],peak[2])+"). ";
}

const [observed,duplicate,invalid]=quality;
el("quality").textContent="정시 재고 키 "+n(observed)+"개 가운데 중복 키 "+n(duplicate)+"개와 값이 유효하지 않은 단일 키 "+n(invalid)+"개를 비교에 사용하지 않았습니다. "+n(stations.length)+"곳의 재고 키를 검토했습니다.";
showCity();
showHeat();
renderRanking(true);
