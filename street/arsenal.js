// Inventory and scope data. Pure helpers so the UI and tests share one source.
import {displayHealth} from './health.js?v=dz60';
import {GUNS} from './guns.js?v=dz56';

export const WEAPON_ORDER=['iron-rod','pistol','shotgun','rifle','sniper','flamegun','shockwave'];
export const SCOPE_MODES=['normal','night','thermal'];

// Each gun has its own sight. Sniper gets the long scope; others get short sights.
export const SCOPES={
  pistol:{name:'Pistol Sights',zoom:1.18,overlay:'sights'},
  shotgun:{name:'Bead Sight',zoom:1.25,overlay:'bead'},
  rifle:{name:'Reflex Sight',zoom:1.45,overlay:'reflex'},
  sniper:{name:'Sniper Scope',zoom:3.4,overlay:'scope'},
  flamegun:{name:'Flame Sight',zoom:1.22,overlay:'flame'},
  shockwave:{name:'Ring Sight',zoom:1.3,overlay:'ring'}
};

export function scopeFor(id){
  return SCOPES[id]||SCOPES.rifle;
}
export function nextScopeMode(mode){
  const i=SCOPE_MODES.indexOf(mode);
  return SCOPE_MODES[(i+1)%SCOPE_MODES.length];
}
export function scopeZoom(id){return scopeFor(id).zoom}

// Owned weapons in the requested order, plus any extra story melee weapon.
export function inventoryWeapons({collected=[],equipped=null}){
  const owned=new Set(collected);
  const rows=[];
  for(const id of WEAPON_ORDER){
    if(id==='iron-rod'){if(owned.has(id)||equipped===id)rows.push({id,label:'IRON ROD',owned:true,equipped:equipped===id,kind:'melee'});continue}
    if(owned.has(id))rows.push({id,label:(GUNS[id]?.name||id).toUpperCase(),owned:true,equipped:equipped===id,kind:'gun'});
  }
  if(owned.has('vettukathi'))rows.push({id:'vettukathi',label:'VETTUKATHI',owned:true,equipped:equipped==='vettukathi',kind:'melee'});
  if(equipped&&GUNS[equipped]&&!rows.some(r=>r.id===equipped))
    rows.push({id:equipped,label:GUNS[equipped].name.toUpperCase(),owned:true,equipped:true,kind:'gun'});
  return rows;
}

export function inventoryItems({ammo=0,reserve=0,hp=100,battery=0,petrol=0}={}){
  return [
    {id:'ammo',label:'AMMO',value:ammo+' / '+reserve},
    {id:'health',label:'HEALTH',value:displayHealth(hp)+'%'},
    {id:'torch',label:'TORCH BATTERY',value:Math.round(battery)+'%'},
    {id:'petrol',label:'PETROL CANS',value:String(petrol)}
  ];
}
