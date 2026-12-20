// A president's promise-tracker tallies, read again each month (since Dec. 10, 2026; npm run trackers:refresh, through
// scripts/autopilot.mjs). No key. Trustworthy already counts these (Scores/02: Promise Kept 1, Compromise ½, Promise
// Broken 0; Stalled and In the Works wait), so only the counts change, never the rule.
//
// Each tracker in public/research.json (featured[].promiseTrackers, with its url) is read from PolitiFact's page, and its
// five counts are taken from the page's own labels ("Promise Kept", "Compromise", "Promise Broken", "Stalled", "In the
// Works"). The counts are saved only when all five are found and nothing looks wrong:
//   - every count is a whole number, and the total is within 10% of the promises the tracker had (trackers rarely add any)
//   - no rated promise disappears: kept + compromise + broken can't fall by more than 2 (PolitiFact sometimes re-rates one)
// Otherwise the old counts stay, and the job fails with the reason, so it shows as a reminder.
//
//   npm run trackers:refresh            read every tracker and save the new counts
//   npm run trackers:refresh -- --dry   print what would change
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const FILE='public/research.json';
const LABELS={kept:'Promise Kept',compromise:'Compromise',broken:'Promise Broken',stalled:'Stalled',inTheWorks:'In the Works'};
const text=html=>String(html||'').replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi,' ').replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ');

// The five counts from a tracker page's text. PolitiFact's scorecard puts each label, then its share, then its count:
// "Promise Kept 0% 15 Promises" (Dec. 10, 2026: reading the first number took the 0 of "0%" and saw 0 promises). So the
// count is the number before "Promise(s)" within a few words after the label; the same label in the list of updates
// below has no such count and isn't taken. null for a label not found.
export function trackerCounts(html){
  const t=text(html),out={};
  for(const [k,label] of Object.entries(LABELS)){
    const esc=label.replace(/ /g,'\\s+');
    const m=new RegExp(`(?:^|[^A-Za-z])${esc}\\s+(?:\\d{1,3}(?:\\.\\d+)?\\s*%\\s*)?\\(?(\\d{1,4})\\s+Promises?\\b`,'i').exec(t);
    out[k]=m?Number(m[1]):null;
  }
  return out;
}
const rated=c=>c.kept+c.compromise+c.broken,total=c=>Object.values(c).reduce((a,b)=>a+b,0);
// Can the new counts replace the old ones? A reason when they can't.
export function checkCounts(fresh,old){
  const miss=Object.entries(fresh).filter(([,v])=>!Number.isInteger(v)).map(([k])=>LABELS[k]);
  if(miss.length)return `not found on the page: ${miss.join(', ')}`;
  if(old){
    const t0=total(old),t1=total(fresh);
    if(t0&&Math.abs(t1-t0)>Math.max(2,t0*0.1))return `the total went from ${t0} to ${t1} promises`;
    if(rated(fresh)<rated(old)-2)return `rated promises fell from ${rated(old)} to ${rated(fresh)}`;
  }
  return null;
}
const monthYear=d=>d.toLocaleString('en-US',{month:'long',year:'numeric',timeZone:'UTC'});

export async function run({fetchImpl=fetch,dry=false,log=console.log,now=new Date()}={}){
  const file=path.join(ROOT,FILE),R=JSON.parse(fs.readFileSync(file,'utf8'));let changed=0;const problems=[];
  for(const p of R.featured||[])for(const tr of p.promiseTrackers||[]){
    if(tr.final||!tr.url)continue;
    const r=await fetchImpl(tr.url,{headers:{'user-agent':'Mozilla/5.0 (CivicTrace tracker refresh)'}});
    if(!r.ok){problems.push(`${tr.name}: PolitiFact answered ${r.status}`);continue;}
    const fresh=trackerCounts(await r.text()),why=checkCounts(fresh,tr.counts);
    if(why){problems.push(`${tr.name}: ${why}; kept the counts as of ${tr.asOf}`);continue;}
    const same=Object.keys(LABELS).every(k=>fresh[k]===tr.counts?.[k]);
    log(`${p.short} ${tr.name}: ${Object.entries(fresh).map(([k,v])=>`${LABELS[k]} ${tr.counts?.[k]??'?'}→${v}`).join(', ')}${same?' (no change)':''}`);
    tr.counts=fresh;tr.asOf=monthYear(now);changed++;
  }
  if(changed&&!dry)fs.writeFileSync(file,JSON.stringify(R,null,2)+(fs.readFileSync(file,'utf8').endsWith('\n')?'\n':''));
  if(problems.length)throw new Error(`Promise trackers not refreshed: ${problems.join(' · ')}`);
  return changed;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await run({dry:process.argv.includes('--dry')});
