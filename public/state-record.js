// The "Before Congress" state legislative record on a profile (since Dec. 6, 2026): the rules that pick what it shows
// from a person's saved state bills (public/state-records/<id>.json) and their state service. Never part of a grade.

// Open States and LegiScan cover state legislatures from about 2010.
export const RECORDS_FROM=2010;
// A resolution (commendations, memorials, requests to Congress), not a bill: "HR 467", "HJR 299", "SR 12", "SJR 5".
export const isResolution=b=>/^(H|S|A)(J|C)?R\d/.test(String(b?.i||'').toUpperCase().replace(/[^A-Z0-9]/g,''));
// Rule 1: the bills they were listed as a sponsor on, not resolutions, that reached a recorded floor vote, newest first.
export function floorBills(bills){
  return (bills||[]).filter(b=>b.r==='sponsor'&&!isResolution(b)&&(b.v||[]).length)
    .sort((a,b)=>String(b.d||b.y||'').localeCompare(String(a.d||a.y||''))||String(a.k).localeCompare(String(b.k)));
}
// Key votes: the bills tagged to an Ideology issue question that they voted on, newest first.
export const keyVotes=bills=>(bills||[]).filter(b=>(b.q||[]).length&&(b.v||[]).length)
  .sort((a,b)=>String(b.d||b.y||'').localeCompare(String(a.d||a.y||'')));
export function recordCounts(bills){
  const B=bills||[];
  return {bills:B.length,sponsor:B.filter(b=>b.r==='sponsor').length,cosponsor:B.filter(b=>b.r==='cosponsor').length,
    votes:B.reduce((t,b)=>t+(b.v?.length||0),0),resolutions:B.filter(b=>b.r==='sponsor'&&isResolution(b)).length,
    sponsoredBills:B.filter(b=>b.r==='sponsor'&&!isResolution(b)).length};
}
// The saved bill a reviewed item names: its number in the title ("… (HB 56)") and its year, in the state they served in.
// The year must match (or be the next one, a session that spans two), so the same number in another session never matches.
export function billForItem(item,bills,state){
  const m=String(item?.title||'').match(/\(([A-Z]{1,4})\.?\s?(\d{1,5})\)\s*$/);if(!m)return null;
  const num=`${m[1]}${Number(m[2])}`,year=Number(String(item.date||item.session||'').match(/\d{4}/)?.[0]);if(!year)return null;
  const plain=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'').replace(/^([A-Z]+)0*(\d)/,'$1$2');
  const hits=(bills||[]).filter(b=>(!state||b.s===state)&&plain(b.i)===num&&(Number(b.y)===year||Number(b.y)===year-1));
  return hits.length===1?hits[0]:null;
}
// What a profile with state service but no bills read says, so a gap never looks like a clean record.
// years: [first, last] or null. read: whether a saved record exists (with no bills in it).
export function waitingNote(name,years,{read=false}={}){
  if(!years||!years[1])return {head:'Waiting: the years served aren\'t recorded yet.',body:`Bills and votes are read once ${name}'s years in the legislature are known. This is a gap in the records, not a clean record.`};
  if(years[1]<RECORDS_FROM)return {head:'Waiting: the online bill records don\'t reach these years.',body:`${name} served ${years[0]}–${years[1]}, before the online bill records start (about ${RECORDS_FROM}), so no bills or votes could be read from them. This is a gap in the records, not a clean record.`};
  if(read)return {head:'Waiting: no bills found yet.',body:`${name}'s years in the legislature are covered by the online bill records, but no bills or votes were matched to ${name} yet. This is a gap in the records, not a clean record.`};
  return {head:'Waiting for the first read.',body:`${name}'s years in the legislature are covered by the online bill records, but the bills and votes haven't been read yet. They show here after the next monthly check.`};
}
