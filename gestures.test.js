import test from 'node:test';
import assert from 'node:assert/strict';
import {classifyHand,GestureLatch,ReplayGestureGate} from './gestures.js';

const open=()=>[
  [.5,.9],[.37,.8],[.25,.72],[.17,.6],[.12,.48],
  [.35,.62],[.34,.44],[.33,.3],[.32,.18],
  [.48,.57],[.48,.35],[.48,.2],[.48,.07],
  [.61,.6],[.62,.4],[.63,.27],[.64,.14],
  [.73,.67],[.78,.52],[.81,.41],[.84,.32],
].map(([x,y])=>({x,y,z:0}));
function fist(){
  const p=open();
  for(const [index,x,y] of [[6,.34,.48],[7,.38,.6],[8,.4,.7],[10,.48,.44],[11,.48,.6],[12,.48,.69],[14,.63,.48],[15,.6,.62],[16,.58,.71],[18,.78,.55],[19,.71,.65],[20,.66,.75],[4,.4,.7]])p[index]={x,y,z:0};
  return p;
}
test('open hand, closed fist, and V gesture are distinct',()=>{
  assert.equal(classifyHand(open()).gesture,'open');
  assert.equal(classifyHand(fist()).gesture,'closed');
  const p=fist(),o=open();for(const i of [5,6,7,8,9,10,11,12])p[i]=o[i];
  assert.equal(classifyHand(p).gesture,'replay');
});
test('rotation, translation, scale, and mirrored camera do not change open/closed classification',()=>{
  for(const [factory,expected]of [[open,'open'],[fist,'closed']]){
    for(const angle of [0,Math.PI/2,Math.PI,-Math.PI/3]){
      const c=Math.cos(angle),s=Math.sin(angle);
      for(const mirror of [1,-1]){
        const p=factory().map(({x,y})=>({x:.43+((x-.5)*c-(y-.5)*s)*.65*mirror,y:.55+((x-.5)*s+(y-.5)*c)*.65}));
        assert.equal(classifyHand(p).gesture,expected);
      }
    }
  }
});
function pointing(){const p=fist(),o=open();for(const index of [5,6,7,8])p[index]=o[index];return p;}
test('one raised index finger lights the star while a fist and open palm remain distinct',()=>{
  assert.equal(classifyHand(pointing()).gesture,'point');
  assert.equal(classifyHand(fist()).gesture,'closed');
  assert.equal(classifyHand(open()).gesture,'open');
});
test('thumb position and thumb occlusion do not affect the pointing gesture',()=>{
  for(const thumb of [{x:0,y:0},{x:1,y:1},{x:.32,y:.18},null,{x:NaN,y:NaN}]){
    const p=pointing();p[4]=thumb;assert.equal(classifyHand(p).gesture,'point');
  }
});
test('pointing survives camera mirroring and hand tilt',()=>{
  for(const angle of [-Math.PI/3,-Math.PI/6,0,Math.PI/6,Math.PI/3])for(const mirror of [-1,1]){
    const c=Math.cos(angle),s=Math.sin(angle),p=pointing().map(({x,y})=>({x:.5+((x-.5)*c-(y-.5)*s)*mirror*.7,y:.5+((x-.5)*s+(y-.5)*c)*.7}));
    assert.equal(classifyHand(p).gesture,'point');
  }
});
test('world landmarks keep the gesture stable under foreshortening',()=>{
  const world=pointing().map(({x,y})=>({x:(x-.5)*.2,y:(y-.5)*.2,z:0}));
  const angle=1.22,c=Math.cos(angle),s=Math.sin(angle),tilted=world.map(p=>({x:p.x,y:p.y*c,z:p.y*s}));
  const image=tilted.map(p=>({x:.5+p.x*3,y:.5+p.y*3,z:0}));
  assert.equal(classifyHand(image,tilted).gesture,'point');
  assert.equal(classifyHand(pointing(),Array.from({length:21},()=>({x:0,y:0,z:0}))).gesture,'point');
});
test('a briefly raised finger cannot trigger the star',()=>{
  const latch=new GestureLatch(130,260);
  assert.equal(latch.update('point',0),'neutral');
  assert.equal(latch.update('point',190),'neutral');
  assert.equal(latch.update('neutral',210),'neutral');
  assert.equal(latch.update('point',250),'neutral');
  assert.equal(latch.update('point',450),'neutral');
  assert.equal(latch.update('point',520),'point');
  assert.equal(latch.update('closed',600),'point');
  assert.equal(latch.update('closed',740),'closed');
  assert.equal(latch.update('point',800),'closed');
  assert.equal(latch.update('point',1070),'point');
});
test('bad or collapsed landmarks are rejected',()=>{
  assert.equal(classifyHand(undefined),null);assert.equal(classifyHand([]),null);
  assert.equal(classifyHand(Array.from({length:21},()=>({x:.5,y:.5}))),null);
  const p=open();p[8].x=NaN;assert.equal(classifyHand(p),null);
});
test('gesture latch rejects momentary flicker and resets after hand loss',()=>{
  const latch=new GestureLatch(130);
  assert.equal(latch.update('open',0),'neutral');assert.equal(latch.update('open',140),'open');
  assert.equal(latch.update('closed',170),'open');assert.equal(latch.update('open',200),'open');
  assert.equal(latch.update('closed',300),'open');assert.equal(latch.update('closed',450),'closed');
  assert.equal(latch.update('neutral',480),'closed');latch.reset();assert.equal(latch.current,'neutral');
});
test('V replay requires a hold and does not loop while the gesture remains raised',()=>{
  const gate=new ReplayGestureGate(600,320);
  assert.equal(gate.update('replay',0).fire,false);assert.equal(gate.update('replay',590).fire,false);
  assert.equal(gate.update('replay',610).fire,true);
  for(const now of [900,1500,3000,6800])assert.equal(gate.update('replay',now).fire,false);
  gate.update('open',7000);gate.update('open',7350);
  assert.equal(gate.update('replay',7400).fire,false);assert.equal(gate.update('replay',8050).fire,true);
});
test('intro playback blocks new replay triggers and brief hand loss does not rearm a held V',()=>{
  const gate=new ReplayGestureGate();gate.lock();
  assert.equal(gate.update('replay',0,false).fire,false);
  gate.update(null,200,false);gate.update('replay',350,false);
  assert.equal(gate.update('replay',1000,true).fire,false);
  gate.update('closed',1100,false);gate.update('closed',1500,false);
  assert.equal(gate.update('replay',1600,false).fire,false);
  assert.equal(gate.update('replay',3000,true).fire,false);
  assert.equal(gate.update('replay',3650,true).fire,true);
});
