// API updates splits its key table into Public and Private and shows each provider's track record (public/key-record.js).
// Every key on the table has a record, each record cites a source unless nothing was found, and a source that was only
// lightly searched never reads "No issues found" (unknown is not none).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {KEY_RECORD,RECORD_STATES} from '../public/key-record.js';

const live=fs.readFileSync(new URL('../public/live.js',import.meta.url),'utf8');
const listed=[...live.matchAll(/\['([A-Z_]+)','https?:/g)].map(m=>m[1]);

test('every key on the API updates table has a track record, and every record is for a key on it',()=>{
  for(const k of listed)assert.ok(KEY_RECORD[k],`${k} has no track record`);
  for(const k of Object.keys(KEY_RECORD))assert.ok(listed.includes(k),`${k} has a record but isn't on the table`);
  assert.ok(listed.includes('PULSE_KEY')&&listed.includes('ANTHROPIC_API_KEY'));
});

test('each record has a group, a known state and https sources; flagged ones always cite one',()=>{
  for(const [k,r] of Object.entries(KEY_RECORD)){
    assert.ok(['public','private'].includes(r.group),k);
    assert.ok(RECORD_STATES[r.state],`${k}: unknown state ${r.state}`);
    assert.ok(r.who&&r.found,k);
    for(const [label,url] of r.sources){assert.ok(label,k);assert.match(url,/^https:\/\//,k);}
    if(r.state==='minor'||r.state==='case')assert.ok(r.sources.length>0,`${k} is flagged with no source`);
    if(r.state==='light')assert.match(r.found,/light|not searched/i,k);
  }
});

test('government agencies are Public and companies, nonprofits and labs are Private',()=>{
  const g=k=>KEY_RECORD[k].group;
  for(const k of ['FEC_API_KEY','CONGRESS_API_KEY','GOVINFO_API_KEY','LDA_API_KEY','REGULATIONS_API_KEY','SAM_API_KEY','SEC_USER_AGENT'])assert.equal(g(k),'public',k);
  for(const k of ['PULSE_KEY','OPENSTATES_API_KEY','LEGISCAN_API_KEY','COURTLISTENER_API_TOKEN','GOOGLE_API_KEY','NYT_API_KEY','THREADS_ACCESS_TOKEN','ANTHROPIC_API_KEY','EULERPOOL_API_KEY','BARGO_API_KEY'])assert.equal(g(k),'private',k);
  for(const k of ['SAM_API_KEY','LEGISCAN_API_KEY','BARGO_API_KEY','SEC_USER_AGENT'])assert.equal(KEY_RECORD[k].state,'light',`${k} was only lightly searched`);
});
