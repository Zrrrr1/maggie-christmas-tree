import test from 'node:test';
import assert from 'node:assert/strict';
import {createPresentation} from './presentation.js';

function surface(){
  const classes=()=>{const values=new Set();return{toggle(key,on){if(on)values.add(key);else values.delete(key);},contains:key=>values.has(key)};};
  const listeners=new Map();
  const doc={body:{classList:classes()},fullscreenElement:null,
    addEventListener(name,listener){listeners.set(name,listener);},removeEventListener(name){listeners.delete(name);},
    async exitFullscreen(){doc.fullscreenElement=null;listeners.get('fullscreenchange')?.();},
  };
  const stage={classList:classes(),dataset:{}};
  return {doc,stage,emit:(name,event)=>listeners.get(name)?.(event)};
}
test('fullscreen is requested synchronously during the start click and exits cleanly',async()=>{
  const {doc,stage,emit}=surface(),order=[];
  stage.requestFullscreen=()=>{order.push('fullscreen');doc.fullscreenElement=stage;emit('fullscreenchange');return Promise.resolve();};
  const presentation=createPresentation(stage,doc),pending=presentation.enter();order.push('camera-permission-await');
  assert.deepEqual(order,['fullscreen','camera-permission-await']);assert.equal(await pending,true);
  assert.equal(stage.dataset.fullscreen,'native');assert.equal(doc.body.classList.contains('is-presenting'),true);
  await presentation.exit();assert.equal(presentation.isActive(),false);assert.equal(stage.dataset.fullscreen,'off');presentation.dispose();
});
test('a browser fullscreen rejection keeps the scene filling the window, and Escape leaves it',async()=>{
  const {doc,stage,emit}=surface();stage.requestFullscreen=()=>Promise.reject(new Error('not allowed'));
  const presentation=createPresentation(stage,doc);
  assert.equal(await presentation.enter(),false);assert.equal(stage.dataset.fullscreen,'window');
  emit('keydown',{key:'Escape'});assert.equal(presentation.isActive(),false);assert.equal(stage.dataset.fullscreen,'off');presentation.dispose();
});
test('a canceled camera start cannot leave a late fullscreen request stuck on screen',async()=>{
  const {doc,stage}=surface();let resolve;
  stage.requestFullscreen=()=>new Promise(done=>{resolve=()=>{doc.fullscreenElement=stage;done();};});
  const presentation=createPresentation(stage,doc),pending=presentation.enter();await presentation.exit();resolve();await pending;
  assert.equal(doc.fullscreenElement,null);assert.equal(presentation.isActive(),false);assert.equal(stage.dataset.fullscreen,'off');presentation.dispose();
});
test('browser initiated fullscreen exit restores normal page presentation',async()=>{
  const {doc,stage,emit}=surface();stage.requestFullscreen=()=>{doc.fullscreenElement=stage;emit('fullscreenchange');return Promise.resolve();};
  const presentation=createPresentation(stage,doc);await presentation.enter();doc.fullscreenElement=null;emit('fullscreenchange');
  assert.equal(presentation.isActive(),false);assert.equal(doc.body.classList.contains('is-presenting'),false);presentation.dispose();
});
