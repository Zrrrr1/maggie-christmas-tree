import {introFrame,beamPoint,INTRO_DURATION} from './intro.js';
import {CHRISTMAS_CONFIG} from './christmas-config.js';

export function mountTree(root) {
  const stage = root.querySelector('.winter-scene');
  const nightCanvas = root.querySelector('.night');
  const treeCanvas = root.querySelector('.tree');
  const sparkleCanvas = root.querySelector('.sparkles');
  const bg = nightCanvas.getContext('2d');
  const fx = sparkleCanvas.getContext('2d');
  const gl = treeCanvas.getContext('webgl', {alpha:true,antialias:true,premultipliedAlpha:false});
  if(!gl) { const message=root.querySelector('.render-message'); message.hidden=false; message.textContent='当前环境未启用图形加速，请使用 Chrome 或 Edge 查看。'; throw new Error('WebGL unavailable'); }
  const state={spread:0,x:0,y:0}, target={spread:0,x:0,y:0};
  let burstAt=-100;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const compact=window.matchMedia('(pointer:coarse)').matches||window.innerWidth<=700||document.body.dataset.layout==='mobile';
  let introStarted=0,introLanded=false,introSkipped=false,intro=introFrame(0,reduced);
  const dedication=root.querySelector('.dedication'),greeting=root.querySelector('.christmas-greeting');
  let seed=572026;
  function random() { seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296; }
  const vertex=`precision mediump float;
    attribute vec3 aPosition; attribute vec3 aColor; attribute float aSize; attribute float aPhase; attribute vec3 aScatter;
    uniform vec2 uScale; uniform vec2 uCenter; uniform float uTime; uniform float uRatio; uniform float uMirror; uniform float uKind;
    uniform float uSpread; uniform float uTurn; uniform vec2 uHand; uniform float uPulse; uniform float uReveal;
    varying vec3 vColor; varying float vAlpha;
    void main(){
      float angle=uTurn; float c=cos(angle); float s=sin(angle);
      vec3 original=mix(aPosition,aScatter,uSpread);
      if(uKind>0.5)original=aPosition;
      original+=vec3(sin(uTime*0.4+aPhase),cos(uTime*0.3+aPhase),0.0)*0.16*uSpread;
      vec3 p=vec3(original.x*c+original.z*s,original.y,-original.x*s+original.z*c);
      p.xy+=uHand*vec2(0.45,0.38);
      float perspective=1.0+p.z*0.015;
      float y=(p.y-p.z*0.14)*perspective;
      if(uMirror>0.5) {y=-y*0.085;p.x+=sin(p.y*24.0+uTime*0.8)*0.06;}
      gl_Position=vec4(uCenter+vec2(p.x*perspective,y)*uScale,0.0,1.0);
      gl_PointSize=max(1.0,aSize*uRatio*(0.92+0.1*sin(uTime*1.25+aPhase)));
      vColor=aColor;
      vAlpha=(0.72+0.24*sin(aPhase+uTime*(0.7+0.3*sin(aPhase))))*(0.95+p.z*0.035);
      vAlpha*=1.0-0.15*uSpread;
      vAlpha*=1.0+uPulse*0.7;
      if(uKind>0.5) vAlpha=(0.90+p.z*0.025)*(1.0-uSpread);
      vAlpha*=mix(0.045,1.0,smoothstep(aPosition.y-0.18,aPosition.y+0.5,uReveal*9.0));
      if(uMirror>0.5) vAlpha*=0.07;
    }`;
  const fragment=`precision mediump float; varying vec3 vColor; varying float vAlpha; uniform float uKind;
    void main(){float alpha=vAlpha;
      if(uKind<0.5) {float r=length(gl_PointCoord-0.5)*2.0; if(r>1.0)discard; alpha*=pow(1.0-r,1.20);}
      gl_FragColor=vec4(vColor,alpha);
    }`;
  function shader(type,source) { const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s); if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));return s; }
  const program=gl.createProgram(); gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.disable(gl.DEPTH_TEST);
  const attrs={};['aPosition','aColor','aSize','aPhase','aScatter'].forEach(name=>attrs[name]=gl.getAttribLocation(program,name));
  const uniforms={};['uScale','uCenter','uTime','uRatio','uMirror','uKind','uSpread','uTurn','uHand','uPulse','uReveal'].forEach(name=>uniforms[name]=gl.getUniformLocation(program,name));
  const treePoints=[],fairyPoints=[],ribbonPoints=[];
  function push(array,x,y,z,color,size,phase=random()*6.283){const rr=Math.cbrt(random()),v=random()*2-1,a=random()*6.283,h=Math.sqrt(1-v*v);array.push(x,y,z,...color,size,phase,Math.cos(a)*h*5.8*rr,4.15+v*3.6*rr,Math.sin(a)*h*3.7*rr);}
  for(let tier=0;tier<34;tier++) {
    const y=0.19+tier*0.25, radius=3.65*Math.pow(Math.max(.005,1-y/8.75),.91);
    const branchCount=15;
    for(let branch=0;branch<branchCount;branch++) {
      const angle=branch/branchCount*Math.PI*2+tier*1.73;
      const branchRadius=radius*(.94+.11*Math.sin(branch*2.4+tier*1.3)+random()*.07);
      for(let needle=0;needle<Math.round((30+radius*50)*(compact?CHRISTMAS_CONFIG.mobileParticleRatio:1));needle++) {
        const t=Math.pow(random(),.6), side=(random()-.5)*(.17+.23*t), r=branchRadius*t;
        const x=Math.cos(angle)*r-Math.sin(angle)*side;
        const z=Math.sin(angle)*r+Math.cos(angle)*side;
        const py=y+Math.sin(t*3.14)*.10-.19*t*t+(random()-.5)*.095;
        const choice=random();
        const color=choice<.14?[.025,.48,.12]:choice<.76?[.045,.82,.23]:choice<.97?[.25,.98,.46]:[.57,1,.69];
        push(treePoints,x,py,z,color,1.8+random()*1.8);
      }
    }
  }
  for(let i=0;i<1800;i++) {
    const t=i/1799, y=8.58*(1-t)+.1, a=t*Math.PI*2*8.7+.45;
    const radius=3.58*Math.pow(t,.95)+.05;
    push(fairyPoints,Math.cos(a)*radius,y+(random()-.5)*.045,Math.sin(a)*radius,[1,.84,.51],1.9+random()*1.6);
  }
  for(let i=0;i<2600;i++) {
    const t=i/2599, a=t*Math.PI*2*8.55+1.65, y=8.63*(1-t)+.07;
    const radius=.045+3.93*Math.pow(t,.94)+.08*Math.sin(a*2);
    push(ribbonPoints,Math.cos(a)*radius,y,Math.sin(a)*radius,[.87,.99,.92],1);
  }
  function makeBuffer(array) {const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(array),gl.STATIC_DRAW);return{buffer,count:array.length/11};}
  const trees=makeBuffer(treePoints), fairies=makeBuffer(fairyPoints), ribbon=makeBuffer(ribbonPoints);
  function bind(data) {
    gl.bindBuffer(gl.ARRAY_BUFFER,data.buffer);
    for(const [name,size,offset] of [['aPosition',3,0],['aColor',3,12],['aSize',1,24],['aPhase',1,28],['aScatter',3,32]]) {gl.enableVertexAttribArray(attrs[name]);gl.vertexAttribPointer(attrs[name],size,gl.FLOAT,false,44,offset);}
  }
  const snow=Array.from({length:compact?150:255},()=>({x:random(),y:random(),r:.35+Math.pow(random(),5)*4.5,speed:3+random()*10,phase:random()*6.28}));
  const stars=Array.from({length:compact?360:580},()=>({x:random(),y:random()*.87,r:.25+random()*.65,alpha:.1+random()*.45}));
  const pines=Array.from({length:65},(_,i)=>({x:i/64,height:.035+random()*.08,width:.012+random()*.012}));
  const bursts=Array.from({length:200},()=>({angle:random()*6.283,rad:Math.sqrt(random()),speed:.68+random()*.32,length:.008+random()*.018}));
  const ornaments=Array.from({length:23},(_,i)=>{const y=.65+(i/23)*7.05;const angle=i*2.399;const r=3.55*Math.pow(1-y/8.8,.92);return{x:Math.cos(angle)*r,y,z:Math.sin(angle)*r,r:.055+random()*.035,gold:i%3===0};});
  let width=0,height=0,ratio=1,unit=1,unitX=1,cx=0,base=0,visible=true;
  function resize() {
    const bounds=stage.getBoundingClientRect();width=bounds.width;height=bounds.height;if(width<1||height<1)return;
    const portrait=width/height<.85;
    const touchLandscape=compact&&!portrait&&stage.classList.contains('is-presenting');
    ratio=Math.min(window.devicePixelRatio||1,compact?CHRISTMAS_CONFIG.mobilePixelRatio:CHRISTMAS_CONFIG.desktopPixelRatio);
    unit=portrait?Math.min(height*.69/8.9,width*.16):Math.min(height*(touchLandscape?.66:.776)/8.9,width*.105);
    unitX=unit*(portrait?(height/width>1.6?.66:.8):1);cx=width*(portrait?.5:.40);base=height*(portrait?.82:touchLandscape?.78:.895);
    stage.dataset.portrait=String(portrait);
    for(const canvas of [nightCanvas,treeCanvas,sparkleCanvas]) {canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);}
    bg.setTransform(ratio,0,0,ratio,0,0);fx.setTransform(ratio,0,0,ratio,0,0);gl.viewport(0,0,treeCanvas.width,treeCanvas.height);
    gl.uniform2f(uniforms.uScale,2*unitX/width,2*unit/height);gl.uniform2f(uniforms.uCenter,2*cx/width-1,1-2*base/height);
    gl.uniform1f(uniforms.uRatio,ratio*Math.max(.6,height/576));
    draw(time);
  }
  function turn(t){return (reduced?0:t*.055)+state.x*1.35;}
  function project(p,t) {const a=turn(t),c=Math.cos(a),s=Math.sin(a),x=p.x*c+p.z*s+state.x*.45,z=-p.x*s+p.z*c,q=1+z*.015;return{x:cx+x*q*unitX,y:base-(p.y+state.y*.38-z*.14)*q*unit,z};}
  function drawBeam(ctx,t,front){
    if(intro.beamAlpha<=0||intro.progress<=0)return;
    const p=intro.progress,start=Math.max(0,p-.30),scale=Math.max(.55,height/576),samples=[];
    for(let i=0;i<=170;i++){const progress=start+(p-start)*i/170;samples.push(project(beamPoint(progress),t));}
    ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
    for(const [lineWidth,alpha,color] of [[10,.08,'#71ffbe'],[3.8,.42,'#a9ffd6'],[1.15,.98,'#fff5cb']]){
      ctx.lineWidth=lineWidth*scale;ctx.strokeStyle=color;
      for(let i=1;i<samples.length;i++){
        const a=samples[i-1],b=samples[i];if((b.z>=0)!==front)continue;
        ctx.globalAlpha=intro.beamAlpha*alpha*Math.pow(i/170,1.3)*(front?1:.55);
        ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
      }
    }
    for(let i=0;i<100;i++){
      const lag=((i*37)%101)/101*.22,progress=p-lag;if(progress<0)continue;
      const point=beamPoint(progress),a=i*2.399,r=.015+(i%7)*.012;
      point.x+=Math.cos(a+t*.7)*r;point.z+=Math.sin(a+t*.7)*r;point.y-=lag*(.15+Math.sin(i)*.1);
      const pixel=project(point,t);if((pixel.z>=0)!==front)continue;
      ctx.globalAlpha=intro.beamAlpha*(1-lag/.22)*(.35+.3*Math.sin(i+t*3));ctx.fillStyle=i%3?'#e2fff0':'#ffe6a0';
      ctx.fillRect(pixel.x,pixel.y,(1.2+i%2*.5)*scale,(1.2+i%2*.5)*scale);
    }
    const head=samples[samples.length-1];
    if((head.z>=0)===front){
      const radius=17*scale,halo=ctx.createRadialGradient(head.x,head.y,0,head.x,head.y,radius);
      halo.addColorStop(0,'#ffffffff');halo.addColorStop(.13,'#fffbe8ff');halo.addColorStop(.35,'#b7ffe987');halo.addColorStop(1,'#7bffc600');
      ctx.globalAlpha=intro.beamAlpha;ctx.fillStyle=halo;ctx.beginPath();ctx.arc(head.x,head.y,radius,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#fffdf0';ctx.beginPath();ctx.arc(head.x,head.y,2.0*scale,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
  }
  function night(t) {
    bg.clearRect(0,0,width,height);
    const space=bg.createLinearGradient(0,0,0,height);space.addColorStop(0,'#020b14');space.addColorStop(.55,'#07152a');space.addColorStop(1,'#010a12');bg.fillStyle=space;bg.fillRect(0,0,width,height);
    const haze=bg.createRadialGradient(cx,height*.46,0,cx,height*.46,width*.53);haze.addColorStop(0,'#0c353435');haze.addColorStop(1,'#00000000');bg.fillStyle=haze;bg.fillRect(0,0,width,height);
    bg.filter='blur(12px)';
    for(let layer=0;layer<3;layer++) {
      const shift=Math.sin(t*.065+layer*.35)*height*.035;
      const aurora=bg.createLinearGradient(0,0,0,height*.36);aurora.addColorStop(0,'#34ffc300');aurora.addColorStop(.3,'#27e6b808');aurora.addColorStop(.52,'#18e6ba0d');aurora.addColorStop(1,'#17dcb000');
      bg.beginPath();bg.moveTo(-30,height*.07+shift+layer*5);
      bg.bezierCurveTo(width*.18,height*.34+shift,width*.35,-height*.12+shift,width*.57,height*.06+shift);
      bg.bezierCurveTo(width*.77,height*.22+shift,width*.90,height*.04+shift,width+30,-height*.03+shift);
      bg.lineTo(width+30,height*.13+layer*5);bg.bezierCurveTo(width*.72,height*.38+shift,width*.62,height*.15+shift,width*.44,height*.11+shift);
      bg.bezierCurveTo(width*.25,height*.06+shift,width*.18,height*.33+shift,-30,height*.2+shift);bg.closePath();bg.fillStyle=aurora;bg.fill();
    }
    bg.filter='none';
    for(const star of stars) {bg.globalAlpha=star.alpha*(.82+.18*Math.sin(t*.3+star.x*100));bg.fillStyle='#cbf4ee';bg.fillRect(star.x*width,star.y*height,star.r,star.r);}
    bg.globalAlpha=1;bg.fillStyle='#020b16';
    for(const pine of pines) {const x=pine.x*width,h=pine.height*height,w=pine.width*width,y=height*.79;bg.beginPath();bg.moveTo(x,y-h);for(let k=1;k<5;k++){bg.lineTo(x-w*k*.24,y-h+h*k*.24);bg.lineTo(x-w*k*.12,y-h+h*k*.2);}bg.lineTo(x-w,y);bg.lineTo(x+w,y);for(let k=4;k>0;k--){bg.lineTo(x+w*k*.12,y-h+h*k*.2);bg.lineTo(x+w*k*.24,y-h+h*k*.24);}bg.closePath();bg.fill();}
    const ground=bg.createLinearGradient(0,height*.84,0,height);ground.addColorStop(0,'#003e3510');ground.addColorStop(1,'#012e2d70');bg.fillStyle=ground;bg.fillRect(0,height*.84,width,height*.16);
    for(let k=0;k<25;k++){const y=height*(.87+k*.0055);bg.strokeStyle=`rgba(39,183,149,${.035+Math.sin(k*2.4+t*.3)*.015})`;bg.lineWidth=.7;bg.beginPath();for(let j=0;j<=40;j++){const x=width*j/40;const yy=y+Math.sin(j*.7+k*2+t*.25)*height*.003; j?bg.lineTo(x,yy):bg.moveTo(x,yy);}bg.stroke();}
    const age=(t+1.1)%8.4;
    if(age<3.2){const progress=age/3.2;const x=width*.79,y=height*(width<560?.16:.235);const radius=Math.pow(progress,.62)*Math.min(width*.135,height*.22);bg.lineWidth=.8;const alpha=Math.pow(1-progress,1.8)*.75;for(const p of bursts){const rr=radius*p.speed*(.45+.55*p.rad),a=p.angle;bg.strokeStyle=`rgba(125,244,218,${alpha})`;bg.beginPath();bg.moveTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr*.93+progress*progress*height*.035);bg.lineTo(x+Math.cos(a)*(rr+width*p.length*progress),y+Math.sin(a)*(rr+width*p.length*progress)*.93+progress*progress*height*.035);bg.stroke();}}
    drawBeam(bg,t,false);
  }
  function foreground(t) {
    fx.clearRect(0,0,width,height);
    const ornamentScale=Math.max(.60,height/576);
    fx.globalAlpha=Math.pow(1-state.spread,2);
    fx.strokeStyle='rgba(234,255,242,.73)';fx.lineWidth=.65*ornamentScale;fx.shadowBlur=3;fx.shadowColor='#c7ffe975';fx.beginPath();
    let ribbonStarted=false;
    for(let i=0;i<ribbonPoints.length;i+=33){if(ribbonPoints[i+1]>intro.reveal*9)continue;const p=project({x:ribbonPoints[i],y:ribbonPoints[i+1],z:ribbonPoints[i+2]},t);ribbonStarted?fx.lineTo(p.x,p.y):fx.moveTo(p.x,p.y);ribbonStarted=true;}fx.stroke();fx.shadowBlur=0;
    for(const ornament of ornaments) {
      const reveal=Math.max(0,Math.min(1,(intro.reveal*9-ornament.y+.2)/.5));if(reveal<=0)continue;
      const p=project(ornament,t),r=ornament.r*unit*1.25;fx.globalAlpha=(p.z<-.8?.43:.92)*Math.pow(1-state.spread,2)*reveal;
      const gradient=fx.createRadialGradient(p.x-r*.35,p.y-r*.4,.1,p.x,p.y,r);gradient.addColorStop(0,ornament.gold?'#fff9e2':'#f8ffff');gradient.addColorStop(.33,ornament.gold?'#e7ce8a':'#afc9ce');gradient.addColorStop(.7,ornament.gold?'#807047':'#567777');gradient.addColorStop(1,ornament.gold?'#e4d09a':'#d5eeee');fx.fillStyle=gradient;fx.beginPath();fx.arc(p.x,p.y,r,0,6.283);fx.fill();
      fx.strokeStyle='#f2edd170';fx.lineWidth=.5;fx.beginPath();fx.moveTo(p.x,p.y-r);fx.lineTo(p.x,p.y-r-3*ornamentScale);fx.stroke();
    }
    fx.globalAlpha=1;
    drawBeam(fx,t,true);
    fx.globalAlpha=.07+.93*Math.max(0,Math.min(1,(intro.progress-.87)/.13));
    const burstAge=t-burstAt,burst=Math.max(0,1-burstAge/1.5);
    const sy=base-8.85*unit, pulse=(.92+.08*Math.sin(t*1.1))*(1+burst*.7),glowRadius=32*ornamentScale*(1+burst);
    const halo=fx.createRadialGradient(cx,sy,0,cx,sy,glowRadius);halo.addColorStop(0,'#ffffffff');halo.addColorStop(.08,'#fffbe8f0');halo.addColorStop(.28,'#fffadc65');halo.addColorStop(1,'#fffad900');fx.fillStyle=halo;fx.beginPath();fx.arc(cx,sy,glowRadius,0,6.283);fx.fill();
    fx.save();fx.translate(cx,sy);fx.rotate(.12+Math.sin(t*.12)*.025);
    for(let ray=0;ray<8;ray++){const a=ray*Math.PI/4,len=(ray%2?18:38)*ornamentScale*pulse;const rayGradient=fx.createLinearGradient(0,0,Math.cos(a)*len,Math.sin(a)*len);rayGradient.addColorStop(0,'#fffffce6');rayGradient.addColorStop(1,'#fffff000');fx.strokeStyle=rayGradient;fx.lineWidth=ray%2?.6:1.05;fx.beginPath();fx.moveTo(0,0);fx.lineTo(Math.cos(a)*len,Math.sin(a)*len);fx.stroke();}fx.restore();
    if(burst>0){for(let i=0;i<85;i++){const a=i*2.399,rr=burstAge*(23+((i*13)%60))*ornamentScale,x=cx+Math.cos(a)*rr,y=sy+Math.sin(a)*rr+burstAge*burstAge*24*ornamentScale;fx.globalAlpha=burst*.8;fx.fillStyle=i%3?'#f9efb7':'#d9ffe7';fx.fillRect(x,y,1.6*ornamentScale,1.6*ornamentScale);}}
    fx.globalAlpha=1;
    for(const flake of snow){const x=((flake.x*width+Math.sin(t*.18+flake.phase)*14+t*(flake.r*.25))%(width+30)+width+30)%(width+30)-15;const y=((flake.y*height+t*flake.speed)%(height+20))-10;const r=flake.r*Math.max(.6,height/576);fx.fillStyle=`rgba(235,255,250,${flake.r>2?.23:.45+flake.r*.1})`;if(r>1.8){const glow=fx.createRadialGradient(x,y,0,x,y,r*2.4);glow.addColorStop(0,'#e6fff296');glow.addColorStop(1,'#d4ffef00');fx.fillStyle=glow;fx.beginPath();fx.arc(x,y,r*2.4,0,6.283);fx.fill();}else{fx.beginPath();fx.arc(x,y,r,0,6.283);fx.fill();}}
  }
  function draw(t) {
    intro=introFrame(introSkipped?INTRO_DURATION+1:t-introStarted,reduced);
    if(intro.landed&&!introLanded){introLanded=true;if(!reduced)burstAt=t;}
    const opacity=Math.max(0,Math.min(1,(intro.progress-.70)/.30));dedication.style.opacity=String(opacity);greeting.style.opacity=String(opacity);
    root.dataset.intro=intro.complete?'complete':'playing';root.dataset.introProgress=intro.progress.toFixed(2);
    if(width<1)return;night(t);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform1f(uniforms.uTime,t);gl.uniform1f(uniforms.uKind,0);
    gl.uniform1f(uniforms.uReveal,intro.reveal);
    gl.uniform1f(uniforms.uSpread,state.spread);gl.uniform1f(uniforms.uTurn,turn(t));gl.uniform2f(uniforms.uHand,state.x,state.y);gl.uniform1f(uniforms.uPulse,Math.max(0,1-(t-burstAt)/1.5));
    gl.uniform1f(uniforms.uMirror,1);bind(trees);gl.drawArrays(gl.POINTS,0,trees.count);
    gl.uniform1f(uniforms.uMirror,0);gl.drawArrays(gl.POINTS,0,trees.count);bind(fairies);gl.drawArrays(gl.POINTS,0,fairies.count);
    gl.uniform1f(uniforms.uKind,1);if(state.spread<.995){bind(ribbon);gl.drawArrays(gl.LINE_STRIP,0,ribbon.count);}foreground(t);
    root.dataset.spread=state.spread.toFixed(2);
  }
  let time=0,last=0,lastDraw=0;
  const observer=new ResizeObserver(resize);observer.observe(stage);
  const intersection=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;});intersection.observe(root);
  function frame(now) {
    if(!root.isConnected){observer.disconnect();intersection.disconnect();return;}
    const dt=last?Math.min((now-last)/1000,.08):0;last=now;
    if(visible) time+=dt;
    const easing=1-Math.exp(-dt*4.2);
    for(const key of ['spread','x','y']) state[key]+=(target[key]-state[key])*easing;
    if(visible&&now-lastDraw>32){draw(time);lastDraw=now;}
    requestAnimationFrame(frame);
  }
  resize();requestAnimationFrame(frame);
  return {
    setInput(value){if(Number.isFinite(value.spread))target.spread=Math.max(0,Math.min(1,value.spread));if(Number.isFinite(value.x))target.x=Math.max(-1,Math.min(1,value.x));if(Number.isFinite(value.y))target.y=Math.max(-1,Math.min(1,value.y));},
    pulse(){burstAt=time;},
    replayIntro(){introStarted=time;introLanded=false;introSkipped=false;intro=introFrame(0,reduced);burstAt=-100;target.spread=0;target.x=0;target.y=0;},
    skipIntro(){introSkipped=true;introLanded=true;intro=introFrame(INTRO_DURATION+1,reduced);},
    isIntroPlaying(){return !introSkipped&&!intro.complete;},
  };
}
