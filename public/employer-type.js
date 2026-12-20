// The industry shown as "Type" on the hover card of a donor's employer (Dec. 19, 2026). The FEC records only the employer's
// name, so the industry comes from two rules, never from a guess: a short list of well-known employers named exactly, and
// a few words in a name that settle it ("University", "Law Offices", "Realty"). Any other name is not classified: the card
// says "Not read yet", never an industry picked for it. Shown only; no score uses it.
import {normEmployer} from './industries.js';

const T={ai:'Technology: artificial intelligence',tech:'Technology',social:'Technology: social media',chips:'Technology: chips and hardware',
  crypto:'Crypto and fintech',fintech:'Crypto and fintech',invest:'Finance: investment firm',venture:'Finance: venture capital',
  bank:'Finance: banking',trade:'Finance: trading firm',insure:'Insurance',law:'Law firm',lobby:'Lobbying and consulting',
  health:'Health care',pharma:'Drugs and biotech',univ:'Higher education',gov:'Government',defense:'Defense and aerospace',
  media:'Media, telecom and entertainment',gamble:'Gambling and entertainment',air:'Airlines and travel',real:'Real estate',energy:'Energy',
  nonprofit:'Nonprofit and foundation',prison:'Private prisons and government contractors',retail:'Retail and consumer',
  mortgage:'Finance: mortgage lending'};

// Exact employers (compared the way industries.js compares them: capitals, no punctuation, no INC or LLC).
const NAMED={
  ai:['Anthropic','OpenAI','Coreweave'],
  tech:['Google','Microsoft','Oracle','Apple','Amazon','Palantir Technologies','Palantir','Anrok','Hcss'],
  social:['Meta','Linkedin','Facebook'],chips:['Nvidia','Broadcom'],
  crypto:['Coinbase','Solana Labs','Winklevoss Capital Management','Robinhood Markets','Kalshi'],
  invest:['Blackstone','Apollo Global Management','Apollo','Apollo Management','Elliott Investment Management','Ariel Investments','Capital Group','Capital Group Companies','Bain Capital','Audax Group','Berkshire Partners','BlackRock','KKR','Baupost','Soroban Capital Partners','Fidelity Investments','Blue Owl Capital','Charlesbank Capital Partners','Lone Pine Capital','Ares Management','Centerview Partners','Wcas','Bbr Partners','Edward Jones','Kohlberg Kravis Roberts','Cliffwater'],
  venture:['Andreessen Horowitz','Alsop Louie Partners','Y Combinator'],
  trade:['Jane Street','Jane Street Capital','Jane Street Group','De Shaw'],
  bank:['Bny','Wells Fargo','Goldman Sachs','1st Financial Bank','JPMorgan Chase','Bank of America','Citigroup'],
  mortgage:['Rocket Companies','Veterans United Home Loans'],
  law:['Kirkland and Ellis','Brownstein Hyatt Farber Schreck','Wilmerhale','K and L Gates','Latham and Watkins','Holland and Knight','Sullivan and Cromwell','King and Spalding','Robbins Geller Rudman and Dowd','Skadden','Covington and Burling','Young Conaway Stargatt and Taylor','Jenner and Block','Ropes and Gray','Morgan and Morgan','Norton Rose Fulbright','Paul Weiss','Lowenstein Sandler','Holland and Hart','Simmons Hanly Conroy','Singleton Schreiber','Miller Barondess','Cooney and Conway'],
  lobby:['BGR Group','Cornerstone Government Affairs','Cassidy and Associates','Capitol Counsel','Capitol Tax Partners','Corcoran Partners','Thorn Run Partners','Mehlman Consulting','Cross Potomac Consulting','Innovative Federal Strategies','Dci Group','Miller Strategies','Todd Strategy Group','Winning Strategies Washington','Accelerate Strategies','C2 Strategies','1607 Strategies'],
  health:['Mass General Hospital','Davita','Kaiser Permanente','Riceland Healthcare'],
  insure:['Metlife','Northwestern Mutual','State Farm'],
  pharma:['Pfizer','Merck','Johnson and Johnson','Eli Lilly'],
  media:['Comcast','Charter Communications','Bloomberg','Cox Enterprises','Newsweb','Verizon','AT and T','Att','Cox Communications'],
  gamble:['Draftkings','Fanduel'],
  real:['Cordish Companies'],
  air:['Southwest Airlines','Carnival','Delta Air Lines','United Airlines'],
  defense:['Lockheed Martin','Anduril Industries','Spacex','Boeing','Raytheon','Northrop Grumman','Leidos','L3harris Technologies','L3 Harris Technologies'],
  prison:['Corecivic','Geo Group'],
  gov:['U.S. Government','U S Government','U S Senate','US Senate','U S House','Us House of Representatives'],
  nonprofit:['Sean N Parker Foundation','Patientrightsadvocate Org','Arnold Ventures','Open Philanthropy','Redwood Research','Ai Lab Watch'],
};
const BY_NAME=new Map(Object.entries(NAMED).flatMap(([k,l])=>l.map(n=>[normEmployer(n),k])));

// Words in a name that settle it, tried in order (a law firm named "… Capital" is still a law firm, so Law comes first).
const WORDS=[
  ['gov',/^(STATE|CITY|COUNTY|TOWN|COMMONWEALTH) OF\b|\bUS(A)? (GOVERNMENT|SENATE|HOUSE|ARMY|NAVY|AIR FORCE)\b|\bDEPARTMENT OF\b|\bPUBLIC SCHOOLS?\b|\bSCHOOL DISTRICT\b/],
  ['univ',/\b(UNIVERSITY|COLLEGE|INSTITUTE OF TECHNOLOGY|UCSF|SCHOOL OF (LAW|MEDICINE|BUSINESS))\b|^UNIV(ERSITY)? /],
  ['law',/\b(LAW (OFFICES?|FIRM|GROUP)|LAW$|ATTORNEYS?( AT LAW)?|TRIAL LAWYERS|LLP)\b/],
  ['health',/\b(HOSPITALS?|HEALTH ?CARE|HEALTH SYSTEMS?|MEDICAL (CENTER|GROUP|FOUNDATION)|CLINIC|PHYSICIANS|DENTAL|DENTISTRY|PEDIATRICS|SURGERY)\b|\bHEALTH$/],
  ['pharma',/\b(PHARMA(CEUTICALS?)?|THERAPEUTICS|BIOTECH(NOLOGY)?|BIOSCIENCES?)\b/],
  ['bank',/\b(BANK|BANCORP|BANKING|CREDIT UNION|SAVINGS)\b(?<!\b(FOOD|DIAPER|BLOOD) BANK)/],
  ['insure',/\b(INSURANCE|ASSURANCE)\b/],
  ['venture',/\b(VENTURES|VENTURE PARTNERS|VENTURE CAPITAL)\b/],
  ['invest',/\b(CAPITAL (MANAGEMENT|PARTNERS)|ASSET MANAGEMENT|INVESTMENTS?|PRIVATE EQUITY|HEDGE FUND|WEALTH MANAGEMENT|INVESTMENT MANAGEMENT)\b/],
  ['real',/\b(REALTY|REAL ESTATE|REALTORS?|PROPERTIES|PROPERTY MANAGEMENT|HOMES|HOMEBUILDERS?|REMAX|RE MAX)\b/],
  ['lobby',/\b(GOVERNMENT AFFAIRS|PUBLIC AFFAIRS|GOVERNMENT RELATIONS|STRATEGIES|LOBBYING)\b/],
  ['air',/\b(AIRLINES?|AIRWAYS|CRUISE)\b/],
  ['energy',/\b(OIL|PETROLEUM|NATURAL GAS|SOLAR|ENERGY|POWER AND LIGHT|ELECTRIC (POWER|COOPERATIVE))\b/],
  ['media',/\b(BROADCASTING|TELEVISION|NEWSPAPERS?|PUBLISHING|ENTERTAINMENT|PRODUCTIONS|STUDIOS|RADIO)\b/],
  ['nonprofit',/\b(FOUNDATION|CHARITABLE TRUST|CHURCH)\b/],
  ['tech',/\b(SOFTWARE|CYBER ?SECURITY|SEMICONDUCTOR)\b/],
];
// Companies that file with the SEC: public/employer-industries.json (scripts/employer-industries.mjs), exact name matches only,
// each with the SEC's own industry code. Loaded by boot.js; until then, or for a name not in it, only the rules above apply.
let SEC={};
export const setEmployerIndustries=file=>{SEC=file?.names||{};};
// The industry as {label, source}, or null when nothing settles it. Order: a name listed above, the SEC's code, then words in the name.
export function employerIndustry(name){
  const n=normEmployer(name);if(!n||/^(SENIOR|SOFTWARE ENGINEER)\b/.test(n))return null;
  if(BY_NAME.has(n))return {label:T[BY_NAME.get(n)],source:'name list'};
  if(SEC[n])return {label:SEC[n].label,source:'SEC filing code'};
  const k=WORDS.find(([,re])=>re.test(n))?.[0];
  return k?{label:T[k],source:'words in the name'}:null;
}
export const employerType=name=>employerIndustry(name)?.label||null;
