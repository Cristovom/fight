const replayKey='pimentas-fight.replay.v1';
const replayModes={cpu:'Solo',local:'Duelo local',arcade:'Arcade',survival:'Sobrevivência'};
const replayAnimations=['idle','andar','defesa','carga','agachado','especial','soco','chute','pulo','dano','queda'];
const replayInterval=1000/24;
const maxReplayFrames=5500;
const replayDialog=el('replayDialog');
const replayTimeline=el('replayTimeline');
const replayContext=el('replayCanvas').getContext('2d');
let recording=null;
let lastReplay=readReplay();
let playback=null;

function validReplayFighter(values){
 return Array.isArray(values)&&values.length===10&&values.every(Number.isFinite)&&
  Boolean(replayAnimations[values[2]])&&values[3]>=0;
}
function validReplayFrame(frame,index,frames){
 return Array.isArray(frame)&&frame.length===8&&Number.isFinite(frame[0])&&
  (index===0?frame[0]===0:frame[0]>=frames[index-1][0])&&
  validReplayFighter(frame[1])&&validReplayFighter(frame[2])&&
  frame.slice(3,7).every(Number.isFinite)&&Array.isArray(frame[7])&&
  frame[7].every(impact=>Array.isArray(impact)&&impact.length===5&&
   impact.slice(0,3).every(Number.isFinite)&&typeof impact[3]==='string'&&typeof impact[4]==='string');
}
function readReplay(){
 try{
  const candidate=JSON.parse(localStorage.getItem(replayKey)||'null');
  if(candidate?.version!==1||!Object.hasOwn(replayModes,candidate.mode)||
   !Array.isArray(candidate.lineup)||candidate.lineup.length!==2||
   !candidate.lineup.every(id=>Object.hasOwn(fighters,id))||
   !Object.hasOwn(stages,candidate.arena)||typeof candidate.result!=='string'||
   !Array.isArray(candidate.frames)||candidate.frames.length<2||
   candidate.frames.length>maxReplayFrames||!candidate.frames.every(validReplayFrame))return null;
  return candidate;
 }catch{return null}
}
function syncReplayButton(){
 const unavailable=!lastReplay||el('play').disabled;
 el('lastReplayBtn').disabled=unavailable;
 el('lastReplayBtn').title=unavailable?'Conclua uma luta no Solo, Duelo local, Arcade ou Sobrevivência.':'';
}
function beginReplayCapture(){
 recording=Object.hasOwn(replayModes,mode)?{
  version:1,mode,arena,lineup:[...selected],frames:[],elapsed:0,nextFrame:0,
 }:null;
}
function compactFighter(fighter){
 const round=n=>Math.round(n*1000)/1000;
 return [round(fighter.x),fighter.dir,replayAnimations.indexOf(fighter.anim),round(fighter.t),
  fighter.hp,round(fighter.energy),round(fighter.statusTime),fighter.statusKind,Number(Boolean(fighter.back)),Number(Boolean(fighter.rel))];
}
function expandFighter([x,dir,animation,t,hp,energy,statusTime,statusKind,back,rel]){
 return {x,dir,anim:replayAnimations[animation],t,hp,energy,statusTime,statusKind,back:Boolean(back),rel:Boolean(rel)};
}
function captureReplayFrame(dt,force=false){
 if(!recording||recording.frames.length>=maxReplayFrames)return;
 recording.elapsed+=dt*1000;
 if(!force&&recording.elapsed<recording.nextFrame)return;
 const {frames,elapsed}=recording;
 const impacts=sparks.slice(-5).map(s=>[Math.round(s.x),Math.round(s.y),Math.round(s.t*1000)/1000,s.txt,s.c]);
 frames.push([frames.length?Math.round(elapsed):0,compactFighter(P),compactFighter(D),
  Math.max(0,Math.ceil(seconds)),match.round,match.score[0],match.score[1],impacts]);
 recording.nextFrame=elapsed+replayInterval;
}
function finishReplayCapture(result){
 if(!recording)return false;
 const {version,mode,arena,lineup,frames}=recording;
 recording=null;
 if(frames.length<2)return false;
 lastReplay={version,mode,arena,lineup,result,frames};
 try{localStorage.setItem(replayKey,JSON.stringify(lastReplay))}
 catch{/* The replay remains available during this visit. */}
 syncReplayButton();
 return true;
}
function replayFrameIndex(frames,position){
 let first=0,last=frames.length-1;
 while(first<last){
  const middle=Math.ceil((first+last)/2);
  if(frames[middle][0]<=position)first=middle;
  else last=middle-1;
 }
 return first;
}
function replayTime(ms){
 const whole=Math.floor(ms/1000);
 return Math.floor(whole/60)+':'+String(whole%60).padStart(2,'0');
}
function renderReplay(){
 if(!playback)return;
 const index=replayFrameIndex(lastReplay.frames,playback.position);
 const [,left,right,time,round,win1,win2,impacts]=lastReplay.frames[index];
 if(index!==playback.frame){
  drawArena(replayContext,lastReplay.arena,lastReplay.lineup,expandFighter(left),expandFighter(right),
   impacts.map(([x,y,t,txt,c])=>({x,y,t,txt,c})));
  textIfChanged(el('replayRound'),(lastReplay.mode==='survival'?'Luta ':'Round ')+round+' · '+String(time).padStart(2,'0')+' s');
  textIfChanged(el('replayScore'),win1+' × '+win2);
  textIfChanged(el('replayHp1'),'Vida '+Math.ceil(left[4]));
  textIfChanged(el('replayHp2'),'Vida '+Math.ceil(right[4]));
  playback.frame=index;
 }
 replayTimeline.value=Math.round(playback.position);
 const position=replayTime(playback.position)+' / '+replayTime(playback.duration);
 textIfChanged(el('replayPosition'),position);
 if(replayTimeline.getAttribute('aria-valuetext')!==position)replayTimeline.setAttribute('aria-valuetext',position);
}
function setReplayRunning(running){
 if(!playback)return;
 playback.running=running;
 playback.lastTime=null;
 el('replayPlay').textContent=running?'Pausar':playback.position>=playback.duration?'Rever do início':'Reproduzir';
}
function stepReplay(now){
 if(!replayDialog.open||!playback?.running)return;
 if(playback.lastTime!==null){
  const rate=Number(el('replayRate').value);
  playback.position=Math.min(playback.duration,playback.position+Math.min(100,now-playback.lastTime)*rate);
  renderReplay();
 }
 playback.lastTime=now;
 if(playback.position>=playback.duration)setReplayRunning(false);
}
function openReplay(){
 if(!lastReplay||el('play').disabled||replayDialog.open)return;
 const [left,right]=lastReplay.lineup.map(id=>fighters[id]);
 const finalFrame=lastReplay.frames.at(-1);
 const result=finalFrame[5]===finalFrame[6]?'Empate':(finalFrame[5]>finalFrame[6]?left:right)+' venceu';
 el('replayMeta').textContent=replayModes[lastReplay.mode]+' · '+stages[lastReplay.arena]+' · '+result;
 el('replayP1').textContent=left;
 el('replayP2').textContent=right;
 const duration=finalFrame[0];
 playback={position:0,duration,running:false,frame:-1,lastTime:null};
 el('replayRate').value='1';
 replayTimeline.max=duration;
 setReplayRunning(false);
 replayDialog.showModal();
 renderReplay();
 el('replayPlay').focus();
}
el('lastReplayBtn').onclick=openReplay;
el('watchReplay').onclick=openReplay;
el('replayPlay').onclick=()=>{
 if(!playback)return;
 if(playback.position>=playback.duration){
  playback.position=0;
  renderReplay();
 }
 setReplayRunning(!playback.running);
};
replayTimeline.oninput=()=>{
 if(!playback)return;
 playback.position=Number(replayTimeline.value);
 setReplayRunning(false);
 renderReplay();
};
replayDialog.addEventListener('close',()=>{if(!replayDialog.open)playback=null});
