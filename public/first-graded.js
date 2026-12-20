// New grades (since Dec. 10, 2026, approved from the mockup): when someone gets a grade on a score for the first time,
// a dot shows on the Rankings tab and the Who's graded tab, and Who's graded tags them "New" for 14 days.
// Each score counts on its own: someone already graded on Ideology is still new the first time they get Ethics Record.
// A grade someone had, lost and got back doesn't count (the owner's call, Dec. 10, 2026): the first date is never moved.
// public/first-graded.json keeps the first date each person was graded on each score. scripts/score-coverage.mjs adds a
// date the first time it sees someone graded (it runs in the morning update and monthly). Dates on or before the file's
// "since" (Dec. 3, 2026, the first Who's graded snapshot) mean "already graded when tracking began", never new.
// Big Money Independence isn't tracked yet: it's worked out in the browser from the refresh, not by the script.
// Ethics Record is tracked, but the script doesn't record it (Dec. 15, 2026): without the disclosures the page reads, the script
// called 410 people graded that the page doesn't, and the tile showed "410 new" on 33 graded. The page also only counts new
// grades for people it grades right now (public/coverage.js).
export const NEW_DAYS=14;
export const TRACKED=['ideology','word','showsup','aboveboard','peoplefirst'];
export const FIRST_FILE='public/first-graded.json';
const dayMs=864e5;
export const daysBetween=(a,b)=>Math.round((Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/dayMs);

// rows: [{id, scores:{key:{graded}}}] (data/score-coverage.json's people). Adds today for each person and score graded
// now with no date yet. Returns {file, added:[{id,key}]}; file is unchanged (the same object) when nothing was added.
export function recordFirstGraded(file,rows,today){
  const people={...(file?.people||{})},added=[];
  for(const r of rows||[])for(const k of TRACKED){
    if(r?.scores?.[k]?.graded!==true||people[r.id]?.[k])continue;
    people[r.id]={...people[r.id],[k]:today};added.push({id:r.id,key:k});
  }
  return added.length?{file:{...file,since:file?.since||today,people},added}:{file,added};
}

// Who's new: {key: Map(id → date)} for first grades in the last NEW_DAYS days (after "since"), and the newest date.
export function newlyGraded(file,today,days=NEW_DAYS){
  const byKey=Object.fromEntries(TRACKED.map(k=>[k,new Map()]));let latest=null;
  const since=file?.since||'';
  for(const [id,ks] of Object.entries(file?.people||{}))for(const [k,d] of Object.entries(ks||{})){
    if(!byKey[k]||!(d>since)||d>today||daysBetween(d,today)>=days)continue;
    byKey[k].set(id,d);if(!latest||d>latest)latest=d;
  }
  return {byKey,latest};
}

// Show a dot when there's a first grade newer than the last one this browser saw ("seen", a date, or null).
export const showDot=(latest,seen)=>!!latest&&(!seen||latest>seen);
