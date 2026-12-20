// Scorecards whose text was copied out of the group's PDF (the owner pastes or uploads it when a site turns scripts away): ADA's
// 2023 Voting Record and HRC's 119th Congressional Scorecard. Each is one line a member, so they are read by their own text,
// with no guessing. Writes .local/ratings-pulled/<group>.json for scripts/ratings-import.mjs.
//   node scripts/ratings-text.mjs ada path/to/text.txt
//   node scripts/ratings-text.mjs hrc path/to/text.txt
import fs from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {stateCode} from './collect-ratings.mjs';
const run=promisify(execFile);

const root=new URL('../',import.meta.url);
const STATES=['ALABAMA','ALASKA','ARIZONA','ARKANSAS','CALIFORNIA','COLORADO','CONNECTICUT','DELAWARE','FLORIDA','GEORGIA','HAWAII','IDAHO','ILLINOIS','INDIANA','IOWA','KANSAS','KENTUCKY','LOUISIANA','MAINE','MARYLAND','MASSACHUSETTS','MICHIGAN','MINNESOTA','MISSISSIPPI','MISSOURI','MONTANA','NEBRASKA','NEVADA','NEW HAMPSHIRE','NEW JERSEY','NEW MEXICO','NEW YORK','NORTH CAROLINA','NORTH DAKOTA','OHIO','OKLAHOMA','OREGON','PENNSYLVANIA','RHODE ISLAND','SOUTH CAROLINA','SOUTH DAKOTA','TENNESSEE','TEXAS','UTAH','VERMONT','VIRGINIA','WASHINGTON','WEST VIRGINIA','WISCONSIN','WYOMING','DISTRICT OF COLUMBIA','PUERTO RICO','GUAM','AMERICAN SAMOA','U.S. VIRGIN ISLANDS','NORTHERN MARIANA ISLANDS'];
const stateOf=line=>{const t=line.trim().toUpperCase().replace(/\s*\(CONT\.?\)$/,'');return STATES.includes(t)?stateCode(t.toLowerCase().replace(/\b\w/g,c=>c.toUpperCase())):null;};
// A small-caps heading comes out of the PDF with stray or missing letters ("KANASAS"): one letter off still counts, on names of 5 letters or more.
const off1=(a,b)=>{if(Math.abs(a.length-b.length)>1)return false;let i=0;while(i<a.length&&a[i]===b[i])i++;return a.slice(i+1)===b.slice(i+1)||a.slice(i)===b.slice(i+1)||a.slice(i+1)===b.slice(i);};
const stateNear=h=>stateOf(h)||(h.length>=5?stateOf(STATES.find(n=>n.length>=5&&off1(h,n))||''):null);
// ADA lists "district Last [First] P votes… NN%" (the House) or "Last [First] P votes… NN%" (the Senate) under each state heading, the
// House first. The first name is printed after the last name, so it is dropped: the match goes on chamber, state and district.
export function parseAda(text,{year='2023'}={}){
  const rows=[],seen=new Set();let chamber='H',state=null,skipped=0;
  const ROW=/^\s*(?:(\d{1,2}|AL)\s+)?([A-Za-zÀ-ÿ'’.\- ]+?)\s+([DRI])-?\s+(?:\S+\s+)*?(\d{1,3})%\s*$/;
  for(const line of String(text||'').split('\n')){
    const st=stateOf(line.replace(/^\s+|\s+$/g,'').replace(/^(.)(.*)$/,(m,a,b)=>a.toUpperCase()+b.toLowerCase()).replace(/\b\w/g,c=>c.toUpperCase()));
    if(st&&!/\d/.test(line)&&line.trim().split(/\s+/).length<=3&&!ROW.test(line)){if(seen.has(st))chamber='S';seen.add(st);state=st;continue;}
    const m=ROW.exec(line);if(!m||!state)continue;
    const district=m[1];if(chamber==='H'&&!district){skipped++;continue;}
    const parts=m[2].trim().split(/\s+/),last=parts.length>1?parts.slice(0,-1).join(' '):parts[0];
    rows.push({name:last,...(parts.length>1?{alt:parts.join(' ')}:{}),lastOnly:true,state,chamber,party:m[3],...(chamber==='H'?{district:district==='AL'?0:Number(district)}:{}),score:Number(m[4]),year});
  }
  return {rows,skipped};
}
// HRC: "Last, First (P) 119th 118th 117th" lines, the House ones with the district in front (that is what tells the chambers apart), under an ALL CAPS state heading. "N/A" is no score.
export function parseHrc(text,{year='119th Congress'}={}){
  const rows=[];let state=null;
  // A footnote number may sit between the name and the party ("Schumer, Charles 1 (D)", "Welch, Peter6 (D)").
  const ROW=/^\s*(?:(\d{1,2}|AL)\s+)?([^()\d][^()]*?,\s*[^()\d]+?)\s*\d{0,2}\s+\(([DRI])\)\s+(\d{1,3}|N\/A)\b/;
  // A name with a footnote mark can put its party and scores on the next line.
  const joined=String(text||'').replace(/(,[^\n()]*?)[ \t]*\n[ \t]*(\([DRI]\))/g,'$1 $2');
  for(const line of joined.split('\n')){
    const st=stateOf(line);if(st&&!/\d/.test(line)){state=st;continue;}
    const m=ROW.exec(line);if(!m||!state||m[4]==='N/A')continue;
    const chamber=m[1]?'H':'S';
    const [last,first]=m[2].split(/,\s*/);
    rows.push({name:`${first.trim()} ${last.trim()}`,state,chamber,party:m[3],...(chamber==='H'?{district:m[1]==='AL'?0:Number(m[1])}:{}),score:Number(m[4]),year});
  }
  return {rows,skipped:0};
}
// NRLC's House scorecard (118th Congress): "district Last, First  X X X O …  86%" under an ALL CAPS state heading. A member who was not in
// office has I marks and no percent, and is left out. The Senate scorecard is a separate PDF.
export function parseNrlcHouse(text,{year='118th Congress'}={}){
  const rows=[];let state=null,skipped=0;
  const ROW=/^\s*(\d{1,2}|AL)\s+([^,\d][^,]*?,\s*.+?)\s+(?:(?:X|O|NV|P|I|S)\s+){3,8}(\d{1,3})%\s*$/;
  for(const line of String(text||'').split('\n')){
    const st=stateOf(line);if(st&&!/\d/.test(line)){state=st;continue;}
    const m=ROW.exec(line);if(!m||!state){if(state&&/^\s*(\d{1,2}|AL)\s+\S+,/.test(line))skipped++;continue;}
    const [last,...rest]=m[2].split(/,\s*/);
    rows.push({name:`${rest.join(' ').trim()} ${last.trim()}`.replace(/\s+/g,' '),state,chamber:'H',district:m[1]==='AL'?0:Number(m[1]),score:Number(m[3]),year});
  }
  return {rows,skipped};
}
// NEA's 119th report card (2025): a letter grade per member. "ST  Name  G" for the Senate, "ST  ST##  Name  G" for the House.
export function parseNea(text,{year='119th Congress'}={}){
  const rows=[];let chamber='S',skipped=0;
  for(const line of String(text||'').split('\n')){
    if(/U\.S\. House/.test(line)){chamber='H';continue;}
    const m=chamber==='S'?/^\s*([A-Z]{2,3})\s+(\S.*?)\s+([A-DF])\s*$/.exec(line):/^\s*([A-Z]{2})\s+[A-Z]{2}(\d{2})\s+(\S.*?)\s+([A-DF])\s*$/.exec(line);
    if(!m){if(/^\s*[A-Z]{2}\s+\S/.test(line)&&!/State\s/.test(line))skipped++;continue;}
    const st=m[1]==='NES'?'NE':m[1];
    rows.push(chamber==='S'?{name:m[2].trim(),state:st,chamber,grade:m[3],year}:{name:m[3].trim(),state:st,chamber,district:Number(m[2]),grade:m[4],year});
  }
  return {rows,skipped};
}
// Foreign Policy for America's 118th Congress scorecard: "[district] Last, First  P  marks…  score  lifetime" under a small-caps state
// heading, in a Senate part then a House part. The score is a percent; the last number is the lifetime score.
export function parseFp4a(text,{year='118th Congress'}={}){
  const rows=[];let state=null,chamber=null,skipped=0;
  for(const line of String(text||'').split('\n')){
    if(/SENATE SCORECARD/.test(line)){chamber='S';continue;}
    if(/HOUSE SCORECARD/.test(line)){chamber='H';continue;}
    const head=line.trim().split(/\s{3,}|▼/)[0].replace(/[\s’']+/g,''),st=/^[A-Z]+$/.test(head)?stateNear(head):null;if(st){state=st;continue;}
    if(!chamber||!state)continue;
    const m=/^\s*(?:(\d{1,2}|AL)\s+)?([^,\d✔▼*]+?)\*?,\s*([^\d✔▼]+?)\*?\s{2,}([DRI])\b.*?(\d{1,3})\s+(\d{1,3})\s*$/.exec(line);
    if(!m){if(/^\s*(?:\d{1,2}|AL)?\s*[A-Z][\p{L}'’.\- ]+,\s/u.test(line)&&/[DRI]\s/.test(line))skipped++;continue;}
    const r={name:`${m[3].replace(/\*/g,'').trim()} ${m[2].replace(/\*/g,'').trim()}`,state,chamber,party:m[4],score:Number(m[5]),lifetime:Number(m[6]),year};
    if(chamber==='H'){if(m[1]===undefined)continue;r.district=m[1]==='AL'?0:Number(m[1]);}
    rows.push(r);
  }
  return {rows,skipped};
}
// NRLC's Senate scorecard (118th Congress): "Last, First (P-ST)  X O …  86%". The state is in the parentheses.
export function parseNrlcSenate(text,{year='118th Congress'}={}){
  const rows=[];let skipped=0;
  for(const line of String(text||'').split('\n')){
    const m=/^\s*([^,\d(]+?),\s*(.+?)\s*\(([DRI])-([A-Z]{2})\)\s+(?:(?:X|O|NV|P|I|S)\s+){3,8}(\d{1,3})%\s*$/.exec(line);
    if(!m){if(/\([DRI]-[A-Z]{2}\)/.test(line))skipped++;continue;}
    rows.push({name:`${m[2].trim()} ${m[1].trim()}`.replace(/\s+/g,' '),state:m[4],chamber:'S',party:m[3],score:Number(m[5]),year});
  }
  return {rows,skipped};
}
// Students for Life Action's report card (118th Congress), from the page text saved by the owner: each member is a block of lines
// "[grade](link)", "[score]", "[party]", "[party]", "LAST, FIRST", "House Representative"|"Senator", "ST District NN" | "State name".
export function parseSfla(text,{year='118th Congress'}={}){
  const L=String(text||'').split('\n').map(l=>l.trim()),rows=[];let skipped=0;
  for(let i=0;i<L.length;i++){
    const g=/^\[([A-F][+-]?)\]\(https:\/\/www\.studentsforlifeaction\.org\/reportcard\/#\/legislator/.exec(L[i]);if(!g||!/^\[score\]/.test(L[i+1]||''))continue;
    const party=/^\[([DRI])\]/.exec(L[i+2]||'')?.[1],name=L[i+4],ch=L[i+5],where=L[i+6];
    const nm=/^([^,]+),\s*(.+)$/.exec(name||'');if(!nm||!party){skipped++;continue;}
    const person=`${nm[2].trim()} ${nm[1].trim()}`.replace(/\b(\p{Lu})(\p{Lu}+)\b/gu,(_,a,b)=>a+b.toLowerCase());
    if(/^Senator/.test(ch)){const st=stateCode(where);if(!st){skipped++;continue;}rows.push({name:person,state:st,chamber:'S',party,grade:g[1],year});}
    else if(/^House/.test(ch)){const w=/^([A-Z]{2}) District -?(\d{2})$/.exec(where);if(!w||['PR','GU','AS','VI','MP','DC'].includes(w[1])){skipped++;continue;}rows.push({name:person,state:w[1],chamber:'H',district:Number(w[2]),party,grade:g[1],year});}
    else skipped++;
  }
  return {rows,skipped};
}
// The Leadership Conference's Voting Record (118th Congress): "Last  First  P  district  NN%" under an ALL CAPS state heading, the House
// scorecard first and then the Senate's (where the number is the seat). * and + mark members who left or arrived mid-Congress.
export function parseLccr(text,{year='118th Congress'}={}){
  const rows=[];let state=null,chamber=null,skipped=0;
  for(const line of String(text||'').split('\n')){
    if(/^\s*HOUSE\s*$/.test(line)){chamber='H';continue;}
    if(/^\s*SENATE\s*$/.test(line)){chamber='S';continue;}
    const st=stateOf(line);if(st&&!/\d/.test(line)){state=st;continue;}
    const m=/^\s*(\S.*?)\s{2,}(\S.*?)\s{2,}([DRI])\s+(\d{1,2})\s+(\d{1,3})%\s*$/.exec(line);
    if(!m||!state||!chamber){if(state&&chamber&&/\d+%\s*$/.test(line))skipped++;continue;}
    const r={name:`${m[2].trim()} ${m[1].replace(/[*+]/g,'').trim()}`,state,chamber,party:m[3],score:Number(m[5]),year};
    if(chamber==='H')r.district=Number(m[4]);
    rows.push(r);
  }
  return {rows,skipped};
}
// End Citizens United's 2026 Anti-Corruption Scorecard (119th Congress), as printed from its page: bullets "Name [P-ST] - G" for the Senate and
// "Name, ST-NN (P) - G" for the House, with stray spaces and typos in the page's own text (a name of "Shelia", "CA-0 9(D)", "-F").
export function parseEcu(text,{year='119th Congress'}={}){
  const clean=String(text||'').split('\n').map(l=>l.replace(/^\s*•\s*/,'')).filter(l=>!/^(Page \d+ of \d+|https?:\/\/|\d+\/\d+\/\d+,|End Citizens United Scorecard)/.test(l.trim())).join(' ').replace(/&#34;/g,'"').replace(/\s+/g,' ');
  const cut=clean.search(/U\.S\. HOUSE OF/),sen=cut<0?clean:clean.slice(0,cut),hou=cut<0?'':clean.slice(cut);
  const rows=[],G='([A-F])\\s?([+-])?(?![A-Za-z])';
  // The words just before the grade that look like a name; page headers and sidebar text that ran in before them are dropped.
  const nameOf=n=>{
    const w=n.replace(/[“”"]/g,' ').replace(/(\p{Ll}{4})(\p{Lu})/gu,'$1 $2').split(/\s+/).filter(Boolean),out=[];
    for(let i=w.length-1;i>=0&&out.length<5;i--){if(!/^\p{Lu}[\p{L}.'’\-]*$/u.test(w[i])||/^\p{Lu}{2,}$/u.test(w[i])||w[i]==='U.S.')break;out.unshift(w[i]);}
    if(out.length>2&&/^\p{Lu}$/u.test(out[0]))out.shift();
    return out.join(' ');
  };
  for(const m of sen.matchAll(new RegExp("([\\p{L}][\\p{L}.'’\\- ]*?) \\[([DRI])- ?([A-Z]{2})\\] ?-? ?"+G,'gu')))
    rows.push({name:nameOf(m[1]),state:m[3],chamber:'S',party:m[2],grade:m[4]+(m[5]||''),year});
  for(const m of hou.matchAll(new RegExp("([\\p{L}][\\p{L}.'’\"\\- ]*?) ?, ?([A-Z]{2})-\\s?(\\d\\s?\\d|AL) ?\\( ?([DRI]) ?\\) ?-? ?"+G,'gu'))){
    rows.push({name:nameOf(m[1]),state:m[2],chamber:'H',district:m[3]==='AL'?0:Number(m[3].replace(/\s/g,'')),party:m[4],grade:m[5]+(m[6]||''),year});
  }
  return {rows,skipped:0};
}
// The IAFF's Legislative Scorecard (119th Congress), printed from its page: each member is a block of lines "NN", "score", "P", "party",
// "LAST, FIRST", "House Representative"|"Senator", "ST District NN"|"State name", "Voting Record", with page headers and footers between.
export function parseIaff(text,{year='119th Congress'}={}){
  const L=String(text||'').split('\n').map(l=>l.trim()).filter(l=>l&&!/^(https?:\/\/|Page \d+ of \d+|Legislative Scorecard - IAFF|\d+\/\d+\/\d+, )/.test(l)),rows=[];let skipped=0;
  for(let i=0;i<L.length;i++){
    if(L[i]!=='score'||!/^\d{1,3}$/.test(L[i-1]||'')||L[i+2]!=='party')continue;
    const party=L[i+1],name=L[i+3],ch=L[i+4],where=L[i+5],nm=/^([^,]+),\s*(.+)$/.exec(name||'');
    if(!nm||!/^[DRI]$/.test(party)){skipped++;continue;}
    const person=`${nm[2].trim()} ${nm[1].trim()}`.replace(/\b(\p{Lu})(\p{Lu}+)\b/gu,(_,a,b)=>a+b.toLowerCase()),score=Number(L[i-1]);
    if(/^Senator/.test(ch)){const st=stateCode(where);if(!st){skipped++;continue;}rows.push({name:person,state:st,chamber:'S',party,score,year});}
    else if(/^House/.test(ch)){const w=/^([A-Z]{2}) District -?(\d{2})$/.exec(where);if(!w||['PR','GU','AS','VI','MP','DC'].includes(w[1])){skipped++;continue;}rows.push({name:person,state:w[1],chamber:'H',district:Number(w[2]),party,score,year});}
    else skipped++;
  }
  return {rows,skipped};
}
export const TEXT_READERS={
  iaff:{parse:parseIaff,year:'119th Congress',url:'https://www.iaff.org/legislative-scorecard/'},
  ecu:{parse:parseEcu,year:'119th Congress',url:'https://www.endcitizensunited.org/end-citizens-united-scorecard'},
  nrlcs:{parse:parseNrlcSenate,year:'118th Congress',url:'https://nrlc.org/wp-content/uploads/2026/09/118th-Senate-Scorecard.pdf',group:'nrlc'},
  sfla:{parse:parseSfla,year:'118th Congress',url:'https://www.studentsforlifeaction.org/reportcard/'},
  lccr:{parse:parseLccr,year:'118th Congress',url:'https://civilrights.org/voting-record/',group:'civilrights'},
  nea:{parse:parseNea,year:'119th Congress',url:'https://educationvotes.nea.org/'},
  fp4a:{parse:parseFp4a,year:'118th Congress',url:'https://fp4a.org/scorecard/'},
  nrlc:{parse:parseNrlcHouse,year:'118th Congress',url:'https://nrlc.org/wp-content/uploads/2026/09/118th-House-Scorecard.pdf'},
  ada:{parse:parseAda,year:'2023',url:'https://adaction.org/voting-records/'},
  hrc:{parse:parseHrc,year:'119th Congress',url:'https://www.hrc.org/resources/congressional-scorecard'},
};
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [key,file]=process.argv.slice(2),rd=TEXT_READERS[key];
  if(!rd||!file){console.log('usage: node scripts/ratings-text.mjs ada|hrc path/to/text.txt');process.exit(1);}
  // A PDF is turned into text first: -layout keeps the columns of ADA and NRLC; HRC's table reads in order only with -raw.
  const text=/\.pdf$/i.test(file)?(await run('pdftotext',[key==='hrc'||key==='ecu'?'-raw':'-layout',file,'-'],{maxBuffer:64e6})).stdout:await fs.readFile(file,'utf8');
  const {rows,skipped}=rd.parse(text,{year:rd.year});
  console.log(`${key}: ${rows.length} rows (${rows.filter(r=>r.chamber==='S').length} Senate, ${rows.filter(r=>r.chamber==='H').length} House), ${skipped} lines skipped`);
  await fs.mkdir(new URL('.local/ratings-pulled/',root),{recursive:true});
  // The Senate and House scorecards of one group are separate files: the rows of the other chamber already read are kept.
  const group=rd.group||key,out=new URL(`.local/ratings-pulled/${group}.json`,root);
  let keep=[];if(rd.group){try{const prev=JSON.parse(await fs.readFile(out,'utf8'));const mine=new Set(rows.map(r=>r.chamber));keep=prev.rows.filter(r=>!mine.has(r.chamber));}catch{}}
  const all=[...keep,...rows];
  if(rd.group)console.log(`${group}: ${all.length} rows in the file now (${all.filter(r=>r.chamber==='S').length} Senate, ${all.filter(r=>r.chamber==='H').length} House)`);
  await fs.writeFile(out,JSON.stringify({group,year:rd.year,source:/\.pdf$/i.test(file)?'pdf':'page',url:rd.url,rows:all},null,1)+'\n');
}
