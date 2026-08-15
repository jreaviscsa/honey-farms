const R=require('/Users/jamesreavis/Projects/honey-farms/web/assets/js/route.js');
let seed=12345; const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff;};
let fails=0, improvedCount=0, totalImprove=0, runs=300;
for(let it=0;it<runs;it++){
  const n=2+Math.floor(rnd()*11);
  const depot={lat:39.96,lng:-82.99};
  const stops=[];
  for(let i=0;i<n;i++){
    const open=Math.floor(5*60+rnd()*180), close=open+60+Math.floor(rnd()*300);
    stops.push({id:'S'+i,label:'Stop '+i,lat:39.85+rnd()*0.35,lng:-83.20+rnd()*0.35,
      openMin:open,closeMin:close,serviceMin:20+Math.floor(rnd()*35),
      bins:1+Math.floor(rnd()*9),weight:200+Math.floor(rnd()*2200)});
  }
  const truck={name:'T',binCap:26,lbCap:12000};
  let res;
  try{ res=R.plan({depot,stops,truck,startMin:5*60+45}); }
  catch(e){ console.log('THREW at iter',it,e.message); fails++; continue; }
  // every stop exactly once
  const seen=new Map();
  res.trips.forEach(t=>t.stops.forEach(s=>seen.set(s.stop.id,(seen.get(s.stop.id)||0)+1)));
  if(seen.size!==n || [...seen.values()].some(v=>v!==1)){
    console.log(`iter ${it}: STOP COUNT BUG n=${n} seen=${seen.size} dupes=${[...seen.values()].filter(v=>v!==1).length}`); fails++;
  }
  // capacity respected (unless a single stop is oversized)
  res.trips.forEach(t=>{
    if(t.bins>truck.binCap && t.stops.length>1){ console.log(`iter ${it}: CAPACITY BUG trip bins=${t.bins}`); fails++; }
    if(t.weight>truck.lbCap && t.stops.length>1){ console.log(`iter ${it}: WEIGHT BUG ${t.weight}`); fails++; }
  });
  // times monotonic within a trip
  res.trips.forEach(t=>{ for(let i=1;i<t.stops.length;i++)
    if(t.stops[i].arrive < t.stops[i-1].depart-1e-6){ console.log(`iter ${it}: TIME ORDER BUG`); fails++; } });
  const saved=res.trips.reduce((a,t)=>a+t.savedMiles,0);
  if(saved>0.01){improvedCount++; totalImprove+=saved;}
}
console.log(`\n${runs} randomized scenarios (2-12 stops), ${fails} failures`);
console.log(`optimiser beat entry-order in ${improvedCount} cases, avg saving ${(totalImprove/Math.max(1,improvedCount)).toFixed(1)} mi`);
