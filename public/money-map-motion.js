// The Money map comes to life when it's scrolled to (approved Dec. 6, 2026, from the mockup: "build it"). On a profile's
// Money map (public/money-map.js), the donor circles grow out one after another while each amount counts up from $0,
// the lines draw into the campaign and its arrowheads appear as each line arrives, the campaign circle grows and its
// "raised" counts up, then the lines draw out to Spent so far and Cash on hand and those circles grow, and outside
// spending fades in last (about 2.5 seconds). On the Money in / out card each bar fills left to right while its total and
// its legend count up. On a phone, where the map runs top to bottom, money in plays when it's reached and money out when
// the campaign circle is. Since Dec. 6, 2026 (asked for the same day) the cards beside it too: PACs by kind's boxes grow
// out, largest first, as their amounts count, and the itemized-gifts pie sweeps round from the top while its shares and
// amounts count.
// Since Dec. 16, 2026 (asked for the same day) the big grade card at the top of each score page plays the same way (armGrade).
//   - Only a part that's below the screen when it's drawn is set back to its start, and only once this script
//     runs: with no script, a script that fails or a browser without IntersectionObserver or element animations, the
//     map shows as it always has. A part on screen when it's drawn is left alone.
//   - Every number ends on exactly the text it had; only amounts count (a label like "gifts under $200" doesn't), and
//     "<1%" stays as it is. A screen reader always gets the real amounts: the map's own description lists them, and a
//     counting number on the card carries the real one for screen readers while it counts.
//   - A device that asks for reduced motion sees the finished map. Printing finishes everything first.
import {short$} from './money-map.js';

export const MOTION={
  inStep:90,        // ms between one donor circle and the next
  grow:600,         // a circle's growth
  inLine:[180,700], // a line into the campaign: starts this long after its circle, and takes this long
  center:650,       // when the campaign circle starts (on a wide map, after the lines in are under way)
  outLine:[200,650],// a line out: after the campaign circle starts, and its length
  outStep:130,
  outCircle:450,    // a circle out: this long after its line starts
  side:1750,        // outside spending (on a wide map)
  count:1100,       // how long an amount counts
  bar:1000,         // a bar's fill, and its numbers' count
  below:.9,         // a part starts hidden only when its top is below 90% of the screen
  threshold:.25,
  tile:550,tileStep:70,tileSteps:8,  // PACs by kind: each box's growth, the wait between boxes (largest first), the most waits
  settle:350,       // a grade card waits this long, then plays if it's still on screen
  grade:1100,       // a score page's grade card: its number's count and its bar's fill
  letter:[900,450], // the grade letter's pop: when it starts (just before the number lands) and its length
  pie:1100,         // the itemized-gifts pie's sweep
  seen:160
};
const full$=n=>'$'+Math.round(n).toLocaleString('en-US');
const TOK=/\$([\d,]+(?:\.\d+)?)([KMB]?)|(<?)(\d+(?:\.\d+)?)%/g,MULT={'':1,K:1e3,M:1e6,B:1e9};
// How a text with amounts in it reads a fraction p of the way up from zero: each dollar amount in its own style ("$8.1M"
// counts in the money map's short style, through $950K; "$26,373,742" to the dollar), each percentage as a whole number
// ("<1%" as is). At p = 1 it's the text exactly as it was. null when it has nothing to count.
export function counterFor(text){
  const fin=String(text??'');TOK.lastIndex=0;
  if(![...fin.matchAll(TOK)].some(m=>m[1]!=null||!m[3]))return null;
  return p=>p>=1?fin:fin.replace(TOK,(m,d,u,lt,pc)=>{
    if(pc!=null){if(lt)return m;const dec=(pc.split('.')[1]||'').length;return `${(Number(pc)*Math.max(0,p)).toFixed(dec)}%`;}
    const v=parseFloat(d.replace(/,/g,''))*MULT[u]*Math.max(0,p);
    return u||d.includes('.')?short$(v):full$(v);
  });
}
// How a plain score ("58.5", "100.0", "−97", "+68") reads a fraction p of the way up from zero, with its own decimals and
// sign (a "−" or "+" shows once the number is above zero). At p = 1 it's the text exactly as it was. null for anything else.
export function numberCounter(text){
  const fin=String(text??'').trim(),m=fin.match(/^([+\u2212-]?)(\d+(?:\.\d+)?)$/);if(!m)return null;
  const val=parseFloat(m[2]),dec=(m[2].split('.')[1]||'').length;
  return p=>{if(p>=1)return fin;const t=(val*Math.max(0,p)).toFixed(dec);return (Number(t)>0?m[1]:'')+t;};
}
// A text in the map that counts: an amount line (the map writes them in the mono font), not a label or a note.
export const isAmountText=style=>/font-mono/.test(String(style||''));
// Whether a part starts hidden, by its place when the map is drawn: shown, and starting below MOTION.below of the screen.
export const startsBelow=(r,vh,o=MOTION)=>!!r&&r.width>0&&r.height>0&&r.top>=vh*o.below;
const ease=t=>1-Math.pow(1-t,3);

export function startMoneyMotion(root=globalThis.document?.getElementById('app'),w=globalThis.window){
  if(!root||!w||typeof w.IntersectionObserver!=='function'||typeof w.MutationObserver!=='function'||typeof w.Element?.prototype?.animate!=='function')return null;
  const reduce=w.matchMedia?.('(prefers-reduced-motion: reduce)');
  const doc=root.ownerDocument;
  const phases=new Set(),seen=new WeakSet();
  let loop=0;
  const counters=new Set();
  const tick=now=>{
    for(const c of counters){if(c.t0==null)continue;const p=Math.min(1,Math.max(0,(now-c.t0)/c.dur));c.write(ease(p));if(p>=1){c.done();counters.delete(c);}}
    loop=[...counters].some(c=>c.t0!=null)?w.requestAnimationFrame(tick):0;
  };
  // A phase: what starts it (an element coming into view), its animations (made paused, at their start) and its counters.
  const finish=P=>{if(P.over)return;P.over=true;phases.delete(P);io.unobserve(P.trigger);
    for(const a of P.a){try{a.finish();}catch{try{a.cancel();}catch{}}}for(const c of P.c){c.done();counters.delete(c);}};
  const play=P=>{if(P.over)return;phases.delete(P);io.unobserve(P.trigger);P.over=true;
    const now=w.performance.now();for(const a of P.a)a.play();for(const c of P.c)c.t0=now+c.delay;
    w.setTimeout(()=>{for(const c of P.c)if(counters.has(c)){c.done();counters.delete(c);}},(Math.max(0,...P.c.map(c=>c.delay+c.dur))||0)+400);
    if(!loop&&P.c.length)loop=w.requestAnimationFrame(tick);};
  // A whole map plays once a quarter of it (or MOTION.seen px) is in view; a heading or a part, when it's 15% up from the
  // bottom of the screen.
  const io=new w.IntersectionObserver(es=>{for(const e of es){
    if(!e.isIntersecting)continue;
    // (or at once when its top is already above the screen: reached from below, or by a jump past it)
    if(e.target.tagName==='svg'&&e.boundingClientRect.top>=(e.rootBounds?.top??0)&&e.intersectionRect.height<Math.min(MOTION.seen,e.boundingClientRect.height*MOTION.threshold))continue;
    for(const P of [...phases])if(P.trigger===e.target){
      // A grade card waits a moment, then plays only if it's still on screen (a page that settles, with its fonts and photos
      // loading, can move the card down past the fold after it was first seen); if not, it plays when it's scrolled to.
      if(P.settle){if(P.waiting)continue;P.waiting=true;
        w.setTimeout(()=>{P.waiting=false;if(P.over)return;const r=P.trigger.getBoundingClientRect(),vh=w.innerHeight||0;
          if(r.bottom>0&&r.top<vh*.85)play(P);else{io.unobserve(P.trigger);io.observe(P.trigger);}},MOTION.settle);continue;}
      play(P);}}},{threshold:[0,.05,.1,.15,.2,.25,.3],rootMargin:'0px 0px -15% 0px'});

  // Setting a part up: its phases, made all at once; if anything goes wrong, whatever was set up is put back as it was.
  const arm=(build)=>{
    const vh=w.innerHeight||0;if(!vh||reduce?.matches)return;
    const made=[];
    const phase=trigger=>{const P={trigger,a:[],c:[],now:replaying(trigger)};made.push(P);return P;};
    try{build(phase,vh);for(const P of made)if(P.a.length||P.c.length){phases.add(P);io.observe(P.trigger);if(P.now)play(P);}}
    catch(e){for(const P of made)finish(P);console.error(e);}
  };
  const anim=(P,el,kf,o)=>{const a=el.animate(kf,{fill:'backwards',...o});a.pause();P.a.push(a);return a;};
  const grow=(P,el,delay,dur=MOTION.grow,from=0)=>{el.style.transformBox='fill-box';el.style.transformOrigin='center';
    anim(P,el,[{transform:`scale(${from})`,opacity:0},{transform:'scale(1.06)',opacity:1,offset:.7},{transform:'scale(1)',opacity:1}],{delay,duration:dur,easing:'ease-out'});};
  const fade=(P,el,delay,dur=350)=>anim(P,el,[{opacity:0},{opacity:1}],{delay,duration:dur,easing:'ease-out'});
  const draw=(P,path,delay,dur)=>{const L=path.getTotalLength();if(!(L>0))return;const mk=path.getAttribute('marker-end');if(mk)path.removeAttribute('marker-end');
    const a=anim(P,path,[{strokeDasharray:`${L} ${L}`,strokeDashoffset:L},{strokeDasharray:`${L} ${L}`,strokeDashoffset:0}],{delay,duration:dur,easing:'ease-in-out'});
    const back=()=>{if(mk)path.setAttribute('marker-end',mk);};a.finished.then(back,back);};
  // A number that counts. In the map's picture (role="img", read out from its description) the text itself counts.
  // Anywhere else each text with an amount in it counts on screen while a screen reader reads it as it is, and the
  // element's other parts (a color swatch) stay.
  const count=(P,el,delay,dur,svg=false)=>{
    if(svg){const fin=el.textContent,at=counterFor(fin);if(!at)return;el.textContent=at(0);
      const c={delay,dur,t0:null,write:p=>{el.textContent=at(p);},done:()=>{el.textContent=fin;}};counters.add(c);P.c.push(c);return;}
    const walker=doc.createTreeWalker(el,4),texts=[];for(let t=walker.nextNode();t;t=walker.nextNode())if(counterFor(t.data))texts.push(t);
    for(const t of texts){
      const fin=t.data,at=counterFor(fin),wrap=doc.createElement('span'),show=doc.createElement('span'),real=doc.createElement('span');
      show.setAttribute('aria-hidden','true');show.textContent=at(0);real.className='sr-only';real.textContent=fin;wrap.append(show,real);t.replaceWith(wrap);
      const c={delay,dur,t0:null,write:p=>{show.textContent=at(p);},done:()=>{if(wrap.isConnected)wrap.replaceWith(t);}};counters.add(c);P.c.push(c);
    }
  };
  // Drawn again by the page on purpose (the money block's time switch: it carries data-replay for a moment): plays at once, as if scrolled to.
  const replaying=el=>!!el?.closest?.('[data-replay]');
  const below=el=>replaying(el)||startsBelow(el?.getBoundingClientRect(),w.innerHeight||0)&&el.checkVisibility?.()!==false;

  // The money map's picture.
  const armMap=sec=>arm(phase=>{
    const svg=[...sec.querySelectorAll('svg.mm-wide,svg.mm-tall')].find(s=>w.getComputedStyle(s).display!=='none');
    if(!svg||!below(svg))return;
    const tall=svg.classList.contains('mm-tall'),kids=[...svg.children].filter(e=>e.tagName!=='defs');
    const center=kids.find(e=>e.tagName==='circle'&&/surface-2/.test(e.getAttribute('style')||''));
    if(!center)return;
    const C={x:+center.getAttribute('cx'),y:+center.getAttribute('cy'),r:+center.getAttribute('r')};
    const isIn=c=>tall?+c.getAttribute('cy')<C.y:+c.getAttribute('cx')<C.x;
    // Wide: the whole map plays when it's reached. Tall: money in when its heading is, the campaign and money out when
    // "THE CAMPAIGN" is, outside spending when its heading is. (A trigger is never something that animates itself: a
    // circle starting at no size isn't seen arriving.)
    const head=re=>kids.find(e=>e.tagName==='text'&&/letter-spacing/.test(e.getAttribute('style')||'')&&re.test(e.textContent));
    const A=phase(tall?head(/^MONEY IN/)||svg:svg),B=tall?phase(head(/^THE CAMPAIGN/)||center):A;let side=tall?null:A;
    const t0B=tall?0:MOTION.center,t0S=tall?0:MOTION.side;
    let inI=0,outI=0,sideI=0,inL=0,outL=0,group=null;
    for(const e of kids){
      const st=e.getAttribute('style')||'';
      if(e.tagName==='circle'){
        if(e===center){grow(B,e,t0B,500);group={P:B,d:t0B,dur:900};}
        else if(/dasharray/.test(st)){side??=phase(head(/^OUTSIDE/)||svg);const d=t0S+sideI++*150;grow(side,e,d);group={P:side,d,dur:MOTION.count};}
        else if(isIn(e)){const d=inI++*MOTION.inStep;grow(A,e,d);group={P:A,d,dur:MOTION.count};}
        else{const d=t0B+MOTION.outCircle+MOTION.outLine[0]+outI++*MOTION.outStep;grow(B,e,d);group={P:B,d,dur:MOTION.count};}
      }else if(e.tagName==='path'){
        if(/dasharray/.test(st)){side??=phase(head(/^OUTSIDE/)||svg);fade(side,e,t0S+150,500);group=null;continue;}
        const p=e.getPointAtLength(0),out=Math.abs(Math.hypot(p.x-C.x,p.y-C.y)-C.r)<4;
        if(out)draw(B,e,t0B+MOTION.outLine[0]+outL++*MOTION.outStep,MOTION.outLine[1]);else draw(A,e,MOTION.inLine[0]+inL++*MOTION.inStep,MOTION.inLine[1]);
        group=null;
      }else if(e.tagName==='text'){
        // Headings ("MONEY IN") and notes after them stay put; a circle's label, amount and note come in with it.
        if(/letter-spacing/.test(st)||!group)continue;
        fade(group.P,e,group.d);if(isAmountText(st))count(group.P,e,group.d,group.dur,true);
      }else group=null;
    }
  });
  // The Money in / out bars: each fills left to right when its heading is reached; its total and its legend count up.
  const armBars=sec=>{for(const bar of sec.querySelectorAll('.mm2-bar'))arm(phase=>{
    const head=bar.previousElementSibling;if(!head||!below(head))return;
    const P=phase(head);
    anim(P,bar,[{clipPath:'inset(0 100% 0 0 round 99px)'},{clipPath:'inset(0 0% 0 0 round 99px)'}],{duration:MOTION.bar,easing:'cubic-bezier(.3,.7,.2,1)'});
    const n=head.querySelector('.num');if(n)count(P,n,0,MOTION.bar);
    const lg=bar.nextElementSibling;if(lg?.classList.contains('mm2-legend'))lg.querySelectorAll('.num').forEach((x,i)=>count(P,x,80*i,MOTION.bar));
  });};
  // PACs by kind: the boxes grow out, largest first, as their amounts count up; the total above and the key count too.
  const armKinds=tm=>arm(phase=>{
    if(!below(tm))return;
    const P=phase(tm),tiles=[...tm.querySelectorAll('.pk-tile')].sort((a,b)=>(Number(b.dataset.a)||0)-(Number(a.dataset.a)||0));
    tiles.forEach((t,i)=>{const d=Math.min(i,MOTION.tileSteps)*MOTION.tileStep;
      anim(P,t,[{transform:'scale(.35)',opacity:0},{transform:'scale(1)',opacity:1}],{delay:d,duration:MOTION.tile,easing:'cubic-bezier(.2,.8,.2,1)'});
      const b=t.querySelector('b');if(b)count(P,b,d,MOTION.count);});
    const box=tm.closest('.mm-pk')||tm.parentElement;
    const excl=box?.querySelector('.pk-excl');if(excl)count(P,excl,0,MOTION.count);
    box?.querySelectorAll('.pk-key > span').forEach((k,i)=>count(P,k,100+80*i,MOTION.count));
  });
  // Where the itemized gifts come from: the pie sweeps round from the top, clockwise, as the shares and amounts count.
  let sweep=null;
  const canSweep=()=>{if(sweep!==null)return sweep;sweep=false;
    try{w.CSS?.registerProperty?.({name:'--mm-sweep',syntax:'<angle>',inherits:false,initialValue:'360deg'});sweep=!!w.CSS?.registerProperty;}
    catch(e){sweep=/already|registered/i.test(String(e?.message||e?.name||''))||e?.name==='InvalidModificationError';}
    return sweep;};
  const armPie=pie=>arm(phase=>{
    if(!below(pie))return;
    const P=phase(pie),svg=pie.querySelector('.st-pie-c svg');
    if(svg){
      if(canSweep()){
        const mask='conic-gradient(#000 var(--mm-sweep), transparent 0)';svg.style.maskImage=mask;svg.style.webkitMaskImage=mask;
        const a=anim(P,svg,[{'--mm-sweep':'0deg'},{'--mm-sweep':'360deg'}],{duration:MOTION.pie,easing:'cubic-bezier(.4,.1,.2,1)'});
        const back=()=>{svg.style.maskImage='';svg.style.webkitMaskImage='';};a.finished.then(back,back);
      }else grow(P,svg,0,MOTION.pie,.3);
    }
    pie.querySelectorAll('.st-pie-key li').forEach((li,i)=>li.querySelectorAll('.num').forEach(n=>count(P,n,60*i,MOTION.count)));
    const lead=pie.previousElementSibling;if(lead?.tagName==='P')count(P,lead,0,MOTION.count);
  });

  // A score page's big grade card (Grade, or Political position): the number counts up from zero while the bar fills (or the
  // position's dot slides out from the middle of the scale); a letter only pops in once the number has landed, so it never
  // shows a grade the number hasn't reached. A provisional number counts too but gets no letter, and a card with nothing
  // to count ("Not graded yet") stays still. It plays when the card is on screen, including when the page opens on it.
  const armGrade=gc=>arm(phase=>{
    const b=gc.querySelector('.st2-gc-pct b'),at=b&&numberCounter(b.textContent);if(!at)return;
    const P=phase(gc),D=MOTION.grade,fin=b.textContent;P.settle=true;
    const show=doc.createElement('span'),real=doc.createElement('span');show.setAttribute('aria-hidden','true');show.textContent=at(0);real.className='sr-only';real.textContent=fin;
    b.textContent='';b.append(show,real);
    const c={delay:0,dur:D,t0:null,write:p=>{show.textContent=at(p);},done:()=>{if(b.isConnected){b.textContent=fin;}}};counters.add(c);P.c.push(c);
    const meter=gc.querySelector('.st2-meter i');
    if(meter&&meter.style.width&&meter.style.width!=='0px'&&meter.style.width!=='0')anim(P,meter,[{width:'0%'},{width:meter.style.width}],{duration:D,easing:'cubic-bezier(.215,.61,.355,1)'});
    const dot=gc.querySelector('.st2-lean i');if(dot&&dot.style.left)anim(P,dot,[{left:'50%'},{left:dot.style.left}],{duration:D,easing:'cubic-bezier(.215,.61,.355,1)'});
    const label=gc.querySelector('.st2-gc-label');if(label)fade(P,label,Math.round(D*.6),400);
    const letter=gc.querySelector('.st2-letter:not(.none)');
    if(letter&&!gc.querySelector('.st2-prov'))anim(P,letter,[{transform:'scale(.6)',opacity:0,boxShadow:'0 0 0 currentColor'},{transform:'scale(1.12)',opacity:1,boxShadow:'0 0 18px currentColor',offset:.6},{transform:'scale(1)',opacity:1,boxShadow:'0 0 0 currentColor'}],{delay:MOTION.letter[0],duration:MOTION.letter[1],easing:'ease-out'});
  });

  const PARTS=[['section.mm',sec=>{armMap(sec);armBars(sec);}],['.pk-tm',armKinds],['.st-pie',armPie],['.st2-gc',armGrade]];
  const SEL=PARTS.map(([s])=>s).join(',');
  const scan=nodes=>{
    for(const P of [...phases])if(!P.trigger.isConnected)finish(P);
    if(reduce?.matches)return;
    const found=[];
    for(const n of nodes){
      if(n?.nodeType!==1)continue;
      for(const el of [n,...n.querySelectorAll(SEL)])if(!seen.has(el)&&el.matches?.(SEL)){seen.add(el);found.push(el);}
    }
    for(const el of found)for(const [s,f] of PARTS)if(el.matches(s))f(el);
  };
  let queue=[],frame=0;
  const mo=new w.MutationObserver(ms=>{
    for(const m of ms)queue.push(...m.addedNodes);
    if(!frame)frame=(w.requestAnimationFrame||(f=>w.setTimeout(f,16)))(()=>{frame=0;const q=queue;queue=[];scan(q);});
  });
  mo.observe(root,{childList:true,subtree:true});
  const finishAll=()=>{for(const P of [...phases])finish(P);for(const c of [...counters]){c.done();counters.delete(c);}};
  reduce?.addEventListener?.('change',()=>{if(reduce.matches)finishAll();});
  w.addEventListener?.('beforeprint',finishAll);
  scan([root]);
  return {phases,counters,stop(){mo.disconnect();io.disconnect();finishAll();}};
}

if(globalThis.document?.getElementById('app'))try{startMoneyMotion();}catch(e){console.error(e);}
