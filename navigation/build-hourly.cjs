// Offline D04/D09 reconciliation. Validate against the independent DuckDB rollups.
const fs=require('node:fs'),z=require('node:zlib'),assert=require('node:assert/strict');
global.window=global;
require('../ax-enhanced/city.js');
require('../inventory-balance/summary.js');
const N=8760, byArea={},days=Array.from({length:7},()=>Array.from({length:24},blank));
function blank(){return Array(12).fill(0)}
function area(name){return byArea[name]??=Array.from({length:2},()=>Array.from({length:24},blank))}
function tally(r,start,end,rent,ret,delta,i,t){
  r[0]++;r[1]+=start;r[2]+=end;r[3]+=rent;r[4]+=ret;
  if(Math.abs(delta)<2)return;
  r[5]++;r[delta>0?6:7]++;r[delta>0?8:9]+=Math.abs(delta);
  if(Math.abs(delta)>=5)r[10]++;
  if(Math.abs(delta)>=10)r[11]++;
  if(i!=null&&(!r[12]||Math.abs(delta)>Math.abs(r[12][6])))r[12]=[i,t,start,rent,ret,end,delta];
}
const catalog=new Map(pulseBalance.stations.map((s,i)=>[s[0],i]));
// Remove only unit residuals from independent D04/D09 aggregates. Keep valid denominators.
const months=Array.from({length:N},(_,t)=>new Date(Date.UTC(2025,0,1,t)).getUTCMonth());
const cityRows=pulseBalance.city.map(r=>r.slice());
const weekRows=pulseBalance.week.map(r=>r.slice());
const stationHits=pulseBalance.stations.map(()=>Array(12).fill(0));
function removeUnit(row,k,delta){
  row[k]--;row[k+(delta>0?1:2)]--;row[k+(delta>0?3:4)]--;
}
// Pair only within the same hour across Seoul. This is a proxy, not a truck log.
const plus=new Int32Array(N),minus=new Int32Array(N);
let seen=0;
global.pulseAXRegister=(shard,blocks)=>blocks.forEach((block,j)=>{
  const station=pulseAXCity.stations[shard*pulseAXCity.shardSize+j];
  const i=catalog.get(station[0]);if(i==null)return;
  seen++;
  const b=z.gunzipSync(Buffer.from(block,'base64')),a=new Uint16Array(b.buffer,b.byteOffset,N*3);
  const gu=pulseBalance.stations[i][2],city=area('서울 전체'),district=gu&&area(gu);
  for(let t=0;t<N-1;t++){
    const start=a[t],end=a[t+1];if(start===65535||end===65535)continue;
    const h=t%24,d=(Math.floor(t/24)+2)%7,w=+(d>=5),rent=a[t+N],ret=a[t+2*N],delta=end-start-ret+rent;
    if(Math.abs(delta)===1){
      removeUnit(cityRows[months[t]],2,delta);
      removeUnit(weekRows[d*24+h],3,delta);
    }else if(Math.abs(delta)>=2){
      stationHits[i][months[t]]++;
      if(delta>0)plus[t]+=delta;else minus[t]-=delta;
    }
    tally(days[d][h],start,end,rent,ret,delta);
    tally(city[w][h],start,end,rent,ret,delta,i,t);
    if(district)tally(district[w][h],start,end,rent,ret,delta,i,t);
  }
});
for(let k=0;k<Math.ceil(pulseAXCity.stations.length/pulseAXCity.shardSize);k++)require('../ax-enhanced/data/'+k+'.js');
assert.equal(seen,catalog.size);
const total=byArea['서울 전체'].flat().reduce((a,r)=>a.map((v,j)=>v+r[j]),blank());
console.log(total,Object.keys(byArea).length);
for(const [d,h,...reference] of weekRows){
  const r=days[d-1][h];assert.deepEqual([r[0],...r.slice(5)],reference);
}
// Include all recorded trades separately, without mixing them into matched stock intervals.
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const overview=JSON.parse(html.split('id="overviewData">')[1].split('</script>')[0]);
for(const [name,packed] of overview.areas){
  const b=z.gunzipSync(Buffer.from(packed,'base64'));
  assert.equal(b.length,N*17*4);
  const hours=new Uint32Array(b.buffer,b.byteOffset,N*17);
  for(let t=0;t<N;t++){
    const row=byArea[name][+((Math.floor(t/24)+2)%7>=5)][t%24];
    row[13]=(row[13]||0)+hours[17*t+4];
    row[14]=(row[14]||0)+hours[17*t+5];
  }
}
for(const [index,value] of [[13,37372654],[14,37372267]])
  assert.equal(byArea['서울 전체'].flat().reduce((n,r)=>n+r[index],0),value);
const balance={valid:total[0],changed:total[5],plus:total[8],minus:total[9],
  paired:plus.reduce((n,x,t)=>n+Math.min(x,minus[t]),0)};
assert.deepEqual(balance,{valid:24165567,changed:512142,plus:2020809,minus:1813348,paired:1607434});
assert.equal(stationHits.flat().reduce((a,b)=>a+b),total[5]);
assert.equal(cityRows.reduce((a,r)=>a+r[2],0),total[5]);
const summary={city:cityRows,week:weekRows,stationHits,balance};
fs.writeFileSync(__dirname+'/hourly-data.js','window.pulseHourly='+JSON.stringify(byArea)+';\nwindow.truckHourly='+JSON.stringify(summary)+';\n');
