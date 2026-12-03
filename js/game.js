const el=id=>document.getElementById(id);
const moves={},pictures={}, backgrounds={};
const roundLimit=60;
let selected=['palmeiras','boxe'], arena='terminal', mode='cpu', phase='menu', seconds=roundLimit, cpuTime=0, ai={}, audio, last=0, guest=false, sendTimer=0;
const input=[{},{}],taps=[{},{}];
const held=[new Map(),new Map()];
const tapActions=new Set(['punch','kick','special','jump']);
const gameActions=['left','right','jump','duck','block','charge','special','punch','kick'];
const docKeys=[
 {KeyA:'left',KeyD:'right',KeyW:'jump',KeyX:'duck',KeyS:'block',KeyI:'charge',KeyU:'special',KeyJ:'punch',KeyK:'kick',KeyL:'block',Space:'jump'},
 {ArrowLeft:'left',ArrowRight:'right',ArrowUp:'jump',ArrowDown:'block',ShiftRight:'duck',Period:'charge',Comma:'special',KeyN:'punch',KeyM:'kick'},
];
const match={score:[0,0],round:1,stage:'countdown',remaining:0,verdict:null};
const music=el('music');
let resumeAfterSettings=false, arcadeRun=null, canWatchMatchReplay=false;

function tone(hz,dur=.08){
 const amplitude=.09*settings.master*settings.effects/10000;
 if(settings.muted||!audio||!amplitude)return;
 const osc=audio.createOscillator();
 const gain=audio.createGain();
 osc.type='triangle';
 osc.frequency.setValueAtTime(hz,audio.currentTime);
 osc.frequency.exponentialRampToValueAtTime(hz*.45,audio.currentTime+dur);
 gain.gain.setValueAtTime(amplitude,audio.currentTime);
 gain.gain.exponentialRampToValueAtTime(Math.min(.001,amplitude*.1),audio.currentTime+dur);
 osc.connect(gain);gain.connect(audio.destination);
 osc.start();osc.stop(audio.currentTime+dur);
}
function applyAudio(){
 music.volume=settings.master*settings.music/10000;
 if(settings.muted||!music.volume)music.pause();
 else if(music.paused)music.play().catch(()=>{});
 if(!settings.muted&&window.AudioContext){
  audio??=new AudioContext();
  if(audio.state==='suspended')audio.resume().catch(()=>{});
 }
 el('mute').checked=settings.muted;
}
function refreshSliders(){
 for(const [id,name] of [['Master','master'],['Music','music'],['Effects','effects']]){
  el('volume'+id).value=settings[name];
  el(name+'Value').textContent=settings[name]+'%';
 }
}
for(const [id,name] of [['Master','master'],['Music','music'],['Effects','effects']]){
 el('volume'+id).oninput=e=>{
  settings[name]=Number(e.target.value);
  refreshSliders();savePreferences();applyAudio();
 };
}
function setMute(muted){settings.muted=muted;savePreferences();applyAudio()}
el('mute').onchange=e=>setMute(e.target.checked);
addEventListener('keydown',event=>{
 if(el('entry').hidden||el('settings').open||event.defaultPrevented||event.repeat||event.ctrlKey||event.altKey||event.metaKey)return;
 if(document.activeElement!==el('entry')&&document.activeElement!==document.body)return;
 if(['Tab','Escape','Shift','Control','Alt','Meta','CapsLock'].includes(event.key)||event.key.startsWith('F')&&event.key.length>1)return;
 event.preventDefault();
 el('entry').click();
});
el('entry').onclick=()=>{
 el('entry').hidden=true;
 el('lobby').hidden=false;
 el('mode').focus();
 applyAudio();
};
function openSettings(){
 const panel=el('settings');
 if(panel.open)return;
 resumeAfterSettings=phase==='fight'&&mode!=='remote';
 if(resumeAfterSettings)pauseGame();
 clearInputs(mode==='remote'&&!guest?0:undefined);
 refreshSliders();
 const online=mode==='remote'&&phase==='fight';
 el('onlineSettingsNote').hidden=el('leaveOnline').hidden=!online;
 el('mute').checked=settings.muted;
 panel.showModal();
}
el('settingsBtn').onclick=openSettings;
el('matchSettings').onclick=openSettings;
el('settings').addEventListener('close',()=>{
 if(resumeAfterSettings&&phase==='paused')pauseGame();
 resumeAfterSettings=false;
});
refreshSliders();
el('mute').checked=settings.muted;
function choose(){
 const arcade=el('mode').value==='arcade';
 const survival=el('mode').value==='survival';
 const preview=arcade?[selected[0],arcadeBoss(selected[0])]:selected;
 preview.forEach((id,i)=>{
  el('n'+i).textContent=arcade&&i===1?'Chefão · '+fighters[id]:fighters[id];
  el('h'+i).src='assets/fighters/'+id+'.webp';
 });
 if(survival)el('n1').textContent='Adversário sorteado';
 el('h1').hidden=survival;
 el('lobby').classList.toggle('arcade-selection',arcade||survival);
 el('roster2').hidden=arcade||survival;
 el('arcadeInfo').hidden=!arcade;
 renderSurvivalLobby(survival);
 el('recordsBtn').hidden=!arcade;
 el('arenaTitle').hidden=el('arenas').hidden=arcade;
 el('arenaTitle').textContent='Arena · '+stages[arena];
 if(!el('play').disabled)el('play').textContent=arcade?'Iniciar Arcade':survival?'Iniciar sobrevivência':el('mode').value==='remote'&&el('lobby').dataset.invite?'Abrir convite':'Jogar';
 document.querySelectorAll('.pick').forEach(b=>{
  const id=b.dataset.slot===undefined?arena:selected[Number(b.dataset.slot)];
  b.setAttribute('aria-pressed',String(b.dataset.id===id));
  if(b.dataset.slot==='0'){
   const champion=arcade&&Object.hasOwn(arcadeRecords.fighters,b.dataset.id);
   b.classList.toggle('arcade-champion',champion);
   if(champion)b.setAttribute('aria-description','Campeão do Arcade');
   else b.removeAttribute('aria-description');
  }
 });
}
el('mode').onchange=choose;
for(const stage of arcadeRoute){
 const item=document.createElement('li');
 item.textContent=stage.difficulty;
 el('arcadeRoute').append(item);
 el('arcadeTrack').append(document.createElement('span'));
}
function pickButton(id,name,slot){const b=document.createElement('button');b.className='pick '+(slot===undefined?'arena':'fighter');b.dataset.id=id;b.title=name;b.setAttribute('aria-label',name);if(slot===undefined){b.style.backgroundImage='url(assets/arenas/'+id+'.webp)';const label=document.createElement('span');label.textContent=name;b.append(label)}else{b.dataset.slot=slot;const img=new Image();img.src='assets/fighters/'+id+'-face.webp';img.alt='';b.append(img)}b.onclick=()=>{if(slot===undefined)arena=id;else selected[slot]=id;choose()};return b}
for(let slot=0;slot<2;slot++){const grid=el(slot?'roster2':'roster');for(const [id,name] of Object.entries(fighters))grid.append(pickButton(id,name,slot));const random=document.createElement('button');random.textContent='?';random.title='Lutador aleatório';random.onclick=()=>{const ids=Object.keys(fighters);selected[slot]=ids[Math.floor(Math.random()*ids.length)];choose()};grid.append(random)}
for(const [id,name] of Object.entries(stages))el('arenas').append(pickButton(id,name));choose();
function clearInputs(slot){
 for(const i of slot===undefined?[0,1]:[slot]){input[i]={};taps[i]={};held[i].clear()}
 if(guest&&mode==='remote')netSend({type:'release'});
}
function control(player,key,down,source='network'){
 if(!gameActions.includes(key))return;
 const p=guest?1:player;
 const sources=held[p].get(key)||new Set();
 const before=sources.size>0;
 if(down){
  if(phase!=='fight'||match.stage!=='live'||(source!=='network'&&el('settings').open))return;
  sources.add(source);
 }else sources.delete(source);
 if(sources.size)held[p].set(key,sources);
 else held[p].delete(key);
 const after=sources.size>0;
 if(before===after)return;
 if(tapActions.has(key)){
  if(after)taps[p][key]=true;
 }else input[p][key]=after;
 if(guest)netSend({type:'key',key,down:after});
}
for(const event of ['keydown','keyup']){
 addEventListener(event,e=>{
  if(phase==='menu'||phase==='end'||el('settings').open||trainingDialog.open||e.repeat)return;
  const down=event==='keydown';
  if(e.code==='Escape'&&down&&mode!=='remote'){pauseGame();return}
  if(phase!=='fight'||match.stage!=='live')return;
  for(let i=0;i<2;i++){
   const key=docKeys[i][e.code];
   if(!key)continue;
   e.preventDefault();
   const player=mode==='local'?i:0;
   const device=settings.devices[player];
   if(down&&device!=='auto'&&device!=='keyboard'&&assignedPads[player]!==null)continue;
   control(player,key,down,e.code);
  }
 });
}
for(const [key,name] of Object.entries({left:'◀',right:'▶',jump:'Pulo',duck:'Abaixar',block:'Defesa',punch:'Soco',kick:'Chute',special:'Especial',charge:'Carregar'})){
 const b=document.createElement('button');
 b.textContent=name;
 b.setAttribute('aria-label',({left:'Esquerda',right:'Direita'})[key]||name);
 b.onpointerdown=e=>{
  e.preventDefault();
  b.setPointerCapture(e.pointerId);
  control(0,key,true,'touch-'+e.pointerId);
 };
 b.onlostpointercapture=e=>control(0,key,false,'touch-'+e.pointerId);
 el('pads').append(b);
}
function overlay(title,button,cb,{detail='',kind='',knockout=false}={}){
 const message=el('message');
 message.dataset.kind=kind;
 message.classList.toggle('knockout',knockout);
 el('msg').textContent=title;
 el('messageDetail').textContent=detail;
 el('messageDetail').hidden=!detail;
 el('arcadePublishStatus').hidden=true;
 el('watchReplay').hidden=!(match.stage==='result'&&phase==='end'&&canWatchMatchReplay);
 message.hidden=false;
 el('again').hidden=!button;
 el('again').disabled=false;
 el('again').textContent=button||'';
 el('again').onclick=cb||null;
 if(button&&!el('settings').open)el('again').focus({preventScroll:true});
}
function resetRound(){
 Object.assign(P,mk(440,1,false));
 Object.assign(D,mk(840,-1,true));
 if(survivalRun){P.hp=survivalRun.hp;P.energy=survivalRun.energy}
 positionTrainingFighters();
 sparks=[];ai={};cpuTime=0;seconds=roundLimit;
 clearInputs();
 match.stage=mode==='train'?'live':'countdown';
 match.remaining=mode==='train'?0:3.45;
 match.verdict=null;
 renderMatchHud();
 showRoundOverlay();
}
function start(){
 phase='fight';
 canWatchMatchReplay=false;
 beginReplayCapture();
 sendTimer=0;
 el('net').close();
 el('lobby').hidden=true;
 el('match').hidden=false;
 el('pause').hidden=mode==='remote';
 el('pause').textContent='Pausar';
 beginTraining();
 el('controlNotice').hidden=true;
 el('connectionNotice').hidden=mode!=='remote';
 if(mode==='remote')el('connectionNotice').textContent='Online · Conectado';
 match.score=[0,0];match.round=survivalRun?survivalRun.fight.number:1;
 resetRematch();
 for(const [i,id] of selected.entries()){
  el(i?'rightFace':'leftFace').src='assets/fighters/'+id+'-face.webp';
 }
 el('leftName').textContent='P1 · '+fighters[selected[0]];
 const opponent=arcadeRun?.index===arcadeRoute.length-1?'CHEFÃO':
  mode==='cpu'||mode==='arcade'||mode==='survival'?'CPU':mode==='train'?'TREINO':'P2';
 el('rightName').textContent=opponent+' · '+fighters[selected[1]];
 el('help').textContent=mode==='local'
  ?'P1: A/D mover · W pular · X abaixar · S defender · J/K golpes · I carga · U especial | P2: setas, Shift direito abaixar · N/M golpes · ponto carga · vírgula especial'
  :'A/D ou setas · W pular · X abaixar · S defender · J/K golpes · I carga · U especial'+(mode==='train'&&!trainingExercise?' · B alterna a guarda':'');
 renderArcadeHud();
 renderSurvivalHud();
 resetRound();
 render(0);
 tone(600);
}
function startArcadeFight(){
 const fight=arcadeRun.fights[arcadeRun.index];
 selected[1]=fight.opponent;
 arena=fight.arena;
 start();
}
function renderArcadeHud(){
 const hud=el('arcadeHud');
 hud.hidden=!arcadeRun;
 if(!arcadeRun)return;
 const {index,fights}=arcadeRun;
 const fight=fights[index];
 el('arcadeStep').textContent='ARCADE · '+(index+1)+'/'+fights.length+' · '+fight.difficulty;
 el('arcadeArena').textContent=stages[fight.arena];
 [...el('arcadeTrack').children].forEach((mark,i)=>{
  mark.classList.toggle('complete',i<index);
  mark.classList.toggle('current',i===index);
 });
}
function menu(){
 recording=null;
 canWatchMatchReplay=false;
 trainingExercise='';
 if(arcadeRun){
  selected=arcadeRun.home.lineup;
  arena=arcadeRun.home.arena;
  arcadeRun=null;
 }
 if(survivalRun){
  selected=survivalRun.home.lineup;
  arena=survivalRun.home.arena;
  survivalRun=null;
 }
 disconnect(true);restoreOnlineSelection();guest=false;phase='menu';
 el('match').hidden=true;el('lobby').hidden=false;
 clearInputs();choose();el('play').focus();
}
function pauseGame(){
 if(mode==='remote')return;
 if(phase==='fight'){
  phase='paused';clearInputs();
  overlay('Pausa','Continuar',pauseGame);
  el('pause').textContent='Continuar';
 }else if(phase==='paused'){
  phase='fight';
  el('pause').textContent='Pausar';
  showRoundOverlay();
 }
}
el('pause').onclick=pauseGame;
el('exit').onclick=menu;
el('play').onclick=()=>{
 mode=el('mode').value;
 if(mode==='remote'){openOnline();return}
 guest=false;
 if(mode==='arcade'){
  arcadeRun=createArcadeRun(selected,arena,window.arcadeOnline?.activeToken());
  startArcadeFight();
 }else if(mode==='survival'){
  survivalRun=createSurvivalRun(selected,arena);
  startSurvivalFight();
 }else start();
};
addEventListener('blur',()=>{
 clearInputs(mode==='remote'&&!guest?0:undefined);
 if(phase==='fight'&&mode!=='remote'&&!el('settings').open)pauseGame();
});
function computer(dt){
 cpuTime-=dt;
 if(cpuTime>0)return ai;
 if(arcadeRun||survivalRun){
  const stage=arcadeRun?arcadeRun.fights[arcadeRun.index]:arcadeRoute[Math.min(arcadeRoute.length-1,survivalRun.wins)];
  const decision=arcadeCpuInput(D,P,stage);
  cpuTime=decision.delay;
  ai=decision.controls;
  return ai;
 }
 cpuTime=.12+Math.random()*.19;const gap=P.x-D.x,dist=Math.abs(gap);ai={};if(D.energy<100&&dist>250&&Math.random()<.6){ai.charge=true}else if(dist>133){ai[gap>0?'right':'left']=true}else{const roll=Math.random();if(roll<.32)ai.block=true;else if(roll<.67)ai.punch=true;else if(roll<.91)ai.kick=true;else if(!D.cool)ai.special=true;else ai.jump=true}return ai}
const standardRows=['defesa','andar','pulo','soco','chute','dano','queda','especial'];
function drawPlayer(ctx,f,id,mirror=false){
 if(f.statusTime>0&&f.hp>0&&(f.statusKind===BED_TRAPPED||f.statusKind===BED_SLEEPING)){
  drawBedCondition(ctx,f,id);
  return;
 }
 if(f.statusTime>0&&f.statusKind===1&&f.hp>0&&f.anim!=='queda'){
  drawStunned(ctx,f,id);
  return;
 }
 if(f.anim==='carga'){drawCharge(ctx,f,id);return}
 if(f.anim==='especial'&&drawSignature(ctx,f,id))return;
 const crouched=f.anim==='agachado';
 const act=crouched||f.anim==='idle'||f.anim==='especial'?'defesa':f.anim;
 const jump=act==='pulo'?Math.sin(Math.PI*Math.min(1,f.t*FPS.pulo/8))*220:0;
 const breath=!reducedVisuals&&f.anim==='idle'&&f.statusTime<=0?(1-Math.cos(f.t*4.8))/2:0;
 ctx.save();
 // Scale around the planted feet so the shoulders move without sliding the stance.
 ctx.translate(f.x,GY-jump);
 ctx.scale(f.dir*(1+breath*.008),crouched ? .75 : 1+breath*.023);
 if(mirror)ctx.filter='hue-rotate(130deg)';
 if(id==='palmeiras'&&A[act]){
  const fr=crouched?A.defesa[4]:sprite(f).fr;
  ctx.drawImage(fr.img,-fr.ax,-fr.ay,fr.w,fr.h);
 }else{
  const rows=id==='palmeiras'?['queda','especial']:standardRows;
  let col=Math.min(3,Math.floor(idx(f)*4/(A[act]?.length||4)));
  if(act==='andar')col=(f.back?3:0)+(f.back?-1:1)*(Math.floor(f.t*9)%4);
  if(act==='defesa')col=crouched?3:f.anim==='defesa'?(f.rel?0:Math.min(3,idx(f))):2;
  const width=440,height=330;
  ctx.drawImage(moves[id],400*col,300*rows.indexOf(act),400,300,-159,-325,width,height);
 }
 ctx.restore();
}
function drawImpact(ctx,s){
 const isHit=s.txt==='POW!'||s.txt==='PAF!';
 if(reducedVisuals){
  drawFightCue(ctx,isHit?'ACERTOU':s.txt,s.x,s.y-28);
  return;
 }
 if(isHit){
  const image=fxImages[s.txt==='POW!'?'pancada':'pow'];
  if(image.complete&&image.naturalWidth){
   ctx.drawImage(image,s.x-65,s.y-95,130,75);
   return;
  }
 }
 const y=s.y-s.t*75;
 ctx.textAlign='center';
 ctx.font='italic bold 28px Arial';
 ctx.lineWidth=5;
 ctx.strokeStyle='#171822';
 ctx.strokeText(s.txt,s.x,y);
 ctx.fillStyle=s.c;
 ctx.fillText(s.txt,s.x,y);
}
function updateHudMeter(id,value,special){
 const meter=el(id);
 if(meter.value!==value)meter.value=value;
 const ready=special&&value>=100;
 const text=ready?'PRONTO':special?Math.floor(value)+'%':String(Math.ceil(value));
 textIfChanged(el(id+'Value'),text);
 if(special&&meter.hasAttribute('aria-valuetext')!==ready){
  if(ready)meter.setAttribute('aria-valuetext','Especial pronto');
  else meter.removeAttribute('aria-valuetext');
 }
}
function drawArena(ctx,arenaId,lineup,left,right,impacts){
 ctx.drawImage(backgrounds[arenaId],0,0,W,720);
 if(shareBed(left,right))drawSharedBed(ctx,right,lineup[1]);
 else if(shareBed(right,left))drawSharedBed(ctx,left,lineup[0]);
 else{
  drawPlayer(ctx,left,lineup[0]);
  drawPlayer(ctx,right,lineup[1],lineup[0]===lineup[1]);
 }
 drawEffects(ctx,left,right,lineup[0]);
 drawEffects(ctx,right,left,lineup[1]);
 for(const impact of reducedVisuals?impacts.slice(-1):impacts)drawImpact(ctx,impact);
}
function render(dt){
 drawArena(ctx,arena,selected,P,D,sparks);
 sparks=sparks.filter(s=>(s.t+=dt)<.45);
 updateHudMeter('hp1',P.hp,false);
 updateHudMeter('hp2',D.hp,false);
 updateHudMeter('energy1',P.energy,true);
 updateHudMeter('energy2',D.energy,true);
 const time=mode==='train'?'∞':String(Math.max(0,Math.ceil(seconds))).padStart(2,'0');
 const clock=el('clock');
 textIfChanged(clock,time);
 clock.classList.toggle('time-low',mode!=='train'&&seconds<=10);
}
function renderMatchHud(){
 el('roundLabel').textContent=mode==='train'?'Treino':survivalRun?'LUTA '+match.round:'ROUND '+match.round;
 el('roundScore').textContent=mode==='train'||survivalRun?'':match.score.join(' × ');
}
function roundWinner(){
 if(P.hp===D.hp)return -1;
 return P.hp>D.hp?0:1;
}
function endRound(reason){
 const winner=roundWinner();
 if(arcadeRun){
  arcadeRun.stats.combatMs+=Math.round((roundLimit-seconds)*1000);
  if(winner===0&&reason==='ko'&&P.hp===100)arcadeRun.stats.perfect=true;
 }
 if(winner>=0)match.score[winner]++;
 if(survivalRun)finishSurvivalRound(winner);
 match.verdict={winner,reason};
 match.stage='between';
 match.remaining=2.2;
 clearInputs();renderMatchHud();showRoundOverlay();
 tone(reason==='ko'?180:390,.25);
}
function resultTitle(winner){
 return winner<0?'Empate':fighters[selected[winner]]+' venceu';
}
function arcadeResult(winner){
 const score='Resultado · '+match.score.join(' × ');
 if(winner!==0){
  overlay(winner<0?'Empate':'Derrota','Repetir luta',()=>{
   arcadeRun.stats.retries++;
   startArcadeFight();
  },{
   detail:score+' · '+fighters[selected[1]],kind:'arcade-retry',
  });
  return;
 }
 const {index,fights}=arcadeRun;
 el('arcadeTrack').children[index].classList.add('complete');
 if(index===fights.length-1){
  const {record,unlocked}=arcadeRun.completion??=saveArcadeCompletion(arcadeRun);
  const detail=[
   fighters[selected[0]]+' venceu '+fights.length+' lutas.',
   'Tempo em combate · '+formatArcadeTime(arcadeRun.stats.combatMs)+(record?' · Novo recorde!':''),
  ];
  if(unlocked.length)detail.push('Desafios concluídos · '+unlocked.join(' · '));
  overlay('Campeão do Arcade','Voltar à seleção',menu,{detail:detail.join('\n'),kind:'arcade-clear'});
  if(arcadeRun.profileToken&&window.arcadeOnline){
   const run=arcadeRun;
   const notice=el('arcadePublishStatus');
   const setNotice=text=>{
    if(arcadeRun!==run||phase!=='end')return;
    notice.hidden=!text;
    notice.textContent=text;
   };
   setNotice(run.completion.onlineMessage??'Sincronizando recorde online…');
   run.completion.onlinePromise??=window.arcadeOnline.publishRun(run.profileToken,selected[0],run.stats.combatMs)
    .then(message=>{
     run.completion.onlineMessage=message;
     setNotice(message);
    });
  }
  return;
 }
 overlay('Vitória','Próxima luta',()=>{
  arcadeRun.index++;
  startArcadeFight();
 },{
  detail:score+' · Próximo adversário: '+fighters[fights[index+1].opponent],kind:'arcade-win',
 });
}
function showRoundOverlay(){
 if(match.stage==='countdown'){
  const count=Math.ceil(match.remaining-.45);
  const title=count>0?(survivalRun?'Luta ':'Round ')+match.round+' · '+count:'LUTEM!';
  if(el('message').hidden||el('msg').textContent!==title)overlay(title,'',null,{kind:'countdown'});
 }else if(match.stage==='between'&&match.verdict){
  const {winner,reason}=match.verdict;
  overlay(resultTitle(winner),'',null,{
   detail:(reason==='time'?'Tempo esgotado · ':'')+(survivalRun?survivalRun.wins+' vitórias':match.score.join(' × ')),
   knockout:reason==='ko',
  });
 }else if(match.stage==='result'){
  const winner=match.score[0]===match.score[1]?-1:Number(match.score[1]>match.score[0]);
  if(survivalRun)survivalResult();
  else if(arcadeRun)arcadeResult(winner);
  else overlay(resultTitle(winner),'Revanche',mode==='remote'?requestRematch:start,{detail:'Resultado · '+match.score.join(' × ')});
 }else{
  el('message').hidden=true;
 }
}
function advanceSequence(dt){
 match.remaining=Math.max(0,match.remaining-dt);
 if(match.stage==='countdown'){
  if(!match.remaining){
   match.stage='live';clearInputs();captureReplayFrame(0,true);tone(660,.17);
  }
  showRoundOverlay();
 }else if(!match.remaining){
  if(survivalRun||match.round===3||match.score.some(value=>value===2)){
   match.stage='result';
   phase='end';
   const winner=match.score[0]===match.score[1]?-1:Number(match.score[1]>match.score[0]);
   canWatchMatchReplay=finishReplayCapture(resultTitle(winner));
   showRoundOverlay();
  }else{
   match.round++;resetRound();
  }
 }
}
function tickCombat(dt,elapsed){
 const previous=P.hp+D.hp;
 const recordStrike=trainingExercise?recordTrainingStrike:undefined;
 update(P,D,{...input[0],...taps[0]},dt,recordStrike);
 update(D,P,mode==='cpu'||mode==='arcade'||mode==='survival'?computer(dt):mode==='train'?trainingOpponent(dt):{...input[1],...taps[1]},dt,recordStrike);
 if(P.hp+D.hp<previous)tone(140);
 const distance=Math.abs(P.x-D.x);
 if(distance<78&&!jumping(P)&&!jumping(D)&&!bikePassing(P,selected[0])&&!bikePassing(D,selected[1])&&!bedTransition(P)&&!bedTransition(D)){
  const sign=P.x<=D.x?-1:1;
  const correction=78-distance;
  const bedBound=f=>f.statusTime>0&&(f.statusKind===BED_TRAPPED||f.statusKind===BED_SLEEPING);
  const boundP=bedBound(P),boundD=bedBound(D);
  if(!boundP)P.x=Math.max(75,Math.min(W-75,P.x+correction*sign*(boundD?1:.5)));
  if(!boundD)D.x=Math.max(75,Math.min(W-75,D.x-correction*sign*(boundP?1:.5)));
 }
 if(mode==='train'){
  if(trainingExercise&&P.hp<=0)resetRound();
  else if(D.hp<=0)Object.assign(D,mk(trainingExercise?W/2+55:840,-1,true));
  return;
 }
 seconds=Math.max(0,seconds-elapsed);
 if(P.hp===0||D.hp===0){
  const loser=P.hp===0?P:D;
  if(loser.anim!=='queda')set(loser,'queda');
  if(loser.t>=.72)endRound('ko');
 }else if(!seconds)endRound('time');
}
function frame(ts){
 const elapsed=last?Math.max(0,(ts-last)/1000):0;
 const dt=Math.min(.04,elapsed);
 last=ts;
 pollGamepads();
 if(phase==='fight'){
  if(!guest){
   if(match.stage==='live'){
    tickCombat(dt,elapsed);
    captureReplayFrame(dt,match.stage!=='live');
   }else advanceSequence(elapsed);

  }
  if(mode==='remote')onlineFrame(dt);
  taps[0]={};taps[1]={};
  render(dt);
 }
 stepReplay(ts);
 requestAnimationFrame(frame);
}
async function init(){
 const images=[
  ...Object.keys(fighters).map(id=>[moves,'assets/fighters/'+id+'-moves.webp',id]),
  ...Object.keys(fighters).map(id=>[pictures,'assets/fighters/'+id+'.webp',id]),
  ...Object.keys(stages).map(id=>[backgrounds,'assets/arenas/'+id+'.webp',id]),
 ];
 await Promise.all([load(),loadSpecialArt(),...images.map(async ([group,src,id])=>{
  const img=new Image();img.src=src;await img.decode();group[id]=img;
 })]);
 el('play').disabled=false;choose();syncReplayButton();
 openRoomInvite();
}
addEventListener('DOMContentLoaded',()=>{
 requestAnimationFrame(frame);
 init().catch(error=>{
  console.error(error);
  el('play').textContent='Falha ao carregar. Recarregue a página.';
 });
},{once:true});
