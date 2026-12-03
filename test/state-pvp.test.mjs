import test from 'node:test';
import assert from 'node:assert/strict';
import {iowaGA,iowaDeclarations,mdWitnesses} from '../scripts/collect-state-positions.mjs';
import {groupSide,stateBillScore,stateActions} from '../scripts/build-state-pvp.mjs';
import {makeScorer} from '../public/scoring.js';
import {pvpScore} from '../public/grades.js';
import data from '../public/research.json' with {type:'json'};

const row=(decl,client,when)=>`<tr class="decRow">
    <td sorttable_customkey="HF2440"><a href="https://www.legis.iowa.gov/legislation/BillBook?ba=HF2440&ga=89">HF 2440</a></td>
    <td>5218YH</td>
    <td sorttable_customkey="Doe Pat"><a href="/lobbyist/reports/lobbyist?personID=1">Pat Doe</a></td>
    <td>${decl}</td>
    <td>${client}</td>
    <td class="effDate">${when}</td>
    <td class='center'></td>
</tr>`;

test('Iowa: a session year maps to its General Assembly',()=>{
  assert.equal(iowaGA(2025),91);assert.equal(iowaGA(2026),91);
  assert.equal(iowaGA(2023),90);assert.equal(iowaGA(2022),89);assert.equal(iowaGA(2019),88);
});

test('Iowa lobbyist declarations: For and Against kept, Undecided left out, each group once (its latest)',()=>{
  const html=row('For','Iowa Federation of Labor, AFL-CIO','02/01/2022 09:00 AM')
    +row('Undecided','Iowa Dept. of Natural Resources','03/02/2022 02:04 PM')
    +row('Against','Iowa Association of Business and Industry','02/03/2022 10:00 AM')
    // the same group changed its declaration later: the later one counts
    +row('Against','Iowa Federation of Labor, AFL-CIO','02/20/2022 11:00 AM')
    +row('For','Iowa Federation of Labor, AFL-CIO','02/05/2022 11:00 AM')
    +row('For','Iowa Wine Growers &amp; Vintners','02/04/2022 11:00 AM');
  assert.deepEqual(iowaDeclarations(html),[
    ['Iowa Association of Business and Industry','against','2022-02-03'],
    ['Iowa Federation of Labor, AFL-CIO','against','2022-02-20'],
    ['Iowa Wine Growers & Vintners','for','2022-02-04']]);
  assert.deepEqual(iowaDeclarations('<tr><td colspan="7" class="center">*** No declarations in the system ***</td></tr>'),[]);
});

test('Maryland witness lists: organizations for (FAV) and against (UNF); people on their own, FWA and INFO left out',()=>{
  const r=(name,org,pos,cmte)=>`<tr>
      <td>${name}</td>
      <td>${org}</td>
      <td>${pos}</td>
      <td>In Person - Oral Testimony<br /><a href="/x.pdf">x.pdf</a></td>
      <td>${cmte}</td>
    </tr>`;
  const html=`<table id="legislationTestimony" class="table"><thead><tr><th>Name</th><th>Organization</th><th>Position</th></tr></thead><tbody>
    ${r('Delegate Boyce, Delegate Boyce','','FAV','ENT')}${r('Doe, Pat','Maryland State and DC AFL-CIO','FAV','ENT')}
    ${r('Roe, Sam','Maryland Chamber of Commerce','UNF','ENT')}${r('Roe, Sam','Maryland Chamber of Commerce','UNF','FIN')}
    ${r('Poe, Lee','Maryland Retailers Alliance','FWA','ENT')}${r('Moe, Kim','Maryland Department of Labor','INFO','ENT')}
    ${r('Loe, Ann','Maryland Bankers Association','FAV','ENT')}${r('Loe, Ann','Maryland Bankers Association','UNF','FIN')}
    ${r('Zoe, Al','','UNF','ENT')}</tbody></table>`;
  assert.deepEqual(mdWitnesses(html),[['Maryland Chamber of Commerce','against',null],['Maryland State and DC AFL-CIO','for',null]]);
  assert.deepEqual(mdWitnesses('<html>No hearings</html>'),[]);
});

test('which side a group is on: worker groups and business groups by name; police, agencies and others are neither',()=>{
  for(const n of ['Iowa Federation of Labor, AFL-CIO','Iowa State Education Association','AFSCME Iowa Council 61','Teamsters Local 238','Iowa Professional Fire Fighters','United Professionals/UE'])assert.equal(groupSide(n),'worker',n);
  // the broad business federations only (approved Dec. 2, 2026), as in Congress
  for(const n of ['Iowa Association of Business and Industry (ABI)','Iowa City Area Chamber of Commerce','National Federation of Independent Business (NFIB /IA)','Iowa Business Council','Iowa Retail Federation','Maryland Retailers Alliance','Cedar Rapids Metro Economic Alliance','Iowa Association of Manufacturers'])assert.equal(groupSide(n),'business',n);
  // single industries and companies are neither
  for(const n of ['Iowa Credit Union League','Iowa Bankers Association','Iowa Farm Bureau Federation','MidAmerican Energy Company','Cigna Corporate Services, LLC','Federation of Iowa Insurers','Union Pacific Railroad','Iowa Hospital Association','Pharmaceutical Research and Manufacturers of America','Home Builders Association of Iowa'])assert.equal(groupSide(n),null,n);
  for(const n of ['Iowa State Police Association','Iowa State Sheriffs and Deputies Association','Iowa Dept. of Natural Resources','Iowa Chapter of Sierra Club','American Civil Liberties Union of Iowa (ACLU-IA)','Union of Concerned Scientists','Iowa Farmers Union','Exceptional Persons, Inc.','Lutheran Services in IA, Inc.',''])assert.equal(groupSide(n),null,n);
});

test('a state bill is scored only when both a worker group and a business group took a side',()=>{
  const W='Iowa Federation of Labor, AFL-CIO',B='Iowa Association of Business and Industry';
  const opposite=stateBillScore([[W,'for'],[B,'against']]);
  assert.equal(opposite.status,'scored');assert.equal(opposite.score,100);assert.equal(opposite.side,'people');assert.equal(opposite.weight,1);
  const other=stateBillScore([[W,'against'],[B,'for']]);assert.equal(other.score,-100);assert.equal(other.side,'profit');
  // both for it: no clear side
  const both=stateBillScore([[W,'for'],[B,'for']]);assert.equal(both.status,'even');assert.equal(both.score,0);assert.equal(both.side,null);
  // workers split: their stance averages to 0, business against: +50
  const split=stateBillScore([[W,'for'],['AFSCME Iowa Council 61','against'],[B,'against']]);assert.equal(split.score,50);assert.equal(split.weight,0.5);
  assert.equal(stateBillScore([[W,'for']]).status,'one-side');
  assert.equal(stateBillScore([['Iowa Chapter of Sierra Club','for']]).status,'none');
  assert.equal(stateBillScore([]).status,'none');
});

test('a legislator\'s actions on scored state bills: the latest vote that decided the bill wins over sponsoring it',()=>{
  const scored=new Set(['IA-HF2440-2022','IA-SF5-2023','IA-HF9-2024']);
  const rec={person:'x',bills:[
    {key:'IA-HF2440-2022',role:'sponsor',votes:[{date:'2022-03-01',motion:'Passage',option:'no'},{date:'2022-02-01',motion:'Passage',option:'yes'}]},
    {key:'IA-SF5-2023',role:'cosponsor',votes:[{date:'2023-02-01',motion:'Amendment H-1001 adopted',option:'yes'}]},
    {key:'IA-HF0009-2024',role:null,votes:[{date:'2024-03-01',motion:'Final passage',option:'yes'}]},
    {key:'IA-HF12-2024',role:'sponsor',votes:[]},
    {key:'IA-HF9-2023',role:null,votes:[{date:'2023-03-01',motion:'Passage',option:'absent'}]}]};
  assert.deepEqual(stateActions(rec,scored),[['IA-HF2440-2022','vote','Nay'],['IA-SF5-2023','cosponsored'],['IA-HF9-2024','vote','Yea']]);
});

test('Working Families First counts state bills only for someone with no actions on scored bills in Congress',()=>{
  const statePvp={bills:{'IA-HF1-2024':{score:100,side:'people',weight:1},'IA-HF2-2024':{score:-50,side:'profit',weight:0.5},'IA-HF3-2024':{score:0,side:null,weight:0}},
    people:{'zz-state':[['IA-HF1-2024','vote','Yea'],['IA-HF2-2024','vote','Nay'],['IA-HF3-2024','sponsored']]}};
  const sc=makeScorer(data,{committees:{},people:{}},{},null,{statePvp});
  const acts=sc.actionsOf({id:'zz-state'});
  assert.deepEqual(acts.map(a=>[a.bill,a.kind,a.pos??null,a.mark,a.weight]),[['state:IA-HF1-2024','vote','Yea','people',1],['state:IA-HF2-2024','vote','Nay','profit',0.5]]);
  const v=pvpScore(acts);assert.equal(v.people,1.5);assert.equal(v.profit,0);
  // without the state file nothing changes
  assert.deepEqual(makeScorer(data,{committees:{},people:{}},{},null).actionsOf({id:'zz-state'}),[]);
  // someone with actions in Congress keeps those, even if a state file lists them
  const withFed=data.members.find(m=>makeScorer(data,{committees:{},people:{}},{},null).actionsOf(m).length);
  if(withFed){const fed=makeScorer(data,{committees:{},people:{}},{},null).actionsOf(withFed);
    const sc2=makeScorer(data,{committees:{},people:{}},{},null,{statePvp:{bills:statePvp.bills,people:{[withFed.id]:statePvp.people['zz-state']}}});
    assert.deepEqual(sc2.actionsOf(withFed),fed);}
});
