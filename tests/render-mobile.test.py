"""Render actual scene objects, not just scene-graph counts.

Chromium/ANGLE exercises WebGL 2 and forced WebGL 1. A reported 16-unit cap
and active-uniform inspection check the minimum WebGL 2 fragment budget.
"""
import functools
import http.server
import json
import os
from pathlib import Path
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
HOOK = r"""({legacy,fail})=>{
  window.gpuAudit={programs:[],contexts:[]};
  const original=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(type,...args){
    if(legacy&&type==='webgl2')return null;
    const gl=original.call(this,type,...args);
    if(!gl||!['webgl2','webgl','experimental-webgl'].includes(type)||gl.__checked)return gl;
    gl.__checked=true;
    const get=gl.getParameter.bind(gl);
    window.gpuAudit.contexts.push({type,fragment:get(gl.MAX_TEXTURE_IMAGE_UNITS),vertex:get(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS)});
    if(!legacy)gl.getParameter=n=>n===gl.MAX_TEXTURE_IMAGE_UNITS?16:get(n);
    const source=gl.shaderSource.bind(gl);
    gl.shaderSource=(shader,text)=>source(shader,fail&&text.includes('uniform highp sampler2DArray procSurface')?text+'\n intentional_compile_error':text);
    const link=gl.linkProgram.bind(gl);
    gl.linkProgram=program=>{
      link(program);
      const ok=gl.getProgramParameter(program,gl.LINK_STATUS);
      const ss=gl.getAttachedShaders(program);
      const frag=ss.find(s=>gl.getShaderParameter(s,gl.SHADER_TYPE)===gl.FRAGMENT_SHADER);
      const text=gl.getShaderSource(frag);
      let fragmentSamplers=0;
      if(ok)for(let i=0;i<gl.getProgramParameter(program,gl.ACTIVE_UNIFORMS);i++){
        const u=gl.getActiveUniform(program,i);
        if([gl.SAMPLER_2D,gl.SAMPLER_CUBE,gl.SAMPLER_2D_ARRAY,gl.SAMPLER_2D_SHADOW].includes(u.type)&&
           new RegExp('\\b'+u.name.replace(/\[0\]$/,'')+'\\b').test(text))fragmentSamplers+=u.size;
      }
      window.gpuAudit.programs.push({ok,fragmentSamplers,surface:text.includes('varying vec3 wp,wn,local'),
        full:text.includes('sampler2DArray procSurface'),logs:ss.map(s=>gl.getShaderInfoLog(s))});
    };
    return gl;
  };
}"""
# Instrument the local test copy only. Read actual framebuffer pixels immediately
# after drawing, while the default drawing buffer is still valid.
PROBE = r"""
import {lightAt,WEATHER} from './climate.js?v=dz1';
window.__weatherFrame=(hour,id,on=true,level=0)=>{
  // Fixed player viewpoint on the paddy road for repeatable weather comparisons.
  // This hook exists only in the intercepted test module, never in production.
  climateNext=performance.now()+120000;
  climate=lightAt(hour,{...WEATHER[id],id});weatherEffects=on;
  preset(level);
  player.set(0,1.53,-30);yaw=Math.PI;pitch=.20;
  camera.rotation.set(pitch,yaw,0);
  street.updateVisibility(player,u.quality.value,true);
  ctx.setClimate(climate,on,street.mods?.fog??1,street.mods?.rain??1);
  sound.setWeather(climate.rain);light(hour<5||hour>=19);
  for(const [sprite,base] of nightGlows)sprite.material.opacity=base*climate.lights;
  updateLabel('climateStatus',String(hour)+' · '+climate.name);
  weather(0,player);hud();
  const gl=ctx.renderer.getContext();
  ctx.render(time,0);
  const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
  const pixels=new Uint8Array(16*16*4);
  gl.readPixels(Math.floor(w*.48),Math.floor(h*.89),16,16,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
  let brightness=0;
  for(let i=0;i<pixels.length;i+=4)brightness+=(pixels[i]+pixels[i+1]+pixels[i+2])/3;
  const drops=ctx.scene.children.find(x=>x.isLineSegments&&x.material.uniforms?.rainAmount);
  return {brightness:brightness/256,drops:drops.geometry.drawRange.count,volume:u.volumeEnabled.value,error:gl.getError()};
};
window.__pixelProbe=kind=>{
  const gl=ctx.renderer.getContext();
  const pixels=()=>{ctx.render(time,0);const p=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4);
    gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,p);return p};
  const savedPosition=camera.position.clone(),savedRotation=camera.quaternion.clone(),savedQuality=u.quality.value;
  const selected=[];let zombiePose=null;
  if(kind==='film'){
    film.draw(14);
    ctx.scene.traverse(o=>{if(o.isMesh&&o.material===ctx.world&&o.visible)selected.push(o)});
  }else if(kind==='dog'){
    film.draw(14);const dog=ctx.scene.getObjectByName('Infected street dog');
    if(!dog||!dog.visible)return {different:0,error:0};selected.push(dog);
  }else if(kind==='map'){
    ctx.quality(1);
    for(const o of street.hard)if(o.isMesh&&o.material===ctx.world&&o.visible)selected.push(o);
  }else if(kind==='zombie'){
    const actor=horde.find(a=>a.hp>0&&a.mesh.visible);
    if(!actor)return {different:0,error:0};
    // Local spawns can be behind terminal walls. Choose a clear camera
    // line rather than sampling the back of a solid building.
    const p=actor.mesh.position;
    zombiePose=[actor,p.clone()];
    let found=false;
    for(let i=0;i<12;i++){
      const x=p.x+Math.sin(i*Math.PI/6)*3,z=p.z+Math.cos(i*Math.PI/6)*3;
      if(navigation.clear(x,z,p.x,p.z)){camera.position.set(x,1.35,z);found=true;break}
    }
    if(!found){p.set(0,0,-149);camera.position.set(0,1.35,-152)}
    camera.lookAt(p.clone().add(new T.Vector3(0,1,0)));
    selected.push(actor.mesh);
  }
  const first=pixels();
  for(const o of selected)o.visible=false;
  const second=pixels();
  for(const o of selected)o.visible=true;
  if(zombiePose)zombiePose[0].mesh.position.copy(zombiePose[1]);
  camera.position.copy(savedPosition);camera.quaternion.copy(savedRotation);
  if(savedQuality!==u.quality.value)ctx.quality(savedQuality);
  let different=0;
  for(let i=0;i<first.length;i+=4)if(Math.abs(first[i]-second[i])+Math.abs(first[i+1]-second[i+1])+Math.abs(first[i+2]-second[i+2])>18)different++;
  return {different,pixels:first.length/4,objects:selected.length,error:gl.getError()};
};
"""
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

def run():
    server=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Quiet,directory=str(ROOT)))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    url=f"http://127.0.0.1:{server.server_port}/"
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get("HUD_CHROME") or None,
            args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        for legacy,fail in [(False,False),(True,False),(False,True)]:
            tag=f"WebGL {'1' if legacy else '2'}"+(" injected shader failure" if fail else "")
            viewport={"width":390,"height":844} if legacy else {"width":844,"height":390}
            context=browser.new_context(viewport=viewport,is_mobile=True,has_touch=True,device_scale_factor=1,service_workers="block")
            page=context.new_page(); errors=[]; bad=[]; logs=[]
            page.add_init_script(script="("+HOOK+")("+json.dumps(dict(legacy=legacy,fail=fail))+")")
            page.route("**/street/main.js*",lambda r:r.fulfill(content_type="text/javascript",body=(ROOT/"street/main.js").read_text()+PROBE))
            page.on("pageerror",lambda e:errors.append(str(e)))
            page.on("response",lambda r:bad.append([r.status,r.url]) if r.status>=400 else None)
            page.on("requestfailed",lambda r:bad.append([r.failure,r.url]))
            page.on("console",lambda m:logs.append(m.text[:300]) if m.type=="error" else None)
            cdp=context.new_cdp_session(page)
            cdp.send("Network.enable")
            cdp.send("Network.emulateNetworkConditions",dict(offline=False,latency=80,downloadThroughput=500000,uploadThroughput=100000))
            page.goto(url,wait_until="domcontentloaded")
            page.wait_for_function("document.body.classList.contains('ready')",timeout=90000)
            # Empty name must leave the menu accessible. Then test both keyboard
            # submission and the same native form through tapping Start.
            page.locator("#start").tap()
            assert page.locator("#nameErr").is_visible(),tag
            page.locator("#heroName").fill("Anu" if legacy else "Sharon")
            page.locator("[data-sex=female]").tap()
            if legacy:page.locator("#start").tap()
            else:page.locator("#heroName").press("Enter")
            page.wait_for_function("document.body.classList.contains('cinema')",timeout=15000)
            # Intentional failure can leave a GL error from the rejected program.
            # Drain it before the frame probes (the real game has already recovered).
            page.evaluate("()=>{const g=document.querySelector('canvas').getContext('webgl2')||document.querySelector('canvas').getContext('webgl');for(let i=0;i<16&&g.getError();i++){}}")
            film=page.evaluate("__pixelProbe('film')")
            assert film["different"]>50 and not film["error"],(tag,film)
            dog=page.evaluate("__pixelProbe('dog')")
            assert dog["different"]>10 and not dog["error"],(tag,dog)
            page.locator("#skipFilm").tap()
            page.wait_for_function("document.body.classList.contains('playing')",timeout=15000)
            page.wait_for_function("window.__dzStats?.().hordeVisible>=1",timeout=30000)
            assert page.evaluate("!!document.querySelector('#weaponGuide').offsetWidth"),tag
            world=page.evaluate("__pixelProbe('map')")
            zombie=page.evaluate("__pixelProbe('zombie')")
            assert world["different"]>50 and not world["error"],(tag,world)
            assert zombie["different"]>10 and not zombie["error"],(tag,zombie)
            night=page.evaluate("__weatherFrame(23,'clear')")
            day=page.evaluate("__weatherFrame(12,'clear')")
            rain=page.evaluate("__weatherFrame(12,'heavy')")
            off=page.evaluate("__weatherFrame(12,'heavy',false)")
            assert day["brightness"]>night["brightness"]+15,(tag,day,night)
            assert day["drops"]==night["drops"]==off["drops"]==0 and rain["drops"]>0,(tag,day,night,rain,off)
            assert not any(v["volume"] or v["error"] for v in [night,day,rain,off]),(tag,day,night,rain,off)
            print("PASS",tag,"weather pixels and Low rain toggle",day,night,rain,off,flush=True)
            if not legacy and not fail and os.environ.get("DZ_WEATHER_SHOTS"):
                dest=Path(os.environ["DZ_WEATHER_SHOTS"]);dest.mkdir(parents=True,exist_ok=True)
                for label,hour,condition in [('morning',6.5,'clear'),('noon',12,'clear'),('evening',18,'clear'),('night',23,'clear'),('rain',12,'heavy')]:
                    page.evaluate(f"__weatherFrame({hour},'{condition}')")
                    page.screenshot(path=str(dest/f"phase2-{label}.jpg"),type="jpeg",quality=91,timeout=30000)
            audit=page.evaluate("window.gpuAudit")
            surfaces=[s for s in audit["programs"] if s["surface"]]
            graphics=page.evaluate("__dzGraphics()")
            assert surfaces,tag
            assert graphics["compatibility"]==(legacy or fail),(tag,graphics)
            assert all(s["fragmentSamplers"]<=16 for s in surfaces),(tag,surfaces)
            if not fail:
                assert all(s["ok"] for s in audit["programs"]),(tag,audit)
                assert not graphics["shaderErrors"] and not logs,(tag,graphics,logs)
            if not legacy and not fail:
                assert max(s["fragmentSamplers"] for s in surfaces)==7,(tag,surfaces)
            assert not errors and not bad,(tag,errors,bad)
            print("PASS",tag,"pixel differences",film["different"],world["different"],zombie["different"],
                  "surface samplers",max(s["fragmentSamplers"] for s in surfaces),flush=True)
            context.close()
        browser.close()
    server.shutdown()
if __name__=="__main__":
    run()
