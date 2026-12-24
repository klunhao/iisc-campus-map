// Jumps and tricks (the engine's src/walk/jumps.js): the rules, played without a browser.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createJumps,TRICKS} from 'campus-map-engine/src/walk/jumps.js';

const DT=1/60;
function play(ride,speed,{trickAt=-1,side=0,dt=DT,seconds=3}={}){
  const J=createJumps(),names=[];let top=0,under=0,groundAt=null,trickAtLanding=null;
  J.jump();
  for(let t=0;t<seconds;t+=dt){
    if(trickAt>=0&&t>=trickAt&&t<trickAt+dt){J.trick(true);J.trick(false);}
    const was=J.state.air>0,s=J.step(dt,{ride,speed,side});
    top=Math.max(top,s.air);under=Math.min(under,s.air);
    const n=J.took();if(n)names.push(n);
    if(was&&s.air===0&&groundAt===null){groundAt=t;trickAtLanding=s.trick;}
  }
  return {top,under,groundAt,names,trickAtLanding,J};
}
test('a jump goes up, comes down once and ends still',()=>{
  for(const ride of ['walk','cycle','skate'])for(const speed of [0,3,8.5])for(const dt of [1/120,1/60,1/20,1/10]){
    const r=play(ride,speed,{dt});
    assert.ok(r.top>0.35&&r.top<1.05,`${ride} at ${speed}: ${r.top} m`);
    assert.ok(r.under>=0,'never under the ground');
    assert.ok(r.groundAt>0.3&&r.groundAt<1.1,`${ride} at ${speed}: back after ${r.groundAt} s`);
    assert.equal(r.J.busy,false);
  }
});
test('a trick is over before the wheels are down, whenever it is asked for',()=>{
  for(const ride of ['cycle','skate'])for(const speed of [0,4,8.5])for(let at=0;at<1;at+=0.04){
    const r=play(ride,speed,{trickAt:at});
    assert.equal(r.trickAtLanding,null);assert.ok(r.names.length<=1);
    const {J}=play(ride,speed,{trickAt:at,seconds:0});assert.ok(J);
  }
  assert.deepEqual(play('walk',3,{trickAt:0.2}).names,[]);
});
test('steering in the air makes it a full turn; otherwise the ride\'s tricks take turns',()=>{
  assert.deepEqual(play('cycle',5,{trickAt:0.2,side:1}).names,['360']);
  const J=createJumps(),seen=[];
  for(let i=0;i<TRICKS.cycle.length;i++){J.jump();for(let t=0;t<2;t+=DT){if(Math.abs(t-0.2)<DT/2){J.trick(true);J.trick(false);}J.step(DT,{ride:'cycle',speed:5});const n=J.took();if(n)seen.push(n);}}
  assert.deepEqual(seen,TRICKS.cycle);
});
test('a wheelie lasts while the button is held and the wheels roll',()=>{
  const J=createJumps(),run=(s,speed)=>{for(let t=0;t<s;t+=DT)J.step(DT,{ride:'cycle',speed});return J.state.wheel;};
  J.trick(true);assert.ok(run(1,5)>0.9);assert.equal(run(1.5,0),0);assert.ok(run(1,5)>0.9);J.trick(false);assert.equal(run(1.5,5),0);
  J.trick(true);J.step(DT,{ride:'walk',speed:5});assert.equal(J.state.wheel,0);
});
