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
  if(!delta)return;
  r[5]++;r[delta>0?6:7]++;r[delta>0?8:9]+=Math.abs(delta);
  if(Math.abs(delta)>=5)r[10]++;
  if(Math.abs(delta)>=10)r[11]++;
  if(i!=null&&(!r[12]||Math.abs(delta)>Math.abs(r[12][6])))r[12]=[i,t,start,rent,ret,end,delta];
}
const catalog=new Map(pulseBalance.stations.map((s,i)=>[s[0],i]));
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
    tally(days[d][h],start,end,rent,ret,delta);
    tally(city[w][h],start,end,rent,ret,delta,i,t);
    if(district)tally(district[w][h],start,end,rent,ret,delta,i,t);
  }
});
for(let k=0;k<Math.ceil(pulseAXCity.stations.length/pulseAXCity.shardSize);k++)require('../ax-enhanced/data/'+k+'.js');
assert.equal(seen,catalog.size);
const total=byArea['서울 전체'].flat().reduce((a,r)=>a.map((v,j)=>v+r[j]),blank());
console.log(total,Object.keys(byArea).length);
for(const [d,h,...reference] of pulseBalance.week){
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
fs.writeFileSync(__dirname+'/hourly-data.js','window.pulseHourly='+JSON.stringify(byArea)+';\n');
