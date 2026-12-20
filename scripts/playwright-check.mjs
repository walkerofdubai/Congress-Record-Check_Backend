// Is Playwright ready here: the package found from this project, and its Chromium downloaded? Used by the Senate reports
// job, and by npm start to drop a "needs a browser once" reminder as soon as the setup is done (not only after the next
// successful run, which can be hours away or fail for another reason). Returns {ok:true} or {ok:false, why:'package'|'browser'}.
import fs from 'node:fs';
export async function playwrightReady(load=()=>import('playwright'),exists=fs.existsSync){
  let pw;
  try{pw=await load();}catch{return {ok:false,why:'package'};}
  try{const p=(pw.chromium||pw.default?.chromium).executablePath();if(!p||!exists(p))return {ok:false,why:'browser'};}
  catch{return {ok:false,why:'browser'};}
  return {ok:true};
}
export const SETUP_COMMAND='npm install && npx playwright install chromium';
