// How long each upkeep job really takes on this computer, from the log autopilot keeps (.local/job-times.jsonl): per job,
// its runs, the slowest and the average, and which step is the slow one. Also how long each job waited since it last ran
// (.local/autopilot.json), so you can see what is behind. Run it after a week or two of npm start.
//   npm run jobs:times
import fs from 'node:fs';
const read=f=>{try{return fs.readFileSync(f,'utf8');}catch{return '';}};
const fmt=ms=>ms<1000?`${ms} ms`:ms<60e3?`${(ms/1e3).toFixed(1)} s`:ms<3600e3?`${(ms/60e3).toFixed(1)} min`:`${(ms/3600e3).toFixed(1)} h`;
export function summarize(lines){
  const by={};
  for(const l of lines){let r;try{r=JSON.parse(l);}catch{continue;}const j=(by[r.job]||={runs:0,failed:0,total:0,max:0,steps:{}});
    j.runs++;if(!r.ok)j.failed++;j.total+=r.ms;j.max=Math.max(j.max,r.ms);for(const [n,ms] of r.steps||[]){const s=(j.steps[n]||={n:0,total:0,max:0});s.n++;s.total+=ms;s.max=Math.max(s.max,ms);}}
  return by;
}
if(import.meta.url===`file://${process.argv[1]}`){
  const by=summarize(read('.local/job-times.jsonl').split('\n').filter(Boolean));
  if(!Object.keys(by).length){console.log('No timings yet: they are recorded each time npm start runs a job (since Dec. 6, 2026).');process.exit(0);}
  for(const [k,j] of Object.entries(by).sort((a,b)=>b[1].max-a[1].max)){
    console.log(`${k}: ${j.runs} run${j.runs===1?'':'s'}${j.failed?` (${j.failed} failed)`:''}, average ${fmt(j.total/j.runs)}, slowest ${fmt(j.max)}`);
    for(const [n,s] of Object.entries(j.steps).sort((a,b)=>b[1].max-a[1].max))console.log(`    ${n}: average ${fmt(s.total/s.n)}, slowest ${fmt(s.max)}`);}
}
