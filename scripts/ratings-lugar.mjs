// The Lugar Center's Bipartisan Index: two PDFs, Senate and House, each a table of members with an index score (about -3 to +5,
// NOT a percent). The site shows the RANK ("7th of 98"), never a letter or a percent (the owner's choice, Dec. 19, 2026).
//   npm run ratings:lugar   (needs poppler for pdftotext: brew install poppler)
// Fetches both PDFs, reads their text, writes .local/ratings-pulled/lugar.json for scripts/ratings-import.mjs. The newest edition
// the center has published is 2023 (118th Congress); the file says so, and the page shows that year.
import fs from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {layoutText} from './ratings-pdf.mjs';

const root=new URL('../',import.meta.url);
export const LUGAR={year:'2023',url:'https://www.thelugarcenter.org/ourwork-Bipartisan-Index.html',
  files:{S:'https://www.thelugarcenter.org/assets/htmldocuments/2023_BPI_Senate.pdf',H:'https://www.thelugarcenter.org/assets/htmldocuments/2023_BPI_House_FULL.pdf'}};
// Each line holds two copies of the table (by score, then alphabetical): "rank First Last ST P score". Every member appears twice,
// so rows are kept by rank. A name that wraps onto two lines has its numbers on the other line and is skipped (counted).
export function parseLugar(text,chamber){
  const by=new Map(),RE=/(?:^|\s)(\d{1,3})\s+([^\d\n]+?)\s+([A-Z]{2})\s+([DRI])\s+(-?\d+\.\d+)(?=\s|$)/g;
  for(const line of String(text||'').split('\n'))for(const m of line.matchAll(RE)){
    const rank=Number(m[1]),score=Number(m[5]);
    // pdftotext hands accented letters over as Latin-1 bytes (BarragÃ¡n) and leaves a zero-width space in some names.
    let name=m[2].replace(/[\u200b\u00ad]/g,'').replace(/\s+/g,' ').trim();if(/Ã/.test(name))name=Buffer.from(name,'latin1').toString('utf8');
    if(!by.has(rank))by.set(rank,{rank,name,state:m[3],party:m[4],chamber,score});
  }
  return [...by.values()];
}
// The center's own rank numbers (1 = most bipartisan) are used as printed, out of the highest rank seen. The alphabetical copy of the
// table and the by-score copy must agree on each member's score; a name that wraps over two lines is skipped, so its rank is simply
// not given to anyone.
export function ranked(rows,of){
  const top=of||Math.max(0,...rows.map(r=>r.rank));
  return rows.map(r=>({name:r.name,state:r.state,chamber:r.chamber,party:r.party,rank:r.rank,of:top,year:LUGAR.year}));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const rows=[];
  for(const [ch,url] of Object.entries(LUGAR.files)){
    const res=await fetch(url,{headers:{'User-Agent':'Mozilla/5.0 (compatible; CivicTrace/1.0; scorecards)'}});
    const bytes=new Uint8Array(await res.arrayBuffer());
    if(!res.ok||String.fromCharCode(...bytes.slice(0,4))!=='%PDF'){console.log(`${ch==='S'?'Senate':'House'}: not a PDF (HTTP ${res.status}); left out`);continue;}
    await fs.mkdir(new URL('.local/ratings-pictures/lugar/',root),{recursive:true});
    const file=new URL(`.local/ratings-pictures/lugar/lugar-${ch}.pdf`,root);await fs.writeFile(file,bytes);
    const text=await layoutText(file.pathname);if(!text){console.log('pdftotext is not installed: brew install poppler');process.exit(1);}
    const got=parseLugar(text,ch);console.log(`${ch==='S'?'Senate':'House'}: ${got.length} members read`);rows.push(...ranked(got));
  }
  if(rows.length){await fs.mkdir(new URL('.local/ratings-pulled/',root),{recursive:true});
    await fs.writeFile(new URL('.local/ratings-pulled/lugar.json',root),JSON.stringify({group:'lugar',year:LUGAR.year,source:'pdf',url:LUGAR.url,rows},null,1)+'\n');
    console.log('wrote .local/ratings-pulled/lugar.json, ready for npm run ratings:import');}
}
