// Vote claims that name a state legislature bill ("I voted for HB 4714"), checked against their state record (Dec. 2,
// 2026), for Trustworthy's Truthful Statements.
import test from 'node:test';
import assert from 'node:assert/strict';
import {stateBillsIn} from '../scripts/find-record-claims.mjs';
import {stateBillVotes} from '../scripts/check-vote-claims.mjs';

test('state bill numbers in a sentence, not federal ones',()=>{
  assert.deepEqual(stateBillsIn('McCann voted for Michigan’s 2013 Medicaid expansion legislation (HB 4714).'),['HB 4714']);
  assert.deepEqual(new Set(stateBillsIn('I voted for H.B. 25 and SB 0031, and against LD 1619 and HJR 4.')),new Set(['HB 25','SB 31','LD 1619','HJR 4']));
  assert.deepEqual(stateBillsIn('I voted for H.R. 1 and S. 5.'),[],'federal numbers aren\'t state bills');
});

test('their votes on the bill in the six years up to the claim, final ones marked',()=>{
  const rec={bills:[{key:'MI-HB4714-2013',identifier:'HB 4714',year:'2013',title:'Social welfare; Medicaid expansion',role:null,url:'u',
      votes:[{date:'2013-06-13',motion:'Passed Roll Call # 123',option:'yes',result:'pass'},{date:'2013-06-12',motion:'Amendment offered',option:'no'}]},
    {key:'MI-HB4714-2023',identifier:'HB 4714',year:'2023',title:'Something else',role:'sponsor',votes:[]}]};
  const v=stateBillVotes(rec,'HB 4714','2016-10-01');
  assert.deepEqual(v.map(x=>[x.bill,x.cast,x.final]),[['MI-HB4714-2013','Yea',true],['MI-HB4714-2013','Nay',false]]);
  assert.deepEqual(stateBillVotes(rec,'HB 4714','2026-11-03').map(x=>[x.bill,x.cast]),[['MI-HB4714-2023','No vote on file']],'the 2013 bill is outside six years; the 2023 one has only their sponsorship');
});
