// The scroll-in effect (approved Dec. 6, 2026, from the mockup: "build the mix"). As a visitor scrolls down, the blocks
// below the screen fade up into place (sections, cards, ranking rows, Latest updates rows), and two rows come in one
// item after another: the six score tiles on a profile (.hc-six) and the home page's Latest updates cards (.upd-row).
//   - Only a block that starts below the screen is hidden, and only once this script runs: with no script, a script that
//     fails or a browser without IntersectionObserver, every block shows as it always has. What's on screen when a page
//     draws is left alone, so nothing flashes.
//   - A device that asks for reduced motion gets no effect at all, and remake.css shows the blocks anyway.
//   - Each block animates once and is then put back as it was (its classes removed) and no longer watched, so long lists
//     stay fast. A block taller than REVEAL.tall screens isn't hidden whole; the blocks inside it are.
//   - Keyboard focus and printing always show a block (remake.css); find-in-page scrolls to it, which reveals it.
export const REVEAL={
  // The blocks that fade up. A section holding one of the rows below isn't hidden whole, so the row's items can come in
  // one by one (the home page's Latest updates, a profile's score report on a phone); a card fades whole.
  fade:'section,article,.card,.lu-row,.upd-head',
  // The rows whose items come in one after another.
  stagger:'.hc-six,.upd-row',
  below:.9,       // hidden only when its top is below 90% of the screen's height
  tall:1.25,      // ...and it's no taller than 1.25 screens
  step:70,        // ms between one item of a row and the next
  maxSteps:6,     // the 7th item on waits no longer than the 7th
  duration:500,   // ms (remake.css)
  margin:'0px 0px -40px 0px'
};

// Whether a block, by its place on the page when it's drawn, starts hidden: it has a size (not display:none), starts
// below REVEAL.below of the screen and isn't too tall to fade whole.
export const shouldHide=(r,vh,o=REVEAL)=>!!r&&r.width>0&&r.height>0&&r.top>=vh*o.below&&r.height<=vh*o.tall;
// The wait before a row's item i comes in, in ms.
export const staggerDelay=(i,o=REVEAL)=>Math.min(Math.max(0,i),o.maxSteps)*o.step;

export function startReveal(root=globalThis.document?.getElementById('app'),w=globalThis.window){
  if(!root||!w||typeof w.IntersectionObserver!=='function'||typeof w.MutationObserver!=='function')return null;
  const reduce=w.matchMedia?.('(prefers-reduced-motion: reduce)');
  const SEL=`${REVEAL.fade},${REVEAL.stagger}`;
  const seen=new WeakSet(),pending=new Set();
  const reset=el=>{el.classList.remove('rv','rv-in','rv-group');for(const c of el.children)c.style?.removeProperty('--rv-d');};
  // Show blocks: at once (reduced motion turned on), or fading up and then put back as they were, all of one batch together.
  const show=(els,now)=>{
    let wait=0;
    for(const el of els){
      io.unobserve(el);pending.delete(el);
      if(now){reset(el);continue;}
      el.classList.add('rv-in');
      wait=Math.max(wait,staggerDelay(el.classList.contains('rv-group')?el.children.length-1:0));
    }
    if(!now&&els.length)w.setTimeout(()=>els.forEach(reset),REVEAL.duration+wait+100);
  };
  const io=new w.IntersectionObserver(es=>show(es.filter(e=>e.isIntersecting).map(e=>e.target)),{rootMargin:REVEAL.margin});
  const scan=nodes=>{
    for(const el of pending)if(!el.isConnected){io.unobserve(el);pending.delete(el);}
    if(reduce?.matches)return;
    const vh=w.innerHeight||0;if(!vh)return;
    // Every place is read first and every class written after, so the page is laid out once, not once a block.
    const hide=[],marked=new Set();
    const inMarked=el=>{for(let a=el.parentElement;a&&a!==root.parentElement;a=a.parentElement)if(marked.has(a)||a.classList?.contains('rv')||a.classList?.contains('rv-group'))return true;return false;};
    for(const n of nodes){
      if(n?.nodeType!==1)continue;
      // Parents before their children, so a block inside one that's hidden is left to its parent.
      for(const el of [n,...n.querySelectorAll(SEL)]){
        if(seen.has(el)||!el.matches(SEL))continue;
        seen.add(el);
        if(inMarked(el))continue;
        if(el.tagName==='SECTION'&&el.querySelector(REVEAL.stagger))continue;
        // Not drawn yet (inside a closed <details>, display:none): shown as is when it opens.
        if(el.closest('details:not([open])')||(el.checkVisibility&&!el.checkVisibility()))continue;
        if(!shouldHide(el.getBoundingClientRect(),vh))continue;
        hide.push(el);marked.add(el);
      }
    }
    for(const el of hide){
      if(el.matches(REVEAL.stagger)){el.classList.add('rv-group');[...el.children].forEach((c,i)=>c.style.setProperty('--rv-d',`${staggerDelay(i)}ms`));}
      else el.classList.add('rv');
      pending.add(el);io.observe(el);
    }
  };
  // What the page draws later (a route, a tab, the next page of cards): looked at once a frame, before it's painted.
  let queue=[],frame=0;
  const mo=new w.MutationObserver(ms=>{
    for(const m of ms)queue.push(...m.addedNodes);
    if(!frame)frame=(w.requestAnimationFrame||(f=>w.setTimeout(f,16)))(()=>{frame=0;const q=queue;queue=[];scan(q);});
  });
  mo.observe(root,{childList:true,subtree:true});
  // Turning reduced motion on shows everything still waiting.
  reduce?.addEventListener?.('change',()=>{if(reduce.matches)show([...pending],true);});
  scan([root]);
  return {pending,stop(){mo.disconnect();io.disconnect();for(const el of pending)reset(el);pending.clear();}};
}

if(globalThis.document?.getElementById('app'))try{startReveal();}catch(e){console.error(e);}
