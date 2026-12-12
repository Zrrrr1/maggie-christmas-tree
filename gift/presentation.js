export function createPresentation(stage,doc=document){
  let active=false,version=0;
  function sync(){
    const native=doc.fullscreenElement===stage,presenting=active||native;
    stage.classList.toggle('is-presenting',presenting);doc.body.classList.toggle('is-presenting',presenting);
    stage.dataset.fullscreen=native?'native':active?'window':'off';
  }
  async function exit(){
    version++;active=false;
    if(doc.fullscreenElement===stage){try{await doc.exitFullscreen();}catch{}}
    sync();
  }
  function fitWindow(){
    if(active||doc.fullscreenElement===stage)return;
    version++;active=true;sync();
  }
  function enter(){
    const token=++version;active=true;sync();
    stage.dataset.fullscreenAvailable=String(typeof stage.requestFullscreen==='function');delete stage.dataset.fullscreenError;
    if(doc.fullscreenElement===stage)return Promise.resolve(true);
    if(!stage.requestFullscreen)return Promise.resolve(false);
    let request;
    // Call before the camera permission await, while the button click is still active.
    try{request=stage.requestFullscreen({navigationUI:'hide'});}catch(error){stage.dataset.fullscreenError=error.message;sync();return Promise.resolve(false);}
    return Promise.resolve(request).then(async()=>{
      if(token!==version||!active){if(doc.fullscreenElement===stage){try{await doc.exitFullscreen();}catch{}}sync();return false;}
      sync();return doc.fullscreenElement===stage;
    },error=>{stage.dataset.fullscreenError=error.message;sync();return false;});
  }
  function changed(){
    if(doc.fullscreenElement===stage){if(!active){void exit();return;}}
    else active=false;
    sync();
  }
  function keydown(event){if(event.key==='Escape'&&active&&!doc.fullscreenElement)void exit();}
  doc.addEventListener('fullscreenchange',changed);doc.addEventListener('keydown',keydown);sync();
  return {enter,fitWindow,exit,isActive:()=>active||doc.fullscreenElement===stage,dispose(){doc.removeEventListener('fullscreenchange',changed);doc.removeEventListener('keydown',keydown);}};
}
