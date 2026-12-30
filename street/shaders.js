// Rendering works in artist-tuned HDR values until the last display pass.
export const screenVertex=`
varying vec2 tex;
void main(){
  tex=uv;
  gl_Position=vec4(position.xy,0.,1.);
}`;

const fields=`
uniform sampler2D field;
float noise(vec2 x){
  vec2 u=fract(x);
  u=u*u*(3.-2.*u);
  return texture2D(field,(floor(x)+u+.5)/256.).r;
}
float fbm(vec2 p){
  mat2 m=mat2(1.64,1.33,-1.33,1.64);
  float t=.51*noise(p);
  p=m*p; t+=.255*noise(p);
  p=m*p; t+=.128*noise(p);
  p=m*p; t+=.064*noise(p);
  return t+.032*noise(m*p);
}`;

// A small baked cloud/star mask, shared by the sky and existing reflection
// sampler. The runtime changes a few uniforms; no sky bake per frame.
const skyLookup=`
uniform sampler2D sky;
uniform float lightning,day,cloudCover,twilight;
uniform vec3 skyZenith,skyHorizon,sunDir,moonDir;
vec3 skyColor(vec3 d) {
  float h=max(0.,d.y);
  vec2 uv=vec2(atan(d.x,-d.z)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31831+.5);
  vec3 mask=texture2D(sky,vec2(fract(uv.x+time*.00024),uv.y)).rgb;
  float clouds=smoothstep(.67-cloudCover*.40,.84-cloudCover*.38,mask.r)*smoothstep(.02,.16,h);
  float sun=length(d-sunDir),moon=length(d-moonDir);
  vec3 color=mix(skyHorizon,skyZenith,smoothstep(.015,.78,h));
  vec3 gold=mix(vec3(1.,.39,.12),vec3(1.,.86,.59),1.-twilight);
  float sunlight=smoothstep(-.06,.06,sunDir.y);
  float moonlight=smoothstep(-.03,.08,moonDir.y)*(1.-day);
  color+=gold*exp(-sun*3.8)*(.24+.32*twilight)*sunlight;
  color+=gold*(1.-smoothstep(.024,.030,sun))*sunlight*1.35;
  color+=vec3(.47,.62,.84)*exp(-moon*8.)*moonlight*.35;
  color+=vec3(.76,.85,.98)*(1.-smoothstep(.019,.024,moon))*moonlight;
  color+=vec3(.69,.80,1.)*mask.g*(1.-day)*(1.-clouds)*smoothstep(.08,.27,h)*.82;
  vec3 cloudTint=mix(vec3(.055,.073,.115),vec3(.76,.79,.82),day);
  cloudTint=mix(cloudTint,skyHorizon,twilight*.56);
  cloudTint*=mix(.60,1.06,mask.b);
  color=mix(color,cloudTint,clouds*(.48+.50*cloudCover));
  color=mix(skyHorizon*.56,color,smoothstep(-.17,.014,d.y));
  return color+vec3(.48,.62,.82)*lightning;
}`;

// Static, repeatable spherical cloud mask; stars are tiny baked points rather
// than another texture or per-fragment procedural loop in the live render.
export const skyBake=fields+`
varying vec2 tex;
float stars(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){
  vec2 angles=(tex-.5)*vec2(6.2831853,3.14159265);
  vec3 d=vec3(sin(angles.x)*cos(angles.y),sin(angles.y),-cos(angles.x)*cos(angles.y));
  vec2 p=d.xz/(max(.05,d.y)+.34)*4.8;
  float t=fbm(p*.74+23.);
  float clouds=fbm(p*vec2(1.04,1.32)+t*2.7);
  float thin=fbm(p*1.76+15.);
  vec2 cell=floor(tex*vec2(768.,384.));
  float star=step(.997,stars(cell))*smoothstep(.0,.12,d.y);
  gl_FragColor=vec4(clouds,star,thin,1.);
}`;
export const skyVertex=`
varying vec3 look;
void main(){
  look=position;
  gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;
}`;
export const skyFragment='uniform float time;\n'+skyLookup+`
varying vec3 look;
void main() {
  vec3 d=normalize(look);
  gl_FragColor=vec4(skyColor(d),1.);
}`;

export const surfaceVertex=`
#include <common>
#include <shadowmap_pars_vertex>
#include <skinning_pars_vertex>
attribute vec4 paint;
varying vec3 wp,wn,local;
varying vec4 tint;
void main(){
  vec3 transformed=position;
  vec3 objectNormal=normal;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  #ifdef USE_INSTANCING
    transformed=(instanceMatrix*vec4(transformed,1.)).xyz;
    objectNormal=mat3(instanceMatrix)*objectNormal;
  #endif
  local=position;
  tint=paint;
  wn=normalize(mat3(modelMatrix)*objectNormal);
  wp=(modelMatrix*vec4(transformed,1.)).xyz;
  #if NUM_SPOT_LIGHT_COORDS > 0
    vSpotLightCoord[0]=spotLightMatrix[0]*vec4(wp+wn*.027,1.);
  #endif
  #if NUM_SPOT_LIGHT_COORDS > 1
    vSpotLightCoord[1]=spotLightMatrix[1]*vec4(wp+wn*.027,1.);
  #endif
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}`;

const shared=`
uniform float time,fog;
uniform float wetness,rain,lightScale,sceneFill;
uniform bool weatherEffects;
uniform vec3 airColor,ambientLight,sunLight;
uniform vec3 lamps[2],head[2],beamDir;
uniform vec2 power;
uniform vec3 barrel;
float cone(vec3 p,vec3 at,vec3 axis,float width,float len) {
  vec3 v=p-at;
  float along=dot(v,axis);
  float r=max(.04,width*along+.135);
  vec3 ortho=v-along*axis;
  return (1.-smoothstep(.03,1.,dot(ortho,ortho)/(r*r)))*step(.001,along)*(1.-smoothstep(.5,len,along));
}
float atten(vec3 d,float k){
  return 1./(1.+k*dot(d,d));
}
`;

export const surfaceFragment=fields+shared+skyLookup+`
#include <common>
#include <packing>
#include <shadowmap_pars_fragment>
varying vec3 wp,wn,local;
varying vec4 tint;
uniform sampler2D concrete,asphalt;
uniform highp sampler2DArray procSurface;
vec4 tile(float layer,vec2 uv){return texture(procSurface,vec3(uv,layer));}
uniform bool torch;
uniform vec4 interiorBounds;
uniform float interiorTop;
uniform vec3 flashPoint;
uniform float flash;
uniform vec3 tails[2];
uniform bool viewModel;
vec3 pool(vec3 pos, vec3 n, vec3 eye, float shadow, float strength, float gloss) {
  vec3 d=pos-wp;
  vec3 l=normalize(d);
  float k=smoothstep(.42,.81,l.y)*atten(d,.053)*strength*shadow;
  return vec3(.61,1.,.904)*k*(max(0.,dot(n,l))*1.42+pow(max(0.,dot(n,normalize(eye+l))),23.)*gloss);
}
// Light columns reflected off water with a broadened vertical specular lobe.
float streak(vec3 at,vec3 n,vec3 eye, float rough) {
  vec3 to=at-wp;
  vec3 h=normalize(normalize(to)+eye);
  vec3 d=h-n;
  float ax=dot(normalize(eye.xz+vec2(1e-5)),d.xz);
  float ay=length(d.xz-normalize(eye.xz+vec2(1e-5))*ax);
  float r=.035+.19*rough;
  return (1.-smoothstep(0.,r*2.,ay))*(1.-smoothstep(.0,.55,abs(ax)))*atten(to,.029);
}
void main(){
  vec3 N=normalize(wn), V=normalize(cameraPosition-wp);
  vec3 c=tint.rgb;
  int k=int(tint.a+.5);
  vec3 nn=abs(N);
  vec3 coord=(viewModel||k==5||k==6)?local:wp;
  // Project wall UVs along the true horizontal tangent. Picking a single
  // world axis stretches textures on rotated walls. Use uniform world scale
  // and a gentler normal perturbation to stop the noisy, smeared look.
  vec3 horiz=(!viewModel&&(k==1||k==15))?normalize(vec3(-wn.z,0.,wn.x)+vec3(1e-5,0.,0.)):vec3(0,0,1);
  vec2 u=nn.y>.65?coord.xz:(!viewModel&&(k==1||k==15))?vec2(dot(coord,horiz),coord.y):(nn.x>nn.z?coord.zy:coord.xy);
  vec3 T=nn.y>.65?vec3(1,0,0):horiz;
  vec3 B=nn.y>.65?vec3(0,0,1):vec3(0,1,0);
  bool ground=(k==2||k==14);
  float rough=.76,gloss=.08,wet=0.;
  float detail=(k==5||k==6||viewModel)?1.55:.255;
  vec4 tex=texture2D(concrete,u*detail);
  vec3 norm=N;
  if(k==1||k==15){
    vec3 wallT=tile(5.0,u*vec2(.42,.34)).rgb;
    vec3 stoneT=tile(4.0,u*vec2(.62,.5)).rgb;
    vec3 tileT=tile(6.0,u*vec2(.9,.62)).rgb;
    float red=smoothstep(.1,.28,tint.r-max(tint.g,tint.b));
    float isStone=k==15?1.:0.;
    wallT=mix(wallT,stoneT,isStone);
    wallT=mix(wallT,tileT,red*(1.-isStone));
    c*=.45+wallT*1.1;
    float weather=texture2D(concrete,u*.11).z;
    // Use slow weather staining and a little fine grain only. The old strong
    // concrete crack layer made walls look noisy and stretched.
    c*=.82+weather*.3;
    c*=.93+.1*tex.z;
    vec2 perturb=tex.xy-.5;
    if(k==15) {
      vec2 grid=u*vec2(2.7,6.6);
      grid.x+=.5*mod(floor(grid.y),2.);
      vec2 f=fract(grid);
      vec2 edge=min(f,1.-f);
      c*=.72+noise(floor(grid))*.45;
      c=mix(c,vec3(.25,.23,.203),(1.-smoothstep(.015,.058,min(edge.x*2.,edge.y)))*.56);
      perturb+=sign(.5-f)*(1.-smoothstep(vec2(.025),vec2(.094),edge))*.35;
    }
    norm=normalize(N+.3*(T*perturb.x+B*perturb.y));
  }else if(ground){
    vec4 a=texture2D(asphalt,wp.xz*.275);
    vec4 b=texture2D(asphalt,wp.xz*vec2(.087,.143));
    // Pick a procedural surface from the baked colour: tar, mud or grass.
    vec3 roadT=tile(0.0,wp.xz*.26).rgb;
    vec3 mudT=tile(1.0,wp.xz*.36).rgb;
    vec3 grassT=tile(2.0,wp.xz*.5).rgb;
    float brown=smoothstep(.1,.38,(tint.r-tint.g)*1.9+(tint.r-tint.b)*.85);
    float green=smoothstep(.05,.2,tint.g-tint.r);
    vec3 groundT=mix(roadT,mudT,brown);
    groundT=mix(groundT,grassT,green);
    // Stained concrete slabs across the bus stand yard.
    if(wp.z<-112.)groundT=mix(groundT,tile(10.0,wp.xz*.34).rgb,.62);
    c*=.5+groundT*1.42;
    float puddle=noise(wp.xz*vec2(.6,.76))+b.a*.76+.28*noise(wp.xz*3.2);
    wet=(1.-smoothstep(.82,1.26,puddle))*wetness;
    rough=mix(.39+.51*a.a,.07+.12*a.a,wet);
    float strength=mix(.91,.085,wet);
    norm=normalize(N+vec3((a.x-.5)*strength,0.,(a.y-.5)*strength));
    // Travelling highlights on wet patches. Offset each cell's impact time.
    if(weatherEffects&&rain>.035){
    vec2 uv=wp.xz*2.45;
    float phase=fract(time*1.98+noise(floor(uv)*1.71)*7.);
    vec2 d=fract(uv)-.5;
    float ring=(1.-smoothstep(.006,.046,abs(length(d)-phase*.46)))*(1.-phase)*wet*min(1.,rain);
    norm=normalize(norm+vec3(d.x,0.,d.y)*ring*.69);
    c+=vec3(.08,.14,.15)*ring;
    }
    float tire=abs(abs(fract((wp.x+.28)/3.6)-.5)-.22);
    c*=max(.07,a.b*1.34+b.b*.84-.55)*(.8+.27*smoothstep(0.,.07,tire));
    if(k==14) c=mix(vec3(.161,.158,.148),c,smoothstep(.21,.45,a.b+b.b*.42-.51));
    c*=1.-wet*.39;
    gloss=.4+wet;
  }else if(k==3||k==7){
    vec4 a=texture2D(asphalt,u*(viewModel?3.51:.54));
    float rust=smoothstep(.48,.78,a.a+.35*(.57-tex.z));
    c=mix(c,vec3(.40,.171,.069)*(.56+a.b*.69),rust*(k==3?.95:.13));
    rough=k==3?.33+.66*rust:.29+.34*a.a;
    c*=.55+.58*a.b+.14*tex.b;
    if(k==7){
      // Scratched vehicle paint and worn steel.
      c*=.68+.48*tile(8.0,u*vec2(.85,.7)).rgb;
    }else{
      // Dark neutral metal gets shutter slat shading, rust keeps its grain.
      float sat=max(tint.r,max(tint.g,tint.b))-min(tint.r,min(tint.g,tint.b));
      float grey=1.-smoothstep(.04,.1,sat);
      vec3 shut=tile(7.0,u*vec2(.7,.55)).rgb;
      c*=mix(vec3(1.),.52+shut*.72,grey*.85);
    }
    norm=normalize(N+((a.x-.5)*T+(a.y-.5)*B)*(k==3?.72:.21));
    gloss=1.-rough;
  }else if(k==4){
    gloss=1.; rough=.15;
    c*=.72+.44*tile(11.0,u*.9).rgb;
  }else if(k==5||k==6){
    float gash=1.-smoothstep(.18,.38,tex.b+.27*(noise(u*17.)-.54));
    c*=.51+.71*tex.z;
    if(k==6)c*=.78+.34*tile(9.0,u*1.35).r;
    else c*=.86+.24*tile(5.0,u*.9).r;
    c=mix(c,vec3(.248,.026,.021),gash*.97);
    norm=normalize(N+((tex.x-.5)*T+(tex.y-.5)*B)*.34);
    gloss=k==5?.23:.034;
  }
  float s0=1.,s1=1.;
  #if defined(USE_SHADOWMAP) && NUM_SPOT_LIGHT_SHADOWS > 1
    if(!viewModel) {
      s0=getShadow(spotShadowMap[0],spotLightShadows[0].shadowMapSize,-.00045,1.,vSpotLightCoord[0]);
      s1=getShadow(spotShadowMap[1],spotLightShadows[1].shadowMapSize,-.00045,1.,vSpotLightCoord[1]);
    }
  #endif
  float fres=pow(1.-max(0.,dot(norm,V)),3.);
  vec3 sunset=sunLight;
  vec3 key=normalize(mix(moonDir,sunDir,step(0.,sunDir.y)));
  vec3 light=ambientLight*(1.12+.36*norm.y);
  light+=sunset*(.11+.86*max(dot(norm,key),0.));
  vec3 p0=pool(lamps[0],norm,V,s0,power.x,gloss), p1=pool(lamps[1],norm,V,s1,power.y,gloss);
  light+=(p0+p1)*lightScale;
  light+=vec3(.29,.54,.48)*atten(wp-vec3(-2.,4.,-24.),.034);
  light+=vec3(1.,.225,.093)*atten(wp-vec3(-6.66,5.7,-13.),.175)*1.48;
  light+=vec3(1.,.34,.058)*atten(wp-barrel,.483)*(1.26+.32*sin(time*12.1));
  vec3 extra=vec3(0.);
  for(int i=0;i<2;i++){
    vec3 l=head[i]-wp;
    float beam=cone(wp,head[i],beamDir,.42,13.);
    light+=vec3(1.,.828,.536)*(beam*(.39+2.3*max(0.,dot(norm,normalize(l))))+.63*atten(l,.84));
    light+=vec3(1.,.076,.015)*.63*atten(wp-tails[i],1.36);
  }
  if(k==4||k==7||k==3||ground){
    vec3 R=reflect(-V,norm);
    vec3 skyC=skyColor(R);
    if(ground) {
      float vis=smoothstep(.24,.95,-R.z)*(1.-smoothstep(.06,.34,abs(R.x)))*(1.-smoothstep(.22,.59,R.y));
      extra+=skyC*(.09+vis*.58)*(.28+wet*.81)*(.19+.81*fres);
      vec3 st=vec3(0.);
      for(int i=0;i<2;i++){
        st+=vec3(1.48,1.16,.63)*streak(head[i],norm,V,rough);
        st+=vec3(1.17,.076,.012)*streak(tails[i],norm,V,rough);
        st+=vec3(.52,1.,.88)*streak(lamps[i],norm,V,rough)*power[i]*lightScale;
      }
      st+=vec3(1.,.12,.06)*streak(vec3(-6.7,4.,-13.),norm,V,rough);
      st+=vec3(1.4,.5,.071)*streak(barrel,norm,V,rough);
      extra+=st*(.035+.76*wet)*(1.-.54*rough);
    } else if(!ground) {
      extra+=mix(vec3(.084,.159,.18),skyC,.38*smoothstep(-.04,.3,R.y))*
             (.16+.66*fres)*gloss*(k==4?1.:.62);
      extra+=gloss*(p0+p1)*.076;
    }
  }
  if(k==5||k==6||viewModel) {
    float rim=pow(1.-max(dot(N,V),0.),2.1);
    extra+=sunset*rim*.53*max(0.,.38+dot(N,key));
    extra+=vec3(.137,.266,.266)*rim*(.7-.6*N.x);
    light+=vec3(.165,.175,.195)*max(0.,dot(norm,V));
    if(k==5) {
      // Wrap the diffuse response and transmit warm light through thin skin.
      float scatter=pow(max(0.,dot(V,-normalize(key+norm*.42))),4.);
      float back=max(0.,dot(-norm,key));
      light+=vec3(.09,.147,.111)*(.7-.5*dot(norm,key));
      extra+=vec3(.185,.077,.043)*(back*.41+rim)*scatter;
    }
  }
  light+=(lightning+sceneFill)*vec3(.46,.61,.92)*(.54+max(0.,norm.y));
  if(!viewModel&&wp.x>interiorBounds.x&&wp.x<interiorBounds.y&&wp.z>interiorBounds.z&&wp.z<interiorBounds.w&&wp.y<interiorTop){light*=.20;extra*=.12;}
  if(torch&&!viewModel){
    vec3 forward=-vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);
    float beam=cone(wp,cameraPosition,forward,.40,30.);
    float halo=cone(wp,cameraPosition,forward,.58,12.);
    light+=vec3(1.,.95,.82)*(beam*1.7+halo*.22)*(.24+.76*max(0.,dot(norm,V)))*atten(cameraPosition-wp,.012);
  }
  light+=flash*vec3(1.23,.84,.47)*atten(flashPoint-wp,.45);
  // Roll off the near beam on skin so facial detail survives at arm's length.
  if(k==5)light/=1.+.32*max(0.,max(light.r,max(light.g,light.b))-1.);
  vec3 col=c*light+extra;
  if(k==8)col=c*(wp.z> -10.?power.x:power.y)*mix(.88,2.45,lightScale);
  if(k==9)col=c*1.9;
  if(k==10)col=c*3.5;
  if(k==11)col=c*2.35;
  if(k==12)col=c*(1.08+1.25*pow(max(0.,sin(time*4.)),9.));
  if(k==13)col=c*2.46*(1.+.19*sin(time*16.));
  // Distant smoke takes on the light of the horizon, leaving windows legible.
  float dist=length(cameraPosition-wp);
  float distanceFog=(.003+.027*fog)*(1.+.32*(1.-smoothstep(.1,3.,wp.y)));
  col=mix(col,airColor,viewModel?0.:1.-exp(-max(dist-3.,0.)*distanceFog));
  gl_FragColor=vec4(col,1.);
}`;


const depth=`
varying vec2 tex;
uniform sampler2D zbuffer,image;
uniform vec2 pixel,clipZ,frustum;
uniform mat3 orient;
uniform int quality;
float viewZ(vec2 uv){
  float d=texture2D(zbuffer,uv).x;
  return clipZ.x*clipZ.y/(clipZ.y-d*(clipZ.y-clipZ.x));
}
float hash(vec2 p){return fract(52.982*.1*fract(dot(p,vec2(.06711056,.00583715))*10.));}
`;

// Integrate scattered light only up to the first opaque surface.
export const volume=depth+shared+fields+`
void main(){
  vec3 ray=orient*vec3((tex*2.-1.)*frustum,-1.);
  float lengthToPixel=min(viewZ(tex)*length(ray),46.);
  ray=normalize(ray);
  vec3 scatter=vec3(0.);
  float clear=1.;
  int taps=quality==0?6:(quality==1?10:16);
  float stepSize=lengthToPixel/float(taps);
  float shift=hash(gl_FragCoord.xy);
  vec3 p=cameraPosition+ray*stepSize*shift;
  for(int i=0;i<16;i++) {
    if(i>=taps)break;
    vec2 uv=p.xz+vec2(.34,-.14)*time;
    float a=texture2D(field,uv*.0017+p.y*.0025).g;
    float b=texture2D(field,uv*.0046+vec2(p.y,.08*time)*.008).b;
    float veil=smoothstep(.18,.8,.71*a+.29*b);
    float low=1.-smoothstep(.12,1.16+1.6*a,p.y+.32*b);
    float density=(.001+.006*veil+low*(.006+.035*veil*veil))*fog;
    float street=cone(p,lamps[0],vec3(0,-1,0),.68,7.3)*power.x
      +cone(p,lamps[1],vec3(0,-1,0),.68,7.3)*power.y;
    float beam=cone(p,head[0],beamDir,.234,10.)+cone(p,head[1],beamDir,.234,10.);
    vec3 source=mix(airColor,airColor*vec3(.88,1.03,.95),low);
    source+=vec3(.49,.88,.832)*street*lightScale+vec3(1.52,1.29,.89)*beam;
    source+=vec3(1.22,.386,.065)*atten(p-barrel,.64);
    float extinction=exp(-stepSize*density);
    scatter+=clear*(1.-extinction)*source;
    clear*=extinction;
    p+=ray*stepSize;
  }
  gl_FragColor=vec4(scatter,clear);
}`;

// A soft separable bloom keeps the headlight cores and the lettering crisp.
export const blur=`
varying vec2 tex;
uniform sampler2D image;
uniform vec2 axis;
uniform bool extract;
vec3 sampleLight(vec2 u) {
  vec3 c=texture2D(image,u).rgb;
  return extract?max(c-.75,vec3(0.)):c;
}
void main(){
  vec3 a=sampleLight(tex)*.227;
  a+=(sampleLight(tex+axis*1.385)+sampleLight(tex-axis*1.385))*.316;
  a+=(sampleLight(tex+axis*3.23)+sampleLight(tex-axis*3.23))*.0705;
  gl_FragColor=vec4(a,1.);
}`;

export const finish=depth+`
uniform sampler2D haze,bloom;
uniform float time,wound,bloomStrength,simpleGrade,day;
uniform bool volumeEnabled;
uniform vec2 turn;
float occlusion(float z){
  vec2 stepR=vec2(.032)*clamp(4./z,.13,2.)/frustum;
  float f=hash(floor(gl_FragCoord.xy))*6.283;
  vec2 dir=vec2(cos(f),sin(f));
  float ao=0.;
  for(int i=0;i<8;i++){
    float d=z-viewZ(tex+dir*stepR*(.23+.098*float(i)));
    ao+=smoothstep(.015,.149,d)*(1.-smoothstep(.17,.94,d));
    dir=mat2(-.737,.675,-.675,-.737)*dir;
  }
  return 1.-ao*.068;
}
void main(){
  float z=viewZ(tex);
  vec2 radial=tex-.5;
  vec3 c=texture2D(image,tex).rgb;
  if(z>.24) {
    vec2 delta=clamp(turn,vec2(-.056),vec2(.056))+radial*.12*wound;
    if(dot(delta,delta)>.000002){
      float weight=1.;
      int taps=quality==0?3:7;
      for(int i=1;i<=7;i++){
        if(i>taps)break;
        vec2 at=tex+delta*(float(i)/float(taps)-.5);
        float w=step(.25,viewZ(at));
        c+=texture2D(image,at).rgb*w;
        weight+=w;
      }
      c/=weight;
    }
  }
  if(quality>0&&z>.26&&z<34.)c*=occlusion(z);
  if(volumeEnabled&&z>.26&&z<clipZ.y*.98){
    vec4 fog=texture2D(haze,tex);
    c=c*fog.a+fog.rgb;
  }
  if(bloomStrength>0.)c+=texture2D(bloom,tex).rgb*bloomStrength;
  if(simpleGrade>.5){
    // Low quality: cheap colour correction only, no grain, vignette or grading.
    c=min(c,vec3(mix(.82,.99,day)));
    float sl=dot(c,vec3(.2126,.7152,.0722));
    c=mix(vec3(sl),c,.88);
    c=(c-.22)*mix(1.16,1.035,day)+.2;
    c+=vec3(.012,.021,.009)*(1.-day*.7);
  }else{
    // Soft shoulder. Grade in display space with split-toning and fine grain.
    c=min(c,vec3(.68))+vec3(.32)*(1.-exp(-max(c-.68,0.)*3.125));
    float l=dot(c,vec3(.2126,.7152,.0722));
    float hot=smoothstep(.27,.96,l);
    c=mix(vec3(l),c,.862);
    c=(c-.24)*1.189+.204;
    c+=mix(vec3(-.012,.016,.021),vec3(.068,.017,-.043),hot);
    c*=1.-.67*dot(radial,radial);
    c+=(hash(gl_FragCoord.xy+fract(time)*382.)-.5)*.028;
  }
  c=mix(c,vec3(.68,.028,.006),wound*smoothstep(.006,.37,dot(radial,radial))*.91);
  gl_FragColor=vec4(c,1.);
}`;


// Portable direct rendering: no depth sampler, arrays, shadow samplers or HDR
// framebuffer required. Preserve the same geometry, skinning, paint, torch and fog.
export const safeSurfaceFragment=`
varying vec3 wp,wn,local;
varying vec4 tint;
uniform bool torch,viewModel;
uniform vec4 interiorBounds;
uniform float interiorTop;
uniform float lightning,time,fog,wetness,lightScale,sceneFill;
uniform vec3 ambientLight,sunLight,sunDir,moonDir,airColor;
uniform vec3 lamps[2];
uniform vec2 power;
void main(){
  vec3 n=normalize(wn);
  vec3 d=cameraPosition-wp;
  float dist=length(d);
  vec3 eye=d/max(.005,dist);
  vec3 light=ambientLight*1.38+sunLight*(.13+.88*max(0.,dot(n,normalize(mix(moonDir,sunDir,step(0.,sunDir.y))))));
  for(int i=0;i<2;i++){
    vec3 l=lamps[i]-wp;
    light+=vec3(.42,.62,.55)*power[i]*lightScale*(.36+.64*max(0.,dot(n,normalize(l+vec3(.0001)))))/(1.+.08*dot(l,l));
  }
  if(!viewModel&&wp.x>interiorBounds.x&&wp.x<interiorBounds.y&&wp.z>interiorBounds.z&&wp.z<interiorBounds.w&&wp.y<interiorTop)light*=.20;
  if(torch&&!viewModel){
    vec3 forward=-vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);
    float beam=smoothstep(.82,.98,dot(-eye,forward));
    light+=vec3(.85,.78,.61)*beam*(.30+.70*max(0.,dot(n,eye)))/(1.+.013*dist*dist);
  }
  light+=vec3(.43,.55,.78)*(lightning+sceneFill);
  vec3 col=tint.rgb*light;
  if(abs(tint.a-2.)<.4||abs(tint.a-14.)<.4)col=col*(1.-wetness*.23)+airColor*wetness*.17*pow(1.-abs(dot(n,eye)),2.);
  if(tint.a>=7.5&&tint.a<13.5)col=tint.rgb*.9;
  float mist=1.-exp(-max(dist-3.,0.)*(.003+.027*fog));
  col=mix(col,airColor,viewModel?0.:mist);
  gl_FragColor=vec4(clamp(col,0.,1.),1.);
}`;


// Three r160's skinning chunk uses texelFetch even on WebGL 1. Sample the
// four texel centres of each bone matrix with GLSL ES 1.00 instead.
export const legacySurfaceVertex=surfaceVertex.replace('#include <skinning_pars_vertex>',`
#ifdef USE_SKINNING
uniform mat4 bindMatrix,bindMatrixInverse;
uniform highp sampler2D boneTexture;
uniform float legacyBoneSize;
mat4 getBoneMatrix(const in float i){
  float j=i*4.;
  float x=mod(j,legacyBoneSize);
  float y=floor(j/legacyBoneSize);
  float d=1./legacyBoneSize;
  float v=(y+.5)*d;
  return mat4(texture2D(boneTexture,vec2((x+.5)*d,v)),
              texture2D(boneTexture,vec2((x+1.5)*d,v)),
              texture2D(boneTexture,vec2((x+2.5)*d,v)),
              texture2D(boneTexture,vec2((x+3.5)*d,v)));
}
#endif
`);
