import * as T from '../vendor/three.module.min.js';
import {random,max} from './geometry.js?v=dz6';
import {rainSegments} from './quality.js?v=dz1';

// One GPU batch for falling drops and spray. Each streak spends the last
// fraction of its cycle bouncing off the pavement under the same XZ point.
export function storm({scene,uniforms},sound,options={}){
  const randomRange=random(221),coords=[],phase=[];
  for(let i=0;i<4800;i++){
    const x=randomRange(-6,6),z=randomRange(-34,14),delay=randomRange(),speed=randomRange(1.18,1.67);
    for(let end=0;end<2;end++){
      coords.push(x,end,z);phase.push(delay,speed);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  geometry.setAttribute('phase',new T.Float32BufferAttribute(phase,2));
  const rain=new T.LineSegments(geometry,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{time:uniforms.time,lightning:uniforms.lightning,rainAmount:uniforms.rain,day:uniforms.day},
    vertexShader:`
      uniform float time,lightning,rainAmount,day;
      attribute vec2 phase;
      varying float intensity;
      void main(){
        float t=fract(phase.x+time*phase.y);
        vec3 p=position;
        float tip=p.y;
        if(t<.84){
          p.y=(.84-t)*10.+tip*(phase.y*.165);
          p.x-=p.y*.105;
          intensity=(.30-.268*tip)*(.65+lightning);
        }else{
          float f=(t-.84)*6.25;
          p.y=.018+f*(1.-f)*(.36-.154*tip);
          p.x+=f*(phase.x-.5)*.23;
          intensity=.31*(1.-f);
        }
        vec4 eye=modelViewMatrix*vec4(p,1.);
        intensity*=smoothstep(.55,2.,-eye.z)*(1.-smoothstep(8.,20.,-eye.z))*min(1.,rainAmount)*mix(1.,.65,day);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      varying float intensity;
      void main(){gl_FragColor=vec4(.57,.79,.9,intensity);}
    `
  }));
  rain.frustumCulled=false;rain.renderOrder=3;scene.add(rain);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let wait=6,strike=0;
  return (dt,follow=null)=>{
    rain.position.set(follow?Math.round(follow.x/4)*4:0,0,follow?Math.round(follow.z/6)*6+10:0);
    const amount=uniforms.rain.value,effects=uniforms.weatherEffects.value;
    rain.visible=effects&&amount>.035;
    geometry.setDrawRange(0,rain.visible?Math.min(9600,2*Math.floor(rainSegments(uniforms.quality.value,amount)/2)):0);
    if(uniforms.stormLevel.value<.7){
      wait=5;strike=0;uniforms.lightning.value=0;return;
    }
    wait-=dt;
    if(wait<=0){
      wait=10+Math.random()*11;strike=.42;
      sound.storm();
    }
    strike=max(0,strike-dt);
    const flash=strike>.25?(strike-.25)*5.8:Math.sin(strike*12.56)*.42;
    const allowed=effects&&(options.flash?options.flash():true);
    uniforms.lightning.value=flash*(allowed?1:0)*(reduced?.18:1);
  };
}
