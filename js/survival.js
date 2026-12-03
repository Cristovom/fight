const survivalStorageKey='pimentas-fight.survival.v1';
const survivalRecovery=12;
let survivalRun=null;

function loadSurvivalRecords(){
 const records={};
 try{
  const saved=JSON.parse(localStorage.getItem(survivalStorageKey)||'null');
  for(const id of Object.keys(fighters)){
   if(Number.isSafeInteger(saved?.[id])&&saved[id]>0)records[id]=saved[id];
  }
 }catch{}
 return records;
}
const survivalRecords=loadSurvivalRecords();

function createSurvivalRun(lineup,homeArena){
 return {
  home:{lineup:[...lineup],arena:homeArena},
  opponents:[],lastOpponent:null,lastArena:homeArena,
  fight:null,result:null,wins:0,hp:100,energy:0,ended:false,
 };
}
function chooseSurvivalFight(run){
 if(run.ended||(run.fight&&!run.result))return null;
 if(!run.opponents.length)run.opponents=shuffled(Object.keys(fighters).filter(id=>id!==run.home.lineup[0]));
 if(run.opponents.length>1&&run.opponents[0]===run.lastOpponent)run.opponents.push(run.opponents.shift());
 const opponent=run.opponents.shift();
 const nextArena=run.wins===0?run.home.arena:shuffled(Object.keys(stages).filter(id=>id!==run.lastArena))[0];
 run.lastOpponent=opponent;
 run.lastArena=nextArena;
 run.result=null;
 run.fight={number:run.wins+1,opponent,arena:nextArena};
 return run.fight;
}
function finishSurvivalRound(winner){
 const run=survivalRun;
 if(!run||run.result)return;
 const won=winner===0&&P.hp>0;
 run.ended=!won;
 let record=false,recovery=0;
 if(won){
  run.wins++;
  run.hp=Math.min(100,P.hp+survivalRecovery);
  run.energy=P.energy;
  recovery=run.hp-P.hp;
  const id=run.home.lineup[0];
  if(run.wins>(survivalRecords[id]||0)){
   survivalRecords[id]=run.wins;
   record=true;
   try{localStorage.setItem(survivalStorageKey,JSON.stringify(survivalRecords))}catch{}
  }
 }
 run.result={won,record,recovery};
 renderSurvivalHud();
}
function startSurvivalFight(){
 const run=survivalRun;
 const fight=chooseSurvivalFight(run);
 if(!fight)return;
 selected=[run.home.lineup[0],fight.opponent];
 arena=fight.arena;
 start();
}
function restartSurvival(){
 const home=survivalRun.home;
 survivalRun=createSurvivalRun(home.lineup,home.arena);
 startSurvivalFight();
}
function renderSurvivalLobby(visible){
 el('survivalInfo').hidden=!visible;
 if(!visible)return;
 const best=survivalRecords[selected[0]]||0;
 el('survivalBest').textContent=best+' '+(best===1?'vitória':'vitórias');
 const leader=Object.keys(fighters).reduce((best,id)=>(survivalRecords[id]||0)>(survivalRecords[best]||0)?id:best,selected[0]);
 el('survivalLeader').textContent=survivalRecords[leader]?fighters[leader]+' · '+survivalRecords[leader]:'Nenhum recorde registrado';
}
function renderSurvivalHud(){
 el('survivalHud').hidden=!survivalRun;
 if(!survivalRun)return;
 const {fight,wins,home}=survivalRun;
 el('survivalFight').textContent='SOBREVIVÊNCIA · LUTA '+fight.number;
 el('survivalWins').textContent=wins+' vitórias · Recorde '+(survivalRecords[home.lineup[0]]||0);
}
function survivalResult(){
 const {result,wins,hp,energy,home}=survivalRun;
 const record='Recorde · '+(survivalRecords[home.lineup[0]]||0)+' vitórias';
 if(result.won){
  overlay('Vitória','Próxima luta',startSurvivalFight,{
   detail:[wins+' vitórias · '+(result.record?'Novo recorde!':record),
    'Próxima luta · Vida '+hp+'% (+'+result.recovery+') · Especial '+Math.floor(energy)+'%'].join('\n'),
   kind:'survival-win',
  });
 }else{
  overlay('Fim da sequência','Tentar novamente',restartSurvival,{
   detail:[wins+' vitórias consecutivas',record].join('\n'),kind:'survival-end',
  });
 }
}
