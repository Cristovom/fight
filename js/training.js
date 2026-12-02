const trainingDialog=el('trainingOptions');
const exerciseSelect=el('trainingExercise');
const trainingKey='pimentas-fight.training.v1';
const trainingExercises={
 defense:{
  name:'Defesa',goal:3,
  instruction:'Segure Defesa para bloquear três socos do adversário.',
  counts:(fighter,kind,outcome)=>fighter===D&&kind==='soco'&&outcome==='blocked',
 },
 combo:{
  name:'Combo',goal:1,
  instruction:'Acerte um soco de perto e aperte Chute antes de o soco terminar.',
  counts:(fighter,kind,outcome)=>fighter===P&&outcome==='combo',
 },
 special:{
  name:'Especial',goal:1,
  instruction:'Encha a barra de especial e acerte o adversário com o golpe.',
  counts:(fighter,kind,outcome)=>fighter===P&&kind==='especial'&&outcome==='hit',
 },
};

let trainingExercise='', trainingCount=0, trainingAttackDelay=0, resumeAfterTraining=false;
const completedExercises=readCompletedExercises();

function readCompletedExercises(){
 try{
  const saved=JSON.parse(localStorage.getItem(trainingKey));
  if(Array.isArray(saved)){
   return new Set(saved.filter(id=>typeof id==='string'&&Object.hasOwn(trainingExercises,id)));
  }
 }catch{}
 return new Set();
}

function renderTrainingGuide(){
 const exercise=trainingExercises[trainingExercise];
 el('trainingGuide').hidden=!exercise;
 if(!exercise)return;
 const complete=trainingCount===exercise.goal;
 el('trainingGuide').classList.toggle('complete',complete);
 el('trainingGuideTitle').textContent=exercise.name;
 el('trainingGuideProgress').textContent=complete?'Concluído · '+trainingCount+'/'+exercise.goal:trainingCount+'/'+exercise.goal;
 el('trainingGuideInstruction').textContent=complete?'Abra Opções de treino para escolher outro exercício.':exercise.instruction;
}

function beginTraining(){
 el('trainingOpen').hidden=mode!=='train';
 if(mode!=='train')trainingExercise='';
 trainingCount=0;
 renderTrainingGuide();
}

function positionTrainingFighters(){
 if(!trainingExercise)return;
 P.x=W/2-55;D.x=W/2+55;
 trainingAttackDelay=.85;
}

function trainingOpponent(dt){
 if(!trainingExercise)return {block:guardDummy};
 if(trainingExercise!=='defense'||trainingCount>=trainingExercises.defense.goal||!free(D)||D.statusTime)return {};
 const gap=P.x-D.x;
 trainingAttackDelay=Math.max(0,trainingAttackDelay-dt);
 if(Math.abs(gap)>135)return {[gap<0?'left':'right']:true};
 if(trainingAttackDelay)return {};
 trainingAttackDelay=.85;
 return {punch:true};
}

function recordTrainingStrike(fighter,kind,outcome){
 const exercise=trainingExercises[trainingExercise];
 if(trainingCount>=exercise.goal||!exercise.counts(fighter,kind,outcome))return;
 trainingCount++;
 if(trainingCount===exercise.goal){
  completedExercises.add(trainingExercise);
  try{localStorage.setItem(trainingKey,JSON.stringify([...completedExercises]))}catch{}
 }
 renderTrainingGuide();
}

function toggleTrainingGuard(){
 guardDummy=!guardDummy;
 el('trainingGuard').setAttribute('aria-pressed',String(guardDummy));
 el('trainingGuardState').textContent=guardDummy?'Ligada':'Desligada';
}

function updateTrainingAction(){
 const action=el('trainingApply');
 action.textContent=trainingExercise&&!exerciseSelect.value?'Voltar ao treino livre':'Iniciar exercício';
 action.disabled=!trainingExercise&&!exerciseSelect.value;
}

el('trainingOpen').onclick=()=>{
 if(mode!=='train'||trainingDialog.open)return;
 resumeAfterTraining=phase==='fight';
 if(resumeAfterTraining)pauseGame();
 exerciseSelect.value=trainingExercise;
 for(const option of exerciseSelect.options){
  if(!option.value)continue;
  const id=option.value;
  option.textContent=trainingExercises[id].name+(completedExercises.has(id)?' · concluído':'');
 }
 updateTrainingAction();
 el('trainingGuard').disabled=el('trainingCharge').disabled=Boolean(trainingExercise);
 el('trainingStatus').textContent='';
 el('trainingOpen').focus({preventScroll:true});
 trainingDialog.showModal();
 exerciseSelect.focus({preventScroll:true});
};

trainingDialog.addEventListener('close',()=>{
 if(resumeAfterTraining&&phase==='paused')pauseGame();
 resumeAfterTraining=false;
});
exerciseSelect.onchange=updateTrainingAction;
function restartTraining(){
 resumeAfterTraining=false;
 trainingDialog.close();
 start();
}
el('trainingApply').onclick=()=>{
 trainingExercise=exerciseSelect.value;
 restartTraining();
};
el('trainingGuard').onclick=toggleTrainingGuard;
el('trainingCharge').onclick=()=>{
 P.energy=100;
 P.cool=0;
 updateHudMeter('energy1',P.energy,true);
 el('trainingStatus').textContent='Especial pronto.';
};
el('trainingReset').onclick=restartTraining;

addEventListener('keydown',event=>{
 if(event.code==='KeyB'&&!event.repeat&&mode==='train'&&phase==='fight'&&!trainingExercise)toggleTrainingGuard();
});
