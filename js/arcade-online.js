(()=>{
const {normalizeArcadeName,validArcadeTime}=window.arcadeRankingRules;

const rankingKey='pimentas-fight.arcade-online.v1';
const endpoint='/api/arcade-ranking';
const get=id=>document.getElementById(id);
const nameInput=get('arcadeName');
const status=get('arcadeOnlineStatus');
const rankingBody=get('rankingTable');
const delayLimit=7000;
const onlineData=loadRankingProfile();
let sending=null,loadSequence=0;

function loadRankingProfile(){
 try{
  const saved=JSON.parse(localStorage.getItem(rankingKey)||'null');
  if(Array.isArray(saved?.profiles)){
   const profiles=saved.profiles.filter(profile=>normalizeArcadeName(profile?.name)&&
    typeof profile.token==='string'&&/^[0-9a-f]{48}$/.test(profile.token));
   return {active:typeof saved.active==='string'?saved.active:'',profiles};
  }
 }catch{/* Keep a profile in memory when storage is unavailable. */}
 return {active:'',profiles:[]};
}
function persist(){
 try{localStorage.setItem(rankingKey,JSON.stringify(onlineData))}
 catch{/* The profile remains usable during this visit. */}
}
function currentProfile(){
 return onlineData.profiles.find(profile=>profile.token===onlineData.active);
}
function showProfile(){
 const profile=currentProfile();
 get('arcadeProfileStatus').textContent=profile
  ?'Publicação ativada para '+profile.name+'.'
  :'Publicação desativada. Seus recordes locais continuam disponíveis.';
 get('arcadeStopPublishing').hidden=!profile;
 get('arcadeLobbyName').textContent=profile?'Ranking online · '+profile.name:'Jogando sem publicar tempos';
}
function saveProfile(){
 const name=normalizeArcadeName(nameInput.value);
 if(!name){
  status.textContent='Use de 2 a 24 caracteres com letras ou números.';
  nameInput.focus();
  return;
 }
 let profile=onlineData.profiles.find(item=>item.name.toLocaleLowerCase('pt-BR')===name.toLocaleLowerCase('pt-BR'));
 if(!profile){
  const token=Array.from(crypto.getRandomValues(new Uint8Array(24)),v=>v.toString(16).padStart(2,'0')).join('');
  profile={name,token};
  onlineData.profiles.push(profile);
 }
 onlineData.active=profile.token;
 nameInput.value=profile.name;
 persist();
 showProfile();
 status.textContent='Os tempos serão enviados automaticamente ao concluir o Arcade.';
 refreshRanking();
}
function stopPublishing(){
 const profile=currentProfile();
 if(profile)delete profile.pending;
 onlineData.active='';
 persist();
 showProfile();
 status.textContent='Publicação automática pausada.';
 nameInput.focus();
}

async function sendPending(){
 if(sending)return sending;
 const profile=currentProfile();
 if(!profile?.pending)return false;
 sending=(async()=>{
  while(currentProfile()===profile&&profile.pending){
   const pending=profile.pending;
   try{
    const response=await fetch(endpoint,{
     method:'POST',
     headers:{'Content-Type':'application/json'},
     body:JSON.stringify({token:profile.token,name:profile.name,fighter:pending.fighter,ms:pending.ms}),
     signal:AbortSignal.timeout(delayLimit),
    });
    if(!response.ok)return false;
    const result=await response.json();
    if(!validArcadeTime(result.bestMs)||typeof result.id!=='string')return false;
    profile.bestMs=result.bestMs;
    profile.publicId=result.id;
    if(profile.pending===pending)delete profile.pending;
    persist();
   }catch{return false}
  }
  return currentProfile()===profile;
 })().finally(()=>{sending=null});
 return sending;
}

async function publishRun(token,fighter,ms){
 const profile=currentProfile();
 if(!profile||profile.token!==token||!validArcadeTime(ms))return '';
 if(!validArcadeTime(profile.bestMs)||ms<profile.bestMs){
  if(!profile.pending||ms<profile.pending.ms)profile.pending={fighter,ms};
  persist();
 }
 if(!profile.pending)return 'Melhor tempo online · '+formatArcadeTime(profile.bestMs);
 if(!await sendPending()){
  return currentProfile()===profile?'Recorde online pendente de envio.':'';
 }
 return 'Melhor tempo online · '+formatArcadeTime(profile.bestMs);
}

async function refreshRanking(){
 const sequence=++loadSequence;
 status.textContent='Carregando ranking…';
 if(currentProfile()?.pending)await sendPending();
 try{
  const response=await fetch(endpoint,{signal:AbortSignal.timeout(delayLimit)});
  if(!response.ok)throw Error('Ranking indisponível');
  const {entries}=await response.json();
  if(!Array.isArray(entries))throw Error('Ranking indisponível');
  if(sequence!==loadSequence)return;
  const profile=currentProfile();
  rankingBody.replaceChildren(...entries.slice(0,20).map((entry,index)=>{
   const row=document.createElement('tr');
   const own=entry.id===profile?.publicId;
   const position=document.createElement('td');
   position.textContent=String(index+1);
   const name=document.createElement('th');
   name.scope='row';
   name.textContent=entry.name+(own?' (você)':'');
   const fighter=document.createElement('td');
   fighter.textContent=Object.hasOwn(fighters,entry.fighter)?fighters[entry.fighter]:entry.fighter;
   const time=document.createElement('td');
   time.textContent=formatArcadeTime(entry.ms);
   row.append(position,name,fighter,time);
   return row;
  }));
  const personal=validArcadeTime(profile?.bestMs)?'Seu melhor tempo online: '+formatArcadeTime(profile.bestMs)+'. ':'';
  status.textContent=personal+(entries.length?'Melhores tempos do Arcade.':'O ranking ainda está vazio.');
 }catch{
  if(sequence!==loadSequence)return;
  rankingBody.replaceChildren();
  status.textContent=currentProfile()?.pending
   ?'Ranking online indisponível. Seu melhor tempo está pendente de envio.'
   :'Ranking online indisponível. Você pode continuar jogando localmente.';
 }
}
function showRecordsTab(online){
 get('offlineRecords').hidden=online;
 get('onlineRecords').hidden=!online;
 get('recordsLocalTab').setAttribute('aria-pressed',String(!online));
 get('recordsOnlineTab').setAttribute('aria-pressed',String(online));
 if(online)refreshRanking();
}
function showKeys(){
 const keys=get('arcadeKeys');
 keys.hidden=!keys.hidden;
 get('arcadeKeysBtn').setAttribute('aria-expanded',String(!keys.hidden));
 (keys.hidden?nameInput:keys.firstElementChild).focus();
}
for(const char of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 _-⌫'){
 const key=document.createElement('button');
 key.type='button';
 key.textContent=char===' '?'␣':char;
 if(char===' ')key.setAttribute('aria-label','Espaço');
 if(char==='⌫')key.setAttribute('aria-label','Apagar caractere');
 key.onclick=()=>{
  const chars=[...nameInput.value];
  if(char==='⌫')chars.pop();
  else if(chars.length<24)chars.push(char);
  nameInput.value=chars.join('');
 };
 get('arcadeKeys').append(key);
}
nameInput.value=currentProfile()?.name??'';
get('arcadeNameForm').onsubmit=event=>{event.preventDefault();saveProfile()};
get('arcadeStopPublishing').onclick=stopPublishing;
get('recordsLocalTab').onclick=()=>showRecordsTab(false);
get('recordsOnlineTab').onclick=()=>showRecordsTab(true);
get('arcadeKeysBtn').onclick=showKeys;
get('arcadeRefreshRanking').onclick=refreshRanking;
addEventListener('online',sendPending);
window.arcadeOnline={
 activeToken:()=>currentProfile()?.token??'',
 publishRun,
};
showProfile();
sendPending();
})();
