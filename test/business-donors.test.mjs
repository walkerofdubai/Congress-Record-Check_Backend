// Corporation Compromised for the basic profiles (Dec. 10, 2026): their business donors come from the FEC's bulk files
// (scripts/build-business-donors.mjs, public/business-donors.json), so every sitting member gets the score's two parts,
// and a member whose donors haven't been read waits instead of counting as no business money.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {businessDonors,groupCommittees} from '../scripts/build-business-donors.mjs';
import {bulkFunders,businessLoyalty} from '../public/influence.js';
import {bulkBusinessDonors,sameOrg,orgWords} from '../public/lobbied.js';
import {makeScorer,gradedPeople,sixContext} from '../public/scoring.js';
import {sixFiles} from '../scripts/scores-monthly.mjs';
const read=async f=>JSON.parse(await fs.readFile(new URL(`../${f}`,import.meta.url),'utf8'));

test('the build keeps each business funder\'s money and the 20 largest business PACs, net of refunds',()=>{
  const groups=[{key:'nfib',org:'National Federation of Independent Business',fecIds:[{id:'C00101105'}],committees:[]},
    {key:'aflcio',org:'AFL-CIO',fecIds:[{id:'C00003806'}]},{key:'nar',org:'National Association of Realtors',fecIds:[],pacMatch:['^National Assoc(iation|\\.)? of Realtors']}];
  const committees=[['C00101105','membership','NFIB FEDERAL PAC'],['C00030718','trade','NATIONAL ASSOCIATION OF REALTORS POLITICAL ACTION COMMITTEE'],['C00003806','labor','AFL-CIO COPE'],['C00000001','corporate','ACME CORP PAC']];
  const groupOf=groupCommittees(groups,committees);
  assert.deepEqual([...groupOf].sort(),[['C00030718','nar'],['C00101105','nfib']],'a union isn\'t a business funder; a PAC is found by its ID or its name');
  const kinds=new Map(committees.map(([id,k])=>[id,k])),byCand=new Map([['H1','a'],['S1','b'],['H9','c']]);
  const people=businessDonors([{cand:'H1',cmte:'C00101105',amount:5000},{cand:'H1',cmte:'C00030718',amount:2500},{cand:'H1',cmte:'C00000001',amount:1000},
    {cand:'H1',cmte:'C00000001',amount:-1000},{cand:'S1',cmte:'C00003806',amount:5000}],byCand,kinds,groupOf,{b:{cfg:[300,2,'C1']},a:{nar:[120,1,'C2']}});
  assert.deepEqual(people.a.groups,{nfib:[5000,1,0],nar:[2500,1,120]},'money from each group\'s PAC, with what it forwarded');
  assert.deepEqual(people.a.top,[['C00030718',2500]],'a refunded check drops out; a membership group\'s PAC isn\'t a business PAC');
  assert.deepEqual(people.b,{groups:{cfg:[0,0,300]},top:[]},'a union\'s PAC money only, and gifts a business group forwarded');
  assert.equal(people.c,undefined,'no check of any kind under their ID: not read, so not listed');
});

test('a basic profile\'s business funders are compared on the saved votes like a full profile\'s',()=>{
  const groups=[{key:'chamber',org:'U.S. Chamber of Commerce',positions:[{voteId:'v1',wanted:'Yea'},{voteId:'v2',wanted:'Nay'},{voteId:'v3',wanted:'Yea'}]},
    {key:'aflcio',org:'AFL-CIO',positions:[{voteId:'v1',wanted:'Nay'}]}];
  const votes=[{id:'v1',pos:{x:'Yea'}},{id:'v2',pos:{x:'Yea'}},{id:'v3',pos:{x:'Not in office'}}];
  const f=bulkFunders('x',{groups:{chamber:[10000,2,0],aflcio:[5000,1,0]}},groups,votes);
  assert.deepEqual(f.map(x=>x.key),['chamber']);
  assert.deepEqual(f[0].compared.map(c=>[c.voteId,c.match]),[['v1',true],['v2',false]],'a vote before they took office isn\'t compared');
  assert.deepEqual(bulkFunders('x',{groups:{chamber:[0,0,0]}},groups,votes),[],'no money from it: not a funder');
  const tallies={v1:{R:{Yea:40,Nay:10}},v2:{R:{Yea:40,Nay:10}}};
  assert.equal(businessLoyalty(f,'R',tallies).n,2);
});

test('the PACs\' full names are matched to lobbying clients, and a client named by a shared first word alone is not',()=>{
  const d=bulkBusinessDonors({top:[['C1',5000],['C2',4000]]},{C1:'DELL TECHNOLOGIES, INC. POLITICAL ACTION COMMITTEE',C2:'SOUTHERN MINNESOTA BEET SUGAR COOPERATIVE PAC'},
    [{org:'National Association of Realtors',pac:3000}]);
  assert.deepEqual(d.map(x=>x.org),['DELL TECHNOLOGIES, INC. POLITICAL ACTION COMMITTEE','SOUTHERN MINNESOTA BEET SUGAR COOPERATIVE PAC','National Association of Realtors']);
  assert.ok(sameOrg(d[0].words,'DELL INC'),'Dell Technologies is Dell');
  assert.ok(!sameOrg(d[1].words,'SOUTHERN'),'Southern Minnesota Beet Sugar Cooperative isn\'t "Southern"');
  const w=n=>orgWords(n,{pac:true,full:true});
  assert.ok(!sameOrg(w('SUGAR CANE GROWERS COOPERATIVE OF FLORIDA (PAC)'),'U.S. SUGAR CORPORATION'),'nor is the Florida cane growers\' cooperative U.S. Sugar');
  assert.ok(!sameOrg(w('DELTA DENTAL PLANS ASSOCIATION PAC'),'DELTA'),'Delta Dental isn\'t "Delta"');
  assert.ok(!sameOrg(w('FARMERS RICE COOPERATIVE PAC'),'FARMERS'),'a rice cooperative isn\'t Farmers Insurance');
  assert.ok(!sameOrg(w('THE CAPITAL GROUP COMPANIES INC POLITICAL ACTION COMMITTEE'),'THE CAPITAL CORPORATION'),'both come down to "capital"');
  assert.ok(sameOrg(w('TARGET CITIZENS PAC'),'TARGET CORPORATION'),'Target is still Target');
  assert.ok(sameOrg(w('NATIONAL BEER WHOLESALERS ASSOCIATION POLITICAL ACTION COMMITTEE'),'NATIONAL BEER WHOLESALERS ASSOCIATION'));
  assert.deepEqual(orgWords('MORTGAGE BANKERS ASSOCIATION POLITICAL ACTION COMMITTEE (MORPAC)',{pac:true,full:true}),['mortgage','bankers','association'],'a full name keeps its last word');
});

test('on the data on file, the basic profiles get Corporation Compromised, and an unread one waits',async()=>{
  const research=await read('public/research.json'),files=sixFiles(),tallies=(await read('public/vote-party.json')).votes;
  const sc=makeScorer(research,undefined,undefined,tallies,{statePvp:files.statePvp});
  const people=gradedPeople(research,{senate:files.senate.senators,house:files.house.members});
  const ctx=sixContext({...files}),none=sixContext({...files,businessDonors:null}),cci=(p,c)=>sc.six(p,c).peoplefirst.cci;
  const cotton=people.find(p=>p.id==='cotton');
  assert.ok(cotton.basic&&files.businessDonors.people.cotton,'Tom Cotton is a basic profile the FEC files list');
  const c=cci(cotton,ctx);
  assert.ok(c.index!=null&&c.parts.lobbiedBills!=null&&c.lobbied.n>=3,`Cotton's index ${c.index}`);
  assert.ok(c.parts.businessVotes!=null,'his business funders took sides on 5 or more of his votes');
  // Without the file, the same profile waits: not read is not "no business money".
  const w=cci(cotton,none);
  assert.equal(w.index,null);assert.equal(w.unread,true);assert.match(w.why,/haven't been read/);
  assert.equal(sc.six(cotton,none).peoplefirst.blended,false,'and the grade is Legislative Action alone');
  // A sitting member with no PAC check under any candidate ID on file isn't listed, so they wait too.
  // (Lois Frankel was the example until Dec. 10, 2026, when every FEC ID a member has was read.)
  const zinke=people.find(p=>p.id==='zinke');
  assert.ok(zinke.basic);
  assert.equal(files.businessDonors.people.zinke,undefined);assert.match(cci(zinke,ctx).why,/aren't in the FEC files read yet/);
  assert.ok(files.businessDonors.people.frankel,'Frankel is read under her second FEC ID');
  // The full profiles keep their reviewed donors.
  const ossoff=people.find(p=>p.id==='ossoff');
  assert.deepEqual(cci(ossoff,ctx),cci(ossoff,none));
  const withIndex=people.filter(p=>cci(p,ctx).index!=null).length;
  assert.ok(withIndex>300,`${withIndex} have Corporation Compromised (11 before Dec. 10, 2026)`);
});
