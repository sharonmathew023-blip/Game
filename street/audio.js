import * as T from '../vendor/three.module.min.js';

// Build short mono samples once. The browser handles panning, attenuation and
// playback on the audio clock even when the rendering frame rate changes.
export function streetAudio(camera,horde,button){
  let ac,listener,bus,voices,clips,muted=false,enabled=false;
  let foot=0,pulse=0,clink=0,thunder=0;
  const tau=2*Math.PI;
  function sample(seconds,fn){
    const rate=24000,buffer=ac.createBuffer(1,Math.ceil(seconds*rate),rate);
    const data=buffer.getChannelData(0);
    let low=0,mid=0;
    for(let i=0;i<data.length;i++){
      const n=Math.random()*2-1;
      low+=.046*(n-low);mid+=.39*(n-mid);
      data[i]=Math.tanh(fn(i/rate,n,low,mid))*Math.min(1,(data.length-i)/200);
    }
    return buffer;
  }
  function groan(hz){
    let phase=0;
    return sample(1.65,(t,n,l,m)=>{
      phase+=tau*hz*(1+.21*Math.sin(3.2*t)+.024*Math.sin(32*t)+.07*m-.12*t)/24000;
      const throat=Math.sin(phase)+.65*Math.sin(2*phase)+.44*Math.sin(3*phase)+.2*Math.sin(7*phase);
      const breath=.1*m+.6*l;
      return (throat*.48+breath)*Math.sin(t*Math.PI/1.65)**1.4*(.9+.14*Math.cos(44*t));
    });
  }
  function init(){
    listener=new T.AudioListener();
    ac=listener.context;camera.add(listener);
    bus=ac.createGain();bus.gain.value=.68;
    const limiter=ac.createDynamicsCompressor();
    limiter.threshold.value=-11;limiter.ratio.value=6;
    bus.connect(limiter).connect(listener.getInput());
    const shot=sample(.43,(t,n,l,m)=>
      n*1.15*Math.exp(-110*t)+(m*1.5+3*l)*Math.exp(-18*t)+Math.sin(tau*(56*t+2*(1-Math.exp(-56*t))))*.86*Math.exp(-19*t));
    // Two short wall reflections and one darker, more distant return.
    const echo=ac.createBiquadFilter();
    echo.type='lowpass';echo.frequency.value=1800;
    for(const [dt,level,side] of [[.086,.23,-.7],[.161,.16,.6],[.32,.075,-.25]]){
      const delay=ac.createDelay(),gain=ac.createGain(),pan=ac.createStereoPanner();
      delay.delayTime.value=dt;gain.gain.value=level;pan.pan.value=side;
      echo.connect(delay).connect(gain).connect(pan).connect(bus);
    }
    clips={
      shot,echo,
      click:sample(.11,(t,n,l,m)=>(m*1.7+Math.sin(t*4630)*.54)*Math.exp(-56*t)),
      shell:sample(.43,(t,n)=>(.42*Math.sin(t*24210)+.25*Math.sin(t*16350)+.2*Math.sin(t*11300))*Math.exp(-14*t)+n*Math.exp(-120*t)),
      walk:sample(.29,(t,n,l,m)=>3*l*Math.exp(-18*t)+.28*m*Math.exp(-13*t)+.38*Math.sin(t*377)*Math.exp(-25*t)),
      beat:sample(.51,t=>[0,.18].reduce((s,d)=>s+(t<d?0:Math.sin((t-d)*tau*59)*Math.exp(-20*(t-d))*(d?.62:1)),0)),
      glass:sample(.55,(t,n,l,m)=>(n-m)*Math.exp(-6*t)*(.4+.5*Math.sin(t*177)**2)),
      thunder:sample(2.8,(t,n,l)=>l*3*(1+.42*Math.sin(t*19))*Math.exp(-1.35*t)),
      groans:[groan(72),groan(92),groan(57)]
    };
    voices=horde.map(a=>{
      const source=new T.PositionalAudio(listener);
      source.panner.panningModel='HRTF';
      source.setRefDistance(3).setRolloffFactor(1.16).setDistanceModel('inverse');
      source.setVolume(.68);
      a.head.add(source);
      return {a,source,wait:Math.random()*3};
    });
  }
  function one(buffer,level,rate=1,delay=0){
    if(!ac||!enabled||muted)return;
    const src=ac.createBufferSource(),vol=ac.createGain();
    src.buffer=buffer;src.playbackRate.value=rate;vol.gain.value=level;
    src.connect(vol);vol.connect(bus);
    if(buffer===clips.shot)vol.connect(clips.echo);
    src.start(ac.currentTime+delay);
  }
  function active(on){
    enabled=on;
    if(on&&!ac&&!muted&&(window.AudioContext||window.webkitAudioContext)){
      try{init()}catch(error){console.warn('Audio unavailable',error);ac=null;button.hidden=true;return}
    }
    if(!ac)return;
    if(on&&!muted){
      listener.setMasterVolume(.83);
      ac.resume().catch(()=>{});
    }else{
      listener.setMasterVolume(0);
      for(const {source} of voices)if(source.isPlaying)source.stop();
    }
  }
  button.onclick=()=>{
    button.blur();muted=!muted;
    button.setAttribute('aria-pressed',String(muted));
    button.setAttribute('aria-label',muted?'Enable sound':'Mute sound');
    active(enabled);
  };
  return {
    active,
    shot(){if(ac)one(clips.shot,.88,.94+Math.random()*.1)},
    shell(){if(ac&&clink<=0){clink=.075;one(clips.shell,.16,.9+Math.random()*.3)}},
    glass(){if(ac)one(clips.glass,.5)},
    click(rate=1){if(ac)one(clips.click,.54,rate)},
    storm(){thunder=.45},
    reset(){foot=pulse=clink=thunder=0},
    update(dt,speed,hp,crouching){
      if(!ac||!enabled||muted)return;
      clink-=dt;
      if(thunder>0&&(thunder-=dt)<=0)one(clips.thunder,.66);
      if(speed>.42){
        foot-=dt*speed;
        if(foot<=0){foot=crouching?1.08:1.55;one(clips.walk,crouching?.23:.51,.85+Math.random()*.28)}
      }else foot=0;
      if(hp<=30&&(pulse-=dt)<=0){pulse=.53+hp*.009;one(clips.beat,.7)}
      if(hp>30)pulse=0;
      for(const voice of voices){
        const {a,source}=voice;
        if(a.hp<=0){if(source.isPlaying)source.stop();voice.wait=0;continue}
        if((voice.wait-=dt)>0||source.isPlaying)continue;
        if(a.mesh.position.distanceToSquared(camera.position)>26*26)continue;
        const id=a.kind==='tank'?2:a.kind==='runner'?1:0;
        source.setBuffer(clips.groans[id]);source.setPlaybackRate(.88+Math.random()*.26);
        source.play();
        voice.wait=3.2+Math.random()*4.5;
      }
    }
  };
}
