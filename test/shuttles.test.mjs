import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {readTimetable} from '../tools/shuttles.mjs';
import {nextTrips,sameBothWays,toMinutes,daysText} from 'campus-map-engine/src/timetable.js';
import {campusClock} from 'campus-map-engine/src/daylight.js';

const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url)));
const tt=read('../campuses/iisc/shuttles.json'), data=read('../campuses/iisc/campus.json');
const line=id=>tt.lines.find(l=>l.id===id);

test('every published trip is in the file, exactly as in IISc\'s PDF',()=>{
  const pdf=readTimetable();
  assert.deepEqual(Object.keys(pdf).sort(),tt.lines.map(l=>l.id).sort());
  for(const l of tt.lines) { assert.deepEqual(l.out,pdf[l.id].out); assert.deepEqual(l.back,pdf[l.id].back); assert.deepEqual(l.breaks,pdf[l.id].breaks); }
  assert.deepEqual(line('red').breaks,[['09:55','10:10'],['12:25','12:55'],['16:10','16:25']]);
  assert.deepEqual(line('green').breaks,[['10:00','10:15'],['12:30','13:00'],['16:15','16:30']]);
  assert.deepEqual(line('yellow').breaks,[['10:10','10:25'],['12:20','12:50'],['16:20','16:35']]);
  // the Blue Line as read off the board at Maramma Circle (photo, October 2025)
  const board='8.00 8.20 8.40 9.00 9.20 9.40 10.10 10.30 10.50 11.10 11.30 11.50 12.10 12.55 1.15 1.35 1.55 2.15 2.35 2.55 3.15 3.35 3.55 4.25 4.45 5.05 5.25 5.45 6.05 6.25'.split(' ')
    .map(t=>{const [h,m]=t.split('.');return `${String(+h<8?+h+12:+h).padStart(2,'0')}:${m}`;});
  for(const way of ['out','back']) assert.deepEqual(line('blue')[way].map(t=>t[0]),board);
});
test('trips run forward through the day, and take 10 to 15 minutes',()=>{
  for(const l of tt.lines) for(const way of [l.out,l.back]) way.forEach(([a,b],i)=>{
    const took=toMinutes(b)-toMinutes(a); assert.ok(took>=10&&took<=15,`${l.id} ${a}`);
    if(i) assert.ok(toMinutes(a)>=toMinutes(way[i-1][1]),`${l.id} ${a}`);
  });
});
test('no shuttle is on the road during a break',()=>{
  for(const l of tt.lines) for(const [from,to] of l.breaks) for(const [a,b] of [...l.out,...l.back])
    assert.ok(toMinutes(b)<=toMinutes(from)||toMinutes(a)>=toMinutes(to),`${l.id} ${a} in ${from} to ${to}`);
});
test('every stop is a place on the map',()=>{
  const ids=new Set([...data.buildings,...data.pois,...data.areas].map(e=>e.id));
  for(const l of tt.lines) for(const s of l.stops) if(s.id) assert.ok(ids.has(s.id),`${l.id}: ${s.name}`);
  assert.deepEqual(tt.lines.flatMap(l=>l.stops).filter(s=>!s.id).map(s=>s.name),['Underpass (near SID)']);
});
test('what leaves next: in service, in a break, after the last trip and on a Sunday',()=>{
  const at=(day,hm)=>nextTrips(tt,line('red'),{day,minutes:toMinutes(hm)});
  assert.deepEqual([at(2,'14:16').out[0],at(2,'14:16').when],['14:35','']);
  assert.equal(at(2,'14:15').out[0],'14:15');
  assert.equal(at(2,'12:30').out[0],'12:55');
  assert.deepEqual([at(2,'18:26').out[0],at(2,'18:26').when],['08:00','tomorrow']);
  assert.deepEqual([at(6,'19:00').out[0],at(6,'19:00').when],['08:00','Monday']);
  assert.deepEqual([at(0,'10:00').out[0],at(0,'10:00').when],['08:00','tomorrow']);
  const y=nextTrips(tt,line('yellow'),{day:3,minutes:toMinutes('18:25')});
  assert.deepEqual([y.out,y.back],[[],['18:35']]);
  assert.equal(sameBothWays(line('red')),true); assert.equal(sameBothWays(line('yellow')),false);
  assert.equal(daysText(tt.days),'Monday to Saturday');
  const c=campusClock({timezone:'Asia/Kolkata'}), d=new Date('2026-12-26T20:00:00Z');   // Sunday 1:30 am there
  assert.deepEqual([c.weekday(d),c.wallMinutes(d)],[0,90]);
});
