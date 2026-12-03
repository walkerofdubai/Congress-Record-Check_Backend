import {RecordLive} from './live.js';
window.RecordLive=RecordLive;
try {
  const history=fetch('/funder-history.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null);
  const portraits=fetch('/portraits/index.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null);
  const committees=fetch('/committees.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null);
  const sectors=fetch('/committee-sectors.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null);
  const scoreLog=fetch('/score-log.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null);
  const integrityLog=fetch('/integrity-preview-log.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null);
  const presentationLog=fetch('/score-presentation-log.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null);
  const senate=fetch('/senate.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null);
  const house=fetch('/house.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null);
  const elect=fetch('/members-elect.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null);
  // Who won each House seat in 2026 (public/house-seats.json, npm run house:seats), for the home page's House from Jan. 3.
  const houseSeats=fetch('/house-seats.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null);
  const execTrades=fetch('/exec-trades.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null);
  const voteParty=fetch('/vote-party.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null);
  const attendance=fetch('/attendance.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null);
  const getItDone=fetch('/get-it-done.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null);
  // Who worked across the aisle this Congress, for Effectiveness (scripts/build-across.mjs).
  const across=fetch('/across.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null);
  const conflicts=fetch('/conflicts.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null);
  // Checked claims, for Trustworthy's Truthful Statements (scripts/build-truth.mjs, since Dec. 2, 2026).
  const truth=fetch('/truth.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null);
  const groupRatings=fetch('/group-ratings.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null);
  // The alignment questions and everyone's points on them (scripts/build-question-record.mjs), for the Ideology lean,
  // the compass and Your match.
  const questions=fetch('/questions.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null);
  const questionStances=fetch('/question-stances.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null);
  // What the reviewed profiles said, tagged to the questions (scripts/question-statements.mjs).
  const questionStatements=fetch('/question-statements.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null);
  // What members-elect and others did in a state legislature, tagged to the questions (scripts/state-acts.mjs).
  const questionState=fetch('/question-state.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null);
  const statePvp=fetch('/state-pvp.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null);
  // Each profile's promises to voters and whether they kept them (scripts/build-promises.mjs), for Trustworthy.
  const promises=fetch('/promises.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null);
  const corporatePacs=fetch('/corporate-pacs.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null);
  // Each member's tracker money over the last three cycles, for the Tiers page's "Last 6 years" (scripts/build-corporate-pacs.mjs).
  const trackerHistory=fetch('/tracker-history.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null);
  // The trackers' super PACs in this cycle's races, primaries and generals (scripts/build-super-pac-races.mjs).
  const superPacRaces=fetch('/super-pac-races.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null);
  // The site's news for the ticker and the Latest updates page (scripts/build-news.mjs).
  const news=fetch('/news.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null);
  // Nonprofits' own tax returns (scripts/build-990.mjs), for following dark money.
  const nonprofits=fetch('/nonprofits.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null);
  // Who lobbied on each scored Working Families First bill (scripts/build-lobbied-bills.mjs), for Lobbied Bills.
  const lobbied=fetch('/lobbied-bills.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null);
  const response=await fetch('/research.json',{cache:'no-cache'});
  if(!response.ok)throw new Error('Research file unavailable');
  window.DATA=await response.json();
  window.FUNDHIST=await history;
  window.PORTRAITS=(await portraits)?.people||{};
  window.COMMITTEES=(await committees)||{committees:{},people:{}};
  window.COMMITTEE_SECTORS=(await sectors)?.committees||{};
  window.SCORELOG=(await scoreLog)?.entries||[];
  window.INTEGRITYLOG=(await integrityLog)?.entries||[];
  window.SCOREMIGRATIONS=(await presentationLog)?.entries||[];
  window.EXEC_TRADES=await execTrades;
  window.VOTE_PARTY=(await voteParty)?.votes||null;
  window.ATTENDANCE=await attendance;
  window.GET_IT_DONE=await getItDone;
  window.ACROSS=await across;
  window.CONFLICTS=await conflicts;
  window.TRUTH=(await truth)||{people:{}};
  window.GROUP_RATINGS=await groupRatings;
  window.CORP_PACS=await corporatePacs;
  window.TRACKER_HISTORY=await trackerHistory;
  window.SUPER_PAC_RACES=await superPacRaces;
  window.NEWS=await news;
  window.NONPROFITS=await nonprofits;
  window.LOBBIED=await lobbied;
  window.QUESTIONS=(await questions)||{questions:[],categories:[]};
  window.QSTANCES=(await questionStances)||{people:{},coded:{}};
  window.QSTATEMENTS=(await questionStatements)||{people:{}};
  window.QSTATE=(await questionState)||{people:{}};
  window.STATE_PVP=(await statePvp)||{bills:{},people:{}};
  window.PROMISES=(await promises)||{people:{}};
  for(const p of [...(DATA.members||[]),...(DATA.cands||[]),...(DATA.featured||[])])p.promises=window.PROMISES.people?.[p.id]||[];
  const sen=await senate;window.SENATE=sen?.senators||[];for(const p of window.SENATE)p.promises||=window.PROMISES.people?.[p.id]||[];window.SENATE_INFO=sen?{checked:sen.checked,source:sen.source,congress:sen.congress,lost:sen.lostSeats||[]}:null;
  const hs=await house;window.HOUSE=hs?.members||[];for(const p of window.HOUSE)p.promises||=window.PROMISES.people?.[p.id]||[];window.HOUSE_INFO=hs?{checked:hs.checked,source:hs.source,congress:hs.congress,lost:hs.lostSeats||[]}:null;
  // The House members-elect without a profile, and the races they won (public/members-elect.json, npm run house:elect).
  const el=await elect;window.MEMBERS_ELECT=el?.members||[];for(const p of window.MEMBERS_ELECT)p.promises||=window.PROMISES.people?.[p.id]||[];window.ELECT_RACES=el?.races||[];window.ELECT_INFO=el?{built:el.built,source:el.source}:null;
  window.HOUSE_SEATS=await houseSeats;
  await import('./app.js');
  // The ticker under the top bar (public/ticker.js): the refresh's newest stock trades and the trackers' PAC checks. The
  // rest of the news is in the home page's Latest updates cards. A person is named from the profiles and both chambers'
  // directories.
  import('./ticker.js').then(({mountTicker,pagePeople})=>{
    mountTicker(document.getElementById('ticker'),{research:window.DATA,log:window.SCOREMIGRATIONS,ratings:window.GROUP_RATINGS,news:window.NEWS,people:pagePeople(window)});
  }).catch(()=>{});
  await RecordLive.banner();
  window.addEventListener('hashchange',()=>RecordLive.banner());
  setInterval(()=>RecordLive.banner(),60000);
}catch(error){
  document.querySelector('#app').textContent='The saved research could not be loaded. Start the local server and reopen this page.';
  console.error(error);
}
