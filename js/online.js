let session=null,onlineHome=null;
const roomAlphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const roomRelay='wss://broker.emqx.io:8084/mqtt';
const holdActions=gameActions.filter(action=>!tapActions.has(action));
const validAnimations=new Set(['idle','carga','agachado','soco','chute','pulo','dano','andar','defesa','queda','especial']);

function roomStatus(message){el('netStatus').textContent=message}
function hex(bytes){return Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('')}
function cleanRoomCode(value){return value.toUpperCase().replace(/[\s-]/g,'')}
function validRoomCode(code){
 return code.length===10&&[...code].every(character=>roomAlphabet.includes(character));
}
function formatRoomCode(code){return code.slice(0,5)+'-'+code.slice(5)}

async function encodePacket(s,message){
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const data=encoder.encode(JSON.stringify({from:s.id,to:s.peer,game:s.game,...message}));
 const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv},s.key,data);
 return new Uint8Array([...iv,...new Uint8Array(encrypted)]);
}
function sendRoom(s,message){
 if(session!==s||!s.connected)return;
 const tagged={to:s.peer,game:s.game,...message};
 s.out=s.out.then(async()=>{
  if(session!==s)return;
  const bytes=await encodePacket(s,tagged);
  if(session===s)s.socket.send(bytes);
 }).catch(()=>{});
 return s.out;
}
function netSend(message){if(session)sendRoom(session,message)}
function disconnect(notify=false){
 const s=session;
 session=null;
 if(!s)return;
 clearInterval(s.tick);
 if(notify&&s.connected&&s.peer){
  encodePacket(s,{type:'leave'}).then(bytes=>s.socket.send(bytes)).catch(()=>{}).finally(()=>s.socket.close());
 }else s.socket?.close();
}
function showRoomLobby(show){
 el('roomSetup').hidden=show;
 el('roomLobby').hidden=!show;
 el('closeNet').textContent=show?'Sair da sala':'Voltar';
}
function failRoom(message){
 disconnect();
 if(phase==='menu'){
  showRoomLobby(false);
  roomStatus(message);
  el('incoming').focus();
 }else{
  clearInputs();
  phase='end';
  el('connectionNotice').textContent='Online · Desconectado';
  overlay(message,'Voltar à seleção',menu);
 }
}
function inviteCode(){
 const value=new URLSearchParams(location.hash.slice(1)).get('sala');
 const code=cleanRoomCode(value||'');
 return validRoomCode(code)?formatRoomCode(code):'';
}
function openOnline(){
 const invite=inviteCode();
 disconnect(true);
 guest=false;
 el('roomKeys').hidden=true;
 el('roomKeysBtn').setAttribute('aria-expanded','false');
 el('incoming').value=invite;
 showRoomLobby(false);
 roomStatus('');
 el('net').showModal();
 el(invite?'accept':'host').focus();
}
function renderRoom(s){
 const name=s.opponent?fighters[s.opponent]:'Aguardando jogador';
 el('roomFighter').textContent=fighters[s.fighter];
 el('roomOpponent').textContent=name;
 el('startOnline').hidden=s.join||!s.opponent;
 el('startOnline').disabled=!!s.launch;
 el('copy').hidden=el('copyInvite').hidden=s.join||!s.connected;
}
function resetPeer(s){
 s.peer=null;
 s.opponent=null;
 s.launch=null;
 renderRoom(s);
 roomStatus('O adversário saiu. A sala continua aberta.');
 el('copy').focus();
}
function peerLeft(s,reason){
 if(!s.join&&phase==='menu'){resetPeer(s);return}
 failRoom(reason);
}

function launchMatch(s){
 if(s.launch)return;
 s.launch={type:'start',game:s.game+1,lineup:[s.fighter,s.opponent],arena:s.arena};
 s.launchDeadline=Date.now()+12000;
 if(phase==='menu'){renderRoom(s);roomStatus('Sincronizando a partida…')}
 else showRematchWaiting('Sincronizando a revanche…');
 sendRoom(s,s.launch);
}
function beginOnlineMatch(s,launch){
 if(!s.game)onlineHome={lineup:[...selected],arena};
 s.game=launch.game;
 s.joinedAt=Date.now();
 s.launch=null;
 selected=launch.lineup;
 arena=launch.arena;
 start();
 if(s.join){
  s.lastState=null;
  el('connectionNotice').textContent='Online · Sincronizando';
  overlay('Sincronizando…','',null,{kind:'countdown'});
 }else publishState(s);
}
function restoreOnlineSelection(){
 if(!onlineHome)return;
 selected=onlineHome.lineup;
 arena=onlineHome.arena;
 onlineHome=null;
}
function acceptLaunch(s,m){
 if(!Number.isSafeInteger(m.game))return;
 if(m.game===s.game&&s.game>0){
  sendRoom(s,{type:'started'});
  return;
 }
 if(m.game!==s.game+1||(phase!=='menu'&&phase!=='end'))return;
 if(!Array.isArray(m.lineup)||m.lineup.length!==2||m.lineup[1]!==s.fighter||
  !m.lineup.every(id=>Object.hasOwn(fighters,id))||!Object.hasOwn(stages,m.arena))return;
 beginOnlineMatch(s,m);
 sendRoom(s,{type:'started'});
}
function publishState(s){
 if(s.statePending)return;
 s.statePending=true;
 const sent=sendRoom(s,{type:'state',P:{...P},D:{...D},seconds,match:{...match,score:[...match.score]},sparks:sparks.slice(-10)});
 if(sent)sent.finally(()=>{s.statePending=false});
 else s.statePending=false;
}
const rematchVotes=[false,false];
function resetRematch(){rematchVotes.fill(false)}
function showRematchWaiting(message='Revanche solicitada. Aguardando o outro jogador.'){
 el('messageDetail').textContent=message;
 el('messageDetail').hidden=false;
 el('again').disabled=true;
}
function startRematchIfReady(s){
 if(!rematchVotes.every(Boolean))return false;
 launchMatch(s);
 return true;
}
function requestRematch(){
 const s=session;
 if(!s||phase!=='end'||match.stage!=='result')return;
 rematchVotes[guest?1:0]=true;
 if(guest){
  sendRoom(s,{type:'rematch'});
  showRematchWaiting();
 }else if(!startRematchIfReady(s))showRematchWaiting();
}
function validFighterState(state){
 return state&&validAnimations.has(state.anim)&&
  ['x','dir','t','hp','energy','statusTime','statusKind'].every(key=>Number.isFinite(state[key]));
}
function receiveState(s,m){
 if(phase!=='fight')return;
 const next=m.match;
 if(!next||!['countdown','live','between','result'].includes(next.stage)||
  !Array.isArray(next.score)||next.score.length!==2||
  !validFighterState(m.P)||!validFighterState(m.D)||!Number.isFinite(m.seconds))return;
 for(const [dest,src] of [[P,m.P],[D,m.D]]){
  for(const key of ['x','dir','t','hp','energy','statusTime','statusKind','anim'])dest[key]=src[key];
  dest.back=!!src.back;
  dest.rel=!!src.rel;
 }
 const changed=!s.lastState||match.stage!==next.stage||match.round!==next.round;
 if(changed)clearInputs();
 s.lastState=Date.now();
 if(changed)updateConnection(s,s.lastState);
 Object.assign(match,next);
 seconds=m.seconds;
 sparks=Array.isArray(m.sparks)?m.sparks.slice(-10):[];
 if(changed||match.stage==='countdown'){
  renderMatchHud();
  showRoundOverlay();
 }
 if(match.stage==='result'){
  render(0);
  phase='end';
 }
}
function receiveRoom(s,m){
 if(!m||typeof m.from!=='string'||m.from===s.id||(m.to&&m.to!==s.id))return;
 if(!s.join&&m.type==='hello'&&phase==='menu'){
  if(s.peer&&s.peer!==m.from){sendRoom(s,{type:'full',to:m.from});return}
  s.peer=m.from;
  s.lastSeen=Date.now();
  sendRoom(s,{type:'welcome',fighter:s.fighter});
  return;
 }
 if(s.join&&!s.peer){
  if(m.type==='full'){failRoom('Sala cheia. Peça outro código.');return}
  if(m.type!=='welcome'||!Object.hasOwn(fighters,m.fighter))return;
  s.peer=m.from;
  s.opponent=m.fighter;
  renderRoom(s);
  roomStatus('Na sala. Aguardando o anfitrião iniciar.');
  sendRoom(s,{type:'ready',fighter:s.fighter});
 }
 if(m.from!==s.peer)return;
 s.lastSeen=Date.now();
 if(m.type==='leave'){peerLeft(s,'O outro jogador saiu da sala.');return}
 if(s.join&&m.type==='start'){acceptLaunch(s,m);return}
 if(!s.join&&m.type==='started'&&s.launch?.game===m.game){
  beginOnlineMatch(s,s.launch);
  return;
 }
 if(m.game!==s.game)return;
 if(s.join){
  if(m.type==='state')receiveState(s,m);
  return;
 }
 if(m.type==='ready'&&phase==='menu'&&Object.hasOwn(fighters,m.fighter)&&!s.opponent){
  s.opponent=m.fighter;
  renderRoom(s);
  roomStatus(fighters[s.opponent]+' entrou. Tudo pronto para lutar.');
  el('startOnline').focus();
 }else if(phase==='fight'&&match.stage==='live'){
  if(m.type==='key'&&gameActions.includes(m.key))control(1,m.key,m.down===true);
  if(m.type==='release')clearInputs(1);
  if(m.type==='inputs'&&Array.isArray(m.held)){
   for(const action of holdActions)control(1,action,m.held.includes(action));
  }
 }else if(m.type==='rematch'&&phase==='end'&&match.stage==='result'){
  rematchVotes[1]=true;
  if(!startRematchIfReady(s)){
   el('messageDetail').textContent='O outro jogador quer revanche.';
   el('messageDetail').hidden=false;
  }
 }
}
function updateConnection(s,now){
 const lastActivity=s.join&&phase==='fight'?(s.lastState??s.joinedAt):s.lastSeen;
 const status=now-lastActivity>3500?'Conexão instável':s.join&&phase==='fight'&&!s.lastState?'Sincronizando':'Conectado';
 const text='Online · '+status;
 if(el('connectionNotice').textContent!==text)el('connectionNotice').textContent=text;
}
function tickRoom(s){
 if(session!==s)return;
 const now=Date.now();
 if(!s.connected){
  if(now-s.created>12000)failRoom('Não foi possível conectar ao servidor de salas.');
  return;
 }
 if(!s.peer){
  if(!s.join)return;
  if(now-s.created>22000){failRoom('Sala não encontrada. Confira o código e tente de novo.');return}
  sendRoom(s,{type:'hello'});
  return;
 }
 if(now-s.lastSeen>12000){
  peerLeft(s,'A conexão com o outro jogador caiu.');
  return;
 }
 if(s.launch){
  if(now>s.launchDeadline){peerLeft(s,'A luta não sincronizou. Tente entrar novamente.');return}
  sendRoom(s,s.launch);
 }
 if(s.join&&phase==='menu')sendRoom(s,{type:'ready',fighter:s.fighter});
 if(s.join&&phase==='end'&&match.stage==='result'&&rematchVotes[1])sendRoom(s,{type:'rematch'});
 if(!s.join&&phase==='end'&&match.stage==='result'&&!s.launch)publishState(s);
 sendRoom(s,{type:'ping'});
 if(phase!=='menu')updateConnection(s,now);
}
function onlineFrame(dt){
 const s=session;
 if(!s||phase==='menu')return;
 if((sendTimer-=dt)>0&&phase!=='end')return;
 sendTimer=guest ? .09 : .04;
 if(!guest)publishState(s);
 else if(match.stage==='live')sendRoom(s,{type:'inputs',held:holdActions.filter(action=>input[1][action])});
}

async function enterRoom(join){
 disconnect();
 const code=join?cleanRoomCode(el('incoming').value):
  Array.from(crypto.getRandomValues(new Uint8Array(10)),byte=>roomAlphabet[byte%roomAlphabet.length]).join('');
 if(!validRoomCode(code)){roomStatus('Confira os dez caracteres do código da sala.');el('incoming').focus();return}
 const s=session={
  id:hex(crypto.getRandomValues(new Uint8Array(8))),join,code,peer:null,opponent:null,
  fighter:selected[0],arena,game:0,out:Promise.resolve(),inbox:Promise.resolve(),created:Date.now(),
 };
 guest=join;
 el('roomCode').value=formatRoomCode(code);
 showRoomLobby(true);
 renderRoom(s);
 roomStatus('Conectando ao servidor de salas…');
 el('closeNet').focus();
 try{
  const digest=async prefix=>new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(prefix+code)));
  s.key=await crypto.subtle.importKey('raw',await digest('pimentas:key:v14:'),'AES-GCM',false,['encrypt','decrypt']);
  const topic='pimentas-fight/v14/'+hex(await digest('pimentas:room:v14:'));
  if(session!==s)return;
  s.socket=roomSocket(roomRelay,topic,s.id,()=>{
   if(session!==s)return;
   s.connected=true;
   renderRoom(s);
   roomStatus(join?'Procurando o anfitrião…':'Sala aberta. Envie o código ou o convite.');
   if(join)sendRoom(s,{type:'hello'});
   else el('copy').focus();
  },bytes=>{
   s.inbox=s.inbox.then(async()=>{
    if(session!==s||bytes.length<29)return;
    const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},s.key,bytes.slice(12));
    if(session===s)receiveRoom(s,JSON.parse(decoder.decode(raw)));
   }).catch(()=>{});
  },()=>{if(session===s)failRoom('Conexão com o servidor encerrada. Tente de novo.')});
  s.tick=setInterval(()=>tickRoom(s),900);
 }catch{
  if(session===s)failRoom('Não foi possível abrir a conexão segura. Use HTTPS.');
 }
}
async function copyRoom(invite){
 const s=session;
 if(!s)return;
 const url=new URL(location.href);
 url.search='';
 url.hash='sala='+formatRoomCode(s.code);
 const value=invite?url.href:formatRoomCode(s.code);
 try{
  await navigator.clipboard.writeText(value);
  if(session===s)roomStatus(invite?'Link de convite copiado.':'Código da sala copiado.');
 }catch{
  if(session!==s)return;
  el('roomCode').value=value;
  el('roomCode').focus();
  el('roomCode').select();
  roomStatus('Convite selecionado. Pressione Ctrl+C para copiar.');
 }
}

el('host').onclick=()=>enterRoom(false);
el('joinRoom').onsubmit=event=>{event.preventDefault();enterRoom(true)};
el('startOnline').onclick=()=>{if(session?.opponent)launchMatch(session)};
el('copy').onclick=()=>copyRoom(false);
el('copyInvite').onclick=()=>copyRoom(true);
el('closeNet').onclick=()=>el('net').close();
el('leaveOnline').onclick=()=>{el('settings').close();menu()};
el('net').addEventListener('close',()=>{if(phase==='menu'&&!el('net').open)disconnect(true)});

function openRoomInvite(){
 if(!inviteCode()||!el('lobby').hidden)return;
 el('entry').click();
 el('lobby').dataset.invite='true';
 el('mode').value='remote';
 choose();

}

el('roomKeysBtn').onclick=()=>{
 const keys=el('roomKeys');
 keys.hidden=!keys.hidden;
 el('roomKeysBtn').setAttribute('aria-expanded',String(!keys.hidden));
 if(!keys.hidden)keys.firstElementChild.focus();
};
for(const character of [...roomAlphabet,'⌫']){
 const key=document.createElement('button');
 key.type='button';
 key.textContent=character;
 if(character==='⌫')key.setAttribute('aria-label','Apagar caractere');
 key.onclick=()=>{
  const value=cleanRoomCode(el('incoming').value);
  const next=character==='⌫'?value.slice(0,-1):(value+character).slice(0,10);
  el('incoming').value=next.length>5?next.slice(0,5)+'-'+next.slice(5):next;
 };
 el('roomKeys').append(key);
}
