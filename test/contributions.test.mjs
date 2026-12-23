import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { normalize, parsePublicCalendar, summarize, DAY } from '../scripts/contributions.mjs';

const root=new URL('../',import.meta.url);
const snapshot=JSON.parse(readFileSync(new URL('contributions.json',root),'utf8'));
const dates=Array.from({length:365},(_,i)=>new Date(Date.UTC(2025,0,1)+i*DAY).toISOString().slice(0,10));
const day=(date,count)=>({date,count,level:count?1:0});
const fixture=dates.map((date,i)=>day(date,[0,1,2,3].includes(i)?2:[362,363].includes(i)?3:0));
test('365-day statistics and today grace period',()=>{
  const s=summarize(normalize(fixture,'test'));
  assert.equal(s.total,14); assert.equal(s.active,6); assert.equal(s.longest,4); assert.equal(s.current,2);
  assert.equal(s.busiest.date,dates[362]);
});
test('missing, duplicate and invalid calendar dates fail closed',()=>{
  assert.throws(()=>normalize(fixture.slice(1),'test'));
  assert.throws(()=>normalize([...fixture,fixture[0]],'test'));
  assert.throws(()=>normalize([...fixture.slice(0,-1),day('2025-02-30',1)],'test'));
  assert.throws(()=>normalize([...fixture.slice(0,-1),day(dates.at(-1),-1)],'test'));
});
test('public HTML parser converts actual tooltip count and rejects missing data',()=>{
  const tags=fixture.map((d,i)=>`<td data-date="${d.date}" id="d${i}" data-level="${d.level}" class="ContributionCalendar-day"></td><tool-tip for="d${i}">${d.count||'No'} contributions on a day.</tool-tip>`).join('');
  const cal=parsePublicCalendar(tags);
  assert.equal(summarize(cal).total,14);
  assert.throws(()=>parsePublicCalendar(tags.replace('<tool-tip for="d0">','<tool-tip for="wrong">')));
});
test('all-zero calendar has no busiest day',()=>{
  const s=summarize(normalize(dates.map(date=>day(date,0)),'test'));
  assert.deepEqual(s,{total:0,active:0,longest:0,current:0,busiest:null});
});
test('bundled real calendar has no gaps and all README images exist',()=>{
  const actual=normalize(snapshot.days,snapshot.source,snapshot.fetchedAt);
  assert.equal(actual.days.length,365);
  assert.equal(actual.start,snapshot.start); assert.equal(actual.end,snapshot.end);
  const readme=readFileSync(new URL('README.md',root),'utf8');
  const refs=[...readme.matchAll(/src="(\.\/cards\/[^"]+)"/g)];
  assert.ok(refs.length>=10);
  for(const [,path] of refs) assert.ok(existsSync(new URL(path,root)),path);
});

test('animated SVGs contain CSS animation hooks, but no scripts',()=>{
  const cards=['header','stack','heatmap','activity','quote'];
  for(const card of cards){
    const svg=readFileSync(new URL('cards/'+card+'.svg',root),'utf8');
    assert.ok(svg.includes('@keyframes') && svg.includes('prefers-reduced-motion'));
    assert.ok(!/<script\b/i.test(svg));
  }
  assert.match(readFileSync(new URL('cards/header.svg',root),'utf8'),/class="loader"/);
  assert.match(readFileSync(new URL('cards/heatmap.svg',root),'utf8'),/class="cell"/);
  assert.match(readFileSync(new URL('cards/activity.svg',root),'utf8'),/class="bar"/);
  assert.ok(existsSync(new URL('assets/elon-musk.jpg',root)));
});

test('gold visual theme, portrait and exact provided social links',()=>{
  const q=readFileSync(new URL('cards/quote.svg',root),'utf8');
  assert.match(q,/data:image\/jpeg;base64,/);
  const header=readFileSync(new URL('cards/header.svg',root),'utf8');
  assert.match(header,/#D4AF37/);
  assert.match(header,/svg:hover/);
  const readme=readFileSync(new URL('README.md',root),'utf8');
  for(const [key,href] of Object.entries(JSON.parse(readFileSync(new URL('social-links.json',root),'utf8')))){
    assert.ok(existsSync(new URL('cards/badge-'+key+'.svg',root)));
    if(href) assert.ok(readme.includes(href));
  }
  for(const key of ['github','linkedin']) assert.ok(existsSync(new URL('cards/badge-'+key+'.svg',root)));
  const preview=readFileSync(new URL('PREVIEW.html',root),'utf8');
  assert.match(preview,/img:hover\{transform:scale\(1\.035\)/);
});
