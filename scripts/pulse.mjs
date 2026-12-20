// America's Political Pulse (Westwood and Lelkes, 2024, CC BY 4.0): reading its API's responses, and matching its officials
// to people on the site. Used by scripts/pulse-congress.mjs. The key goes in the Authorization header (PULSE_KEY in .dev.vars).
import {namesOf,givenMatch} from './legal-check.mjs';

export const API='https://api.americaspoliticalpulse.com/v1';
// The API's response shape: {data:[...], next_cursor, total}; the usual other places are read too.
export const rowsOf=j=>Array.isArray(j)?j:Array.isArray(j?.data)?j.data:Array.isArray(j?.results)?j.results:Array.isArray(j?.items)?j.items:[];
export const nextOf=j=>j?.next_cursor??j?.meta?.next_cursor??j?.pagination?.next_cursor??j?.cursor?.next??(typeof j?.next==='string'?j.next:null)??null;
export const totalOf=j=>{for(const v of [j?.total,j?.count,j?.meta?.total,j?.meta?.count,j?.pagination?.total])if(Number.isFinite(v))return v;return null;};
const pick=(o,...ks)=>{for(const k of ks)if(o?.[k]!=null&&o[k]!=='')return o[k];return null;};
export const dateOf=r=>{const d=pick(r,'date','published','created_at','timestamp');return d?String(d).slice(0,10):null;};
export const textOf=r=>String(pick(r,'text','body','content')||'');
// One official: id (a bioguide ID for members of Congress), bioguide, name, state, party, level, chamber.
export const officialOf=o=>({id:pick(o,'id','person_id','openstates_id','bioguide_id'),bioguide:pick(o,'bioguide_id','bioguide')??(/^[A-Z]\d{6}$/.test(String(o?.id||''))?String(o.id):null),name:pick(o,'name','full_name')||[o?.first_name,o?.last_name].filter(Boolean).join(' ')||null,
  state:String(pick(o,'state','state_abbr')||'').toUpperCase()||null,party:pick(o,'party'),level:pick(o,'level'),chamber:pick(o,'chamber')});
// The first 400 characters of words, as top-issues.mjs compares statements.
export const wordsKey=t=>String(t||'').replace(/\s+/g,' ').trim().toLowerCase().slice(0,400);
// A Pulse official that is this person by name: same last name and a first name (or a form of it), same state.
export function sameName(p,o){
  const ns=namesOf(p),parts=String(o.name||'').replace(/,.*$/,'').split(/\s+/).filter(Boolean);
  if(!parts.length||!ns.last)return false;
  const last=parts.slice(-ns.last.split(/[\s-]+/).length).join(' ').toLowerCase().replace(/[^a-z' -]/g,'');
  if(last!==ns.last.toLowerCase().replace(/[^a-z' -]/g,''))return false;
  if(p.state&&o.state&&p.state!==o.state)return false;
  return givenMatch(parts[0],ns.given);
}
