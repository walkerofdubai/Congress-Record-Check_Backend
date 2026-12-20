// The legal record, checked automatically (scripts/legal-check.mjs, since Dec. 3, 2026): someone graded without a
// reviewed legal record whose name no official ethics or enforcement record carries counts as reviewed, with no case.
// checks: public/legal-checks.json ({searched, sources, people: {id: the day checked, when no case was found, or
// {checked, cases} with their cases (since Dec. 4, 2026): FEC cases decided by their recorded outcome and records read and
// decided individually (data/legal-reviews.json), with cases [] and cleared: N when the N records naming them weren't
// about them}}). A full profile's own review always wins.
const MONTHS=['Jan.','Feb.','March','April','May','June','July','Aug.','Sept.','Oct.','Nov.','Dec.'];
const day=d=>{const [y,m,dd]=String(d).split('-').map(Number);return y&&m&&dd?`${MONTHS[m-1]} ${dd}, ${y}`:String(d);};
export function legalCheckOf(id,checks){
  const v=checks?.people?.[id];if(!v)return null;
  if(typeof v==='object'&&!(v.cases||[]).some(c=>c&&c.title)&&Number(v.cleared)>0){const on=v.checked,k=Number(v.cleared);
    // the records naming them were read, and none was about them
    return {ethicsSearched:`Searched automatically on ${day(on)}: ${checks.searched}. No case found: ${k===1?'the one record':`the ${k} records`} naming them ${k===1?'was':'were'} read and ${k===1?'wasn\'t':'weren\'t'} about them. Court records and news coverage weren't searched.`,
      ethics:[{title:'Official ethics and enforcement records',type:'Automatic check',date:on,auto:true,outcome:'None found',
        summary:`Reviewed, no case found: ${k===1?'the one record':`the ${k} records`} in ${checks.searched} naming them ${k===1?'was':'were'} read and ${k===1?'wasn\'t':'weren\'t'} about them (checked ${day(on)}).`,
        sources:(checks.sources||[]).map(s=>({t:s.t,u:s.u}))}],legalAuto:on};}
  if(typeof v==='object'){const on=v.checked,cases=(v.cases||[]).filter(c=>c&&c.title);
    const fec=cases.filter(c=>c.type==='FEC enforcement'&&c.auto).length,rev=cases.length-fec;
    return {ethicsSearched:`Searched automatically on ${day(on)}: ${checks.searched}. Found ${cases.length} case${cases.length===1?'':'s'}: ${[fec?`${fec} FEC case${fec===1?'':'s'} decided by ${fec===1?'its':'their'} recorded outcome`:null,rev?`${rev} read and decided individually`:null].filter(Boolean).join(' and ')}. Court records and news coverage weren't searched.`,
      ethics:cases,legalAuto:on};}
  const on=typeof v==='object'?v.checked:v;
  return {ethicsSearched:`Searched automatically on ${day(on)}: ${checks.searched}. No case found. Court records and news coverage weren't searched.`,
    ethics:[{title:'Official ethics and enforcement records',type:'Automatic check',date:on,auto:true,outcome:'None found',
      summary:`Reviewed automatically, no case found: none of ${checks.searched} names them (checked ${day(on)}). Anything found would wait to be read and decided individually.`,
      sources:(checks.sources||[]).map(s=>({t:s.t,u:s.u}))}],legalAuto:on};
}
// person, with the automatic check's result when they have no reviewed legal record (changed in place, and returned).
export function applyLegalCheck(person,checks){
  if(!person||(typeof person.ethicsSearched==='string'&&person.ethicsSearched.trim()))return person;
  const c=legalCheckOf(person.id,checks);return c?Object.assign(person,c):person;
}
