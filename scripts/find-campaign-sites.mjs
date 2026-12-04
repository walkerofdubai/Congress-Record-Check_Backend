// Finds campaign websites that neither data/config.json nor the FEC gave, with a Tavily search, and writes the ones
// that pass every check to data/campaign-sites-found.json, which npm run campaign:collect reads next to the config.
// Nothing is left for anyone to confirm: a site is written only when the checks below pass, and otherwise nothing is.
//   npm run campaign:find                  everyone whose campaign text has no saved campaign yet
//   npm run campaign:find -- --only ernst  one person (or several: --only ernst,vanepps), even with campaign text
//   npm run campaign:find -- --limit 20    at most this many searches in a run (default 100; each is one Tavily credit)
//   npm run campaign:find -- --redo        search again people searched in the last 30 days
//   npm run campaign:find -- --dry-run     print what it finds without writing it
// Who is searched: every sitting senator and House member, member-elect and candidate with a profile whose
// data/campaign-text/<id>.json is missing or holds no campaign the Wayback Machine saved: either no site is known for
// them, or the known one was never saved before an election day (so it is likely the wrong one). Sites already known
// for them and their "notCampaignSites" are never chosen. Someone searched in the last 30 days is skipped, found or not.
// How a site is chosen: one basic search (the person's name, office and state), whose results are ranked by
// rankHosts; then up to three of the best are checked in turn by reading the site's homepage (and the text Tavily
// returned from it), and the first that passes is written. A site passes (accepts) when its text names the person
// (a first name or nickname of theirs, and their surname) and their state, and either its domain carries their
// surname and the text reads like a campaign (donate, volunteer, "for Congress", "paid for by"), or its "Paid for
// by" line names them. Official .gov sites, social media and donation pages and news sites are never chosen.
// Needs TAVILY_API_KEY in .dev.vars. A rate limit (429) or used-up credits (432, 433) stops the run; what was found
// is written, and the next run carries on with the rest.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {requestSource} from '../src/sources.mjs';
import {surname,firstNames,sameName} from '../src/feeds.mjs';
import {campaignSite,campaignPeople,notTheirs,decode} from './collect-campaign-text.mjs';
import {STATE_NAMES} from './build-senate.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
export const FOUND_FILE=path.join(root,'data','campaign-sites-found.json');
const TEXT=path.join(root,'data','campaign-text');
const SEARCH_AGAIN=30*864e5;
const PLACES={...STATE_NAMES,DC:'District of Columbia',PR:'Puerto Rico',GU:'Guam',VI:'Virgin Islands',AS:'American Samoa',MP:'Northern Mariana'};
const fold=v=>String(v||'').normalize('NFKD').replace(/[̀-ͯ]/g,'').toLowerCase();
const letters=v=>fold(v).replace(/[^a-z]/g,'');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

// Sites about people that are never their campaign's: reference, news, polling and tracking sites. (.gov sites,
// social media and donation platforms are already refused by campaignSite.)
export const NOT_CAMPAIGN=['wikipedia.org','ballotpedia.org','fec.gov','opensecrets.org','votesmart.org','reddit.com','nytimes.com',
  'washingtonpost.com','politico.com','thehill.com','axios.com','cnn.com','foxnews.com','apnews.com','reuters.com','nbcnews.com','cbsnews.com',
  'abcnews.go.com','npr.org','rollcall.com','govtrack.us','britannica.com','justfacts.com','270towin.com','cookpolitical.com','realclearpolling.com',
  'vote411.org','isidewith.com','followthemoney.org','legistorm.com','newsweek.com','usatoday.com','wsj.com','bloomberg.com','msn.com','yahoo.com',
  'aol.com','nationaljournal.com','punchbowl.news','c-span.org','quiverquant.com','trackingcongress.com','congressionaldish.com','votesmart.org',
  'ourcampaigns.com','influencewatch.org','sourcewatch.org','prabook.com','imdb.com','muckrack.com','fandom.com','emilyslist.org','dccc.org','nrcc.org'];
const notCampaignHost=h=>NOT_CAMPAIGN.some(d=>h===d||h.endsWith('.'+d));

export const searchQuery=p=>`${p.name} for ${p.chamber==='S'?'U.S. Senate':'Congress'} ${PLACES[p.state]||p.state||''} campaign website`.replace(/\s+/g,' ').trim();

// The hosts in a search's results that could be the person's campaign site, best first: a domain carrying their
// surname (and first name), results that name them and read like a campaign, the site's homepage, and more than one
// result from it. Each keeps the text Tavily returned from it, for the checks. skip: hosts never to choose.
export function rankHosts(results,p,{skip=new Set()}={}){
  const sur=letters(surname(p)),firsts=firstNames(p).map(letters).filter(f=>f.length>1),hosts=new Map();
  for(const r of results||[]){
    const s=campaignSite(r?.url);if(!s||skip.has(s.host)||notCampaignHost(s.host))continue;
    const key=letters(s.host.split('.').slice(0,-1).join('')),text=`${r.title||''} ${r.content||''}`;
    let score=0;
    const surnameInHost=!!sur&&key.includes(sur);
    if(surnameInHost)score+=3;
    if(firsts.some(f=>key.includes(f)))score+=1;
    if(sur&&letters(text).includes(sur))score+=2;
    if(/\b(for (u\.?s\.? )?(senate|congress)|donate|volunteer|chip in|join (our|the) (team|campaign)|paid for by)\b/i.test(text))score+=2;
    let rootPage=false;try{rootPage=/^\/?$/.test(new URL(r.url).pathname);}catch{}
    if(rootPage)score+=1;
    const h=hosts.get(s.host)||{host:s.host,score:0,hits:0,surnameInHost,texts:[]};
    h.score=Math.max(h.score,score);h.hits++;
    h.texts.push([r.title,r.raw_content||r.content].filter(Boolean).join('\n'));
    hosts.set(s.host,h);
  }
  return [...hosts.values()].map(h=>({...h,score:h.score+Math.min(h.hits-1,2)})).sort((a,b)=>b.score-a.score||a.host.localeCompare(b.host));
}

// A word or phrase on its own, not inside another (Kansas is not in Arkansas, Virginia is not West Virginia's).
const escapeRe=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const hasPhrase=(t,phrase)=>new RegExp(`(^|[^a-z])${escapeRe(phrase)}([^a-z]|$)`).test(t);
// What a site's text shows about the person: their name, their state, campaign wording, and a "Paid for by" line
// naming them (the disclaimer federal law requires on a campaign's website).
export function evidence(text,p){
  let t=fold(text).replace(/\s+/g,' ');
  const sur=fold(surname(p));
  // Their name as written: the surname, with one of their first names, a nickname, a short form (Eli for Elijah) or
  // their initials (J.D.) in the three words just before it (sameName decides, as for official lists).
  const name=!!sur&&[...t.matchAll(new RegExp(`((?:[a-z.'’-]+ ){1,3})${escapeRe(sur)}(?![a-z])`,'g'))]
    .some(m=>sameName(m[1].trim(),sur,p));
  const place=fold(PLACES[p.state]||'');
  if(p.state!=='WV')t=t.replace(/west virginia/g,' ');
  const state=!!place&&hasPhrase(t,place);
  const paid=[...t.matchAll(/paid for by ([^|\n]{0,120})/g)].map(m=>m[1]);
  const paidFor=!!sur&&paid.some(x=>x.includes(sur));
  const campaign=paid.length>0||/\b(donate|volunteer|chip in|contribute|join (our|the) (team|campaign)|for (u\.?s\.? )?(senate|congress)|re-?elect|campaign)\b/.test(t);
  return {name,state,campaign,paidFor};
}
export const accepts=(ev,{surnameInHost})=>ev.name&&ev.state&&(surnameInHost?ev.campaign:ev.paidFor);

// A page's visible text, footers included (the "Paid for by" line is in the footer).
export function plainText(html){
  return decode(String(html||'').replace(/<(script|style|noscript|svg)[\s\S]*?<\/\1>/gi,' ').replace(/<!--[\s\S]*?-->/g,' ')
    .replace(/<[^>]+>/g,' ')).replace(/\s+/g,' ').trim().slice(0,200_000);
}
// The site's homepage as text, or null when it can't be read (down, blocked, or it sends you to another site).
export async function homepage(host,{fetch:get=fetch,timeout=15000}={}){
  try{
    const r=await get(`https://${host}/`,{redirect:'follow',signal:AbortSignal.timeout(timeout),
      headers:{'User-Agent':'Mozilla/5.0 (compatible; campaign-site-check)',Accept:'text/html,*/*'}});
    if(!r.ok)return null;
    const to=campaignSite(r.url||`https://${host}/`)?.host;
    if(to&&to!==host)return null;
    return plainText(await r.text());
  }catch{return null;}
}

// One person: search, then check the best hosts in turn. {site, query, evidence, host} or {site:null, query, tried}.
export async function findSite(p,{search,home=homepage,skip=new Set(),tries=3}){
  const query=searchQuery(p);
  const results=await search(query);
  const ranked=rankHosts(results,p,{skip}).filter(h=>h.surnameInHost||h.score>=4).slice(0,tries),tried=[];
  for(const h of ranked){
    const page=await home(h.host);
    const ev=evidence([page||'',...h.texts].join('\n'),p);
    if(accepts(ev,h))return {site:`https://${h.host}/`,query,evidence:{...ev,homepageRead:page!=null}};
    tried.push({host:h.host,...ev,homepageRead:page!=null});
  }
  return {site:null,query,tried};
}

// The sites this script found, by person id ({} when there is no file yet).
export function readFound(file=FOUND_FILE){try{return JSON.parse(fs.readFileSync(file,'utf8')).people||{};}catch{return {};}}
export const foundSite=(found,id)=>found?.[id]?.site||null;

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const arg=(name,d)=>{const i=process.argv.indexOf(name);return i>=0?process.argv[i+1]:d;};
  const read=f=>JSON.parse(fs.readFileSync(path.join(root,f),'utf8'));
  const opt=f=>fs.existsSync(path.join(root,f))?read(f):null;
  const env=process.env,only=arg('--only',null),limit=Number(arg('--limit',100)),redo=process.argv.includes('--redo'),dry=process.argv.includes('--dry-run');
  if(!env.TAVILY_API_KEY){console.log('Add TAVILY_API_KEY to .dev.vars (https://app.tavily.com) to search for campaign websites.');process.exit(1);}
  const config=read('data/config.json');
  const people=campaignPeople({research:read('public/research.json'),senate:opt('public/senate.json'),house:opt('public/house.json'),elect:opt('public/members-elect.json'),config},{everyone:true,only});
  const found=readFound(),today=new Date().toISOString().slice(0,10);
  const textOf=id=>{try{return JSON.parse(fs.readFileSync(path.join(TEXT,`${id}.json`),'utf8'));}catch{return null;}};
  const todo=people.filter(p=>{
    if(!only&&textOf(p.id)?.campaigns?.some(c=>c.saved))return false;
    const last=Date.parse(found[p.id]?.searched||'');
    return redo||only||!(Date.now()-last<SEARCH_AGAIN);
  });
  console.log(`${todo.length} to search${todo.length>limit?` (the first ${limit} this run)`:''}.`);
  const search=async q=>{const d=await requestSource('https://api.tavily.com/search',env,{timeout:60000,body:{query:q,search_depth:'basic',max_results:10,
    include_raw_content:true,country:'united states',exclude_domains:NOT_CAMPAIGN}});
    if(!Array.isArray(d?.results))throw new Error('Tavily answered without a results list');return d.results;};
  const save=()=>{if(dry)return;fs.writeFileSync(FOUND_FILE,JSON.stringify({about:'Campaign websites found by a Tavily search for people with no campaign website from data/config.json or the FEC, written only when every check in scripts/find-campaign-sites.mjs passed. npm run campaign:collect reads these with the config\'s. site: null means nothing passed when last searched.',people:Object.fromEntries(Object.entries(found).sort(([a],[b])=>a.localeCompare(b)))},null,1)+'\n');};
  let n=0,hits=0,failures=0,stopped=null;
  for(const p of todo.slice(0,limit)){
    const t=textOf(p.id);
    const skip=new Set([...notTheirs(p),...[p.campaignSite,...(p.campaignSites||[]),...(t?.sites||[])].map(u=>campaignSite(u)?.host)].filter(Boolean));
    let r;
    try{r=await findSite(p,{search,skip});}
    catch(e){
      if([401,403].includes(e?.statusCode)){stopped='Tavily refused the key (check TAVILY_API_KEY)';break;}
      if([429,432,433].includes(e?.statusCode)){stopped=e.statusCode===429?'Tavily\'s rate limit was reached':'Tavily\'s credits are used up';break;}
      console.log(`  ${p.id.padEnd(14)} search failed: ${e.message}`);
      // The same failure for the first three: something is wrong with every search, so stop rather than spend credits.
      if(++failures>=3&&!n){stopped=`the first ${failures} searches failed`;break;}
      continue;
    }
    n++;found[p.id]={name:p.name,searched:today,...r};
    if(r.site){hits++;console.log(`  ${p.id.padEnd(14)} ${r.site}${r.evidence.homepageRead?'':' (homepage not readable; checked on Tavily\'s copy)'}`);}
    else console.log(`  ${p.id.padEnd(14)} none passed${r.tried.length?` (tried ${r.tried.map(x=>x.host).join(', ')})`:''}`);
    save();await sleep(500);
  }
  console.log(`\n${n} searched, ${hits} sites found${dry?' (dry run: nothing written)':`, written to data/campaign-sites-found.json`}.`);
  if(stopped)console.log(`Stopped: ${stopped}. Run it again later; it carries on with the people not searched yet.`);
  if(hits&&!dry)console.log('Run npm run campaign:collect -- --everyone to read the new sites from the Wayback Machine.');
}
