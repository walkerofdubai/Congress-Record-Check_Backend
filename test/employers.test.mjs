import test from 'node:test';
import assert from 'node:assert/strict';
import {employerOf} from '../scripts/employers.mjs';
import {giftLine,addGift,newTally,summarize} from '../scripts/build-employers.mjs';

test('the same company written several ways counts once; a non-answer is never an employer',()=>{
  for(const s of ['GOOGLE','Google LLC','GOOGLE INC.','Alphabet Inc'])assert.equal(employerOf(s).label,'Google',s);
  for(const s of ['Delta Air Lines','DELTA AIR LINES, INC.','Delta Airlines'])assert.equal(employerOf(s).label,'Delta Air Lines',s);
  assert.equal(employerOf('Goldman Sachs & Co.').key,employerOf('GOLDMAN SACHS').key);
  for(const s of ['RETIRED','Self-Employed','SELF EMPLOYED','NONE','N/A','Not Employed','HOMEMAKER','Information Requested','','  ','12345','ATTORNEY'])assert.equal(employerOf(s),null,s);
});

test('names that only look alike stay apart',()=>{
  assert.notEqual(employerOf('Delta Dental').key,employerOf('Delta Air Lines').key);
  assert.notEqual(employerOf('Delta').key,employerOf('Delta Air Lines').key,'"Delta" alone could be any Delta');
  assert.notEqual(employerOf('Google Fiber').key,employerOf('Google').key);
  assert.notEqual(employerOf('Morgan Stanley').key,employerOf('Morgan Stanley Smith Barney').key);
  assert.notEqual(employerOf('Johns Hopkins University').key,employerOf('Johns Hopkins Hospital').key);
});

test('a gift line: individuals only, memo lines left out, refunds taken off, other transaction types ignored',()=>{
  const ln=(tp,ent,amt,memo='',emp='GOOGLE')=>['C00718866','N','12G','P','img',tp,ent,'DOE, JANE','ATLANTA','GA','30301',emp,'ENGINEER','10092026',String(amt),'','tid','1',memo,'','sub'].join('|');
  assert.deepEqual(giftLine(ln('15','IND',250)),{cmte:'C00718866',amount:250,employer:'GOOGLE',date:'10092026'});
  assert.equal(giftLine(ln('15E','IND',100)).amount,100);
  assert.equal(giftLine(ln('22Y','IND',50)).amount,-50,'a refund is taken off');
  assert.equal(giftLine(ln('15','ORG',250)),null,'an organization is not an individual');
  assert.equal(giftLine(ln('15','IND',250,'X')),null,'a memo line is a copy of another line');
  assert.equal(giftLine(ln('24T','IND',250)),null);
  assert.equal(giftLine('short|line'),null);
});

test('a member\'s top employers: employers added up across spellings, refunds netted, no-employer apart, largest first',()=>{
  const t=newTally();
  for(const [e,a] of [['GOOGLE',1000],['Google LLC',500],['Alphabet Inc',-200],['Delta Air Lines',1200],['RETIRED',5000],['Tiny Co',50]])addGift(t,{amount:a,employer:e});
  const r=summarize(t);
  assert.deepEqual(r.top.map(x=>x.slice(0,2)),[['Google',1300],['Delta Air Lines',1200],['Tiny',50]]);
  assert.equal(r.none,5000,'retirees are counted apart, not as an employer');
  assert.equal(r.total,7550);
  assert.equal(summarize(t,2).top.length,2);
  assert.deepEqual(summarize(newTally()),{total:0,gifts:0,none:0,top:[]});
});
