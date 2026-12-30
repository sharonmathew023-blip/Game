// Pointer ownership lasts until lift or cancellation, even outside a button.
// Camera deltas are radians, so firing and looking use exactly the same scale.
export function controls({canvas,stick,fire,aim,reload,pause,sprint,crouch,jump,whistle,hop,callDog,torch,light,playing,toggle,refill,sensitivity}){
  const sense=()=>typeof sensitivity==='function'?sensitivity():sensitivity??1;
  const keys=new Set(), contacts=new Map();
  let turn=0,tilt=0,strafe=0,forward=0,mouseFire=false,mouseAim=false,stickMag=0;
  let zoom=false,queued=false,rush=false,low=false;
  function setGait(run,duck){
    rush=run;low=duck;
    sprint?.setAttribute('aria-pressed',String(run));
    crouch?.setAttribute('aria-pressed',String(duck));
  }
  const stickKnob=stick.firstElementChild;
  function hasRole(role){
    for(const p of contacts.values())if(p.role===role)return true;
    return false;
  }
  function center(){
    strafe=forward=0;stickMag=0;
    stickKnob.style.transform='';
  }
  function moveStick(e,box){
    const x=e.clientX-box.left-box.width/2,y=e.clientY-box.top-box.height/2;
    const radius=box.width*.35, length=Math.max(radius,Math.hypot(x,y));
    strafe=x/length;forward=-y/length;stickMag=Math.min(1,Math.hypot(x,y)/radius);
    stickKnob.style.transform='translate('+strafe*radius+'px,'+(-forward*radius)+'px)';
  }
  function reset(){
    contacts.clear();
    keys.clear();
    center();setGait(false,false);
    turn=tilt=0;
    mouseFire=mouseAim=zoom=queued=false;
    fire.classList.remove('held');
    aim.setAttribute('aria-pressed','false');
  }
  function bind(el,role){
    el.addEventListener('contextmenu',e=>e.preventDefault());
    el.addEventListener('pointerdown',e=>{
      if(!playing())return;
      const mouse=e.pointerType==='mouse';
      if(mouse&&el===canvas&&document.pointerLockElement)return;
      if(mouse&&el===canvas&&e.button!==0&&e.button!==2)return;
      if(role==='stick'&&hasRole('stick'))return;
      // Block compatibility mouse events from touches (including a second thumb).
      if(!mouse)e.preventDefault();
      const p={role,mouse,x:e.clientX,y:e.clientY,origin:e.clientX,edge:0};
      contacts.set(e.pointerId,p);
      el.setPointerCapture(e.pointerId);
      if(role==='stick'){
        p.box=stick.getBoundingClientRect();
        moveStick(e,p.box);
      }else if(role==='fire'){
        queued=true;
        fire.classList.add('held');
      }else if(role==='aim'){
        zoom=!zoom;
        aim.setAttribute('aria-pressed',String(zoom));
      }
    });
    el.addEventListener('lostpointercapture',end);
  }
  function end(e){
    const p=contacts.get(e.pointerId);
    if(!p)return;
    contacts.delete(e.pointerId);
    if(p.role==='stick')center();
    if(p.role==='fire'&&!hasRole('fire')){
      fire.classList.remove('held');
      for(const other of contacts.values())other.edge=0;
      if(e.type!=='pointerup')queued=false;
    }
    if(p.mouse&&e.type!=='pointerup')mouseAim=mouseFire=false;
  }
  bind(canvas,'look');
  bind(fire,'fire');
  bind(aim,'aim');
  bind(stick,'stick');
  window.addEventListener('pointerup',end);
  window.addEventListener('pointercancel',end);
  window.addEventListener('pointermove',e=>{
    const p=contacts.get(e.pointerId);
    if(!p||document.pointerLockElement)return;
    if(p.role==='stick'){moveStick(e,p.box);return}
    const dx=e.clientX-p.x,dy=e.clientY-p.y;
    p.x=e.clientX;p.y=e.clientY;
    if(p.mouse){
      turn+=dx*.0025*sense();tilt+=dy*.0025*sense();
    }else{
      const scale=2.2/Math.max(320,Math.min(innerWidth,innerHeight))*sense();
      turn+=dx*scale;tilt+=dy*scale*.82;
      // At the screen edge keep turning without lifting the shooting thumb.
      // A reverse swipe or a second aiming finger immediately stops the turn.
      for(const touch of contacts.values())touch.edge=0;
      if(hasRole('fire')&&Math.abs(p.x-p.origin)>20){
        const margin=Math.min(40,innerWidth*.07);
        if(dx>0&&p.x>innerWidth-margin)p.edge=1;
        if(dx<0&&p.x<margin)p.edge=-1;
      }
    }
  });
  // Mouse buttons can be chorded. Pointer events only signal the first press
  // and last release of a chord, so handle individual mouse buttons separately.
  canvas.addEventListener('mousedown',e=>{
    if(!playing()||e.sourceCapabilities?.firesTouchEvents)return;
    if(e.button===0)mouseFire=queued=true;
    if(e.button===2)mouseAim=true;
  });
  window.addEventListener('mouseup',e=>{
    if(e.sourceCapabilities?.firesTouchEvents)return;
    if(e.button===0)mouseFire=false;
    if(e.button===2)mouseAim=false;
  });
  window.addEventListener('mousemove',e=>{
    if(!playing()||document.pointerLockElement!==canvas)return;
    turn+=e.movementX*.0025*sense();tilt+=e.movementY*.0025*sense();
  });
  window.addEventListener('keydown',e=>{
    if(e.code==='KeyP'&&!e.repeat){toggle(true);return}
    if(!playing())return;
    if(e.code==='KeyR')refill();
    if(e.code==='KeyC'&&!e.repeat)setGait(false,!low);
    if(e.code==='KeyF'&&!e.repeat)light();
    if(e.code==='KeyJ'&&!e.repeat)hop?.();
    if(e.code==='KeyH'&&!e.repeat)callDog?.();
    if(e.code.startsWith('Shift')&&low)setGait(false,false);
    if(e.code==='Space'){e.preventDefault();if(!e.repeat)queued=true}
    keys.add(e.code);
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  const suspend=()=>{if(playing())toggle(false)};
  window.addEventListener('blur',suspend);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()});
  document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement)suspend()});
  window.addEventListener('orientationchange',reset);
  // A non-primary touch doesn't necessarily generate a click.
  for(const [button,action] of [
    [pause,suspend],[reload,refill],[sprint,()=>setGait(!rush,false)],
    [crouch,()=>setGait(false,!low)],[jump,hop],[whistle,callDog],[torch,light]
  ]){
    if(!button||!action)continue;
    if(button===torch){
      // Touch starts immediately, including while another finger is moving.
      // A heavily loaded phone can dispatch the matching click much later;
      // remember the gesture instead of using a time-based debounce.
      let touchHandled=false;
      button.onpointerdown=e=>{
        touchHandled=e.pointerType!=='mouse';
        if(touchHandled){e.preventDefault();if(playing())action()}
      };
      button.onkeydown=e=>{if(e.key==='Enter'||e.key===' ')touchHandled=false};
      button.onclick=e=>{
        button.blur();
        if(touchHandled||e.pointerType==='touch'||e.sourceCapabilities?.firesTouchEvents){touchHandled=false;return}
        if(playing())action();
      };
      continue;
    }
    let lastTouch=-Infinity;
    button.onpointerdown=e=>{
      // Pause swaps the header buttons. Let the primary tap finish first so
      // its click cannot land on the Shake switch beneath it.
      if(button===pause&&e.isPrimary)return;
      if(e.pointerType!=='mouse'){lastTouch=performance.now();e.preventDefault();action()}
    };
    button.onclick=e=>{
      button.blur();
      if(e.detail!==0&&performance.now()-lastTouch<650)return;
      if(button===pause||!e.pointerType||e.pointerType==='mouse'||e.detail===0)action();
    };
  }
  function sample(dt,ready){
    const held=hasRole('fire');
    if(held)for(const p of contacts.values())turn+=p.edge*dt*2.45*sense();
    const input={
      x:strafe+keys.has('KeyD')-keys.has('KeyA'),
      z:-forward+keys.has('KeyS')-keys.has('KeyW'),
      dx:turn,dy:tilt,aim:zoom||mouseAim,
      fire:held||mouseFire||keys.has('Space')||queued
    };
    turn=tilt=0;
    // Joystick small tilt is slow and quiet; full tilt is a loud run.
    input.tilt=stickMag;
    input.sprint=rush||keys.has('ShiftLeft')||keys.has('ShiftRight')||stickMag>=.92;
    input.crouch=low||keys.has('ControlLeft')||keys.has('ControlRight');
    if(ready)queued=false;
    return input;
  }
  return {reset,sample};
}
