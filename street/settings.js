// Stored settings are always clamped. Bad or blocked storage keeps defaults.
export const DEFAULT_SETTINGS={volume:.8,sensitivity:1,radar:true,weaponHints:true,mapMarkers:true,lightningFlash:true,reduceMotion:false,colorGrade:true};

export function cleanVolume(value){
  const n=parseFloat(value);
  return Number.isFinite(n)?Math.min(1,Math.max(0,n)):DEFAULT_SETTINGS.volume;
}

export function cleanSensitivity(value){
  const n=parseFloat(value);
  return Number.isFinite(n)?Math.min(2.2,Math.max(.4,n)):DEFAULT_SETTINGS.sensitivity;
}

export function settingsFrom(storage){
  const out={...DEFAULT_SETTINGS};
  try{
    const volume=storage.getItem('dz-volume');
    const sensitivity=storage.getItem('dz-sens');
    if(volume!==null)out.volume=cleanVolume(volume);
    if(sensitivity!==null)out.sensitivity=cleanSensitivity(sensitivity);
    const radar=storage.getItem('dz-radar');
    if(radar==='0'||radar==='1')out.radar=radar==='1';
    const weaponHints=storage.getItem('dz-weapon-hints');
    if(weaponHints==='0'||weaponHints==='1')out.weaponHints=weaponHints==='1';
    const mapMarkers=storage.getItem('dz-map-markers');
    if(mapMarkers==='0'||mapMarkers==='1')out.mapMarkers=mapMarkers==='1';
    const lightningFlash=storage.getItem('dz-lightning-flash');
    if(lightningFlash==='0'||lightningFlash==='1')out.lightningFlash=lightningFlash==='1';
    const reduceMotion=storage.getItem('dz-reduce-motion');
    if(reduceMotion==='0'||reduceMotion==='1')out.reduceMotion=reduceMotion==='1';
    const colorGrade=storage.getItem('dz-color-grade');
    if(colorGrade==='0'||colorGrade==='1')out.colorGrade=colorGrade==='1';
  }catch{}
  return out;
}

export function saveSettings(storage,settings){
  try{
    storage.setItem('dz-volume',String(cleanVolume(settings.volume)));
    storage.setItem('dz-sens',String(cleanSensitivity(settings.sensitivity)));
    if(typeof settings.radar==='boolean')storage.setItem('dz-radar',settings.radar?'1':'0');
    if(typeof settings.weaponHints==='boolean')storage.setItem('dz-weapon-hints',settings.weaponHints?'1':'0');
    if(typeof settings.mapMarkers==='boolean')storage.setItem('dz-map-markers',settings.mapMarkers?'1':'0');
    if(typeof settings.lightningFlash==='boolean')storage.setItem('dz-lightning-flash',settings.lightningFlash?'1':'0');
    if(typeof settings.reduceMotion==='boolean')storage.setItem('dz-reduce-motion',settings.reduceMotion?'1':'0');
    if(typeof settings.colorGrade==='boolean')storage.setItem('dz-color-grade',settings.colorGrade?'1':'0');
  }catch{}
}
