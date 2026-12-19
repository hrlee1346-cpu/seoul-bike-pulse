"use strict";
const RouteMap=(()=>{
  const fmt=n=>n.toLocaleString('ko-KR');
  const xy=([x,y])=>[Math.round((x-126.755)*1740),Math.round((37.71-y)*2200)];
  let shapes;
  function geography(){
    if(shapes)return shapes;
    shapes=new Map();
    for(const [gu,t,c] of data.geo.bounds){
      const rings=metroPolygons(t,c).flat().map(r=>r.map(xy));
      const ring=rings[0];
      let a=0,x=0,y=0;
      ring.forEach(([u,v],i)=>{
        const [p,q]=ring[(i+1)%ring.length],z=u*q-p*v;
        a+=z;x+=(u+p)*z;y+=(v+q)*z;
      });
      shapes.set(gu,{center:[x/(3*a),y/(3*a)],path:rings.map(r=>'M'+r.join('L')+'Z').join('')});
    }
    return shapes;
  }
  function draw({root,active,reverse,from,to,col,station,region,esc,choose}){
    const map=geography(),routes=!!(from&&to),single=!!(from||to);
    const volume=new Map(),pairs=new Map(),names=new Map();
    let inside=0,across=0,missing=0;
    for(const r of active){
      const a=region(r[0]),b=region(r[1]),v=r[col],key=a+' → '+b;
      if(!map.has(a)||!map.has(b)){missing+=v;continue}
      if(a===b)inside+=v;else across+=v;
      const target=from?b:a;
      volume.set(target,(volume.get(target)||0)+v);
      pairs.set(key,(pairs.get(key)||0)+v);names.set(key,[a,b]);
    }
    const sorted=Array.from(pairs).sort((a,b)=>b[1]-a[1]);
    const cross=sorted.filter(([k])=>{const [a,b]=names.get(k);return a!==b});
    const top=Math.max(1,...volume.values());
    const palette=['#eef5fc','#d4e9f9','#aed9f5','#74bce6','#348cc5','#175595'];
    const shade=v=>v?Math.min(5,Math.ceil(Math.sqrt(v/top)*5)):0;
    const kind=routes?'대여소별 이동':from?'도착구별 유입':'출발구별 유출';
    const tip=val=>esc(val);
    const points=i=>{const s=station(i);return s[3]&&s[4]?xy([s[4],s[3]]):null};
    const all=routes?active.map((r,i)=>({i,p:points(r[0]),q:points(r[1]),n:r[col],title:station(r[0])[1]+' → '+station(r[1])[1]})).sort((a,b)=>b.n-a.n):[];
    const selected=all.filter(r=>r.p&&r.q).slice(0,25);
    const flows=routes?selected:cross.slice(0,10).map(([title,n])=>{
      const [a,b]=names.get(title);
      return {title,n,p:map.get(a).center,q:map.get(b).center};
    });
    const bounds=flows.flatMap(r=>[r.p,r.q]);
    let w=780,h=650,cx=w/2,cy=h/2;
    if(routes&&bounds.length){
      const x=bounds.map(p=>p[0]),y=bounds.map(p=>p[1]);
      cx=(Math.min(...x)+Math.max(...x))/2;cy=(Math.min(...y)+Math.max(...y))/2;
      w=Math.max(36,1.3*(Math.max(...x)-Math.min(...x)),1.56*(Math.max(...y)-Math.min(...y)));h=w/1.2;
    }
    const scale=w/780;
    const base=[],labels=[];
    for(const [gu,{path,center:[x,y]}] of map){
      const v=volume.get(gu)||0,level=shade(v),marked=gu===from||gu===to;
      const desc=gu+' · '+kind+' '+fmt(v)+'건';
      const attr=routes||!v?'':`data-region="${gu}" tabindex="0" role="button" aria-label="${desc}"`;
      base.push(`<path d="${path}" fill="${routes?(marked?'#e2f0fc':'#f2f6fa'):palette[level]}" stroke="${marked?'#003a7d':'#95b6cf'}" stroke-width="${marked?2.4:1}" vector-effect="non-scaling-stroke" ${attr} data-tip="${routes?gu:desc}"/>`);
      if(!routes)labels.push(`<text ${v?'data-region="'+gu+'" data-tip="'+desc+'"':''} x="${x}" y="${y+5}" fill="${level>=4?'white':'#133d64'}" stroke="${palette[level]}">${gu}</text>`);
    }
    const arrows=flows.map(({p:[x,y],q:[u,v],title,n,i})=>{
      const dx=u-x,dy=v-y,dist=Math.hypot(dx,dy)||1,pad=Math.min(dist*.28,scale*(routes?5:23));
      const d=`M${x+dx*pad/dist} ${y+dy*pad/dist} Q${(x+u)/2-dy*.16} ${(y+v)/2+dx*.16} ${u-dx*pad/dist} ${v-dy*pad/dist}`;
      const attr=routes?'data-pair="'+i+'"':'data-zone="'+title+'"';
      const description=tip(title+' · '+fmt(n)+'건');
      return `<g ${attr} data-tip="${description}" tabindex="0" role="button" aria-label="${description}"><path d="${d}" fill="none" stroke="transparent" stroke-width="${15*scale}"/><path d="${d}" fill="none" stroke="#005096" stroke-opacity=".83" stroke-width="${scale*(1.8+3.8*Math.sqrt(n/flows[0].n))}" marker-end="url(#mv-arrow)"/>${routes?`<circle cx="${x}" cy="${y}" r="${5*scale}" fill="#44bfe5"/><circle cx="${u}" cy="${v}" r="${5*scale}" fill="#003875"/>`:''}</g>`;
    }).reverse().join('');
    const links=routes?all.slice(0,25).map(r=>[r.title,r.n,'data-pair="'+r.i+'"']):sorted.map(([key,n])=>[key,n,'data-zone="'+key+'"']);
    const intra=([title])=>{const [a,b]=names.get(title);return a===b};
    const renderList=items=>items.map(([title,n,attr])=>`<button type="button" ${attr}><span>${tip(title)}</span><b>${fmt(n)}건</b></button>`).join('');
    const list=renderList(routes?links:links.filter(l=>intra(l)===!cross.length));
    const step=!single?'출발구를 선택하면 도착구별 분포가 나타납니다.':!routes?(from?'도착구':'출발구')+'를 선택하면 대여소별 경로가 확대됩니다.':'화살표나 목록에서 경로를 누르면 아래에 월별 추이와 두 대여소의 재고 차이가 열립니다.';
    const scope=single?(from||'서울 전체')+' → '+(to||'서울 전체'):'서울 전체';
    const comparison=reverse!==null?
      `<b>${from} → ${to} ${fmt(across+missing)}건</b> · 반대 방향 ${fmt(reverse)}건 · 양방향 차이 ${fmt(Math.abs(across+missing-reverse))}건`:
      `구 내부 <b>${fmt(inside)}건</b> · 구 간 <b>${fmt(across)}건</b> · 지역 미연결 ${fmt(missing)}건`;
    root.innerHTML=`<div class="rm-head"><h2>${kind} · ${scope}</h2>
      <div><button data-rm="all">서울 전체</button>${routes?'<button data-rm="back">도착구 해제</button><button data-rm="flip" '+(reverse===null?'hidden':'')+'>방향 바꾸기</button>':''}</div></div>
      <p>${step}　${comparison}</p>
      <div class="rm-body"><div class="rm-stage">
      <svg class="mv-map" aria-label="${kind} 후보 지도" role="group">
       <defs><marker id="mv-arrow" markerWidth="4" markerHeight="4" refX="3.6" refY="2" orient="auto"><path fill="#003875" d="M0 0L4 2L0 4Z"/></marker></defs>
       ${base.join('')}${arrows}${labels.join('')}
      </svg>
      <div class="rm-tools"><button data-rm="plus" aria-label="지도 확대">＋</button><button data-rm="minus" aria-label="지도 축소">−</button><button data-rm="reset">맞춤</button><button data-rm="big">크게 보기</button></div>
      <div class="rm-legend">${routes?'● 출발　➤ 도착':'0 <i></i> '+fmt(top)+'건'}　·　드래그로 이동</div></div>
      <div class="rm-side"><h3>${routes?'대여소 경로 · 상위 25개':'지역별 경로 · 건수순'}</h3>
      ${routes?'':`<div class="rm-split"><button data-rm="cross" aria-pressed="${!!cross.length}" ${cross.length?'':'disabled'}>구 간 이동</button><button data-rm="within" aria-pressed="${!cross.length}" ${inside?'':'disabled'}>구 내부</button></div>`}<div class="rm-list">${list||'지역이 연결된 경로가 없습니다.'}</div></div></div>
      <p>${routes?'좌표가 있는 상위 '+flows.length+'개를 직선거리 기준 위치에 연결했습니다. 전체 경로는 아래 표에서 확인하세요.':'색은 양 끝의 지역이 확인된 전체 후보 건수입니다. 같은 구 안의 이동은 색과 순위에 포함하고 화살표는 구 경계를 넘는 상위 '+flows.length+'개만 그렸습니다.'} 선은 방향을 나타내며 실제 도로 경로가 아닙니다.</p>`;
    DecisionUI.explain(root,flows.length?'표시 경로 중 '+flows[0].title+' 구간이 가장 많습니다':'표시 가능한 이동 경로가 없습니다',
      flows.length?'지도에 표시한 '+flows.length+'개 경로 중 최다 '+flows[0].n.toLocaleString('ko-KR')+'건입니다.':'표시 경로 0건입니다.',
      '화살표는 두 거래 지점을 연결합니다. 이동 수단과 실제 도로 경로는 알 수 없습니다.',
      '지역을 선택해 대여소 쌍을 좁힌 뒤 양쪽 재고 차이를 확인하세요.');
    root.querySelector('h2').append(pulseHelpButton('지역별 이동 지도','출발구는 직전 반납소, 도착구는 다음 대여소의 등록 지역입니다. 진한 색은 현재 범위에서 후보가 많은 지역입니다. 거리나 시각만으로 트럭 이동을 확정할 수 없습니다.'));
    const flip=root.querySelector('[data-rm=flip]');
    if(flip&&reverse===0){flip.disabled=true;flip.dataset.tip='같은 조건에서 반대 방향 후보가 없습니다.'}
    const svg=root.querySelector('svg');
    let zoom=1,dx=0,dy=0,drag=null,moved=false;
    const fit=()=>svg.setAttribute('viewBox',[cx+dx-w/zoom/2,cy+dy-h/zoom/2,w/zoom,h/zoom].join(' '));
    fit();
    svg.onpointerdown=e=>{
      if(e.button!==0)return; moved=false;
      drag=[e.clientX,e.clientY,dx,dy];
    };
    svg.onpointermove=e=>{
      if(!drag)return;
      const x=e.clientX-drag[0],y=e.clientY-drag[1];
      if(!moved&&Math.hypot(x,y)<5)return;
      moved=true;svg.setPointerCapture(e.pointerId);hideAccessTooltip();
      const k=Math.max(w/svg.clientWidth,h/svg.clientHeight)/zoom;
      dx=drag[2]-x*k;dy=drag[3]-y*k;fit();
    };
    svg.onpointerup=svg.onpointercancel=svg.onpointerleave=()=>{drag=null};
    svg.onkeydown=e=>{
      if(['Enter',' '].includes(e.key)){e.preventDefault();moved=false;e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))}
    };
    root.onclick=e=>{
      if(moved&&svg.contains(e.target)){moved=false;e.stopPropagation();return}
      const gu=e.target.closest('[data-region]')?.dataset.region;
      if(gu){choose(from||gu,from?gu:to);return}
      const b=e.target.closest('[data-rm]');if(!b)return;
      switch(b.dataset.rm){
        case 'cross':case 'within':{
          for(const item of root.querySelectorAll('.rm-split button'))item.setAttribute('aria-pressed',String(item===b));
          const target=root.querySelector('.rm-list');
          target.innerHTML=renderList(links.filter(l=>intra(l)===(b.dataset.rm==='within')));
          target.scrollTop=0;break;
        }
        case 'all':return choose('','');
        case 'back':return choose(from,'');
        case 'flip':return choose(to,from);
        case 'plus':zoom=Math.min(16,zoom*1.45);break;
        case 'minus':zoom=Math.max(.6,zoom/1.45);break;
        case 'reset':zoom=1;dx=dy=0;break;
        case 'big':b.textContent=root.classList.toggle('rm-large')?'기본 크기':'크게 보기';break;
      }
      fit();
    };
  }
  return {draw};
})();
