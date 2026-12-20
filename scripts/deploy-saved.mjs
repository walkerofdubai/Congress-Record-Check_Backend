// Puts the site on Cloudflare from saved answers: tests, a fresh api:export, then one deploy. Run on the Mac with npm start
// running in another window and after `npx wrangler login` once.
//   npm run deploy:saved              test, export, stage, deploy
//   npm run deploy:saved -- --stage   only build .build/saved-site (to look at, or to try with `npx wrangler dev -c wrangler.saved.jsonc`)
//   npm run deploy:saved -- --skip-export   use the files already in .local/api-saved
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const has=f=>process.argv.includes(f),saved=path.join(root,'.local/api-saved'),site=path.join(root,'.build/saved-site');
const run=(cmd,args)=>{const r=spawnSync(cmd,args,{cwd:root,stdio:'inherit'});if(r.status!==0){console.error(`\nStopped: ${cmd} ${args.join(' ')} did not finish. Nothing was deployed.`);process.exit(1);}};
if(!has('--stage')){console.log('1. Running the tests');run('npm',['test','--silent']);}
if(!has('--skip-export')&&!has('--stage')){console.log('2. Saving the site\'s answers (needs npm start running)');run('node',['scripts/export-api.mjs']);}
if(!fs.existsSync(path.join(saved,'profile'))){console.error('No saved answers in .local/api-saved. Run npm run api:export first.');process.exit(1);}
console.log('3. Building the upload');
fs.rmSync(site,{recursive:true,force:true});fs.mkdirSync(site,{recursive:true});
fs.cpSync(path.join(root,'public'),site,{recursive:true});
fs.cpSync(saved,path.join(site,'_api'),{recursive:true});
fs.rmSync(path.join(site,'_api/missing.json'),{force:true});
// The date the site shows as "Data last updated" (public/data-stamp.js); the local site has no such file.
fs.writeFileSync(path.join(site,'data-updated.json'),JSON.stringify({updatedAt:new Date().toISOString()}));
// Cloudflare takes up to 25 MiB per file.
const big=[];(function walk(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name);if(e.isDirectory())walk(p);else if(fs.statSync(p).size>25*1024*1024)big.push(p);}})(site);
if(big.length){console.error('Too big for Cloudflare (over 25 MiB):\n'+big.join('\n'));process.exit(1);}
if(has('--stage')){console.log('Built .build/saved-site. Not deployed.');process.exit(0);}
console.log('4. Deploying');run('npx',['wrangler','deploy','-c','wrangler.saved.jsonc']);
