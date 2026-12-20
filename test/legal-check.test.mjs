// The Ethics Record's legal record, checked automatically (scripts/legal-check.mjs, public/legal-checks.js; since Dec. 3,
// 2026): who a record names, what's found, and what an automatic "no case found" gives the grade.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {names,namesOf,givenMatch,found,fecCases,houseEthicsList,conductList,withoutPanel,cmteKey,fecDecision,otherNamed,fecPage,fecPageDecision,campaignSince,anotherNamed,cmteFull} from '../scripts/legal-check.mjs';
import {applyLegalCheck,legalCheckOf} from '../public/legal-checks.js';
import {aboveBoard} from '../public/six-scores.js';
import {gradedPeople} from '../public/scoring.js';

const P=(name,short,id='x')=>({id,name,short});
test('legal check: a record names someone by last name with their first name, a form of it, or a title, never a namesake',()=>{
  assert.deepEqual(namesOf(P('Nicholas J. Begich III','Begich')),{last:'Begich',given:['nicholas','j'],mid:'j'});
  assert.ok(givenMatch('Nick',['nicholas','j']));assert.ok(givenMatch('Bill',['william']));assert.ok(!givenMatch('Mike',['susan','m']),'a middle initial isn\'t a first name');
  const yes=[['Regarding Representative Mike Collins',P('Mike Collins','Collins')],['Regarding Representative Nick Begich',P('Nicholas J. Begich III','Begich')],
    ['OCE Report Regarding Rep. Sheila Cherfilus-McCormick',P('Sheila Cherfilus-McCormick','Cherfilus-McCormick')],['Representative Hill said',P('J. French Hill','Hill')],
    ['Senator James C. Justice – Public Letter of Admonition',P('James C. Justice','Justice')]];
  for(const [t,p] of yes)assert.equal(names(t,p),true,`${t} names ${p.name}`);
  const no=[['Regarding Representative Mike Collins',P('Susan M. Collins','Collins')],['referred to the Department of Justice',P('James C. Justice','Justice')],
    ['staff on Capitol Hill',P('J. French Hill','Hill')],['Sincerely, Chairman Michael Guest, Ranking Member Mark DeSaulnier',P('Michael Guest','Guest')],
    ['Occ Referral Regarding Rep Ronny Jackson',P('Jonathan L. Jackson','Jackson')],['the Green New Deal',P('Al Green','Green')]];
  for(const [t,p] of no)assert.equal(names(t,p),false,`${t} doesn't name ${p.name}`);
  // an FEC respondent: a committee with their name, or with no first name at all, or "Last, First"
  assert.ok(names('Jon Ossoff for Senate',P('Jon Ossoff','Ossoff'),undefined,{loose:true}));
  assert.ok(names('Ossoff, Thomas Jonathan',P('Jon Ossoff','Ossoff'),undefined,{loose:true}));
  assert.ok(names('COLLINS FOR SENATE',P('Susan M. Collins','Collins'),undefined,{loose:true}));
  assert.ok(!names('Adrian Smith for Congress',P('Jason Smith','Smith'),undefined,{loose:true}));
});

test('legal check: reads the committees\' lists and the FEC\'s cases, and finds what names them',()=>{
  const he=houseEthicsList('<div><h2 class="grid-section__list-title"> <a href="/press-releases/x/">Statement Regarding Representative Troy Nehls</a> </h2> <div><time datetime="Nov 23, 2026">Nov 23, 2026</time></div></div>');
  assert.deepEqual(he,[{title:'Statement Regarding Representative Troy Nehls',url:'https://ethics.house.gov/press-releases/x/',date:'2026-11-23'}]);
  assert.equal(conductList('<a href="/reports/investigations/occ-referral-regarding-rep-lance-gooden" hreflang="en">OCC Referral Regarding Rep. Lance Gooden</a>')[0].title,'OCC Referral Regarding Rep. Lance Gooden');
  const res={murs:[],admin_fines:[],adrs:[{no:'1142',name:'Jon Ossoff for Senate',respondents:['Jon Ossoff for Senate'],close_date:'2024-02-07T00:00:00',url:'/legal/alternative-dispute-resolution/1142/'}],total_adrs:1,total_murs:0,total_admin_fines:0};
  assert.equal(fecCases(res).complete,true);assert.equal(fecCases({...res,total_murs:300}).complete,false,'more cases than came back: not complete');
  const hits=found(P('Jon Ossoff','Ossoff','ossoff'),{items:{'senate-ethics':[{title:'Senator Jon Ossoff – Letter',url:'u',date:'2025-01-01',text:''}]},fecRes:res});
  assert.deepEqual(hits.map(h=>[h.source,h.date]),[['senate-ethics','2025-01-01'],['fec','2024-02-07']]);
  assert.deepEqual(found(P('Al Green','Green'),{items:{'house-ethics':[{title:'Statement',url:'u',text:'the Green New Deal'}]},fecRes:{murs:[],adrs:[],admin_fines:[]}}),[]);
});

test('legal check: "no case found" counts as a reviewed legal record with no case; a person\'s own review wins',()=>{
  const checks={searched:'the records',sources:[{t:'House Ethics',u:'https://ethics.house.gov/'}],people:{x:'2026-12-03'}};
  const p=applyLegalCheck({id:'x',name:'A B',ethics:[]},checks);
  assert.match(p.ethicsSearched,/^Searched automatically on Dec\. 3, 2026: the records\. No case found\. Court records and news coverage weren't searched\.$/);
  assert.equal(p.ethics[0].outcome,'None found');assert.equal(p.ethics[0].auto,true);
  const ab=aboveBoard(p,{});assert.notEqual(ab.why,'The legal record hasn\'t been reviewed yet');assert.equal(ab.parts.find(x=>x.key==='legal').points,-0);
  assert.equal(aboveBoard({id:'y',ethics:[]},{}).why,'The legal record hasn\'t been reviewed yet');
  const own={id:'x',ethicsSearched:'Searched by hand',ethics:[{title:'Case',status:'finding'}]};
  assert.equal(applyLegalCheck({...own},checks).ethicsSearched,'Searched by hand');
  assert.equal(legalCheckOf('z',checks),null);
  // the basic profiles get it too
  const people=gradedPeople({members:[]},{house:[{id:'x',name:'A B'}],legal:checks});assert.equal(people[0].ethics[0].outcome,'None found');
});

test('legal check: runs monthly on autopilot, an hour after the FEC money job',async()=>{
  const {JOBS}=await import('../scripts/autopilot.mjs');
  const i=JOBS.findIndex(j=>j.key==='legal');assert.equal(JOBS[i-1].key,'money');assert.equal(JOBS[i].wait,60);
  assert.deepEqual(JOBS[i].steps,[['scripts/legal-check.mjs']]);
  const pkg=JSON.parse(fs.readFileSync(new URL('../package.json',import.meta.url),'utf8'));assert.match(pkg.scripts['legal:check'],/legal-check\.mjs/);
});

test('legal check: someone else\'s first name, a committee with no first name, or a seat on the investigating panel isn\'t them (Dec. 4, 2026)',()=>{
  // their last name as another person's first name
  assert.equal(names('Regarding Representative James E. Clyburn',P('John James','James')),false);
  assert.equal(names('Regarding Representative James E. Clyburn',P('James E. Clyburn','Clyburn')),true);
  assert.equal(names('JACK GRAHAM FOR U.S. SENATE',P('Brian Jack','Jack')),false);
  assert.equal(names('Kim Klacik for Congress',P('Young Kim','Kim')),false);
  assert.equal(names('Senator Collins Public Letter of Admonition',P('Susan M. Collins','Collins')),true,'a title\'s words after the name');
  assert.equal(names('Representative Hill said',P('J. French Hill','Hill')),true);
  // the investigating panel's members, named in the statement about someone else
  const body='The Committee voted to establish an investigative subcommittee. Representative Suzanne Bonamici will serve as the Ranking Member of the subcommittee. Representative Blake Farenthold is under review.';
  assert.equal(names(withoutPanel(body),P('Suzanne Bonamici','Bonamici')),false);
  assert.equal(names(withoutPanel(body),P('Blake Farenthold','Farenthold')),true);
  const two='The two members of the Investigative Subcommittee are the Honorable Andrew R. Garbarino and the Honorable Troy A. Carter. The Committee will review Rep. Jane Doe.';
  assert.equal(names(withoutPanel(two),P('John R. Carter','Carter')),false,'an initial\'s period doesn\'t end the sentence');
  assert.equal(names(withoutPanel(two),P('Jane Doe','Doe')),true);
  // an FEC respondent: their first name, or one of their own committees; a committee with no first name alone isn't them
  const res={murs:[{no:'1',name:'COLLINS FOR SENATOR',respondents:['Collins for Senator'],dispositions:[{respondent:'Collins for Senator',disposition:'Dismissed',penalty:null}],case_status:'Closed'},
    {no:'2',name:'SMITH FOR CONGRESS',respondents:['Smith for Congress']}],adrs:[],admin_fines:[],total_murs:2,total_adrs:0,total_admin_fines:0};
  assert.deepEqual(found(P('Susan M. Collins','Collins'),{fecRes:res}).length,0,'no committee names: not counted');
  const c=found(P('Susan M. Collins','Collins'),{fecRes:res,cmtes:['COLLINS FOR SENATOR']});
  assert.deepEqual(c.map(x=>[x.no,x.respondent,x.dispositions]),[['1','Collins for Senator',[['Dismissed',null]]]]);
  assert.equal(found(P('Adrian Smith','Smith'),{fecRes:res,cmtes:['ADRIAN SMITH FOR CONGRESS']}).length,0,'another Smith\'s committee');
  assert.equal(found(P('Adrian Smith','Smith'),{fecRes:res,looseFec:true}).length,1,'without the committee files: every namesake waits, as before');
  assert.equal(cmteKey('Friends of Jason Smith, Inc.'),'FRIENDS OF JASON SMITH');
});

test('legal check: a shared initial isn\'t a match when the first name differs, nor their last name as a given name (Dec. 4, 2026)',()=>{
  assert.equal(names('Adams, A. Bruce',P('Alma S. Adams','Adams')),false);
  assert.equal(names('Harris, Amanda A.',P('Andy Harris','Harris')),false);
  assert.equal(names('Priest, W. Allen',P('Rick W. Allen','Allen')),false);
  assert.equal(names('Smith, Frances A.; treasurer',P('Adrian Smith','Smith')),false);
  assert.equal(names('Allen, Rick W.',P('Rick W. Allen','Allen')),true);
  assert.equal(names('Representative Nicholas J. Begich',P('Nicholas J. Begich III','Begich')),true);
  assert.equal(names('Rep. A. Bruce Adams',P('Alma S. Adams','Adams')),false);
  assert.equal(names('Ossoff, Thomas Jonathan',P('Jon Ossoff','Ossoff')),true);
  assert.equal(names('Susan M. Collins',P('Susan M. Collins','Collins')),true);
});

test('legal check: a case by committee name alone, from before their first campaign, is another candidate\'s',()=>{
  const res={murs:[{no:'1662',name:'',respondents:['Beatty for Congress Committee'],close_date:'1989-07-20T00:00:00'},{no:'8000',name:'',respondents:['Beatty for Congress'],close_date:'2016-05-01T00:00:00'}],adrs:[],admin_fines:[],total_murs:2,total_adrs:0,total_admin_fines:0};
  const hits=found(P('Joyce Beatty','Beatty'),{fecRes:res,cmtes:['BEATTY FOR CONGRESS'],since:2012});
  assert.deepEqual(hits.map(h=>h.no),['8000']);
});

test('legal check: FEC cases decided by their recorded outcome, scored as the full profiles\' reviews score them (Dec. 4, 2026)',async()=>{
  const {legalTrouble}=await import('../public/grades.js');
  const x=o=>({source:'fec',title:'Matter Under Review 4965: TAMMY BALDWIN FOR CONGRESS',url:'https://www.fec.gov/legal/matter-under-review/4965/',date:'2000-04-14',respondent:'Tammy Baldwin for Congress',...o});
  const fine=fecDecision(x({dispositions:[['Conciliation: Pre Probable Cause',7000]]}));
  assert.deepEqual([fine.status,fine.kind,fine.decided,fine.outcome],['finding','technical',2000,'Conciliation: Pre Probable Cause; $7,000 civil penalty']);
  const adr=fecDecision(x({title:'Alternative dispute resolution 1187: Elect Jim Baird for Congress',respondent:'Elect Jim Baird for Congress',date:'2025-03-05',dispositions:[['Received from RAD',7475],['Settlement Agreement',7475]]}));
  assert.equal(adr.status,'finding');
  const dis=fecDecision(x({date:'2025-04-14',dispositions:[['Dismiss Pursuant to Prosecutorial Discretion',null],['No Reason to Believe',null]]}));
  assert.deepEqual([dis.status,dis.stage],['investigation','closed']);assert.match(dis.outcome,/^Closed without a finding/);
  assert.equal(fecDecision(x({dispositions:[]})),null,'no outcome listed: a person decides');
  assert.equal(fecDecision(x({dispositions:[['Received from RAD',0]]})),null,'still open');
  // points: a recent finding 10 (20 × ½ technical), an old one 5; a closed case 2.5, an old one 1.25
  const L=legalTrouble([adr,fine,dis,fecDecision(x({date:'2001-01-01',dispositions:[['No Reason to Believe',null]]}))],{asOfYear:2026});
  assert.deepEqual(L.rows.map(r=>r.points),[10,5,2.5,1.25]);
  // the page: a check with cases gives the profile its cases and says how they were decided
  const {legalCheckOf}=await import('../public/legal-checks.js');
  const c=legalCheckOf('a',{searched:'the records',people:{a:{checked:'2026-12-04',cases:[adr,dis,{title:'Statement regarding Representative A',type:'House Ethics Committee',status:'investigation',stage:'open',kind:'ethics'}]}}});
  assert.equal(c.ethics.length,3);assert.match(c.ethicsSearched,/Found 3 cases: 2 FEC cases decided by their recorded outcome and 1 read and decided individually\./);
  // the records naming them were read and none was about them: no case, said so
  const k=legalCheckOf('b',{searched:'the records',people:{b:{checked:'2026-12-04',cases:[],cleared:1}}});
  assert.equal(k.ethics[0].outcome,'None found');assert.match(k.ethicsSearched,/No case found: the one record naming them was read and wasn't about them\./);
});

test('legal check: the reviewed records (data/legal-reviews.json) are complete cases the grade can count (Dec. 4, 2026)',async()=>{
  const {legalTrouble,ETHICS_COST,CASE_KIND}=await import('../public/grades.js');
  const r=JSON.parse(fs.readFileSync(new URL('../data/legal-reviews.json',import.meta.url),'utf8'));
  for(const [id,p] of Object.entries(r.people)){
    assert.ok(p.records?.length,`${id}: the records read`);
    if(!p.cases.length)assert.ok(p.note,`${id}: why no record is about them`);
    for(const c of p.cases){
      for(const f of ['title','type','date','summary','outcome'])assert.ok(c[f],`${id}: ${c.title} has ${f}`);
      assert.ok(c.status in ETHICS_COST||c.status==='investigation',`${id}: ${c.title} status`);assert.ok(c.kind in CASE_KIND,`${id}: ${c.title} kind`);
      if(c.status==='investigation')assert.ok(['open','closed'].includes(c.stage),`${id}: ${c.title} stage`);
      if(c.status==='finding'||c.stage==='closed')assert.ok(Number.isInteger(c.decided),`${id}: ${c.title} decided`);
      assert.ok(c.sources?.length&&c.sources.every(x=>x.t&&/^https:\/\//.test(x.u)),`${id}: ${c.title} sources`);
      assert.ok(!c.auto,'read individually, not automatic');}}
  // as decided: Schweikert's reprimand and fine a finding (20), an upheld mask fine a technical finding (10), an
  // unresolved referral open (15), a granted appeal closed (2.5), an old closed matter halved (1.25)
  const pts=id=>legalTrouble(r.people[id].cases,{asOfYear:2026}).index;
  assert.deepEqual(['schweikert','massie','ogles','crenshaw','aderholt'].map(pts),[20,10,15,2.5,1.25]);
});

test('legal check: the right chamber, after they took office, not a namesake\'s record, not staff or a panel (Dec. 4, 2026)',()=>{
  const it=(source,title,text,date='2021-10-21')=>({[source]:[{title,url:`u:${title}`,date,text}]});
  const kelly=it('house-ethics','Statement Regarding Representative Mike Kelly','The Committee is reviewing allegations relating to Representative Kelly.');
  assert.equal(found(P('Mark Kelly','Kelly'),{items:kelly}).length,0,'the record is about Mike Kelly');
  assert.equal(found(P('Mike Kelly','Kelly'),{items:kelly}).length,1);
  const joint=it('house-ethics','Statement Regarding Representatives Fallon, Jacobs and Suozzi','Representative Thomas Suozzi failed to file.');
  assert.equal(found(P('Thomas R. Suozzi','Suozzi'),{items:joint}).length,1,'listed by last name only: the text decides');
  assert.equal(otherNamed('Statement Regarding Representative Mike Kelly',namesOf(P('Mark Kelly','Kelly'))),true);
  const sen=it('senate-ethics','Senator Robert Menendez – Public Letter of Admonition','',"2018-04-26");
  assert.equal(found(P('Robert Menendez','Menendez'),{items:sen,served:{H:'2023-01-03',S:null}}).length,0,'never a senator');
  assert.equal(found(P('Robert Menendez','Menendez'),{items:sen,served:{H:null,S:'2006-01-18'}}).length,1);
  const old=it('house-ethics','Statement Regarding the Complaint Filed by Representative Bell','Representative Bell filed it.','2004-11-18');
  assert.equal(found(P('Wesley Bell','Bell'),{items:old,served:{H:'2025-01-03',S:null}}).length,0,'before they took office');
  assert.equal(names('Mr. Kim was selected as Deputy Chief Counsel.',P('Andy Kim','Kim')),false,'staff');
  assert.equal(names(withoutPanel('Representative Jamie Raskin will serve as a member of the ISC.'),P('Jamie Raskin','Raskin')),false);
  assert.equal(names('Regarding Representative Mariannette Miller-Meeks',P('Mary E. Miller','Miller')),false,'a hyphenated name');
});

test('legal check: the committee\'s chair or ranking member signing, and a panel that "also served", aren\'t the subject',()=>{
  assert.equal(names('today the Chairman, Representative Jo Bonner, and the Ranking Member, Representative Linda T. Sanchez, submitted a report',P('Linda T. Sánchez','Sánchez')),false);
  assert.equal(names(withoutPanel('Representatives Robert E. Latta and Adam B. Schiff also served on the Subcommittee.'),P('Adam B. Schiff','Schiff')),false);
  assert.equal(names('In the Matter of Allegations Relating to Representative Judy Chu',P('Judy Chu','Chu')),true);
});

test('legal check: a working group, a panel in its own sentence, and a member who stepped aside',()=>{
  assert.equal(names(withoutPanel('The working group will consist of Representative Nathaniel Moran and Representative Sylvia Garcia.'),P('Nathaniel Moran','Moran')),false);
  assert.equal(names(withoutPanel('The other two members are Representative Phil English and Representative Robert C. Bobby Scott.'),P('Robert C. "Bobby" Scott','Scott')),false);
  assert.equal(names(withoutPanel('Representative Michael T. McCaul, at his request, did not participate in consideration of or voting on this matter.'),P('Michael T. McCaul','McCaul')),false);
});

// fec.gov case pages, cut down to the parts read (their real markup: an archived case's subject tree and participants
// table; a newer case's summary, disposition table and documents table).
const ARCHIVED=(outcome,respondents)=>`<h1 class="heading__title">MUR #4730</h1><div>Archived case</div><p><strong>SUBJECT:</strong></p><div><p>
Media<ul class="legal-mur__subject-list"><li class="legal-mur__subject-list-item"><p>newspapers<ul class="legal-mur__subject-list"></ul></p></li></ul></p>
<p>
enforcement
<ul class="legal-mur__subject-list">${outcome.map(o=>`<li class="legal-mur__subject-list-item"><p>
${o}
<ul class="legal-mur__subject-list">
</ul>
</p></li>`).join('')}</ul>
</p></div>
<section id="participants" class="content__section"><table><thead><tr><th>Relationship</th><th>Name</th></tr></thead><tbody>
<tr class="row-color-normal"><td rowspan="${respondents.length}">Respondent</td><td>${respondents[0]}</td></tr>${respondents.slice(1).map(r=>`<tr><td>${r}</td></tr>`).join('')}
<tr class="row-color-contrast"><td rowspan="1">Complainant</td><td>O'Brien, Patrick J.</td></tr></tbody></table></section>`;
const CURRENT=({respondents,votes,rows=[],docs=[]})=>`<h1 class="heading__title">MUR 7780</h1><div class="legal-mur__property"><p><strong>
RESPONDENTS:
</strong>
${respondents.join('; ')}
</p></div><div class="legal-mur__property"><p><strong>DISPOSITION:</strong> ${votes}</p></div>
<section id="disposition" class="content__section"><table><thead><tr><th>Disposition</th><th>Penalty</th><th>Respondent</th><th>Citation</th></tr></thead><tbody>
${rows.map(([d,pen,rs])=>`<tr class="row-color-normal"><td rowspan="${rs.length}">${d}</td><td rowspan="${rs.length}"> ${pen||''} </td><td> ${rs[0]}</td><td>52 U.S.C. §30104</td></tr>${rs.slice(1).map(r=>`<tr><td>${r}</td><td>11 CFR 104.3</td></tr>`).join('')}`).join('')}
</tbody></table></section>
<section id="documents" class="content__section"><table><thead><tr><th>Type</th><th>Date</th><th>Document</th></tr></thead><tbody>
${docs.map(([type,title])=>`<tr class="row-color-normal"><td rowspan="1">${type}</td><td>09/27/2022</td><td><a href="/files/legal/murs/7491/7491_31.pdf">${title}</a>  4 MB</td></tr>`).join('')}
</tbody></table></section>`;

test('legal check: an FEC case its search result doesn\'t decide is decided from its page on fec.gov (Dec. 4, 2026)',async()=>{
  const {legalTrouble}=await import('../public/grades.js');
  const x=o=>({source:'fec',title:'Matter Under Review 4730:',url:'https://www.fec.gov/legal/matter-under-review/4730/',date:'1998-10-29',respondent:'Tammy Baldwin for Congress',dispositions:[],...o});
  const mine=r=>/Baldwin/.test(r);
  // archived: the whole case's outcome
  const a=fecPage(ARCHIVED(['No Action'],['Capital Times, The','Ketterer, George L.; Trs','Tammy Baldwin for Congress','Wineke for Congress']));
  assert.deepEqual([a.archived,a.closed,a.outcome],[true,true,['No Action']]);assert.deepEqual(a.respondents,['Capital Times, The','Ketterer, George L.; Trs','Tammy Baldwin for Congress','Wineke for Congress']);
  const no=fecPageDecision(x(),a,mine);assert.deepEqual([no.status,no.stage,no.kind,no.decided],['investigation','closed','technical',1998]);assert.match(no.outcome,/No Action \(the FEC's archived record\)/);
  // a conciliation agreement: theirs when every respondent is theirs (a treasurer aside); otherwise the record doesn't say with whom
  const own=fecPageDecision(x(),fecPage(ARCHIVED(['Civil Penalty','Conciliation Agreement'],['Tammy Baldwin for Congress','Myren, Kevin C.;Trs'])),mine);
  assert.equal(own.status,'finding');
  const shared=fecPageDecision(x(),fecPage(ARCHIVED(['Conciliation Agreement'],['Tammy Baldwin for Congress','Wineke for Congress'])),mine);
  assert.deepEqual([shared.status,shared.stage],['investigation','closed']);assert.match(shared.outcome,/without saying with whom/);
  const none=fecPageDecision(x(),fecPage(ARCHIVED([],['Tammy Baldwin for Congress'])),mine);
  assert.match(none.outcome,/lists no outcome; counted as closed without a finding/);
  // newer: dispositions only for others and the file closed: closed without a finding for them
  const tillis=r=>/Tillis/.test(r),y=o=>x({title:'Matter Under Review 7780: THOM TILLIS COMMITTEE',date:'2022-04-28',respondent:'Thom Tillis Committee',...o});
  const p1=fecPage(CURRENT({respondents:['Thom Tillis Committee','Crotts, Zachary S.','North Carolina Republican Party'],votes:'1. Dismiss the allegation that the North Carolina Republican Party violated 52 U.S.C. § 30104(b)(4). 5. Close the file.',rows:[['Dismissed-Other','',['Crotts, Zachary S.','North Carolina Republican Party']]]}));
  assert.deepEqual(p1.dispositions.map(d=>d.respondent),['Crotts, Zachary S.','North Carolina Republican Party']);assert.equal(p1.closed,true);
  const c1=fecPageDecision(y(),p1,tillis);assert.deepEqual([c1.status,c1.stage],['investigation','closed']);assert.match(c1.outcome,/no disposition against them/);
  // their own row, and an agreement titled with their committee
  const p2=fecPage(CURRENT({respondents:['Thom Tillis Committee'],votes:'Close the file.',rows:[['Conciliation: Pre Probable Cause','$9,500.00',['Thom Tillis Committee']]]}));
  const f2=fecPageDecision(y(),p2,tillis);assert.equal(f2.status,'finding');assert.match(f2.outcome,/\$9,500 civil penalty/);
  const p3=fecPage(CURRENT({respondents:['Thom Tillis Committee','American Ethane Company, LLC'],votes:'Close the file.',docs:[['Conciliation and Settlement Agreements','Thom Tillis Committee and Collin McMichael, Treasurer']]}));
  assert.equal(fecPageDecision(y(),p3,tillis).status,'finding');
  const p4=fecPage(CURRENT({respondents:['Thom Tillis Committee','American Ethane Company, LLC'],votes:'Close the file.',docs:[['Conciliation and Settlement Agreements','American Ethane Co., LLC and John Houghtaling']]}));
  assert.equal(fecPageDecision(y(),p4,tillis).stage,'closed','the agreement is with someone else');
  // not closed: an unresolved allegation, 7.5 points (15 × ½ technical), until its outcome is recorded; a close date in
  // the search result closes it
  const p5=fecPage(CURRENT({respondents:['Thom Tillis Committee'],votes:'Find reason to believe that the Thom Tillis Committee violated 52 U.S.C. § 30104(b).'}));
  const open=fecPageDecision(y(),p5,tillis);assert.equal(open.status,'allegation');
  assert.deepEqual(legalTrouble([open],{asOfYear:2026}).rows.map(r=>r.points),[7.5]);
  assert.equal(fecPageDecision(y({closed:true}),p5,tillis).stage,'closed');
  assert.equal(fecPageDecision(y(),fecPage('<html>Page not found</html>'),tillis),null,'a page that can\'t be read: it waits for the next run');
});

test('legal check: a different middle initial is someone else; a committee\'s first year in the files isn\'t its first year (Dec. 4, 2026)',()=>{
  assert.equal(names('Jordan, James M.',{name:'Jim Jordan',middle:'Daniel'}),false);
  assert.equal(names('James M. Jordan for Congress',{name:'Jim Jordan',middle:'Daniel'}),false);
  assert.equal(names('Jordan, James D.',{name:'Jim Jordan',middle:'Daniel'}),true);
  assert.equal(names('Hoyer, Steny H.',P('Steny H. Hoyer','Hoyer')),true);
  assert.equal(names('Davis, Donald S.',{name:'Don Davis',middle:'Gene'}),false);
  assert.equal(names('Hill, J. French',P('J. French Hill','Hill')),true,'an initial before the name they go by isn\'t a middle initial');
  // the committee files start in 2000: a first committee there says only that it's older, so the year they took office decides
  assert.equal(campaignSince(2012,{H:'2013-01-03'}),2011);
  assert.equal(campaignSince(2000,{H:'1981-05-19'}),1979);
  assert.equal(campaignSince(2000,{}),null);
  assert.equal(campaignSince(2024,{}),2024);
});

test('legal check: FEC cases of namesakes: too young, not yet in office, another first name, a committee not yet theirs, a treasurer (Dec. 4, 2026)',()=>{
  const res=(...murs)=>({murs:murs.map(([no,respondents,date])=>({no,name:'',respondents,close_date:`${date}T00:00:00`,dispositions:[]})),adrs:[],admin_fines:[],total_murs:murs.length,total_adrs:0,total_admin_fines:0});
  const nos=(p,fecRes,o={})=>found(p,{fecRes,...o}).map(h=>h.no);
  // before they turned 25: Rep. Don Davis (born 1971) wasn't the 1991 "Don Davis for Congress"
  const davis={name:'Donald G. Davis',short:'Davis',middle:'Gene'};
  assert.deepEqual(nos(davis,res(['3340',['Davis, Don - acting as treasurer','Don Davis for Congress'],'1991-11-20'],['9000',['Don Davis for Congress'],'2023-05-01']),{born:1971,cmtes:['DON DAVIS FOR CONGRESS']}),['9000']);
  // a re-election committee for a senator: someone's who was one by then
  const kennedy=P('John Kennedy','Kennedy');
  assert.deepEqual(nos(kennedy,res(['1486',['Committee To Re-Elect Senator Kennedy'],'1983-06-01']),{served:{H:null,S:'2017-01-03'},looseFec:true}),[]);
  assert.deepEqual(nos(P('Edward M. Kennedy','Kennedy'),res(['1486',['Committee To Re-Elect Senator Kennedy'],'1983-06-01']),{served:{H:null,S:'1962-11-07'},looseFec:true}),['1486']);
  // another first name in the respondent, or another person of their last name in the case
  assert.equal(anotherNamed('GARRET GRAVES FOR CONGRESS',namesOf(P('Sam Graves','Graves'))),true);
  assert.equal(anotherNamed('Moran, James',namesOf(P('Jerry Moran','Moran'))),true);
  assert.equal(anotherNamed('Friends of Dave Joyce',namesOf(P('David P. Joyce','Joyce'))),false);
  // any one of their names is them, a nickname in quotes too; "FKA" isn't a first name
  assert.equal(anotherNamed('Cruz, Rafael Edward "Ted"',namesOf(P('Ted Cruz','Cruz'))),false);assert.equal(names('Cruz, Rafael Edward "Ted"',P('Ted Cruz','Cruz')),true);
  assert.equal(anotherNamed('Maxwell Alejandro Frost for Congress',namesOf(P('Maxwell Frost','Frost'))),false);
  assert.equal(anotherNamed('Smith, David Adrian',namesOf(P('Adrian Smith','Smith'))),false);
  assert.equal(anotherNamed('William A. Bennett (FKA Scalise for Congress)',namesOf(P('Steve Scalise','Scalise'))),false);
  assert.equal(anotherNamed('Committee To Re-Elect Senator Kennedy',namesOf(P('John Kennedy','Kennedy'))),false);
  assert.equal(anotherNamed('DEMOCRATIC NATIONAL COMMITTEE, ETAL (Jim Graves for Congress)',namesOf(P('Sam Graves','Graves'))),true);
  assert.equal(anotherNamed('Teresa Doggett for Congress',namesOf(P('Lloyd Doggett','Doggett'))),true);
  assert.deepEqual(nos(P('Sam Graves','Graves'),res(['1039',['GARRET GRAVES FOR CONGRESS'],'2021-12-01']),{cmtes:['GRAVES FOR CONGRESS']}),[]);
  assert.deepEqual(nos(P('Jerry Moran','Moran'),res(['5010',['Moran for Congress','Moran, James'],'2001-03-01'],['602',['Moran for Kansas'],'2012-01-01']),{cmtes:['MORAN FOR CONGRESS','MORAN FOR KANSAS']}),['602']);
  // with the committee files: a name another candidate used too counts only in a case naming them; a name only they used
  // counts whoever else of their last name it names (the committee's treasurer)
  const sp=(...xs)=>new Map(xs.map(([id,first,last])=>[id,{first,last}]));
  const cmIndex=new Map([['MORAN FOR CONGRESS',sp(['H6KS01096',2000,2010],['H0VA08040',2000,2014])],['MORAN FOR KANSAS',sp(['H6KS01096',2010,2026])],['CASTEN FOR CONGRESS',sp(['H8IL06139',2018,2026])],
    ['MARKEY FOR CONGRESS',sp(['H6MA07101',2000,2012],['H8CO04114',2008,2010])],['SCHUMER',sp(['S8NY00082',2000,2004])]]);
  const moran={cmtes:['MORAN FOR CONGRESS','MORAN FOR KANSAS'],cmIndex,ids:['H6KS01096']};
  assert.deepEqual(nos(P('Jerry Moran','Moran'),res(['5010',['Moran for Congress','Moran, James'],'2001-03-01'],['5141',['Moran for Congress'],'2001-05-01'],['5200',['Moran for Congress','Moran, Jerry'],'2002-05-01'],['602',['Moran for Kansas','Moran, Bob'],'2012-01-01']),moran),['5200','602']);
  // another candidate's committee by the name counts only around when it was in the files: Betsy Markey's (2008 to 2010)
  // doesn't make Ed Markey's 2001 case anyone else's, but does his 2009 one; a short name counts exactly ("Schumer '98")
  const markey={cmtes:[{name:'MARKEY FOR CONGRESS',first:2000}],cmIndex,ids:['H6MA07101']};
  assert.deepEqual(nos(P('Edward J. Markey','Markey'),res(['038',['Markey for Congress Committee'],'2001-05-01'],['6100',['Markey for Congress'],'2009-05-01']),markey),['038']);
  assert.deepEqual(nos(P('Charles E. Schumer','Schumer'),res(['5238',["Schumer '98"],'2003-05-01']),{cmtes:[{name:"SCHUMER '98",first:2000}],cmIndex,ids:['S8NY00082']}),['5238']);
  // the full name, cycle kept, decides first: "Sanders for Congress 2000" was Bernie Sanders's alone
  const idx2=new Map([['SANDERS FOR CONGRESS',sp(['H8VT01016',2000,2000],['H0PA19111',2000,2002])],['=SANDERS FOR CONGRESS 2000',sp(['H8VT01016',2000,2000])],['=SANDERS FOR CONGRESS',sp(['H0PA19111',2000,2002])]]);
  assert.equal(cmteFull('Sanders for Congress 2000'),'SANDERS FOR CONGRESS 2000');
  assert.deepEqual(nos(P('Bernard Sanders','Sanders'),res(['4291',['AFL-CIO','Sanders for Congress 2000'],'2000-03-01'],['4400',['Sanders for Congress'],'2001-03-01']),{cmtes:[{name:'SANDERS FOR CONGRESS 2000',first:2000}],cmIndex:idx2,ids:['H8VT01016']}),['4291']);
  // a committee name of theirs with none of their names in it doesn't count ("Congress 2000" is one of Zoe Lofgren's)
  assert.deepEqual(nos(P('Zoe Lofgren','Lofgren'),res(['4728',['Roskam For Congress Committee','Lofgren, Carl A.'],'1999-08-02'],['5000',['Lofgren for Congress'],'2004-01-01']),{cmtes:[{name:'LOFGREN FOR CONGRESS',first:2000},{name:'CONGRESS 2000',first:2000}]}),['5000']);
  assert.deepEqual(nos(P('Madeleine Dean','Dean'),res(['7720',['MAD 4 PA PAC'],'2021-01-01'],['4728',['Roskam for Congress'],'2021-01-01']),{cmtes:[{name:'MAD 4 PA PAC',first:2020}]}),['7720'],'its exact name counts');
  assert.deepEqual(nos(P('Ro Khanna','Khanna'),res(['7062',['RO FOR CONGRESS, INC.'],'2021-01-01'])),[]);
  assert.deepEqual(nos(P('Ro Khanna','Khanna'),res(['7062',['RO FOR CONGRESS, INC.'],'2021-01-01']),{cmtes:[{name:'RO FOR CONGRESS INC',first:2012}]}),['7062']);
  assert.equal(cmteKey("McConnell Senate Committee '90"),cmteKey('MCCONNELL SENATE COMMITTEE'));assert.equal(cmteKey('Case for Congress (2)'),'CASE FOR CONGRESS');
  assert.equal(names('Case, Edward',P('Ed Case','Case')),true);
  assert.deepEqual(nos(P('Sean Casten','Casten'),res(['7960',['Casten for Congress','Casten, Tom'],'2022-01-01']),{cmtes:['CASTEN FOR CONGRESS'],cmIndex,ids:['H8IL06139']}),['7960']);
  assert.deepEqual(nos(P('Adam B. Schiff','Schiff'),res(['6706',['Schiff for Senate (Peter David Schiff)'],'2013-01-01'])),[]);
  // a committee by that name only from when it's theirs (Adam Schiff's "Schiff for Senate" began in the 2024 cycle)
  const schiff=[{name:'SCHIFF FOR CONGRESS',first:2000},{name:'SCHIFF FOR SENATE',first:2024}];
  assert.deepEqual(nos(P('Adam B. Schiff','Schiff'),res(['545',['Schiff for Senate'],'2011-02-01'],['8200',['Schiff for Senate'],'2024-09-01'],['5000',['Schiff for Congress'],'2003-01-01']),{cmtes:schiff}),['8200','5000']);
  // their name alone in someone else's case: marked, for the page to show they're only its treasurer
  const [jj]=found(P('Julie Johnson','Johnson'),{fecRes:res(['7970',['Washington State Democratic Central Committee','Johnson, Julie'],'2022-06-01'])});
  assert.equal(jj.person,true);
  const pg=fecPage(CURRENT({respondents:['Washington State Democratic Central Committee','Johnson, Julie'],votes:'b. Find reason to believe that the Washington State Democratic Central Committee and Julie Johnson in her official capacity as treasurer violated 52 U.S.C. § 30104(b)(2).',docs:[['Conciliation and Settlement Agreements','Kelly for Congress and Fred H. Page, Treasurer']]}));
  assert.ok(pg.treasurers.includes('Julie Johnson'));assert.ok(pg.treasurers.includes('Fred H. Page'));
  assert.ok(pg.treasurers.some(t=>names(t,P('Julie Johnson','Johnson'))));
});

test('legal check: a different middle initial, a rival Don Davis, a loose committee name and a treasurer are not them (Dec. 16, 2026)',()=>{
  const smith={...P('Christopher H. Smith','Smith','csmith'),middle:'Henry'},ns=namesOf(smith);
  assert.equal(names('Smith, C C',smith,ns),false,'C. C. Smith is not Christopher H. Smith');
  assert.equal(names('Smith, C H',smith,ns),true);assert.equal(names('Smith, C.',smith,ns),true,'one initial and no middle initial still counts');
  const mur=(no,respondents,date='1996-03-05T00:00:00')=>({murs:[{no,name:respondents[0],respondents,close_date:date,url:`/legal/matter-under-review/${no}/`}],adrs:[],admin_fines:[],total_murs:1,total_adrs:0,total_admin_fines:0});
  const davis={...P('Donald G. Davis','Davis','davisnc'),middle:'Gray'};
  assert.deepEqual(found(davis,{fecRes:mur('4069',['Davis, Donald S.','Davis, Don; Treasurer','Don Davis for Congress Committee'])}),[],'Donald S. Davis is the candidate; Don is the same man');
  assert.equal(found(davis,{fecRes:mur('4069',['Davis, Donald G.','Davis, Don; Treasurer'])}).length,1,'his own middle initial in the case still counts');
  const johnson=P('Ron Johnson','Johnson','johnson');
  const loose=mur('7594',['Johnson for Congress'],'2020-07-02T00:00:00');
  assert.equal(found(johnson,{fecRes:loose,looseFec:true}).length,1,'loose mode on a name nobody else shares');
  assert.deepEqual(found(johnson,{fecRes:loose,looseFec:true,shareLast:true}),[],'loose mode never attaches a no-first-name committee to a last name five members share');
  // every case written off as someone else's stays off
  const off=JSON.parse(fs.readFileSync(new URL('../data/legal-not-theirs.json',import.meta.url),'utf8')).people,saved=JSON.parse(fs.readFileSync(new URL('../public/legal-checks.json',import.meta.url),'utf8')).people;
  const key=u=>String(u).replace('://www.fec.gov/data/legal/','://www.fec.gov/legal/');
  for(const [id,urls] of Object.entries(off))for(const c of (typeof saved[id]==='object'?saved[id].cases:[]))assert.ok(!(c.sources||[]).some(s=>urls.some(u=>key(u)===key(s.u))),`${id}: ${c.title}`);
});
