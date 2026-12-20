import test from 'node:test';
import assert from 'node:assert/strict';
import {claimDirection,namedBills,decideClaim,autoClaims} from '../scripts/auto-vote-claims.mjs';

const v=(bill,congress,cast,{final=true,date='2022-03-31',question='On Passage',roll=549}={})=>({bill,congress,chamber:'H',roll,date,question,final,cast,result:'Passed',url:`https://voteview.com/rollcall/RH${congress}0${roll}`});

test('vote claims, automatically: how they said they voted, one way, plainly',()=>{
  assert.equal(claimDirection('I voted for H.R. 6833 to cap insulin at $35.'),'Yea');
  assert.equal(claimDirection('Adams also voted to pass the American Rescue Plan.'),'Yea');
  assert.equal(claimDirection('I voted to cap seniors\' drug costs as part of the Inflation Reduction Act.'),'Yea');
  assert.equal(claimDirection('I voted against the so-called For the People Act (H.R.1), which would federalize elections.'),'Nay');
  // more in it than how they voted, near the vote itself: waits
  for(const t of ['The first bill I voted for was H.R. 1.','I never voted for H.R. 1.','I will vote for H.R. 5.','I voted for it twice, H.R. 2 and H.R. 3.','I voted for and against H.R. 4.'])assert.equal(claimDirection(t),null,t);
  // someone else's words
  assert.equal(claimDirection('She claims I voted to create a slush fund via H.R.6800.'),null);
  // what the bill did, later in the sentence, doesn't hold it back
  assert.equal(claimDirection('I voted for H.R. 4, the Voting Rights Advancement Act, which would ensure every vote counts.'),'Yea');
});

test('vote claims, automatically: the bill named by number, and the federal forms only',()=>{
  assert.deepEqual(namedBills('I voted for H.R. 6833 and S. 5'),['hr-6833','s-5']);
  assert.deepEqual(namedBills('H J Res 2 and H.Con.Res. 3'),['hjres-2','hconres-3']);
  assert.deepEqual(namedBills('I voted for HB 4714 in Lansing'),[]);
});

test('vote claims, automatically: decided only when their final votes on that one bill all went one way',()=>{
  const item={text:'I voted for H.R. 6833 to cap insulin at $35.',date:'2022-11-04',bills:['117-hr-6833'],
    votes:[v('117-hr-6833',117,'Nay',{final:false,question:'On Motion to Recommit',roll:548}),v('117-hr-6833',117,'Yea'),v('117-hr-6833',117,'Yea',{date:'2022-09-30',question:'On Motion to Concur in the Senate Amendment',roll:923})]};
  const d=decideClaim(item);assert.equal(d.decision,'match');assert.equal(d.record.votes.length,2,'the motion to recommit is not a final vote');
  assert.match(d.record.text,/^Voted yes on passage of H\.R\. 6833 \(117th Congress; House, March 31, 2022\), and 1 more final vote on it the same way\.$/);
  assert.equal(decideClaim({...item,text:'I voted against H.R. 6833.'}).decision,'mismatch');
  // both ways, or more than one Congress, or no final vote before they said it: waits
  assert.equal(decideClaim({...item,votes:[v('117-hr-6833',117,'Yea'),v('117-hr-6833',117,'Nay',{roll:923})]}).decision,null);
  assert.equal(decideClaim({...item,votes:[v('117-hr-6833',117,'Yea'),v('116-hr-6833',116,'Yea')]}).decision,null);
  assert.equal(decideClaim({...item,date:'2022-01-01'}).decision,null);
  // a well-known name the finder linked to one bill
  assert.equal(decideClaim({text:'I proudly voted to pass the American Rescue Plan.',date:'2022-06-01',bills:['117-hr-1319'],votes:[v('117-hr-1319',117,'Yea',{date:'2021-03-10'})]}).decision,'match');
  assert.equal(decideClaim({text:'I voted for the bill.',date:'2022-06-01',bills:['117-hr-1','117-hr-2'],votes:[]}).decision,null);
});

test('vote claims, automatically: what\'s already decided or held is left alone',()=>{
  const item={text:'I voted for H.R. 6833.',date:'2022-11-04',url:'u',where:'w',bills:['117-hr-6833'],votes:[v('117-hr-6833',117,'Yea')]};
  const r=autoClaims({adams:[item]},{decided:new Set(),held:new Set(),today:'2026-12-03'});
  assert.equal(r.add.adams[0].matches,true);assert.equal(r.add.adams[0].auto,true);assert.match(r.add.adams[0].note,/^Checked automatically/);
  assert.deepEqual(autoClaims({adams:[item]},{decided:new Set(['adams|u|I voted for H.R. 6833.']),held:new Set(),today:'2026-12-03'}).add,{});
  assert.deepEqual(autoClaims({adams:[item]},{decided:new Set(),held:new Set(['adams|u|I voted for H.R. 6833.']),today:'2026-12-03'}).add,{});
});
