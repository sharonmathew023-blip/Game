// Optional weapon hint cards. They show one place and a distance, never a
// glowing route. Dismissed hints stay saved for guest players too.
export const HINT_STORAGE='dz-hints-dismissed';

export const HINTS=[
  {id:'iron-rod',name:'Iron Rod',ml:'ഇരുമ്പ് കമ്പി',icon:'rod',place:'Bus Stand Chayakkada',mlPlace:'ബസ് സ്റ്റാൻഡ് ചായക്കട',
    x:15.8,z:-164.2,text:'Bus stand chayakkada aduthu',mlText:'ബസ് സ്റ്റാൻഡ് ചായക്കടയുടെ അടുത്ത്'},
  {id:'vettukathi',name:'Vettukathi',ml:'വെട്ടുകത്തി',icon:'blade',place:'Town Workshop',mlPlace:'പട്ടണം വർക്ക്‌ഷോപ്പ്',
    x:-13,z:-94,text:'Town workshop / market stall',mlText:'പട്ടണം വർക്ക്‌ഷോപ്പ് / വിപണി'},
  {id:'gun',name:'Gun',ml:'തോക്ക്',icon:'gun',place:'Police Jeep · Traffic Jam',mlPlace:'പോലീസ് ജീപ്പ് · ട്രാഫിക് ജാം',
    x:1.65,z:-91,text:'Police jeep in traffic jam · ammo kuravu',mlText:'ട്രാഫിക് ജാമിലെ പോലീസ് ജീപ്പ് · വെടിയുണ്ട കുറവ്'},
  {id:'loot',name:'Bandage / Ammo / Petrol',ml:'മരുന്ന് / വെടിയുണ്ട / പെട്രോൾ',icon:'box',place:'Damaged Cars',mlPlace:'കേടായ കാറുകൾ',
    x:0,z:-83.1,text:'Loot damaged cars',mlText:'കേടായ കാറുകളിൽ നിന്ന് എടുക്കുക'}
];

export function hintById(id){return HINTS.find(h=>h.id===id)||null}
export function hintDistance(player,hint){
  if(!player||!hint)return 0;
  return Math.hypot(player.x-hint.x,player.z-hint.z);
}
export function loadDismissed(storage){
  try{
    const raw=storage.getItem(HINT_STORAGE);
    const list=JSON.parse(raw||'[]');
    if(Array.isArray(list))return list.filter(id=>typeof id==='string'&&HINTS.some(h=>h.id===id));
  }catch{}
  return [];
}
export function saveDismissed(storage,list){
  try{storage.setItem(HINT_STORAGE,JSON.stringify([...new Set(list)]))}catch{}
}
export function dismissHint(storage,id,list){
  const next=[...new Set([...(list||loadDismissed(storage)),id])];
  saveDismissed(storage,next);
  return next;
}
export function resetHints(storage){
  saveDismissed(storage,[]);
  return [];
}
export function hintVisible(settings,dismissed,id){
  return !!settings?.weaponHints&&!dismissed.includes(id);
}
// The first hint the player has not dismissed yet, in a stable order.
export function nextHint(settings,dismissed){
  if(!settings?.weaponHints)return null;
  return HINTS.find(h=>!dismissed.includes(h.id))||null;
}
