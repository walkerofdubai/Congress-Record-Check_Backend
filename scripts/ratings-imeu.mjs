// IMEU Policy Project's "119th Congress Positive Actions" tables are public Airtable shared views (one for the Senate, one for the House).
// The page draws only the rows on screen, so this scrolls the grid and collects every row: name, party-state(-district) and the Score column.
//   node scripts/ratings-imeu.mjs        writes .local/ratings-pulled/imeu.json for scripts/ratings-import.mjs
// The Score is a count of positive actions (out of the number of action columns in the table); it is kept as a percent of that count.
import fs from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
export const VIEWS={H:'https://airtable.com/appGgDmJwGbONxOSE/shr2KsHJ7blCxCzNT',S:'https://airtable.com/appzh0R27hBsSVYdO/shrnZB6zAZhUXtu62'};
// "Sen. Ben Ray Luján (D-NM)", "Rep. Summer Lee (D-PA-12)", "Whip Dick Durbin (D-IL)", 'Sen. Richard "Dick" Blumenthal (D-CT)'
export function parseLabel(label){
  const m=/^(?:(?:Sen\.|Rep\.|Del\.|Whip|Leader|Speaker|Majority Leader|Minority Leader|Delegate)\s+)+(.+?)\s*\(([DRI])-([A-Z]{2})(?:-(\d{1,2}|AL))?\)\s*$/.exec(String(label||'').trim());
  if(!m)return null;
  return {name:m[1].replace(/"/g,'').replace(/\s+/g,' ').trim(),party:m[2],state:m[3],district:m[4]===undefined?undefined:m[4]==='AL'?0:Number(m[4])};
}
export function toRows(table,chamber,{year='119th Congress'}={}){
  // The Score is how many of the table's action columns hold a 1, so the most possible is the number of action columns.
  const max=table.max,rows=[];let skipped=0;
  for(const r of table.rows){
    const p=parseLabel(r.label);if(!p||!Number.isFinite(r.score)){skipped++;continue;}
    rows.push({name:p.name,state:p.state,chamber,party:p.party,...(chamber==='H'?{district:p.district??0}:{}),score:Math.round(100*r.score/max),year});
  }
  return {rows,skipped,max};
}
async function scrape(page,url){
  await page.goto(url,{waitUntil:'networkidle',timeout:60000});await page.waitForTimeout(2500);
  const got=new Map();let headers=[];
  const grab=()=>page.evaluate(()=>{
    const rowsL=[...document.querySelectorAll('.dataRow.leftPane[data-rowid]')],rowsR=[...document.querySelectorAll('.dataRow.rightPane[data-rowid]')];
    const cells=el=>[...el.querySelectorAll('.cell')].map(c=>c.innerText.trim());
    const hdr=[...document.querySelectorAll('.headerRow .cell,.headerRow [role=columnheader]')].map(c=>c.innerText.trim()).filter(Boolean);
    const right=Object.fromEntries(rowsR.map(r=>[r.dataset.rowid,cells(r)]));
    return {hdr,rows:rowsL.map(r=>({id:r.dataset.rowid,left:cells(r),right:right[r.dataset.rowid]||[]}))};
  });
  for(let i=0;i<120;i++){
    const g=await grab();if(g.hdr.length>headers.length)headers=g.hdr;
    const before=got.size;for(const r of g.rows)got.set(r.id,r);
    await page.mouse.move(700,500);await page.mouse.wheel(0,900);await page.waitForTimeout(350);
    if(i>3&&got.size===before){const g2=await grab();for(const r of g2.rows)got.set(r.id,r);if(got.size===before)break;}
  }
  return {headers,rows:[...got.values()]};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const {chromium}=await import('playwright');
  const browser=await chromium.launch(process.env.PW_CHROMIUM?{executablePath:process.env.PW_CHROMIUM}:{});
  const out={};
  for(const [ch,url] of Object.entries(VIEWS)){
    const page=await browser.newPage({viewport:{width:3200,height:1100}});
    out[ch]=await scrape(page,url);console.log(ch,out[ch].rows.length,'rows;',out[ch].headers.length,'columns');
  }
  await browser.close();
  await fs.mkdir(new URL('../.local/ratings-pulled/',import.meta.url),{recursive:true});
  await fs.writeFile(new URL('../.local/imeu-raw.json',import.meta.url),JSON.stringify(out));
  const rows=[];let skipped=0;
  for(const [ch,raw] of Object.entries(out)){const r=toRows(tableOf(raw),ch);rows.push(...r.rows);skipped+=r.skipped;}
  console.log(`imeu: ${rows.length} rows (${rows.filter(r=>r.chamber==='S').length} Senate, ${rows.filter(r=>r.chamber==='H').length} House), ${skipped} skipped`);
  await fs.writeFile(new URL('../.local/ratings-pulled/imeu.json',import.meta.url),JSON.stringify({group:'imeu',year:'119th Congress',source:'page',url:'https://www.imeupolicyproject.org/senate2025',rows},null,1)+'\n');
}

export function tableOf(raw){
  // raw: {headers, rows:[{left:[rowNumber,label], right:[score, …action cells]}]}; headers[0] is the table's title, headers[1] "Score".
  return {max:raw.headers.length-2,rows:raw.rows.map(r=>({label:r.left[1],score:Number(r.right[0])}))};
}
