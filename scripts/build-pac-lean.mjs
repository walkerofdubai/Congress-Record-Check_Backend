// Which party each PAC mainly gives to (public/pac-lean.json), for the line under its name on the hover card.
// The same reading as the group lean (scripts/build-group-lean.mjs), for every PAC the site lists (research.json pacIds):
// the PAC's own gifts to candidates, last three cycles, from the FEC bulk files (npm run corporate:pacs downloads them):
//   gifts to Republican candidates and spending for them (pas2: 24K, 24E, 24Z), and general-election spending against
//   Democrats (24A); the same the other way round for Democrats. Spending against a candidate in a primary is left out.
// A PAC is marked by its FEC committee ID, never by name. No gifts on file is saved as zero, which the card says plainly;
// a PAC missing from this file has not been read ("not read yet").
//   npm run pacs:lean
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {lines} from './build-corporate-pacs.mjs';
import {sideOf,leanOf} from './build-group-lean.mjs';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
// Gifts below this total are too few to name a side; the card says so.
export const MIN_GIFTS=1000;

// One pas2 line (already split) as {id, side, amount}, or null when it doesn't count. party: candidate ID to party.
export function giftSide(f,party){
  const tp=f[5],amount=Number(f[14])||0;
  const side=['24K','24E','24Z'].includes(tp)?sideOf(party.get(f[16]),true):tp==='24A'&&/^G/.test(f[3]||'')?sideOf(party.get(f[16]),false):null;
  return side&&amount>0?{id:f[0],side,amount}:null;
}
export function summarize(sums){
  const out={};
  for(const [id,s] of Object.entries(sums)){
    const L=leanOf(s.R,s.D);
    out[id]={R:Math.round(s.R),D:Math.round(s.D),lean:s.R+s.D>=MIN_GIFTS?L.lean:null,rShare:L.rShare};
  }
  return out;
}

async function main(){
  const dir=process.env.FEC_BULK_DIR||path.join(ROOT,'.local','fec-bulk');
  const research=JSON.parse(fs.readFileSync(path.join(ROOT,'public','research.json'),'utf8'));
  const cycle=Number(JSON.parse(fs.readFileSync(path.join(ROOT,'data','config.json'),'utf8')).cycle)||2026;
  const cycles=[cycle-4,cycle-2,cycle].map(c=>String(c).slice(2));
  const ids=new Set((research.pacIds||[]).filter(Boolean));
  const sums=Object.fromEntries([...ids].map(i=>[i,{R:0,D:0}])),used=[];
  for(const yy of cycles){
    const cn=path.join(dir,`cn${yy}.zip`),pas2=path.join(dir,`pas2${yy}.zip`);
    if(!fs.existsSync(cn)||!fs.existsSync(pas2)){console.warn(`Skipped 20${yy}: cn${yy}.zip or pas2${yy}.zip isn't in ${dir} (npm run corporate:pacs downloads them).`);continue;}
    used.push(`20${yy}`);const party=new Map();
    for await(const line of lines(cn,'cn.txt')){const f=line.split('|');party.set(f[0],f[2]);}
    for await(const line of lines(pas2,'itpas2.txt')){
      const f=line.split('|');if(!ids.has(f[0]))continue;
      const g=giftSide(f,party);if(g)sums[g.id][g.side]+=g.amount;
    }
  }
  if(used.length<3)throw new Error(`Only ${used.length} of 3 cycles of FEC bulk files in ${dir}. Run npm run corporate:pacs first.`);
  const out={about:'Which party each PAC mainly gives to, from its gifts to candidates (FEC bulk files), by FEC committee ID. See scripts/build-pac-lean.mjs.',
    built:new Date().toISOString().slice(0,10),cycles:used,share:75,minGifts:MIN_GIFTS,pacs:summarize(sums)};
  fs.writeFileSync(path.join(ROOT,'public','pac-lean.json'),JSON.stringify(out)+'\n');
  const v=Object.values(out.pacs),n=k=>v.filter(x=>x.lean===k).length;
  console.log(`Wrote public/pac-lean.json (${used.join(', ')}): ${v.length} PACs, ${n('republican')} mainly Republican, ${n('democrat')} mainly Democratic, ${n('bipartisan')} bipartisan, ${v.filter(x=>!x.lean).length} with too few gifts to say.`);
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(e=>{console.error(e.message);process.exit(1);});
