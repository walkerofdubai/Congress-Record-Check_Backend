// Trade Conflicts' donor part (Dec. 10, 2026): which donors a profile's trades are checked against, and the namesake
// guard on matching a traded company to a donor PAC.
import test from 'node:test';
import assert from 'node:assert/strict';
import {tradeDonors,markDonorTrades,donorIsCompany,tradesInDonors} from '../public/influence.js';
import {tradeConflicts} from '../public/six-scores.js';

const bulk={names:{C1:'SOUTHERN COMPANY EMPLOYEES PAC',C2:'SOUTHERN MINNESOTA BEET SUGAR COOPERATIVE POLITICAL ACTION COMMITTEE',C3:'AMAZON.COM SERVICES LLC SEPARATE SEGREGATED FUND (AMAZON PAC)'},
  people:{ann:{groups:{nar:[5000,2,0],aba:[0,0,0]},top:[['C2',5000],['C3',2500]]}}};
const groups=[{key:'nar',org:'National Association of Realtors'},{key:'aba',org:'American Bankers Association'}];

test('a basic profile\'s donors come from the FEC bulk file; one the file doesn\'t list is unknown, not none',()=>{
  const d=tradeDonors({id:'ann',basic:true},{bulk,groups});
  assert.equal(d.known,true);assert.equal(d.source,'bulk');
  assert.deepEqual(d.donors.map(x=>x.org),['SOUTHERN MINNESOTA BEET SUGAR COOPERATIVE POLITICAL ACTION COMMITTEE','AMAZON.COM SERVICES LLC SEPARATE SEGREGATED FUND (AMAZON PAC)','National Association of Realtors'],'a group that gave nothing is left out');
  const none=tradeDonors({id:'bob',basic:true},{bulk,groups});
  assert.equal(none.known,false);assert.deepEqual(none.donors,[]);assert.match(none.why,/aren't in the FEC files/);
  assert.equal(tradeDonors({id:'bob',basic:true},{bulk:null}).known,false);
  const full=tradeDonors({id:'cy',pac:{rows:[[0,1000]]},funderPos:[{org:'PhRMA'}]},{pacNames:['PFIZER INC. PAC']});
  assert.deepEqual(full.donors.map(x=>x.org),['PFIZER INC. PAC','PhRMA']);assert.equal(full.source,'reviewed');
});

test('unknown donors drop the donor part out of Trade Conflicts instead of counting 0%',()=>{
  const rows=Array.from({length:5},(_,i)=>({company:`Co ${i}`,asset:'stock',sector:'tech',conflict:i<2,amount:'$1,001 - $15,000'}));
  const unknown=tradeConflicts(rows,{inDonors:0,known:{nearVotes:false,donors:false}});
  assert.equal(unknown.parts.donors,null);assert.deepEqual(unknown.used,['committees']);assert.equal(unknown.index,40);
  const known=tradeConflicts(rows,{inDonors:0,known:{nearVotes:false,donors:true}});
  assert.equal(known.parts.donors,0);assert.ok(known.index<unknown.index,'a read list with no donor trades still counts');
});

test('namesakes: a donor PAC matches a traded company only on its whole name, followed by a PAC-name word',()=>{
  assert.equal(donorIsCompany('Southern Company','SOUTHERN COMPANY EMPLOYEES PAC'),true);
  assert.equal(donorIsCompany('Southern Company','SOUTHERN MINNESOTA BEET SUGAR COOPERATIVE POLITICAL ACTION COMMITTEE'),false,'same first word, another company');
  assert.equal(donorIsCompany('Intel Corporation','INTELSAT PAC'),false,'letters, not the word');
  assert.equal(donorIsCompany('Intel Corporation','INTEL CORPORATION POLITICAL ACTION COMMITTEE'),true);
  assert.equal(donorIsCompany('Target Corporation','TARGETED VICTORY PAC'),false);
  assert.equal(donorIsCompany('AMAZON COM INC','AMAZON.COM SERVICES LLC SEPARATE SEGREGATED FUND (AMAZON PAC)'),true,'spacing aside');
  assert.equal(donorIsCompany('Meta Platforms, Inc. - Class A Common Stock','META PLATFORMS, INC. PAC'),true,'share class and "common stock" left off');
  assert.equal(donorIsCompany('Lockheed Martin Corporation - Common Stock','Lockheed Martin'),true,'the same name');
  assert.equal(donorIsCompany('AT&T Inc.','ATTORNEYS PAC'),false,'too short to match on a prefix');
});

test('trades in donor companies are marked for the breakdown',()=>{
  const d=tradeDonors({id:'ann',basic:true},{bulk,groups});
  const m=markDonorTrades([{company:'Amazon.com, Inc. - Common Stock'},{company:'Southern Company'},{company:'Apple Inc.'}],d.donors);
  assert.equal(m.inDonors,1);assert.deepEqual(m.rows.map(r=>!!r.inDonor),[true,false,false]);
  assert.equal(tradesInDonors(m.rows,d.donors).length,1);
});
