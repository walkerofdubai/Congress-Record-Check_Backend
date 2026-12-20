// The Ethics Record's legal record, checked automatically (since Dec. 3, 2026, the owner's call): for everyone graded
// without a reviewed one (each senator, House member and member-elect without a full profile), the official records
// are searched for their name, and when none of them names them the legal record counts as reviewed, with no case
// ("Reviewed automatically, no case found"). An FEC case found is decided by its recorded outcome, from the search
// result or the case's own page (since Dec. 4, 2026); an ethics committee record waits to be read and decided
// individually (data/legal-review-queue.json; the decisions in data/legal-reviews.json).
// The records searched, all free and public:
//   House Ethics Committee   its statements and reports (ethics.house.gov), every page, each one's text
//   Office of Congressional  its referrals and reports to the House Ethics Committee, every Congress since the 111th
//     Conduct                (conduct.house.gov, the Office of Congressional Ethics until 2025)
//   Senate Ethics Committee  its letters to members and press releases (ethics.senate.gov)
//   FEC enforcement          cases naming them or their campaign as a respondent: Matters Under Review, alternative
//                            dispute resolutions and administrative fines (the FEC's legal search; needs FEC_API_KEY,
//                            or FEC_API_KEY=header in a cloud session whose network secrets send it as X-Api-Key)
// A name counts as found when the record names someone with their last name and either their first name (or a form of
// it: Nick for Nicholas, Bill for William) or no first name at all; a different first name is someone else. A search
// that can't finish (a site down, an FEC search with more cases than it returns) finds nothing for no one: those people
// wait for the next run. Court records and news coverage aren't searched (a person's review covers them), and the note
// on each profile says so.
// Writes public/legal-checks.json (who was checked and nothing found) and data/legal-review-queue.json (what was found).
//   npm run legal:check                     everyone (about 40 minutes: the FEC allows 1,000 searches an hour)
//   npm run legal:check -- --only a,b       only these people
//   npm run legal:check -- --dry-run        print, write nothing
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {download} from './build-super-pac-races.mjs';
import {unzip} from './xlsx.mjs';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=f=>JSON.parse(fs.readFileSync(path.join(ROOT,f),'utf8')),readIf=f=>{try{return read(f);}catch{return null;}};
export const OUT='public/legal-checks.json',QUEUE='data/legal-review-queue.json',CACHE='.local/legal',REVIEWS='data/legal-reviews.json';
export const NOT_THEIRS='data/legal-not-theirs.json';
const UA='public-ledger-research';
export const SOURCES=[
  {key:'house-ethics',t:'House Ethics Committee statements and reports',u:'https://ethics.house.gov/press-releases/'},
  {key:'conduct',t:'Office of Congressional Conduct (formerly Congressional Ethics) referrals and reports',u:'https://conduct.house.gov/reports/investigations'},
  {key:'senate-ethics',t:'Senate Ethics Committee letters and press releases',u:'https://www.ethics.senate.gov/'},
  {key:'fec',t:'FEC enforcement cases (Matters Under Review, alternative dispute resolutions, administrative fines)',u:'https://www.fec.gov/data/legal/search/enforcement/'},
];
export const SEARCHED='the House Ethics Committee\'s statements and reports, the Office of Congressional Conduct\'s referrals, the Senate Ethics Committee\'s letters and press releases, and the FEC\'s enforcement cases';

// ---------- Names ----------
const SUFFIX=/^(?:jr|sr|ii|iii|iv|v)\.?$/i;
// Common short forms whose first letter differs from the name's (the rest match by prefix: Nick, Mike, Greg …).
const NICK={bill:['william'],billy:['william'],will:['william'],bob:['robert'],bobby:['robert'],rob:['robert'],dick:['richard'],rick:['richard'],
  chuck:['charles'],chip:['charles'],ted:['edward','theodore'],ned:['edward'],tony:['anthony'],hank:['henry'],jack:['john'],peggy:['margaret'],
  maggie:['margaret'],betsy:['elizabeth'],liz:['elizabeth'],beth:['elizabeth'],sandy:['sandra','alexander'],sasha:['alexandra'],buddy:['earl'],
  chris:['christopher','christine'],kate:['katherine','kathryn'],katie:['katherine','kathryn'],jim:['james'],jimmy:['james'],
  andy:['andrew'],ed:['edward','edwin'],tom:['thomas'],tim:['timothy'],dan:['daniel'],dave:['david'],don:['donald'],ron:['ronald'],ronny:['ronald'],steve:['steven','stephen'],
  pat:['patrick','patricia'],joe:['joseph'],larry:['lawrence'],harry:['harold','henry'],hal:['harold','henry'],jerry:['gerald','jerome'],
  lou:['louis'],mike:['michael'],matt:['matthew'],nick:['nicholas'],greg:['gregory'],ben:['benjamin'],sam:['samuel'],vicky:['victoria'],
  debbie:['deborah'],deb:['deborah'],sue:['susan'],jen:['jennifer'],jenny:['jennifer'],becca:['rebecca'],abby:['abigail'],ali:['alison','alexandra']};
const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[’]/g,"'").trim();
const lc=s=>norm(s).toLowerCase();
// A person's names: last (as the site writes it, e.g. "Van Orden", "Cherfilus-McCormick") and the given names (every
// other part of their full name, initials included).
export function namesOf(p){
  const last=norm(p.short||String(p.name||'').split(/\s+/).filter(t=>!SUFFIX.test(t)).pop()||'');
  const lastWords=new Set(lc(last).split(/[\s-]+/));
  const given=norm(p.name).replace(/["“”(][^"“”)]*["“”)]/g,' ').split(/[\s,]+/).map(t=>t.replace(/\.$/,'')).filter(t=>t&&!SUFFIX.test(t)&&!lastWords.has(lc(t)));
  const nick=(String(p.name||'').match(/["“(]([^"”)]+)["”)]/)||[])[1];
  // their middle initial: congress-legislators' middle name (p.middle), else an initial after their first name
  const mid=lc(p.middle||'')[0]||given.slice(1).map(t=>lc(t)).find(t=>t.length===1)||null;
  return {last,given:[...given,...(nick?[norm(nick)]:[])].map(lc),...(mid?{mid}:{})};
}
// Whether a word in front of their last name is one of their given names, or a form of one.
export function givenMatch(word,given){
  const w=lc(word).replace(/\.$/,'');if(!w)return false;
  return given.some(g=>{
    if(g===w)return true;
    // an initial in the record matches a name's first letter; their own middle initial matches only an initial
    if(w.length===1)return w===g[0];
    if(g.length===1)return false;
    if(w.length>=3&&g.length>=3&&(g.startsWith(w)||w.startsWith(g)))return true;
    return (NICK[w]||[]).includes(g)||(NICK[g]||[]).includes(w);
  });
}
const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
// Words around a name that aren't a first name (committee names: "Friends of Jason Smith", "Smith for Congress").
const NOT_GIVEN=/^(?:of|for|the|and|friends|committee|congress|senate|campaign|victory|fund|pac|inc|llc|people|citizens|elect|re-elect|reelect|team|representative|rep|congressman|congresswoman|senator|sen|delegate|commissioner|resident|regarding|matter|honorable|hon|mr|mrs|ms|dr|former|statement|treasurer|in|his|her|official|capacity|as)$/i;
// Whether a text names this person. Their last name, as written (capitalized: "Capitol Hill" and "the Department of
// Justice" name no one), counts when the word in front is one of their first names (or a form of one, or its initial),
// or, with no first name in front, when a title is ("Representative Collins", "Mr. Collins") or the text is a short
// name of its own (loose: an FEC respondent, "Collins for Senate"). "Smith, Jason" counts by the names after the comma.
// A different first name is someone else, and so is a committee's chair or ranking member signing ("Chairman Guest").
const SIGNER=/^(?:chairman|chairwoman|chair|vice|ranking|member)$/i;
// (Mr., Ms. and Dr. are left out since Dec. 4, 2026: the committees' statements call members Representative or Senator,
// and Mr. or Ms. is their staff, "Mr. Kim")
const TITLE=/^(?:rep|representative|congressman|congresswoman|senator|sen|delegate|commissioner|hon|honorable)\.?$/i;
const caps=t=>{const L=t.replace(/[^A-Za-z]/g,'');return L.length>3&&L.replace(/[^A-Z]/g,'').length/L.length>0.6;};
const titleCase=t=>t.toLowerCase().replace(/\b([a-z])/g,c=>c.toUpperCase());
export function names(text,p,ns=namesOf(p),{loose=false}={}){
  let t=norm(text);if(!ns.last)return false;if(caps(t))t=titleCase(t);
  const re=new RegExp(`(^|[^A-Za-z'-])${esc(ns.last).replace(/[\s-]+/g,'[\\s-]+')}(?![A-Za-z'-])`,'g');
  const word=w=>(w||'').replace(/[,.;:]$/,'');
  let m;while((m=re.exec(t))){
    const before=t.slice(0,m.index+m[1].length).trim().split(/\s+/).filter(Boolean),prev=word(before.pop()),prev2=word(before.pop()),prev3=word(before.pop());
    if([prev,prev2,prev3].some(w=>SIGNER.test(w))&&!TITLE.test(prev2)&&!TITLE.test(prev))continue;
    const head=t.slice(0,m.index+m[1].length);
    // the committee's chair or ranking member by title, "the Ranking Member, Representative Linda T. Sanchez" (Dec. 4, 2026)
    if(/\b(?:Chair(?:man|woman)?|Ranking (?:Republican |Minority )?Member|Vice Chair(?:man|woman)?),?\s+(?:the\s+)?(?:(?:Representative|Rep\.|Senator|Sen\.)\s+)?(?:[A-Z][A-Za-z.'-]*\s+){0,2}$/.test(head))continue;
    // their last name in another name's given-name place, "Priest, W. Allen" (since Dec. 4, 2026)
    const inv=/([A-Z][A-Za-z'-]+),\s+(?:[A-Z][A-Za-z.'-]*\s+){0,2}$/.exec(head);
    if(inv&&!NOT_GIVEN.test(inv[1])&&!TITLE.test(inv[1]))continue;
    // a first name decides; an initial counts only when no first name is given ("Adams, A. Bruce" isn't Alma S. Adams)
    // (words in reading order; a first name followed by a different middle initial than theirs is someone else: "Jordan,
    // James M." isn't Jim Jordan, James Daniel Jordan; since Dec. 4, 2026)
    const bare=w=>w.replace(/\.$/,'');
    const decide=ws=>{const full=ws.filter(w=>bare(w).length>1);
      // initials only, "Smith, C C": a second initial that isn't their middle initial is someone else (Christopher H. Smith, not C. C. Smith; Dec. 16, 2026)
      if(!full.length&&ns.mid&&ws.length>=2&&bare(ws[1]).length===1&&lc(bare(ws[1]))!==ns.mid)return false;
      if(ns.mid&&full.length){const i=ws.findIndex(w=>bare(w).length>1&&givenMatch(w,ns.given)),nx=i>=0?ws[i+1]:null;if(nx&&bare(nx).length===1&&lc(bare(nx))!==ns.mid)return false;}
      return (full.length?full:ws).some(w=>givenMatch(w,ns.given));};
    const comma=/^,\s*((?:["“]?[A-Z][A-Za-z.'-]*["”]?\s*){1,4})/.exec(t.slice(m.index+m[0].length));
    if(comma){const ws=comma[1].trim().split(/\s+/).map(w=>w.replace(/["“”]/g,'')).filter(w=>w&&!NOT_GIVEN.test(w.replace(/\.$/,'')));if(ws.length){if(decide(ws))return true;continue;}}
    const isName=w=>/^[A-Z][A-Za-z.'-]*$/.test(w)&&!NOT_GIVEN.test(w.replace(/\.$/,''))&&!TITLE.test(w);
    // "Rep. Mike Collins", "Jason Smith for Congress", "Nicholas J. Begich": the word (or two) in front
    if(isName(prev)){if(decide([prev2,prev].filter(isName)))return true;continue;}
    // with no first name of theirs in front: their last name could be someone else's first ("Representative James E.
    // Clyburn", "Jack Graham for U.S. Senate", "Kim Klacik for Congress"); a name-like word right after it is that
    // person's last name (since Dec. 4, 2026)
    const next=/^\s+([A-Z][A-Za-z.'-]*)/.exec(t.slice(m.index+m[0].length))?.[1]?.replace(/[,.;:]$/,'');
    if(next&&(next.length===1||isName(next))&&!SUFFIX.test(next)&&!TITLE_WORDS.test(next))continue;
    if(loose||TITLE.test(prev))return true;
  }
  return false;
}
// Capitalized words of a title that aren't a name ("Senator Collins Public Letter of Admonition").
const TITLE_WORDS=/^(?:public|letter|letters|statement|statements|report|reports|regarding|admonition|investigation|investigations|referral|review|committee|ethics|inquiry|resolution|press|release|notice|office|act|announces|announcement|matter|case|complaint|says|said)$/i;
// Sentences that only name the members of an investigative subcommittee ("Representative X will serve as its chair"),
// not the person investigated, who the statement's title names (since Dec. 4, 2026).
const PANEL_ROLE=/\b(?:consist|consists|serve|serves|served|serving|chair|chairman|chairwoman|ranking|members?|appointed|composed)\b/i;
// (sentences end at a period or semicolon, but not an initial's or a title's: "Andrew R. Garbarino", "Rep.", "U.S.")
export const sentences=text=>String(text||'').replace(/\b([A-Z]|Rep|Reps|Sen|Mr|Mrs|Ms|Dr|Jr|Sr|St|Hon|No|U\.S)\.(?=\s)/g,'$1\u0007').split(/(?<=[.;])\s+/).map(x=>x.replace(/\u0007/g,'.'));
// Whether a text gives their last name with a different first name in front ("Representative Mike Kelly" for Mark Kelly).
export function otherNamed(text,ns){
  const t=norm(text),re=new RegExp(`(^|[^A-Za-z'-])${esc(ns.last).replace(/[\s-]+/g,'[\\s-]+')}(?![A-Za-z'-])`,'g');let m;
  while((m=re.exec(t))){const prev=(t.slice(0,m.index+m[1].length).trim().split(/\s+/).pop()||'').replace(/[,.;:]$/,'');
    if(/^[A-Z][A-Za-z'-]+$/.test(prev)&&!NOT_GIVEN.test(prev)&&!TITLE.test(prev)&&!givenMatch(prev,ns.given))return true;}
  return false;
}
// (and a panel listed in a sentence of its own, "The other two members are…", and a member who stepped aside, "did not
// participate in consideration of … as Gregory Hill is Chief of Staff to Representative McCaul")
const PANEL_ALSO=/\b(?:the other (?:two |three |four )?members (?:are|were|will be)|did not participate in (?:the )?(?:consideration|deliberation)|recused (?:himself|herself|themselves))\b/i;
export const withoutPanel=text=>sentences(text).filter(x=>!(/\b(?:subcommittee|ISC|working group|task force)\b/i.test(x)&&PANEL_ROLE.test(x))&&!PANEL_ALSO.test(x)).join(' ');

// ---------- What's decided without a person ----------
// An FEC case naming them or their campaign, by its recorded outcome (since Dec. 4, 2026, the owner's call, as the full
// profiles' reviews score them): a conciliation agreement, settlement or Reason to Believe finding is a confirmed
// technical finding; dismissed, no reason to believe or no action taken, closed without a finding. Anything else (no
// outcome listed, still open) waits for a person. Returns the case for the profile, or null.
const FEC_FINDING=/Conciliation|Settlement Agreement|Reason to Believe Finding|Civil Penalty/i,FEC_CLOSED=/Dismiss|No Reason to Believe|Take No|Stale|Low Rated/i;
export function fecDecision(x){
  const ds=(x.dispositions||[]).filter(d=>d&&d[0]&&!/^Received from/i.test(d[0]));if(!ds.length)return null;
  const finding=ds.some(d=>FEC_FINDING.test(d[0])),closed=!finding&&ds.every(d=>FEC_CLOSED.test(d[0]));if(!finding&&!closed)return null;
  const pen=Math.max(0,...(x.dispositions||[]).map(d=>Number(d[1])||0)),what=[...new Set(ds.map(d=>d[0]))].join('; ');
  const year=Number(String(x.date||'').slice(0,4))||null;
  return {title:`${x.title.replace(/:\s*$/,'')}${x.respondent&&!x.title.toUpperCase().includes(String(x.respondent).toUpperCase())?` (${x.respondent})`:''}`,type:'FEC enforcement',date:x.date||null,decided:year,
    kind:'technical',auto:true,...(finding?{status:'finding'}:{status:'investigation',stage:'closed'}),
    outcome:finding?`${what}${pen?`; $${pen.toLocaleString('en-US')} civil penalty`:''}`:`Closed without a finding: ${what}`,sources:[{t:'FEC case file',u:x.url}]};
}
// The rest is decided from the case's own page on fec.gov (since Dec. 4, 2026, the owner's call: no FEC case waits for
// a person). The page has what the search result lacks: for an archived case (the 1970s to the 1990s) the outcome of
// the whole case, in its subjects under "enforcement" ("No Action", "Conciliation Agreement"); for a newer one every
// disposition with the respondent it applies to, whether the file was closed, and each settlement or conciliation
// agreement, titled with whom it was made.
//   their own disposition, or an agreement made with them (or the case's only respondent): as above
//   an archived conciliation agreement or civil penalty, every respondent theirs (them, their committee, its treasurer):
//     a confirmed finding; with other respondents the record doesn't say with whom, so closed without a finding
//   archived "No Action", "no further action", dismissed or no jurisdiction, or no outcome listed: closed without a finding
//   a closed file (on the page, or a close date in the search result) with no disposition against them: closed without
//     a finding
//   a file not closed: an unresolved allegation (15 points, × ½ technical) until its outcome is recorded
// Returns the case for the profile, or null when the page can't be read.
const FEC_FIND_A=/Conciliation|Civil Penalty|^payment$|Probable cause|^Reason to believe$|Knowing and willful/i;
const cellsOf=row=>[...row.matchAll(/<td([^>]*)>([\s\S]*?)<\/td>/g)].map(m=>({span:/rowspan/i.test(m[1]),text:text(m[2]),link:text((/<a[^>]*>([\s\S]*?)<\/a>/.exec(m[2])||[])[1]||'')}));
const rowsOf=(h,id)=>{const sec=new RegExp(`<section id="${id}"[\\s\\S]*?<\\/section>`).exec(h)?.[0]||'';return [...sec.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map(m=>cellsOf(m[1])).filter(r=>r.length);};
export function fecPage(html){
  const h=String(html||'');if(!/<h1[^>]*>\s*(?:MUR|ADR|AF)\b/i.test(h)&&!/legal-mur/.test(h))return null;
  const archived=/Archived case/i.test(h);
  // the archived outcome: every subject under "enforcement", in order
  let outcome=[];const at=/<p>\s*enforcement\s*(<ul class="legal-mur__subject-list">)/.exec(h);
  if(at){let depth=0;for(const tok of h.slice(at.index+at[0].length-at[1].length).match(/<\/?ul[^>]*>|<[^>]+>|[^<]+/g)||[]){
    if(/^<ul/i.test(tok))depth++;else if(/^<\/ul/i.test(tok)){if(--depth===0)break;}else if(!/^</.test(tok)&&tok.trim())outcome.push(tok.trim());}}
  // respondents: the archived participants table, else the summary's list
  let respondents=[];
  if(archived){let rel='';for(const r of rowsOf(h,'participants')){if(r.length>1&&r[0].span){rel=r[0].text;r.shift();}if(/^Respondent/i.test(rel))respondents.push(r[0].text);}}
  else{const m=/RESPONDENTS?:\s*<\/strong>([\s\S]*?)<\/p>/.exec(h);respondents=m?text(m[1]).split(/\s*;\s*/).filter(Boolean):[];}
  // dispositions, each with its respondent (a disposition's first row has it, its penalty and the respondent)
  const dispositions=[];let cur=null;
  for(const r of rowsOf(h,'disposition')){if(r[0].span||r.length>=3){cur={disposition:r[0].text,penalty:Number(String(r[1]?.text||'').replace(/[$,]/g,''))||null};dispositions.push({...cur,respondent:r[2]?.text||''});}
    else if(cur)dispositions.push({...cur,respondent:r[0].text});}
  // agreements: the documents filed under settlement or conciliation agreements, by title
  const agreements=[];let type='';
  for(const r of rowsOf(h,'documents')){const t=r.find(c=>c.span);if(t)type=t.text;const link=r.find(c=>c.link)?.link;if(link&&/Settlement Agreement|Conciliation/i.test(type))agreements.push(link);}
  // people named as a committee's treasurer, in its official capacity ("and Julie Johnson in her official capacity as
  // treasurer", "and Vera G. Davis, Treasurer")
  const treasurers=[...new Set([...text(h).matchAll(/((?:[A-Z][A-Za-z.'-]*\s+){1,3}[A-Z][A-Za-z'-]+),?\s+(?:in (?:his|her|their) official capacit(?:y|ies) as (?:assistant )?treasurer|,?\s*(?:as )?(?:assistant )?Treasurer\b)/g)].map(m=>m[1].trim()))];
  const closed=archived||/CLOS(?:E|ING) DATE:\s*<\/strong>\s*\d|CLOS(?:E|ING) DATE:[\s\S]{0,80}?\d{1,2}\/\d{1,2}\/\d{4}|\b(?:c|)lose the file\b/i.test(h);
  return {archived,closed,outcome,respondents,dispositions:dispositions.filter(d=>d.disposition&&d.respondent),agreements,treasurers};
}
export function fecPageDecision(x,page,isThem){
  if(!page)return null;
  const year=Number(String(x.date||'').slice(0,4))||null,base={title:`${x.title.replace(/:\s*$/,'')}${x.respondent&&!x.title.toUpperCase().includes(String(x.respondent).toUpperCase())?` (${x.respondent})`:''}`,
    type:'FEC enforcement',date:x.date||null,kind:'technical',auto:true,sources:[{t:'FEC case file',u:x.url}]};
  const finding=outcome=>({...base,decided:year,status:'finding',outcome}),closed=outcome=>({...base,decided:year,status:'investigation',stage:'closed',outcome});
  if(page.archived){const o=page.outcome,what=o.join('; ');
    if(o.some(t=>FEC_FIND_A.test(t))){const rs=page.respondents.filter(r=>!/;\s*Trs\b|\bTreasurer\b/i.test(r));
      return rs.length&&rs.every(isThem)?finding(`${what} (the FEC's archived record)`):closed(`Closed: the FEC's archived record shows ${what} in a case with other respondents, without saying with whom; counted as closed without a finding`);}
    return closed(o.length?`Closed without a finding: ${what} (the FEC's archived record)`:'Closed: the FEC\'s archived record lists no outcome; counted as closed without a finding');}
  const mine=page.dispositions.filter(d=>isThem(d.respondent)),pen=Math.max(0,...mine.map(d=>d.penalty||0)),what=[...new Set(mine.map(d=>d.disposition))].join('; ');
  if(mine.some(d=>FEC_FINDING.test(d.disposition)))return finding(`${what}${pen?`; $${pen.toLocaleString('en-US')} civil penalty`:''}`);
  const deal=page.agreements.find(a=>a.split(/\s+and\s+|,\s*|\s*\/\s*/).some(isThem)||isThem(a));
  if(deal||(page.agreements.length&&page.respondents.length===1&&isThem(page.respondents[0])))return finding(`Settlement or conciliation agreement${deal?`: ${deal}`:''}`);
  if(page.closed||x.closed)return closed(mine.length?`Closed without a finding: ${what}`:'Closed without a finding: the Commission closed the file with no disposition against them');
  return {...base,status:'allegation',outcome:'Open: no outcome recorded yet'};
}

// A person's reviews (data/legal-reviews.json): {cases: [their cases, as a full profile's], records: [the URLs read: each
// a case above, or not about them]}, each record read and decided individually. A reviewed record doesn't wait again.

// ---------- Their own campaign committees ----------
// Every principal campaign committee's name by candidate ID, from the FEC's committee files for each cycle since 2000
// (cmYY.zip, kept in dir; the current cycle's read again weekly): byCand, candidate ID → Map(committee name → the first
// cycle it's in the files under them); first, their first cycle; byName, a committee name (cmteKey) → Map(candidate ID →
// {first, last}: the cycles it's in the files under them), to tell a name only they used, when it was used, from one
// another candidate used at the same time (a key starting "=" is the full name, cycle kept: cmteFull). complete: every
// file was read.
export async function campaignCommittees(dir,{from=2000,to=2026,log=console.log}={}){
  const byCand=new Map(),first=new Map(),byName=new Map();let complete=true;
  for(let y=from;y<=to;y+=2){const yy=String(y).slice(2),file=path.join(dir,`cm${yy}.zip`);
    try{if(y===to||!fs.existsSync(file))await download(file,`https://www.fec.gov/files/bulk-downloads/${y}/cm${yy}.zip`,false);
      const txt=[...unzip(fs.readFileSync(file)).values()].find(Boolean)?.toString('utf8')||'';
      for(const line of txt.split('\n')){const v=line.split('|'),cand=(v[14]||'').trim(),name=(v[1]||'').trim();if(cand&&name){const m=byCand.get(cand)||byCand.set(cand,new Map()).get(cand);if(!m.has(name)||y<m.get(name))m.set(name,y);if(!first.has(cand)||y<first.get(cand))first.set(cand,y);
        for(const k of new Set([cmteKey(name),`=${cmteFull(name)}`])){const by=byName.get(k)||byName.set(k,new Map()).get(k),span=by.get(cand);
          if(!span)by.set(cand,{first:y,last:y});else{span.first=Math.min(span.first,y);span.last=Math.max(span.last,y);}}}}}
    catch(e){complete=false;log(`  committees ${y}: couldn't be read (${e.message})`);}}
  return {byCand,first,byName,complete};
}
// A person's FEC candidate IDs: the site's, and every one congress-legislators lists for them (by bioguide ID).
export function fecIdsOf(p,legislators=new Map()){return [...new Set([p.fecCand,...(legislators.get(p.bioguide)||[])].filter(Boolean))];}

// ---------- Fetching ----------
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function get(url,{json=false,tries=3,wait=800}={}){
  for(let i=0;i<tries;i++){
    try{const r=await fetch(url,{headers:{'User-Agent':UA,'Accept':json?'application/json':'text/html'},redirect:'follow'});
      if(r.status===404)return null;
      if(r.status===429){await sleep(60000);continue;}
      if(!r.ok)throw new Error(`HTTP ${r.status}`);
      const body=json?await r.json():await r.text();await sleep(wait);return body;}
    catch(e){if(i===tries-1)throw new Error(`${url}: ${e.message}`);await sleep(3000*(i+1));}
  }
  throw new Error(`${url}: rate limited`);
}
const cacheFile=k=>path.join(ROOT,CACHE,k);
function cached(k){try{return JSON.parse(fs.readFileSync(cacheFile(k),'utf8'));}catch{return null;}}
function keep(k,v){fs.mkdirSync(path.dirname(cacheFile(k)),{recursive:true});fs.writeFileSync(cacheFile(k),JSON.stringify(v));return v;}
const hash=s=>crypto.createHash('sha1').update(s).digest('hex').slice(0,16);
const text=html=>String(html||'').replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi,' ').replace(/<[^>]+>/g,' ').replace(/&#8211;|&ndash;/g,'–').replace(/&#8217;|&rsquo;/g,'’').replace(/&amp;/g,'&').replace(/&nbsp;|&#160;/g,' ').replace(/&#\d+;|&\w+;/g,' ').replace(/\s+/g,' ').trim();

// The House Ethics Committee: each listing page's items ({title, url, date}).
export function houseEthicsList(html,base='https://ethics.house.gov'){
  const out=[],re=/<h2 class="grid-section__list-title">\s*<a href="([^"]+)"[^>]*>([\s\S]*?)<\/a>\s*<\/h2>\s*(?:<div[^>]*>\s*<time datetime="([^"]*)")?/g;let m;
  const iso=d=>{const t=Date.parse(`${d} 12:00 UTC`);return d&&Number.isFinite(t)?new Date(t).toISOString().slice(0,10):d||null;};
  while((m=re.exec(html)))out.push({title:text(m[2]),url:new URL(m[1],base).href,date:iso(m[3])});
  return out;
}
export async function houseEthics(){
  const items=[];
  for(const list of ['https://ethics.house.gov/press-releases/','https://ethics.house.gov/category/committee-reports/']){
    for(let n=1;n<400;n++){
      const html=await get(n===1?list:`${list}page/${n}/`);if(!html)break;
      const page=houseEthicsList(html);if(!page.length)break;
      items.push(...page);
    }
  }
  // each item's own text, once (kept in .local/legal/pages)
  for(const it of items){const k=`pages/${hash(it.url)}.json`;let c=cached(k);if(!c){const h=await get(it.url);c=keep(k,{text:text(h).slice(0,20000)});}it.text=c.text;}
  return items;
}
// The Office of Congressional Conduct: the referrals and reports linked from each Congress's page.
export function conductList(html,base='https://conduct.house.gov'){
  const out=[],re=/<a href="(\/reports\/investigations\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/g;let m;
  while((m=re.exec(html))){const t=text(m[2]);if(t)out.push({title:t,url:new URL(m[1],base).href,date:null});}
  return out;
}
export async function conduct(){
  const pages=['https://conduct.house.gov/reports/investigations',...Array.from({length:8},(_,i)=>`https://conduct.house.gov/reports/${111+i}th-congress-investigations`)];
  const items=[];for(const u of pages){const h=await get(u);if(h)items.push(...conductList(h));}
  // the link's own words name them too ("occ-referral-regarding-rep-lance-gooden"), written as a name would be
  const slug=u=>u.split('/').pop().split('-').filter(w=>!/^\d+$/.test(w)).map(w=>w[0].toUpperCase()+w.slice(1)).join(' ');
  const seen=new Set();return items.filter(x=>!seen.has(x.url)&&seen.add(x.url)).map(x=>({...x,text:slug(x.url)}));
}
// The Senate Ethics Committee: every post (letters to members, press releases), with its text.
export async function senateEthics(){
  const items=[];
  for(let n=1;n<50;n++){
    const page=await get(`https://www.ethics.senate.gov/wp-json/wp/v2/posts?per_page=100&page=${n}&_fields=date,link,title,content`,{json:true}).catch(e=>{if(n>1&&/HTTP 400/.test(e.message))return null;throw e;});
    if(!Array.isArray(page)||!page.length)break;
    items.push(...page.map(p=>({title:text(p.title?.rendered),url:p.link,date:String(p.date||'').slice(0,10)||null,text:text(p.content?.rendered).slice(0,20000)})));
    if(page.length<100)break;
  }
  return items;
}
// FEC enforcement: the cases with a respondent of their last name (one search each), and whether every case came back.
export function fecCases(res){
  const out=[];let complete=true;
  for(const [kind,label,path] of [['murs','Matter Under Review','matter-under-review'],['adrs','Alternative dispute resolution','alternative-dispute-resolution'],['admin_fines','Administrative fine','administrative-fine']]){
    const hits=res?.[kind]||[];if((res?.[`total_${kind}`]||0)>hits.length)complete=false;
    for(const h of hits)out.push({kind:label,no:h.no||h.case_serial,title:`${label} ${h.no||h.case_serial}: ${h.name||''}`.trim(),url:h.url?`https://www.fec.gov${h.url}`:`https://www.fec.gov/data/legal/${path}/${h.no}/`,
      date:String(h.close_date||h.open_date||h.final_determination_date||'').slice(0,10)||null,respondents:[...(h.respondents||[]),...(h.non_monetary_terms_respondents||[]),h.name].filter(Boolean),
      status:h.case_status||null,closed:!!(h.close_date||h.final_determination_date),dispositions:(h.dispositions||[]).map(d=>({respondent:d.respondent||null,disposition:d.disposition||null,penalty:d.penalty??null}))});
  }
  return {cases:out,complete:!!res&&complete};
}
// The first year a case by committee name alone can be theirs: their first committee's cycle in the FEC's files, unless
// that's the files' first (2000), which says only that it's older; then two years before they first took office
// (served: {H, S} start dates; Steny Hoyer's 1980s cases are his). Taking office earlier than their first committee
// moves it back too. null: no bound.
const CM_FROM=2000;
export function campaignSince(firstCm,served={}){
  const took=[served?.H,served?.S].filter(Boolean).map(d=>Number(String(d).slice(0,4))-2).filter(Number.isFinite);
  return firstCm&&firstCm>CM_FROM?Math.min(firstCm,...took):took.length?Math.min(...took):null;
}
// A case's page, read (fecPage) and kept: a closed case's for good, an open one's for a week (PAGE_V: what's read from
// it; a page kept by an earlier version is read again).
const PAGE_V=2;
async function fecPageOf(h){
  const u=String(h.url).replace('https://www.fec.gov/legal/','https://www.fec.gov/data/legal/'),k=`fec-pages/${hash(u)}.json`,c=cached(k);
  if(c&&c.v===PAGE_V&&(c.page?.closed||Date.now()-c.at<7*864e5))return c.page;
  const html=await get(u,{wait:700});const page=html?fecPage(html):null;if(page)keep(k,{v:PAGE_V,at:Date.now(),url:u,page});return page;
}
// One search for their last name (shared by everyone with it), each kind of case paged to 600 hits.
async function fec(p,ns,key){
  const k=`fec/${hash(lc(ns.last))}.json`,c=cached(k);
  if(c&&Date.now()-c.at<25*864e5)return c.res;
  // (FEC_API_KEY=header: the key isn't in the address; a cloud session's network adds it as the X-Api-Key header)
  const url=from=>`https://api.open.fec.gov/v1/legal/search/?${key==='header'?'':`api_key=${encodeURIComponent(key)}&`}case_respondents=${encodeURIComponent(ns.last)}&hits_returned=200&from_hit=${from}`;
  const res=await get(url(0),{json:true,wait:3700,tries:6});
  for(let from=200;from<600;from+=200){
    if(!['murs','adrs','admin_fines'].some(t=>(res[`total_${t}`]||0)>from))break;
    const more=await get(url(from),{json:true,wait:3700,tries:6});
    for(const t of ['murs','adrs','admin_fines'])res[t]=[...(res[t]||[]),...(more?.[t]||[])];
  }
  keep(k,{at:Date.now(),res});return res;
}

// What names a person, from every source read: [{source, title, url, date}].
// cmtes: their own campaign committees' names (the FEC's committee files, by their candidate IDs), for an FEC respondent
// with no first name ("Collins for Senator"). Since Dec. 4, 2026 an FEC respondent counts only with their first name (or
// "Last, First") or as one of their own committees: a committee with no first name had matched every namesake.
// (a cycle in the name doesn't make it another committee: "McConnell Senate Committee '90" is "McConnell Senate Committee")
export const cmteKey=n=>String(n||'').toUpperCase().replace(/&/g,' AND ').replace(/[^A-Z0-9 ]+/g,' ').replace(/\b(?:INC|THE|COMMITTEE|CMTE|\d{1,2}|(?:19|20)\d{2})\b/g,' ').replace(/\s+/g,' ').trim();
// The name with its cycle kept, for an exact match: "Sanders for Congress 2000" was Bernie Sanders's alone, while
// "Sanders for Congress" was also a Pennsylvania candidate's then.
export const cmteFull=n=>String(n||'').toUpperCase().replace(/&/g,' AND ').replace(/[^A-Z0-9 ]+/g,' ').replace(/\b(?:INC|THE|COMMITTEE|CMTE)\b/g,' ').replace(/\s+/g,' ').trim();
// since: the first cycle one of their committees is in the FEC's files; a case before it, by committee name alone, is
// another candidate's ("Beatty for Congress Committee" in 1989 isn't Joyce Beatty's, who first ran in 2012).
// served: when they first took office in each chamber ({H: '2009-01-06', S: …}, congress-legislators' terms): the House
// committees' records count only for someone who served in the House, the Senate committee's for a senator, and a dated
// record only from when they took office (Rep. Rob Menendez isn't the senator the Senate committee wrote to in 2018).
// A record whose title names someone else of their last name ("Representative Mike Kelly") isn't about them, even where
// its text says only "Representative Kelly".
// Whether a respondent's name is one of their own campaign committees (cmtes: names, or {name, first}).
const cmteName=c=>typeof c==='string'?c:c?.name;
// (a name of 6 or 7 letters only exactly, "Schumer '98"; a longer one also inside a respondent's name)
const cmteFits=(k,c)=>c.length>=6&&(k===c||c.length>=8&&(k.startsWith(`${c} `)||k.includes(` ${c} `)||k.endsWith(` ${c}`)));
// ns: their names; a committee name of theirs counts inside a respondent's name, or with its cycle taken out, only with one
// of them in it ("Lofgren for Congress", "Ro for Congress"), not one with none ("Congress 2000", which would match every
// "… for Congress"); its exact full name always counts ("MAD 4 PA PAC" is Madeleine Dean's).
const NAME_WORDS=ns=>ns?new Set([...norm(ns.last).toUpperCase().split(/[\s-]+/),...ns.given.filter(g=>g.length>=2).map(g=>norm(g).toUpperCase())]):null;
const withName=(key,words)=>!words||key.split(' ').some(w=>words.has(w));
export function ownCommittee(cmtes=[],ns=null){const words=NAME_WORDS(ns),own=[...new Set(cmtes.map(c=>cmteKey(cmteName(c))))].filter(k=>withName(k,words)),full=new Set(cmtes.map(c=>cmteFull(cmteName(c))).filter(f=>f.length>=6));
  return r=>{const k=cmteKey(r);return full.has(cmteFull(r))||own.some(c=>cmteFits(k,c));};}
// The committee of theirs the respondent's name is ({key, first}: its first cycle, 0 when not known), or null.
export function committeeOf(cmtes=[],ns=null){
  const words=NAME_WORDS(ns),all=cmtes.map(c=>({key:cmteKey(cmteName(c)),full:cmteFull(cmteName(c)),first:typeof c==='object'?Number(c.first)||0:0})),own=all.filter(c=>withName(c.key,words));
  return r=>{const f=cmteFull(r),exact=all.filter(c=>c.full.length>=6&&(c.full!==c.key||!withName(c.key,words))&&c.full===f);
    // the full name, cycle kept, first ("=" marks its key in the committee files' index)
    if(exact.length){const e=exact.reduce((a,b)=>b.first<a.first?b:a);return {...e,key:`=${e.full}`};}
    const k=cmteKey(r),m=own.filter(({key:c})=>cmteFits(k,c));return m.length?m.reduce((a,b)=>b.first<a.first?b:a):null;};
}
// Whether a text names someone else of their last name: first names in front, none of them theirs ("Garret Graves for
// Congress", "Peter David Schiff"), or after a comma ("Moran, James" for Jerry Moran). Any one of theirs is them:
// "Maxwell Alejandro Frost", "Cruz, Rafael Edward \"Ted\"", "Smith, David Adrian" (Adrian Smith).
const ALIAS=/^(?:fka|aka|nka|dba|formerly)$/i;
export function anotherNamed(text,ns){
  let t=norm(text);if(caps(t))t=titleCase(t);
  const L=esc(ns.last).replace(/[\s-]+/g,'[\\s-]+'),ok=w=>w.length>1&&!NOT_GIVEN.test(w)&&!TITLE.test(w)&&!ALIAS.test(w);
  const c=new RegExp(`(?:^|[^A-Za-z'-])${L},\\s*((?:["“]?[A-Z][A-Za-z.'-]*["”]?\\s*){1,4})`).exec(t);
  if(c){const ws=c[1].split(/\s+/).map(w=>w.replace(/["“”]/g,'').replace(/\.$/,'')).filter(ok);if(ws.length&&!ws.some(w=>givenMatch(w,ns.given)))return true;}
  const re=new RegExp(`(^|[^A-Za-z'-])${L}(?![A-Za-z'-])`,'g');let m;
  while((m=re.exec(t))){const before=t.slice(0,m.index+m[1].length).trim().split(/\s+/),ws=[];
    for(let i=before.length-1;i>=0&&ws.length<3;i--){const w=before[i].replace(/^[("“]+|[,.;:)"”]+$/g,'');
      if(/^[A-Z]$/.test(w))continue;if(/^[A-Z][A-Za-z'-]+$/.test(w)&&ok(w))ws.unshift(w);else break;}
    if(ws.length&&!ws.some(w=>givenMatch(w,ns.given)))return true;}
  return false;
}
const TREASURER=/;\s*Trs\b|\btreasurer\b/i;
// A re-election committee for a senator or a congressman ("Committee to Re-Elect Senator Kennedy") is someone's who held
// that office by then: Ted Kennedy's, not John Kennedy's (a senator since 2017).
const reElectOk=(r,year,served)=>{const m=/\bre-?\s?elect\s+(senator|sen\.|congressman|congresswoman|representative|rep\.)/i.exec(r);
  if(!m||!served||!year)return true;const from=served[/^sen/i.test(m[1])?'S':'H'];return !!from&&Number(String(from).slice(0,4))<=year;};
// cmIndex: the committee files' names (campaignCommittees' byName) and ids, their candidate IDs: a committee name another
// candidate had at the time too ("Moran for Congress" was Jerry Moran's and Jim Moran's in the 2000s) counts only in a
// case that names them too; one only they had then counts as it is, whoever else of their last name the case names (its
// treasurer: Tom Casten for Sean Casten), and Betsy Markey's 2008 "Markey for Congress" doesn't make Ed Markey's 2001
// case anyone else's. Without cmIndex, a committee-name match doesn't count in a case naming another person of their last name.
// born: the year they were born; an FEC case from before they turned 25, old enough for the House, isn't theirs (Rep. Don
// Davis was 20 when "Don Davis for Congress" settled in 1991). Since Dec. 4, 2026 too: a respondent naming someone else of
// their last name isn't them, a committee-name match doesn't count in a case naming another person of their last name or
// from before that committee was theirs (Peter Schiff's 2010 "Schiff for Senate" isn't Adam Schiff's, whose committee by
// that name began in 2023), and a match by their name alone in someone else's case is marked person, for the page to show
// whether they're only named as that committee's treasurer.
// "Last, First M" respondents: one with their first name and a middle initial that isn't theirs, and one that spells their middle initial.
const midOf=x=>{const m=/^[^,]+,\s*([A-Za-z.'-]+)\s+([A-Za-z])\b/.exec(norm(x));return m?{first:m[1].replace(/\.$/,''),mid:lc(m[2])}:null;};
export function rivalRespondent(respondents,r,ns){return respondents.some(x=>x!==r&&!/\btreasurer\b|;\s*Trs/i.test(x)&&(()=>{const m=midOf(x);return m&&m.mid!==ns.mid&&givenMatch(m.first,ns.given)&&new RegExp(`^${esc(ns.last)}\\b`,'i').test(norm(x));})());}
export function confirmsMiddle(x,ns){const m=midOf(x);return !!m&&m.mid===ns.mid&&givenMatch(m.first,ns.given)&&new RegExp(`^${esc(ns.last)}\\b`,'i').test(norm(x));}
export function found(p,{items={},fecRes=null,cmtes=[],looseFec=false,since=null,served=null,born=null,cmIndex=null,ids=[],shareLast=false}={}){
  const ns=namesOf(p),out=[],ownCmte=ownCommittee(cmtes,ns),cmteOf=committeeOf(cmtes,ns);
  // another candidate's committee by that name in the files around the case's year (one first listed in 2000, the files'
  // first cycle, may be older)
  const shared=(key,year)=>!cmIndex||[...(cmIndex.get(key)||new Map())].some(([id,sp])=>!ids.includes(id)&&(!year||!sp||typeof sp!=='object'||(year>=(sp.first>CM_FROM?sp.first-2:-Infinity)&&year<=sp.last+2)));
  // (each record's text without the panel's sentences, worked out once)
  for(const [source,list] of Object.entries(items)){
    const ch=source==='senate-ethics'?'S':'H',from=served?served[ch]:undefined;
    if(served&&!from)continue;
    for(const it of list||[]){
      if(from&&it.date&&String(it.date)<from)continue;
      if(it.plain==null)it.plain=withoutPanel(it.text);
      const inTitle=names(it.title,p,ns);
      if(!inTitle&&otherNamed(it.title,ns))continue;
      if(inTitle||names(it.plain,p,ns))out.push({source,title:it.title,url:it.url,date:it.date||null});}}
  if(fecRes)for(const c of fecCases(fecRes).cases){
    const year=Number(String(c.date||'').slice(0,4))||null;
    if(born&&year&&year<born+25)continue;
    const early=since&&year&&year<since-1;
    const named=()=>c.respondents.some(x=>!anotherNamed(x,ns)&&names(x,p,ns)),another=()=>c.respondents.some(x=>!TREASURER.test(x)&&anotherNamed(x,ns));
    const byCmte=r=>{if(early)return false;const m=cmteOf(r);if(!m||(m.first>CM_FROM&&year&&year<m.first-2))return false;
      return !shared(m.key,year)||(cmIndex?named():!another());};
    const r=c.respondents.find(r=>reElectOk(r,year,served)&&!anotherNamed(r,ns)&&(names(r,p,ns,{loose:looseFec&&!shareLast})||byCmte(r)));if(!r)continue;
    // another respondent with their first name and a different middle initial ("Davis, Donald S." beside "Davis, Don; Treasurer") is the person a shorter name means, unless a respondent confirms their own middle initial or committee (Dec. 16, 2026)
    if(ns.mid&&rivalRespondent(c.respondents,r,ns)&&!c.respondents.some(x=>ownCmte(x)||confirmsMiddle(x,ns)))continue;
    const person=/^[^,]+,\s*[A-Z]/.test(r)&&!c.respondents.some(x=>ownCmte(x));
    out.push({source:'fec',title:c.title,url:c.url,date:c.date,kind:c.kind,no:c.no,respondent:r,status:c.status,closed:c.closed,...(person?{person:true}:{}),dispositions:c.dispositions.filter(d=>!d.respondent||d.respondent===r||names(d.respondent,p,ns)||ownCmte(d.respondent)).map(d=>[d.disposition,d.penalty]).slice(0,6)});
  }
  return out;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const args=process.argv.slice(2),dry=args.includes('--dry-run'),only=(args[args.indexOf('--only')+1]||'').split(',').filter(Boolean),onlyOn=args.includes('--only');
  const key=process.env.FEC_API_KEY||'';
  if(!key&&!dry){console.log('The FEC search needs FEC_API_KEY (in .dev.vars, as for the other FEC jobs; FEC_API_KEY=header where the network adds it). Nothing written.');process.exit(1);}
  const research=read('public/research.json'),reviewed=new Set([...(research.members||[]),...(research.cands||[]),...(research.featured||[])].filter(p=>p.ethicsSearched).map(p=>p.id));
  const people=[...read('public/senate.json').senators.map(x=>({...x,chamber:'S'})),...read('public/house.json').members.map(x=>({...x,chamber:'H'})),...(readIf('public/members-elect.json')?.members||[])]
    .filter((p,i,a)=>!reviewed.has(p.id)&&a.findIndex(q=>q.id===p.id)===i&&(!onlyOn||only.includes(p.id)));
  const today=new Date().toISOString().slice(0,10);
  console.log(`Reading the House Ethics Committee, the Office of Congressional Conduct and the Senate Ethics Committee…`);
  const items={},failed=[];
  for(const [k,fn] of [['house-ethics',houseEthics],['conduct',conduct],['senate-ethics',senateEthics]]){
    try{items[k]=await fn();console.log(`  ${k}: ${items[k].length} records`);}catch(e){failed.push(k);console.log(`  ${k}: couldn't be read (${e.message}); no one is marked as checked this run`);}
  }
  // their own campaign committees, so an FEC respondent with no first name ("Collins for Senator") is told apart
  const bulk=process.env.FEC_BULK_DIR||path.join(ROOT,'.local','fec-bulk');fs.mkdirSync(bulk,{recursive:true});
  const cm=key?await campaignCommittees(bulk,{from:CM_FROM,to:Number(readIf('data/config.json')?.cycle)||2026}):{byCand:new Map(),complete:false};
  const legislators=new Map(),terms=new Map(),middles=new Map(),births=new Map();
  for(const f of ['legislators-current.json','legislators-historical.json']){
    try{const file=path.join(bulk,f);if(!fs.existsSync(file))await download(file,`https://raw.githubusercontent.com/unitedstates/congress-legislators/gh-pages/${f}`,false);
      for(const l of JSON.parse(fs.readFileSync(file,'utf8')))if(l.id?.bioguide){legislators.set(l.id.bioguide,l.id.fec||[]);if(l.name?.middle)middles.set(l.id.bioguide,l.name.middle);if(l.bio?.birthday)births.set(l.id.bioguide,Number(l.bio.birthday.slice(0,4)));
        const first=t=>(l.terms||[]).filter(x=>x.type===t).map(x=>x.start).sort()[0]||null;terms.set(l.id.bioguide,{H:first('rep'),S:first('sen')});}}catch{}}
  if(key&&!cm.complete)console.log('  Not every committee file could be read: FEC respondents with no first name count for everyone with the last name this run.');
  const prev=readIf(OUT)||{people:{}},queue=readIf(QUEUE)||{people:{}};
  // cases read and found to be someone else's, by hand (data/legal-not-theirs.json): never attached again
  const notTheirs=readIf(NOT_THEIRS)?.people||{};const urlKey0=u=>String(u||'').replace('://www.fec.gov/data/legal/','://www.fec.gov/legal/');
  // how many of the people checked share each last name: a committee with no first name never counts for all of them
  const lastCount=new Map();for(const x of people){const l=lc(namesOf(x).last);lastCount.set(l,(lastCount.get(l)||0)+1);}
  const reviews=readIf(REVIEWS)?.people||{};
  const out={...prev.people},q={...queue.people};let none=0,waits=0,fecFail=0,withCases=0;
  for(let [i,p] of people.entries()){
    if(middles.get(p.bioguide))p={...p,middle:middles.get(p.bioguide)};
    const ns=namesOf(p);let fecRes=null,fecOk=false;
    if(key){try{fecRes=await fec(p,ns,key);fecOk=fecCases(fecRes).complete;}catch(e){fecFail++;}}
    const ids=fecIdsOf(p,legislators),cmtes=ids.flatMap(id=>[...(cm.byCand.get(id)||new Map())].map(([name,first])=>({name,first}))),firsts=ids.map(id=>cm.first?.get(id)).filter(Boolean);
    // when they took office in each chamber (congress-legislators, else the site's own "since"); a member-elect, never
    const t=terms.get(p.bioguide)||{},served={H:t.H||(p.chamber==='H'&&p.since)||null,S:t.S||(p.chamber==='S'&&p.since)||null};
    const since=campaignSince(firsts.length?Math.min(...firsts):null,served);
    const all=found(p,{items,fecRes,cmtes,looseFec:!cm.complete,since,served:terms.size||p.since?served:null,born:births.get(p.bioguide)||null,cmIndex:cm.complete?cm.byName:null,ids,shareLast:(lastCount.get(lc(ns.last))||0)>1}).filter(h=>!(notTheirs[p.id]||[]).some(u=>urlKey0(u)===urlKey0(h.url)));
    // named by their name alone in someone else's case: not theirs when the page names them only as its treasurer
    const hits=[];for(const h of all){if(h.person){const pg=await fecPageOf(h).catch(()=>null);if(pg?.treasurers?.some(t=>names(t,p,ns)))continue;}hits.push(h);}
    // what's settled: the records a person reviewed, and the FEC cases decided by their outcome; the rest waits
    // (an FEC case's link with or without /data/: the search gives either)
    const urlKey=u=>String(u||'').replace('://www.fec.gov/data/legal/','://www.fec.gov/legal/');
    const rev=reviews[p.id]||{},seen=new Set((rev.records||[]).map(urlKey)),auto=[],wait=[];
    const ownCmte=ownCommittee(cmtes,ns);
    for(const h of hits){if(seen.has(urlKey(h.url)))continue;let d=h.source==='fec'?fecDecision(h):null;
      // not decided by the search result: the case's own page decides it
      if(!d&&h.source==='fec'){const isThem=r=>cmteKey(r)===cmteKey(h.respondent)||names(r,p,ns)||ownCmte(r);d=fecPageDecision(h,await fecPageOf(h).catch(()=>null),isThem);}
      if(d)auto.push(d);else wait.push(h);}
    // records the research scan queued (scripts/research-scan.mjs) wait until read, even when this search doesn't find them
    for(const h of queue.people[p.id]?.found||[])if(h.via==='research-scan'&&!seen.has(urlKey(h.url))&&!wait.some(w=>urlKey(w.url)===urlKey(h.url)))wait.push(h);
    const cases=[...(rev.cases||[]),...auto];
    if(wait.length){delete out[p.id];q[p.id]={name:p.name,checked:today,found:wait,...(cases.length?{decided:cases.length}:{})};waits++;}
    // cleared: records naming them that were read and weren't about them (no case), so the page doesn't say none names them
    const cleared=cases.length?0:hits.filter(h=>seen.has(urlKey(h.url))).length;
    if(!wait.length&&!failed.length&&fecOk){out[p.id]=cases.length?{checked:today,cases}:cleared?{checked:today,cases:[],cleared}:today;delete q[p.id];if(cases.length)withCases++;else none++;}
    if(dry&&hits.length)console.log(`  ${p.id}: ${hits.map(h=>`${h.source}: ${h.title.slice(0,90)}`).join(' | ')}`);
    if((i+1)%50===0)console.log(`  ${i+1} of ${people.length}…`);
  }
  console.log(`${people.length} people: ${none} reviewed with no case found, ${withCases} reviewed with their cases decided (FEC outcomes and records read in data/legal-reviews.json), ${waits} with a record naming them that waits to be read${fecFail?`, ${fecFail} whose FEC search failed (next run)`:''}.`);
  if(dry){console.log('Dry run: nothing written.');process.exit(0);}
  fs.writeFileSync(path.join(ROOT,OUT),JSON.stringify({about:`Senators, House members and members-elect whose legal record was checked automatically (scripts/legal-check.mjs, since Dec. 3, 2026): the day, when no case was found, or {checked, cases} with their cases, FEC cases decided by their recorded outcome and records read and decided individually (data/legal-reviews.json); {checked, cases: [], cleared} when the records naming them were read and weren't about them. Searched: ${SEARCHED}. Court records and news coverage aren't searched.`,
    built:today,searched:SEARCHED,sources:SOURCES.map(({t,u})=>({t,u})),people:Object.fromEntries(Object.entries(out).sort())},null,1)+'\n');
  fs.writeFileSync(path.join(ROOT,QUEUE),JSON.stringify({about:'Records that name someone whose legal record is checked automatically (scripts/legal-check.mjs): each waits to be read and decided individually (data/legal-reviews.json), as for a full profile. A name match can be someone else with the same name.',
    built:today,people:Object.fromEntries(Object.entries(q).sort())},null,1)+'\n');
  console.log(`Wrote ${OUT} and ${QUEUE}.`);
}
