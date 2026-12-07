import {mountTree} from './render.js';
import {classifyHand,GestureLatch,ReplayGestureGate,clamp} from './gestures.js';
import {createPresentation} from './presentation.js';
import {CHRISTMAS_CONFIG} from './christmas-config.js';

const root=document.getElementById('maggie-gesture-demo');
root.querySelector('.dedication').textContent=CHRISTMAS_CONFIG.dedication;
root.querySelector('.christmas-greeting').textContent=CHRISTMAS_CONFIG.greeting;
const tree=mountTree(root);
const stage=root.querySelector('.winter-scene');
const presentation=createPresentation(stage);
const cameraButton=document.getElementById('camera-toggle');
const demoButton=document.getElementById('auto-demo');
const status=document.getElementById('tracking-status');
const sceneStatus=root.querySelector('.scene-status');
const video=root.querySelector('.camera-source video');
const presentationCameraButton=document.getElementById('presentation-camera-stop');
const poseButtons=[...root.querySelectorAll('[data-gesture]')];
const touchButtons=[...root.querySelectorAll('[data-touch]')];
const compact=window.matchMedia('(pointer:coarse)').matches||window.innerWidth<=700||document.body.dataset.layout==='mobile';
const detectionInterval=compact?CHRISTMAS_CONFIG.mobileDetectionInterval:CHRISTMAS_CONFIG.desktopDetectionInterval;
const titles={open:'张开手掌 · 粒子散开',closed:'握紧拳头 · 聚成圣诞树',point:'举起食指 · 星光绽放',neutral:'左右移动手掌 · 轻轻旋转'};
const sources={live:'手势互动',manual:'触摸互动',demo:'自动演示'};
let landmarker=null,preparing=null,stream=null,starting=false,disposed=false,cameraEpoch=0;
let mode='intro',pose='neutral',autoStart=0,lastAutoPhase=-1,lastVideo=-1,lastInference=0,lastSeen=0,lastPulse=-Infinity;
let inferenceErrors=0,lastHud=0,rafId=0;
let manualUntil=0;
const latch=new GestureLatch(130);
const replayGate=new ReplayGestureGate(600,320);

function message(text){if(status.textContent!==text)status.textContent=text;}
function setPose(next,source,{pulse=true}={}){
  const changed=pose!==next||mode!==source;
  pose=next;mode=source;root.dataset.gesture=next;root.dataset.source=source;
  poseButtons.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.gesture===next)));
  touchButtons.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.touch===next)));
  if(next==='open')tree.setInput({spread:1});
  if(next==='closed'||next==='point')tree.setInput({spread:0});
  const now=performance.now();
  if(next==='point'&&pulse&&changed&&now-lastPulse>950){tree.pulse();lastPulse=now;}
  const label=`${sources[source]||''} · ${titles[next]||titles.neutral}`;
  if(sceneStatus.textContent!==label)sceneStatus.textContent=label;
}
function stopAuto(){demoButton.setAttribute('aria-pressed','false');demoButton.textContent='自动演示';if(mode==='demo')mode='idle';}
function resetInput(){pose='neutral';root.dataset.gesture='neutral';tree.setInput({spread:0,x:0,y:0});latch.reset();[...poseButtons,...touchButtons].forEach(b=>b.setAttribute('aria-pressed','false'));}
function updateCameraControls(){
  root.dataset.camera=starting?'starting':stream?'on':'off';
  presentationCameraButton.hidden=!stream&&!starting;
  presentationCameraButton.textContent=starting?'取消开启':'关闭摄像头';
}
function replayOpening(){
  stopAuto();manualUntil=0;resetInput();tree.replayIntro();replayGate.lock();
  mode=stream?'live-intro':'intro';root.dataset.source=stream?'live':'intro';root.dataset.gesture='replay';
  poseButtons.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.gesture==='replay')));
  sceneStatus.textContent='开场动画 · 光束正在绕树盘旋上升';
  message(stream?'摄像头保持开启 · 开场结束后恢复手势互动':'开场播放中 · 光束到达顶部后点亮星芒');
}
function stopCamera({silent=false}={}){
  cameraEpoch++;starting=false;manualUntil=0;
  const oldStream=stream;stream=null;oldStream?.getTracks().forEach(track=>track.stop());
  video.pause();video.srcObject=null;updateCameraControls();replayGate.reset();void presentation.exit();
  cameraButton.textContent=landmarker?'开启摄像头':'重试手势识别';cameraButton.disabled=false;
  lastVideo=-1;lastSeen=0;lastInference=0;inferenceErrors=0;resetInput();
  if(mode==='live-intro')tree.skipIntro();
  if(mode==='live'||mode==='live-intro')mode='idle';
  if(!silent){sceneStatus.textContent='摄像头已关闭 · 可点击下方手势预览';message('摄像头已关闭，视频流已停止');}
}
async function ensureModel(){
  if(landmarker)return landmarker;
  if(preparing)return preparing;
  preparing=(async()=>{
    const {FilesetResolver,HandLandmarker}=await import('./vendor/mediapipe/vision_bundle.mjs');
    const files=await FilesetResolver.forVisionTasks('./vendor/mediapipe/wasm');
    const model=await HandLandmarker.createFromOptions(files,{
      baseOptions:{modelAssetPath:'./vendor/mediapipe/hand_landmarker.task',delegate:'CPU'},
      runningMode:'VIDEO',numHands:1,minHandDetectionConfidence:.6,minHandPresenceConfidence:.6,minTrackingConfidence:.55,
    });
    if(disposed){model.close();throw new Error('PAGE_CLOSED');}
    landmarker=model;root.dataset.model='ready';return model;
  })();
  try{return await preparing;}catch(error){root.dataset.model='failed';throw error;}finally{preparing=null;}
}
function friendlyError(error){
  if(error.name==='NotAllowedError'||error.name==='SecurityError')return '未获摄像头权限，请在地址栏允许摄像头；也可先播放自动演示';
  if(error.name==='NotFoundError'||error.name==='DevicesNotFoundError')return '未找到摄像头，连接设备后可重试；也可先播放自动演示';
  if(error.name==='NotReadableError'||error.name==='TrackStartError')return '摄像头可能被其他程序占用，请关闭占用程序后重试';
  if(error.name==='OverconstrainedError')return '摄像头不支持当前画面设置，请更换摄像头后重试';
  if(!navigator.mediaDevices?.getUserMedia||!window.isSecureContext)return '请通过 HTTPS 在线网址打开，或使用下方触摸按钮';
  if(root.dataset.model==='failed')return '手势识别资源加载失败，请检查网络后重试；触摸操作仍然可用';
  return '摄像头或识别准备失败，可点击重试；自动演示仍然可用';
}
async function startCamera(){
  stopAuto();tree.skipIntro();resetInput();mode='idle';
  const token=++cameraEpoch;starting=true;cameraButton.disabled=false;cameraButton.textContent='取消开启';
  updateCameraControls();void presentation.enter();
  message('请在浏览器中允许摄像头 · 不需要麦克风');
  sceneStatus.textContent='等待摄像头授权…';
  let acquired=null;
  try{
    if(!navigator.mediaDevices?.getUserMedia||!window.isSecureContext)throw new Error('CAMERA_CONTEXT_UNAVAILABLE');
    acquired=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user',width:{ideal:compact?480:640},height:{ideal:compact?360:480},frameRate:{ideal:compact?20:24,max:30}}});
    if(token!==cameraEpoch||disposed){acquired.getTracks().forEach(t=>t.stop());return;}
    stream=acquired;video.srcObject=stream;message('摄像头已连接，正在准备识别…');
    await ensureModel();
    if(token!==cameraEpoch||disposed)return;
    await video.play();
    if(token!==cameraEpoch||disposed)return;
    starting=false;lastSeen=performance.now();cameraButton.textContent='关闭摄像头';updateCameraControls();
    replayOpening();
    stream.getVideoTracks().forEach(track=>track.addEventListener('ended',()=>{if(stream===acquired)stopCamera();},{once:true}));
  }catch(error){
    acquired?.getTracks().forEach(track=>track.stop());
    if(token!==cameraEpoch||disposed)return;
    stopCamera({silent:true});mode='idle';message(friendlyError(error));sceneStatus.textContent='摄像头未开启 · 可先试用自动演示';
    console.warn('Camera start unavailable:',error.name,error.message);
  }
}
cameraButton.addEventListener('click',()=>{if(stream||starting)stopCamera();else startCamera();});
presentationCameraButton.addEventListener('click',()=>stopCamera());
document.getElementById('enter-presentation').addEventListener('click',()=>void presentation.enter());
document.getElementById('exit-presentation').addEventListener('click',()=>void presentation.exit());
demoButton.addEventListener('click',()=>{
  if(mode==='demo'){stopAuto();resetInput();sceneStatus.textContent='演示已暂停 · 可选择手势或开启摄像头';message('尚未开启摄像头');return;}
  stopCamera({silent:true});tree.skipIntro();autoStart=performance.now();lastAutoPhase=-1;mode='demo';
  demoButton.setAttribute('aria-pressed','true');demoButton.textContent='停止演示';message('自动演示中 · 未使用摄像头');
});
function applyTouch(gesture){
  if(gesture==='replay'){replayOpening();return;}
  if(starting)stopCamera({silent:true});
  stopAuto();tree.skipIntro();manualUntil=performance.now()+CHRISTMAS_CONFIG.touchOverrideDuration;
  setPose(gesture,stream?'live':'manual');
  message(stream?'触摸操作中 · 稍后恢复手势识别':'触摸操作 · 无需摄像头');
}
poseButtons.forEach(button=>button.addEventListener('click',()=>applyTouch(button.dataset.gesture)));
touchButtons.forEach(button=>button.addEventListener('click',()=>applyTouch(button.dataset.touch)));
document.getElementById('replay-intro').addEventListener('click',replayOpening);
document.getElementById('presentation-replay').addEventListener('click',replayOpening);
function detect(now){
  if((mode!=='live'&&mode!=='live-intro')||!stream||!landmarker||starting||now<manualUntil||document.hidden||video.readyState<2||video.currentTime===lastVideo||now-lastInference<detectionInterval)return;
  lastInference=now;lastVideo=video.currentTime;
  try{
    const result=landmarker.detectForVideo(video,now);inferenceErrors=0;
    const points=result.landmarks?.[0],hand=classifyHand(points,result.worldLandmarks?.[0]);
    const opening=mode==='live-intro';
    const replay=replayGate.update(hand?.gesture,now,!opening);
    if(opening){if(hand)lastSeen=now;return;}
    if(!hand){
      if(now-lastSeen>500){resetInput();sceneStatus.textContent='手掌离开画面 · 圣诞树正在归位';root.dataset.gesture='no-hand';message('未检测到手掌 · 请让整只手出现在预览画面中');}
      return;
    }
    lastSeen=now;
    if(replay.fire){replayOpening();return;}
    if(hand.gesture==='replay'){
      sceneStatus.textContent=replay.armed?'V 手势已识别 · 保持片刻重播开场':'收回 V 手势后，可再次重播开场';
      message(replay.armed?'V 手势保持约 0.6 秒 · 重播光束开场':'请先收回 V 手势，再次举起即可重播');
      root.dataset.gesture='replay-pending';return;
    }
    tree.setInput({x:hand.x,y:hand.y});
    const stable=latch.update(hand.gesture,now);setPose(stable,'live');
    const pointPending=hand.gesture==='point'&&stable!=='point';
    if(pointPending)sceneStatus.textContent='已识别到食指 · 保持片刻，即可点亮星光';
    if(now-lastHud>350){message(pointPending?'食指已识别 · 保持约 0.3 秒':('正在追踪手掌 · '+(titles[stable]||titles.neutral)));lastHud=now;}
  }catch(error){
    if(++inferenceErrors>=6){stopCamera({silent:true});message('手势识别中断，请重新开启摄像头；也可使用自动演示');sceneStatus.textContent='识别已停止';console.warn('Hand tracking stopped:',error.message);}
  }
}
let dragging=false,lastDragX=0,dragX=0;
stage.addEventListener('pointerdown',event=>{
  if(event.button!==0||event.target.closest('button')||starting)return;
  stopAuto();tree.skipIntro();manualUntil=performance.now()+CHRISTMAS_CONFIG.touchOverrideDuration;
  dragging=true;lastDragX=event.clientX;stage.setPointerCapture(event.pointerId);mode=stream?'live':'manual';message('左右滑动，旋转圣诞树');
});
stage.addEventListener('pointermove',event=>{if(dragging){manualUntil=performance.now()+CHRISTMAS_CONFIG.touchOverrideDuration;dragX=clamp(dragX+(event.clientX-lastDragX)/Math.max(150,stage.clientWidth*.45));lastDragX=event.clientX;tree.setInput({x:dragX});}});
function endDrag(){dragging=false;manualUntil=performance.now()+CHRISTMAS_CONFIG.touchOverrideDuration;}
stage.addEventListener('pointerup',endDrag);stage.addEventListener('pointercancel',endDrag);
function frame(now){
  if(disposed)return;
  if((mode==='intro'||mode==='live-intro')&&!tree.isIntroPlaying()){
    const live=mode==='live-intro'&&Boolean(stream);mode=live?'live':'idle';resetInput();
    sceneStatus.textContent=live?'开场已完成 · 手势互动已恢复':'星光已点亮 · 开启摄像头，让圣诞树回应你';
    message(live?'手势互动中 · V 手势保持约 0.6 秒可重播开场':'开场已完成 · 开启摄像头将进入全屏，并再次播放开场');
  }
  if(mode==='demo'){
    const elapsed=(now-autoStart)/1000,phase=Math.floor(elapsed/3.6)%4;
    if(phase!==lastAutoPhase){setPose(['closed','open','closed','point'][phase],'demo');lastAutoPhase=phase;}
    tree.setInput({x:Math.sin(elapsed*.6)*.55,y:Math.sin(elapsed*.4)*.3});
  }
  detect(now);rafId=requestAnimationFrame(frame);
}
rafId=requestAnimationFrame(frame);
cameraButton.disabled=false;cameraButton.textContent='开启摄像头';
window.addEventListener('pagehide',()=>{disposed=true;stopCamera({silent:true});presentation.dispose();cancelAnimationFrame(rafId);landmarker?.close();},{once:true});
window.addEventListener('pageshow',event=>{if(event.persisted)window.location.reload();});
