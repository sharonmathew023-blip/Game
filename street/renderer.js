import * as T from '../vendor/three.module.min.js';
import { field, weathering, v, min, max, clamp, sin, cos, setMaxAnisotropy } from './geometry.js?v=dz6';
import * as shader from './shaders.js?v=dz62';
import {createProceduralArray} from './textures.js?v=dz3';
import {openingClimate} from './climate.js?v=dz59';
import {qualityProfile} from './quality.js?v=dz1';

const u=value=>({value});
export function rendererFor(canvas) {
  const options={alpha:false,antialias:false,powerPreference:'high-performance'};
  const gl2=canvas.getContext('webgl2',options);
  const gl=gl2||canvas.getContext('webgl',options)||canvas.getContext('experimental-webgl',options);
  if(!gl)throw Error('WebGL is unavailable. Open in a browser with hardware acceleration enabled.');
  if(!gl2&&(!gl.getExtension('ANGLE_instanced_arrays')||!gl.getExtension('OES_element_index_uint')||
     !gl.getExtension('OES_texture_float')||!gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS)))
    throw Error('This WebGL 1 device lacks required geometry support. Try an updated browser.');
  // The high-quality surface uses 7 fragment samplers including both shadow maps.
  let compatibility=!gl2||gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS)<7;
  const diagnostics={webgl:gl2?2:1,fragmentUnits:gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS),
    compatibility,shaderErrors:[],reason:compatibility?'WebGL compatibility mode':''};
  let shaderFailed=false;

  const renderer=new T.WebGLRenderer({canvas,context:gl});
  renderer.debug.onShaderError=(gpu,program,vertex,fragment)=>{
    const message=[gpu.getProgramInfoLog(program),gpu.getShaderInfoLog(vertex),gpu.getShaderInfoLog(fragment)].filter(Boolean).join(' | ');
    diagnostics.shaderErrors.push(message||'Shader link failed');shaderFailed=true;
    console.error('Dead Zone shader error',message);
  };
  renderer.shadowMap.enabled=!compatibility;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.autoClear=false;
  const scene=new T.Scene(), gunScene=new T.Scene(), camera=new T.PerspectiveCamera(62,1,.036,155);
  camera.rotation.order='YXZ';
  const gunCamera=new T.PerspectiveCamera(58,1,.026,4);
  const quad=new T.Mesh(new T.PlaneGeometry(2,2));
  quad.frustumCulled=false;
  const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1);
  function pass(fragmentShader,uniforms){
    return new T.ShaderMaterial({fragmentShader,uniforms,vertexShader:shader.screenVertex,depthTest:false,depthWrite:false});
  }
  function drawPass(target,mat) {
    renderer.setRenderTarget(target);
    quad.material=mat;
    renderer.render(quad,ortho);
  }
  const hdr=!!gl2&&!compatibility&&!!gl.getExtension('EXT_color_buffer_float');
  const makeTarget=(depthBuffer=false,w=1,h=1)=>new T.WebGLRenderTarget(w,h,{
    type:hdr?T.HalfFloatType:T.UnsignedByteType,depthBuffer
  });
  const env=makeTarget(false,768,384);
  const seed=u(field()), bake=pass(shader.skyBake,{field:seed});
  drawPass(env,bake);
  const skyReady=!shaderFailed;
  bake.dispose();
  env.texture.wrapS=T.RepeatWrapping;
  const target=makeTarget(true), mist=makeTarget(), bright=makeTarget(), blur=makeTarget();
  if(!compatibility)target.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);
  // Pack the procedural maps into one sampler. The unused photo samplers
  // are no longer loaded; anisotropy follows the device capability.
  let maxAniso=1;
  try{maxAniso=renderer.capabilities.getMaxAnisotropy?.()||1}catch{}
  setMaxAnisotropy(maxAniso);
  const proc=compatibility?null:createProceduralArray(T,maxAniso);
  const uniforms={
    procSurface:u(proc),lightning:u(0),torch:u(false),quality:u(1),
    bloomStrength:u(.81),simpleGrade:u(0),
    time:u(0),field:seed,sky:u(env.texture),
    concrete:u(compatibility?null:weathering(false)),asphalt:u(compatibility?null:weathering(true)),
    lamps:u([v(-2.59,5.35,-9),v(3.63,5.56,-13.6)]),
    head:u([v(),v()]),beamDir:u(v()),tails:u([v(),v()]),barrel:u(v(4.25,1.1,-6.35)),
    power:u(new T.Vector2(1,1)),flash:u(0),flashPoint:u(v()),
    zbuffer:u(target.depthTexture),image:u(target.texture),
    orient:u(new T.Matrix3()),frustum:u(new T.Vector2()),
    pixel:u(new T.Vector2()),clipZ:u(new T.Vector2(camera.near,camera.far)),
    haze:u(mist.texture),bloom:u(blur.texture),
    turn:u(new T.Vector2()),wound:u(0),fog:u(.5),rain:u(0),
    day:u(0),twilight:u(0),cloudCover:u(.5),wetness:u(.2),lightScale:u(1),stormLevel:u(0),
    sceneFill:u(0),interiorBounds:u(new T.Vector4(1,0,1,0)),interiorTop:u(0),weatherEffects:u(true),volumeEnabled:u(false),
    skyZenith:u(v()),skyHorizon:u(v()),sunDir:u(v()),moonDir:u(v()),
    ambientLight:u(v()),sunLight:u(v()),airColor:u(v())
  };
  function surface(viewModel){
    const material=new T.ShaderMaterial({
      lights:!compatibility,
      uniforms:{...T.UniformsUtils.clone(T.UniformsLib.lights),...uniforms,viewModel:u(viewModel),legacyBoneSize:u(4)},
      vertexShader:gl2?shader.surfaceVertex:shader.legacySurfaceVertex,fragmentShader:compatibility?shader.safeSurfaceFragment:shader.surfaceFragment
    });
    if(!gl2)material.onBeforeRender=(_r,_s,_c,_g,object)=>{
      if(!object.isSkinnedMesh)return;
      const skeleton=object.skeleton;
      if(!skeleton.boneTexture)skeleton.computeBoneTexture();
      material.uniforms.legacyBoneSize.value=skeleton.boneTexture.image.width;
      material.uniformsNeedUpdate=true;
    };
    return material;
  }
  const world=surface(false),weapon=surface(true);
  const sky=new T.Mesh(new T.BoxGeometry(2,2,2),new T.ShaderMaterial({
    uniforms,vertexShader:shader.skyVertex,fragmentShader:shader.skyFragment,
    depthWrite:false,side:T.BackSide
  }));
  sky.frustumCulled=false; sky.renderOrder=-10; scene.add(sky);
  sky.visible=skyReady;
  function setClimate(state,effects=true,areaFog=1,areaRain=1){
    for(const key of ['skyZenith','skyHorizon','sunDir','moonDir','airColor','sunLight'])uniforms[key].value.fromArray(state[key]);
    uniforms.ambientLight.value.fromArray(state.ambient);
    for(const key of ['day','twilight'])uniforms[key].value=state[key];
    uniforms.cloudCover.value=state.cloud;uniforms.wetness.value=state.wet;
    uniforms.lightScale.value=state.lights;uniforms.stormLevel.value=state.storm;
    uniforms.fog.value=state.fog*areaFog;uniforms.rain.value=state.rain*areaRain;
    uniforms.weatherEffects.value=effects;
    if(scene.background)scene.background.setRGB(...state.skyHorizon);
  }
  setClimate(openingClimate());
  function activateCompatibility(reason){
    compatibility=true;diagnostics.compatibility=true;diagnostics.reason=reason;
    renderer.shadowMap.enabled=false;
    for(const mat of [world,weapon]){
      mat.lights=false;mat.fragmentShader=shader.safeSurfaceFragment;mat.needsUpdate=true;
    }
    sky.visible=skyReady;scene.background=new T.Color().setRGB(...uniforms.skyHorizon.value.toArray());
    for(const light of lights)light.castShadow=false;
    console.info('Dead Zone compatibility renderer',reason);
  }
  const mobile=matchMedia('(pointer:coarse)').matches;
  const lights=uniforms.lamps.value.map(pos=>{
    const s=new T.SpotLight(0xc3ffec,1,14,1.061,.5);
    s.position.copy(pos); s.target.position.set(pos.x,0,pos.z);
    s.castShadow=true;
    s.shadow.mapSize.setScalar(mobile?512:1024); s.shadow.camera.near=.21;
    scene.add(s,s.target);
    return s;
  });
  function setLamps(points){
    if(!Array.isArray(points))return;
    points.slice(0,2).forEach((p,i)=>{
      uniforms.lamps.value[i].set(p[0],p[1],p[2]);
      lights[i].position.set(p[0],p[1],p[2]);
      lights[i].target.position.set(p[0],0,p[2]);
      lights[i].target.updateMatrixWorld();
    });
  }
  const fogPass=pass(shader.volume,uniforms);
  const blurX=pass(shader.blur,{image:uniforms.image,axis:u(new T.Vector2()),extract:u(true)});
  const blurY=pass(shader.blur,{image:u(bright.texture),axis:u(new T.Vector2()),extract:u(false)});
  const finalPass=pass(shader.finish,uniforms);
  const detail=[];
  let maxPixels,goal,frame=0,checkedTarget=false,checkedDraw=false;
  function quality(level){
    level=Math.max(0,Math.min(2,Number(level)|0));
    uniforms.quality.value=level;
    const profile=qualityProfile(level);
    uniforms.bloomStrength.value=profile.bloom;
    uniforms.simpleGrade.value=profile.grade==='simple'?1:0;
    maxPixels=[395000,mobile?690000:1120000,mobile?1120000:2073600][level];
    goal=maxPixels;
    // Low uses blob contact shades only; Medium/High use real shadow maps.
    renderer.shadowMap.enabled=!compatibility&&profile.shadowMap>0;
    for(const light of lights){
      const shadow=light.shadow;
      light.castShadow=!compatibility&&profile.shadowMap>0;
      shadow.mapSize.setScalar(profile.shadowMap||256);
      if(shadow.camera){shadow.camera.far=profile.shadow==='wide'?24:14;shadow.camera.updateProjectionMatrix()}
      shadow.map?.dispose();shadow.map=null;
    }
    renderer.shadowMap.autoUpdate=false;
    renderer.shadowMap.needsUpdate=true;
    samples=sum=frame=0;size();
  }
  function size(){
    const w=canvas.clientWidth||1,h=canvas.clientHeight||1;
    const ratio=min(window.devicePixelRatio||1,1.7,Math.sqrt(goal/(w*h)));
    const width=max(1,Math.round(w*ratio)),height=max(1,Math.round(h*ratio));
    renderer.setSize(width,height,false);
    camera.aspect=gunCamera.aspect=w/h;
    camera.fov=62+clamp(1.28-w/h,0,.94)*22;
    gunCamera.fov=58+clamp(1.1-w/h)*21;
    camera.updateProjectionMatrix(); gunCamera.updateProjectionMatrix();
    if(compatibility)return;
    target.setSize(width,height);
    checkedTarget=checkedDraw=false;
    const scale=uniforms.quality.value===0?5:3;
    for(const t of [mist,bright,blur])t.setSize(Math.ceil(width/scale),Math.ceil(height/scale));
    uniforms.pixel.value.set(1/width,1/height);
    blurX.uniforms.axis.value.set(2/bright.width,0);
    blurY.uniforms.axis.value.set(0,2/bright.height);
  }
  addEventListener('resize',size);
  const camRot=new T.Matrix4(), dir=v();
  let samples=0,sum=0;
  if(compatibility)activateCompatibility(diagnostics.reason);
  if(shaderFailed&&!compatibility)activateCompatibility('Sky shader failed');
  quality(mobile?1:2);
  function direct(){
    renderer.setRenderTarget(null);renderer.clear();
    renderer.render(scene,camera);
    renderer.clearDepth();
    gunCamera.position.copy(camera.position);gunCamera.quaternion.copy(camera.quaternion);
    renderer.render(gunScene,gunCamera);
  }
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();diagnostics.contextLost=true;});
  canvas.addEventListener('webglcontextrestored',()=>{
    diagnostics.contextLost=false;activateCompatibility('Graphics context restored');size();
  });

  function render(time,realDt) {
    // Adapt after a sustained sample. Ignore start-up and background tab throttling.
    if(realDt>0&&realDt<.23&&time>1.5){
      sum+=realDt;
      if(++samples===42){
        const before=goal;
        if(sum>1.26)goal=max(215000,goal*.77);
        else if(sum<.82)goal=min(maxPixels,goal*1.13);
        if(goal!==before)size();
        sum=0;samples=0;
      }
    }
    for(const mesh of detail)mesh.visible=uniforms.quality.value!==0;
    uniforms.time.value=time;
    const lamp=(t)=>1+.042*sin(t*39.)+.026*cos(t*61.)-(sin(t*2.14)+cos(t*3.044)>1.63?.34+.264*sin(50*t):0);
    uniforms.power.value.set(lamp(time),lamp(time+7.44));
    for(let i=0;i<2;i++)lights[i].intensity=uniforms.power.value.getComponent(i)*uniforms.lightScale.value;
    camera.updateMatrixWorld();
    uniforms.orient.value.setFromMatrix4(camRot.extractRotation(camera.matrixWorld));
    const tan=1/camera.projectionMatrix.elements[5];
    uniforms.frustum.value.set(tan*camera.aspect,tan);
    uniforms.flashPoint.value.copy(camera.position).addScaledVector(camera.getWorldDirection(dir),.83);
    if(compatibility){direct();return}
    // Both passes share a colour target. Reserve the first slice of depth for the arms.
    renderer.setRenderTarget(target);
    if(!checkedTarget){
      checkedTarget=true;
      if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){
        activateCompatibility('Incomplete HDR framebuffer');direct();return;
      }
    }
    renderer.clear();
    if(renderer.shadowMap.enabled&&frame++%[4,2,1][uniforms.quality.value]===0)renderer.shadowMap.needsUpdate=true;
    renderer.render(scene,camera);
    gunCamera.position.copy(camera.position); gunCamera.quaternion.copy(camera.quaternion);
    gl.depthRange(0,.53);
    renderer.render(gunScene,gunCamera);
    gl.depthRange(0,1);
    // Low/off/clear conditions use the same analytic distance visibility
    // in the surface shader. Eliminate entire expensive fullscreen passes.
    uniforms.volumeEnabled.value=uniforms.quality.value>0&&uniforms.weatherEffects.value&&uniforms.fog.value>.31;
    if(uniforms.volumeEnabled.value){
      ortho.position.copy(camera.position);
      drawPass(mist,fogPass);
      ortho.position.setScalar(0);
    }
    if(uniforms.bloomStrength.value>0){drawPass(bright,blurX);drawPass(blur,blurY)}
    drawPass(null,finalPass);
    // Three reports link errors without throwing. Recover in the same frame.
    if(shaderFailed){activateCompatibility('Full shader failed to link');direct();return}
    if(!checkedDraw){
      checkedDraw=true;
      const error=gl.getError();
      if(error!==gl.NO_ERROR&&!gl.isContextLost()){
        diagnostics.drawError=error;
        activateCompatibility('GPU draw error '+error);direct();
      }
    }

  }
  return {renderer,render,quality,detail,scene,gunScene,camera,gunCamera,world,weapon,uniforms,lights,setLamps,setClimate,diagnostics};
}
