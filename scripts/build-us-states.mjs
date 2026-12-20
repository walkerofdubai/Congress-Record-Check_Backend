// One-off: draws public/us-states.json, the state shapes for the 2028 Congressional races map (#race-2028-congress).
// Census state boundaries from us-atlas (states-albers-10m, already projected to Albers USA, 975x610), drawn as SVG
// paths with d3-geo. The three packages aren't site dependencies; run it as:
//   npm i --no-save topojson-client d3-geo us-atlas && node scripts/build-us-states.mjs
import fs from 'node:fs';
import {feature} from 'topojson-client';
import {geoPath} from 'd3-geo';
const us=JSON.parse(fs.readFileSync('node_modules/us-atlas/states-albers-10m.json','utf8'));
const FIPS={'01':'AL','02':'AK','04':'AZ','05':'AR','06':'CA','08':'CO','09':'CT','10':'DE','11':'DC','12':'FL','13':'GA','15':'HI','16':'ID','17':'IL','18':'IN','19':'IA','20':'KS','21':'KY','22':'LA','23':'ME','24':'MD','25':'MA','26':'MI','27':'MN','28':'MS','29':'MO','30':'MT','31':'NE','32':'NV','33':'NH','34':'NJ','35':'NM','36':'NY','37':'NC','38':'ND','39':'OH','40':'OK','41':'OR','42':'PA','44':'RI','45':'SC','46':'SD','47':'TN','48':'TX','49':'UT','50':'VT','51':'VA','53':'WA','54':'WV','55':'WI','56':'WY'};
const path=geoPath(),states={};
for(const f of feature(us,us.objects.states).features){const ab=FIPS[f.id];if(ab)states[ab]={d:path(f).replace(/(\d+\.\d)\d+/g,'$1')};}
const out={source:'US Census Bureau state boundaries via us-atlas states-albers-10m (ISC license, https://github.com/topojson/us-atlas), drawn with d3-geo; Albers USA, 975x610.',states:Object.fromEntries(Object.keys(states).sort().map(k=>[k,states[k]]))};
fs.writeFileSync('public/us-states.json',JSON.stringify(out));
console.log(Object.keys(states).length,'states');
