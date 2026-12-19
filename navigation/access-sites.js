"use strict";
// The site inventory is a year-end snapshot. Evaluate the radius across district borders.
const AccessSites=(()=>{
  let sites, revision=0;
  function coverage(){
    if(sites)return sites;
    const rad=Math.PI/180;
    const points=pulseManifest.inventory.stations.filter(r=>r[6]==='2025-12-31')
      .map(([id,,,lat,lon,slots])=>({id,y:lat*rad,x:lon*rad,slots}));
    sites=new Map();
    const limit=500/6371000;
    for(const a of points){
      let count=0;
      for(const b of points){
        if(a===b||Math.abs(a.y-b.y)>limit||Math.abs(a.x-b.x)>limit*1.4)continue;
        const h=Math.sin((a.y-b.y)/2)**2+Math.cos(a.y)*Math.cos(b.y)*Math.sin((a.x-b.x)/2)**2;
        if(h<=Math.sin(limit/2)**2)count++;
      }
      sites.set(a.id,{count,slots:a.slots});
    }
    return sites;
  }
  async function render(q,region){
    const token=++revision;
    const host=$('accessSites');
    if(archiveMode){host.hidden=true;return}
    const limit=$('asLimit')?.value??'0',minimum=$('asMin')?.value??'20',order=$('asOrder')?.value??'absent';
    const [,mid,far]=region.counts;
    const miss=region.known-mid,outer=far-mid,none=region.known-far;
    const city=q.area==='서울 전체'&&!q.window&&q.minimum===1;
    const required=q.minimum?5:1;
    const full=accessData.citySingle[1];
    const diff=full[1]-full[0]-miss;
    host.innerHTML=`<div class="as-scope"></div>
      <h3 id="asTitle">${miss?'500m 안에 대안이 없던 '+hn(miss)+'회 중 '+hn(outer)+'회는 1km 안에 있었습니다':'선택 조건에서 500m 내 대체 불가 기록이 없습니다'}</h3>
      <p>${city?'서울 전체 500m 대체 불가 '+hn(full[1]-full[0])+'회(25.02%) 중 세 반경을 모두 판정할 수 없던 '+hn(diff)+'회는 아래 비교에서 뺐습니다.':'세 반경 모두 판정된 단기 0대 '+hn(region.known)+'회 중 500m 안에 '+required+'대 이상 남은 곳이 없던 비율은 '+hPct(miss,region.known)+'입니다.'}</p>
      <div class="as-bar" aria-hidden="true" ${miss?'':'hidden'}><i style="width:${miss?100*outer/miss:0}%"></i></div>
      <div class="as-actions">
        <div><b>500m 밖 ~ 1km 이내에 대안 있음　${hPct(outer,miss)}</b><p>가까운 대여소가 드문 곳은 보행 동선을 확인한 뒤 대여소 이전이나 소규모 신설을 검토합니다. 가까운 대여소가 충분하면 먼저 자전거를 채워 봅니다.</p></div>
        <div><b>1km 안에도 대안 없음　${hPct(none,miss)}</b><p>${hn(none)}회는 반경을 넓혀도 ${required}대 이상 남은 곳이 없었습니다. 이 경우에는 대여소를 옮겨도 자전거가 부족할 수 있어 권역 재고부터 보충합니다.</p></div>
      </div>
      <div class="as-tools"><h4>대여소 이전·신설 검토 지역</h4>
        <label>500m 이내 다른 대여소 <select id="asLimit"><option value="0">0곳</option><option value="1">1곳 이하</option><option value="2">2곳 이하</option></select></label>
        <label>대체 불가 기록 <select id="asMin"><option>20</option><option>50</option><option>100</option></select> 회 이상</label><label>그래프·표 정렬<select id="asOrder"><option value="absent">대체 불가 많은 순</option><option value="annual">연간 대여 많은 순</option><option value="rents">선택 조건 대여 많은 순</option></select></label></div>
      <div id="asResults" aria-live="polite">연말 등록 대여소 간 거리를 계산하고 있습니다.</div>
      <details><summary>후보 선정 기준과 이전 전 확인할 점</summary>
        <p>2025년 말 등록 대여소 2,799곳을 기준으로 자치구 경계를 넘어 직선 500m 안의 다른 대여소를 셌습니다. 연간 정시 재고 관측률 90% 이상인 곳 중, 선택한 조건에서 500m 대체 불가 기록의 절반 이상이 1km 안에서 대체 가능했던 곳만 표시합니다. 기록 수는 대여소별 정시 관측 횟수로, 같은 날 여러 번 셀 수 있습니다.</p>
        <p>거리·횟수·50% 기준은 검토 순서를 정하기 위한 가정입니다. 표는 500m 대체 불가 횟수가 많은 순서입니다. 이전 전에는 실제 도보 시간, 횡단보도와 경사, 부지 여건을 확인하세요. 기존 대여소를 옮겼을 때 그 지역의 대체 불가율이 높아지면 이전을 보류합니다. 시범 전후에는 양쪽의 500m 대체 불가율과 0대율을 같은 시간대에 비교하세요.</p>
      </details><a href="#view=briefing&page=A3">A3에서 이전할 칸이 남는지, 기존 이용자가 불편해지지 않을지 확인 →</a>`;
    $('asLimit').value=limit;
    $('asMin').value=minimum;
    $('asOrder').value=order;
    host.querySelector('.as-scope').textContent=[q.area,$('accessWindow').selectedOptions[0].textContent,$('accessWeather').selectedOptions[0].textContent,required+'대 이상 · 세 반경 공통 표본'].join(' · ');
    try{
      const rows=await accessStations();
      if(token!==revision)return;
      const geo=coverage(),all=[];
      const {stations,audit}=pulseManifest.inventory;
      const registered=new Set(stations.filter(s=>s[6]==='2025-12-31').map(s=>s[0]));
      const volumes=new Map(audit.cases.filter(x=>registered.has(x.id)).map(x=>[x.id,x.rentals]));
      const totals=[...volumes.values()].sort((a,b)=>b-a);
      const volume=totals.reduce((a,b)=>a+b,0);
      for(const [id,name,area,series] of rows){
        if(!geo.has(id)||series[0][0]<8760*.9||(q.area!=='서울 전체'&&q.area!==area))continue;
        const r=accessRow(name,series[q.window],q);
        const absent=r.known-r.counts[1],extra=r.counts[2]-r.counts[1];
        if(absent>0&&extra*2>=absent)all.push({id,name,area,absent,extra,annual:volumes.get(id),rents:r.rent,known:r.known,...geo.get(id)});
      }
      all.sort((a,b)=>b.absent-a.absent||a.id.localeCompare(b.id));
      const out=$('asResults');
      function update(){
        const list=all.filter(x=>x.count<=+$('asLimit').value&&x.absent>=+$('asMin').value);
        const n=list.reduce((s,r)=>s+r.absent,0);
        const sort=$('asOrder').value;
        list.sort((a,b)=>b[sort]-a[sort]);
        const trips=list.reduce((a,b)=>a+(b.annual??0),0);
        const share=(a,b)=>(100*a/b).toFixed(2)+'%';
        out.innerHTML=`<div class="field-kpi">
          <div>이전·신설 점검 후보<b>${hn(list.length)}곳</b>서울 연말 등록 ${hn(registered.size)}곳의 ${share(list.length,registered.size)}</div>
          <div>후보지 연간 대여<b>${hn(trips)}건</b>연말 등록 지점 대여의 ${share(trips,volume)}</div>
          <div>선택 조건 대여<b>${hn(list.reduce((a,b)=>a+b.rents,0))}건</b>선택한 시간대·날씨 기준</div></div>
          <p>서울 내 순위는 연말 등록 대여소의 연간 대여량을 비교합니다. 상위 비율은 공동 순위 ÷ 전체 대여소 수입니다.</p><p><strong>${hn(list.length)}곳</strong> · ${hn(n)}회${miss?' (선택 지역 대체 불가 기록의 '+hPct(n,miss)+')':''}　${list.length?'표에 나온 곳은 가까이에 대여소를 추가할지 살펴볼 지역입니다. 대여소명을 누르면 공급 지도에서 확인할 수 있습니다.':'조건을 완화하거나 시간대를 넓혀 보세요.'}</p>`;
        DecisionUI.explain(host,'현재 조건에서 대여소 위치를 점검할 후보는 '+hn(list.length)+'곳입니다',
          '서울 연말 대여소의 '+share(list.length,registered.size)+'에서 연간 '+hn(trips)+'건을 빌렸습니다. 이곳에서 500m 내 대안이 없었던 기록은 '+hn(n)+'회입니다.',
          '1km까지 넓히면 절반 이상에서 대안이 생겨 가까운 대여소가 부족할 가능성이 있습니다.',
          list.length?'후보를 눌러 보행 동선과 설치 가능 공간을 현장 조사하세요.':'조건을 완화하거나 기존 대여소 보충부터 검토하세요.');
        if(!list.length)return;
        const download=document.createElement('button');
        download.type='button';download.className='as-download';download.textContent='선택 후보 대여량·순위 CSV ↓';
        download.onclick=()=>{
          const lines=[['선택 범위','번호','대여소','자치구','선택 조건 대여','연간 대여','연간 순위','서울 등록 대여소','상위 비율','500m 이웃','대체 불가','판정','1km 내 대체 가능']];
          for(const r of list){
            const rank=r.annual==null?null:totals.filter(v=>v>r.annual).length+1;
            lines.push([host.querySelector('.as-scope').textContent,r.id,r.name,r.area,r.rents,r.annual,rank,registered.size,rank?share(rank,registered.size):'',r.count,r.absent,r.known,r.extra]);
          }
          const csv=lines.map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n');
          const a=document.createElement('a');
          a.download='따릉이_입지검토_대여량_순위.csv';
          a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));
          a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);
        };
        out.append(download);
        const table=document.createElement('div');
        table.id='asTable';table.className='table as-table';out.append(table);
        ht('asTable',['대여소 · 지도 보기','자치구','등록 칸','500m 이웃','500m 대체 불가 / 판정','그중 1km 내 대체 가능','선택 조건 대여','연간 대여','서울 대여 순위 · 상위 비율'],list.map(r=>[
          button(r.name+' · '+r.id,async()=>{
            $('axMapSearch').value='';
            $('axNearRadius').value='1000';
            const [week,slot]=[['all','all'],['wd','am'],['wd','work'],['wd','pm'],['we','wk']][Math.floor(q.window/2)];
            await AX.embedMap(new URLSearchParams({area:'d'+r.area,station:r.id,week,window:slot,weather:q.window%2?'normal':'all',month:'0'}));
            if(token===revision&&!$('axMapPane').hidden)AnalysisSections.jump($('axMapStation').closest('section'));
          }),r.area,r.slots+'칸',r.count+'곳',hn(r.absent)+' / '+hn(r.known)+'회',hn(r.extra)+'회 · '+hPct(r.extra,r.absent),
          hn(r.rents)+'건',r.annual==null?'미연결':hn(r.annual)+'건',
          r.annual==null?'미연결':((rank)=>hn(rank)+'위 · 상위 '+share(rank,registered.size))(totals.filter(v=>v>r.annual).length+1)
        ]));
      }
      $('asLimit').onchange=$('asMin').onchange=$('asOrder').onchange=update;
      update();
    }catch(e){
      if(token===revision)$('asResults').textContent='대여소별 자료를 불러오지 못했습니다.';
      console.error(e);
    }
  }
  return {render};
})();
