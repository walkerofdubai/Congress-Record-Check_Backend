// How many documents in the Justice Department's Epstein Library name each member of Congress (since Dec. 18, 2026).
// A count of documents that name them: not a finding of anything, never counted in a score (public/epstein-mentions.js).
//
// The library is at https://www.justice.gov/epstein (Data Sets 1-12 of the Epstein Files Transparency Act, plus the court,
// FBI, FOIA and earlier releases). The site asks the visitor to confirm their age before it serves a file, so this job
// doesn't download anything: it reads a folder of the files you saved (PDFs, or text files already extracted).
//   npm run epstein:count -- <folder>                    count, print, write nothing public (a trial run)
//   npm run epstein:count -- <folder> --write            write public/epstein-mentions.json, "not counted yet" on the site
//   npm run epstein:count -- <folder> --write --complete the folder holds every file of the library: the site shows the counts
//   --no-ocr        don't OCR scans       --only a,b      only these people's ids        --library "DOJ Epstein Library, Data Sets 1-12"   the label on the card
// PDFs are read with pdftotext (brew install poppler). A scan (a PDF with no text layer) is read by OCR (since Dec. 18, 2026,
// the owner's call): its pages are turned into images (pdftoppm) and read by Tesseract (brew install tesseract poppler),
// and the text is kept in .local/epstein/ocr/ so a stopped run picks up where it left off (OCR of a whole library takes
// days: stop with Ctrl+C and run it again). --no-ocr skips it. A scan OCR can't read is counted as unread, not as having
// no names, and the card says how many weren't searched. Details of every match, and the "possible" ones that weren't counted, go to .local/epstein/hits.json
// (never committed) so the matches can be spot-checked.
//
// A document names someone when the text has their last name with their first name (or a form of it, or its initial)
// in front, or a title ("Representative Plaskett"); a different first name is someone else ("Lisa", "Josh Smith").
// That is the legal check's matcher (scripts/legal-check.mjs names()), tested on real data. Added here:
//   - a match counts only with a title in front (Rep., Senator ...), or with their first name right in front of the last name
//     and a sign of Congress (Rep., Sen., "House of Representatives" ...) within 200 characters. A name with their own
//     first name and nothing else ("Patrick Ryan", a reporter's byline; "Steven Cohen", the financier) is a possible
//     match: it is listed in the spot-check file and never counted (the files name many private people with a member's name);
//   - two people on the roster with the same first and last name are never counted (the record can't tell them apart);
//   - a person's own email address, a company's or a committee's name that contains theirs ("Smith for Congress",
//     "Friends of Jason Smith") and a signer's title (Chairman Guest) are the matcher's existing guards.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import os from 'node:os';
import {namesOf,names,givenMatch} from './legal-check.mjs';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
export const OUT='public/epstein-mentions.json',HITS='.local/epstein/hits.json';
const read=f=>JSON.parse(fs.readFileSync(path.join(ROOT,f),'utf8')),readIf=f=>{try{return read(f);}catch{return null;}};
const lc=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');

// Surnames common enough that a match alone isn't their person (the 120 most common US surnames plus the ones that are
// also first names or places, which the files are full of).
export const COMMON=new Set(('smith johnson williams brown jones garcia miller davis rodriguez martinez hernandez lopez gonzalez wilson anderson thomas taylor moore jackson martin lee perez thompson white harris sanchez clark ramirez lewis robinson walker young allen king wright scott torres nguyen hill flores green adams nelson baker hall rivera campbell mitchell carter roberts gomez phillips evans turner diaz parker cruz edwards collins reyes stewart morris morales murphy cook rogers gutierrez ortiz morgan cooper peterson bailey reed kelly howard ramos kim cox ward richardson watson brooks chavez wood james bennett gray mendoza ruiz hughes price alvarez castillo sanders patel myers long ross foster powell jenkins perry russell sullivan bell coleman butler henderson barnes fisher graham ford hunt wells day carson grant stone marshall kennedy hayes warren hart burns franklin lane crawford') .split(/\s+/));
// A sign that the text is about Congress, near the name.
export const CONGRESS=/\b(?:Congress(?:man|woman|ional)?|Rep\.|Reps\.|Representatives?|Senators?|Sens\.|Sen\.|U\.?S\.? (?:House|Senate)|House of Representatives|Capitol Hill|Member of Congress|House Speaker|Speaker of the House|\((?:D|R|I)[-,\s]?[A-Z]{0,2}\)|\b[DR]-[A-Z]{2}\b)/;
const WINDOW=200;
const TITLED=/^(?:Rep|Reps|Representative|Representatives|Congressman|Congresswoman|Sen|Sens|Senator|Senators)\.?$/;

// The roster: senators, House members and members-elect (public/*.json).
export function roster(){
  const all=[...read('public/senate.json').senators.map(x=>({...x,chamber:'S'})),...read('public/house.json').members.map(x=>({...x,chamber:'H'})),...(readIf('public/members-elect.json')?.members||[])];
  const seen=new Set();return all.filter(p=>p.id&&p.name&&!seen.has(p.id)&&seen.add(p.id));
}
// Matcher for a roster: a function (text) -> Map of the ids named in it, each with the text around the match.
export function matcher(people){
  const info=people.map(p=>({p,ns:namesOf(p)}));
  // two people with the same first and last name can't be told apart
  const key=i=>`${lc(i.ns.last)}|${lc(i.ns.given[0]||'')}`,n=new Map();info.forEach(i=>n.set(key(i),(n.get(key(i))||0)+1));
  const usable=info.filter(i=>i.ns.last&&n.get(key(i))===1);
  const byLast=new Map();for(const i of usable){const k=lc(i.ns.last).replace(/[\s-]+/g,' ');(byLast.get(k)||byLast.set(k,[]).get(k)).push(i);}
  const lastRe=new RegExp(`(?<![A-Za-z'-])(${[...byLast.keys()].sort((a,b)=>b.length-a.length).map(k=>esc(k).replace(/ /g,'[\\s-]+')).join('|')})(?![A-Za-z'-])`,'gi');
  return function named(text){
    const out=new Map(),t=String(text||'').replace(/-\s*\n\s*/g,'').replace(/\s+/g,' ');let m;
    lastRe.lastIndex=0;
    while((m=lastRe.exec(t))){
      const cands=byLast.get(lc(m[1]).replace(/[\s-]+/g,' '));if(!cands)continue;
      const a=Math.max(0,m.index-WINDOW),b=Math.min(t.length,m.index+m[0].length+WINDOW),win=t.slice(a,b);
      // the name's own spot in the window, so "names" reads the words in front of it
      const local=t.slice(Math.max(0,m.index-60),m.index+m[0].length+60);
      for(const {p,ns} of cands){
        if(out.has(p.id))continue;
        // the last name must be capitalized as a name (the matcher checks the words around it)
        if(!names(local,p,ns))continue;
        // the words just in front of their last name, in reading order
        const before=t.slice(Math.max(0,m.index-60),m.index).trim().split(/\s+/).slice(-3).map(w=>w.replace(/[,;:()"“”]+$/,'').replace(/^[("“]+/,''));
        const titled=before.some(w=>TITLED.test(w)),near=before.slice(-2),ctx=CONGRESS.test(win);
        const adjacent=near.some(w=>w.length>1&&givenMatch(w,ns.given)),exact=near.some(w=>w.length>1&&ns.given.includes(lc(w).replace(/\.$/,'')));
        const common=COMMON.has(lc(ns.last));
        if(titled||(adjacent&&ctx))out.set(p.id,{win,sure:true});
        // their name with their own first name but nothing to tell them from a namesake ("Patrick Ryan", a reporter's byline):
        // listed for the spot-check, never counted
        else if(adjacent&&exact&&!common)out.set(p.id,{win,sure:false});
      }
    }
    return out;
  };
}
// Text of one file: a .txt as it is, a .pdf through pdftotext (null when pdftotext isn't installed).
export function fileText(f){
  if(/\.txt$/i.test(f))return fs.readFileSync(f,'utf8');
  if(/\.pdf$/i.test(f)){try{return execFileSync('pdftotext',['-q','-layout',f,'-'],{encoding:'utf8',maxBuffer:256*1024*1024});}catch(e){if(e.code==='ENOENT')throw new Error('pdftotext is not installed (brew install poppler)');return '';}}
  return undefined;
}
// A scan's text by OCR, kept in .local/epstein/ocr/<document>.txt (null when OCR isn't wanted).
export function ocrText(f,id,{root=ROOT}={}){
  const cache=path.join(root,'.local/epstein/ocr',`${id}.txt`);
  if(fs.existsSync(cache))return fs.readFileSync(cache,'utf8');
  const work=fs.mkdtempSync(path.join(os.tmpdir(),'epocr-'));
  try{
    const run=(c,a)=>{try{return execFileSync(c,a,{encoding:'utf8',maxBuffer:256*1024*1024,timeout:30*60_000,stdio:['ignore','pipe','ignore']});}catch(e){if(e.code==='ENOENT')throw new Error(`${c} is not installed (brew install tesseract poppler), or run with --no-ocr`);return '';}};
    run('pdftoppm',['-r','200','-png',f,path.join(work,'p')]);
    const pages=fs.readdirSync(work).filter(n=>/^p-\d+\.png$/.test(n)).sort();
    const text=pages.map(n=>run('tesseract',[path.join(work,n),'-'])).join('\n\f\n');
    fs.mkdirSync(path.dirname(cache),{recursive:true});fs.writeFileSync(cache,text);
    return text;
  }finally{fs.rmSync(work,{recursive:true,force:true});}
}
// A page with letters in it; a scan has none (or a few stray marks).
export const hasText=t=>(String(t).match(/[A-Za-z]/g)||[]).length>=40;
export function* walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const f=path.join(dir,e.name);if(e.isDirectory())yield* walk(f);else if(/\.(txt|pdf)$/i.test(e.name))yield f;}}

export function count(dir,{only=null,log=console.log,ocr=true,root=ROOT}={}){
  const people=roster().filter(p=>!only||only.includes(p.id)),named=matcher(people);
  const res=Object.fromEntries(people.map(p=>[p.id,{count:0,possible:0,ids:[]}])),hits={};
  const seen=new Set();let docs=0,noText=0,ocred=0;
  for(const f of walk(dir)){
    const id=path.basename(f).replace(/\.[^.]+$/,'');if(seen.has(id))continue;seen.add(id);
    let t=fileText(f);if(t===undefined)continue;docs++;
    if(!hasText(t)&&ocr&&/\.pdf$/i.test(f)){t=ocrText(f,id,{root});if(hasText(t))ocred++;}
    if(!hasText(t)){noText++;continue;}
    for(const [pid,{win,sure}] of named(t)){const r=res[pid];(hits[pid]||(hits[pid]=[])).push({doc:id,counted:sure,snippet:win});
      if(!sure){r.possible++;continue;}
      r.count++;if(r.ids.length<25)r.ids.push(id);}
    if(docs%5000===0)log(`${docs} files read`);
  }
  return {res,hits,docs,noText,ocred,people};
}
export function main(argv=process.argv.slice(2)){
  const dir=argv.find(a=>!a.startsWith('--')&&argv[argv.indexOf(a)-1]!=='--only'&&argv[argv.indexOf(a)-1]!=='--library');
  const opt=k=>{const i=argv.indexOf(k);return i>=0?argv[i+1]:null;};
  if(!dir||!fs.existsSync(dir)){console.error('Usage: npm run epstein:count -- <folder of the files you saved> [--write] [--complete] [--only a,b]');process.exit(1);}
  const only=opt('--only')?.split(',')||null,library=opt('--library')||'DOJ Epstein Library';
  const {res,hits,docs,noText,ocred,people}=count(dir,{only,ocr:!argv.includes('--no-ocr')});
  console.log(`${docs} files read (${ocred} scans read by OCR), ${noText} with no readable text, ${people.length} people searched`);
  const top=Object.entries(res).filter(([,r])=>r.count).sort((a,b)=>b[1].count-a[1].count);
  console.log(`${top.length} people named in at least one file. Top 15:`);for(const [id,r] of top.slice(0,15))console.log(`  ${String(r.count).padStart(6)}  ${id}`);
  fs.mkdirSync(path.join(ROOT,'.local/epstein'),{recursive:true});fs.writeFileSync(path.join(ROOT,HITS),JSON.stringify(hits,null,1));
  console.log(`Every match, with the text around it, is in ${HITS} (not committed): spot-check it before --write.`);
  if(!argv.includes('--write')){console.log('Trial run: nothing written to the site.');return;}
  const complete=argv.includes('--complete'),prev=readIf(OUT)?.people||{};
  const out={about:'How many documents in the Justice Department\'s Epstein Library name each person (scripts/epstein-count.mjs). A count of mentions, not a finding of anything, and never part of a score. complete is true only when the run read every file of the library; otherwise the site shows "Not counted yet".',
    asof:new Date().toISOString().slice(0,10),complete,library,docs,noText,ocred,people:only?{...prev,...res}:res};
  fs.writeFileSync(path.join(ROOT,OUT),JSON.stringify(out)+'\n');
  console.log(`Wrote ${OUT}${complete?'':' (incomplete: the site still shows "Not counted yet")'}.`);
}
if(import.meta.url===pathToFileURL(process.argv[1]||'').href)main();
