import * as T from '../vendor/three.module.min.js';

// Build short mono samples once. The browser handles panning, attenuation and
// playback on the audio clock even when the rendering frame rate changes.
export function streetAudio(camera,horde,button){
  let ac,listener,bus,voices,clips,muted=false,enabled=false,volume=.8,ambience=1,frogTimer=2.5,rainNode=null,rainGain=null,rainAmount=0;
  let foot=0,pulse=0,clink=0,thunder=0,dayLight=.5,birdTimer=2.2,insectTimer=1.6,engineOn=false,enginePulse=0;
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
      brake:sample(1.2,(t,n,l,m)=>(m*.9+Math.sin(tau*(1200*t-260*t*t))*.26)*Math.sin(t*2.61)),
      buzz:sample(.76,t=>Math.sin(t*940)*(.4+.4*Math.sin(t*19))),
      cry:sample(1.65,(t,n,l,m)=>(Math.sin(tau*(620*t-104*t*t)+2*Math.sin(t*29))+.32*m)*Math.sin(t*1.9)*.37),
      click:sample(.11,(t,n,l,m)=>(m*1.7+Math.sin(t*4630)*.54)*Math.exp(-56*t)),
      shell:sample(.43,(t,n)=>(.42*Math.sin(t*24210)+.25*Math.sin(t*16350)+.2*Math.sin(t*11300))*Math.exp(-14*t)+n*Math.exp(-120*t)),
      walk:sample(.29,(t,n,l,m)=>3*l*Math.exp(-18*t)+.28*m*Math.exp(-13*t)+.38*Math.sin(t*377)*Math.exp(-25*t)),
      beat:sample(.51,t=>[0,.18].reduce((s,d)=>s+(t<d?0:Math.sin((t-d)*tau*59)*Math.exp(-20*(t-d))*(d?.62:1)),0)),
      // Short horn pulses and a dull window thump; use the existing muted bus.
      alarm:sample(.27,t=>(Math.sin(tau*790*t)+.43*Math.sin(tau*1100*t))*Math.min(1,t*60)*Math.min(1,(.27-t)*55)),
      bang:sample(.18,(t,n,l,m)=>(2*l+.65*m+.32*Math.sin(tau*180*t))*Math.exp(-28*t)),
      glass:sample(.55,(t,n,l,m)=>(n-m)*Math.exp(-6*t)*(.4+.5*Math.sin(t*177)**2)),
      thunder:sample(2.8,(t,n,l)=>l*3*(1+.42*Math.sin(t*19))*Math.exp(-1.35*t)),
      groans:[groan(72),groan(92),groan(57)],
      hurt:sample(.34,(t,n,l,m)=>(Math.sin(tau*(175*t-130*t*t))+.5*Math.sin(tau*(350*t-260*t*t))+1.4*m)*Math.exp(-9*t)*Math.min(1,t*60)),
      swing:sample(.19,(t,n,l,m)=>(n*.3+m*.8)*Math.sin(Math.PI*Math.min(1,t/.19))*.7),
      smack:sample(.17,(t,n,l,m)=>(3.2*l+m)*Math.exp(-30*t)+n*.35*Math.exp(-90*t)),
      ding:sample(.42,(t,n)=>(Math.sin(tau*1318.5*t)+.42*Math.sin(tau*2637*t)+.18*Math.sin(tau*3951*t))*Math.exp(-10*t)*(1-Math.exp(-t*120))),
      shotgun:sample(.62,(t,n,l,m)=>
        n*1.7*Math.exp(-62*t)+(m*2.2+4.6*l)*Math.exp(-10*t)+Math.sin(tau*(40*t+2.2*(1-Math.exp(-40*t))))*1.08*Math.exp(-11*t)),
      sniper:sample(.8,(t,n,l,m)=>
        n*.85*Math.exp(-170*t)+m*1.45*Math.exp(-30*t)+Math.sin(tau*1730*t)*.52*Math.exp(-48*t)
        +(2.8*l+.8*m)*Math.exp(-8*t)*Math.min(1,t*40)),
      thud:sample(.4,(t,n,l)=>(Math.sin(tau*62*t)*.9+2.5*l)*Math.exp(-13*t)),
      // Chenda drums are synthesized: a sharp stick stroke and a deep drum tone.
      chendaHi:sample(.26,(t,n,l,m)=>{
        const f=212+58*(1-Math.exp(-t*90));
        return (Math.sin(tau*f*t)*1.1+Math.sin(tau*640*t)*.55+Math.sin(tau*1090*t)*.25+n*.9*Math.exp(-80*t))*Math.exp(-17*t)*Math.min(1,t*600);
      }),
      chendaLo:sample(.55,(t,n,l,m)=>{
        const f=86+30*(1-Math.exp(-t*28));
        return (Math.sin(tau*f*t)*1.45+Math.sin(tau*f*2*t)*.35+2.6*l+n*.4*Math.exp(-60*t))*Math.exp(-8.5*t)*Math.min(1,t*260);
      }),
      boom:sample(1.1,(t,n,l,m)=>n*2.2*Math.exp(-24*t)+(m*3+l*5)*Math.exp(-5*t)+Math.sin(tau*(44*t+2*(1-Math.exp(-24*t))))*.9*Math.exp(-4*t)),
      caw:sample(.52,(t,n,l,m)=>{
        const f=tau*(405*t-152*t*t)+.55*Math.sin(97*t);
        return (Math.sin(f)+.6*Math.sin(2*f)+.42*Math.sin(3*f)+m*1.1)*Math.sin(Math.PI*t/.52)**.65;
      }),
      bark:sample(.27,(t,n,l,m)=>{const f=tau*(220*t-170*t*t);return (Math.sin(f)+.66*Math.sin(2*f)+.32*Math.sin(4*f)+1.6*m)*Math.min(1,t*100)*Math.exp(-t*10)}),
      caw:sample(.34,(t,n,l,m)=>{const f=tau*(760*t-150*t*t);return (Math.sin(f)+.55*Math.sin(2*f)+.28*Math.sin(3*f)+1.1*m)*(.6+.4*Math.sin(t*95))*Math.min(1,t*90)*Math.exp(-t*7)}),
      chirp:sample(.22,(t,n,l,m)=>{const f=tau*(1750*t+520*t*t);return (Math.sin(f)+.4*Math.sin(2*f)+.2*m)*Math.sin(t*Math.PI/.22)**2*Math.exp(-t*5)}),
      insect:sample(.3,(t,n)=>(Math.sin(t*4200)+Math.sin(t*4310))*.5*(.5+.5*Math.sin(t*44))*Math.sin(t*Math.PI/.3)),
      whistle:sample(.38,t=>Math.sin(tau*(1400*t+550*t*t))*Math.sin(Math.PI*t/.38)),
      engine:sample(.52,(t,n,l,m)=>{const f=42+7*Math.sin(t*9)+3*Math.sin(t*23);return (Math.sin(tau*f*t)*.55+Math.sin(tau*f*2*t)*.22+2.2*l)*Math.sin(Math.PI*t/.52)**.4}),
      spit:sample(.65,(t,n,l,m)=>(m*2+Math.sin(tau*(125*t-48*t*t)))*Math.sin(Math.PI*t/.65)),
      scream:sample(1,(t,n,l,m)=>(Math.sin(tau*(560*t+90*t*t)+2*Math.sin(35*t))+.4*m)*Math.sin(Math.PI*t)),
      scrape:sample(.55,(t,n,l,m)=>(l*2+m)*Math.sin(Math.PI*t/.55)),
      scratch:sample(.36,(t,n,l,m)=>(2.4*l+.5*m)*Math.sin(Math.PI*Math.min(1,t/.36))*(.6+.4*Math.sin(t*70))),
      cans:sample(.3,(t,n,l,m)=>(Math.sin(t*2600)+.5*Math.sin(t*3900))*Math.exp(-22*t)+m*.8*Math.exp(-40*t)),
      bucket:sample(.42,(t,n,l,m)=>(Math.sin(tau*96*t)*.9+.6*Math.sin(tau*190*t)+n*.4)*Math.exp(-9*t)),
      gate:sample(.62,(t,n,l,m)=>(Math.sin(tau*(150*t+40*t*t))*.4+2*l+.7*m)*Math.sin(t*2.2)*Math.exp(-4*t)),
      leaves:sample(.3,(t,n,l,m)=>(4*l+.8*m)*(.4+.6*Math.sin(t*150)**2)*Math.exp(-11*t)),
      bottles:sample(.4,(t,n)=>(Math.sin(t*3100)+Math.sin(t*4300))*.42*Math.exp(-16*t)*(.4+.6*Math.sin(t*130)**2)),
      stone:sample(.18,(t,n,l,m)=>(2.4*l+.4*m)*Math.exp(-26*t)),
      snarl:sample(.7,(t,n,l,m)=>{
        const f=tau*(115*t+70*t*t);
        return (Math.sin(f)+.6*Math.sin(2*f)+.4*Math.sin(3*f)+1.8*m)*(.6+.4*Math.sin(t*190))*Math.sin(t*Math.PI/.7);
      })
    };
    // Looping rain bed. No end fade, so the loop has no gap.
    const rain=ac.createBuffer(1,24000*4,24000),drops=rain.getChannelData(0);
    let soft=0;
    for(let i=0;i<drops.length;i++){
      const n=Math.random()*2-1;
      soft+=.3*(n-soft);
      drops[i]=soft*.5+(Math.random()<.0015?n*.6:0);
    }
    rainNode=ac.createBufferSource();rainGain=ac.createGain();
    rainNode.buffer=rain;rainNode.loop=true;rainGain.gain.value=.20*rainAmount;
    rainNode.connect(rainGain).connect(bus);rainNode.start();
    voices=horde.map(a=>{
      const source=new T.PositionalAudio(listener);
      source.panner.panningModel='HRTF';
      source.setRefDistance(3).setRolloffFactor(1.16).setDistanceModel('inverse');
      source.setVolume(.68);
      a.head.add(source);
      return {a,source,wait:Math.random()*3};
    });
    loadReal();
  }
  // Small CC0 recordings replace the synthetic clips as soon as they decode.
  function loadReal(){
    if(!ac)return;
    async function read(name){
      const response=await fetch(new URL('../assets/audio/'+name+'.ogg',import.meta.url));
      if(!response.ok)throw Error(name+' HTTP '+response.status);
      return ac.decodeAudioData(await response.arrayBuffer());
    }
    for(const [key,name] of [['shot','shot-rifle'],['shotgun','shot-shotgun'],['sniper','shot-sniper'],['boom','explosion']])
      read(name).then(buffer=>{clips[key]=buffer}).catch(error=>console.warn('Audio fallback',name,error));
    Promise.all(['groan-1','groan-2','groan-3'].map(read))
      .then(buffers=>{
        clips.groans=buffers;
        for(const voice of voices){if(voice.source.isPlaying)voice.source.stop();voice.wait=0}
      })
      .catch(error=>console.warn('Groan fallback',error));
    // CC0 recordings replace the synthetic rain bed and add monsoon frogs.
    read('rain').then(buffer=>{
      if(!ac)return;
      try{rainNode.stop()}catch{}
      rainNode.disconnect();rainGain.disconnect();
      rainNode=ac.createBufferSource();rainNode.buffer=buffer;rainNode.loop=true;
      rainGain=ac.createGain();rainGain.gain.value=.24*rainAmount;
      rainNode.connect(rainGain).connect(bus);rainNode.start();
    }).catch(error=>console.warn('Rain fallback',error));
    Promise.all(['frog-1','frog-2'].map(read))
      .then(buffers=>{clips.frogs=buffers})
      .catch(error=>console.warn('Frog fallback',error));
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
      listener.setMasterVolume(.83*volume);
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
    setVolume(value){
      volume=Math.min(1,Math.max(0,Number.isFinite(value)?value:.8));
      if(ac&&enabled&&!muted)listener.setMasterVolume(.83*volume);
    },
    setAmbience(value){
      ambience=Math.min(2,Math.max(0,Number.isFinite(value)?value:1));
      // Rain amount is controlled by the climate, not regional ambience.
    },
    setTimeOfDay(value){
      dayLight=Math.min(1,Math.max(0,Number.isFinite(value)?value:0));
    },
    setEngine(value){
      engineOn=!!value;if(!engineOn)enginePulse=0;
    },
    setWeather(amount){
      rainAmount=Math.max(0,Math.min(1.3,Number(amount)||0));
      if(rainGain&&ac){
        rainGain.gain.setTargetAtTime(.21*rainAmount,ac.currentTime,.34);
      }
    },
    // Chenda style pattern on every wave start: tha-ka dhum tha-ka dhum.
    chenda(){
      if(!ac||!enabled||muted)return;
      const beat=[[0,'hi'],[.19,'lo'],[.38,'hi'],[.48,'hi'],[.67,'lo'],[.86,'hi'],[.96,'lo']];
      for(const [delay,kind] of beat)one(kind==='hi'?clips.chendaHi:clips.chendaLo,kind==='hi'?.5:.72,kind==='hi'?.96+Math.random()*.08:.94+Math.random()*.08,delay);
    },
    shot(){if(ac)one(clips.shot,.88,.94+Math.random()*.1)},
    shotgun(){if(ac)one(clips.shotgun,.9,.95+Math.random()*.08)},
    sniper(){if(ac)one(clips.sniper,.9,.96+Math.random()*.06)},
    shell(){if(ac&&clink<=0){clink=.075;one(clips.shell,.16,.9+Math.random()*.3)}},
    whistle(){if(ac)one(clips.whistle,.42)},
    caw(distance){if(ac&&enabled&&!muted){const gain=.27*(1-distance/30);one(clips.caw,gain,.94);one(clips.caw,gain*.7,.86,.62)}},
    bark(distance){if(ac&&enabled&&!muted){one(clips.bark,.65*Math.max(.15,1-distance/20),.92);one(clips.bark,.48*Math.max(.15,1-distance/20),1.06,.31)}},
    scratch(distance){if(ac&&enabled&&!muted)one(clips.scratch,.3*Math.max(.2,1-distance/16),.95+Math.random()*.1)},
    noise(kind,distance=4){
      if(!ac||!enabled||muted)return;
      const id=({glass:'glass',cans:'cans',bucket:'bucket',gate:'gate',leaves:'leaves',bottles:'bottles',generator:'buzz',alarm:'alarm',bottle:'glass',stone:'stone'})[kind];
      if(id)one(clips[id],.42*Math.max(.2,1-distance/22),.95+Math.random()*.1);
    },
    caw(distance){if(ac&&enabled&&!muted){const lv=.46*Math.max(.18,1-distance/30);one(clips.caw,lv,.94+Math.random()*.12);one(clips.caw,lv*.72,1.04+Math.random()*.1,.27)}},
    storyCue(key){if(ac&&clips[key])one(clips[key],.42)},
    gateAttack(site='front'){
      if(!ac||!enabled||muted)return;
      const rear=site==='rear';
      one(clips.gate,rear?.62:.58,rear?.78:1.02);
      one(clips.bang,rear?.42:.46,rear?.74:1.07,.13);
    },
    trafficAlarm(distance){if(ac)one(clips.alarm,.45*Math.max(0,1-distance/24))},
    trafficBang(distance){if(ac)one(clips.bang,.48*Math.max(0,1-distance/5))},
    clatter(kind){
      if(!ac||muted||!enabled)return;
      if(kind==='glass'||kind==='bottles'){
        one(clips.glass,.53,kind==='glass'?1.12:.72);one(clips.shell,.24,1.32,.09);
      }else if(kind==='leaves'){
        one(clips.glass,.16,.48);one(clips.walk,.24,1.12,.06);
      }else if(kind==='gate'){
        one(clips.scrape,.45,.72);one(clips.bang,.44,.8,.21);
      }else{
        one(clips.bang,.45,kind==='bucket'?.66:1.18);
        one(clips.shell,kind==='stone'?.13:.46,kind==='cans'?1.36:.69,.08);
      }
    },
    glass(){if(ac)one(clips.glass,.5)},
    click(rate=1){if(ac)one(clips.click,.54,rate)},
    storm(){thunder=.55+Math.random()*.9},
    hurt(){if(ac)one(clips.hurt,.7,.9+Math.random()*.2)},
    swing(){if(ac)one(clips.swing,.65,.95+Math.random()*.1)},
    smack(){if(ac)one(clips.smack,.6,.85+Math.random()*.3)},
    ding(){if(ac)one(clips.ding,.62)},
    thud(){if(ac)one(clips.thud,.65,.9+Math.random()*.2,.45)},
    boom(){if(ac)one(clips.boom,.95,.95+Math.random()*.08)},
    snarl(actor){
      if(!ac||!enabled||muted)return;
      const voice=voices.find(x=>x.a===actor);
      if(!voice)return;
      const {source}=voice;
      if(source.isPlaying)source.stop();
      source.setBuffer(clips[({spitter:'spit',screamer:'scream',crawler:'scrape'})[actor.kind]]||clips.snarl);source.setPlaybackRate((actor.kind==='runner'?1.28:actor.kind==='tank'?.71:.94)+Math.random()*.13);
      source.play();voice.wait=2;
    },
    reset(){foot=pulse=clink=thunder=0;enginePulse=0},
    update(dt,speed,hp,crouching){
      if(!ac||!enabled||muted)return;
      clink-=dt;
      if(engineOn&&(enginePulse-=dt)<=0){enginePulse=.5;one(clips.engine,.36,.9+Math.random()*.05)}
      if(thunder>0&&(thunder-=dt)<=0)one(clips.thunder,.66);
      if(dayLight>.55){
        birdTimer-=dt;
        if(birdTimer<=0){birdTimer=2.6+Math.random()*4.8;one(clips.chirp,.16,.9+Math.random()*.3)}
      }else{
        insectTimer-=dt;
        if(insectTimer<=0){insectTimer=1.3+Math.random()*2.4;one(clips.insect,.09*Math.min(1.2,.7+ambience*.3),.92+Math.random()*.2)}
        frogTimer-=dt*Math.max(.2,ambience)*(.7+.45*rainAmount);
        if(frogTimer<=0){
          frogTimer=3.6+Math.random()*5.5;
          if(clips.frogs.length)one(clips.frogs[Math.floor(Math.random()*clips.frogs.length)],.2*Math.min(1.25,.55+ambience*.4),.88+Math.random()*.28);
        }
      }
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
        source.setVolume(.68*(1-.23*Math.min(1,rainAmount)));
        source.setBuffer(clips[({spitter:'spit',screamer:'scream',crawler:'scrape'})[a.kind]]||clips.groans[id]);source.setPlaybackRate((a.kind==='runner'?1.15:a.kind==='tank'?.74:.92)+Math.random()*.14);
        source.play();
        voice.wait=(a.kind==='runner'?2.5:4)+Math.random()*3;
      }
    }
  };
}
