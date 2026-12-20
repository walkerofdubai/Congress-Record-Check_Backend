// Draws public/us-districts.json: the shape of every House district for the 2028 Congressional races map
// (#race-2028-congress, House view), from the Census Bureau's TIGERweb "120th Congressional Districts" layer (the
// lines the 2026 elections used, January 1, 2026 vintage). The shapes are projected the same way as
// public/us-states.json (Albers USA, 975x610), so the state borders line up over them. No API key and no packages:
//   node scripts/build-house-districts.mjs
// A state that drew new lines after Jan. 1, 2026 is listed in REDRAWN and the page says its lines may be out of date.
import fs from 'node:fs';

export const LAYER='https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/Legislative/MapServer/0';
export const FIPS={'01':'AL','02':'AK','04':'AZ','05':'AR','06':'CA','08':'CO','09':'CT','10':'DE','12':'FL','13':'GA','15':'HI','16':'ID','17':'IL','18':'IN','19':'IA','20':'KS','21':'KY','22':'LA','23':'ME','24':'MD','25':'MA','26':'MI','27':'MN','28':'MS','29':'MO','30':'MT','31':'NE','32':'NV','33':'NH','34':'NJ','35':'NM','36':'NY','37':'NC','38':'ND','39':'OH','40':'OK','41':'OR','42':'PA','44':'RI','45':'SC','46':'SD','47':'TN','48':'TX','49':'UT','50':'VT','51':'VA','53':'WA','54':'WV','55':'WI','56':'WY'};
// States whose 2026 House map was enacted after the Census layer's Jan. 1, 2026 vintage: { ST: 'why, with source' }.
// From Ballotpedia, "Redistricting ahead of the 2026 elections" (read Dec. 9, 2026).
export const REDRAWN={
  AL:'The U.S. Supreme Court let Alabama use its 2023 map in 2026 (June 2026)',
  FL:'Florida enacted a new map on May 4, 2026',
  LA:'Louisiana enacted a new map on May 29, 2026',
  MO:'Missouri held its 2026 general election on its 2022 map after courts blocked the 2025 one (Sept. 2026)',
  TN:'Tennessee enacted a new map on May 7, 2026'
};
export const REDRAWN_SOURCE='https://ballotpedia.org/Redistricting_ahead_of_the_2026_elections';

// Albers USA, as d3-geo's geoAlbersUsa().scale(1300).translate([487.5,305]) draws it (the projection us-atlas used for
// public/us-states.json), written out so this script needs no packages. Alaska and Hawaii are moved under the West.
const R=Math.PI/180;
function conic(rotate,center,[p0,p1],k,[tx,ty]){
  const s0=Math.sin(p0*R),n=(s0+Math.sin(p1*R))/2,c=1+s0*(2*n-s0),r0=Math.sqrt(c)/n;
  const raw=(l,p)=>{const r=Math.sqrt(c-2*n*Math.sin(p))/n,a=l*n;return [r*Math.sin(a),r0-r*Math.cos(a)];};
  const [cx,cy]=raw(center[0]*R,center[1]*R);
  return (lon,lat)=>{let l=(lon+rotate)*R;l=Math.atan2(Math.sin(l),Math.cos(l));const [x,y]=raw(l,lat*R);return [tx+k*(x-cx),ty-k*(y-cy)];};
}
const K=1300,T=[487.5,305];
const LOWER48=conic(96,[-0.6,38.7],[29.5,45.5],K,T);
const ALASKA=conic(154,[-2,58.5],[55,65],K*0.35,[T[0]-0.307*K,T[1]+0.201*K]);
const HAWAII=conic(157,[-3,19.9],[8,18],K,[T[0]-0.205*K,T[1]+0.212*K]);
export const project=(st,lon,lat)=>(st==='AK'?ALASKA:st==='HI'?HAWAII:LOWER48)(lon,lat);

// One SVG path for a polygon or multipolygon, points to 0.1 pixel, dropping points closer than `tol` pixels to the
// last one kept (the map is 975 pixels wide, so this loses nothing you can see) and rings under `minArea` square pixels.
// buildDistricts draws a district too small for that (a few in New York City) again with nothing dropped.
export function toPath(st,geometry,tol=0.6,minArea=0.8){
  const polys=geometry.type==='Polygon'?[geometry.coordinates]:geometry.type==='MultiPolygon'?geometry.coordinates:[];
  let d='';
  for(const poly of polys)for(const ring of poly){
    const pts=[];
    for(const [lon,lat] of ring){const p=project(st,lon,lat);const q=pts[pts.length-1];if(!q||Math.hypot(p[0]-q[0],p[1]-q[1])>=tol)pts.push(p);}
    if(pts.length<3)continue;
    let a=0;for(let i=0;i<pts.length;i++){const [x1,y1]=pts[i],[x2,y2]=pts[(i+1)%pts.length];a+=x1*y2-x2*y1;}
    if(Math.abs(a)/2<minArea)continue;
    d+='M'+pts.map(([x,y])=>`${x.toFixed(1)},${y.toFixed(1)}`).join('L')+'Z';
  }
  return d;
}
// "ST-N" the way public/house-seats.json writes a seat: at-large seats are ST-0.
export const seatKey=(state,cd)=>{const st=FIPS[state];const n=Number(cd);return st&&Number.isFinite(n)?`${st}-${n}`:null;};

export function buildDistricts(features){
  const out={},skipped=[];
  for(const f of features){
    const a=f.properties||f.attributes||{};const key=seatKey(a.STATE,a.CD120);
    if(!key||!f.geometry){skipped.push(`${a.STATE}-${a.CD120}`);continue;}
    const st=key.split('-')[0],d=toPath(st,f.geometry)||toPath(st,f.geometry,0.05,0);if(d)out[key]={d:(out[key]?.d||'')+d};
  }
  return {districts:Object.fromEntries(Object.keys(out).sort().map(k=>[k,out[k]])),skipped};
}

export async function readLayer({fetchImpl=fetch}={}){
  const all=[];
  for(let offset=0;;offset+=100){
    const u=`${LAYER}/query?where=1%3D1&outFields=STATE,CD120&outSR=4326&maxAllowableOffset=0.003&geometryPrecision=4&resultOffset=${offset}&resultRecordCount=100&f=geojson`;
    const r=await fetchImpl(u);if(!r.ok)throw new Error(`TIGERweb answered ${r.status} for ${u}`);
    const j=await r.json();if(j.error)throw new Error(`TIGERweb: ${JSON.stringify(j.error)}`);
    all.push(...(j.features||[]));if((j.features||[]).length<100)break;
  }
  return all;
}

if(import.meta.url===`file://${process.argv[1]}`){
  const features=await readLayer();
  const {districts,skipped}=buildDistricts(features);
  const seats=JSON.parse(fs.readFileSync('public/house-seats.json','utf8')).seats||{};
  const missing=Object.keys(seats).filter(k=>!districts[k]),extra=Object.keys(districts).filter(k=>!seats[k]);
  const out={source:'US Census Bureau, TIGERweb 120th Congressional Districts (January 1, 2026 vintage): '+LAYER,built:new Date().toISOString().slice(0,10),redrawn:REDRAWN,redrawnSource:REDRAWN_SOURCE,districts};
  fs.writeFileSync('public/us-districts.json',JSON.stringify(out));
  console.log(`${Object.keys(districts).length} districts, ${(fs.statSync('public/us-districts.json').size/1024).toFixed(0)} KB. Not House seats (left out): ${skipped.join(' ')||'none'}.`);
  if(missing.length||extra.length){console.error(`Seats with no shape: ${missing.join(' ')||'none'}. Shapes with no seat: ${extra.join(' ')||'none'}.`);process.exit(1);}
}
