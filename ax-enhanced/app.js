const AX=(()=>{
 const E=id=>document.getElementById(id), N=8760, pad=x=>String(x).padStart(2,'0'), days=['월','화','수','목','금','토','일'], fmt=x=>x==null||!Number.isFinite(x)?'—':Math.round(x).toLocaleString('ko-KR'), dec=(x,n=1)=>x==null||!Number.isFinite(x)?'—':x.toFixed(n), ratio=(a,b)=>b?a/b:null, pct=x=>x==null?'—':dec(x*100)+'%', esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])), dow=t=>(Math.floor(t/24)+2)%7, names={day:[8,23],all:[0,23],am:[7,9],pm:[18,20],work:[9,22],wk:[12,17]}, cols=['#1487c8','#81a8bd','#d9aa60','#bd6558'];
 const months=[[0,'2025년 전체'],...Array.from({length:12},(_,i)=>[i+1,`${i+1}월`])];
 const opts=(id,arr,val)=>{E(id).replaceChildren(...arr.map(([v,n])=>new Option(n,v)));E(id).value=String(val)};
 const getQ=p=>({month:+E(p+'Month').value,week:E(p+'Dow').value,window:E(p+'Window').value,weather:E(p+'Weather').value,radius:+E(p+'Radius').value});
 const times=q=>Array.from({length:N},(_,t)=>t).filter(t=>{const d=t/24|0,h=t%24,[a,b]=names[q.window];return (!q.month||hMonths[d]===q.month)&&h>=a&&h<=b&&(q.week==='all'||(q.week==='wd'?dow(t)<5:dow(t)>=5))&&(q.weather==='all'||hubFilter(t,{lo:0,hi:23,week:null,month:0,weather:q.weather}));});
 const blank=()=>({obs:0,z:0,long:0,miss:0,positive:0,positiveRent:0,rent:0,returns:0,known:0,alt:0,known300:0,alt300:0,known1000:0,alt1000:0,unknown:0,recN:0,rec:0,types:[0,0,0,0]});
 function sum(a,b){for(const k of Object.keys(a))if(k!=='types')a[k]+=b[k];a.types.forEach((v,i)=>a.types[i]+=b.types[i]);return a}
 function stock(s,t){return t<0||t>=N||s.series[t]===65535?null:s.series[t]}
 function add(a,s,t,hub=false){const v=stock(s,t),r=s.series[N+t],b=s.series[2*N+t],f=s.flags[t];a.rent+=r;a.returns+=b;if(v==null){a.miss++;return}if(v===0&&(f&1)){a.long++;return}a.obs++;if(v>0){a.positive++;a.positiveRent+=r;return}a.z++;const n=stock(s,t+1);if(n!==null){a.recN++;a.rec+=n>0}let ac=hub?(s.access?.[t]??0):((f&2)?4:0)|((f&4)?8:0);if(ac&8){a.known++;a.alt+=!!(ac&4)}else a.unknown++;if(hub){if(ac&2){a.known300++;a.alt300+=!!(ac&1)}if(ac&32){a.known1000++;a.alt1000+=!!(ac&16)}if((ac&42)===42)a.types[(ac&1)?0:(ac&4)?1:(ac&16)?2:3]++}}
 const no=a=>a.known-a.alt, risk=a=>ratio(no(a),a.positive+a.known), zero=a=>ratio(a.z,a.obs), demand=a=>ratio(a.positiveRent,a.positive), score=a=>a.obs<30||a.positive<10||risk(a)==null||demand(a)==null?null:risk(a)*demand(a), recovery=a=>ratio(a.rec,a.recN), cmp=a=>ratio(a.alt,a.known), val=(a,k)=>k==='score'?score(a):k==='zero'?zero(a):k==='no'?no(a):a.rent;
 function agg(s,tt,hub=false){let a=blank();for(const t of tt)add(a,s,t,hub);return a}
 const median=arr=>{const a=arr.filter(x=>x!=null&&Number.isFinite(x)).sort((a,b)=>a-b);return a.length?(a[(a.length-1)>>1]+a[a.length>>1])/2:0};
 const card=(label,value,note)=>`<div class="ax-kpi"><span>${esc(label)}</span><strong>${esc(value)}</strong><small>${esc(note)}</small></div>`;
 function kpis(id,a){E(id).innerHTML=[card('관측 대여량',fmt(a.rent)+'건','선택 조건의 전체 거래'),card('정시 0대율',pct(zero(a)),`${fmt(a.z)} / ${fmt(a.obs)}회 · 장기 0대 제외`),card('500m 미충족 발생률',pct(risk(a)),`${fmt(no(a))} / ${fmt(a.positive+a.known)}회 · 전체 판정 가능`),card('500m 대체 가능률',pct(cmp(a)),`${fmt(a.alt)} / ${fmt(a.known)}회 · 0대 판정 기준`),card('다음 정시 회복률',pct(recovery(a)),`${fmt(a.rec)} / ${fmt(a.recN)}회 · 원인 미확인`),card('품질 점검',fmt(a.long)+'회',`장기 0대 제외 · 미관측 ${fmt(a.miss)} · 대체 미판정 ${fmt(a.unknown)}`)].join('')}
 function table(id,headers,rows,click,selected){E(id).innerHTML=`<table><thead><tr>${headers.map(x=>`<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${rows.length?rows.map((r,i)=>`<tr class="${r.key===selected?'ax-selected':''}">${r.cells.map((x,j)=>`<td>${j===0&&click?`<button class="ax-cell" data-row="${i}">${esc(x)}</button>`:esc(x)}</td>`).join('')}</tr>`).join(''):`<tr><td colspan="${headers.length}">조건에 맞는 데이터가 없습니다.</td></tr>`}</tbody></table>`;if(click)E(id).querySelectorAll('[data-row]').forEach(b=>b.onclick=()=>click(rows[+b.dataset.row].key))}
 function csv(name,headers,rows){const q=x=>'"'+String(x??'').replaceAll('"','""')+'"',u=URL.createObjectURL(new Blob(['\ufeff',[headers,...rows].map(r=>r.map(q).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
 const headers=['대여소','개입 점수','대여량','0대율','500m 미충족','미충족 발생률','대체 가능률','다음 정시 회복','장기 0대'];
 const row=(name,a)=>[name,dec(score(a),3),fmt(a.rent),pct(zero(a)),`${fmt(no(a))}회`,pct(risk(a)),pct(cmp(a)),pct(recovery(a)),fmt(a.long)];
 function line(id,series,selected,click){const W=620,H=200,L=38,R=14,T=16,B=29,values=series.flatMap(s=>s[1]).filter(x=>x!==null),max=Math.max(1,...values),x=i=>L+i*(W-L-R)/23,y=v=>H-B-v/max*(H-T-B);let svg=`<svg viewBox="0 0 ${W} ${H}" aria-label="시간대별 지표">`;for(let j=0;j<=4;j++){let v=max*j/4;svg+=`<path d="M${L} ${y(v)}H${W-R}" stroke="#e0e7ed"/><text x="${L-5}" y="${y(v)+3}" text-anchor="end" font-size="10">${dec(v,max<10?1:0)}</text>`}for(let i=0;i<24;i+=3)svg+=`<text x="${x(i)}" y="${H-9}" text-anchor="middle" font-size="10">${pad(i)}</text>`;if(selected!=null)svg+=`<path d="M${x(selected)} ${T}V${H-B}" stroke="#8ca2b5" stroke-dasharray="4 3"/>`;series.forEach(([n,v,c])=>{let path='',started=false;v.forEach((p,i)=>{if(p==null){started=false;return}path+=`${started?'L':'M'}${x(i)} ${y(p)} `;started=true});svg+=`<path d="${path}" stroke="${c}" fill="none" stroke-width="2.3"/>`;v.forEach((p,i)=>{if(p!=null)svg+=`<circle cx="${x(i)}" cy="${y(p)}" r="2.4" fill="${c}"><title>${pad(i)}시 ${esc(n)} ${dec(p,1)}</title></circle>`})});if(click)for(let i=0;i<24;i++)svg+=`<rect x="${x(i)-9}" y="${T}" width="18" height="${H-T-B}" fill="transparent" data-hour="${i}" role="button" tabindex="0" aria-label="${i}시 선택"/>`;svg+='</svg><div class="ax-legend">'+series.map(([n,,c])=>`<span><i style="background:${c}"></i>${esc(n)}</span>`).join('')+'</div>';E(id).innerHTML=svg;if(click)E(id).querySelectorAll('[data-hour]').forEach(n=>{n.onclick=()=>click(+n.dataset.hour);n.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();n.onclick()}}})}
 function heat(id,grid,metric,click){const f=metric==='risk'?risk:metric==='zero'?zero:metric==='demand'?demand:a=>a.recN?1-a.rec/a.recN:null;let max=metric==='demand'?Math.max(1,...grid.flat().map(a=>f(a)??0)):1;let s='<div class="ax-heat"><span></span>'+Array.from({length:24},(_,i)=>`<span>${pad(i)}</span>`).join('');grid.forEach((r,d)=>{s+=`<span>${days[d]}</span>`;r.forEach((a,h)=>{const v=f(a),n=v==null?0:Math.min(1,v/max),color=v==null?'#edf1f4':`rgba(0,65,145,${.10+.82*n})`;s+=`<button data-d="${d}" data-h="${h}" title="${days[d]} ${h}시 · ${metric==='demand'?dec(v,2):pct(v)} · 관측 ${fmt(a.obs)}회" style="background:${color};color:${n>.65?'white':'#354b60'}">${v==null?'—':metric==='demand'?dec(v,1):Math.round(v*100)}</button>`})});E(id).innerHTML=s+'</div>';E(id).querySelectorAll('[data-h]').forEach(b=>b.onclick=()=>click?.(+b.dataset.d,+b.dataset.h));}
 function grids(items,tt,hub){const grid=Array.from({length:7},()=>Array.from({length:24},blank)),hour=Array.from({length:24},blank),counts=Array(24).fill(0);for(const t of tt){counts[t%24]++;for(const s of items){add(grid[dow(t)][t%24],s,t,hub);add(hour[t%24],s,t,hub)}}return {grid,hour,counts}}
 function resetInsight(id, message) {
  const box = E(id);
  box.querySelector('details').open = false;
  setPulseInsights(box, [message], {
    evidence: '선택 범위의 새 관측을 조회합니다.',
    action: '유효 관측을 확인한 뒤 검토하세요.',
    check: '선택한 대여소·기간과 재고 관측 여부',
  });
 }
 function hubAdvice(r, q, peak, rank, total) {
  const a = r.a;
  const hubIndex=window.pulseAXCity.hubs.findIndex(h=>h[0]===r.h[0]);
  const mapHref=hubIndex<0?'#view=workbench&section=map':'#'+new URLSearchParams({view:'axmap',area:'h'+hubIndex,...q});
  const comparison = cmp(a);
  const wideComparison = ratio(a.alt1000, a.known1000);
  const highlights = [
    `${r.h[0]}역 ${q.radius}m · ${fmt(a.positive + a.known)}회 유효 판정`,
    comparison == null ? '500m 대체 판정 가능한 0대 표본 없음' : `0대에서 500m 대체 가능 ${pct(comparison)} · ${fmt(a.alt)}/${fmt(a.known)}회`,
    comparison == null ? '미충족 최다 시간 산출 보류' : no(a) ? `500m 미충족 ${fmt(no(a))}회 · ${peak.h}시 최다 ${fmt(no(peak.a))}회` : '500m 미충족 0회 · 판정 가능 표본 내',
  ];
  const action = rank == null || comparison == null ? '선택 범위의 표본을 더 확보하세요.'
    : comparison >= .7 ? '반복 부족 시각에 보행 경로와 실제 잔량을 확인한 뒤 대체 안내를 시험하세요.'
    : wideComparison >= .7 ? '500m 밖 공급 후보의 잔량과 이동시간을 확인해 부족 전 보충 시범을 검토하세요.'
    : '반복 미충족이 있는 시각의 운영 상태와 외부 공급 후보를 확인하세요.';
  setPulseInsights(E('axHubInsight'), highlights, {
    story:['역 주변의 대여가 많아도 대체 재고가 충분하면 보충 우선순위가 달라집니다. 두 조건을 함께 봤습니다.',
      r.h[0]+'역 · '+(comparison==null?'대체 여부를 판정할 표본이 없습니다.':'500m 대체 가능 비율은 '+pct(comparison)+'입니다. '+action),
      '역권 평균을 개별 대여소에 적용하기 전에 지도에서 같은 시각의 잔량을 비교합니다.','대여소 진단과 공급 지도 보기',mapHref],
    evidence: rank == null ? '개입 점수가 산출되지 않았습니다. 순위에는 유효 관측과 재고가 있었던 관측의 최소 표본 기준을 적용합니다.'
      : `개입 점수 ${dec(score(a),3)} · ${total}개 역권 중 ${rank}위. 500m와 1km 대체율을 비교하며 70%는 조치 유형을 탐색하기 위한 가설 기준입니다.`,
    action, check: '동일 조건의 대여 성공률, 보행 접근성, 공급지의 0대율',
  });
 }
 let hubRev=0,hubResult=null,hubReady=false;
 const hubCache=new Map();async function hubLoad(id){if(!hubCache.has(id))hubCache.set(id,loadHubStation(id));return hubCache.get(id)}
 async function hubRefresh(){const rev=++hubRev,q=getQ('ax'),tt=times(q);hubResult=null;resetInsight('axHubInsight','선택한 조건의 역권 자료 계산 중');E('axHubStatus').textContent='15개 역권 관측값 계산 중…';try{const result=[];for(let i=0;i<hubData.hubs.length;i++){const h=hubData.hubs[i],items=await Promise.all(h[5].filter(([,d])=>d<=q.radius).map(async([id,d])=>({id,d,s:await hubLoad(id)})));if(rev!==hubRev)return;const a=blank();items.forEach(r=>{r.a=agg(r.s,tt,true);sum(a,r.a)});result.push({i,h,items,a})}if(rev!==hubRev)return;hubResult={result,q,tt};hubRender()}catch(e){if(rev!==hubRev)return;resetInsight('axHubInsight','역권 자료를 읽을 수 없습니다');E('axHubStatus').textContent='데이터 계산 오류: '+e.message;console.error(e)}}
 function hubSelect(i){E('axHub').value=i;hubRender()}
 function hubRender(){if(!hubResult)return;const {result,q,tt}=hubResult,i=+E('axHub').value,r=result[i],a=r.a;E('axHubStatus').textContent=`2025년 · ${r.h[0]}역 ${q.radius}m · ${r.items.length}개 대여소 · ${fmt(tt.length)}개 시간 조건`;kpis('axHubKpi',a);const xs=result.map(v=>demand(v.a)),ys=result.map(v=>risk(v.a)),mx=median(xs),my=median(ys),xmax=Math.max(.1,...xs.filter(x=>x!=null))*1.18,ymax=Math.max(.01,...ys.filter(x=>x!=null))*1.2,maxNo=Math.max(1,...result.map(v=>no(v.a))),W=620,H=330,L=59,T=20,R=25,B=52,X=x=>L+x/xmax*(W-L-R),Y=y=>H-B-y/ymax*(H-T-B);let s=`<svg viewBox="0 0 ${W} ${H}" aria-label="역권별 운영 개입 우선순위 산점도"><rect x="${X(mx)}" y="${T}" width="${W-R-X(mx)}" height="${Y(my)-T}" fill="#f7e7e3"/><rect x="${L}" y="${T}" width="${X(mx)-L}" height="${Y(my)-T}" fill="#fbf1dd"/><rect x="${X(mx)}" y="${Y(my)}" width="${W-R-X(mx)}" height="${H-B-Y(my)}" fill="#e9f3fd"/><path d="M${L} ${T}V${H-B}H${W-R}" fill="none" stroke="#8093a5"/><path d="M${X(mx)} ${T}V${H-B}M${L} ${Y(my)}H${W-R}" fill="none" stroke="#91a3af" stroke-dasharray="4 4"/>`;for(let j=0;j<=4;j++){s+=`<text x="${L-6}" y="${Y(ymax*j/4)+4}" text-anchor="end" font-size="11">${dec(ymax*j/4*100)}%</text><text x="${X(xmax*j/4)}" y="${H-B+18}" text-anchor="middle" font-size="11">${dec(xmax*j/4,2)}</text>`}s+=`<text x="${W/2}" y="${H-8}" font-size="12" text-anchor="middle">재고 확보 관측당 평균 대여 (건)</text><text x="${L}" y="12" font-size="11">500m 미충족 발생률</text>`;result.forEach(v=>{let x=demand(v.a),y=risk(v.a);if(x==null||y==null)return;let radius=4+11*Math.sqrt(no(v.a)/maxNo);s+=`<g data-hub="${v.i}" role="button" tabindex="0" aria-label="${esc(v.h[0])}역 선택"><circle cx="${X(x)}" cy="${Y(y)}" r="${radius}" fill="${v.i===i?'#b9584b':'#4c829d'}" fill-opacity=".8" stroke="white" stroke-width="1.5"><title>${esc(v.h[0])} · ${dec(x,2)}건 · ${pct(y)} · ${fmt(no(v.a))}회</title></circle>${v.i===i?`<text x="${X(x)}" y="${Math.max(12,Y(y)-radius-4)}" font-size="12" font-weight="700" text-anchor="middle">${esc(v.h[0])}</text>`:''}</g>`});E('axScatter').innerHTML=s+'</svg>';E('axScatter').querySelectorAll('[data-hub]').forEach(n=>{n.onclick=()=>hubSelect(+n.dataset.hub);n.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();n.onclick()}}});const sorted=[...result].sort((a,b)=>(score(b.a)??-1)-(score(a.a)??-1));const hr=sorted.map(v=>({key:v.i,cells:[v.h[0],dec(score(v.a),3),dec(demand(v.a),2),pct(risk(v.a)),fmt(no(v.a)),pct(cmp(v.a))]}));const hh=['역권','개입 점수','평균 대여','미충족 발생률','미충족 횟수','대체 가능률'];table('axHubCompare',hh,hr,hubSelect,i);E('axHubExport').onclick=()=>csv('ax-hub-compare.csv',hh,hr.map(r=>r.cells));const rank=score(a)==null?null:sorted.findIndex(v=>v.i===i)+1;
 const {grid,hour,counts}=grids(r.items.map(v=>v.s),tt,true);const peak=hour.map((a,h)=>({h,a})).sort((a,b)=>no(b.a)-no(a.a))[0];hubAdvice(r,q,peak,rank,result.length);
 E('axAccessBars').innerHTML=[[300,a.alt300,a.known300],[500,a.alt,a.known],[1000,a.alt1000,a.known1000]].map(([d,x,n])=>`<div class="ax-bar"><span>${d===1000?'1km':d+'m'}</span><div class="ax-track"><b style="width:${(ratio(x,n)??0)*100}%"></b></div><b>${pct(ratio(x,n))}</b></div><div class="ax-sub" style="text-align:right">${fmt(x)} / ${fmt(n)}회</div>`).join('');const tn=a.types.reduce((s,x)=>s+x,0),tl=['300m 대체','300~500m 대체','500m~1km 공급 탐색','1km 기준 미충족'];E('axTypes').innerHTML=`<div class="ax-stack">${a.types.map((v,j)=>`<span title="${tl[j]} ${fmt(v)}회" style="width:${tn?v/tn*100:0}%;background:${cols[j]}"></span>`).join('')}</div><div class="ax-legend">${a.types.map((v,j)=>`<span><i style="background:${cols[j]}"></i>${tl[j]} ${pct(ratio(v,tn))} (${fmt(v)}회)</span>`).join('')}</div><p class="ax-sub">공통 판정 ${fmt(tn)}회 / 단기 0대 ${fmt(a.z)}회</p>`;
 heat('axHeat',grid,E('axHeatMetric').value,(d,h)=>{E('axHeatNote').textContent=`${days[d]}요일 ${h}시 · 미충족 ${fmt(no(grid[d][h]))}회 · 0대율 ${pct(zero(grid[d][h]))} · 재고 확보 시 평균 대여 ${dec(demand(grid[d][h]),2)}건 · 다음 정시 회복 ${pct(recovery(grid[d][h]))}`});E('axHeatNote').textContent='칸을 누르면 관측 횟수와 상세 지표를 확인할 수 있습니다. —는 분모 없음.';line('axFlow',[['대여',hour.map((a,h)=>ratio(a.rent,counts[h])),'#004191'],['반납',hour.map((a,h)=>ratio(a.returns,counts[h])),'#1487c8']],null,null);hubRank()}
 function hubRank(){if(!hubResult)return;const r=hubResult.result[+E('axHub').value],k=E('axRankSort').value,rs=[...r.items].sort((a,b)=>(val(b.a,k)??-1)-(val(a.a,k)??-1));table('axHubRank',headers,rs.map(v=>({key:v.id,cells:row(hubData.stations[v.id][0]+' · '+v.id,v.a)})),id=>{const q=hubResult.q;location.hash=new URLSearchParams({view:'axmap',area:'h'+r.i,station:id,radius:q.radius,month:q.month,week:q.week,window:q.window,weather:q.weather}).toString()})}
 let city=null,cityIndex=null,cityCache=new Map(),mapRev=0,frameRev=0,historyRev=0,mapResult=null,target=null,mapReady=false,selectedSource=null;
 const shardRequests=new Map(), shardCache=new Map();
 window.pulseAXRegister=(index,blocks)=>shardRequests.get(index)?.resolve(blocks);
 function cityBlock(station){
   const size=window.pulseAXCity.shardSize;
   const index=Math.floor(station/size);
   let job=shardRequests.get(index)?.promise??shardCache.get(index);
   if(job){shardCache.delete(index);shardCache.set(index,job);}
   else{
     const script=document.createElement('script');
     script.src='ax-enhanced/data/'+index+'.js';
     job=new Promise((resolve,reject)=>{
       shardRequests.set(index,{resolve,reject});
       script.onerror=()=>reject(new Error('대여소 상세 데이터 파일을 읽을 수 없습니다.'));
       script.onload=()=>reject(new Error('대여소 상세 데이터 형식이 올바르지 않습니다.'));
       document.head.append(script);
     }).finally(()=>{shardRequests.delete(index);script.remove();});
     shardRequests.get(index).promise=job;
     shardCache.set(index,job);
     if(shardCache.size>12)shardCache.delete(shardCache.keys().next().value);
     job.catch(()=>{if(shardCache.get(index)===job)shardCache.delete(index);});
   }
   return job.then(blocks=>blocks[station%size]);
 }
 function cityInit(){if(city)return;city=window.pulseAXCity;cityIndex=new Map(city.stations.map((s,i)=>[s[0],i]));const select=E('axMapArea');
  for(const [group,items] of [['역권',city.hubs.map((h,i)=>['h'+i,h[0]+'역권'])],['자치구별 조회',city.districts.filter(x=>x!=='자치구 미연결').map(d=>['d'+d,d])]]){
    const opt=document.createElement('optgroup');opt.label=group;
    for(const [value,name] of items)opt.append(new Option(name,value));
    select.append(opt);
  }
  select.value='h'+city.hubs.findIndex(h=>h[0]==='마곡나루');
 }
 async function cityLoad(i){if(cityCache.has(i)){const v=cityCache.get(i);cityCache.delete(i);cityCache.set(i,v);return v}const job=(async()=>{const raw=Uint8Array.from(atob(await cityBlock(i)),c=>c.charCodeAt(0)),buf=await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();if(buf.byteLength!==7*N)throw Error('Invalid compact data');return {series:new Uint16Array(buf,0,3*N),flags:new Uint8Array(buf,6*N,N)}})();if(cityCache.size>450)cityCache.delete(cityCache.keys().next().value);cityCache.set(i,job);job.catch(()=>{if(cityCache.get(i)===job)cityCache.delete(i)});return job}
 const label=i=>city.stations[i][1]+' · '+city.stations[i][0];
 // Stored hub membership stops at 500 m. Extend from the station coordinates.
 const wideHubs=new Map();
 function hubMembers(hub){
  if(E('axMapRadius').value!=='1000')return hub[6];
  if(!wideHubs.has(hub)){
   const rows=city.stations.map((s,i)=>[i,distance(hub,s)]).filter(([,d])=>d<=1000);
   wideHubs.set(hub,rows.sort((a,b)=>a[1]-b[1]));
  }
  return wideHubs.get(hub);
 }
 function areaMembers(){const a=E('axMapArea').value;if(a[0]==='h')return hubMembers(city.hubs[+a.slice(1)]).filter(([,d])=>d<=+E('axMapRadius').value).map(([i])=>i);return city.stations.flatMap((s,i)=>s[2]===a.slice(1)?[i]:[])}
 function clearFrame(){E('axHubStock').hidden=true;E('axLocalDetail').hidden=true;E('axLocalName').textContent='';++frameRev;++historyRev;for(const id of ['axTargetKpi','axTargetHeat','axCalendar','axFrameKpi','axGeoMap','axDayChart','axFrameInsight','axNearTable','axHistorical','axHistoryInsight','axSupplyRank'])E(id).replaceChildren();E('axMapStation').textContent='주변 공급 지도';E('axTargetTitle').textContent='대여소 선택 필요';resetInsight('axMapInsight','지역 자료 계산 중')}
 async function mapRefresh(preferred=null,keepTime=false){const rev=++mapRev;clearFrame();target=null;mapResult=null;E('axMapStatus').textContent='지역 데이터 계산 중…';E('axMapRadius').disabled=E('axMapArea').value[0]!=='h';const q=getQ('axMap'),tt=times(q),ids=areaMembers();try{const rows=[];for(let j=0;j<ids.length;j+=25){const batch=await Promise.all(ids.slice(j,j+25).map(async i=>({i,s:await cityLoad(i)})));if(rev!==mapRev)return;batch.forEach(r=>{r.a=agg(r.s,tt);rows.push(r)})}if(rev!==mapRev)return;const a=blank();rows.forEach(r=>sum(a,r.a));mapResult={rows,q,tt};kpis('axMapKpi',a);E('axMapStatus').textContent=`2025년 · ${E('axMapArea').selectedOptions[0].textContent} · ${ids.length}개 대여소 · ${fmt(tt.length)}개 시간 조건`;mapRank();const hubArea=E('axMapArea').value;
  if(preferred==null&&hubArea.startsWith('h')&&city.hubs[+hubArea.slice(1)][0]==='마곡나루')preferred='2716';
  const ix=preferred!=null?cityIndex.get(String(preferred)):null;const r=rows.find(r=>r.i===ix)??[...rows].sort((a,b)=>(score(b.a)??-1)-(score(a.a)??-1))[0];if(r)await chooseTarget(r.i,!keepTime);else resetInsight('axMapInsight','선택한 지역에 대여소가 없습니다')}catch(e){if(rev!==mapRev)return;resetInsight('axMapInsight','지역 자료를 읽을 수 없습니다');E('axMapStatus').textContent='데이터 계산 오류: '+e.message;console.error(e)}}
 function mapRank(){if(!mapResult)return;const k=E('axMapSort').value,q=E('axMapSearch').value.trim().toLowerCase(),rs=[...mapResult.rows].filter(r=>label(r.i).toLowerCase().includes(q)).sort((a,b)=>(val(b.a,k)??-1)-(val(a.a,k)??-1)),rows=rs.map(v=>({key:v.i,cells:row(label(v.i),v.a)}));table('axMapRank',headers,rows,i=>{chooseTarget(i,true);E('axMapStation').scrollIntoView({block:'start',behavior:'smooth'})},target?.i);E('axMapExport').onclick=()=>csv('ax-station-priority.csv',headers,rows.map(r=>r.cells))}
 function chooseCase(d=null,h=null){if(!target||!mapResult)return;const a=mapResult.tt.filter(t=>(d==null||dow(t)===d)&&(h==null||t%24===h)),s=target.s;const pick=a.filter(t=>stock(s,t)===0&&!(s.flags[t]&1)).sort((a,b)=>Number((s.flags[b]&6)===4)-Number((s.flags[a]&6)===4)||b-a)[0]??a[0];if(pick==null){E('axTargetNote').textContent='선택한 요일·시간에 비교 가능한 관측이 없습니다.';resetInsight('axMapInsight','조건에 맞는 시각이 없습니다. 요일이나 시간대를 넓혀 주세요.');return}setFrame(pick);}
 async function chooseTarget(i,pick){const r=mapResult?.rows.find(r=>r.i===i);if(!r)return;target=r;selectedSource=null;E('axTargetTitle').textContent=label(i);const area=E('axMapArea');
  E('axMapStation').textContent=area.selectedOptions[0].textContent+(area.value.startsWith('h')?' · 역 중심 '+E('axMapRadius').selectedOptions[0].textContent:'')+' · 주변 공급 지도';
  E('axLocalName').textContent=label(i)+' · 대여소 주변 공급 후보';if(typeof DecisionUI!=='undefined')DecisionUI.at('axTargetTitle',
    risk(r.a)==null?'주변 부족률을 계산할 수 없습니다':'선택 조건의 500m 미충족 발생률은 '+pct(risk(r.a))+'입니다',
    '분석 대상은 '+mapResult.tt.length+'개 시각입니다.',
    '기간 평균에는 특정 요일에 집중되는 부족이 가려질 수 있습니다.',
    '요일과 시각을 눌러 실제 0대였던 날짜를 확인하세요.');
  E('axTargetNote').textContent='기간 필터의 집계와 지도에서 선택한 날짜의 실제 관측은 서로 다른 범위입니다.';kpis('axTargetKpi',r.a);mapRank();const {grid}=grids([r.s],mapResult.tt,false);heat('axTargetHeat',grid,'risk',(d,h)=>chooseCase(d,h));if(pick)chooseCase();else frameRefresh();historyRefresh()}
 function setFrame(t){E('axMapDate').value=hDates[Math.floor(t/24)];E('axHour').value=t%24;E('axCalendarMonth').value=hMonths[Math.floor(t/24)];calendar();frameRefresh()}
 function calendar(){if(!target)return;const m=+E('axCalendarMonth').value,chosen=E('axMapDate').value,hr=+E('axHour').value;let s='<div class="ax-heat"><span>날짜</span>'+Array.from({length:24},(_,i)=>`<span>${pad(i)}</span>`).join('');hDates.forEach((d,i)=>{if(hMonths[i]!==m)return;s+=`<span>${d.slice(5)}</span>`;for(let h=0;h<24;h++){const t=i*24+h,v=stock(target.s,t),c=v==null?'#e6eaee':v===0?'#c16b61':v<5?'#efd29c':'#b5ddf8';s+=`<button data-t="${t}" class="${d===chosen&&h===hr?'ax-selected':''}" style="background:${c};color:${v===0?'white':'#34495d'}" title="${d} ${h}시 · ${v==null?'미관측':v+'대'}">${v??'—'}</button>`}});E('axCalendar').innerHTML=s+'</div>';E('axCalendar').querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>setFrame(+b.dataset.t))}
 function distance(a,b){if(a[3]==null||b[3]==null)return Infinity;const r=Math.PI/180,dl=(b[4]-a[4])*r,dp=(b[3]-a[3])*r,x=Math.sin(dp/2)**2+Math.cos(a[3]*r)*Math.cos(b[3]*r)*Math.sin(dl/2)**2;return 6371000*2*Math.asin(Math.sqrt(x))}
 function nearList(i,rad){const a=city.stations[i];return city.stations.flatMap((s,j)=>{if(i===j)return [];let d=distance(a,s);return d<=rad?[{i:j,d}]:[]}).sort((a,b)=>a.d-b.d)}
 const stockText=v=>v==null?'미관측':fmt(v)+'대';const color=v=>v==null?'#b9c3cc':v===0?'#bd554c':v<5?'#e0ac53':v<10?'#5fbeeb':'#005aaa';
 function geo(i,refs,t,rad,active){const a=city.stations[i],W=640,H=490,cx=W/2,cy=H/2,scale=210/rad,p=s=>[cx+(s[4]-a[4])*111195*Math.cos(a[3]*Math.PI/180)*scale,cy-(s[3]-a[3])*111195*scale];if(a[3]==null){E('axGeoMap').textContent='선택 대여소 좌표 미연결';return}let s=`<svg viewBox="0 0 ${W} ${H}" aria-label="선택 시각 주변 재고 위치 지도"><defs><marker id="axArrow" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto"><path d="M0 0L7 3L0 6Z" fill="#005aaa"/></marker></defs>`;for(let k=0;k<W;k+=35)s+=`<path d="M${k} 0V${H}" stroke="#e6edef"/>`;for(let k=0;k<H;k+=35)s+=`<path d="M0 ${k}H${W}" stroke="#e6edef"/>`;for(const d of [300,500,1000,2000].filter(d=>d<=rad)){s+=`<circle cx="${cx}" cy="${cy}" r="${d*scale}" fill="none" stroke="#93a7b0" stroke-dasharray="5 4"/><text x="${cx+4}" y="${cy-d*scale+12}" font-size="10">${d}m</text>`}const source=refs.find(r=>r.i===active);if(source){const [x,y]=p(city.stations[source.i]);s+=`<path d="M${x} ${y}L${cx} ${cy}" stroke="#005aaa" stroke-width="2.6" stroke-dasharray="5 3" marker-end="url(#axArrow)"/>`}refs.forEach(r=>{const [x,y]=p(city.stations[r.i]);s+=`<g role="button" tabindex="0" data-source="${r.i}" aria-label="${esc(label(r.i))} ${stockText(r.now)}"><circle cx="${x}" cy="${y}" r="${r.i===active?13:9}" fill="${color(r.now)}" stroke="${r.i===active?'#204c67':'white'}" stroke-width="2"><title>${esc(label(r.i))} · ${fmt(r.d)}m · ${stockText(r.now)}</title></circle><text x="${x}" y="${y+3}" text-anchor="middle" font-size="9" style="fill:white;font-weight:700;pointer-events:none">${r.now??'?'}</text></g>`});const v=stock(target.s,t);s+=`<circle cx="${cx}" cy="${cy}" r="15" fill="${color(v)}" stroke="#203c54" stroke-width="3"/><text x="${cx}" y="${cy+4}" text-anchor="middle" font-size="12" style="fill:white;font-weight:700">${v??'?'}</text><text x="${cx}" y="${cy+29}" text-anchor="middle" font-size="11" font-weight="700">선택 대여소</text><text x="${W-45}" y="22" font-size="12">북 ↑</text><path d="M15 ${H-17}h${rad/4*scale}" stroke="#647e91" stroke-width="2"/><text x="15" y="${H-22}" font-size="10">${rad/4}m</text></svg>`;E('axGeoMap').innerHTML=s;E('axGeoMap').querySelectorAll('[data-source]').forEach(n=>{n.onclick=()=>{selectedSource=+n.dataset.source;renderFrame(i,refs,t,rad)};n.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();n.onclick()}}})}
 function mapAdvice(i, t, rad, stockNow, alternatives, supply, unknown, action) {
  const detail=E('axMapInsight').querySelector('details');
  if(!E('axMapInsight').classList.contains('story-card'))detail.open=true;
  setPulseInsights(E('axMapInsight'), [
    `${label(i)} · ${stockText(stockNow)} · ${hDates[Math.floor(t / 24)]} ${pad(t % 24)}:00`,
    `${fmt(rad)}m 이내 현재 5대 이상 ${fmt(alternatives)}곳 · 주변 미관측 ${fmt(unknown)}곳`,
    `현재 10대 이상이고 다음 정시에도 8대 이상인 공급 후보는 ${fmt(supply)}곳입니다.`,
  ], {
    story:['지금 필요한 조치가 주변 대여소 안내인지 보충인지 가리려고 같은 시각의 재고를 지도에 놓았습니다.',
      label(i)+' · '+pad(t%24)+'시 '+stockText(stockNow)+'. '+(stockNow==null?'관측이 없어 조치를 보류합니다.':stockNow>0?'재고가 남아 있어 이 시각만으로 보충을 결정하기 어렵습니다.':alternatives?fmt(rad)+'m 안에 5대 이상인 곳이 '+fmt(alternatives)+'곳 있어 가까운 곳 안내를 먼저 검토합니다.':unknown?'주변에 관측이 빠진 곳이 있어 대체 가능성을 단정하기 어렵습니다.':'주변에 5대 이상인 곳이 없어 반경 밖 공급을 검토합니다.'),
      '한 시각의 소진인지 반복되는 부족인지 가리려고 이 대여소의 같은 달 시간대별 권장량을 확인합니다.',
      '이 대여소의 권장 재고 보기','#view=inventory&station='+city.stations[i][0]+'&period='+hMonths[Math.floor(t/24)]+'&hour='+(t%24)],
    evidence: '같은 정시의 실제 재고와 주변 직선거리를 비교했습니다. 탐색 반경은 현재 날짜·시각의 주변 후보에 적용합니다.',
    action: stockNow===0&&alternatives ? '가까운 대체 대여소를 우선 안내하세요. '+(supply?'0대가 반복되면 공급 후보의 여유 재고로 보충을 검토하세요.':'주변 공급 후보가 없어 반경 밖 재고도 확인하세요.') : action,
    check: '다음 정시 재고는 사후 확인값입니다. 실제 작업 전 최신 재고와 이동 시간, 공급지의 최소 잔량을 확인하세요.',
    next:['#view=inventory','재고 부족과 권장량 검증'],
  });
 }
 function renderFrame(i,refs,t,rad){if(target?.i!==i)return;E('axLocalDetail').hidden=false;const v=stock(target.s,t),alt=refs.filter(r=>r.now>=5),supply=refs.filter(r=>r.now>=10&&r.next>=8),unknown=refs.filter(r=>r.now==null),chosen=refs.find(r=>r.i===selectedSource),allKnown=!unknown.length&&city.stations[i][3]!=null;if(typeof DecisionUI!=='undefined')DecisionUI.explain(E('axLocalDetail'),
    v==null?'재고 미관측으로 배차 판단을 보류합니다':v===0?'이 지점이 비었을 때 주변 공급 후보는 '+supply.length+'곳입니다':'선택 시각에 자전거가 '+v+'대 남았습니다',
    rad+'m 안에서 재고 5대 이상인 이웃은 '+alt.length+'곳입니다.',
    '이용자가 빌릴 수 있어도 다른 지점으로 보낼 여유는 부족할 수 있습니다. 다음 정시 재고는 사후 검증에만 씁니다.',
    v===0?'가까운 대안부터 안내하고 배차 전 공급지 재고를 다시 확인하세요.':'재고를 확인하고 반복 부족 시각과 대조하세요.');
  E('axFrameKpi').innerHTML=[card('선택 대여소 재고',stockText(v),`${hDates[t/24|0]} ${pad(t%24)}:00 · ${hWeather(t)}`),card('대체 안내 후보',fmt(alt.length)+'곳',`${rad}m · 현재 5대 이상`),card('사후 공급 검토 후보',fmt(supply.length)+'곳','현재 10대 이상·다음 정시 8대 이상'),card('주변 미관측',fmt(unknown.length)+'곳','미관측을 0대로 처리하지 않음')].join('');geo(i,refs,t,rad,chosen?.i);let text=v==null?'재고 미관측: 조치 판단을 보류합니다.':v>0?'현재 0대 아님: 재고 변화와 예측 경보를 확인합니다.':alt.length?'현재 대체 대여소가 확인됩니다. 가까운 공급지 안내를 검토합니다.':allKnown?'탐색 반경 내 5대 이상 대체 기준을 충족하지 못했습니다. 사전 보충 또는 외부 공급을 검토합니다.':'주변 미관측으로 대체 없음 확정 불가. 추가 확인이 필요합니다.';mapAdvice(i,t,rad,v,alt.length,supply.length,unknown.length,text);E('axFrameInsight').innerHTML=`<strong>선택 시각의 판단</strong><p>${esc(text)}</p>${chosen?`<p><b>선택 후보:</b> ${esc(label(chosen.i))} → ${esc(label(i))} · 직선 ${fmt(chosen.d)}m · ${stockText(chosen.now)} → 다음 정시 ${stockText(chosen.next)}. ${v===0&&chosen.now>=10&&chosen.next>=8?'사후 공급 조건 충족.':'재배치 화살표는 위치 관계이며 실제 이동 지시가 아님.'}</p>`:''}`;const ordered=[...refs].sort((a,b)=>Number(b.now>=10&&b.next>=8)-Number(a.now>=10&&a.next>=8)||Number(b.now>=5)-Number(a.now>=5)||a.d-b.d);table('axNearTable',['주변 대여소','거리','현재 재고','다음 정시','판정'],ordered.map(r=>({key:r.i,cells:[label(r.i),fmt(r.d)+'m',stockText(r.now),stockText(r.next),r.now==null?'미관측':r.now>=10&&r.next>=8?'사후 공급 검토':r.now>=5?'대체 안내 후보':'기준 미충족']})),j=>{selectedSource=j;renderFrame(i,refs,t,rad)},chosen?.i)}
 function hubSnapshot(t){
  const area=E('axMapArea').value,box=E('axHubStock');
  box.hidden=!area.startsWith('h');
  if(box.hidden)return;
  const hub=city.hubs[+area.slice(1)],rad=mapResult.q.radius;
  const distances=new Map(hubMembers(hub)),rows=mapResult.rows.map(r=>({...r,v:stock(r.s,t)}));
  const known=rows.filter(r=>r.v!=null),total=known.reduce((n,r)=>n+r.v,0);
  E('axHubSnapshot').textContent=label(target.i)+' · '+stockText(stock(target.s,t))+'　/　역권 전체 · '+hDates[Math.floor(t/24)]+' '+pad(t%24)+':00　·　'+
    rows.length+'곳 중 '+known.length+'곳 관측　·　재고 '+(known.length?fmt(total)+'대':'미관측')+
    '　·　0대 '+known.filter(r=>r.v===0).length+'곳　·　5대 이상 '+known.filter(r=>r.v>=5).length+'곳';
  const empty=known.filter(r=>r.v===0).length,alternative=known.filter(r=>r.v>=5).length;
  E('axHubRead').textContent=!known.length?'이 시각에는 역권 내 재고 관측이 없습니다.':
    !empty?'관측된 대여소 모두에 자전거가 남아 있습니다.':
    alternative?'빈 대여소 '+empty+'곳과 자전거가 5대 이상 남은 '+alternative+'곳의 위치를 비교하세요.':
    '역권 내 관측 지점에 5대 이상 남은 곳이 없습니다. 아래에서 대여소별 탐색 반경을 넓혀 보세요.';
  const plot=E('axHubPlot'),list=E('axHubChoices'),scroll=list.scrollTop;
  plot.classList.toggle('ax-wide',rad===1000);
  plot.replaceChildren();list.replaceChildren();
  const center=document.createElement('span');center.textContent=hub[0]+'역';plot.append(center);
  rows.forEach(({i,v},k)=>{
    const s=city.stations[i],dist=Math.round(distances.get(i));
    const title=label(i)+' · 역에서 '+dist+'m · '+stockText(v);
    const marker=document.createElement('button'),choice=document.createElement('button');
    for(const b of [marker,choice]){
      b.type='button';b.title=title;b.setAttribute('aria-label',title);
      b.setAttribute('aria-pressed',String(i===target.i));
      b.onclick=()=>{if(i!==target.i){chooseTarget(i,false);E(b===marker?'axHubPlot':'axHubChoices').querySelector('[aria-pressed=true]')?.focus({preventScroll:true})}};
    }
    marker.textContent=k+1;
    marker.style.left=50+43*(s[4]-hub[4])*111195*Math.cos(hub[3]*Math.PI/180)/rad+'%';
    marker.style.top=50-43*(s[3]-hub[3])*111195/rad+'%';
    marker.style.background=color(v);marker.style.color=v===0||v>=10?'white':'#142b46';
    for(const text of [k+1,s[1],dist+'m',stockText(v)]){
      const span=document.createElement('span');span.textContent=text;choice.append(span);
    }
    choice.onmouseenter=choice.onfocus=()=>marker.classList.add('ax-pin-front');
    choice.onmouseleave=choice.onblur=()=>marker.classList.remove('ax-pin-front');
    plot.append(marker);list.append(choice);
  });
  list.scrollTop=scroll;
 }

 async function frameRefresh(){if(!target)return;const rev=++frameRev,i=target.i,d=dateNum(E('axMapDate').value),h=+E('axHour').value,rad=+E('axNearRadius').value;if(d==null){E('axHubStock').hidden=true;resetInsight('axMapInsight','2025년 날짜를 선택하세요');E('axFrameInsight').textContent='2025년 날짜를 선택하세요.';return}const t=d*24+h;hubSnapshot(t);E('axHourLabel').textContent=pad(h)+':00';const s=target.s;line('axDayChart',[['정시 재고',Array.from({length:24},(_,h)=>stock(s,d*24+h)),'#1487c8'],['시간당 대여',Array.from({length:24},(_,h)=>s.series[N+d*24+h]),'#004191'],['시간당 반납',Array.from({length:24},(_,h)=>s.series[2*N+d*24+h]),'#5fbeeb']],h,h=>setFrame(d*24+h));calendar();resetInsight('axMapInsight','선택 시각의 주변 재고 조회 중');E('axFrameInsight').textContent='주변 관측 조회 중…';try{const refs=await Promise.all(nearList(i,rad).map(async r=>{const s=await cityLoad(r.i);return {...r,now:stock(s,t),next:stock(s,t+1)}}));if(rev!==frameRev||i!==target?.i)return;if(!refs.some(r=>r.i===selectedSource))selectedSource=null;if(selectedSource==null&&stock(s,t)===0)selectedSource=refs.find(r=>r.now>=10&&r.next>=8)?.i??refs.find(r=>r.now>=5)?.i??null;renderFrame(i,refs,t,rad)}catch(e){if(rev!==frameRev)return;resetInsight('axMapInsight','주변 재고를 읽을 수 없습니다');E('axFrameInsight').textContent='주변 관측 조회 오류: '+e.message;console.error(e)}}
 async function historyRefresh(){if(!target||!mapResult)return;const rev=++historyRev,i=target.i,s=target.s,rad=+E('axNearRadius').value,tt=mapResult.tt.filter(t=>stock(s,t)===0&&!(s.flags[t]&1));E('axHistoryInsight').textContent='과거 부족 사례의 사전 공급 조건 계산 중…';try{const refs=await Promise.all(nearList(i,rad).map(async r=>({...r,s:await cityLoad(r.i),n:0})));if(rev!==historyRev||target?.i!==i)return;let eligible=0,known=0,have=0,lowUnknown=0,foundAlt=0,knownAlt=0;for(const t of tt){const prev=stock(s,t-1);let aa=false,aaKnown=refs.length>0||city.stations[i][3]!=null;for(const r of refs){const v=stock(r.s,t);if(v==null)aaKnown=false;if(v>=5)aa=true}if(aa||aaKnown){knownAlt++;foundAlt+=aa}if(prev==null){lowUnknown++;continue}if(prev>3)continue;eligible++;let ok=false,all=city.stations[i][3]!=null;for(const r of refs){const p=stock(r.s,t-1),n=stock(r.s,t);if(p==null||n==null)all=false;if(p>=10&&n>=8){ok=true;r.n++}}if(ok||all){known++;have+=ok}}E('axHistorical').innerHTML=[card('단기 0대 관측',fmt(tt.length)+'회','선택 기간·요일·시간·날씨'),card('동시 대체 가능률',pct(ratio(foundAlt,knownAlt)),`${fmt(foundAlt)} / ${fmt(knownAlt)}회 · ${rad}m`),card('직전 3대 이하',fmt(eligible)+'회',`직전 미관측 ${fmt(lowUnknown)}회 제외`),card('사전 공급 후보 확보율',pct(ratio(have,known)),`${fmt(have)} / ${fmt(known)}회 · 사후 조건`)].join('');const rec=cmp(target.a);let strategy=rec==null?'대체 판정 자료 추가 확인':rec>=.7?'500m 대체 안내 우선 시험':ratio(have,known)>=.5?'1시간 전 보충 PoC 우선 검토':'추가 공급 및 운영 로그 점검';if(typeof DecisionUI!=='undefined')DecisionUI.at('axHistorical',
    known?'공급 후보를 찾은 비율은 '+pct(ratio(have,known))+'입니다':'공급지 비교를 보류합니다',
    '판정 가능한 '+known+'회 가운데 '+have+'회에 조건을 충족했습니다.',
    '과거에 재고가 남았더라도 도착 시점의 여유는 달라질 수 있습니다.',
    '보충 직전에 두 지점의 재고를 재확인하고 공급지 부족이 예상되면 보류하세요.');
  E('axHistoryInsight').innerHTML=`<strong>추천 전략 · ${esc(strategy)}</strong><p>500m 대체 가능률 ${pct(rec)}, 선택 ${rad}m 사전 공급 후보 확보율 ${pct(ratio(have,known))}. 70% 안내·50% 사전 공급 기준은 검증 전 운영 가설입니다. 실제 재배치 시점에는 부족·공급지 재고를 예측하고 수용 여유를 확인해야 합니다.</p><p><b>PoC 목표(제안):</b> 500m 미충족 발생률 ${pct(risk(target.a))} → ${pct(risk(target.a)==null?null:risk(target.a)*.8)} (20% 상대 감소), 공급지 0대율 증가 1%p 이내. 동일 조건 비교 필요.</p>`;table('axSupplyRank',['공급지 후보','직선거리','조건 충족 횟수','판정 가능 사례 대비'],refs.filter(r=>r.n>0).sort((a,b)=>b.n-a.n||a.d-b.d).slice(0,12).map(r=>({key:r.i,cells:[label(r.i),fmt(r.d)+'m',fmt(r.n),pct(ratio(r.n,known))]})),null,null)}catch(e){E('axHistoryInsight').textContent='공급 후보 계산 오류: '+e.message;console.error(e)}}
 function hubReset(){E('axRadius').value='500';E('axMonth').value='0';E('axDow').value='all';E('axWindow').value='day';E('axWeather').value='all';hubRefresh()}
 function mapReset(){E('axMapArea').value='h'+city.hubs.findIndex(h=>h[0]==='마곡나루');E('axMapRadius').value='1000';E('axMapMonth').value='0';E('axMapDow').value='all';E('axMapWindow').value='all';E('axMapWeather').value='all';E('axNearRadius').value='1000';E('axMapSearch').value='';mapRefresh()}
 function init(){if(hubReady)return;hubReady=true;opts('axHub',hubData.hubs.map((h,i)=>[i,h[0]+'역 · '+h[1]]),hubData.hubs.findIndex(h=>h[0]==='여의도'));opts('axMonth',months,0);['axRadius','axMonth','axDow','axWindow','axWeather'].forEach(id=>E(id).onchange=hubRefresh);E('axHub').onchange=hubRender;E('axHeatMetric').onchange=hubRender;E('axRankSort').onchange=hubRank;E('axHubReset').onclick=hubReset}
 function mapInit(){if(mapReady)return;mapReady=true;cityInit();opts('axMapMonth',months,0);opts('axCalendarMonth',months.slice(1),9);E('axMapDow').value='wd';['axMapArea','axMapRadius','axMapMonth','axMapDow','axMapWindow','axMapWeather'].forEach(id=>E(id).onchange=()=>{const spatial=id==='axMapArea'||id==='axMapRadius';
    if(spatial)E('axMapSearch').value='';
    mapRefresh(id==='axMapRadius'&&target?city.stations[target.i][0]:null,spatial&&dateNum(E('axMapDate').value)!=null)});E('axMapSearch').oninput=mapRank;E('axMapSort').onchange=mapRank;E('axMapReset').onclick=mapReset;E('axPickCase').onclick=()=>chooseCase();E('axCalendarMonth').onchange=calendar;E('axMapDate').onchange=()=>{const d=dateNum(E('axMapDate').value);if(d!=null)E('axCalendarMonth').value=hMonths[d];frameRefresh()};E('axHour').oninput=frameRefresh;E('axPrevHour').onclick=()=>{E('axHour').value=Math.max(0,+E('axHour').value-1);frameRefresh()};E('axNextHour').onclick=()=>{E('axHour').value=Math.min(23,+E('axHour').value+1);frameRefresh()};E('axNearRadius').onchange=()=>{frameRefresh();historyRefresh()}}
 function open(view,p){if(view==='axhub'){
  init();showExplorer(view);
  const hub=p.get('hub'),radius=p.get('radius');
  if(hub!==null&&[...E('axHub').options].some(option=>option.value===hub))E('axHub').value=hub;
  const changed=['300','500'].includes(radius)&&E('axRadius').value!==radius;
  if(changed)E('axRadius').value=radius;
  if(!hubResult||changed)hubRefresh();else hubRender()
 }else{showExplorer(view);embedMap(p)}window.scrollTo(0,0)}
 function embedMap(p){mapInit();let changed=false;for(const [key,id] of [['area','axMapArea'],['radius','axMapRadius'],['month','axMapMonth'],['week','axMapDow'],['window','axMapWindow'],['weather','axMapWeather']])if(p.has(key)&&[...E(id).options].some(o=>o.value===p.get(key))){E(id).value=p.get(key);changed=true}if(!mapResult||changed||p.has('station'))return mapRefresh(p.get('station'));else if(target){calendar();frameRefresh()}}
 return {open,embedMap, loadStation: cityLoad};
})();
