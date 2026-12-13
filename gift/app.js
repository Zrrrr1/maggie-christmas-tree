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

  presentationCameraButton.textContent=starting?'取消开启':stream?'关闭摄像头':'开启摄像头';
}
function replayOpening(){
  stopAuto();manualUntil=0;resetInput();tree.replayIntro();replayGate.lock();
  mode=stream?'live-intro':'intro';root.dataset.source=stream?'live':'intro';root.dataset.gesture='replay';
  poseButtons.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.gesture==='replay')));
  sceneStatus.textContent='开场动画 · 光束正在绕树盘旋上升';
  message(stream?'摄像头保持开启 · 开场结束后恢复手势互动':'开场播放中 · 光束到达顶部后点亮星芒');
}
function stopCamera({silent=false,keepView=false}={}){
  cameraEpoch++;starting=false;manualUntil=0;
  const oldStream=stream;stream=null;oldStream?.getTracks().forEach(track=>track.stop());
  video.pause();video.srcObject=null;updateCameraControls();replayGate.reset();if(!keepView)void presentation.exit();
  cameraButton.textContent='开启摄像头';cameraButton.disabled=false;
  lastVideo=-1;lastSeen=0;lastInference=0;inferenceErrors=0;resetInput();
  if(mode==='live-intro')tree.skipIntro();
  if(mode==='live'||mode==='live-intro')mode='idle';
  if(!silent){sceneStatus.textContent='摄像头已关闭 · 可点击下方手势预览';message('摄像头已关闭，视频流已停止');}
}
const urls=new Map();
function resource(path){
  const name=path.split('/').pop();
  const data=document.getElementById('embedded-'+name);
  if(!data)return path;
  if(!urls.has(name)){
    const encoded=data.textContent;
    const bytes=new Uint8Array(encoded.length/4*3-(encoded.endsWith('==')?2:encoded.endsWith('=')?1:0));
    for(let j=0,k=0;j<encoded.length;j+=65536){
      const raw=atob(encoded.slice(j,j+65536));
      for(let i=0;i<raw.length;i++)bytes[k++]=raw.charCodeAt(i);
    }
    const type=name.endsWith('.wasm')?'application/wasm':name.endsWith('.task')?'application/octet-stream':'text/javascript';
    urls.set(name,URL.createObjectURL(new Blob([bytes],{type})));
    data.textContent='';
  }
  return urls.get(name);
}
async function ensureModel(){
  if(landmarker)return landmarker;
  if(preparing)return preparing;
  preparing=(async()=>{
    const {FilesetResolver,HandLandmarker}=await import(resource('./vendor/mediapipe/vision_bundle.mjs'));
    const files=await FilesetResolver.forVisionTasks('./vendor/mediapipe/wasm');
    files.wasmLoaderPath=resource(files.wasmLoaderPath);
    files.wasmBinaryPath=resource(files.wasmBinaryPath);
    const model=await HandLandmarker.createFromOptions(files,{
      baseOptions:{modelAssetPath:resource('./vendor/mediapipe/hand_landmarker.task'),delegate:'CPU'},
      runningMode:'VIDEO',numHands:1,minHandDetectionConfidence:.6,minHandPresenceConfidence:.6,minTrackingConfidence:.55,
    });
    if(disposed){model.close();throw new Error('PAGE_CLOSED');}
    landmarker=model;root.dataset.model='ready';return model;
  })();
  try{return await preparing;}catch(error){root.dataset.model='failed';throw error;}finally{preparing=null;}
}
function friendlyError(error){
  if(!navigator.mediaDevices?.getUserMedia||!window.isSecureContext||location.protocol==='content:')return '此打开方式无法使用摄像头，请用浏览器打开 HTTPS 版本。仍可触摸互动。';
  if(error.name==='NotAllowedError'&&location.protocol==='file:')return '未获授权。请检查浏览器的相机权限。若本地文件无法授权，请使用 HTTPS 版本。';
  if(error.name==='NotAllowedError'||error.name==='SecurityError')return '未获摄像头权限，请在地址栏允许摄像头；也可先播放自动演示';
  if(error.name==='NotFoundError'||error.name==='DevicesNotFoundError')return '未找到摄像头，连接设备后可重试；也可先播放自动演示';
  if(error.name==='NotReadableError'||error.name==='TrackStartError')return '摄像头可能被其他程序占用，请关闭占用程序后重试';
  if(error.name==='OverconstrainedError')return '摄像头不支持当前画面设置，请更换摄像头后重试';
  if(!navigator.mediaDevices?.getUserMedia||!window.isSecureContext)return '当前浏览器未开放摄像头，请用系统浏览器打开 HTTPS 页面，或使用触摸互动';
  if(root.dataset.model==='failed')return '手势识别资源加载失败，请检查网络后重试；触摸操作仍然可用';
  return '摄像头或识别准备失败，可点击重试；自动演示仍然可用';
}
async function withDeadline(promise,ms){
  let timer;
  try{return await Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('TIMEOUT')),ms)})]);}
  finally{clearTimeout(timer)}
}
async function startCamera(){
  stopAuto();tree.skipIntro();resetInput();mode='idle';
  const token=++cameraEpoch;starting=true;cameraButton.disabled=false;cameraButton.textContent='取消开启';
  updateCameraControls();
  delete root.dataset.cameraError;
  let phase='permission';
  message('请在浏览器中允许摄像头 · 不需要麦克风');
  sceneStatus.textContent='等待摄像头授权…';
  let acquired=null;
  try{
    if(!navigator.mediaDevices?.getUserMedia||!window.isSecureContext)throw new Error('CAMERA_CONTEXT_UNAVAILABLE');
    try{
      acquired=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'user'},width:{ideal:compact?480:640},height:{ideal:compact?360:480},frameRate:{ideal:20}}});
    }catch(e){
      if(token!==cameraEpoch||disposed||!['OverconstrainedError','NotFoundError','AbortError'].includes(e.name))throw e;
      acquired=await navigator.mediaDevices.getUserMedia({audio:false,video:true});
    }
    if(token!==cameraEpoch||disposed){acquired.getTracks().forEach(t=>t.stop());return;}
    phase='video';
    stream=acquired;video.muted=true;video.playsInline=true;video.srcObject=stream;
    message('摄像头已连接，正在等待画面…');
    await withDeadline(video.play(),12000);
    if(token!==cameraEpoch||disposed)return;
    phase='model';
    message('正在加载手势识别，请稍候…');
    await withDeadline(ensureModel(),45000);
    if(token!==cameraEpoch||disposed)return;
    phase='video';
    const deadline=performance.now()+10000;
    while(video.readyState<2||!video.videoWidth||!video.videoHeight||acquired.getVideoTracks()[0]?.muted){
      if(token!==cameraEpoch||disposed)return;
      if(!acquired.active||performance.now()>deadline)throw new Error('NO_VIDEO');
      await new Promise(resolve=>setTimeout(resolve,70));
    }
    if(!acquired.active)throw new Error('NO_VIDEO');
    phase='inference';
    lastInference=performance.now();
    landmarker.detectForVideo(video,lastInference);
    if(!presentation.isActive())presentation.fitWindow();
    starting=false;lastSeen=performance.now();cameraButton.textContent='关闭摄像头';updateCameraControls();
    replayOpening();
    stream.getVideoTracks().forEach(track=>track.addEventListener('ended',()=>{if(stream===acquired)stopCamera();},{once:true}));
  }catch(error){
    acquired?.getTracks().forEach(track=>track.stop());
    if(token!==cameraEpoch||disposed)return;
    stopCamera({silent:true,keepView:true});mode='idle';
    root.dataset.cameraError=phase+'-'+error.name;
    const detail=phase==='permission'?friendlyError(error):phase==='video'||error.message==='NO_VIDEO'?'没有收到摄像头画面，请关闭其他相机应用后重试。':'手势识别未能启动，请关闭其他标签页后重试。';
    message(detail);sceneStatus.textContent=detail;
    console.warn('Camera start unavailable:',error.name,error.message);
  }
}
function toggleCamera(){
  if(stream||starting)stopCamera({keepView:starting});else void startCamera();
}
cameraButton.addEventListener('click',toggleCamera);
presentationCameraButton.addEventListener('click',toggleCamera);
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
  if(document.querySelector("#letter").open)return;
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
  if(event.target.closest('dialog')||event.button!==0||event.target.closest('button')||starting)return;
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

const music=document.querySelector('#music');
const toggle=document.querySelector('#music-toggle');
music.volume=.38;
let muted=false;
function musicState(){
  toggle.textContent=music.paused?'♫ 音乐':'Ⅱ 暂停';
  toggle.setAttribute('aria-pressed',String(!music.paused));
  toggle.setAttribute('aria-label',music.paused?'播放背景音乐':'暂停背景音乐');
}
async function playMusic(){
  try{await music.play()}catch(error){
    if(error.name!=='AbortError')toggle.textContent='♫ 重试';
  }
}
music.addEventListener('playing',musicState);
music.addEventListener('pause',musicState);
musicState();
toggle.onclick=()=>{
  muted=!music.paused;
  if(muted)music.pause();else void playMusic();
};
function firstInteraction(e){
  if(e.target.closest('.mail, #letter')||toggle.contains(e.target)||muted||!music.paused)return;
  void playMusic();
}
document.addEventListener('click',firstInteraction,true);
stage.addEventListener('pointerup',e=>{if(!e.target.closest('button'))firstInteraction(e)});
window.addEventListener('pagehide',()=>music.pause());
const orientation=window.screen.orientation;
let requested=false;
function syncOrientation(){
  if(!compact||!orientation?.lock)return;
  if(document.fullscreenElement===stage){
    requested=true;
    orientation.lock('portrait').catch(()=>{requested=false});
  }else if(requested){
    requested=false;
    try{orientation.unlock()}catch{}
  }
}
document.addEventListener('fullscreenchange',syncOrientation);

const letter=document.querySelector('#letter');
const flip=letter.querySelector('#flip');
const choices=letter.querySelector('nav');
const prints=[...letter.querySelectorAll('.print img')];
const cardMessages=[...letter.querySelectorAll('[data-card-message]')];
const cardMusic=letter.querySelector('#card-music');
const cardMusicToggle=letter.querySelector('#card-music-toggle');
const cardTracks=['./music/meadow.mp3','./music/river.mp3','./music/starlight.mp3'];
let cardMuted=false;
let resumeSceneMusic=false;
let activeTrack=-1;

function updateCardMusicButton(){
  const playing=!cardMusic.paused&&!cardMusic.ended;
  cardMusicToggle.textContent=playing?'Ⅱ 暂停贺卡音乐':'♫ 播放贺卡音乐';
  cardMusicToggle.setAttribute('aria-pressed',String(playing));
}
function playCardMusic(){
  void cardMusic.play().catch(updateCardMusicButton);
}
for(const event of ['play','pause','ended','error']){
  cardMusic.addEventListener(event,updateCardMusicButton);
}
cardMusicToggle.onclick=()=>{
  cardMuted=!cardMusic.paused&&!cardMusic.ended;
  if(cardMuted)cardMusic.pause();
  else playCardMusic();
};
letter.addEventListener('close',()=>{
  cardMusic.pause();
  if(resumeSceneMusic&&!muted&&!disposed&&!letter.open)void playMusic();
  resumeSceneMusic=false;
});
window.addEventListener('pagehide',()=>cardMusic.pause());
let lastPrint=-1;
function selectPrint(i){
  if(activeTrack!==i){
    activeTrack=i;
    cardMusic.src=cardTracks[i];
    updateCardMusicButton();
    if(!cardMuted)playCardMusic();
  }
  lastPrint=i;
  prints.forEach((img,j)=>{
    img.hidden=i!==j;
    cardMessages[j].hidden=i!==j;
    choices.children[j].setAttribute('aria-pressed',String(i===j));
  });
}
for(const button of document.querySelectorAll('.mail')){
  button.onclick=()=>{
    resumeSceneMusic=!music.paused;
    music.pause();
    cardMuted=muted;
    activeTrack=-1;
    cardMusicToggle.hidden=true;
    letter.classList.remove('unfold');
    choices.hidden=true;
    letter.querySelector('#prompt').hidden=false;
    flip.disabled=false;
    letter.showModal();
    flip.focus();
  };
}
flip.onclick=()=>{
  const pool=[0,1,2].filter(i=>i!==lastPrint);
  selectPrint(pool[Math.floor(Math.random()*pool.length)]);
  flip.disabled=true;
  letter.classList.add('unfold');
  choices.hidden=false;
  cardMusicToggle.hidden=false;
  letter.querySelector('#prompt').hidden=true;
  choices.children[lastPrint].focus({preventScroll:true});
};
[...choices.children].forEach((button,i)=>button.onclick=()=>selectPrint(i));
letter.querySelector('#dismiss').onclick=()=>letter.close();
letter.addEventListener('click',event=>{if(event.target===letter)letter.close()});
letter.addEventListener('keydown',event=>event.stopPropagation());
