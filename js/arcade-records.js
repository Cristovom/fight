const arcadeStorageKey='pimentas-fight.arcade.v1';
const arcadeChallenges=[
 {id:'first',title:'Primeiro título',goal:'Vença a final do Arcade.'},
 {id:'unbroken',title:'Sem repetir',goal:'Conclua uma campanha sem repetir nenhuma luta.'},
 {id:'perfect',title:'Round perfeito',goal:'Conclua uma campanha com um nocaute sem perder vida no round.'},
 {id:'trio',title:'Trinca de campeões',goal:'Vença o Arcade com três lutadores diferentes.'},
];

function loadArcadeRecords(){
 const records={fighters:{},challenges:{}};
 let saved;
 try{saved=JSON.parse(localStorage.getItem(arcadeStorageKey)||'null')}
 catch{return records}
 for(const id of Object.keys(fighters)){
  const entry=saved?.fighters?.[id];
  if(Number.isSafeInteger(entry?.wins)&&entry.wins>0&&
   Number.isSafeInteger(entry.bestMs)&&entry.bestMs>=0){
   records.fighters[id]={wins:entry.wins,bestMs:entry.bestMs};
  }
 }
 for(const {id} of arcadeChallenges){
  if(saved?.challenges?.[id]===true)records.challenges[id]=true;
 }
 return records;
}
const arcadeRecords=loadArcadeRecords();

function formatArcadeTime(ms){
 const tenths=Math.floor(ms/100);
 const minutes=String(Math.floor(tenths/600)).padStart(2,'0');
 const seconds=String(Math.floor(tenths/10)%60).padStart(2,'0');
 return minutes+':'+seconds+','+(tenths%10);
}

function saveArcadeCompletion(run){
 const id=run.home.lineup[0];
 const {combatMs,retries,perfect}=run.stats;
 const previous=arcadeRecords.fighters[id];
 const record=!previous||combatMs<previous.bestMs;
 arcadeRecords.fighters[id]={
  wins:(previous?.wins??0)+1,
  bestMs:record?combatMs:previous.bestMs,
 };
 const achieved={first:true,unbroken:retries===0,perfect,trio:Object.keys(arcadeRecords.fighters).length>=3};
 const unlocked=[];
 for(const challenge of arcadeChallenges){
  if(achieved[challenge.id]&&!arcadeRecords.challenges[challenge.id]){
   arcadeRecords.challenges[challenge.id]=true;
   unlocked.push(challenge.title);
  }
 }
 try{localStorage.setItem(arcadeStorageKey,JSON.stringify(arcadeRecords))}
 catch{/* Records remain available during this visit. */}
 return {record,unlocked};
}

function renderArcadeRecords(){
 const titleCount=Object.keys(arcadeRecords.fighters).length;
 document.getElementById('recordsSummary').textContent=titleCount+' de '+Object.keys(fighters).length+' lutadores campeões';
 const entries=Object.entries(fighters).sort(([a],[b])=>
  (arcadeRecords.fighters[a]?.bestMs??Infinity)-(arcadeRecords.fighters[b]?.bestMs??Infinity));
 const rows=entries.map(([id,name])=>{
  const entry=arcadeRecords.fighters[id];
  const row=document.createElement('tr');
  const fighter=document.createElement('th');
  fighter.scope='row';
  fighter.textContent=name;
  row.append(fighter);
  for(const text of [entry?String(entry.wins):'0',entry?formatArcadeTime(entry.bestMs):'—']){
   const cell=document.createElement('td');
   cell.textContent=text;
   row.append(cell);
  }
  return row;
 });
 document.getElementById('recordsTable').replaceChildren(...rows);
 const challenges=arcadeChallenges.map(({id,title,goal})=>{
  const earned=arcadeRecords.challenges[id]===true;
  const item=document.createElement('li');
  const name=document.createElement('strong');
  name.textContent=title;
  const status=document.createElement('span');
  status.className=earned?'earned':'';
  status.textContent=earned?'Concluído':'Pendente';
  const hint=document.createElement('p');
  hint.textContent=goal;
  item.append(name,status,hint);
  return item;
 });
 document.getElementById('arcadeChallenges').replaceChildren(...challenges);
}

document.getElementById('recordsBtn').onclick=()=>{
 renderArcadeRecords();
 document.getElementById('records').showModal();
};
