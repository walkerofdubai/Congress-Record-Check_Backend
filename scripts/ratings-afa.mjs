// America First Foundation's America First Scorecard (immigration, trade and foreign policy): its page lists every member's own
// letter grade (F to A) but only keeps a window of the list on screen while it scrolls, so a browser scrolls it and every card
// seen is kept. robots.txt allows crawling. Needs Playwright (the monthly job runs it on the Mac with npm start's browser).
//   npm run ratings:afa
// Writes .local/ratings-pulled/afa.json for scripts/ratings-import.mjs. "Ungraded" (fewer than 20 scored actions) is left out,
// never turned into a grade: unknown is not none.
import fs from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {stateCode} from './collect-ratings.mjs';

const root=new URL('../',import.meta.url);
export const AFA={url:'https://americafirstfoundation.org/scorecard',year:'117th–119th Congress'};
// One card in the page's text: State, Name, Representative|Senator, grade, each on its own line.
export const CARD=/([A-Z][A-Za-z .]+?)\n\n([^\n]+)\n\n(Representative|Senator|Delegate|Resident Commissioner)\n\n([A-F][+-]?|Ungraded)\n\n/g;
export function cardsIn(text,seen=new Map()){
  for(const m of String(text||'').matchAll(CARD))seen.set(`${m[1]}|${m[2]}`,{state:m[1],name:m[2],role:m[3],grade:m[4]});
  return seen;
}
export function toRows(cards){
  const rows=[];let ungraded=0;
  for(const c of cards){
    if(c.grade==='Ungraded'){ungraded++;continue;}
    const state=stateCode(c.state);if(!state)continue;
    rows.push({name:c.name,state,chamber:c.role==='Senator'?'S':'H',grade:c.grade,year:AFA.year});
  }
  return {rows,ungraded};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  let playwright;try{playwright=await import('playwright');}catch{console.log('Playwright is needed: npm install && npx playwright install chromium');process.exit(1);}
  const browser=await playwright.chromium.launch(),seen=new Map();
  try{
    const p=await browser.newPage({viewport:{width:1280,height:900}});
    await p.goto(AFA.url,{waitUntil:'networkidle',timeout:60000}).catch(()=>{});
    let stale=0;
    for(let i=0;i<600&&stale<12;i++){
      const before=seen.size;cardsIn(await p.innerText('body'),seen);
      stale=seen.size===before?stale+1:0;
      await p.mouse.wheel(0,500);await p.waitForTimeout(350);
    }
  }finally{await browser.close();}
  const {rows,ungraded}=toRows([...seen.values()]);
  console.log(`${seen.size} members seen, ${rows.length} with a grade, ${ungraded} ungraded (left out)`);
  if(rows.length<300){console.log('Too few members were read; nothing written.');process.exit(1);}
  await fs.mkdir(new URL('.local/ratings-pulled/',root),{recursive:true});
  await fs.writeFile(new URL('.local/ratings-pulled/afa.json',root),JSON.stringify({group:'afa',year:AFA.year,source:'page',url:AFA.url,rows},null,1)+'\n');
  console.log('wrote .local/ratings-pulled/afa.json, ready for npm run ratings:import');
}
