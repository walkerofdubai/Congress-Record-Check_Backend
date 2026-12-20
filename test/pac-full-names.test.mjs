// Long committee names are cut at 39 characters in the FEC's contribution records; expandPacNames (public/pac-types.js)
// restores them only where that is certain, and the hover card words a PAC's sector by what its sponsor is.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {expandPacNames,expandFromFec,finishEnding} from '../public/pac-types.js';
import {makeOrgs} from '../public/orgs.js';
const load=async()=>JSON.parse(await fs.readFile(new URL('../public/research.json',import.meta.url),'utf8'));

test('a cut name takes the full name from its own FEC record',()=>{
  assert.equal(expandFromFec('American Association For Justice Politi','AMERICAN ASSOCIATION FOR JUSTICE POLITICAL ACTION COMMITTEE (AAJ PAC)'),'American Association For Justice Political Action Committee');
  assert.equal(expandFromFec('Truist Financial Corporation Federal PA','TRUIST FINANCIAL CORPORATION FEDERAL PAC'),'Truist Financial Corporation Federal PAC');
});
test('a similar-looking name of a different committee is never swapped in',()=>{
  assert.equal(expandFromFec('American Association For Justice Politi','AMERICAN ASSOCIATION FOR JUSTICE FUND'),null);
  assert.equal(expandFromFec('American Association of Orthopaedic Sur','AMERICAN ASSOCIATION OF ORTHOPAEDIC SURGEONS--PAC OF AAOS')?.startsWith('American Association of Orthopaedic Surgeons'),true);
  assert.equal(expandFromFec('Delta Air Lines Political Action Commit','DELTA AIR LINES PAC'),null,'the FEC name is a different wording, so nothing is guessed');
});
test('obvious endings are finished and a dangling bracket is dropped; nothing else is guessed',()=>{
  assert.equal(finishEnding('Elizabeth Duke Energy Corporation Employee Politi'),'Elizabeth Duke Energy Corporation Employee Political Action Committee');
  assert.equal(finishEnding('Fayette County Democratic Central Commi'),'Fayette County Democratic Central Committee');
  assert.equal(finishEnding('Anduril Industries, Inc. PAC (anduril P'),'Anduril Industries, Inc. PAC');
  assert.equal(finishEnding('Nuclear Energy Institute Federal PAC Ne'),'Nuclear Energy Institute Federal PAC Ne');
});
test('on the real data the cut names are restored and the old spelling is kept',async()=>{
  const d=await load(),before=[...d.pacNames];expandPacNames(d);
  assert.equal(d.pacNamesCut.join('|'),before.join('|'));
  assert.equal(d.pacNames.length,before.length);
  const i=before.indexOf('American Association For Justice Politi');
  assert.equal(d.pacNames[i],'American Association For Justice Political Action Committee');
  assert.equal(d.pacNames.filter(n=>/ Politi$/.test(n)).length,0,'no name still ends in "Politi"');
  for(let k=0;k<before.length;k++)if(d.pacNames[k]!==before[k])assert.ok(d.pacNames[k].length>=before[k].length-40,`${before[k]} -> ${d.pacNames[k]}`);
  const again=[...d.pacNames];expandPacNames(d);assert.deepEqual(d.pacNames,again,'running it twice changes nothing');
});
test("the trial lawyers' PAC is described as an association, not a firm",async()=>{
  const d=expandPacNames(await load()),o=makeOrgs(d,{}),i=d.pacNames.findIndex(n=>/^American Association For Justice Political/.test(n));
  const t=o.pac(i);
  assert.match(t,/trial lawyers/i);assert.doesNotMatch(t,/law & lobbying firms/i);
  assert.doesNotMatch(d.categories.law,/^Law & lobbying firms$/);
});
test('a membership-group PAC with no hand-written entry is worded as an association in its sector',async()=>{
  const d=expandPacNames(await load()),o=makeOrgs(d,{});
  const hit=d.pacNames.map((n,i)=>[n,i]).find(([n,i])=>/^PAC/.test(o.pac(i).split('\n').find(l=>l.startsWith('• Who:'))?.slice(7)||'')===false&&/Professional or membership association PAC in /.test(o.pac(i)));
  assert.ok(hit,'at least one card uses the membership wording');
});
