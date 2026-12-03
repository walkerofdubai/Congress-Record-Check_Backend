import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const app=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
const formula=fs.readFileSync(new URL('../public/integrity.js',import.meta.url),'utf8');
const scoreLog=JSON.parse(fs.readFileSync(new URL('../public/score-log.json',import.meta.url),'utf8'));
const migration=JSON.parse(fs.readFileSync(new URL('../public/score-presentation-log.json',import.meta.url),'utf8'));

test('profiles open on the Overview and a tab for each of the six scores; old links land on the tab that holds their content',()=>{
  assert.match(app,/const TABS=\[\['overview','Overview'\],\['ideology','Ideology'\],\['word','Trustworthy'\],\['showsup','Effectiveness'\],\['unbought','Big Money Independence'\],\['aboveboard','Ethics Record'\],\['peoplefirst','Working Families First'\]\]/);
  for(const [old,now] of [['effectiveness','showsup'],['promises','word'],['ethics','aboveboard'],['finance','unbought'],['legislation','showsup'],['match','ideology'],['pvp','peoplefirst'],['integrity','overview']])
    assert.match(app,new RegExp(`\\b${old}:\\['${now}'`),`${old} → ${now}`);
  assert.match(app,/function reportCard\(s,links\)\{return sixTiles\(s,links\);\}/);
  assert.doesNotMatch(app,/\$\{gradeTile\('Promises delivered'/);
  assert.doesNotMatch(app,/\$\{gradeTile\('Ethics'/);
});

test('Integrity view contains component sections and explicit unavailable-data language',()=>{
  for(const id of ['integrity-honesty','integrity-personal-finances','integrity-fundraising','integrity-legal','integrity-method','integrity-history'])assert.ok(app.includes(`id="${id}"`),`${id} exists`);
  assert.match(app,/Missing data is never treated as zero misconduct/);
  assert.match(formula,/Needs two complete components/);
  assert.match(formula,/Sourced Legal Trouble review is missing/);
  assert.match(app,/Selected conduit collection is partial; total remains unknown/);
});

test('historical published grade values are read from their stored percentages, never recomputed',()=>{
  const existing=scoreLog.entries.find(e=>Object.values(e.scores||{}).some(v=>v?.promises?.pct!=null&&v?.ethics?.pct!=null));
  assert.ok(existing,'historical Promise and Ethics values exist');
  assert.match(app,/v\.promises\?\.pct\?\?null/);
  assert.match(app,/v\.ethics\?\.pct\?\?null/);
  assert.match(app,/not recalculated or averaged into Integrity/);
});

test('presentation migration is dated separately from monthly comparison data',()=>{
  assert.equal(migration.entries[0].date,'2026-11-02');
  assert.match(migration.entries[0].note,/No historical values or scoring formulas were recalculated/);
  assert.match(migration.entries[0].note,/monthly comparison log continues separately/);
});
