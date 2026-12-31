"""Finish the story using ordinary game input and the real frame loop.

No player/actor placement, clock-stage changes, inventory grants, damage
injection, or save fabrication. The test-only controller supplies the same
movement/look/fire values as controls.sample. Navigation is read for waypoints.
50 ms foreground frames run faster than wall time; only rendering is suspended
between screenshots, not enemy AI, collision, actions, the clock or saves.
"""
import functools
import http.server
import os
from pathlib import Path
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
HOOK = r"""
let qaFrozen=false,qaNow=0,qaControl=null,qaField=null,qaNav=null;
const qaRAF=window.requestAnimationFrame.bind(window),qaRender=ctx.render.bind(ctx),qaSample=input.sample.bind(input);
const qaGate={count:0,site:null};
const qaGateCue=sound.gateAttack.bind(sound);
sound.gateAttack=site=>{qaGate.count++;qaGate.site=site;qaGateCue(site)};
window.requestAnimationFrame=cb=>cb===frame?(qaFrozen?0:qaRAF(t=>{if(!qaFrozen)cb(t)})):qaRAF(cb);
input.sample=(dt,ready)=>qaControl||qaSample(dt,ready);
const qaNeutral={x:0,z:0,dx:0,dy:0,fire:false,aim:false,sprint:false,crouch:false,tilt:0};
const qaWrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
function qaStep(cmd=qaNeutral){
  if(!qaFrozen){qaFrozen=true;qaNow=Math.max(last,performance.now());ctx.render=()=>{}}
  qaControl=cmd;qaNow+=50;const before={x:player.x,z:player.z};
  frame(qaNow);qaControl=null;
  if(Math.hypot(player.x-before.x,player.z-before.z)>1.1)throw new Error('Unexpected movement jump');
}
function qaState(){
  const saved=JSON.parse(localStorage.getItem(saveKey)||'null');
  return {x:player.x,z:player.z,hp,clock:storyClock.snapshot(),chapter:typeof storyProgress==='undefined'?null:storyProgress.chapter,
    progress:typeof storyProgress==='undefined'?null:{...storyProgress},running,report:survivalResult?.type||null,open:reportOpen,
    equipped,collected:[...collected],bag:{...bag},ammo,reserve,kills,shots,walked:attempt.distance,
    chapters:Object.keys(saved?.chapterCheckpoints||{}),saved:saved?.storyProgress,building:buildingRoom?.id||null,
    sleep:{visible:!$('sleepBtn').hidden,disabled:$('sleepBtn').disabled},gate:{visible:!$('gateAttack').hidden,label:$('gateLabel').textContent,site:$('gateAttack').dataset.site||null,arrow:$('gateArrow').style.transform},gateSfx:{...qaGate},night:nightWave(storyProgress,storyClock.tick),siegeActors:horde.filter(a=>a.hp>0&&a.storyWave==='home').map(a=>({kind:a.kind,x:a.mesh.position.x,z:a.mesh.position.z,site:a.storySite?.id,attack:a.siegeMode})),objective:$('objective').textContent,interaction:$('trafficLootLabel').textContent,door:doors.nearby(player.x,player.z,1.9)?.open??null,boatEngineOn,dogDistance:hypot(dog.root.position.x-player.x,dog.root.position.z-player.z)};
}
function qaHeading(goal,move=true,attack=false){
  const dx=goal.x-player.x,dz=goal.z-player.z,d=hypot(dx,dz);
  const heading=Math.atan2(-dx,-dz),look=qaWrap(yaw-heading);
  const targetPitch=attack&&GUNS[equipped]?Math.atan2(1.23-player.y,Math.max(.5,d)):-.035;
  return {...qaNeutral,dx:look,dy:pitch-targetPitch,z:move?-Math.min(1,Math.max(.18,d*2)):0,fire:attack};
}
function qaWaypoint(goal){
  const nav=ensureNavigation();
  if(nav!==qaNav){qaField=nav.forkGoal(Infinity);qaNav=nav}
  if(nav.clear(player.x,player.z,goal.x,goal.z))return goal;
  for(let i=0;i<120;i++){
    qaField.update(goal,qaNow+1,30000);
    if(!qaField.building)break;
  }
  return qaField.target(player,goal,false);
}
function qaWalk(goal,tol=.65,limit=1600){
  let stuck=0;
  for(let i=0;i<limit&&running&&hp>0;i++){
    if(hypot(player.x-goal.x,player.z-goal.z)<=tol)break;
    const target=qaWaypoint(goal);
    if(!target)throw Error('No route to '+JSON.stringify(goal));
    const px=player.x,pz=player.z;
    const danger=horde.filter(a=>a.hp>0&&hypot(a.mesh.position.x-px,a.mesh.position.z-pz)<1.9&&navigation.clear(px,pz,a.mesh.position.x,a.mesh.position.z)).sort((a,b)=>hypot(a.mesh.position.x-px,a.mesh.position.z-pz)-hypot(b.mesh.position.x-px,b.mesh.position.z-pz))[0];
    if(danger&&equipped&&(!GUNS[equipped]||ammo))qaStep(qaHeading(danger.mesh.position,false,true));
    else qaStep(qaHeading(target));
    stuck=hypot(px-player.x,pz-player.z)<.005?stuck+1:0;
    if(stuck>180)throw Error('Stuck walking '+JSON.stringify({goal,...qaState()}));
  }
  for(let i=0;i<5&&running;i++)qaStep();
  return qaState();
}
function qaFight(wave,max=1000,targetKills=2){
  for(let i=0;i<max&&running&&hp>0;i++){
    const progress=typeof storyProgress==='undefined'?null:storyProgress;
    if(progress&&(wave==='home'?progress.nightKills>=targetKills:progress.engineKills>=2))break;
    const a=horde.filter(a=>a.hp>0&&a.storyWave===wave).sort((a,b)=>hypot(a.mesh.position.x-player.x,a.mesh.position.z-player.z)-hypot(b.mesh.position.x-player.x,b.mesh.position.z-player.z))[0];
    if(!a){qaStep();continue}
    const p=a.mesh.position,d=hypot(p.x-player.x,p.z-player.z),gun=!!GUNS[equipped];
    if(gun&&!ammo&&reserve)window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyR'}));
    if(d<(gun?6:2.05)&&navigation.clear(player.x,player.z,p.x,p.z))qaStep(qaHeading(p,false,true));
    else {const next=qaWaypoint(p);qaStep(next?qaHeading(next):qaNeutral)}
  }
  return qaState();
}
function qaLootPoint(id){
  const room=street.buildings.find(b=>b.id===id);
  if(!room)throw Error('Unknown room '+id);
  // Deliberately stand where the door and loot container are both reachable.
  const q={x:room.x-(room.side||1)*(room.w/2-.52),z:room.z+room.d*.18};
  const candidates=[.6,.9,1.2,1.5].flatMap(dx=>[-1.25,-1.05,-.85,-.65,-.45,0].map(dz=>({x:q.x+dx*(room.side||1),z:q.z+dz})));
  const nav=ensureNavigation();
  const p=candidates.find(p=>nav.clear(p.x,p.z)&&lootTarget(room,p,0,0,lootState)&&doors.nearby(p.x,p.z,1.65));
  if(!p)throw Error('No reproducible overlapping door/search point in '+id);return p;
}
window.__storyQA={
  state:qaState,walk:qaWalk,lootPoint:qaLootPoint,fight:qaFight,
  wait(ticks){for(let i=0;i<ticks&&running&&hp>0;i++)qaStep();return qaState()},
  waitForWave(index){for(let i=0;i<6500&&running&&hp>0;i++){const w=nightWave(storyProgress,storyClock.tick);if(w?.index===index&&w.ready)break;qaStep()}return qaState()},
  waitForBreach(){for(let i=0;i<1800&&running&&hp>0&&storyProgress.familyHP===100;i++)qaStep();return qaState()},
  waitForGate(id){for(let i=0;i<1600&&running&&hp>0;i++){const el=$('gateAttack');if(!el.hidden&&el.dataset.site===id)break;qaStep()}return qaState()},
  picture(){ctx.render=qaRender;renderFrame(time,0);ctx.render=()=>{};return qaState()},
};
"""
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_): pass

def test():
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get("HUD_CHROME") or None,
            args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        context = browser.new_context(viewport={"width":844,"height":390},is_mobile=True,has_touch=True,service_workers="block")
        page = context.new_page(); page.set_default_timeout(120000)
        errors=[];page.on("pageerror",lambda err:errors.append(str(err)))
        # Intercept only the test copy. Production code does not expose cheat hooks.
        page.route("**/street/main.js?*", lambda route:route.fulfill(status=200,content_type="application/javascript",body=(ROOT/"street/main.js").read_text()+HOOK))
        page.add_init_script("let qaSeed=49;Math.random=()=>((qaSeed=(Math.imul(qaSeed,1664525)+1013904223)>>>0)/4294967296)")
        page.goto(f"http://127.0.0.1:{server.server_port}/",wait_until="domcontentloaded")
        page.wait_for_function("document.body.classList.contains('ready')",timeout=120000)
        page.locator("#settingsBtn").tap();page.locator("#qualityPick [data-quality='0']").tap();page.locator("#settingsDone").tap()
        page.locator("#heroName").fill("Story QA");page.locator("#start").tap();page.locator("#skipFilm").tap()
        page.wait_for_function("document.body.classList.contains('playing')",timeout=30000)
        page.wait_for_function("!!window.__storyQA")
        def state():return page.evaluate("__storyQA.state()")
        def walk(x,z,tol=.65,limit=1800):
            result=page.evaluate("([x,z,tol,limit])=>__storyQA.walk({x,z},tol,limit)",[x,z,tol,limit])
            print("WALK",x,z,result,flush=True);assert result["hp"]>0,result
            return result
        def shot(name):
            dest=os.environ.get("DZ_STORY_SHOTS")
            if not dest:return
            Path(dest).mkdir(parents=True,exist_ok=True)
            page.evaluate("__storyQA.picture()")
            page.screenshot(path=str(Path(dest)/f"{name}.jpg"),type="jpeg",quality=90,timeout=60000)
        arrival=state();assert arrival["chapters"]==["1"] and arrival["collected"]==[],arrival
        shot("01-arrival")
        rod=walk(2.4,-149,.45);assert "iron-rod" in rod["collected"],rod
        # This assertion must fail on dz67 — Chapter 2 never existed there.
        assert rod["chapter"]==2 and "2" in rod["chapters"],"Chapter 2 checkpoint missing: "+str(rod)
        walk(-4.2,-94,.5,2500)
        home=walk(-12.4,-43,1.,2400)
        assert home["open"] and home["report"]=="home" and home["chapter"]==3 and "3" in home["chapters"],home
        shot("02-reunion")
        page.locator("#report-primary").tap()
        page.wait_for_function("__storyQA.state().running")
        # Each barricade is assembled by a real touch/keyboard action at its gate.
        for x,site in [(-7.45,"front"),(-17.35,"rear")]:
            at=walk(x,-43,.35)
            assert at["interaction"]=="BARRICADE",at
            page.locator("#trafficLoot").tap() if site=="front" else page.keyboard.press("KeyE")
            page.evaluate("__storyQA.wait(3)")
            assert state()["progress"]["barricades"][site]=={"built":True,"health":100},state()
        shot("03-barricades")
        # Wait inside the compound: enemies really walk to the front gate,
        # damage the timber, then hurt the family. No direct damage injection.
        walk(-8.5,-43,.4)
        breach=page.evaluate("__storyQA.waitForBreach()")
        print("BREACH",breach,flush=True)
        assert 0<breach["progress"]["familyHP"]<100 and breach["progress"]["barricades"]["front"]["health"]==0,breach
        assert breach["gate"]["visible"] and breach["gate"]["site"]=="front" and "FRONT GATE" in breach["gate"]["label"],breach
        assert breach["gateSfx"]["count"]>0 and breach["gateSfx"]["site"]=="front",breach
        shot("04-family-danger")
        walk(-4.2,-43,1.0)
        defended=page.evaluate("__storyQA.fight('home',1800,2)")
        print("WAVE 1",defended,flush=True)
        assert defended["hp"]>0 and defended["progress"]["nightKills"]==2,defended
        at=walk(-7.45,-43,.35)
        assert at["interaction"]=="REPAIR",at
        page.locator("#trafficLoot").tap();page.evaluate("__storyQA.wait(3)")
        assert state()["progress"]["barricades"]["front"]["health"]==100 and state()["saved"]["familyHP"]==state()["progress"]["familyHP"],state()
        shot("05-wave-one")
        for index,total,x in [(2,5,-21.1),(3,9,-4.2)]:
            # Rest countdown and the 7-minute clock both advance normally.
            wait=page.evaluate("index=>__storyQA.waitForWave(index)",index)
            assert wait["night"]["index"]==index and wait["night"]["ready"],wait
            walk(x,-43,.85,2400)
            if index==2:
                alerted=page.evaluate("__storyQA.waitForGate('rear')")
                assert alerted["gate"]["visible"] and alerted["gate"]["site"]=="rear" and "REAR GATE" in alerted["gate"]["label"],alerted
                shot("05b-rear-gate-alert")
            defended=page.evaluate("total=>__storyQA.fight('home',2400,total)",total)
            print("WAVE",index,defended,flush=True)
            assert defended["hp"]>0 and defended["progress"]["nightKills"]==total and defended["progress"]["familyHP"]>0,defended
            shot("0"+str(index+4)+"-wave-"+str(index))
            if index==2:
                walk(-17.35,-43,.35)
                if state()["interaction"]=="REPAIR":
                    page.keyboard.press("KeyE");page.evaluate("__storyQA.wait(3)")
                assert state()["progress"]["barricades"]["rear"]["health"]==100,state()
                walk(-8.5,-43,.4)

        walk(-12.4,-43,1.)
        dawn=page.evaluate("__storyQA.wait(Math.max(0,22200-__storyQA.state().clock.tick)+50)")
        print("DAWN",dawn,flush=True)
        assert dawn["chapter"]==4 and "4" in dawn["chapters"] and dawn["progress"]["nightKills"]==9,dawn
        shot("08-sunrise")
        for id in ["panchayat","boat-shed"]:
            point=page.evaluate("id=>__storyQA.lootPoint(id)",id)
            at=walk(point["x"],point["z"],.3,3500)
            assert at["building"]==id and at["door"] is True and at["interaction"]=="SEARCH",at
            if id=="panchayat":page.locator("#trafficLoot").tap()
            else:page.keyboard.press("KeyE")
            page.evaluate("__storyQA.wait(3)")
            searched=state()
            assert searched["door"] is True and searched["interaction"]=="EMPTY",("SEARCH toggled a door or failed to loot",searched)
            assert searched["bag"].get("key" if id=="panchayat" else "fuel",0)>0,searched
            # Repeating the EMPTY interaction must neither toggle the door nor duplicate loot.
            page.locator("#trafficLoot").tap();page.evaluate("__storyQA.wait(3)")
            after=state()
            assert after["door"] is True and after["bag"]==searched["bag"],after
            print("LOOT",id,after,flush=True)
        parts=state()
        assert all(parts["bag"].get(key,0)>0 for key in ["key","fuel","rope","boat-parts","boat-battery","spark-plug"]),parts
        assert parts["chapter"]==5 and "5" in parts["chapters"],parts
        shot("09-parts")
        jetty=walk(1.2,-12.8,1.5,3000)
        assert jetty["hp"]>0 and jetty["boatEngineOn"],jetty
        final=page.evaluate("__storyQA.fight('jetty',1800)")
        if not final["open"]:
            walk(1.2,-12.8,1.2,600)
            final=page.evaluate("__storyQA.wait(900)")
        print("VICTORY",final,flush=True)
        assert final["report"]=="victory" and final["open"] and final["saved"]["completed"],final
        assert final["walked"]>160 and final["kills"]>=4 and final["shots"]>0,final
        assert final["chapters"]==["1","2","3","4","5"] and final["progress"]["familyHP"]>0 and final["progress"]["nightKills"]==9,final
        assert page.locator("#report-title").text_content()=="STORY COMPLETE"
        shot("10-victory")
        page.locator("#report-primary").tap()
        page.reload(wait_until="domcontentloaded")
        page.wait_for_function("document.body.classList.contains('ready') && !!window.__storyQA")
        assert state()["saved"]["completed"] and state()["chapters"]==["1","2","3","4","5"],state()
        page.locator("#start").tap()
        page.wait_for_function("__storyQA.state().running")
        restored=page.evaluate("__storyQA.wait(20)")
        assert restored["progress"]["completed"] and restored["progress"]["familyHP"]==final["progress"]["familyHP"] and not restored["open"],restored
        assert not errors,errors
        print("PASS normal arrival-to-victory, chapter checkpoints, real combat and pickups, completed save reload",flush=True)
        # Separate fresh guest run: neglect both barricades, let the family
        # safety reach zero through actual attacks, then use the real Retry.
        context.close()
        context=browser.new_context(viewport={"width":844,"height":390},is_mobile=True,has_touch=True,service_workers="block")
        page=context.new_page();page.set_default_timeout(120000)
        page.on("pageerror",lambda err:errors.append(str(err)))
        page.route("**/street/main.js?*",lambda route:route.fulfill(status=200,content_type="application/javascript",body=(ROOT/"street/main.js").read_text()+HOOK))
        page.add_init_script("let qaSeed=49;Math.random=()=>((qaSeed=(Math.imul(qaSeed,1664525)+1013904223)>>>0)/4294967296)")
        page.goto(f"http://127.0.0.1:{server.server_port}/",wait_until="domcontentloaded")
        page.wait_for_function("document.body.classList.contains('ready')")
        page.locator("#settingsBtn").tap();page.locator("#qualityPick [data-quality='0']").tap();page.locator("#settingsDone").tap()
        page.locator("#heroName").fill("Family QA");page.locator("#start").tap();page.locator("#skipFilm").tap()
        page.wait_for_function("document.body.classList.contains('playing')")
        walk(2.4,-149,.45);walk(-4.2,-94,.5,2500);walk(-12.4,-43,1.,2400)
        assert state()["report"]=="home"
        page.locator("#report-primary").tap()
        for x in [-7.45,-17.35]:
            at=walk(x,-43,.35);assert at["interaction"]=="BARRICADE",at
            page.locator("#trafficLoot").tap();page.evaluate("__storyQA.wait(3)")
        loss=page.evaluate("__storyQA.wait(2200)")
        print("FAMILY LOST",loss,flush=True)
        assert loss["open"] and loss["report"]=="death" and loss["progress"]["familyHP"]==0,loss
        assert page.locator("#report-title").text_content()=="FAMILY LOST"
        shot("11-family-lost")
        page.locator("#report-primary").tap()
        page.wait_for_function("__storyQA.state().running")
        retry=state()
        assert retry["chapter"]==3 and retry["progress"]["familyHP"]==100 and retry["progress"]["nightKills"]==0,retry
        assert all(not b["built"] for b in retry["progress"]["barricades"].values()),retry
        assert retry["clock"]["stage"]=="home-night" and not errors,retry
        print("PASS family loss is a real failure and chapter retry resets the siege",flush=True)
        browser.close()
    server.shutdown()

if __name__=="__main__": test()
