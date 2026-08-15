const R=require('/Users/jamesreavis/Projects/honey-farms/web/assets/js/route.js');
const depot={lat:39.9612,lng:-82.9988};
const acc=[
 ['A-101','Harvest Market — Clintonville',40.0430,-83.0180,'06:00','11:00',45,6,1900],
 ['A-102','Buckeye Fresh — Grandview',39.9797,-83.0410,'05:30','10:00',40,5,1600],
 ['A-103','Olentangy Grocer',40.1046,-83.0209,'07:00','12:00',35,4,1200],
 ['A-104','Scioto Provision Co.',39.9145,-83.1290,'06:00','09:30',50,8,2400],
 ['A-105','Easton Corner Market',40.0500,-82.9150,'08:00','13:00',30,2,400],
 ['A-109','Dublin Larder',40.0992,-83.1141,'06:00','10:00',45,5,1500],
];
const t=s=>{const p=s.split(':');return +p[0]*60+ +p[1];};
const stops=acc.map(a=>({id:a[0],label:a[1],lat:a[2],lng:a[3],openMin:t(a[4]),closeMin:t(a[5]),serviceMin:a[6],bins:a[7],weight:a[8]}));
const truck={name:'Big truck',binCap:26,lbCap:12000};
const t0=Date.now?0:0;
const res=R.plan({depot,stops,truck,startMin:t('05:45')});
console.log('trips:',res.trips.length,'| total miles:',res.totalMiles.toFixed(1));
res.trips.forEach(tr=>{
  console.log(`\nTrip ${tr.index}: ${tr.miles.toFixed(1)} mi, ${tr.bins} bins, ${tr.weight} lb, back at ${R.fmtClock(tr.endMin)}`);
  console.log(`  saved vs entry-order: ${tr.savedMiles.toFixed(1)} mi / ${Math.round(tr.savedMin)} min`);
  tr.stops.forEach(s=>console.log(`   ${s.seq}. ${R.fmtClock(s.arrive)}  ${s.stop.label.padEnd(34)} win ${R.fmtClock(s.stop.openMin)}-${R.fmtClock(s.stop.closeMin)} ${s.late>0?'⚠ LATE '+Math.round(s.late)+'m':''}${s.wait>0?' (wait '+Math.round(s.wait)+'m)':''}`));
});
console.log('\nwarnings:',res.warnings.length?res.warnings:'none');

// capacity split test
console.log('\n--- small truck (6 bins) forces multiple trips ---');
const r2=R.plan({depot,stops,truck:{name:'Pickup',binCap:6,lbCap:3000},startMin:t('05:45')});
console.log('trips:',r2.trips.length,'total miles:',r2.totalMiles.toFixed(1));
r2.trips.forEach(tr=>console.log(`  trip ${tr.index}: ${tr.stops.length} stops, ${tr.bins} bins, ${tr.weight} lb, ${R.fmtClock(tr.startMin)}→${R.fmtClock(tr.endMin)}`));
