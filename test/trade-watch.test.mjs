import test from 'node:test';
import assert from 'node:assert/strict';
import {watch,whoIs,officialLink,assetKind,ownerOf,sideOf,report,tradesIn} from '../scripts/trade-watch.mjs';

const T=(o={})=>({politician:{name:'Harriet M. Hageman',state:'WY',chamber:'House'},ticker:'$CSCO',asset:'Cisco Systems, Inc. - Common Stock',side:'partial sell',
  traded:'2026-11-24',disclosed:'2026-12-03',owner:'spouse',amount:'$1K–$15K',filing:'https://disclosures-clerk.house.gov/public_disc/ptr-pdfs/2026/20037952.pdf',...o});
const empty={trades:[]};

test('a real trade is matched to the member, with the spouse kept apart from the member',()=>{
  const r=watch({trades:[T(),T({owner:'self',ticker:'$TGT',asset:'Target'})]},empty,{today:'2026-12-05'});
  assert.equal(r.added.length,2);
  assert.deepEqual(r.added.map(t=>[t.person,t.owner,t.kind]),[['hageman','spouse','stock'],['hageman','member','stock']]);
  assert.equal(r.added[0].daysToDisclose,9);assert.equal(r.added[0].ticker,'CSCO');assert.equal(r.added[0].status,'new');
});
test('a link that is not an official filing leaves the trade out, and says why',()=>{
  const r=watch({trades:[T({filing:'https://example.com/x.pdf'}),T({filing:null}),T({filing:'http://disclosures-clerk.house.gov/a.pdf'})]},empty);
  assert.equal(r.added.length,0);assert.equal(r.left.length,3);assert.match(r.left[0].why,/not a House Clerk/);assert.match(r.left[1].why,/no link/);
  assert.equal(officialLink('https://efdsearch.senate.gov/search/view/ptr/1/'),'https://efdsearch.senate.gov/search/view/ptr/1/');
  assert.equal(officialLink('https://disclosures-clerk.house.gov.evil.com/a.pdf'),null);
});
test('namesakes: Scott is not matched to the wrong Scott, or to the wrong state or chamber',()=>{
  assert.equal(whoIs({name:'Rick Scott',state:'FL',chamber:'Senate'}).person?.id,'rscott');
  assert.equal(whoIs({name:'Tim Scott',state:'SC',chamber:'Senate'}).person?.id,'tscott');
  assert.equal(whoIs({name:'Austin Scott',state:'GA',chamber:'House'}).person?.id,'ascott');
  assert.equal(whoIs({name:'Rick Scott',state:'FL',chamber:'House'}).person,undefined);
  assert.equal(whoIs({name:'Rick Scott',state:'SC',chamber:'Senate'}).person,undefined);
  assert.equal(whoIs({name:'Sam Liccardo',state:'CA',chamber:'House'}).person?.id,'liccardo');
  assert.equal(whoIs({name:'Sam Liccardo',state:'CA',chamber:'Senate'}).person,undefined);
  assert.match(whoIs({name:'Zed Nobody',state:'CA',chamber:'House'}).why,/no one/);
});
test('a name that fits nobody goes to the left-out list, not to a guess',()=>{
  const r=watch({trades:[T({politician:{name:'Pat Unknownperson',state:'WY',chamber:'House'}})]},empty);
  assert.equal(r.added.length,0);assert.equal(r.left[0].name,'Pat Unknownperson');
});
test('asset kinds, owners and sides',()=>{
  assert.equal(assetKind({asset:'US Treasury Bill'}),'bond');
  assert.equal(assetKind({asset:'Vanguard Index Fund'}),'fund');
  assert.equal(assetKind({asset:'WCAS XIV Co-Investors LLC'}),'private holding');
  assert.equal(assetKind({ticker:'NVDA',asset:'NVIDIA'}),'stock');
  assert.equal(ownerOf('Spouse'),'spouse');assert.equal(ownerOf('dependent'),'dependent');assert.equal(ownerOf(null),'unknown');
  assert.equal(sideOf('partial sell'),'partial sell');assert.equal(sideOf('buy'),'buy');assert.equal(sideOf('???'),'unknown');
});
test('a second run adds nothing; two identical lots stay two trades; a reviewed trade keeps its status',()=>{
  const lots=[T(),T()];
  const a=watch({trades:lots},empty);assert.equal(a.added.length,2);
  a.queue.trades[0].status='checked';
  const b=watch({trades:lots},a.queue);
  assert.equal(b.added.length,0);assert.equal(b.already,2);assert.equal(b.queue.trades[0].status,'checked');
});
test('a missing or unreadable file is "not checked", never "no new trades"',()=>{
  for(const bad of [null,{error:'down'},'x',{trades:'no'}]){
    const r=watch(bad,empty);assert.equal(r.checked,false);assert.match(report(r),/Not checked/);assert.doesNotMatch(report(r),/0 new trades/);
  }
  const ok=watch(empty,empty);assert.equal(ok.checked,true);assert.match(report(ok),/0 new trades/);
  assert.deepEqual(tradesIn([1]),[1]);
});
test('the report is neutral, separates accounts and links the filing',()=>{
  const text=report(watch({trades:[T(),T({owner:'self',ticker:null,asset:'US Treasury Bill'})]},empty,{today:'2026-12-05'}));
  assert.match(text,/does not imply wrongdoing/);assert.match(text,/Spouse's account/);assert.match(text,/Their own account/);assert.match(text,/\[Filing\]\(https:\/\/disclosures-clerk/);
  assert.match(text,/nothing here changes any score/);
});
test('a trade first sent without a ticker is not queued again when a ticker is added later',()=>{
  const before=watch({trades:[T({ticker:null,asset:'AIRBNB INC CLASS CLASS A'}),T({ticker:null,asset:'AIRBNB INC CLASS CLASS A'})]},empty);
  assert.equal(before.added.length,2);
  const after=watch({trades:[T({ticker:'$ABNB',asset:'AIRBNB INC CLASS CLASS A'}),T({ticker:'$ABNB',asset:'AIRBNB INC CLASS CLASS A'}),T({ticker:'$ABNB',asset:'AIRBNB INC CLASS CLASS A'})]},before.queue);
  assert.equal(after.already,2);assert.equal(after.added.length,1);
  const other=watch({trades:[T({ticker:'$ABNB',asset:'AIRBNB INC CLASS CLASS A',amount:'$15K–$50K'})]},before.queue);
  assert.equal(other.added.length,1);
});
