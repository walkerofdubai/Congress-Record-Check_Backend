// The House and the Senate as seating charts on the home page: Democrats on the left, Republicans on the right,
// independents between them, each seat a dot colored by whether the member's campaign took corporate PAC money this
// cycle (public/corporate-pacs.json, from scripts/build-corporate-pacs.mjs): rose took some, blank (an empty ring) took none, gray not
// read yet; a vacant seat is a hollow ring. A seat whose member lost in 2026 and was taken off the site (they serve until
// Jan. 3, 2027) is a small gray dot in their party's place, without a name or a link. A seat whose 2026 race isn't
// called yet (pending) is a dashed ring between the parties. Within each party the dots are
// grouped by color, so each side's share shows as wedges. Each dot links to the member's profile, with their name and
// status on hover.

export const SEAT_COLORS={took:'#B94B70',none:'transparent',waiting:'#3b4452',lost:'#8b95a5'};
// The House's delegates and resident commissioner (no floor vote), left off its 435 seats.
export const TERRITORIES=new Set(['DC','PR','GU','VI','AS','MP']);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// A member's status from their corporate-pacs.json entry ([corporate PAC dollars, corporate PACs]): null when their
// campaign hasn't been read.
export const corporateStatus=entry=>Array.isArray(entry)?(Number(entry[0])>0?'took':'none'):'waiting';

// Seat positions for n seats in rows of arcs between radii r0 and r1: each row gets seats in proportion to its length,
// and every seat is put in order of its angle from the left, so a run of seats fills a wedge. x and y are from the
// center of the bottom edge (y up is negative).
export function seatLayout(n,rows,r0,r1){
  const radii=Array.from({length:rows},(_,i)=>rows===1?r1:r0+(r1-r0)*i/(rows-1)),sum=radii.reduce((a,b)=>a+b,0);
  const per=radii.map(r=>Math.round(n*r/sum));
  for(let diff=n-per.reduce((a,b)=>a+b,0),i=rows-1;diff!==0;i=(i-1+rows)%rows){const s=Math.sign(diff);if(per[i]+s>=1){per[i]+=s;diff-=s;}}
  const out=[];
  radii.forEach((r,i)=>{const k=per[i];for(let j=0;j<k;j++){const a=Math.PI-(k===1?Math.PI/2:Math.PI*j/(k-1));out.push({r,a,x:r*Math.cos(a),y:-r*Math.sin(a)});}});
  return out.sort((p,q)=>q.a-p.a||p.r-q.r);
}

// The seats in order, left to right: Democrats (none, took, not read, lost in 2026), independents, the vacant seats,
// Republicans (lost in 2026, not read, took, none). total: the chamber's seats; members past it are left off. lost: the
// seats of members taken off the site who still hold them ({state, district, party, until}, from house.json and
// senate.json lostSeats).
const statusIn=statusOf=>m=>m.lost?'lost':m.pending?'pending':statusOf(m);
// pending: the seats whose 2026 race isn't called yet ({seat, why}), between the parties with the vacant seats.
export function seatOrder(list,total,statusOf,lost=[],pending=[],amountOf=null){
  const st=statusIn(statusOf),all=[...list,...lost.map(s=>({...s,lost:true}))],wait=pending.map(p=>({...p,pending:true}));
  // With amounts, the seats who took are in order of how much, the most toward the middle.
  const amt=m=>amountOf?.(m)??-1;
  const by=(party,order)=>order.flatMap(s=>{const g=all.filter(m=>m.party===party&&st(m)===s);return amountOf&&s==='took'?g.sort((a,b)=>party==='R'?amt(b)-amt(a):amt(a)-amt(b)):g;});
  const D=by('D',['none','took','waiting','lost']),I=by('I',['none','took','waiting','lost']),R=by('R',['lost','waiting','took','none']);
  const others=all.filter(m=>!['D','I','R'].includes(m.party));
  const seated=[...D,...I,...others,...wait].concat(Array(Math.max(0,total-all.length-wait.length)).fill(null),R);
  return seated.slice(0,total);
}
// A lost seat's place, as on the race pages: "PA-10", or the state for a Senate seat.
const placeOf=s=>s.district!=null?`${s.state}-${Number(s.district)||'AL'}`:s.state;
const PARTY_NAME={D:'Democratic',R:'Republican',I:'Independent'};
const MONTHS=['Jan.','Feb.','March','April','May','June','July','Aug.','Sept.','Oct.','Nov.','Dec.'];
const day=d=>{const [y,m,dd]=String(d).split('-').map(Number);return `${MONTHS[m-1]} ${dd}, ${y}`;};
// until: the end of their term, or null when it isn't a regular one (an appointed senator serves until the special
// election's winner is sworn in).
const serves=s=>s.until?`serves until ${day(s.until)}`:'serves until the winner takes office';

// One chamber's chart: the SVG, the counts by status (and vacant seats), and the counts by party. says: what each
// status means on hover.
const SAYS={took:'took corporate PAC money this cycle',none:'took no corporate PAC money this cycle',waiting:'not read yet'};
export function seatChart(list,{total,rows,r0,r1,dot,label,statusOf,says=SAYS,lost=[],pending=[],fillOf=null,amountOf=null,amountFor=null,tipOpts={}}){
  const status=statusIn(statusOf),order=seatOrder(list,total,statusOf,lost,pending,amountOf),pos=seatLayout(total,rows,r0,r1),W=Math.ceil(r1*2+dot*2+4),H=Math.ceil(r1+dot+4),cx=W/2,cy=r1+dot+2;
  const say={...SAYS,...says};
  const dots=pos.map((p,i)=>{const m=order[i],x=(cx+p.x).toFixed(1),y=(cy+p.y).toFixed(1);
    if(!m)return `<circle cx="${x}" cy="${y}" r="${(dot-0.8).toFixed(1)}" fill="none" stroke="#8b95a5" stroke-width="1.2"><title>Vacant seat</title></circle>`;
    if(m.pending)return `<circle cx="${x}" cy="${y}" r="${(dot-0.8).toFixed(1)}" fill="none" stroke="#c9d1dc" stroke-width="1.2" stroke-dasharray="2 1.6"><title>${esc(m.seat)}: not called yet (${esc(m.why)})</title></circle>`;
    if(m.lost)return `<circle cx="${x}" cy="${y}" r="${(dot*0.55).toFixed(1)}" fill="${SEAT_COLORS.lost}"><title>${esc(PARTY_NAME[m.party]||'A')} seat (${esc(placeOf(m))}): its member lost in 2026 and ${serves(m)}</title></circle>`;
    const st=statusOf(m);
    return `<a href="#${esc(m.id)}" tabindex="-1"${tipAttrs(m,st,amountFor,tipOpts)}><circle cx="${x}" cy="${y}" r="${dot}" fill="${fillOf?.(m,st)||SEAT_COLORS[st]}"><title>${esc(m.name)} (${esc(m.party)}-${esc(m.state)})${m.newly?', newly elected':''}: ${say[st]}${dollars(amountOf,m,st)}</title></circle></a>`;}).join('');
  // A dashed line where the Democrats' side ends and the Republicans' begins.
  const k=order.findIndex(m=>m&&m.party==='R'),mid=k>0?(pos[k-1].a+pos[k].a)/2:null;
  const split=mid==null?'':`<path d="M${(cx+(r0-10)*Math.cos(mid)).toFixed(1)} ${(cy-(r0-10)*Math.sin(mid)).toFixed(1)}L${(cx+(r1+dot+1)*Math.cos(mid)).toFixed(1)} ${(cy-(r1+dot+1)*Math.sin(mid)).toFixed(1)}" stroke="#c9d1dc" stroke-width="1.4" stroke-dasharray="3 3"/>`;
  const seated=order.filter(Boolean),n=st=>seated.filter(m=>status(m)===st).length;
  const counts={took:n('took'),none:n('none'),waiting:n('waiting'),vacant:order.length-seated.length,...(lost.length?{lost:n('lost')}:{}),...(pending.length?{pending:n('pending')}:{})};
  const parties=['D','I','R'].map(p=>[p,seated.filter(m=>m.party===p).length]).filter(x=>x[1]);
  const svg=`<svg class="seats-svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true" focusable="false">${fillOf?HATCH_DEF:''}${dots}${split}
    <text x="${cx}" y="${(cy-6).toFixed(1)}" text-anchor="middle" font-family="ui-monospace,Menlo,Consolas,monospace" font-weight="700" font-size="${Math.round(r0*0.62)}" fill="#eef2f7">${total}</text></svg>`;
  return {svg,counts,parties,label};
}

// The share of the chamber's members who took it, for the title: of everyone when everyone has been read ("43%"),
// else of those read so far, saying how many ("88% of 16 read"); nothing when no one has been. Vacant seats don't count.
export function tookShare(c){
  const read=(c?.took||0)+(c?.none||0);if(!read)return '';
  const p=c.took/read*100,pct=c.took>0&&p<0.5?'<1%':Math.round(p)+'%';
  return c.waiting?`${pct} of ${read} read`:pct;
}

// ---------- Map view (since Dec. 10, 2026) ----------
// The same seats on maps: the Senate on the state map (public/us-states.json), each state split down its middle into its
// two seats, and the House on the district map (public/us-districts.json, the Census Bureau's lines for the 2026
// elections). Both are Albers USA, 975x610. Small Northeastern states get a pair of boxes in the Atlantic, so each seat is big enough to click.
// The bounding box and area centroid of an SVG path of M/L/Z commands (absolute, as the shape files are drawn).
export function shapeStats(d){
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity,A=0,CX=0,CY=0;
  for(const ring of String(d).split('M').filter(Boolean)){
    const pts=ring.replace(/Z/g,'').split('L').map(p=>p.split(',').map(Number));
    let a=0,cx=0,cy=0;
    for(let i=0;i<pts.length;i++){const [xa,ya]=pts[i],[xb,yb]=pts[(i+1)%pts.length],c=xa*yb-xb*ya;a+=c;cx+=(xa+xb)*c;cy+=(ya+yb)*c;
      if(xa<x0)x0=xa;if(xa>x1)x1=xa;if(ya<y0)y0=ya;if(ya>y1)y1=ya;}
    A+=a/2;CX+=cx/6;CY+=cy/6;
  }
  return {x0,y0,x1,y1,cx:A?CX/A:(x0+x1)/2,cy:A?CY/A:(y0+y1)/2};
}
const SIDE={D:0,I:1,R:2};
export const STATE_NAMES={AL:'Alabama',AK:'Alaska',AZ:'Arizona',AR:'Arkansas',CA:'California',CO:'Colorado',CT:'Connecticut',DE:'Delaware',FL:'Florida',GA:'Georgia',HI:'Hawaii',ID:'Idaho',IL:'Illinois',IN:'Indiana',IA:'Iowa',KS:'Kansas',KY:'Kentucky',LA:'Louisiana',ME:'Maine',MD:'Maryland',MA:'Massachusetts',MI:'Michigan',MN:'Minnesota',MS:'Mississippi',MO:'Missouri',MT:'Montana',NE:'Nebraska',NV:'Nevada',NH:'New Hampshire',NJ:'New Jersey',NM:'New Mexico',NY:'New York',NC:'North Carolina',ND:'North Dakota',OH:'Ohio',OK:'Oklahoma',OR:'Oregon',PA:'Pennsylvania',RI:'Rhode Island',SC:'South Carolina',SD:'South Dakota',TN:'Tennessee',TX:'Texas',UT:'Utah',VT:'Vermont',VA:'Virginia',WA:'Washington',WV:'West Virginia',WI:'Wisconsin',WY:'Wyoming'};
export const SMALL_STATES=['VT','NH','MA','RI','CT','NJ','DE','MD'];
const HATCH='<pattern id="seat-unk" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="4" height="4" fill="#983554"/><line x1="0" y1="0" x2="0" y2="4" stroke="#14171c" stroke-width="1.5"/></pattern>';
const PEND_FILL='url(#seat-pend)';
const defs=`<defs>${HATCH}<pattern id="seat-pend" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="#2a303a"/><line x1="0" y1="0" x2="0" y2="5" stroke="#c9d1dc" stroke-width="1.6"/></pattern></defs>`;
// The hover card's facts on a seat (app.js shows them): name, party letter, and the amount (amountFor: dollars, or null
// when not on file). Unknown is not none: a member not read yet says so; $0 only for one read as taking none.
// cycle: the cycle the amount is for (say "2026"), so a $0 reads "$0 in 2026", not "$0 ever". careerFor(m): a line for the
// member's whole career from that group ("Career: $838K, 2018–2024"), or '' when not worked out.
export function tipAttrs(m,st,amountFor,{cycle='',careerFor=null,whenFor=null}={}){
  const when=whenFor?whenFor(m):cycle?` in ${cycle}`:'';
  const a=amountFor?.(m),amt=st==='waiting'?'Not read yet':st==='none'?`$0${when}`:a>0?`$${Math.round(a).toLocaleString('en-US')}${when}`:st==='took'?'Took some; amount not read yet':'';
  const career=st==='waiting'?'':careerFor?.(m)||'';
  return ` data-tip-name="${esc(m.name)}" data-tip-party="${esc(m.party||'')}" data-tip-amt="${esc(amt)}"${career?` data-tip-career="${esc(career)}"`:''}`;
}
function seatShape(m,statusOf,say,shape,where,fillOf=null,amountOf=null,amountFor=null,tipOpts={}){
  if(!m)return `<g class="seat-vacant">${shape('none','#8b95a5')}<title>${esc(where)}: vacant seat</title></g>`;
  if(m.pending)return `<g data-tip-name="${esc(where)}" data-tip-party="" data-tip-amt="Not called yet">${shape(PEND_FILL)}<title>${esc(where)}: not called yet (${esc(String(m.why||'').replace(/^Not called yet:?\s*/i,''))})</title></g>`;
  const st=statusOf(m);
  return `<a href="#${esc(m.id)}"${tipAttrs(m,st,amountFor,tipOpts)}>${shape(fillOf?.(m,st)||SEAT_COLORS[st])}<title>${esc(m.name)} (${esc(m.party)}-${esc(where)})${m.newly?', newly elected':''}: ${say[st]}${dollars(amountOf,m,st)}</title></a>`;
}
// The Senate map. list: the senators; each state's two seats, Democrats on the left half as in the seating chart.
export function senateMap(geo,list,{statusOf,says=SAYS,fillOf=null,amountOf=null,amountFor=null,tipOpts={}}){
  const say={...SAYS,...says},by={};
  for(const m of list)(by[m.state]=by[m.state]||[]).push(m);
  const order=st=>(by[st]||[]).slice().sort((a,b)=>(SIDE[a.party]??1)-(SIDE[b.party]??1)||String(a.name).localeCompare(b.name));
  let clips='',body='',lines='',boxes='';
  for(const [st,g] of Object.entries(geo.states)){
    if(st==='DC'){body+=`<path d="${g.d}" fill="#262b33"><title>District of Columbia: no senators</title></path>`;continue;}
    const s=shapeStats(g.d),two=order(st);
    clips+=`<clipPath id="sl-${st}"><rect x="${s.x0-1}" y="${s.y0-1}" width="${(s.cx-s.x0+1).toFixed(1)}" height="${(s.y1-s.y0+2).toFixed(1)}"/></clipPath><clipPath id="sr-${st}"><rect x="${s.cx.toFixed(1)}" y="${s.y0-1}" width="${(s.x1-s.cx+1).toFixed(1)}" height="${(s.y1-s.y0+2).toFixed(1)}"/></clipPath><clipPath id="sa-${st}"><path d="${g.d}"/></clipPath>`;
    [0,1].forEach(i=>{body+=seatShape(two[i],statusOf,say,(fill,stroke)=>`<path d="${g.d}" clip-path="url(#s${i?'r':'l'}-${st})" fill="${fill}"${stroke?` stroke="${stroke}" stroke-width="1"`:''}/>`,st,fillOf,amountOf,amountFor,tipOpts);});
    lines+=`<line x1="${s.cx.toFixed(1)}" y1="${s.y0}" x2="${s.cx.toFixed(1)}" y2="${s.y1}" clip-path="url(#sa-${st})"/>`;
  }
  // Boxes for the small states, two seats side by side.
  SMALL_STATES.forEach((st,i)=>{const y=292+i*29,two=order(st);
    boxes+=`<text x="903" y="${y+16}" class="seat-box-lab">${st}</text>`+[0,1].map(k=>seatShape(two[k],statusOf,say,(fill,stroke)=>`<rect x="${928+k*24}" y="${y}" width="22" height="22" rx="3" fill="${fill}"${stroke?` stroke="${stroke}"`:''}/>`,st,fillOf,amountOf,amountFor,tipOpts)).join('');});
  const outlines=Object.values(geo.states).map(g=>g.d).join('');
  return `<svg class="seats-map" viewBox="0 0 975 610" role="group" aria-label="Senate map">${defs}<defs>${clips}</defs>${body}<g class="seat-mid">${lines}</g><path class="seat-borders" d="${outlines}"/>${boxes}</svg>`;
}
// The House map: every district, colored by its member. seats: house-seats.json's seats ({"NY-10": {id, pending}}).
export const METROS={'nyc':['New York City area',['NY-3','NY-4','NY-5','NY-6','NY-7','NY-8','NY-9','NY-10','NY-11','NY-12','NY-13','NY-14','NY-15','NY-16','NJ-8','NJ-9','NJ-10','NJ-11']],
  'la':['Los Angeles area',['CA-23','CA-26','CA-27','CA-28','CA-29','CA-30','CA-31','CA-32','CA-34','CA-35','CA-36','CA-37','CA-38','CA-39','CA-40','CA-41','CA-42','CA-43','CA-44','CA-45','CA-46','CA-47']],
  'chi':['Chicago area',['IL-1','IL-2','IL-3','IL-4','IL-5','IL-6','IL-7','IL-8','IL-9','IL-10','IL-11','IL-14']]};
export function houseMap(dist,geo,list,seats,{statusOf,says=SAYS,zoom=null,fillOf=null,amountOf=null,amountFor=null,tipOpts={}}){
  const say={...SAYS,...says},byId=new Map(list.map(m=>[m.id,m]));
  const box=ds=>ds.map(d=>shapeStats(d)).reduce((a,b)=>({x0:Math.min(a.x0,b.x0),y0:Math.min(a.y0,b.y0),x1:Math.max(a.x1,b.x1),y1:Math.max(a.y1,b.y1)}));
  const inZoom=k=>!zoom||(METROS[zoom]?METROS[zoom][1].includes(k):k.startsWith(zoom+'-'));
  const body=Object.entries(dist.districts).map(([k,g])=>{const x=seats[k]||{},where=k.replace(/-0$/,' at large');
    const m=x.pending?{pending:true,why:x.pending}:byId.get(x.id)||(x.id?{id:x.id,name:x.name,party:x.party,state:k}:null);
    return seatShape(m,statusOf,say,(fill,stroke)=>`<path d="${g.d}" fill="${fill}"${stroke?` stroke="${stroke}"`:''} vector-effect="non-scaling-stroke"/>`,where,fillOf,amountOf,amountFor,tipOpts).replace(/^<(a|g)/,`<$1${inZoom(k)?'':' class="seat-dim"'}`);}).join('');
  const outlines=Object.values(geo.states).map(g=>g.d).join('');
  let vb='0 0 975 610';
  if(zoom&&(geo.states[zoom]||METROS[zoom])){const s=METROS[zoom]?box(METROS[zoom][1].map(k=>dist.districts[k].d)):shapeStats(geo.states[zoom].d),p=Math.max(s.x1-s.x0,s.y1-s.y0)*.08;vb=`${(s.x0-p).toFixed(1)} ${(s.y0-p).toFixed(1)} ${(s.x1-s.x0+2*p).toFixed(1)} ${(s.y1-s.y0+2*p).toFixed(1)}`;}
  return `<svg class="seats-map seats-house-map" viewBox="${vb}" role="group" aria-label="House map">${defs}<g class="seat-dists">${body}</g><path class="seat-borders" d="${outlines}" vector-effect="non-scaling-stroke"/></svg>`;
}

// ---------- How much ----------
// Amount views rise from light pink to red (the home page seat views; the Career Totals page keeps its mahogany). None stays blank and not read stays gray, so a small amount never
// looks like none. Took, with no amount on file (read from a full profile, not the FEC's bulk files): striped.
export const AMOUNT_SHADES=['#f1a8c2','#dc829d','#bd6178','#983554','#713040','#4b1d1d'];
export const AMOUNT_LOW=AMOUNT_SHADES[0],AMOUNT_HIGH=AMOUNT_SHADES.at(-1);
// The home page's seat charts and maps (Dec. 16, 2026, the owner's call): light pink for the least, red for the most.
// Dec. 18, 2026 (the owner's call): a slightly lighter pink and a deeper red, so each step reads a little darker than the one below.
export const SEAT_LOW='#f6bdd3',SEAT_HIGH='#66200f';
export function amountRange(values){
  const v=(values||[]).map(Number).filter(x=>Number.isFinite(x)&&x>0);
  return v.length?{min:Math.min(...v),max:Math.max(...v)}:null;
}
export function amountPosition(amount,range){
  const value=Number(amount);if(!Number.isFinite(value)||value<=0||!range)return 0;
  const min=Number(range.min),max=Number(range.max);
  if(!(max>min))return .5;
  if(!(min>0))return Math.max(0,Math.min(1,value/max));
  // Log spacing keeps smaller contributions legible when one unusually large total sets the maximum.
  return Math.max(0,Math.min(1,Math.log(value/min)/Math.log(max/min)));
}
export function amountColor(amount,range,high=AMOUNT_HIGH){
  const brown=Math.round(amountPosition(amount,range)*100);
  return `color-mix(in oklab, ${AMOUNT_LOW} ${100-brown}%, ${high})`;
}
export const amountInk=(amount,range)=>amountPosition(amount,range)>=.5?'#fff8fa':'#1a0710';
const nice=x=>{if(x<=0)return 0;const p=10**Math.floor(Math.log10(x)),f=x/p;return (f<1.5?1:f<3.5?2:f<7.5?5:10)*p;};
// Kept for discrete callers; the homepage maps and rankings use the continuous scale above.
export function amountBreaks(values){
  const v=values.filter(x=>x>0).sort((a,b)=>a-b);if(!v.length)return [];
  const out=[];for(let i=1;i<AMOUNT_SHADES.length;i++){const b=nice(v[Math.floor(i*v.length/AMOUNT_SHADES.length)]);if(!out.length||b>out[out.length-1])out.push(b);}
  return out;
}
// n bands use n of the shades, spread from lightest to darkest, so the most is always the darkest.
const shades=n=>n<2?[AMOUNT_SHADES[3]]:Array.from({length:n},(_,i)=>AMOUNT_SHADES[Math.round(i*(AMOUNT_SHADES.length-1)/(n-1))]);
export const shadeOf=(amount,breaks)=>shades(breaks.length+1)[breaks.filter(b=>amount>=b).length];
export const money=n=>n>=1e6?`$${(n/1e6).toFixed(1).replace(/\.0$/,'')}M`:n>=1e3?`$${Math.round(n/1e3)}K`:`$${Math.round(n)}`;
function dollars(amountOf,m,st){if(!amountOf||st!=='took')return '';const a=amountOf(m);return a>0?`, $${Math.round(a).toLocaleString('en-US')}`:', amount not read yet';}
export const HATCH_DEF=`<defs>${HATCH}</defs>`;
// Legacy discrete scale for callers that still render amount bands.
export function amountBar(breaks,max){
  const edges=[0,...breaks],n=edges.length;
  const rows=shades(n).map((c,i)=>{const lo=edges[i],hi=i+1<n?edges[i+1]:max;
    return `<li><i style="background:${c}"></i><span class="long">${i===0?`Under ${money(hi)}`:`${money(lo)}–${money(hi)}`}</span><span class="short">${i===0?`&lt;${money(hi)}`:`${money(lo)}+`}</span></li>`;}).reverse().join('');
  return `<div class="seats-scale" aria-hidden="true"><div class="seats-scale-h">Most</div><ol>${rows}</ol><div class="seats-scale-h">Least</div></div>`;
}
// Six steps on the home page's "How much" maps (Dec. 18, 2026, the owner's call: "Option C"). The same dollar edges on every
// tracker, so one color means the same amount on every map. A tracker whose biggest total is under $1M simply has nothing in
// the top step (Big Pharma, Health Insurers, Big Oil, Big Tech); the legend still shows it, so the colors line up between maps.
export const AMOUNT_EDGES=[5e3,25e3,1e5,5e5,1e6];
export const AMOUNT_STEPS=AMOUNT_EDGES.length+1;
export function amountSteps(values){
  const v=(values||[]).map(Number).filter(x=>Number.isFinite(x)&&x>0);
  if(!v.length)return null;
  return {edges:AMOUNT_EDGES,min:Math.min(...v),max:Math.max(...v),count:AMOUNT_STEPS};
}
export const stepOf=(amount,steps)=>steps.edges.filter(e=>amount>=e).length;
export const stepColor=(i,count,high=SEAT_HIGH)=>count<2?high:`color-mix(in oklab, ${SEAT_LOW} ${Math.round(100-100*i/(count-1))}%, ${high})`;
// Under $10K the legend keeps one decimal ($6.6K, $2.5K), since the steps there are only a few thousand dollars wide.
const stepMoney=n=>n>=1e3&&n<1e4?`$${(n/1e3).toFixed(1).replace(/\.0$/,'')}K`:money(n);
export function amountStepsBar(steps){
  if(!steps)return '';
  const E=[0,...steps.edges],n=steps.count;
  const rows=Array.from({length:n},(_,i)=>{const lo=E[i],hi=E[i+1];
    const long=i===0?`Under ${stepMoney(hi)}`:i===n-1?`${stepMoney(lo)} and up`:`${stepMoney(lo)} – ${stepMoney(hi)}`,short=i===0?`&lt;${stepMoney(hi)}`:`${stepMoney(lo)}+`;
    return `<li><i style="background:${stepColor(i,n)}"></i><span class="long">${long}</span><span class="short">${short}</span></li>`;}).reverse().join('');
  return `<div class="seats-scale" role="img" aria-label="Amount scale in ${n} steps, from ${stepMoney(steps.min)} in pink to ${stepMoney(steps.max)} in red"><div class="seats-scale-h">Most · ${stepMoney(steps.max)}</div><ol>${rows}</ol><div class="seats-scale-h">Least · ${stepMoney(steps.min)}</div></div>`;
}
export function amountGradientBar(range){
  if(!range)return '';
  const least=money(range.min),most=money(range.max);
  return `<div class="seats-scale seats-scale-gradient" role="img" aria-label="Continuous amount scale from ${least} in pink to ${most} in red"><span class="seats-scale-label">More · ${most}</span><i aria-hidden="true"></i><span class="seats-scale-label">Less · ${least}</span></div>`;
}
