// A president's record, read on its own (Dec. 10, 2026): laws, vetoes and orders (scripts/exec-actions.mjs), the White
// House's formal positions (scripts/exec-statements.mjs), promise-tracker counts (scripts/refresh-trackers.mjs), court
// leads and OGE links (scripts/president-legal.mjs), and the daily schedule.
import test from 'node:test';
import assert from 'node:assert/strict';
import {billAction,lawActions,orderRows,waiting,inTerm,billUrl,TERMS,fetchOrders,congressOf,congressesFor,unreadCongresses,ideologyItems,scoredPositions,agendaStats} from '../scripts/exec-actions.mjs';
import {billsIn,positionOf,congressOn,listRows} from '../scripts/exec-statements.mjs';
import {trackerCounts,checkCounts} from '../scripts/refresh-trackers.mjs';
import {namesPresident,leadRows,ogeLinks} from '../scripts/president-legal.mjs';
import {executiveActions,attachExecActions} from '../public/scoring.js';
import {execItems,personStances,QPOINTS} from '../public/question-scores.js';
import {agendaEnacted,showsUp} from '../public/six-scores.js';
import {JOBS} from '../scripts/autopilot.mjs';

const terms=TERMS.trump.terms;
const bill=(id,steps,title='A bill')=>({id,short:[title],steps});

test('a law or veto counts for the president in office that day',()=>{
  assert.ok(inTerm('2025-07-04',terms));assert.ok(!inTerm('2022-08-16',terms),'the Inflation Reduction Act was Biden\'s');
  assert.ok(!inTerm('2021-01-20',terms),'inauguration day goes to the incoming president');assert.ok(inTerm('2017-01-20',terms));
  assert.deepEqual(billAction(bill('119-hr-4',[{date:'2025-07-24',what:'law',law:'119-28',text:'Became Public Law No: 119-28.'}],'Rescissions Act of 2025'),terms),
    {bill:'119-hr-4',kind:'signed',date:'2025-07-24',law:'119-28',title:'Rescissions Act of 2025'});
  assert.equal(billAction(bill('117-hr-5376',[{date:'2022-08-16',what:'law',law:'117-169'}]),terms),null);
  const overridden=bill('116-hr-6395',[{date:'2020-12-23',what:'vetoed'},{date:'2021-01-01',what:'law',law:'116-283'}]);
  assert.equal(billAction(overridden,terms).kind,'vetoed','a veto Congress overrode is still the president\'s veto');
  assert.equal(billAction(bill('x',[{date:'2025-03-01',what:'law',text:'Became Public Law without the President\'s signature.'}]),terms).kind,'unsigned');
  assert.equal(billUrl('119-sjres-28'),'https://www.congress.gov/bill/119th-congress/senate-joint-resolution/28');
});

test('signed scored bills count for Working Families First; Ideology matches are saved, not counted',()=>{
  const marks=new Map([['119-hr-4',{id:'119-hr-4',side:'profit'}],['115-hr-15',{id:'117-s-53',side:'people'}]]);
  const coded={about:'x','tax-the-rich':{'119-hr-4':[1,'why']}};
  const r=lawActions([bill('119-hr-4',[{date:'2025-07-24',what:'law',law:'119-28'}]),bill('119-hr-9',[{date:'2025-02-01',what:'law',text:'Became Public Law without signature'}]),
    bill('117-hr-5376',[{date:'2022-08-16',what:'law'}])],terms,{marks,coded});
  assert.equal(r.acts.length,2,'Biden\'s law is left out');
  assert.deepEqual(r.scored.map(s=>[s.bill,s.kind,s.side]),[['119-hr-4','signed','profit']]);
  assert.deepEqual(r.coded,[{question:'tax-the-rich',side:1,bill:'119-hr-4',kind:'signed',date:'2025-07-24',title:'A bill'}]);
});

test('the profile adds the weekly-found signatures to the reviewed record, each bill once',()=>{
  const s={id:'trump',record:[{bill:'119-hr-1',position:'Signed into law'},{bill:'eo-14251',position:'Signed'}]};
  attachExecActions([s],{people:{trump:{scored:[{bill:'119-hr-1',kind:'signed'},{bill:'119-hr-4',kind:'signed'},{bill:'119-s-9',kind:'vetoed'},{bill:'x',kind:'unsigned'}]}}});
  assert.deepEqual(executiveActions(s).map(a=>[a.bill,a.kind]),[['119-hr-1','signed'],['eo-14251','order'],['119-hr-4','signed'],['119-s-9','vetoed']]);
  const m={id:'ossoff'};attachExecActions([m],{people:{trump:{scored:[]}}});assert.equal(m.execActions,undefined);
});

test('orders from the Federal Register, and the ones still waiting to be coded',()=>{
  const rows=orderRows([{presidential_document_type:'executive_order',executive_order_number:14251,title:' Exclusions ',signing_date:'2025-03-27',publication_date:'2025-03-31',html_url:'https://fr/1',document_number:'2025-05523'},
    {presidential_document_type:'proclamation',proclamation_number:10887,title:'Pardons',signing_date:'2025-01-20',html_url:'https://fr/2'},
    {presidential_document_type:'memorandum',title:'Memo',signing_date:'2025-02-01',html_url:'https://fr/3',document_number:'2025-0001'},
    {presidential_document_type:'notice',title:'Continuation',html_url:'https://fr/4'}]);
  assert.deepEqual(rows.map(r=>r.id),['eo-14251','proc-10887','memo-2025-0001']);assert.equal(rows[0].title,'Exclusions');
  assert.deepEqual(waiting(rows,{'eo-14251':{}}).map(r=>r.id),['proc-10887','memo-2025-0001'],'oldest first, coded ones left out');
});

test('the White House\'s formal positions: bills named and Rule 1\'s position from the words',()=>{
  assert.deepEqual(billsIn('H.R. 1 – One Big Beautiful Bill Act; S.J.Res. 28 and S. 1582'),['sjres-28','hr-1','s-1582']);
  assert.deepEqual(billsIn('H.J. Res. 18'),['hjres-18']);
  assert.equal(congressOn('2025-07-01'),119);assert.equal(congressOn('2026-12-01'),119);assert.equal(congressOn('2017-05-01'),115);
  assert.equal(positionOf('The Administration strongly supports passage of H.R. 1.'),'support');
  assert.equal(positionOf('If presented with this bill, his advisors would recommend that he veto it.'),'oppose');
  assert.equal(positionOf('The Administration strongly opposes H.R. 5.'),'oppose');
  assert.equal(positionOf('The Administration supports H.R. 2 but opposes section 4.'),null,'both: a reviewer decides');
  assert.equal(positionOf('The Administration looks forward to working with Congress.'),null);
});

test('promise-tracker counts are saved only when all five are found and nothing looks wrong',()=>{
  // PolitiFact's scorecard as it reads on Dec. 10, 2026: each label, its share, then its count ("0% 15 Promises").
  // Reading the first number took the 0 of "0%", so every count was 0 and the job stopped.
  const html='<h5>Promise Kept</h5><div>0%</div><a>15 Promises</a><h5>Compromise</h5><div>4%</div><a>3 Promises</a><h5>Promise Broken</h5><div>9%</div><a>7 Promises</a>'+
    '<h5>Stalled</h5><div>27%</div><a>20 Promises</a><h5>In the Works</h5><div>40%</div><a>30 Promises</a><ul><li>Compromise</li><li>Promise Kept</li></ul>';
  const c=trackerCounts(html);
  assert.deepEqual(c,{kept:15,compromise:3,broken:7,stalled:20,inTheWorks:30});
  assert.deepEqual(trackerCounts('<h5>Promise Kept</h5> 15 Promises <h5>Stalled</h5> 1 Promise'),{kept:15,compromise:null,broken:null,stalled:1,inTheWorks:null},'no share between them, and a lone promise');
  const old={kept:15,compromise:3,broken:3,stalled:22,inTheWorks:32};
  assert.equal(checkCounts(c,old),null,'75 promises then and now');
  assert.match(checkCounts({...c,stalled:null},old),/Stalled/);
  assert.match(checkCounts({...c,stalled:200},old),/total went from 75/);
  assert.match(checkCounts({kept:12,compromise:3,broken:3,stalled:22,inTheWorks:35},old),/rated promises fell/);
});

test('court leads: the full name is "named", relatives and companies are "other"',()=>{
  const n='Donald J. Trump';
  assert.ok(namesPresident('State of New York v. Donald J. Trump',n));assert.ok(namesPresident('Doe v. Trump, Donald John',n)===false,'surname first is left for a reviewer');
  assert.ok(namesPresident('Carroll v. Donald Trump',n));assert.ok(!namesPresident('Smith v. Donald Trump Jr.',n));assert.ok(!namesPresident('Doe v. Eric Trump',n));
  assert.deepEqual(leadRows([{caseName:'X v. Trump Organization',docketNumber:'1:25-cv-1',docket_absolute_url:'/docket/1/x/'},{caseName:'no url'}],n).map(r=>[r.named,r.url]),[['other','https://www.courtlistener.com/docket/1/x/']]);
  // The White House's Public Disclosures page (OGE's search answered 404, Dec. 10, 2026).
  const page='<a href="https://www.whitehouse.gov/wp-content/uploads/2026/06/President-Donald-J.-Trump-2025-Annual-Report.pdf">President Donald J. Trump 2025 Annual Report</a>'+
    '<a href="/wp-content/uploads/2025/06/President-Donald-J.-Trump.pdf">President Donald J. Trump</a>'+
    '<a href="https://www.whitehouse.gov/wp-content/uploads/2026/11/President-Donald-J.-Trump-Periodic-Transaction-Report-11.01.26.pdf">President Donald J. Trump Periodic Transaction Report 11.01.26</a>'+
    '<a href="https://www.whitehouse.gov/wp-content/uploads/2026/06/Vice-President-JD-Vance.pdf">Vice President JD Vance 2026 Annual Report</a>'+
    '<a href="https://www.whitehouse.gov/wp-content/uploads/2026/09/Martin-Margo-2026-Annual.pdf">Martin Margo 2026 Annual</a><a href="/news/">President Donald J. Trump news</a>';
  assert.deepEqual(ogeLinks(page,n).map(l=>[l.form,l.url.split('/').at(-1)]),[['278e','President-Donald-J.-Trump-2025-Annual-Report.pdf'],['278e','President-Donald-J.-Trump.pdf'],['278-T','President-Donald-J.-Trump-Periodic-Transaction-Report-11.01.26.pdf']]);
});

test('the president\'s jobs run daily (the owner\'s call, Dec. 10, 2026)',()=>{
  for(const k of ['exec-actions','exec-statements','exec-trades','trackers','president-legal'])assert.equal(JOBS.find(j=>j.key===k)?.when,'days:1',k);
  const steps=JOBS.find(j=>j.key==='exec-actions').steps(new Date('2026-12-10T12:00:00'));
  assert.deepEqual(steps,[['scripts/build-bill-index.mjs','--from','113','--to','119'],['scripts/exec-actions.mjs']],'every Congress of the terms is read (older ones once), then the laws are listed');
});

test('a reviewer-approved order code needs a side and a reason',async()=>{
  const {addCode}=await import('../scripts/exec-actions.mjs');
  const c=addCode({},'eo-14251',{questions:[{question:'union-rights',side:1,why:'Removes bargaining rights'}],today:'2026-12-10'});
  assert.deepEqual(c['eo-14251'].questions,[{question:'union-rights',side:1,why:'Removes bargaining rights'}]);
  assert.throws(()=>addCode({},'eo-1',{questions:[{question:'x',side:2,why:'y'}]}),/side 0 or 1/);
  assert.throws(()=>addCode({},'hr-1',{none:'n'}),/Not an order id/);
  assert.throws(()=>addCode({},'eo-1',{}),/at least one/);
});

test('the Federal Register is asked only for fields it returns (it answered 400 for presidential_document_type, Dec. 10, 2026)',async()=>{
  const asked=[];
  const fake=async u=>{asked.push(new URL(u));return {ok:true,json:async()=>({results:[{subtype:'Executive Order',executive_order_number:14251,title:'X',signing_date:'2025-03-27',html_url:'https://fr/1'}],next_page_url:null})};};
  const rows=await fetchOrders('donald-trump',[['2025-01-20','2029-01-20']],{fetchImpl:fake,log:()=>{}});
  const fields=asked[0].searchParams.getAll('fields[]');
  assert.ok(!fields.includes('presidential_document_type'));assert.ok(fields.includes('subtype'));
  assert.deepEqual(asked[0].searchParams.getAll('conditions[presidential_document_type][]'),['executive_order','proclamation','memorandum'],'still a search condition');
  assert.deepEqual(rows.map(r=>r.id),['eo-14251'],'the kind is read from subtype');
});

test('the American Presidency Project\'s collection table: one row per statement, header and pager skipped',()=>{
  const html='<table><thead><tr><th>Bill</th><th>President</th><th>Date</th><th>Title</th></tr></thead><tbody>'+
    '<tr><td></td><td><a href="/people/president/donald-j-trump">Donald J. Trump (2nd Term)</a></td><td><span class="date-display-single">Jun 03, 2026</span></td>'+
    '<td><a href="/documents/statement-administration-policy-h-con-res-86-directing-the-removal-united-states-armed-1">Statement of Administration Policy: H. Con. Res. 86 - Directing the Removal</a></td></tr>'+
    '<tr><td></td><td>Donald J. Trump (2nd Term)</td><td>May 21, 2026</td><td><a href="https://www.presidency.ucsb.edu/documents/statement-administration-policy-hr-1041-veterans-2nd-amendment-protection-act">Statement of Administration Policy: H.R. 1041 - Veterans 2nd Amendment Protection Act</a></td></tr>'+
    '</tbody></table><ul class="pager"><li><a href="/documents/presidential-documents-archive-guidebook/statements-administration-policy-reagan-1985?page=1">next</a></li></ul>';
  const rows=listRows(html);
  assert.deepEqual(rows.map(r=>[r.date,r.url.split('/').at(-1)]),[['2026-06-03','statement-administration-policy-h-con-res-86-directing-the-removal-united-states-armed-1'],['2026-05-21','statement-administration-policy-hr-1041-veterans-2nd-amendment-protection-act']]);
  assert.deepEqual(billsIn(rows[0].title),['hconres-86']);assert.deepEqual(billsIn(rows[1].title),['hr-1041']);
});

test('a term whose Congress has no bill files is unknown, not zero laws (Dec. 15, 2026)',()=>{
  assert.equal(congressOf('2017-01-20'),115);assert.equal(congressOf('2021-01-02'),116);assert.equal(congressOf('2025-01-20'),119);assert.equal(congressOf('2025-01-01'),118);
  assert.deepEqual(congressesFor(terms,'2026-12-15'),[115,116,117,119],'the 117th sat Jan. 3 to 20, 2021 in his first term; the 118th was Biden\'s');
  assert.deepEqual(unreadCongresses(terms,new Set([119]),'2026-12-15'),[115,116,117],'only the 119th was read: the first term\'s laws are unknown');
  assert.deepEqual(unreadCongresses(terms,new Set([115,116,117,119]),'2026-12-15'),[]);
});

test('Ideology (approved Dec. 15, 2026): a signature counts like a Yea, a veto like a Nay, the White House position half, once a bill',()=>{
  const coded={about:'x','tax-the-rich':{'119-hr-1':[1,'why']},'war-powers':{'119-hconres-126':[0,'why'],'119-hconres-93':[0,'why']}};
  const acts=[{bill:'119-hr-1',kind:'signed',date:'2025-07-04',title:'OBBBA',law:'119-21'},{bill:'119-hr-9',kind:'vetoed',date:'2025-12-01',title:'x'}];
  const st=[{date:'2026-12-10',title:'SAP: H. Con. Res. 126',bills:['119-hconres-126'],pos:'oppose',url:'https://s/1'},{date:'2026-06-01',title:'SAP: H. Con. Res. 93',bills:['119-hconres-93'],pos:'oppose',url:'https://s/2'},
    {date:'2026-01-01',title:'both',bills:['119-hr-1'],pos:null,url:'u'}];
  const items=ideologyItems(acts,st,{...coded,'x-q':{'119-hr-9':[0,'w']}});
  assert.deepEqual(items.map(i=>[i.question,i.kind,i.side]),[['war-powers','wh',1],['war-powers','wh',1],['x-q','vetoed',1],['tax-the-rich','signed',1]],'a veto and a position against point to the other side; a position with no read position is left out');
  const by=execItems(items);
  assert.equal(by['war-powers'].length,1,'the same position on a question, side and Congress counts once (the latest)');
  assert.equal(by['war-powers'][0].src.u,'https://s/1');
  const q=personStances(null,{},{exec:items});
  assert.equal(q['tax-the-rich'].b,1);assert.equal(QPOINTS.signed,1);assert.equal(QPOINTS.wh,0.5);
  assert.equal(q['war-powers'].b,0.5,'half a point');
  // the reviewed record's own act on the same bill isn't counted twice
  const ev={taxes:[{type:'official_act',side:'B',ref:'trump:rec:1',title:'Signed H.R. 1',date:'2025-07-04',bill:'119-hr-1'}]};
  const both=personStances(null,ev,{exec:items});
  assert.equal(both['tax-the-rich'].b,1,'one credit for the bill');
});

test('the White House\'s position on a scored bill counts as a statement for Working Families First, and a signature outranks it',()=>{
  const marks=new Map([['119-hr-1',{id:'119-hr-1'}]]);
  assert.deepEqual(scoredPositions([{date:'2025-06-01',title:'t',bills:['119-hr-1','119-hr-2'],pos:'support',url:'u'}],marks).map(x=>x.bill),['119-hr-1']);
  const p={id:'trump',record:[],evidence:{}};attachExecActions([p],{people:{trump:{scored:[],statements:[{bill:'119-hr-1',pos:'support'}],ideology:[]}}});
  assert.deepEqual(p.execStatements,[{bill:'119-hr-1',pos:'support',ref:'trump:wh:119-hr-1'}]);
});

test('Agenda Enacted: the share of supported bills that became law against the median of the three terms before (Dec. 15, 2026)',()=>{
  const lawDate=new Map([['113-hr-1','2014-01-01'],['113-hr-2','2014-01-01'],['115-hr-1','2018-01-01'],['117-hr-1','2022-01-01'],['119-hr-1','2025-07-04'],['119-hr-2','2025-07-04'],['119-hr-3','2025-07-04']]);
  const mk=(person,date,n,pre)=>Array.from({length:n},(_,i)=>({person,date,pos:'support',bills:[`${pre}-hr-${i+1}`]}));
  const statements=[...mk('obama','2014-01-01',10,113),...mk('trump','2018-01-01',10,115),...mk('biden','2022-01-01',10,117),...mk('trump','2025-07-01',10,119)];
  const st=agendaStats(statements,lawDate,new Set([113,114,115,116,117,118,119]),{from:'2013-01-20',today:'2026-12-15'});
  assert.deepEqual(st.terms.map(t=>[t.id,t.supported,t.enacted]),[['obama2',10,2],['trump1',10,1],['biden',10,1],['trump2',10,3]]);
  const e=agendaEnacted(st);
  assert.equal(e.median,0.1,'the median of 0.2, 0.1 and 0.1');assert.equal(e.share,0.3);assert.equal(e.pct,100,'capped at 100%');
  const weak=agendaEnacted({...st,terms:st.terms.map(t=>t.id==='trump2'?{...t,enacted:1}:t)});assert.equal(weak.pct,100);
  const half=agendaEnacted({...st,terms:st.terms.map(t=>t.id==='trump2'?{...t,supported:20,enacted:1}:t)});assert.equal(half.pct,50,'0.05 ÷ 0.1');
  // unread is unknown, never zero
  assert.match(agendaEnacted(agendaStats(statements,lawDate,new Set([119]),{from:'2013-01-20',today:'2026-12-15'})).why,/Waiting.*Congress bill files/);
  assert.match(agendaEnacted(agendaStats(statements,lawDate,new Set([113,115,116,117,118,119]),{from:'2025-01-20',today:'2026-12-15'})).why,/statements back to its start/);
  assert.equal(agendaEnacted(agendaStats(statements.slice(0,25),lawDate,new Set([113,115,116,117,118,119]),{from:'2013-01-20',today:'2026-12-15'})).pct,null,'fewer than 10 supported bills in a term');
  // the president's Effectiveness on the profile
  const pres={id:'trump',office:'president',execEffectiveness:st};
  const r=showsUp(pres,{});assert.equal(r.pct,100);assert.equal(r.parts[0].key,'agenda');
  assert.equal(showsUp({id:'trump',office:'president'},{}).pct,null);
});

test('exec-statements retries a timed-out page and saves progress when it gives up',async()=>{
  const {fetchRetry}=await import('../scripts/exec-statements.mjs');
  let n=0;
  const r=await fetchRetry(async()=>{if(++n<3)throw new Error('timeout');return {ok:true,status:200};},'u',{wait:1});
  assert.equal(r.ok,true);assert.equal(n,3);
  await assert.rejects(fetchRetry(async()=>{throw new Error('down');},'u',{tries:2,wait:1}),/down/);
  // The site answered 504 four times in a row on Dec. 17, 2026 and the job stopped: five bad answers in a row are now ridden out.
  let m=0;
  const r5=await fetchRetry(async()=>++m<=5?{ok:false,status:504}:{ok:true,status:200},'u',{wait:1});
  assert.equal(r5.status,200);assert.equal(m,6);
});

test('a coded executive order counts as a signature on its question; a none code adds nothing',async()=>{
  const {ideologyItems}=await import('../scripts/exec-actions.mjs');
  const orders=[{id:'eo-1',title:'A wall',signed:'2017-01-25',url:'u'},{id:'eo-2',title:'A holiday',signed:'2017-02-01',url:'u'}];
  const codes={'eo-1':{questions:[{question:'border-wall',side:0}]},'eo-2':{questions:[],none:'recognition'}};
  const it=ideologyItems([],[],{},orders,codes);
  assert.equal(it.length,1);assert.equal(it[0].question,'border-wall');assert.equal(it[0].side,0);assert.equal(it[0].kind,'signed');
});

test('president-money builds a cycle block: sizes, PAC lines without memos, transfers with memos marked',async()=>{
  const {cycleBlock}=await import('../scripts/president-money.mjs');
  const b=cycleBlock({cycle:2020,committee:'C1',today:'2026-12-18',
    totals:{receipts:1000,individual_itemized_contributions:300,individual_unitemized_contributions:200,other_political_committee_contributions:5,coverage_start_date:'2019-01-01T00:00:00',coverage_end_date:'2020-12-31T00:00:00'},
    bySize:[{size:0,total:500,count:9}],
    pacRows:[{sub_id:'1',contribution_receipt_amount:5,contributor_name:'A PAC'},{sub_id:'2',contribution_receipt_amount:9,memo_code:'X'}],
    transferRows:[{sub_id:'3',contribution_receipt_amount:70,contributor_name:'JFC',memo_code:'X'},{sub_id:'4',contribution_receipt_amount:80,contributor_name:'JFC'}]});
  assert.equal(b.pacLines.length,1);assert.equal(b.transfers.length,2);assert.equal(b.transfers[0].memo,true);
  assert.equal(b.totals.end,'2020-12-31');assert.equal(b.sizes.brackets[0].total,500);
});

test('president-money picks the joint fundraising committees that passed on $100,000 or more',async()=>{
  const {jfcSources}=await import('../scripts/president-money.mjs');
  const l=(name,amount)=>({name,amount});
  const out=jfcSources([l('TRUMP VICTORY',10e6),l('TRUMP VICTORY',3e6),l('TRUMP SAVE AMERICA JOING FUNDRAISING COMMITTEE',5e6),l('TRUMP SAVE AMERICA JOINT FUNDRAISING COMMITTEE',7e6),l('SAFARI CLUB PAC',5000),l('Republican National Committee',9e6),l('TRUMP VICTORY X',50)]);
  assert.equal(out.length,2);assert.equal(out[0].amount,13e6);assert.equal(out[1].amount,12e6);
});

test('a joint fundraiser keeps the paying committee\'s own FEC ID so a name the search misses can still be read',async()=>{
  const {jfcSources}=await import('../scripts/president-money.mjs');
  const out=jfcSources([{name:'TRUMP 47 COMMITTEE JFC, INC.',amount:5e6,cid:'C00867937'},{name:'TRUMP 47 COMMITTEE JFC, INC.',amount:3e6,cid:null},{name:'TRUMP VICTORY',amount:2e5}]);
  assert.equal(out[0].cid,'C00867937');assert.equal(out[0].amount,8e6);assert.equal(out[1].cid,undefined);
});

test('a president\'s Big Money Independence: money parts from three campaigns, grade waits on the OGE holdings',async()=>{
  const {unbought}=await import('../public/six-scores.js');
  const fs=await import('node:fs');
  const mm=JSON.parse(fs.readFileSync(new URL('../public/president-money.json',import.meta.url)));
  const r=unbought({office:'president',id:'trump',execMoney:mm},{});
  assert.equal(r.pct,null);assert.match(r.why,/OGE/);
  const donor=r.parts.find(p=>p.key==='donor');assert.ok(donor.points>8&&donor.points<11);
  assert.equal(unbought({office:'president',id:'trump'},{}).pct,null);
});

test('president holdings: bonds and funds are not stocks; a Part 6 page is read for stock lines at the low end of each range',async()=>{
  const {holdingsFrom}=await import('../scripts/build-exec-holdings.mjs');
  const page=['Part 6: Other Assets and Income',
    '1 | APPLE INC  | N/A | $1,000,001 - $5,000,000 None (or less than $201)',
    '2 | PHILADELPHIA PA SCH DIST SER A B/E 5.00 % Due Sep 1, 2025 | N/A | $15,001 - $50,000 Interest',
    '3 | VANGUARD GROWTH ETF | Yes | $1,000,001 - $5,000,000 DIVIDEND'].join('\n');
  const other='Part 7: Transactions\n9 | ACME INC | $1,001 - $15,000';
  const h=holdingsFrom(page+'\f'+other);
  assert.deepEqual([h.stocks,h.bonds,h.funds,h.low],[1,1,1,1000001]);
});

test('a president\'s Big Money Independence is graded once the money, holdings and trade counts are read',async()=>{
  const {unbought}=await import('../public/six-scores.js');
  const fs=await import('node:fs');
  const rd=f=>JSON.parse(fs.readFileSync(new URL(`../public/${f}`,import.meta.url)));
  const r=unbought({office:'president',id:'trump',execMoney:rd('president-money.json'),execHoldings:rd('exec-holdings.json'),execTradeCounts:{n:6491,late:4654}},{});
  assert.ok(r.pct>30&&r.pct<60);
  assert.ok(r.parts.find(p=>p.key==='stocks').points<-19);
});

test('president gifts: every Part 9 line is read with its value, and Gifts & Travel counts them all',async()=>{
  const {giftsFrom}=await import('../scripts/build-exec-gifts.mjs');
  const page='Part 9: Gifts and Travel Reimbursements\n\n1. | Anthony C/Sticker Mule LLC Amsterdam, New York "The Sculpture" $250,000.00\ni, Josh Harris Landover, Maryland Fifteen (15) NFL Tickets $2,250.00\n12]\n';
  const g=giftsFrom(page+'\fPart 6: Other Assets\n9 | ACME $1,000.00');
  assert.deepEqual(g.map(x=>x.value),[250000,2250]);
  const {aboveBoard}=await import('../public/six-scores.js');
  const fs=await import('node:fs');
  const P=JSON.parse(fs.readFileSync(new URL('../public/research.json',import.meta.url))).featured[0];
  const r=aboveBoard({...P,execTradeCounts:{n:6491,late:4654},execGifts:JSON.parse(fs.readFileSync(new URL('../public/exec-gifts.json',import.meta.url)))});
  assert.equal(r.pct,0);assert.ok(r.parts.find(p=>p.key==='gifts').index>90);
});
