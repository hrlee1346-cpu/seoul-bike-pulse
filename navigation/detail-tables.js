"use strict";
// Wrap the existing containers, not their contents. Sorting, downloads and selection
// continue to use the original table nodes after a filter change.
const DetailTables=(()=>{
  const names={
    accessRank:'자치구별 반경과 회복률', asTable:'재배치 후보 전체',axNearTable:'주변 대여소의 재고',axMapRank:'대여소별 점수와 순위',axSupplyRank:'공급지별 조건 검증',
    accessNetworkRows:'공급망 순위',accessNetworkDetail:'공급망 상세',jungComparison:'중구 반경별 비교',
    wxMatchedTable:'강수량 구간별 비교',wxScatterBands:'구간별 관측값',wxTempTable:'기온별 대여와 재고',wxDistricts:'자치구별 기상 영향',wxFlags:'비교에서 제외한 날짜',
    dateTable:'일별 이용과 재고',inventoryRankDistricts:'자치구 전체 순위',inventoryRankStations:'대여소 순위와 상세 조회',
    inventoryDaysTable:'부족일별 기록',inventoryDonorTable:'대여소별 여유 재고',inventoryHourTable:'시간별 실측과 권장량',inventoryTestTable:'권장 기준별 검증',
    pulseCoverageTable:'D01~D09 수록 기간과 컬럼', 'mv-list':'위치 변경 경로 목록'
  };
  const get=id=>document.getElementById(id);
  const node=(tag,cls,txt)=>{
    const el=document.createElement(tag);
    if(cls)el.className=cls;
    if(txt!=null)el.textContent=txt;
    return el;
  };
  function wrap(host,label){
    if(!host||host.closest('details:not(.field-legacy)'))return;
    const d=node('details','dt-fold'),summary=node('summary');
    summary.append(node('span','',label),node('small','dt-count'));
    host.before(d);d.append(summary,host);
    if(d.nextElementSibling?.matches('.inventory-pager,.mv-pages'))d.append(d.nextElementSibling);
    return d;
  }
  function count(host,d){
    const table=host.querySelector('table'),n=table?.tBodies[0]?.rows.length;
    const msg=d.querySelector('.dt-count');
    if(msg)msg.textContent=n&&table.tBodies[0].rows[0].cells.length>1?n.toLocaleString('ko-KR')+'행':'';
  }
  // The compact rankings are shortcuts to the same actions as the full rows.
  function preview(host,d,title,col,limit=5){
    const rows=Array.from(host.querySelectorAll('tbody tr'));
    const items=rows.map(r=>{
      const cell=r.cells[col];
      let str=cell?.textContent.trim().split(' · ')[0]||'';
      if(host.id==='accessRank'&&['none','persist'].includes(get('accessSort').value)){
        const numerator=cell?.textContent.split(' · ')[1]?.split('/')[0].trim();
        str=numerator?numerator+'회':'';
      }
      if(host.id==='asTable'&&col===4&&str)str=str.split(' / ')[0]+'회';
      const num=parseFloat(str.replaceAll(',','').replace('−','-'));
      return {name:r.cells[0]?.textContent.trim(),action:r.cells[0]?.querySelector('button,a'),str,num};
    }).filter(x=>Number.isFinite(x.num)).slice(0,limit);
    const old=d.previousElementSibling;
    if(old?.classList.contains('dt-preview'))old.remove();
    if(!items.length)return;
    const fig=node('figure','dt-preview');
    fig.append(node('figcaption','',title+(items.some(x=>x.num<0)?' · 막대 길이는 변화 폭입니다':'')));
    const max=Math.max(...items.map(x=>Math.abs(x.num)),.001);
    for(const {name,action,str,num} of items){
      const row=node(action?'button':'div','dt-line'),track=node('i'),fill=node('em');
      fill.style.width=100*Math.abs(num)/max+'%';
      if(num<0)fill.className='dt-minus';
      if(action){row.type='button';row.onclick=()=>action.click()}
      track.append(fill);
      row.append(node('span','',name),track,node('b','',str));
      fig.append(row);
    }
    d.before(fig);
  }
  function update(host){
    if(!host||!Object.hasOwn(names,host.id))return;
    const d=host.closest('.dt-fold')||wrap(host,names[host.id]);
    if(!d)return;
    count(host,d);
    const k=host.id;
    if(k==='inventoryRankStations'||k==='inventoryRankDistricts'){
      const mode=get('inventoryRankMetric').value;
      const col={short:1,rate:2,zero:3,gap:3}[mode]+(k==='inventoryRankStations'?(mode==='gap'||mode==='zero'?2:1):0);
      preview(host,d,get('inventoryRankMetric').selectedOptions[0].textContent+' · 현재 목록 첫 5곳',col);
    }
    if(k==='asTable'){
      const [label,col]={absent:['500m 안에 대안이 없었던 횟수',4],annual:['연간 대여량',7],rents:['선택 조건 대여량',6]}[get('asOrder').value];
      preview(host,d,label+' · 상위 5곳',col);
    }
    if(k==='wxTempTable')preview(host,d,'건조한 시간의 평균 대여 건수',2,7);
    if(k==='wxDistricts')preview(host,d,'강수 시 대여 변화율 · 낮은 순 5곳',3);
    if(k==='wxMatchedTable')preview(host,d,'강수량에 따른 대여 변화율',2);
    if(k==='accessRank'){
      const sort=get('accessSort').value;
      const col={zero:1,none:6,share:6,persist:7}[sort];
      const label={zero:'0대율',none:'1km 안에 대안이 없었던 횟수',share:'1km 대체 불가율',persist:'1km 안에 대안이 없고 다음 정시에도 빈 횟수'};
      preview(host,d,label[sort]+' · 상위 5개 구',col);
    }
  }
  function sources(){
    const root=get('sourceBrief');
    root.className='rd-metrics';
    const items=[['원천 자료','7종','D01~D07'],['파생 자료','2종','D08~D09'],['재고 관측','24,188,026회','D04 · 54시간 미관측'],['기상 관측','8,760시간','D05 · 서울 ASOS 108']];
    for(const [name,value,desc] of items){
      const el=node('div');el.append(node('span','',name),node('strong','',value),node('small','',desc));root.append(el);
    }
    const extra=get('sourceExtras').querySelector('.table');
    const d=wrap(extra,'추가 자료의 용도와 한계');
    if(d)count(extra,d);
  }
  function plan(box){
    for(const item of box.querySelectorAll('details.bp-raw'))item.open=false;
    for(const host of box.querySelectorAll('.bp-table')){
      const heading=host.closest('.bp-card')?.querySelector('h2')?.textContent.replace(/\?$/,'').trim();
      const d=wrap(host,heading?heading.split(' · ')[0]+' 상세 표':'상세 수치표');
      if(!d)continue;
      count(host,d);
      const first=host.querySelector('th')?.textContent;
      if(first==='대여 순위'&&host.querySelector('th:nth-child(2)')?.textContent==='판정 가능')preview(host,d,'서울 또는 선택 지역 평균보다 자주 빈 곳의 수',2);
      if(first==='하위군 기준')preview(host,d,'관측 기준에 따른 평균 초과 비율',2);
      if(first==='대여 순위'&&host.querySelector('th:nth-child(2)')?.textContent==='대여소')preview(host,d,'집단별 정시 0대율',6);
      if(first==='대여소 · 지도 연결')preview(host,d,'현재 정렬 순서의 첫 5곳 · 칸당 일평균 대여',5);
    }
  }
  function init(){
    for(const item of document.querySelectorAll('#summaryPane details.hub-details,#datePane details.hub-details,#weatherPane details.hub-details,#inventoryAudit,.inventory-week-details,#pulsePresentationPane details[open]'))item.open=false;
    for(const [id,label] of Object.entries(names))if(id!=='asTable')wrap(get(id),label);
  }
  return {init,plan,update,sources,wrap};
})();
