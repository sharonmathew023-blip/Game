import {FIREBASE_CONFIG} from './firebase-config.js?v=dz5';
import {cleanNickname,NICK_MAX} from './progress.js?v=dz67';

// Optional cloud layer. Firebase is loaded from its CDN only when a web config
// is present and a player signs in. Guests never touch the network.
export const BOARD_LIMIT=20;
export const SCORE_MODES=['endless','level','daily'];
const SDK='https://www.gstatic.com/firebasejs/10.12.5/';

export function cloudConfigured(config=FIREBASE_CONFIG){
  return !!(config&&typeof config==='object'&&config.apiKey&&config.authDomain&&config.projectId&&config.appId);
}

// Only nicknames are stored and shown. Email addresses are never saved.
export function cleanBoardName(name){
  const out=cleanNickname(name).replace(/@/g,'').replace(/[^\w .\-]/g,'').replace(/\s+/g,' ').trim().slice(0,NICK_MAX);
  return out||'Guest';
}

export function boardIdFor(mode,dailyDate){
  if(mode==='endless')return 'endless';
  if(mode==='level')return 'level';
  if(mode==='daily'){
    if(!/^\d{4}-\d{2}-\d{2}$/.test(String(dailyDate||'')))throw Error('Daily board needs a date');
    return 'daily-'+dailyDate;
  }
  throw Error('Unknown board '+mode);
}

function whole(value,min,max){
  return Number.isInteger(value)&&value>=min&&value<=max;
}

// Mirrors firestore.rules. Silly scores are rejected on the phone and again on
// the server: impossible points, kills or waves, and names with an @ sign.
export function validScoreEntry(entry){
  if(!entry||typeof entry!=='object')return {ok:false,reason:'No score'};
  const {uid,nickname,mode}=entry;
  if(typeof uid!=='string'||!/^[A-Za-z0-9_-]{6,128}$/.test(uid))return {ok:false,reason:'Sign in first'};
  if(!SCORE_MODES.includes(mode))return {ok:false,reason:'Unknown mode'};
  const score=entry.score,wave=entry.wave,kills=entry.kills,duration=entry.duration??0;
  if(!whole(score,0,20000000))return {ok:false,reason:'Score out of range'};
  if(!whole(wave,1,9999))return {ok:false,reason:'Wave out of range'};
  if(!whole(kills,0,100000))return {ok:false,reason:'Kills out of range'};
  if(!whole(duration,0,86400))return {ok:false,reason:'Time out of range'};
  if(score>kills*1100+1000)return {ok:false,reason:'Score is too high for the kills'};
  if(kills>wave*60+40)return {ok:false,reason:'Too many kills for the wave'};
  const name=cleanBoardName(nickname);
  if(name==='Guest'&&!nickname)return {ok:false,reason:'Pick a nickname'};
  const clean={uid,nickname:name,mode,score,wave,kills,duration};
  if(mode==='level'){
    if(!whole(entry.levelId,1,20))return {ok:false,reason:'Level out of range'};
    if(!whole(entry.stars,0,3))return {ok:false,reason:'Stars out of range'};
    if(!whole(wave,1,20))return {ok:false,reason:'Level wave out of range'};
    if(kills>2000||score>220000)return {ok:false,reason:'Level score is too high'};
    clean.levelId=entry.levelId;clean.stars=entry.stars;
  }
  return {ok:true,entry:clean};
}

export function sortBoard(entries){
  return (Array.isArray(entries)?entries:[])
    .filter(e=>e&&typeof e==='object'&&Number.isFinite(e.score))
    .slice()
    .sort((a,b)=>(b.score-a.score)||((b.wave||0)-(a.wave||0))||((b.kills||0)-(a.kills||0)));
}
export function topScoresList(entries,limit=BOARD_LIMIT){
  return sortBoard(entries).slice(0,limit).map((e,i)=>({
    rank:i+1,uid:e.uid||'',nickname:cleanBoardName(e.nickname),score:e.score|0,
    wave:e.wave|0,kills:e.kills|0,levelId:e.levelId|0,stars:e.stars|0
  }));
}
export function friendsBoard(entries,friendUids,limit=BOARD_LIMIT){
  const allowed=new Set(Array.isArray(friendUids)?friendUids:[]);
  return topScoresList(sortBoard(entries).filter(e=>allowed.has(e.uid)),limit);
}
export function profileToCloud(profile){
  return {
    nickname:cleanBoardName(profile.nickname),
    bestScore:Math.max(0,profile.bestScore|0),
    bestWave:Math.max(0,profile.bestWave|0),
    bestKills:Math.max(0,profile.bestKills|0),
    totalKills:Math.max(0,profile.totalKills|0),
    runs:Math.max(0,profile.runs|0),
    xp:Math.max(0,profile.xp|0),
    stars:{...(profile.stars||{})},
    skins:[...(profile.skins||['default'])],
    selectedSkin:profile.selectedSkin||'default',
    achievements:{...(profile.achievements||{})},
    daily:{...(profile.daily||{date:'',best:0,played:0})}
  };
}

let sdk=null,app=null,auth=null,db=null;
async function ensure(){
  if(sdk)return sdk;
  if(!cloudConfigured())throw Error('Cloud login needs your Firebase web config.');
  const [appMod,authMod,fsMod]=await Promise.all([
    import(SDK+'firebase-app.js'),import(SDK+'firebase-auth.js'),import(SDK+'firebase-firestore.js')
  ]);
  app=(appMod.getApps?.()||[])[0]||appMod.initializeApp(FIREBASE_CONFIG);
  auth=authMod.getAuth(app);db=fsMod.getFirestore(app);
  sdk={appMod,authMod,fsMod};
  return sdk;
}

function publicUser(user){
  if(!user)return null;
  return {uid:user.uid,displayName:cleanBoardName(user.displayName||'Player'),photo:user.photoURL||''};
}
export async function watchAuth(callback){
  if(!cloudConfigured()){callback(null);return ()=>{}}
  const {authMod}=await ensure();
  return authMod.onAuthStateChanged(auth,user=>callback(publicUser(user)),()=>callback(null));
}
export async function signInWithGoogle(){
  const {authMod}=await ensure();
  const provider=new authMod.GoogleAuthProvider();
  try{
    const result=await authMod.signInWithPopup(auth,provider);
    return publicUser(result.user);
  }catch(error){
    if(error?.code==='auth/popup-blocked'||error?.code==='auth/operation-not-supported-in-this-environment'){
      await authMod.signInWithRedirect(auth,provider);
      return null;
    }
    throw error;
  }
}
export async function signOutCloud(){
  if(!auth)return;
  const {authMod}=await ensure();
  await authMod.signOut(auth);
}
export async function pullProfile(uid){
  const {fsMod}=await ensure();
  const snap=await fsMod.getDoc(fsMod.doc(db,'players',uid));
  return snap.exists()?snap.data():null;
}
export async function pushProfile(uid,profile){
  const {fsMod}=await ensure();
  const data=profileToCloud(profile);
  await fsMod.setDoc(fsMod.doc(db,'players',uid),{...data,updatedAt:fsMod.serverTimestamp()},{merge:true});
  await fsMod.setDoc(fsMod.doc(db,'publicNames',uid),{nickname:data.nickname},{merge:true});
  return data;
}
// One board entry per player per board. A lower score never replaces a higher one.
export async function submitScore(uid,entry){
  const checked=validScoreEntry({...entry,uid});
  if(!checked.ok)throw Error(checked.reason);
  const board=boardIdFor(checked.entry.mode,entry.dailyDate);
  const {fsMod}=await ensure();
  const ref=fsMod.doc(db,'boards',board,'scores',uid);
  let previous=null;
  try{const snap=await fsMod.getDoc(ref);if(snap.exists())previous=snap.data()}catch{}
  if(previous&&Number.isFinite(previous.score)&&previous.score>=checked.entry.score)return {...checked.entry,skipped:true};
  await fsMod.setDoc(ref,{...checked.entry,updatedAt:fsMod.serverTimestamp()});
  return checked.entry;
}
export async function fetchTop(mode,{dailyDate,limit=BOARD_LIMIT}={}){
  const board=boardIdFor(mode,dailyDate);
  const {fsMod}=await ensure();
  const q=fsMod.query(fsMod.collection(db,'boards',board,'scores'),fsMod.orderBy('score','desc'),fsMod.limit(limit));
  const snap=await fsMod.getDocs(q);
  const rows=[];snap.forEach(d=>rows.push({uid:d.id,...d.data()}));
  return topScoresList(rows,limit);
}
export async function fetchFriends(uid){
  const {fsMod}=await ensure();
  const snap=await fsMod.getDocs(fsMod.collection(db,'friends',uid,'list'));
  const rows=[];snap.forEach(d=>rows.push({uid:d.id,nickname:cleanBoardName(d.data().nickname)}));
  return rows.sort((a,b)=>a.nickname.localeCompare(b.nickname));
}
export async function addFriend(uid,friendUid){
  const id=String(friendUid||'').trim();
  if(!/^[A-Za-z0-9_-]{6,128}$/.test(id)||id===uid)throw Error('Enter a valid friend code.');
  const {fsMod}=await ensure();
  let nickname='Player';
  try{
    const snap=await fsMod.getDoc(fsMod.doc(db,'publicNames',id));
    if(snap.exists())nickname=cleanBoardName(snap.data().nickname);
  }catch{}
  await fsMod.setDoc(fsMod.doc(db,'friends',uid,'list',id),{nickname,addedAt:fsMod.serverTimestamp()});
  return {uid:id,nickname};
}
export async function removeFriend(uid,friendUid){
  const {fsMod}=await ensure();
  await fsMod.deleteDoc(fsMod.doc(db,'friends',uid,'list',friendUid));
}
// Friends-only board: read only the score docs of people on the friend list.
export async function friendBoard(mode,friendUids,{dailyDate,limit=BOARD_LIMIT}={}){
  const board=boardIdFor(mode,dailyDate);
  const {fsMod}=await ensure();
  const rows=[];
  for(const uid of [...new Set(friendUids||[])].slice(0,80)){
    const snap=await fsMod.getDoc(fsMod.doc(db,'boards',board,'scores',uid));
    if(snap.exists())rows.push({uid,...snap.data()});
  }
  return friendsBoard(rows,friendUids,limit);
}
