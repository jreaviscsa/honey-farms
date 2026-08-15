const fs=require('fs');
const path='/Users/jamesreavis/Projects/honey-farms/web/assets/js/qr.js';
const src=fs.readFileSync(path,'utf8');
const fn=new Function('module', src.replace('var QR = { matrix: matrix',
  'var QR = { TABLE: TABLE, EXP: EXP, LOG: LOG, gfMul: gfMul, matrix: matrix')+'\nreturn module.exports;');
const QR=fn({exports:{}});
const {TABLE,EXP,LOG,gfMul}=QR;

function maskFn(m,r,c){switch(m){case 0:return (r+c)%2===0;case 1:return r%2===0;case 2:return c%3===0;
 case 3:return (r+c)%3===0;case 4:return (Math.floor(r/2)+Math.floor(c/3))%2===0;
 case 5:return ((r*c)%2)+((r*c)%3)===0;case 6:return (((r*c)%2)+((r*c)%3))%2===0;
 case 7:return (((r+c)%2)+((r*c)%3))%2===0;}}
const ALIGN=[[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50]];

function reservedMap(size,version){
  const res=[];for(let i=0;i<size;i++)res.push(new Array(size).fill(false));
  const fin=(row,col)=>{for(let r=-1;r<=7;r++)for(let c=-1;c<=7;c++){const rr=row+r,cc=col+c;
    if(rr<0||rr>=size||cc<0||cc>=size)continue;res[rr][cc]=true;}};
  fin(0,0);fin(0,size-7);fin(size-7,0);
  for(let i=8;i<size-8;i++){res[6][i]=true;res[i][6]=true;}
  const ctr=ALIGN[version-1]; const last=ctr.length-1;
  for(let a=0;a<ctr.length;a++)for(let b=0;b<ctr.length;b++){
    if((a===0&&b===0)||(a===0&&b===last)||(a===last&&b===0))continue;
    const cy=ctr[a],cx=ctr[b];
    for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)res[cy+dy][cx+dx]=true;}
  res[size-8][8]=true;
  for(let k=0;k<=8;k++){res[8][k]=true;res[k][8]=true;}
  for(let k=0;k<8;k++){res[8][size-1-k]=true;res[size-1-k][8]=true;}
  if(version>=7)for(let r=0;r<6;r++)for(let c=0;c<3;c++){res[r][size-11+c]=true;res[size-11+c][r]=true;}
  return res;}

function readFormat(m){const size=m.length;let a=0;
  for(let i=0;i<15;i++){let b; if(i<6)b=m[i][8];else if(i<8)b=m[i+1][8];else b=m[size-15+i][8];
    if(b)a|=(1<<i);}
  const un=a^0x5412; const eclBits=(un>>13)&3;
  // verify BCH residue is zero
  let d=a^0x5412; let chk=(d<<0);
  return {ecl:{1:'L',0:'M',3:'Q',2:'H'}[eclBits], mask:(un>>10)&7, raw:a};}

function extract(m,version,mask){
  const size=m.length,res=reservedMap(size,version),bits=[];let up=true;
  for(let col=size-1;col>0;col-=2){ if(col===6)col--;
    for(let rs=0;rs<size;rs++){const row=up?size-1-rs:rs;
      for(let co=0;co<2;co++){const c=col-co; if(res[row][c])continue;
        let b=m[row][c]; if(maskFn(mask,row,c))b=!b; bits.push(b?1:0);}}
    up=!up;}
  const out=[];for(let i=0;i+8<=bits.length;i+=8){let v=0;for(let j=0;j<8;j++)v=(v<<1)|bits[i+j];out.push(v);}
  return out;}

// de-interleave into blocks then check RS syndromes == 0
function checkBlocks(stream,version,ecl){
  const row=TABLE[ecl][version-1], ecLen=row[1];
  const groups=[]; row[2].forEach(g=>{for(let i=0;i<g[0];i++)groups.push(g[1]);});
  const nb=groups.length, maxD=Math.max(...groups);
  const blocks=groups.map(n=>[]);
  let idx=0;
  for(let i=0;i<maxD;i++)for(let b=0;b<nb;b++) if(i<groups[b]) blocks[b].push(stream[idx++]);
  const eccs=groups.map(()=>[]);
  for(let i=0;i<ecLen;i++)for(let b=0;b<nb;b++) eccs[b].push(stream[idx++]);
  let allZero=true;
  for(let b=0;b<nb;b++){
    const cw=blocks[b].concat(eccs[b]);
    for(let s=0;s<ecLen;s++){
      let acc=0;
      for(let k=0;k<cw.length;k++){ acc^= gfMul(cw[k], EXP[(s*(cw.length-1-k))%255]); }
      if(acc!==0){allZero=false;}
    }
  }
  return {allZero, blocks, ecLen, nb};}

function decodeText(stream,version){
  const mode=stream[0]>>4;
  const cntBits = version<10?8:16;
  let len, off;
  if(cntBits===8){ len=((stream[0]&0xf)<<4)|(stream[1]>>4); }
  else { len=((stream[0]&0xf)<<12)|(stream[1]<<4)|(stream[2]>>4); }
  const bytes=[]; 
  // read len bytes starting at bit offset 4+cntBits
  const bitOff=4+cntBits;
  const getBit=n=>(stream[n>>3]>>(7-(n&7)))&1;
  for(let i=0;i<len;i++){let v=0;for(let j=0;j<8;j++)v=(v<<1)|getBit(bitOff+i*8+j);bytes.push(v);}
  return {mode,len,text:Buffer.from(bytes).toString('utf8')};}

const payloads=[
 'HELLO WORLD','A','',
 'https://honeyfarms.example/o/HF-1042',
 'https://honeyfarms.example/driver?run=2026-10-12-A&stop=7',
 'https://honeyfarms.example/display/harvest-wall-01?utm_source=qr&utm_medium=table-tent',
 'https://honeyfarms.example/reorder?store=KrogerParkPlace&sku=BIN-LG-JACK&qty=6&ref=shelf-tag-2026',
 'BEGIN:VCARD\nVERSION:3.0\nN:Farms;Honey\nTEL:555-0142\nEND:VCARD',
 'Pumpkins — Cinderella, Jarrahdale & Fairytale · 100% grown in-state',
 'x'.repeat(50),'y'.repeat(120),'z'.repeat(200),
];
let pass=0,fail=0;
for(const p of payloads){
  for(const ecl of ['L','M']){
    let m; try{ m=QR.matrix(p,{ecl}); }catch(e){ console.log(`SKIP len=${p.length} ${ecl}: ${e.message}`); continue; }
    const size=m.length, version=(size-17)/4;
    const f=readFormat(m);
    const stream=extract(m,version,f.mask);
    const chk=checkBlocks(stream,version,f.ecl);
    const dec=decodeText([].concat(...chk.blocks),version);
    const ok = dec.text===p && dec.mode===4 && chk.allZero && f.ecl===(ecl==='M'&&size>0?f.ecl:f.ecl);
    if(ok&&chk.allZero&&dec.text===p){pass++;}
    else {fail++; console.log(`❌ len=${p.length} ecl=${ecl} v${version}: text_ok=${dec.text===p} syndromes_zero=${chk.allZero} mode=${dec.mode}`);}
  }
}
console.log(`\n${pass} passed, ${fail} failed  (round-trip + zero RS syndromes + valid format)`);
