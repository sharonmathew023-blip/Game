import test from 'node:test';
import assert from 'node:assert/strict';
import {award,loadout,takeDamage} from '../street/upgrades.js';
import {controls} from '../street/controls.js';

test('milestones apply exactly once and a new run starts fresh',()=>{
  const kit=loadout(), earned=[];
  for(let kills=0;kills<=50;kills++){
    if(award(kit,kills))earned.push(kills);
    assert.equal(award(kit,kills),null);
    if(kills===3)assert.equal(kit.capacity,36);
    if(kills===10){
      assert.equal(takeDamage(kit,100,15),100);
      assert.equal(kit.armor,30);
      assert.equal(takeDamage(kit,100,40),90);
      assert.equal(kit.armor,0);
    }
  }
  assert.deepEqual(earned,[3,6,10,15,20,26,33,41]);
  assert.deepEqual(kit,{capacity:60,reloadTime:.88,damage:2,armor:0,heal:4,interval:.1,targets:2,level:8});
  assert.equal(loadout().capacity,24);
  assert.equal(loadout().level,0);
});

function element(){
  return Object.assign(new EventTarget(),{
    firstElementChild:{style:{}},classList:{add(){},remove(){}},
    setAttribute(){},setPointerCapture(){},
    getBoundingClientRect:()=>({top:0,left:0,width:100,height:100})
  });
}
function send(target,type,pointerId,clientX,clientY){
  target.dispatchEvent(Object.assign(new Event(type),{pointerId,pointerType:'touch',clientX,clientY}));
}

test('movement, held fire, drag aim and zoom have independent lifetimes',()=>{
  const win=globalThis.window=new EventTarget();
  globalThis.document=new EventTarget();
  globalThis.innerWidth=800;globalThis.innerHeight=360;
  const fire=element(),stick=element(),aim=element(),canvas=element();
  const pad=controls({canvas,stick,aim,fire,pause:element(),reload:element(),playing:()=>true});
  send(stick,'pointerdown',1,50,10);
  send(fire,'pointerdown',2,710,250);
  send(win,'pointermove',2,600,200);
  const first=pad.sample(.05,true);
  assert.ok(first.fire&&first.z<0&&first.dx<0&&first.dy<0);
  send(aim,'pointerdown',3,620,250);
  send(win,'pointerup',3);
  send(canvas,'pointerdown',4,350,120);
  send(win,'pointermove',4,430,145);
  const second=pad.sample(.05,true);
  assert.ok(second.aim&&second.fire&&second.dx>0&&second.dy>0);
  send(win,'pointerup',4);
  send(win,'pointermove',2,793,200);
  pad.sample(.05,true);
  assert.ok(pad.sample(.05,true).dx>0);
  send(win,'pointercancel',2);
  const end=pad.sample(.05,true);
  assert.ok(!end.fire&&end.dx===0&&end.z<0);
  pad.reset();
  const idle=pad.sample(.05,true);
  assert.ok(!idle.fire&&!idle.aim&&idle.z===0);
});
