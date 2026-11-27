const el=id=>document.getElementById(id);
const moves={},pictures={}, backgrounds={};
let selected=['palmeiras','boxe'], arena='terminal', mode='cpu', phase='menu', seconds=60, cpuTime=0, ai={}, sound=false, audio, last=0, guest=false, sendTimer=0;
const input=[{},{}], taps=[{},{}];
const docKeys=[{KeyA:'left',KeyD:'right',KeyW:'jump',KeyS:'block',KeyI:'charge',KeyU:'special',KeyJ:'punch',KeyK:'kick',KeyL:'block',Space:'jump'},{ArrowLeft:'left',ArrowRight:'right',ArrowUp:'jump',ArrowDown:'block',Period:'charge',Comma:'special',KeyN:'punch',KeyM:'kick'}];
function tone(hz,dur=.08){if(!sound||!audio)return;const osc=audio.createOscillator(),gain=audio.createGain();osc.type='triangle';osc.frequency.setValueAtTime(hz,audio.currentTime);osc.frequency.exponentialRampToValueAtTime(hz*.45,audio.currentTime+dur);gain.gain.setValueAtTime(.09,audio.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+dur);osc.connect(gain);gain.connect(audio.destination);osc.start();osc.stop(audio.currentTime+dur)}
const music=el('music');
music.volume=.32;
el('audioBtn').onclick=()=>{
 sound=!sound;
 if(sound){
  music.play().catch(()=>{});
  if(window.AudioContext){audio??=new AudioContext();audio.resume().catch(()=>{});tone(420)}
 }else music.pause();
 el('audioBtn').textContent=sound?'Som ligado':'Som desligado';
 el('audioBtn').setAttribute('aria-pressed',sound);
};
el('entry').onclick=()=>{el('entry').hidden=true;el('lobby').hidden=false};
function choose(){selected.forEach((id,i)=>{el('n'+i).textContent=fighters[id];el('h'+i).src=id+'.webp'});el('arenaTitle').textContent='Arena · '+stages[arena];document.querySelectorAll('.pick').forEach(b=>b.setAttribute('aria-pressed',b.dataset.id===(b.dataset.slot===undefined?arena:selected[+b.dataset.slot])))}
function pickButton(id,name,slot){const b=document.createElement('button');b.className='pick '+(slot===undefined?'arena':'fighter');b.dataset.id=id;b.title=name;b.setAttribute('aria-label',name);if(slot===undefined){b.style.backgroundImage='url('+id+'.webp)';const label=document.createElement('span');label.textContent=name;b.append(label)}else{b.dataset.slot=slot;const img=new Image();img.src=id+'-face.webp';img.alt='';b.append(img)}b.onclick=()=>{if(slot===undefined)arena=id;else selected[slot]=id;choose()};return b}
for(let slot=0;slot<2;slot++){const grid=el(slot?'roster2':'roster');for(const [id,name] of Object.entries(fighters))grid.append(pickButton(id,name,slot));const random=document.createElement('button');random.textContent='?';random.title='Lutador aleatório';random.onclick=()=>{const ids=Object.keys(fighters);selected[slot]=ids[Math.floor(Math.random()*ids.length)];choose()};grid.append(random)}
for(const [id,name] of Object.entries(stages))el('arenas').append(pickButton(id,name));choose();
function clearInputs(){for(const arr of [input,taps]){arr[0]={};arr[1]={}}}
function control(player,key,down){if(phase!=='fight')return;const p=guest?1:player;if(['punch','kick','special','jump'].includes(key)){if(down)taps[p][key]=true}else input[p][key]=down;if(guest)netSend({type:'key',key,down})}
for(const ev of ['keydown','keyup'])addEventListener(ev,e=>{if(phase==='menu'||(ev==='keydown'&&e.repeat))return;if(e.code==='Escape'&&ev==='keydown'){if(mode!=='remote')pauseGame();return}for(let i=0;i<2;i++){const k=docKeys[i][e.code];if(k){e.preventDefault();control(mode==='local'?i:0,k,ev==='keydown')}}});
for(const [key,name] of Object.entries({left:'◀',right:'▶',jump:'Pulo',block:'Defesa',punch:'Soco',kick:'Chute',special:'Especial',charge:'Carregar'})){const b=document.createElement('button');b.textContent=name;b.setAttribute('aria-label',({left:'Esquerda',right:'Direita'})[key]||name);b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);control(0,key,true)};b.onlostpointercapture=()=>control(0,key,false);el('pads').append(b)}
function overlay(title,button,cb){if(phase!=='end')el('message').classList.remove('knockout');el('msg').textContent=title;el('message').hidden=false;el('again').hidden=!button;el('again').textContent=button||'';el('again').onclick=cb}
function start(){Object.assign(P,mk(440,1,false));Object.assign(D,mk(840,-1,true));sparks=[];ai={};cpuTime=0;seconds=60;clearInputs();phase='fight';el('net').close();el('lobby').hidden=true;el('match').hidden=false;el('message').hidden=true;el('pause').hidden=mode==='remote';el('pause').textContent='Pausar';for(const [i,k] of selected.entries())el(i?'rightName':'leftName').style.setProperty('--face','url('+k+'-face.webp)');el('leftName').textContent='P1 · '+fighters[selected[0]];el('rightName').textContent=(mode==='cpu'?'CPU':mode==='train'?'TREINO':'P2')+' · '+fighters[selected[1]];el('help').textContent=mode==='local'?'P1: A/D move · W pula · S defende · J/K ataca | P2: setas movem, pulam e defendem · N/M ataca':mode==='train'?'A/D move · W pula · S defende · J/K ataca · B alterna a guarda do boneco':'A/D ou setas para mover, pular e defender · J soco · K chute';el('help').textContent+=' · I carrega · U especial'+(mode==='local'?' · P2 ponto carrega · vírgula ativa':'');tone(600)}
function menu(){disconnect();guest=false;phase='menu';el('match').hidden=true;el('lobby').hidden=false;clearInputs();choose()}
function pauseGame(){if(mode==='remote')return;if(phase==='fight'){phase='paused';clearInputs();overlay('Pausa','Continuar',pauseGame);el('pause').textContent='Continuar'}else if(phase==='paused'){phase='fight';el('pause').textContent='Pausar';el('message').hidden=true}}
el('pause').onclick=pauseGame;el('exit').onclick=menu;el('play').onclick=()=>{mode=el('mode').value;if(mode==='remote'){openOnline();return}guest=false;start()};
addEventListener('blur',()=>{if(guest)netSend({type:'release'});clearInputs();if(phase==='fight'&&mode!=='remote')pauseGame()});
addEventListener('keydown',e=>{if(e.code==='KeyB'&&!e.repeat&&mode==='train')guardDummy=!guardDummy});
function computer(dt){cpuTime-=dt;if(cpuTime>0)return ai;cpuTime=.12+Math.random()*.19;const gap=P.x-D.x,dist=Math.abs(gap);ai={};if(D.energy<100&&dist>250&&Math.random()<.6){ai.charge=true}else if(dist>133){ai[gap>0?'right':'left']=true}else{const roll=Math.random();if(roll<.32)ai.block=true;else if(roll<.67)ai.punch=true;else if(roll<.91)ai.kick=true;else if(!D.cool)ai.special=true;else ai.jump=true}return ai}
const standardRows=['defesa','andar','pulo','soco','chute','dano','queda','especial'];
function drawPlayer(f,index){
 const id=selected[index];
 if(f.statusTime>0&&f.statusKind===1&&f.hp>0&&f.anim!=='queda'){
  drawStunned(f,id);
  return;
 }
 if(f.anim==='carga'){drawCharge(f,id);return}
 if(f.anim==='especial'&&drawSignature(f,id))return;
 const act=f.anim==='idle'||f.anim==='especial'?'defesa':f.anim;
 const jump=act==='pulo'?Math.sin(Math.PI*Math.min(1,f.t*FPS.pulo/8))*220:0;
 const breath=f.anim==='idle'&&f.statusTime<=0?(1-Math.cos(f.t*4.8))/2:0;
 ctx.save();
 // Scale around the planted feet so the shoulders move without sliding the stance.
 ctx.translate(f.x,GY-jump);
 ctx.scale(f.dir*(1+breath*.008),1+breath*.023);
 if(index&&selected[0]===selected[1])ctx.filter='hue-rotate(130deg)';
 if(id==='palmeiras'&&A[act]){
  const fr=sprite(f).fr;
  ctx.drawImage(fr.img,-fr.ax,-fr.ay,fr.w,fr.h);
 }else{
  const rows=id==='palmeiras'?['queda','especial']:standardRows;
  let col=Math.min(3,Math.floor(idx(f)*4/(A[act]?.length||4)));
  if(act==='andar')col=(f.back?3:0)+(f.back?-1:1)*(Math.floor(f.t*9)%4);
  if(act==='defesa')col=f.anim==='defesa'?(f.rel?0:Math.min(3,idx(f))):2;
  const width=440,height=330;
  ctx.drawImage(moves[id],400*col,300*rows.indexOf(act),400,300,-159,-325,width,height);
 }
 ctx.restore();
}
function render(dt){ctx.drawImage(backgrounds[arena],0,0,W,720);drawPlayer(P,0);drawPlayer(D,1);drawEffects(P,D,0);drawEffects(D,P,1);ctx.textAlign='center';ctx.font='italic bold 28px Arial';for(const s of sparks){ctx.lineWidth=5;ctx.strokeStyle='#171822';if(s.txt==='POW!'||s.txt==='PAF!'){const img=fxImages[s.txt==='POW!'?'pancada':'pow'];if(img.complete&&img.naturalWidth){ctx.drawImage(img,s.x-65,s.y-95,130,75);continue}}ctx.strokeText(s.txt,s.x,s.y-s.t*75);ctx.fillStyle=s.c;ctx.fillText(s.txt,s.x,s.y-s.t*75)}sparks=sparks.filter(s=>(s.t+=dt)<.45);el('energy1').value=P.energy;el('energy2').value=D.energy;el('hp1').value=P.hp;el('hp2').value=D.hp;el('clock').textContent=mode==='train'?'∞':Math.ceil(seconds)}
function finish(){el('message').classList.toggle('knockout',P.hp<=0||D.hp<=0);phase='end';const result=P.hp===D.hp?'Empate!':(P.hp>D.hp?'P1':mode==='cpu'?'CPU':'P2')+' venceu!';overlay((seconds===0?'Tempo! ':'')+result,guest?'':'Revanche',()=>{if(mode==='remote')netSend({type:'start',selected,arena});start()});tone(390,.4)}
function frame(ts){const elapsed=Math.max(0,(ts-last)/1000||0),dt=Math.min(.04,elapsed);last=ts;if(phase==='fight'){if(!guest){const before=P.hp+D.hp;update(P,D,{...input[0],...taps[0]},dt);update(D,P,mode==='cpu'?computer(dt):mode==='train'?{block:guardDummy}:{...input[1],...taps[1]},dt);if(P.hp+D.hp<before)tone(140);if(Math.abs(P.x-D.x)<78&&!jumping(P)&&!jumping(D)){const sign=P.x<=D.x?-1:1,over=(78-Math.abs(P.x-D.x))/2;P.x=Math.max(75,Math.min(W-75,P.x+over*sign));D.x=Math.max(75,Math.min(W-75,D.x-over*sign))}
 if(mode==='train'&&D.hp<=0){Object.assign(D,mk(840,-1,true))}else if(mode!=='train'){seconds=Math.max(0,seconds-elapsed);if(!P.hp||!D.hp){const loser=!P.hp?P:D;if(loser.anim!=='queda')set(loser,'queda');if(loser.t>=.72)finish()}else if(!seconds)finish()}
 if(mode==='remote'&&((sendTimer-=dt)<=0||phase==='end')){sendTimer=.04;netSend({type:'state',P,D,seconds,end:phase==='end',sparks})}}taps[0]={};taps[1]={};render(dt)}requestAnimationFrame(frame)}
async function init(){const images=[...Object.keys(fighters).map(id=>[moves,id]),...Object.keys(fighters).map(id=>[pictures,id]),...Object.keys(stages).map(id=>[backgrounds,id])];await Promise.all([load(),loadSpecialArt(),...images.map(async ([group,id])=>{const im=new Image();im.src=id+(group===moves?'-moves':'')+'.webp';await im.decode();group[id]=im})]);el('play').disabled=false;el('play').textContent='Jogar';requestAnimationFrame(frame)}init().catch(()=>{el('play').textContent='Falha ao carregar. Recarregue a página.'});
