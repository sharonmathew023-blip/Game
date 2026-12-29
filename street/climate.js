// Deterministic Kerala weather and the island story lighting schedule.
// No network, simulation worker, image asset or additional render pass.
export const TIME_MODES=['story','realtime','day','night'];
import {phaseAt,SUNSET_START,TICKS_PER_SECOND,CYCLE_TICKS} from './story-clock.js?v=dz1';
export const STORY_START=18;
export const DAY_SECONDS=CYCLE_TICKS/TICKS_PER_SECOND;
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const mix=(a,b,t)=>a+(b-a)*t;
const blend=(a,b,t)=>a.map((n,i)=>mix(n,b[i],t));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
export function cleanTimeMode(mode){return TIME_MODES.includes(mode)?mode:'story'}
export function cleanStorySeconds(value){return Number.isFinite(value)?clamp(value,0,1e9):0}
export function clockHour(mode,seconds=0,now=new Date()){
  if(mode==='day')return 12;
  if(mode==='night')return 23;
  if(mode==='realtime')return now.getHours()+now.getMinutes()/60+now.getSeconds()/3600;
  return phaseAt(SUNSET_START+cleanStorySeconds(seconds)*TICKS_PER_SECOND).hour;
}
export function clockLabel(hour){
  const m=Math.floor(((hour%24+24)%24)*60);
  return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
}
// Rainfall is intermittent. Amount of standing water lags behind rainfall.
export const WEATHER={
  clear:{name:'CLEAR',rain:0,cloud:.23,fog:.12,wet:.06,hearing:1,visibility:32,storm:0},
  cloudy:{name:'CLOUDY',rain:0,cloud:.67,fog:.26,wet:.22,hearing:1,visibility:30,storm:0},
  rain:{name:'RAIN',rain:.7,cloud:.88,fog:.65,wet:.86,hearing:.77,visibility:23,storm:0},
  heavy:{name:'HEAVY RAIN',rain:1.3,cloud:.96,fog:1.1,wet:1,hearing:.58,visibility:16,storm:1},
  fog:{name:'FOG',rain:0,cloud:.56,fog:1.48,wet:.38,hearing:.94,visibility:14,storm:0}
};
export const WEATHER_SEQUENCE=[['cloudy',50],['clear',105],['rain',65],['cloudy',70],['fog',55],['clear',110],['heavy',55],['cloudy',70]];
export const WEATHER_PERIOD=WEATHER_SEQUENCE.reduce((n,w)=>n+w[1],0);
export function weatherAt(seconds){
  const total=cleanStorySeconds(seconds);
  let t=total%WEATHER_PERIOD,i=0;
  while(t>=WEATHER_SEQUENCE[i][1]){t-=WEATHER_SEQUENCE[i][1];i++}
  const id=WEATHER_SEQUENCE[i][0],next=WEATHER_SEQUENCE[(i+1)%WEATHER_SEQUENCE.length][0];
  const a=WEATHER[id],b=WEATHER[next],f=smooth(WEATHER_SEQUENCE[i][1]-9,WEATHER_SEQUENCE[i][1],t);
  const result={id:f>.5?next:id,name:f>.5?b.name:a.name};
  for(const k of ['rain','cloud','fog','wet','hearing','visibility','storm'])result[k]=mix(a[k],b[k],f);
  // After a shower roads dry over the first 35 seconds of a dry spell.
  if(a.rain>0&&b.rain===0)result.wet=a.wet;
  const prev=WEATHER[WEATHER_SEQUENCE[(i+WEATHER_SEQUENCE.length-1)%WEATHER_SEQUENCE.length][0]];
  if(total>=WEATHER_SEQUENCE[0][1]&&prev.rain>0&&a.rain===0)result.wet=Math.max(result.wet,mix(prev.wet,a.wet,smooth(0,35,t)));
  return result;
}
// Raw display-space artist colours for the existing film-grade renderer.
const KEYS=[
  [0,  [.028,.047,.105],[.095,.135,.208],[.075,.112,.17],[.13,.18,.27],[.06,.09,.16]],
  [4.5,[.055,.077,.15],[.16,.185,.27],[.13,.17,.24],[.18,.22,.32],[.11,.14,.24]],
  [6,  [.22,.39,.60],[.94,.49,.25],[.54,.46,.39],[.55,.49,.39],[.92,.52,.25]],
  [7.5,[.31,.58,.83],[.76,.79,.76],[.58,.70,.75],[.65,.72,.77],[1.07,.86,.59]],
  [12, [.19,.47,.82],[.77,.85,.91],[.61,.75,.83],[.72,.83,.93],[1.07,1.01,.86]],
  [16, [.26,.48,.77],[.82,.79,.65],[.61,.68,.67],[.68,.71,.75],[1.08,.85,.53]],
  [18, [.24,.24,.48],[1.05,.39,.14],[.60,.37,.27],[.44,.36,.39],[1.12,.40,.17]],
  [19.5,[.061,.09,.20],[.20,.16,.29],[.18,.19,.28],[.20,.23,.35],[.19,.20,.38]],
  [24, [.028,.047,.105],[.095,.135,.208],[.075,.112,.17],[.13,.18,.27],[.06,.09,.16]]
];
export function lightAt(hour,weather=WEATHER.clear){
  const h=(hour%24+24)%24;
  let i=0;while(i<KEYS.length-2&&h>KEYS[i+1][0])i++;
  const a=KEYS[i],b=KEYS[i+1],t=smooth(a[0],b[0],h);
  const [zenith,horizon,air,ambient,sunLight]=a.slice(1).map((c,k)=>blend(c,b[k+1],t));
  const angle=(h-6)*Math.PI/12,alt=Math.sin(angle);
  const sunDir=[Math.cos(angle)*.96,alt*.96,-.28],moonDir=sunDir.map(n=>-n);
  const day=smooth(-.14,.16,alt),twilight=1-smooth(.02,.48,Math.abs(alt));
  const over=weather.cloud,dim=1-over*.48;
  const grey=blend([.12,.16,.23],[.53,.60,.66],day);
  const dawnFog=Math.max(0,1-Math.abs(h-6)/1.8)*.34;
  const fog=weather.fog+dawnFog;
  return {
    hour:h,day,twilight,sunDir,moonDir,cloud:over,wet:weather.wet,rain:weather.rain,
    fog,storm:weather.storm,hearing:weather.hearing,visibility:weather.visibility*(.68+.32*day),
    name:weather.name,weatherId:weather.id||'clear',
    skyZenith:blend(zenith,grey,over*.55),skyHorizon:blend(horizon,grey,over*.38),
    airColor:blend(air,grey,clamp(fog*.24)),
    ambient:ambient.map(n=>n*dim),sunLight:sunLight.map(n=>n*(1-over*.72)),
    lights:mix(1,.18,day)
  };
}
export function climateAt(mode,seconds,now,storyTick){
  const hour=mode==='story'&&Number.isFinite(storyTick)?phaseAt(storyTick).hour:clockHour(mode,seconds,now);
  return lightAt(hour,weatherAt(seconds));
}
export function openingClimate(){return lightAt(3.6,{...WEATHER.heavy,id:'heavy',storm:0,fog:.46})}
// Hearing is independent of the particle toggle, so reducing visual effects
// cannot provide an AI advantage; an alerted infected remembers the player.
export function hearingRadius(climate,{noise=0,speed=0,crouching=false}={}){
  return (noise>3?29:noise>0?22:crouching?7.5:speed>.5?17:13)*climate.hearing;
}
export function detectsPlayer(climate,distance,lineOfSight,activity){
  return distance<=hearingRadius(climate,activity)||(lineOfSight&&distance<=climate.visibility);
}
// Daytime infected stay passive until a shot, loud engine noise or a touch wakes them.
export function zombiePassive(climate,noise=0){
  return climate.day>.55&&noise<3;
}
