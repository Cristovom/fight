const preferencesKey='pimentas-fight.settings.v1';
const defaultSettings={master:100,music:35,effects:100,muted:true,devices:['auto','auto']};
function volumeSetting(value,fallback){
 return Number.isFinite(value)?Math.max(0,Math.min(100,value)):fallback;
}
function loadPreferences(){
 let saved={};
 try{saved=JSON.parse(localStorage.getItem(preferencesKey)||'{}')||{}}
 catch{/* Settings remain usable without storage. */}
 return {
  master:volumeSetting(saved.master,defaultSettings.master),
  music:volumeSetting(saved.music,defaultSettings.music),
  effects:volumeSetting(saved.effects,defaultSettings.effects),
  visualEffects:['full','reduced'].includes(saved.visualEffects)?saved.visualEffects:'system',
  muted:typeof saved.muted==='boolean'?saved.muted:defaultSettings.muted,
  devices:[0,1].map(i=>typeof saved.devices?.[i]==='string'?saved.devices[i]:'auto'),
  padCalibration:saved.padCalibration&&typeof saved.padCalibration==='object'?saved.padCalibration:{},
  profiles:[0,1].map(i=>{
   const profile=saved.profiles?.[i];
   // Preserve v9 mappings in the first custom slot, leaving detection active.
   const old=Object.entries(saved.bindings?.[i]||{})
    .filter(([,button])=>Number.isInteger(button)&&button>=0)
    .map(([action,button])=>[action,'b:'+button]);
   return {
    selected:['custom1','custom2'].includes(profile?.selected)?profile.selected:'auto',
    layout:['ps2','ps2Direct','standard'].includes(profile?.layout)?profile.layout:'auto',
    custom1:profile?.custom1||Object.fromEntries(old),
    custom2:profile?.custom2||{},
   };
  }),
 };
}
const settings=loadPreferences();
function savePreferences(){
 try{localStorage.setItem(preferencesKey,JSON.stringify(settings))}
 catch{/* Changes still apply for this session. */}
}
