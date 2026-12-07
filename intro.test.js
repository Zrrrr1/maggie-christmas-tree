import test from 'node:test';
import assert from 'node:assert/strict';
import {introFrame,beamPoint,INTRO_DURATION} from './intro.js';

test('opening reveals the tree from the ground up, then finishes and fades',()=>{
  assert.equal(introFrame(-1).progress,0);
  let previous=0;
  for(let age=0;age<=INTRO_DURATION;age+=.05){const frame=introFrame(age);assert.ok(frame.progress>=previous);assert.ok(frame.reveal>=frame.progress);previous=frame.progress;}
  const end=introFrame(INTRO_DURATION+.1);
  assert.equal(end.progress,1);assert.equal(end.reveal,1);assert.equal(end.beamAlpha,0);assert.equal(end.complete,true);
  assert.equal(introFrame(2.5).complete,false);
});
test('the beam winds around the tree while rising and narrowing to the star',()=>{
  let previous=-1;
  const quadrants=new Set();
  for(let i=0;i<=100;i++){
    const p=beamPoint(i/100);assert.ok(p.y>=previous);previous=p.y;
    assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.z));
    quadrants.add(`${Math.sign(p.x)},${Math.sign(p.z)}`);
  }
  assert.equal(quadrants.size,4);
  const bottom=beamPoint(0),top=beamPoint(1);
  assert.ok(Math.hypot(bottom.x,bottom.z)>3.9);assert.ok(Math.hypot(top.x,top.z)<.05);assert.ok(Math.abs(top.y-8.85)<1e-8);
});
test('reduced motion reveals the tree without the orbiting beam',()=>{
  assert.equal(introFrame(.3,true).beamAlpha,0);assert.equal(introFrame(.8,true).complete,true);
});
