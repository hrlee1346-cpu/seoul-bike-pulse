"use strict";
const A1Pilot=(()=>{
  const menu=[['연간·월간 요약','#a1top'],['시간대별 수요','#a1hours'],['자치구 비교','#a1district'],['날씨와 계절','#a1weather'],['요일별 패턴','#a1heat'],['주변 부족','#a1near'],['재배치 판단','#a1rules'],['상세 표','#a1tables']];
  const format=(x,d=0)=>x.toLocaleString('ko-KR',{minimumFractionDigits:d,maximumFractionDigits:d});
  const rate=(x,n)=>n?100*x/n:null;
  const pct=x=>x==null?'자료 없음':format(x,2)+'%';
  const sum=rows=>rows.reduce((a,r)=>{r.forEach((v,k)=>a[k]+=v);return a},oVec());
  const read=r=>[r[4],rate(r[1],r[0]),rate(r[16],r[15]),rate(r[13]-r[12],r[13])];
  const stats=[['대여 건수','선택한 월의 대여 기록 합계'],['자전거가 없던 비율','정시 재고를 확인한 횟수 중 0대였던 비율'],['한 시간 뒤 회복률','새로 빈 뒤 다음 정각에 다시 한 대 이상 있었던 비율'],['주변에도 부족한 비율','하루 미만으로 빈 때 중 500m 안에 5대 이상 남은 대여소가 없는 비율']];
  const choose=(key,label,items,val)=>`<label>${label}<select data-field="${key}">${items.map((x,i)=>`<option value="${i}" ${i===val?'selected':''}>${x}</option>`).join('')}</select></label>`;
  const info=(obs,why,act)=>`<dl class="op-note">${[obs,why,act].map((v,i)=>`<div><dt>${['관찰','해석','제안'][i]}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
  const panel=(id,scope,heading,body,notes='')=>`<section class="op-panel" id="${id}"><small>${scope}</small><h2>${heading}</h2>${body}${notes}</section>`;
  const table=(head,rows)=>`<div class="op-scroll"><table><thead><tr>${head.map(x=>'<th>'+x+'</th>').join('')}</tr></thead><tbody>${rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`;
  const peak=v=>v.indexOf(Math.max(...v));
  const names=['정시 0대율','시간당 평균 대여량','주변에도 부족한 비율'];
  const rankNames=['연간 0대율 높은 순','다음 정시 회복률 낮은 순','평일 아침 0대율 높은 순','평일 18~20시 0대율 높은 순'];
  function spark(values){
    if(values.length<2)return '';
    const lo=Math.min(...values),hi=Math.max(...values);
    const pts=values.map((v,i)=>[2+88*i/(values.length-1),27-23*(v-lo)/(hi-lo||1)]);
    return `<svg viewBox="0 0 96 32" aria-hidden="true"><polyline fill="none" stroke="currentColor" stroke-width="2" points="${pts.map(p=>p.join(',')).join(' ')}"/><circle cx="90" cy="${pts.at(-1)[1]}" r="3" fill="currentColor"/></svg>`;
  }
  function kpis(history){
    return '<div class="op-kpis">'+stats.map(([label,tip],i)=>{
      const v=history.at(-1)[i],p=history.at(-2)?.[i],delta=v==null||p==null?null:i?v-p:rate(v-p,p);
      const trend=delta===null||Math.abs(delta)<.005?0:Math.sign(delta);
      const tone=!i||!trend?'':trend===(i===2?1:-1)?'good':'risk';
      return `<section class="${tone}"><header>${label}</header><div><b>${i?pct(v):format(v)+'<small>건</small>'}</b>${spark(history.map(h=>h[i]).filter(x=>x!=null))}</div><span>전월 대비 <strong>${delta==null?'비교 자료 없음':(trend>0?'▲ ':trend<0?'▼ ':'')+format(Math.abs(delta),2)+(i?'%p':'%')}</strong></span><p>${tip}</p></section>`;
    }).join('')+'</div>';
  }
  function cols(labels,values,unit,selected,alert=false){
    const max=Math.max(...values)||1;
    return '<div class="op-columns">'+values.map((x,i)=>{
      const text=format(x,unit==='건'?0:2)+unit;
      return `<div class="${i===selected?(alert?'risk':'good'):''}" tabindex="0" aria-label="${labels[i]} ${text}"><span>${text}</span><i style="height:${x*100/max}%"></i><small>${labels[i]}</small></div>`;
    }).join('')+'</div>';
  }
  function bars(lines,alert=false){
    const max=Math.max(...lines.map(r=>r[1]))||1;
    return '<div class="op-bars">'+lines.map(([label,v,text],i)=>`<div class="${!i?(alert?'risk':'good'):''}"><span>${label}</span><i><em style="width:${100*v/max}%"></em></i><b>${text}</b></div>`).join('')+'</div>';
  }
  function simulate(s){
    // Only 08:00 snapshots enter the decision. Hold 09:00 back for evaluation.
    const min=[5,10,15,20][s.floor],limit=[0,1,2][s.limit];
    const usable=morningStock.filter(r=>r[2]>=0&&r[5]>=0);
    const need=usable.filter(r=>r[2]<=limit);
    const send=need.filter(r=>r[5]-1>=min),hold=need.length-send.length;
    const known=send.filter(r=>r[3]>=0),persistent=known.filter(r=>r[3]===0).length;
    return panel('a1rules','별도 예시 · 보고서의 AX 예측과 구분 · 강서구 고정 · 9~12월 평일 08시',
      `학교 앞에 ${limit===0?"자전거가 없었던":limit+"대 이하로 남았던"} ${need.length}일 중 ${send.length===need.length?"모든 날이":send.length+"일이"} 보충 후보입니다`,
      `<p>마곡역 7번 출구에서 공항초등학교 건너편으로 한 대를 옮긴다고 가정했습니다. 오전 8시에 두 곳의 재고를 확인한 ${usable.length}일을 다시 살펴봅니다.</p>
      <div class="op-fields">${choose('limit','학교 앞 재고',['0대','1대 이하','2대 이하'],s.limit)}${choose('floor','이동 후 역에 남길 최소 대수',[5,10,15,20].map(n=>n+'대'),s.floor)}</div>
      <div class="op-flow"><div>보충 검토<b>${need.length}일</b>학교 앞 ${limit?limit+"대 이하":"0대"}</div><div class="good">배차 후보<b>${send.length}일</b>역에 ${min}대 이상 남음</div><div class="risk">배차 보류<b>${hold}일</b>역에 ${min}대 미만 남음</div><div>기준 밖<b>${usable.length-need.length}일</b>학교 앞 ${limit}대 초과</div></div>`,
      info(`후보 중 09시 기록이 있는 ${known.length}일 가운데 ${persistent}일은 학교 앞에 자전거가 없었습니다.`,
        '오전 9시 실측은 후보를 고른 뒤에 대조했습니다. 실제로 배차했을 때 몇 건이 해결될지는 알 수 없습니다.',
        '옮기기 직전 역의 대여 예약과 현장 재고를 확인하세요. 남길 수량이 부족하면 배차를 보류하고 다른 공급지를 찾습니다.'));
  }
  function open(root,{rows,num},params){
    const s={area:0,month:12,rank:0,metric:params.get('evidence')==='season'?1:0,heat:0,floor:0,limit:0};
    const shell=document.createElement('div');shell.id='a1pilot';root.replaceChildren(shell);
    let version=0,extract=[];
    async function draw(field){
      const token=++version;
      const before=field?shell.querySelector('[data-field="'+field+'"]')?.getBoundingClientRect().top:null;
      const source=await loadOverviewArea(s.area);
      if(token!==version||!shell.isConnected)return;
      const {days,hours,name,annual}=source,m=s.month;
      const months=Array.from({length:12},(_,i)=>sum(days.filter((_,j)=>hMonths[j]===i+1)));
      const history=months.map(read),year=m===12,month=m+1,period=year?'연간':month+'월';
      const baseline=read(annual);
      const peakHours=[7,8,9,17,18,19];
      const byHour=Array.from({length:24},(_,h)=>sum(days.flatMap((_,d)=>(year||hMonths[d]===month)&&(d+2)%7<5?[hours.subarray((24*d+h)*OF,(24*d+h+1)*OF)]:[])));
      const counts=byHour.map(r=>r[4]),zero=byHour.map(r=>read(r)[1]),busy=peak(counts),risk=peak(zero);
      const am=read(sum(byHour.slice(7,10))),pm=read(sum(byHour.slice(17,20)));
      const worse=am[1]>=pm[1]?'아침':'저녁',where=name+' · '+period+' 평일';
      const share=rate(counts[8]+counts[18],counts.reduce((x,y)=>x+y,0));
      const hoursText=Array.from({length:24},(_,h)=>String(h).padStart(2,'0'));
      const currentLabel=where+' · 시간대별 대여 건수';
      const commute=sum(peakHours.map(h=>byHour[h]));
      const peakRate=rate(commute[1],commute[0]);
      const atTen=sum(days.map((_,d)=>hours.subarray((24*d+10)*OF,(24*d+11)*OF)));
      // The report applies a fixed 25% long-outage deduction to the hourly lost-rental proxy.
      let lost=0;
      if(year)for(let t=0;t<hours.length;t+=OF){
        const stocked=hours[t]-hours[t+1];
        if(stocked>0)lost+=.75*hours[t+1]*hours[t+4]/stocked;
      }
      const items=[
        ['K1','출퇴근 시간 0대율',format(peakRate,1)+'%','8.5%','평일 07·08·09시와 17·18·19시, 자전거가 없던 비율'],
        ['K2','놓친 대여 추정',format(lost/365)+'건/일','7,471건/일','재고가 있었다면 하루에 더 빌렸을 것으로 추정한 건수'],
        ['K3','한 시간 뒤에도 빈 비율',format(100-baseline[2],1)+'%','52.9%','새로 빈 뒤 다음 정각에도 자전거가 없던 비율'],
        ['K4','500m 내 대체 불가율',format(baseline[3],1)+'%','22.5%','단기 0대 중 500m 안에 5대 이상 남은 대여소가 없는 비율']
      ];
      const yearCards=year?`<div class="yr-facts"><span>연간 대여 <b>${format(annual[4])}건</b></span><span>하루 평균 <b>${format(annual[4]/365)}건</b></span><span>모든 시간 0대율 <b>${pct(baseline[1])}</b></span><span>한 시간 뒤 회복률 <b>${pct(baseline[2])}</b></span></div>
      <div class="op-kpis">${items.map(([id,title,value,target,desc])=>`<section class="yr-card"><header><small>${id}</small>${title}</header><div><b class="yr-value">${value}</b></div><span>서울 전체 목표 ${target}</span><p>${desc}</p></section>`).join('')}</div>`:'';
      const annualLead=s.area?`${name}의 출퇴근 시간 0대율은 ${pct(peakRate)}입니다`:'출퇴근 시간, 대여소 10곳 중 약 한 곳은 자전거가 없었습니다';
      const lead=`<section id="a1top"><div class="op-head"><div><small>2025년　/　${name}　/　${period}</small>
      <h1>${year?annualLead:'평일 '+risk+'시, 빈 대여소 비율이 '+pct(zero[risk])+'로 가장 높았습니다'}</h1>
      <p>${year?'새로 빈 대여소 중 '+format(100-baseline[2],1)+'%는 한 시간 뒤에도 비어 있었습니다. 500m 안에 5대 이상 남은 대여소가 없는 곳부터 보충하세요.':'대여는 '+busy+'시에 가장 많았습니다. '+risk+'시 전에 주변에서도 빌리기 어려운 대여소부터 보충 여부를 확인하세요.'}</p></div>
      <div class="op-fields">${choose('area','분석 지역',overviewData.areas.map(a=>a[0]),s.area)}${choose('month','조회 기간',[...months.map((_,i)=>i+1+'월'),'연간'],m)}<button type="button" data-default>초기화</button></div></div>
      ${year?yearCards:kpis(history.slice(0,m+1))}
      <div class="op-meta">${year?'최종보고서 8쪽 기준 · 네 지표 모두 낮을수록 좋습니다. 월을 선택하면 전월과 비교합니다.':'월 전체 기준 · 추이는 1월부터 선택 월까지 · 비율 차이는 %p입니다.'} <a href="docs/align-2025.html">발표·보고서 수치 기준 ↗</a> <a href="docs/seoul-bike-2025.zip" download>가공 자료 ↓</a> <a href="docs/analysis-talk-4min.html" target="_blank" rel="noopener">4분 대본 ↗</a><button data-save>표·지표 CSV ↓</button></div>
      ${year?`<details class="yr-method"><summary>계산 기준과 보고서의 차이</summary>
      <p>출퇴근 6시간에 재고를 확인한 ${format(commute[0])}회 중 ${format(commute[1])}회가 0대였습니다. 보고서 8쪽 기준선을 재현하기 위해 장기 0대도 포함했습니다. 하루 이상 빈 기록을 빼면 ${pct(rate(commute[1]-commute[2],commute[0]-commute[2]))}입니다.</p>
      <p>K2는 매시간 빈 대여소 수에 전체 대여 건수를 재고가 있는 대여소 수로 나눈 값을 곱한 뒤 25%를 차감합니다. 연간 약 ${format(lost/10000,1)}만 건입니다. 재고가 있던 곳만의 대여 건수를 분리할 수 없어 보고서 식을 근사했습니다. 실제 대여 실패 건수와 다릅니다.</p>
      <p>K3는 다음 정시까지 확인한 ${format(annual[15])}회 중 ${format(annual[15]-annual[16])}회, K4는 500m 판정 ${format(annual[13])}회 중 ${format(annual[13]-annual[12])}회입니다. 주말까지 포함한 오전 10시 0대율은 ${pct(rate(atTen[1],atTen[0]))}입니다. 아래 차트는 평일 기준입니다. 대여량은 D01을 사용합니다. 서울 2월은 1,629,474건으로 발표 9쪽의 일별 이용정보 158만 건과 집계 파일이 다릅니다.</p></details>`:''}</section>`;
      const hourly=panel('a1hours',currentLabel,`08시와 18시가 평일 대여의 ${format(share,1)}%를 차지합니다`,
        cols(hoursText,counts,'건',busy)+`<div class="op-caption">평일에 빈 대여소 비율은 ${risk}시가 가장 높습니다</div>`+cols(hoursText,zero,'%',risk,true),
        info(`보고서 기준 평일 아침(07~09시)에는 ${pct(am[1])}, 저녁(17~19시)에는 ${pct(pm[1])}의 정시 기록에서 자전거가 없었습니다.`,
          `${worse}에 더 자주 비었습니다. 한 시간 뒤 다시 채워진 비율은 아침 ${pct(am[2])}, 저녁 ${pct(pm[2])}입니다.`,
          `${risk}시 전에 주변에 5대 이상 남은 곳을 확인하고, 없으면 보충 후보로 올리세요. <a href="#view=overview&focus=access&area=${encodeURIComponent(name)}${s.area?'':'&evidence=near'}">주변 공급 지도 →</a>　<a href="#view=briefing&page=A5&tab=pair">대여소 간 이동 비교 →</a>`));
      const col=[2,5,8,9][s.rank],asc=col===5;
      const dist=rows(5).filter(r=>r[0].endsWith('구')).sort((a,b)=>(num(b[col])-num(a[col]))*(asc?-1:1));
      const top=dist[0],bottom=dist.at(-1),sub=dist.slice(0,5),selected=dist.find(r=>r[0]===name);
      if(selected&&!sub.includes(selected))sub.push(selected);
      const districts=panel('a1district','25개 자치구 · 연간 고정 · 기본 순위는 모든 시간 기준',`${top[0]}의 ${['0대율','회복률','아침 0대율','18~20시 0대율'][s.rank]}이 ${top[col]}로 가장 ${asc?'낮습니다':'높습니다'}`,
        choose('rank','정렬 기준',rankNames,s.rank)+bars(sub.map(r=>[(dist.indexOf(r)+1)+'위 '+r[0],num(r[col]),r[col]]),true),
        info(`${bottom[0]}(${bottom[col]})와의 차이는 ${format(Math.abs(num(top[col])-num(bottom[col])),2)}%p입니다.`,
          `${top[0]}의 아침 0대율은 ${top[8]}, 저녁(18~20시)은 ${top[9]}입니다. 구 평균만으로 어느 대여소가 부족한지는 알기 어렵습니다.`,
          `반복해서 비는 대여소를 먼저 찾으세요. <a href="#view=overview&focus=access&area=${encodeURIComponent(top[0])}">${top[0]} 지도 →</a>`));
      const wx=weatherCombine(compareWeather(source,weatherMatchRows({month:0,dow:'all',lo:8,hi:23})));
      const change=weatherGrowth(wx),gap=(wx.rainZero-wx.dryZero)/wx.zeroN;
      const weather=panel('a1weather',name+' · 4~10월 08~23시 · 시간당 대여',
        `비가 올 때 시간당 대여가 ${format(Math.abs(change),1)}% ${change<0?'적었습니다':'많았습니다'}`,
        bars([['비가 안 올 때',wx.dryRent/wx.n,format(wx.dryRent/wx.n)+'건'],['비가 올 때',wx.rainRent/wx.n,format(wx.rainRent/wx.n)+'건']]),
        info(`비가 온 ${wx.n}시간과 비슷한 조건의 건조 시간을 비교했습니다. 0대율은 ${format(Math.abs(gap),2)}%p ${gap<0?'낮았습니다':'높았습니다'}.`,
        '같은 달, 요일 유형과 시각에 기온 차이가 5℃ 이내인 시간을 골랐습니다. 대여량과 보충 업무가 같은 비율로 변한다고 보기는 어렵습니다.',
        `우천 시에도 장시간 빈 곳은 점검 대상에 남기세요. <a href="#view=weather&area=${s.area}&scatter=day">비교 조건 확인 →</a>`));
      const label=['0대율','대여량','위치 변경 후보'][s.metric];
      const values=history.map((r,i)=>s.metric===2?num(rows(2)[i][6]):r[s.metric===0?1:0]);
      const hi=peak(values),low=values.indexOf(Math.min(...values)),unit=['%','건','건'][s.metric];
      const vText=i=>format(values[i],s.metric?0:2)+unit;
      const peakDay=days.reduce((best,row,d)=>hMonths[d]===peak(history.map(r=>r[1]))+1&&row[0]&&(!best||row[1]/row[0]>best.value)?{date:hDates[d],value:row[1]/row[0]}:best,null);
      const annualPanel=panel('a1months',(s.metric===2?'서울 전체':name)+' · 1~12월',`${label}${s.metric===2?'는':'은'} ${hi+1}월에 가장 ${s.metric?'많았습니다':'높았습니다'} · ${vText(hi)}`,
        choose('metric','월별 지표',['0대율','대여량','위치 변경 후보 · 서울 전체'],s.metric)+cols(months.map((_,i)=>i+1+'월'),values,unit,hi,!s.metric),
        info(`가장 낮은 달은 ${low+1}월(${vText(low)})입니다.`,s.metric===2?'위치 변경에는 정비와 회수도 포함될 수 있습니다. 운송 횟수와는 다릅니다.':`대여량은 ${peak(history.map(r=>r[0]))+1}월, 0대율은 ${peak(history.map(r=>r[1]))+1}월에 가장 높았습니다. 월마다 일수와 날씨가 다릅니다.`,
        s.metric===2?'<a href="#view=briefing&page=A5">경로별로 비교하고 배차 일지와 대조하세요 →</a>':`<a href="#view=date&area=${s.area}&month=${peak(history.map(r=>r[1]))+1}&date=${peakDay.date}">가장 자주 빈 날의 시간별 기록 확인 →</a>`));
      const heat=panel('a1heat',name+' · 1~12월 · 요일과 시각','요일별 기록을 계산하고 있습니다',
        choose('heat','비교할 지표',names,s.heat)+'<div class="ov-heat-scroll"><div id="planHeat" class="ov-heat"></div></div><p id="planHeatDetail" aria-live="polite"></p>');
      const duration=panel('a1duration','서울 전체 · 연간 0대 관측 중 비중','0대 기록의 4분의 1은 하루 이상 이어졌습니다',
        bars(rows(6).map(r=>[r[0],num(r[3]),r[3]]),true),
        info('연속 24시간 이상 빈 기록을 빼면 0대율은 10.69%에서 8.24%로 낮아집니다.','장기 공사나 대여소 운영 중단도 포함될 수 있습니다.','하루 이상 빈 곳은 운영 여부부터 확인하고 휴지 중인 대여소는 배차 목록에서 빼세요.'));
      const alternatives=rows(3).map(r=>[r[0],rate(...r[5].split('/').map(num))]);
      const access=panel('a1near','서울 전체 · 연간 · 단기 0대 기록',
        '평일 아침에는 네 번 중 한 번꼴로 주변도 부족했습니다',
        bars(alternatives.map(([label,v])=>[label,v,pct(v)]),true),
        info('평일 아침에 500m 안에 5대 이상 남은 곳이 없었던 기록은 187,428회 중 48,536회입니다.',
          '한 곳만 비었을 때는 다른 대여소를 안내할 수 있지만 주변까지 비면 안내만으로 해결하기 어렵습니다.',
          '<a href="#view=overview&focus=access">지도에서 대체할 곳이 없는 대여소를 찾고, 실제 도보 경로를 확인하세요 →</a>'));
      const annualRates=read(annual);
      const detail=`<section class="op-panel" id="a1tables"><small>상세 데이터 · 2025년</small><h2>${name}에서 연간 ${format(annual[4])}건을 빌렸습니다</h2>
      <p>연간 0대율 ${pct(annualRates[1])} · 한 시간 뒤 회복률 ${pct(annualRates[2])} · 500m 안에 대안 없음 ${pct(annualRates[3])}</p>
      <details><summary>월별 대여·재고 집계표</summary>${table(['월','대여 건수','0대 / 유효 관측','0대율','회복 / 후속 관측','주변 부족 / 판정'],months.map((r,i)=>[i+1+'월',format(r[4]),format(r[1])+' / '+format(r[0]),pct(history[i][1]),format(r[16])+' / '+format(r[15]),format(r[13]-r[12])+' / '+format(r[13])]))}
      </details><details><summary>서울 전체 · 시간대별 대여와 주변 재고</summary>${table(['시간대','대여','0대율','다음 정시 회복','500m 내 대안 없음 / 판정','비율'],rows(3).map(r=>[r[0],r[2],r[3],r[6],r[5],pct(rate(...r[5].split('/').map(num)))]))}<p>시간대가 겹쳐 합산할 수 없습니다. 서울에서 대여소 재고를 정시에 확인한 기록은 24,188,026회입니다.</p></details>
      <details><summary>전체 25개 구 · 연간 비교</summary>${table(['지역','대여','0대율','회복률','아침 0대율','18~20시 0대율'],dist.map(r=>[r[0],r[1],r[2],r[5],r[8],r[9]]))}</details>
      <details><summary>서울 전체 · 2023년 이후 대여는 약 754만 건 줄었습니다</summary>${table(['연도','2023','2024','2025'],[['연간 대여','4,491만','4,385만','3,737만']])}
      ${info('2025년 대여는 2023년보다 약 16.8% 적었습니다.','기존 발표자료 2쪽의 반올림 값입니다. 연간 합계만으로 이용 감소 원인을 구분할 수 없습니다.','계절과 재고 부족이 겹친 시기를 지역별로 대조하세요.')}</details>
      <p>0대율은 재고가 확인된 정시 기록 중 0대였던 비율입니다. 회복률은 새로 빈 뒤 다음 정시까지 관측된 경우만 셉니다. 정시 사이에 빌리기를 포기한 사람은 집계되지 않습니다.</p></section>`;
      shell.innerHTML=lead+'<div class="op-grid">'+hourly+districts+weather+annualPanel+'</div>'+heat+'<div class="op-grid">'+access+duration+'</div>'+simulate(s)+detail;
      const target=shell.querySelector('#planHeat'),detailText=shell.querySelector('#planHeatDetail');
      const palette=heatColors;
      let cutoff;
      renderSummaryHeat(source,['zero','rent','near'][s.heat],target,detailText,values=>{
        values.sort((a,b)=>a-b);
        const bounds=[.2,.4,.6,.8,.9].map(q=>values[Math.floor(values.length*q)]);
        cutoff=bounds[4];
        return v=>v==null?'#f6f7f8':palette[bounds.filter(b=>v>=b).length];
      });
      const strongest=detailText.textContent.replace('가장 높은 칸 · ','').split(' · ');
      const heatPanel=shell.querySelector('#a1heat');
      const threshold=s.heat===1?format(cutoff)+'건':pct(cutoff);
      target.parentElement.insertAdjacentHTML('afterend','<div class="op-scale">낮음 '+palette.map(c=>'<i style="background:'+c+'"></i>').join('')+' 높음　·　상위 10% 기준 '+threshold+'</div>');
      heatPanel.querySelector('h2').textContent=strongest[0].replace(' ','요일 ')+'에 '+names[s.heat]+'이 가장 '+(s.heat===1?'많았습니다':'높았습니다');
      heatPanel.insertAdjacentHTML('beforeend',info(strongest.slice(0,2).join(' · '),(s.heat===1?'진한 파란색은 대여가 많은':'진한 파란색은 부족이 잦은')+' 상위 10% 시간대입니다. 한 칸을 누르면 관측 횟수를 확인할 수 있습니다.',s.heat===1?'많이 빌리는 시간에 실제로 자전거가 부족한지 0대율과 대조하세요.':'이 시간 직전의 재고를 가까운 대여소와 함께 확인하세요.'));
      extract=[[name,period],...(year?[['KPI','이름','연간','서울 전체 목표','기준'],...items]:[]),['월','',...stats.map(x=>x[0])],...history.map((r,i)=>[i+1+'월','',...r]),[currentLabel,'대여','0대율','회복률','주변 부족률'],...byHour.map((r,h)=>[h+'시',...read(r)]),...Array.from(target.querySelectorAll('button'),b=>[b.title]),...Array.from(shell.querySelectorAll('h2,tr,.op-note div,.op-flow div,label,.op-bars>div,.op-kpis section,.op-columns>div'),el=>el.matches('tr')?Array.from(el.cells,c=>c.textContent):el.matches('label')?[el.firstChild.textContent,el.querySelector('select').selectedOptions[0].textContent]:el.matches('.op-columns>div')?[el.getAttribute('aria-label')]:[el.textContent])];
      if(field){
        const control=shell.querySelector('[data-field="'+field+'"]');
        control?.focus({preventScroll:true});
        if(before!=null&&control)window.scrollBy(0,control.getBoundingClientRect().top-before);
      }
    }
    function refresh(key){
      draw(key).catch(e=>{console.error(e);if(shell.isConnected)shell.textContent='지역 자료를 불러오지 못했습니다. 페이지를 다시 열어 주세요.'});
    }
    shell.onchange=e=>{const key=e.target.dataset.field;if(key){s[key]=+e.target.value;refresh(key)}};
    shell.onclick=e=>{
      if(e.target.closest('[data-default]')){Object.assign(s,{area:0,month:12,rank:0,metric:0,heat:0,floor:0,limit:0});refresh()}
      if(e.target.closest('[data-save]')){
        const a=document.createElement('a');
        a.href=URL.createObjectURL(new Blob(['\ufeff'+extract.map(r=>r.map(x=>'"'+String(x??'').replaceAll('"','""')+'"').join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
        a.download='따릉이_A1_'+overviewData.areas[s.area][0]+'_'+(s.month===12?'연간':(s.month+1)+'월')+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);
      }
    };
    refresh();
  }
  async function monthly(m){
    const {days}=await loadOverviewArea(0);
    return kpis(Array.from({length:m},(_,i)=>read(sum(days.filter((_,j)=>hMonths[j]===i+1)))));
  }
  function rules(root){
    const state={floor:0,limit:0},box=document.createElement('div');
    const render=()=>{box.innerHTML=simulate(state).replace('id="a1rules"','id="du-rules"');box.querySelector('a')?.remove()};
    render();root.append(box);
    box.onchange=e=>{
      const key=e.target.dataset.field;if(!Object.hasOwn(state,key))return;
      state[key]=+e.target.value;render();box.querySelector('[data-field="'+key+'"]').focus({preventScroll:true});
    };
  }
  return {menu,open,monthly,rules};
})();
