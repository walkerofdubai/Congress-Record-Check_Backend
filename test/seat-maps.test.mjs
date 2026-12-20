// The home page's Map view of who takes the money (public/seats.js senateMap, houseMap): every seat on the map once,
// colored like the seating charts, each state's two senators on its two halves.
import test from 'node:test';
import assert from 'node:assert/strict';
import {senateMap,houseMap,shapeStats,SMALL_STATES,METROS,STATE_NAMES,SEAT_COLORS} from '../public/seats.js';
import geo from '../public/us-states.json' with {type:'json'};
import dist from '../public/us-districts.json' with {type:'json'};
import houseSeats from '../public/house-seats.json' with {type:'json'};

const fills=svg=>[...svg.matchAll(/<a href="#([^"]+)"[^>]*>[^<]*<(?:path|rect)[^>]*fill="([^"]+)"/g)].map(m=>[m[1],m[2]]);

test('seat maps: a square path\'s box and centroid',()=>{
  const s=shapeStats('M0,0L10,0L10,10L0,10Z');
  assert.deepEqual([s.x0,s.y0,s.x1,s.y1,s.cx,s.cy],[0,0,10,10,5,5]);
  const two=shapeStats('M0,0L10,0L10,10L0,10ZM20,0L22,0L22,2L20,2Z');assert.ok(two.cx>5&&two.cx<6,'weighted by area');
});

test('seat maps: Senate, each state split into its two seats, Democrats on the left half',()=>{
  const list=[{id:'a',name:'Ann A',party:'R',state:'MI'},{id:'b',name:'Bo B',party:'D',state:'MI'},{id:'c',name:'Cy C',party:'I',state:'VT'},{id:'d',name:'Di D',party:'D',state:'VT'}];
  const statusOf=m=>({a:'took',b:'none',c:'waiting',d:'took'})[m.id];
  const svg=senateMap(geo,list,{statusOf});
  assert.match(svg,/<a href="#b"[^>]*><path d="[^"]+" clip-path="url\(#sl-MI\)" fill="transparent"/,'the Democrat on the left half');
  assert.match(svg,new RegExp(`<a href="#a"[^>]*><path d="[^"]+" clip-path="url\\(#sr-MI\\)" fill="${SEAT_COLORS.took}"`),'the Republican on the right half');
  assert.match(svg,/<a href="#d"[^>]*><path d="[^"]+" clip-path="url\(#sl-VT\)"/,'a Democrat left of an independent');
  assert.match(svg,/<title>Cy C \(I-VT\): not read yet<\/title>/,'not read is not none');
  // VT is small, so it has its boxes too; a state with no senators in the list shows two vacant halves.
  assert.equal(fills(svg).filter(([id])=>id==='c').length,2,'on the map and in the box');
  assert.match(svg,/OH: vacant seat/);
  assert.ok(SMALL_STATES.every(st=>svg.includes(`>${st}</text>`)));
  assert.match(svg,/District of Columbia: no senators/);
});

test('seat maps: House, every district once, with its member, the not-called ones striped',()=>{
  const seats=houseSeats.seats,list=Object.entries(seats).filter(([,x])=>x.id).map(([k,x])=>({id:x.id,name:x.name,party:x.party,state:k.split('-')[0]}));
  const svg=houseMap(dist,geo,list,seats,{statusOf:m=>m.party==='D'?'took':'none'});
  const f=fills(svg),pend=Object.values(seats).filter(x=>x.pending).length;
  assert.equal(f.length+pend,435);
  assert.equal((svg.match(/url\(#seat-pend\)"/g)||[]).length,pend);
  assert.ok(f.every(([id,c])=>c===(list.find(m=>m.id===id).party==='D'?SEAT_COLORS.took:SEAT_COLORS.none)));
  assert.match(svg,/viewBox="0 0 975 610"/);
});

test('seat maps: zoom to a state or a city, the rest faded',()=>{
  const svg=houseMap(dist,geo,[],houseSeats.seats,{statusOf:()=>'none',zoom:'nyc'});
  assert.doesNotMatch(svg,/viewBox="0 0 975 610"/);
  const [,,w]=/viewBox="([\d.]+) ([\d.]+) ([\d.]+)/.exec(svg).slice(1).map(Number);assert.ok(w<40,'a few pixels of the US map');
  assert.ok(Object.values(METROS).every(([,ks])=>ks.every(k=>dist.districts[k])),'every city district exists');
  assert.match(houseMap(dist,geo,[],houseSeats.seats,{statusOf:()=>'none',zoom:'IL'}),/class="seat-dim"/);
  assert.equal(Object.keys(STATE_NAMES).length,50);
});

test('how much: round bands, the most always darkest, none and not read kept apart',async()=>{
  const {amountBreaks,shadeOf,amountBar,AMOUNT_SHADES,money,seatChart}=await import('../public/seats.js');
  assert.deepEqual(amountBreaks([]),[]);
  const v=Array.from({length:600},(_,i)=>(i+1)*1000);
  const b=amountBreaks(v);
  assert.ok(b.every((x,i)=>i===0||x>b[i-1]),'rising');
  assert.ok(b.every(x=>/^[125]0*$/.test(String(x))),'round numbers');
  assert.equal(shadeOf(1,b),AMOUNT_SHADES[0]);assert.equal(shadeOf(600000,b),AMOUNT_SHADES[AMOUNT_SHADES.length-1]);
  assert.equal(shadeOf(1,[]),AMOUNT_SHADES[3],'one band, a middle shade');
  assert.equal(money(1874280),'$1.9M');assert.equal(money(20000),'$20K');assert.equal(money(500),'$500');
  const bar=amountBar([20000,100000],1874280);
  assert.ok(bar.indexOf('$100K–$1.9M')<bar.indexOf('Under $20K'),'most on top');
  // The seats who took, by amount toward the middle; none stays white, not read gray, an unknown amount striped.
  const list=[{id:'a',party:'D',state:'NY',name:'A'},{id:'b',party:'D',state:'NY',name:'B'},{id:'c',party:'D',state:'NY',name:'C'},{id:'d',party:'D',state:'NY',name:'D'},{id:'e',party:'D',state:'NY',name:'E'}];
  const st={a:'took',b:'took',c:'none',d:'waiting',e:'took'},amt={a:900000,b:1000,e:null};
  const fillOf=(m,s)=>s!=='took'?null:amt[m.id]>0?shadeOf(amt[m.id],[20000]):'url(#seat-unk)';
  const {svg}=seatChart(list,{total:5,rows:1,r0:40,r1:40,dot:4,label:'T',statusOf:m=>st[m.id],fillOf,amountOf:m=>amt[m.id]});
  const order=[...svg.matchAll(/href="#(\w)"/g)].map(m=>m[1]);
  assert.ok(order.indexOf('b')<order.indexOf('a'),'less on the outside, more toward the middle');
  assert.match(svg,/fill="transparent"><title>C/);assert.match(svg,/fill="#3b4452"><title>D/);
  assert.match(svg,/fill="url\(#seat-unk\)"><title>E[^<]*amount not read yet/);
  assert.match(svg,/<title>A[^<]*\$900,000/);
});

test('hover card: name, party letter and the amount; not read is not $0',async()=>{
  const {tipAttrs}=await import('../public/seats.js');
  const m={name:'Brett Guthrie',party:'R'};
  assert.equal(tipAttrs(m,'took',()=>1874280),' data-tip-name="Brett Guthrie" data-tip-party="R" data-tip-amt="$1,874,280"');
  assert.match(tipAttrs(m,'none',()=>0),/data-tip-amt="\$0"/);
  assert.match(tipAttrs(m,'waiting',()=>null),/data-tip-amt="Not read yet"/);
  assert.match(tipAttrs(m,'took',()=>null),/data-tip-amt="Took some; amount not read yet"/);
  const svg=houseMap(dist,geo,[],houseSeats.seats,{statusOf:()=>'none'});
  assert.match(svg,/<g data-tip-name="AK at large" data-tip-party="" data-tip-amt="Not called yet">/);
});

test('seats: read, but no PAC check of any kind under their IDs, is not read yet, not none',async()=>{
  const fs=await import('node:fs');
  const app=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
  assert.match(app,/const noChecksAtAll=\(cp,id\)=>!!cp\?\.people\?\.\[id\]&&!!cp\.kinds&&!cp\.kinds\[id\];/);
  assert.match(app,/return noChecksAtAll\(window\.CORP_PACS,m\.id\)\?'waiting':corporateStatus\(e\)/);
  assert.match(app,/if\(noChecksAtAll\(cp,m\.id\)\)return 'waiting';/);
  assert.match(app,/if\(!cp\?\.people\?\.\[m\.id\]\|\|noChecksAtAll\(cp,m\.id\)\)return null;/);
  const cp=JSON.parse(fs.readFileSync(new URL('../public/corporate-pacs.json',import.meta.url),'utf8'));
  if(cp.people.castor&&!cp.kinds.castor)assert.deepEqual(cp.people.castor,[0,0],'until the next run, Castor reads as no checks at all');
});
