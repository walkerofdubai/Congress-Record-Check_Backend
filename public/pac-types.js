// Each PAC's type as the FEC records it, from the committee's own registration (FEC committee type, designation and
// sponsoring organization's type), shown next to the sector this app assigns from the name. Saved by
// scripts/build-pac-types.mjs in public/research.json: pacIds (parallel to pacNames: each name's FEC committee ID, or
// null) and pacCommittees ({id: [name, committee type, designation, organization type]}). Shown only; no grade uses it
// yet (the planned Corporation Compromised Index would use the corporate share).

// The kinds, in the order they're listed. about: what the FEC codes behind it mean.
export const PAC_KINDS={
  corporate:{label:'Corporate PAC',about:'Sponsored by a corporation (FEC organization type: corporation, or corporation without capital stock).'},
  trade:{label:'Trade association PAC',about:'Sponsored by a trade association (FEC organization type: trade association).'},
  membership:{label:'Membership group PAC',about:'Sponsored by a membership organization, such as a professional or advocacy association (FEC organization type: membership organization).'},
  cooperative:{label:'Cooperative PAC',about:'Sponsored by a cooperative (FEC organization type: cooperative).'},
  labor:{label:'Labor union PAC',about:'Sponsored by a labor union (FEC organization type: labor organization).'},
  lobbyist:{label:'Lobbyist PAC',about:'Registered with the FEC as a lobbyist or lobbying firm\'s PAC, with no sponsoring company, union or association.'},
  leadership:{label:'Leadership PAC',about:'A PAC run by a member of Congress or other politician to give to other candidates (FEC designation: leadership PAC).'},
  unconnected:{label:'Nonconnected PAC',about:'A PAC with no sponsoring organization, usually ideological or single-issue (FEC: nonconnected committee).'},
  candidate:{label:'Candidate committee',about:'Another candidate\'s own campaign committee (FEC committee type: House, Senate or presidential campaign).'},
  party:{label:'Party committee',about:'A political party committee (FEC committee type: party).'},
  joint:{label:'Joint fundraising committee',about:'A committee that raises money for several candidates or committees and splits it (FEC designation: joint fundraiser).'},
  other:{label:'Other committee',about:'A committee type the FEC lists that fits none of the kinds above.'}};

// The kind for an FEC committee record [name, committee type, designation, organization type]. The sponsor's type
// decides first (a corporation's PAC stays corporate even when it is also registered as a lobbyist PAC); then the
// designation; then the committee type.
export function pacKind(c){
  if(!c)return null;
  const [,type,dsgn,org]=c.map(v=>String(v||'').toUpperCase());
  if(dsgn==='D')return 'leadership';
  if(['X','Y','Z'].includes(type))return 'party';
  if(['H','S','P'].includes(type)||dsgn==='P'||dsgn==='A')return 'candidate';
  if(dsgn==='J')return 'joint';
  if(org==='C'||org==='W')return 'corporate';
  if(org==='T')return 'trade';
  if(org==='M')return 'membership';
  if(org==='V')return 'cooperative';
  if(org==='L')return 'labor';
  if(dsgn==='B')return 'lobbyist';
  if(['N','Q','O','U','V','W'].includes(type))return 'unconnected';
  return 'other';
}

// One PAC name's FEC record and kind (by its index in pacNames), or null when it hasn't been looked up or matched.
export function pacTypeOf(data,i){
  const id=(data.pacIds||[])[i],c=id&&(data.pacCommittees||{})[id];
  if(!c)return null;
  const kind=pacKind(c);
  return {id,name:c[0],kind,label:PAC_KINDS[kind].label,about:PAC_KINDS[kind].about,lobbyist:String(c[2]||'').toUpperCase()==='B'&&kind!=='lobbyist'};
}

// A person's itemized PAC money by kind, largest first, with what couldn't be matched kept apart.
export function pacKindTotals(data,rows){
  const by=new Map();
  for(const [i,amt] of rows||[]){const t=pacTypeOf(data,i),k=t?t.kind:'unknown',o=by.get(k)||{kind:k,total:0,n:0};o.total+=amt||0;o.n++;by.set(k,o);}
  const order=Object.keys(PAC_KINDS);
  return [...by.values()].map(o=>({...o,total:Math.round(o.total*100)/100,label:o.kind==='unknown'?'Not matched to an FEC committee':PAC_KINDS[o.kind].label}))
    .sort((a,b)=>(a.kind==='unknown')-(b.kind==='unknown')||b.total-a.total||order.indexOf(a.kind)-order.indexOf(b.kind));
}

// ---- Full committee names. The FEC's contribution records cut a long committee name at 39 characters, so research.json's
// pacNames holds "American Association For Justice Politi". expandPacNames(data) (run once when the data loads) restores
// the name where it can be done without guessing:
//  1. from the committee's own FEC record (pacCommittees), only when the cut name is word for word the start of that
//     record's name, so a similar-looking name of a different committee is never swapped in; or
//  2. by finishing an obvious cut-off ending ("Politi", "Commi", "PA") or spelling out "Pol Action Cmte".
// A name that fits neither stays as it is. The cut names are kept in data.pacNamesCut (same positions) so anything
// keyed to the old spelling can still be found.
const wnorm=w=>String(w||'').toLowerCase().replace(/&/g,'and').replace(/[^a-z0-9]/g,'');
const SMALL=new Set(['of','for','and','the','to','in','at','on','a','an','by','or']);
const KEEP_UPPER=new Set(['PAC','LLC','LLP','LP','USA','US','U.S.','U.S.A.','NA','N.A.','II','III','IV','DC','PC','PA']);
const capWord=(w,first)=>{
  const bare=w.replace(/[^A-Za-z.]/g,'');
  if(KEEP_UPPER.has(bare.toUpperCase())&&bare===bare.toUpperCase())return w;
  const lower=w.toLowerCase();
  if(!first&&SMALL.has(lower))return lower;
  return lower.replace(/(^|[-\/(.'’])([a-z])/g,(m,p,c)=>p+c.toUpperCase()).replace(/'S\b/g,"'s");
};
// "AMERICAN ASSOCIATION FOR JUSTICE POLITICAL ACTION COMMITTEE (AAJ PAC)" -> words without the trailing alias in brackets.
const fecWords=name=>String(name||'').replace(/\s*[(\[][^)\]]*[)\]]\s*$/,'').replace(/\s+(?:a\.?k\.?a\.?|d\/b\/a)\b.*$/i,'').trim().split(/\s+/).filter(Boolean);
export function expandFromFec(raw,fecName){
  const r=String(raw||'').trim().split(/\s+/).filter(Boolean),f=fecWords(fecName);
  if(!r.length||f.length<r.length)return null;
  for(let k=0;k<r.length;k++){
    const a=wnorm(r[k]),b=wnorm(f[k]);
    if(!a||!b)return null;
    if(k<r.length-1?a!==b:!b.startsWith(a))return null;
  }
  const lastCut=wnorm(r[r.length-1])!==wnorm(f[r.length-1]);
  if(!lastCut&&f.length===r.length)return null;                       // nothing was cut
  const head=r.slice(0,lastCut?-1:r.length),tail=f.slice(lastCut?r.length-1:r.length);
  const out=[...head,...tail.map((w,i)=>capWord(w,head.length===0&&i===0))].join(' ');
  return out;
}
// Endings that are plainly a cut-off of the usual words. Only used when the name is long enough to have been cut.
export function finishEnding(raw,strict=false){
  let s=String(raw||'').trim();
  s=s.replace(/\s*\((?![^)]*\))[^)]*$/,'').trim();                    // a bracket opened by the cut and never closed: "PAC (anduril P"
  const m=/^(.*?)\s*(\S+)$/.exec(s);if(!m)return s;
  const [,rest,last]=m,l=last.toLowerCase();
  if(/^poli(?:t(?:i(?:c(?:a)?)?)?)?$/.test(l)&&l.length>=5)return `${rest} Political Action Committee`;
  if((l.length>=5||(l.length>=3&&/\baction$/i.test(rest)))&&'committee'.startsWith(l)&&l!=='committee')return `${rest} Committee`;
  if(strict)return s;
  if(/^action$/.test(l)&&/\bpolitical$/i.test(rest))return `${s} Committee`;
  if(/^political$/.test(l))return `${s} Action Committee`;
  if(l==='pa')return `${rest} PAC`;
  return s;
}
const CUT_AT=[38,39];
export function expandPacNames(data){
  if(!data||!Array.isArray(data.pacNames)||data.pacNamesCut)return data;
  const cut=[...data.pacNames];let changed=0;
  data.pacNames=data.pacNames.map((n,i)=>{
    let out=n;
    const c=(data.pacCommittees||{})[(data.pacIds||[])[i]];
    if(CUT_AT.includes(String(n).length)){
      const full=c&&expandFromFec(n,c[0]);
      out=finishEnding(full||n);
    }else out=finishEnding(n,true);   // cut at some other length: only the plainly unfinished words
    // Spelled-out abbreviations, wherever they appear (these are FEC's own short forms, not cut-offs).
    out=out.replace(/\bPol\.? Action (?:Cmte|Comm(?:ittee)?)\b\.?/i,'Political Action Committee').replace(/\bCmte\b\.?/gi,m=>m.slice(0,4)===m.slice(0,4).toUpperCase()&&m.length>1&&m[1]===m[1].toUpperCase()?'COMMITTEE':'Committee');
    if(out!==n)changed++;
    return out;
  });
  data.pacNamesCut=cut;data.pacNamesExpanded=changed;
  return data;
}
