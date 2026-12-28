// Stored settings are always clamped. Bad or blocked storage keeps defaults.
export const DEFAULT_SETTINGS={volume:.8,sensitivity:1,radar:true};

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
  }catch{}
  return out;
}

export function saveSettings(storage,settings){
  try{
    storage.setItem('dz-volume',String(cleanVolume(settings.volume)));
    storage.setItem('dz-sens',String(cleanSensitivity(settings.sensitivity)));
    if(typeof settings.radar==='boolean')storage.setItem('dz-radar',settings.radar?'1':'0');
  }catch{}
}
