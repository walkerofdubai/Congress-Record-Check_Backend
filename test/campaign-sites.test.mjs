// npm run campaign:find: which search results can be a campaign site, and the checks a site must pass to be written.
import test from 'node:test';
import assert from 'node:assert/strict';
import {rankHosts,evidence,accepts,plainText,findSite,searchQuery,homepage} from '../scripts/find-campaign-sites.mjs';

const ernst={id:'ernst',name:'Joni Ernst',chamber:'S',state:'IA'};
const capito={id:'capito',name:'Shelley Moore Capito',chamber:'S',state:'WV'};
const r=(url,title='',content='')=>({url,title,content});

test('the search names the person, the office and the state',()=>{
  assert.equal(searchQuery(ernst),'Joni Ernst for U.S. Senate Iowa campaign website');
  assert.equal(searchQuery({name:'Matt Van Epps',chamber:'H',state:'TN'}),'Matt Van Epps for Congress Tennessee campaign website');
});

test('official, social, donation, news and reference sites are never candidates; the surname domain ranks first',()=>{
  const ranked=rankHosts([
    r('https://www.ernst.senate.gov/','Senator Joni Ernst'),
    r('https://en.wikipedia.org/wiki/Joni_Ernst','Joni Ernst - Wikipedia'),
    r('https://www.facebook.com/joniernst','Joni Ernst'),
    r('https://secure.winred.com/joni-ernst/donate','Donate'),
    r('https://www.desmoinesregister.com/story/news/ernst','Ernst says'),
    r('https://www.politico.com/news/ernst','Ernst'),
    r('https://joniernst.com/','Joni Ernst for U.S. Senate','Paid for by Joni for Iowa. Donate'),
    r('https://joniernst.com/issues/','Issues','Joni Ernst on the issues'),
  ],ernst);
  assert.deepEqual(ranked.map(h=>h.host),['joniernst.com','desmoinesregister.com']);
  assert.ok(ranked[0].surnameInHost&&!ranked[1].surnameInHost);
  assert.equal(ranked[0].texts.length,2);
});

test('known sites and sites listed as not theirs are skipped',()=>{
  assert.deepEqual(rankHosts([r('https://joniernst.com/','Joni Ernst')],ernst,{skip:new Set(['joniernst.com'])}),[]);
});

test('evidence: full name, state as a whole word, campaign wording, and a "Paid for by" line naming them',()=>{
  const ev=evidence('Joni Ernst — fighting for Iowa. Donate. Paid for by Joni for Iowa (Ernst) Inc.',ernst);
  assert.deepEqual(ev,{name:true,state:true,campaign:true,paidFor:true});
  // Another Ernst, or only the surname, isn't them.
  assert.equal(evidence('Bill Ernst for Iowa. Donate',ernst).name,false);
  // Kansas inside Arkansas and Virginia inside West Virginia don't count as the state.
  assert.equal(evidence('Pat Roberts for Arkansas',{name:'Pat Roberts',state:'KS'}).state,false);
  assert.equal(evidence('Jane Doe for West Virginia',{name:'Jane Doe',state:'VA'}).state,false);
  assert.equal(evidence('Shelley Moore Capito, West Virginia',capito).state,true);
  // A nickname counts as the first name (Matt for Matthew).
  assert.equal(evidence('Matt Little for Minnesota',{name:'Matthew Little',state:'MN'}).name,true);
  // A short form (Eli for Elijah) and initials (J.D., JD) count, next to the surname; a first name elsewhere doesn't.
  assert.equal(evidence('Eli Crane for Congress, Arizona',{name:'Elijah Crane',state:'AZ'}).name,true);
  assert.equal(evidence('J.D. Ford for Congress, Indiana',{name:'J. D. Ford',state:'IN'}).name,true);
  assert.equal(evidence('Vote JD Ford',{name:'J. D. Ford',state:'IN'}).name,true);
  assert.equal(evidence('Joni says hello. Senator Ernst',ernst).name,false);
});

test('a surname domain needs campaign wording; any other domain needs the Paid for by line',()=>{
  const all={name:true,state:true,campaign:true,paidFor:false};
  assert.equal(accepts(all,{surnameInHost:true}),true);
  assert.equal(accepts(all,{surnameInHost:false}),false);
  assert.equal(accepts({...all,paidFor:true},{surnameInHost:false}),true);
  assert.equal(accepts({...all,state:false},{surnameInHost:true}),false);
  assert.equal(accepts({...all,campaign:false},{surnameInHost:true}),false);
});

test('page text keeps the footer, where the Paid for by line is',()=>{
  const t=plainText('<html><script>var x="Paid for by nobody"</script><nav>Home</nav><main><h1>Joni Ernst</h1></main><footer>Paid for by Joni for Iowa</footer></html>');
  assert.match(t,/Joni Ernst/);assert.match(t,/Paid for by Joni for Iowa/);assert.doesNotMatch(t,/nobody/);
});

test('the homepage is not used when it sends you to another site, or does not answer',async()=>{
  const res=(url,body,ok=true)=>async()=>({ok,url,text:async()=>body});
  assert.equal(await homepage('joniernst.com',{fetch:res('https://joniernst.com/','<p>Joni Ernst</p>')}),'Joni Ernst');
  assert.equal(await homepage('joniernst.com',{fetch:res('https://www.joniernst.com/','<p>Joni Ernst</p>')}),'Joni Ernst');
  assert.equal(await homepage('joniernst.com',{fetch:res('https://parked-domains.example/','for sale')}),null);
  assert.equal(await homepage('joniernst.com',{fetch:res('https://joniernst.com/','',false)}),null);
  assert.equal(await homepage('joniernst.com',{fetch:async()=>{throw new Error('down');}}),null);
});

test('findSite writes the first host that passes, and nothing when none does',async()=>{
  const results=[r('https://ernstforiowa.com/','Ernst for Iowa','Joni Ernst. Donate.'),r('https://joniernst.com/','Joni Ernst','Joni Ernst')];
  const pages={'ernstforiowa.com':'Joni Ernst for U.S. Senate. Paid for by Ernst for Iowa. Iowa.','joniernst.com':'Joni Ernst, author. Books and speaking.'};
  const found=await findSite(ernst,{search:async()=>results,home:async h=>pages[h]??null});
  assert.equal(found.site,'https://ernstforiowa.com/');
  assert.equal(found.evidence.homepageRead,true);
  // A same-named author's site with no campaign and no state is not written.
  const none=await findSite(ernst,{search:async()=>[results[1]],home:async h=>pages[h]??null});
  assert.equal(none.site,null);assert.equal(none.tried[0].host,'joniernst.com');
  // An unreadable homepage falls back to Tavily's copy of the page.
  const copy=await findSite(ernst,{search:async()=>[{...r('https://joniernst.com/','Joni Ernst'),raw_content:'Joni Ernst for Senate. Iowa. Donate.'}],home:async()=>null});
  assert.equal(copy.site,'https://joniernst.com/');assert.equal(copy.evidence.homepageRead,false);
});
