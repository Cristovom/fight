const arcadeRoute=[
 {difficulty:'Fácil',delay:[.30,.25],attack:.49,counter:.06,charge:.27},
 {difficulty:'Normal',delay:[.23,.20],attack:.60,counter:.13,charge:.40},
 {difficulty:'Difícil',delay:[.17,.17],attack:.69,counter:.23,charge:.50},
 {difficulty:'Semifinal',delay:[.12,.16],attack:.76,counter:.32,charge:.61},
 {difficulty:'Final',delay:[.09,.13],attack:.84,counter:.42,charge:.73},
];

function arcadeBoss(player){
 return player==='boxe'?'palmeiras':'boxe';
}

function shuffled(items){
 const result=[...items];
 for(let i=result.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));
  [result[i],result[j]]=[result[j],result[i]];
 }
 return result;
}
function createArcadeRun(lineup,homeArena,profileToken=''){
 const [player]=lineup;
 const boss=arcadeBoss(player);
 const opponents=shuffled(Object.keys(fighters).filter(id=>id!==player&&id!==boss));
 const arenas=shuffled(Object.keys(stages));
 return {
  index:0,
  profileToken,
  stats:{combatMs:0,retries:0,perfect:false},
  fights:arcadeRoute.map((stage,i)=>({
   ...stage,arena:arenas[i],opponent:i===arcadeRoute.length-1?boss:opponents[i],
  })),
  home:{lineup:[...lineup],arena:homeArena},
 };
}

function arcadeCpuInput(fighter,player,stage){
 const gap=player.x-fighter.x;
 const distance=Math.abs(gap);
 const [minimum,variation]=stage.delay;
 const delay=minimum+variation*Math.random();
 const controls={};
 const toward=gap>0?'right':'left';
 if(fighter.energy>=100&&!fighter.cool&&distance>180){
  controls.special=true;
 }else if(distance>190){
  if(fighter.energy<100&&distance>310&&Math.random()<stage.charge)controls.charge=true;
  else controls[toward]=true;
 }else{
  const attacking=['soco','chute','especial'].includes(player.anim);
  if(attacking&&Math.random()<stage.counter)controls.block=true;
  else if(Math.random()<stage.attack)controls[distance<=ACT.soco.reach&&Math.random()<.58?'punch':'kick']=true;
  else if(Math.random()<.60)controls.block=true;
  else controls.jump=true;
 }
 return {delay,controls};
}
