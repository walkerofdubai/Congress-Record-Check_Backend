import test from 'node:test';
import assert from 'node:assert/strict';
import {parseNssf,parseNetwork} from '../scripts/ratings-pdf.mjs';
import {sniff,findFileLink,stageOne,waiting} from '../scripts/ratings-pictures.mjs';

test('NSSF text: names flipped, A+* kept as A+, Incomplete skipped, at-large district is 0',()=>{
  const r=parseNssf('Murkowski, Lisa (R-AK) C\nPadilla, Alex (D-CA) F\nYoung, Don (R-AK-AL) A+*\nSmith, Pat (R-TX-05) Incomplete\n');
  const by=n=>r.rows.find(x=>x.name===n);
  assert.equal(r.rows.length,3);
  assert.equal(by('Lisa Murkowski').grade,'C');assert.equal(by('Alex Padilla').grade,'F');
  assert.equal(by('Don Young').grade,'A+');assert.equal(by('Don Young').district,0);
});
test('NETWORK text: a state heading on the same line as a name is not part of the name',()=>{
  const t=[
    '  ALASKA                                          NEBRASKA',
    '  1 2 3 4 5 6 7 8 9 10 %      1 2 3 4 5 6 7 8 9 10 %',
    '  ALASKA     Takano (D)   + + + + + + + + + +  100%',
  ].join('\n');
  const r=parseNetwork(t);
  assert.ok(r.rows.every(x=>!/[A-Z]{3,}/.test(x.name)),JSON.stringify(r.rows));
});
test('picture files: sniffed by their first bytes, and a web page is never taken for a file',()=>{
  assert.equal(sniff(new TextEncoder().encode('%PDF-1.7 ...')),'pdf');
  assert.equal(sniff(new TextEncoder().encode('<!doctype html><html>')),'page');
});
test('findFileLink resolves a relative download link against the page',()=>{
  const u=findFileLink('<a href="/download/?wpdmdl=1">x</a>',/href="([^"]*wpdmdl=\d+[^"]*)"/,'https://ex.org/a/b');
  assert.equal(u,'https://ex.org/download/?wpdmdl=1');
});
test('stageOne records a web page answer as not-a-file',async()=>{
  const fetchFn=async()=>({bytes:new TextEncoder().encode('<html>wall</html>'),url:'https://ex.org/x.pdf',status:200});
  const out=await stageOne('defenders',{url:'https://ex.org/x.pdf'},{fetchFn});
  assert.equal(out.status,'not-a-file');
  assert.equal(waiting([out]).length,0);
});

import {buildRequest,rowsOf,agree,readTwice} from '../scripts/ratings-ai-read.mjs';
const cfg={endpoint:'https://x/v1/responses',model:'m',auth_header:'Authorization',auth_prefix:'Bearer '};
const R=(name,score,extra={})=>({name,state:'AK',chamber:'S',district:null,party:null,score,grade:null,...extra});
test('AI reader keeps only rows both reads agree on, and lists the rest',()=>{
  const a=[R('Lisa Murkowski',43),R('Dan Sullivan',10),R('Only One',5)],b=[R('Lisa Murkowski',43),R('Dan Sullivan',12)];
  const r=agree(a,b);
  assert.deepEqual(r.keep.map(x=>x.name),['Lisa Murkowski']);
  assert.equal(r.differ.length,2);
});
test('AI reader: request carries the file and a strict schema; a refusal or empty answer is an error, not rows',()=>{
  const q=buildRequest(cfg,{kind:'pdf',b64:'AAAA',org:'Org',from:'Alabama',to:'Georgia'});
  assert.equal(q.store,false);assert.match(q.input[0].content[0].file_data,/^data:application\/pdf;base64,AAAA/);assert.equal(q.text.format.strict,true);
  assert.throws(()=>rowsOf({output:[]}),/no text/);
  assert.throws(()=>rowsOf({error:{message:'nope'}}),/nope/);
});
test('AI reader end to end with a fake OpenAI: two reads per slice, HTTP errors stop it',async()=>{
  let n=0;const ok=async()=>({ok:true,status:200,json:async()=>({output:[{content:[{type:'output_text',text:JSON.stringify({rows:n++<2?[R('Lisa Murkowski',43)]:[]})}]}]})});
  const r=await readTwice({cfg,key:'k',kind:'pdf',b64:'AA',org:'O',fetchFn:ok,apiKey:'test'});
  assert.equal(r.keep.length,1);assert.equal(r.differ.length,0);
  await assert.rejects(readTwice({cfg,key:'k',kind:'pdf',b64:'AA',org:'O',apiKey:'test',fetchFn:async()=>({ok:false,status:401,json:async()=>({error:{message:'bad key'}})})}),/401.*bad key/);
});

import {readCpacApi} from '../scripts/collect-ratings.mjs';
test('CPAC: scores joined to lawmakers by Bioguide ID; state-legislator ids are left out',()=>{
  const law=[{ratings_mycpac_id:'M001153',Name:'Lisa Murkowski',Party:'R',state_code:'AK'},{ratings_mycpac_id:'ak-jamie-allard',Name:'Jamie Allard',Party:'R',state_code:'AK'}];
  const sc=[{ratings_mycpac_id:'M001153',year:2025,score:50,lifetimeScore:54,Title:'Sen.'},{ratings_mycpac_id:'ak-jamie-allard',year:2025,score:88,Title:'Rep.'}];
  const r=readCpacApi(law,sc);
  assert.equal(r.length,1);assert.deepEqual([r[0].name,r[0].chamber,r[0].score,r[0].lifetime,r[0].bioguide],['Lisa Murkowski','S',50,54,'M001153']);
});

import {parseLugar} from '../scripts/ratings-lugar.mjs';
import {checkPulled,addPulled} from '../scripts/ratings-import.mjs';
test('Lugar: two copies of the table per line are read once each, with the center\'s own rank; accents repaired',()=>{
  const t=[' 1 Susan    Collins      ME R         2.41047    31 Tammy Baldwin          WI     D     0.28627',
           ' 7 Lisa     Murkowski AK        R     1.53979   374 Nanette      BarragÃ¡n      CA   D     -1.19991'].join('\n');
  const r=parseLugar(t,'S');
  assert.deepEqual(r.map(x=>x.rank).sort((a,b)=>a-b),[1,7,31,374]);
  assert.equal(r.find(x=>x.rank===7).name,'Lisa Murkowski');assert.equal(r.find(x=>x.rank===374).name,'Nanette Barragán');
});
test('a pulled file may carry a rank instead of a score; a rank beyond the number ranked is refused',()=>{
  const mk=(rank,of)=>({group:'lugar',year:'2023',source:'pdf',url:'https://x.org/',rows:Array.from({length:25},(_,i)=>({name:`N ${i}`,state:'AK',chamber:'S',rank:i===0?rank:i+1,of}))});
  assert.equal(checkPulled(mk(1,98)).rows.length,25);
  assert.equal(checkPulled(mk(99,98)).dropped.length,1);
});

import {parseNcpssm,parseNfib} from '../scripts/ratings-pdf.mjs';
test('NCPSSM: state, district or S, party, full name and percent from one line; legend lines are left out',()=>{
  const t='                        AK          S       Senator            R          Lisa Murkowski            67%      N   Y   N\n'+
          '                        AL          2       Representative     R          Barry Moore               33%      Y   N   Y\n  Reading the Scorecard 100% of nothing\n';
  const r=parseNcpssm(t).rows;
  assert.equal(r.length,2);assert.deepEqual([r[0].name,r[0].chamber,r[0].score],['Lisa Murkowski','S',67]);assert.deepEqual([r[1].chamber,r[1].district,r[1].score],['H',2,33]);
});
test('NFIB: House rows by district under a state heading, senators after SENATE, a dash is no score, an initial is not part of the name',()=>{
  const t=[' ALASKA                119th Pre-Election %   118th %',' AL   Begich      100     N/A',' CALIFORNIA           119th Pre-Election %      118th %',' 1    Gallagher*      -      N/A',' 4    Thompson, M.     0       0','  SENATE',' ALASKA                     119th Pre-Election %      118th %',' 1    Murkowski                      100                 100'].join('\n');
  const r=parseNfib(t);
  assert.deepEqual(r.rows.map(x=>[x.name,x.chamber,x.state,x.district??null,x.score]),[['Begich','H','AK',0,100],['Thompson','H','CA',4,0],['Murkowski','S','AK',null,100]]);
  assert.equal(r.skipped,1);
});
test('a last-name-only row for a House seat is never matched to a senator with that last name (De La Cruz is not Ted Cruz)',()=>{
  const people=[{id:'cruz',name:'Ted Cruz',state:'TX',chamber:'S',district:null}];
  const rows=Array.from({length:25},(_,i)=>({name:`Zed${i}`,state:'AK',chamber:'S',score:50}));
  const out={groups:{},people:{}};const f={group:'nfib',year:'2026',source:'pdf',url:'https://x.org/',rows:[...rows,{name:'De La Cruz',lastOnly:true,state:'TX',chamber:'H',district:15,score:100}]};
  const r=addPulled(out,f,people);
  assert.equal(out.people.cruz,undefined);assert.equal(r.matched,0);
});

import {cardsIn,toRows} from '../scripts/ratings-afa.mjs';
test('America First Scorecard: cards read from the page text; Ungraded is left out, never made a grade',()=>{
  const t='New Jersey\n\nJosh Gottheimer\n\nRepresentative\n\nF\n\n103 of 289 actions aligned\n\nwith America First positions\n\nOhio\n\nJon Husted\n\nSenator\n\nUngraded\n\nNot enough data to grade\n\nNorth Dakota\n\nJulie Fedorchak\n\nRepresentative\n\nD+\n\n29 of 35\n\n';
  const seen=cardsIn(t);cardsIn(t,seen);
  assert.equal(seen.size,3,'a card seen twice while scrolling counts once');
  const {rows,ungraded}=toRows([...seen.values()]);
  assert.deepEqual(rows.map(r=>[r.name,r.state,r.chamber,r.grade]),[['Josh Gottheimer','NJ','H','F'],['Julie Fedorchak','ND','H','D+']]);
  assert.equal(ungraded,1);
});

import {parseAda,parseHrc} from '../scripts/ratings-text.mjs';
test('ADA text: House rows by district, Senate rows after the second Alabama; the first name is dropped',()=>{
  const t='Alabama\n4 Aderholt R- - - - - - X - 5%\n7 Sewell D + + + (+) + 95%\nAlaska\nAL Peltola D + + + X + 65%\nTotal\nAlabama\nBritt R- - - - - - 0%\nKelly Mark D- + + + - 85%\n';
  const r=parseAda(t).rows;
  assert.deepEqual(r.map(x=>[x.name,x.chamber,x.state,x.district??null,x.score]),[['Aderholt','H','AL',4,5],['Sewell','H','AL',7,95],['Peltola','H','AK',0,65],['Britt','S','AL',null,0],['Kelly','S','AL',null,85]]);
});
test('HRC text: "Last, First (P) score" lines, a leading district means the House, N/A is no score',()=>{
  const t='ALABAMA\nBritt, Katie (R) 0 0 N/A     \nALASKA\nMurkowski, Lisa (R) 27 39 55\nCALIFORNIA\n18 Lofgren, Zoe (D) 100 95 100\n20 Fong, Vince (R) 3 N/A N/A\n';
  const r=parseHrc(t).rows;
  assert.deepEqual(r.map(x=>[x.name,x.chamber,x.state,x.district??null,x.score]),[['Katie Britt','S','AL',null,0],['Lisa Murkowski','S','AK',null,27],['Zoe Lofgren','H','CA',18,100],['Vince Fong','H','CA',20,3]]);
});

import {matchPerson} from '../scripts/collect-ratings.mjs';
test('a row that names a party is never matched to a profile of another party (Gabe Evans is not Dwight Evans)',()=>{
  const people=[{id:'devans',name:'Dwight Evans',state:'PA',chamber:'H',party:'D'}];
  assert.equal(matchPerson({name:'Gabe Evans',lastOnly:true,clipped:true,party:'R',chamber:'H',state:null},people),null);
  assert.equal(matchPerson({name:'Dwight Evans',lastOnly:true,party:'D',chamber:'H',state:'PA'},people)?.id,'devans');
});

import {endsBefore} from '../scripts/ratings-import.mjs';
test('when a scorecard ended: Dec. 31 of a plain year, or the day the next Congress was sworn in (the last number named)',()=>{
  assert.equal(endsBefore('2023'),'2023-12-31');assert.equal(endsBefore('118th Congress'),'2025-01-03');assert.equal(endsBefore('117th–119th Congress'),'2027-01-03');
});

import {parseNea,parseFp4a} from '../scripts/ratings-text.mjs';
test('NEA: senate and house letter grades, with the PDF\'s NES typo for Nebraska',()=>{
  const t=['State  Senator  119th Congressional Grade','NES   Pete Ricketts   F','AK   Lisa Murkowski   D','NEA Report - U.S. House of Representatives','State  District  Representative  Grade','AL   AL07   Terri Sewell   A'].join('\n');
  const {rows}=parseNea(t);
  assert.deepEqual(rows.map(r=>[r.name,r.state,r.chamber,r.grade,r.district]),[['Pete Ricketts','NE','S','F',undefined],['Lisa Murkowski','AK','S','D',undefined],['Terri Sewell','AL','H','A',7]]);
});
test('FP4A: state headings with stray letters and an apostrophe, score and lifetime',()=>{
  const t=['FOREIGN POLICY FOR AMERICA        SENATE SCORECARD',' H AWAI ’ I','  Hirono, Mazie      D     ✔   ✔      100     92','FOREIGN POLICY FOR AMERICA        HOUSE SCORECARD',' A L A B AM A','  7    Sewell, Terri       D    ✔  ✔     80    79'].join('\n');
  const {rows}=parseFp4a(t);
  assert.deepEqual(rows.map(r=>[r.name,r.state,r.chamber,r.score,r.lifetime,r.district]),[['Mazie Hirono','HI','S',100,92,undefined],['Terri Sewell','AL','H',80,79,7]]);
});

import {parseNrlcSenate,parseSfla,parseLccr} from '../scripts/ratings-text.mjs';
test('NRLC Senate: state comes from the parentheses, members with no marks are left out',()=>{
  const t=['Heinrich, Martin (D-NM)          O   O   O   O    O    O    0%','Feinstein, Dianne (D-CA)    NV   NV   I   I   I   I','Schumer, Charles E. (D-NY)    O   X   O   X    X    X    67%'].join('\n');
  const {rows,skipped}=parseNrlcSenate(t);
  assert.deepEqual(rows.map(r=>[r.name,r.state,r.score]),[['Martin Heinrich','NM',0],['Charles E. Schumer','NY',67]]);assert.equal(skipped,1);
});
test('SFLA: a party letter D is not read as a grade D',()=>{
  const u='(https://www.studentsforlifeaction.org/reportcard/#/legislator/1)';
  const t=[`[A+]${u}`,`[score]${u}`,`[R]${u}`,`[party]${u}`,'CLINE, BEN','House Representative','VA District 06',`[Voting Record]${u}`,`[D]${u}`,`[party]${u}`,'[x]','[y]','SUOZZI, TOM','House Representative','NY District 03'].join('\n');
  const {rows}=parseSfla(t);
  assert.deepEqual(rows.map(r=>[r.name,r.state,r.district,r.grade]),[['Ben Cline','VA',6,'A+']]);
});
test('Leadership Conference: last, first, party, district, percent; stars and plus signs dropped',()=>{
  const t=['HOUSE','ALABAMA','Sewell       Terri      D         7       100%','SENATE','CALIFORNIA','Butler+        Laphonza    D         1       100%'].join('\n');
  const {rows}=parseLccr(t);
  assert.deepEqual(rows.map(r=>[r.name,r.state,r.chamber,r.district,r.score]),[['Terri Sewell','AL','H',7,100],['Laphonza Butler','CA','S',undefined,100]]);
});

import {parseEcu} from '../scripts/ratings-text.mjs';
test('ECU: bullets, wrapped entries, a missing space and a nickname in quotes',()=>{
  const t=['U.S. SENATE','• Catherine Cortez Masto [D-','NV] - A','• Ted Cruz [R-TX] - F','U.S. HOUSE OF REPRESENTATIVES','• Earl &#34;Buddy&#34;Carter, GA-01 (R) - F','• RobertMenendez, NJ-0 8(D) - A','Page 2 of 20','• Becca Balint, VT-AL (D) - A+'].join('\n');
  const {rows}=parseEcu(t);
  assert.deepEqual(rows.map(r=>[r.name,r.state,r.chamber,r.district,r.grade]),[['Catherine Cortez Masto','NV','S',undefined,'A'],['Ted Cruz','TX','S',undefined,'F'],['Earl Buddy Carter','GA','H',1,'F'],['Robert Menendez','NJ','H',8,'A'],['Becca Balint','VT','H',0,'A+']]);
});

import {parseLabel,toRows as imeuRows,tableOf} from '../scripts/ratings-imeu.mjs';
test('IMEU: labels with titles, nicknames and districts; the score is a share of the action columns',()=>{
  assert.deepEqual(parseLabel('Sen. Richard "Dick" Blumenthal (D-CT)'),{name:'Richard Dick Blumenthal',party:'D',state:'CT',district:undefined});
  assert.deepEqual(parseLabel('Whip Dick Durbin (D-IL)'),{name:'Dick Durbin',party:'D',state:'IL',district:undefined});
  assert.equal(parseLabel('Rep. Summer Lee (D-PA-12)').district,12);assert.equal(parseLabel('Del. Someone (D-VT-AL)').district,0);
  const t=tableOf({headers:['title','Score','a1','a2','a3','a4'],rows:[{left:['1','Rep. Summer Lee (D-PA-12)'],right:['3','1','1','1','']}]});
  assert.equal(imeuRows(t,'H').rows[0].score,75);
});

import {parseIaff} from '../scripts/ratings-text.mjs';
test('IAFF: blocks of score, party, name and place, with page footers in between; delegates left out',()=>{
  const t=['8','score','R','party','ADERHOLT, ROBERT','House Representative','AL District 04','Voting Record','https://www.iaff.org/legislative-scorecard/#/      Page 13 of 552','Legislative Scorecard - IAFF   12/19/26, 10:48 PM','100','score','R','party','CRUZ, TED','Senator','Texas','Voting Record','100','score','D','party','PLASKETT, STACEY','House Representative','VI District -01'].join('\n');
  const {rows,skipped}=parseIaff(t);
  assert.deepEqual(rows.map(r=>[r.name,r.state,r.chamber,r.district,r.score]),[['Robert Aderholt','AL','H',4,8],['Ted Cruz','TX','S',undefined,100]]);assert.equal(skipped,1);
});
