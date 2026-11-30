let session=null;
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',statusText=s=>el('netStatus').textContent=s;
const hex=bytes=>Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('');
function disconnect(){let s=session;session=null;if(!s)return;clearInterval(s.tick);s.socket?.close()}
function failRoom(message){disconnect();if(phase==='menu'){statusText(message);el('host').disabled=el('accept').disabled=false;el('copy').hidden=true}else{phase='end';overlay(message,'Voltar à seleção',menu)}}
function openOnline(){disconnect();guest=false;el('roomKeys').hidden=true;el('roomKeysBtn').setAttribute('aria-expanded','false');el('incoming').value='';el('host').disabled=el('accept').disabled=false;el('copy').hidden=true;statusText('');el('net').showModal();el('host').focus()}
function netSend(msg){const s=session;if(!s?.socket||!s.key)return;s.out=s.out.then(async()=>{if(session!==s)return;const iv=crypto.getRandomValues(new Uint8Array(12));const data=encoder.encode(JSON.stringify({from:s.id,to:s.other,...msg}));const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv},s.key,data);if(session===s)s.socket.send(new Uint8Array([...iv,...new Uint8Array(encrypted)]))}).catch(()=>{})}
const rematchVotes=[false,false];
function resetRematch(){rematchVotes.fill(false)}
function showRematchWaiting(){
 el('messageDetail').textContent='Revanche solicitada. Aguardando o outro jogador.';
 el('messageDetail').hidden=false;
 el('again').disabled=true;
}
function requestRematch(){
 if(!session||match.stage!=='result')return;
 rematchVotes[guest?1:0]=true;
 if(guest){netSend({type:'rematch'});showRematchWaiting()}
 else if(!startRematchIfReady())showRematchWaiting();
}
function startRematchIfReady(){
 if(!rematchVotes.every(Boolean))return false;
 netSend({type:'start',selected,arena});
 start();
 return true;
}
function receiveGame(m){
 if(!guest){
  if(m.type==='ready'&&phase==='menu'&&Object.hasOwn(fighters,m.fighter)){
   selected[1]=m.fighter;
   netSend({type:'start',selected,arena});
   start();
  }else if(m.type==='key'&&phase==='fight'&&gameActions.includes(m.key)){
   control(1,m.key,m.down===true);
  }else if(m.type==='release')clearInputs(1);
  else if(m.type==='rematch'&&phase==='end'&&match.stage==='result'){
   rematchVotes[1]=true;
   if(!startRematchIfReady()){
    el('messageDetail').textContent='O outro jogador quer revanche.';
    el('messageDetail').hidden=false;
   }
  }
  return;
 }
 if(m.type==='start'&&Array.isArray(m.selected)&&m.selected.length===2&&m.selected.every(id=>Object.hasOwn(fighters,id))&&Object.hasOwn(stages,m.arena)){
  selected=m.selected;arena=m.arena;start();return;
 }
 if(m.type!=='state'||phase!=='fight'||!m.match)return;
 const next=m.match;
 if(!['countdown','live','between','result'].includes(next.stage)||!Array.isArray(next.score)||next.score.length!==2)return;
 for(const [dest,src] of [[P,m.P],[D,m.D]]){
  if(!src||!['idle','carga','agachado','soco','chute','pulo','dano','andar','defesa','queda','especial'].includes(src.anim))return;
  for(const key of ['x','dir','t','hp','energy','statusTime','statusKind'])if(Number.isFinite(src[key]))dest[key]=src[key];
  dest.anim=src.anim;
  dest.back=!!src.back;
  dest.rel=!!src.rel;
 }
 const changed=match.stage!==next.stage||match.round!==next.round;
 if(changed)clearInputs();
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
async function enterRoom(join){disconnect();let code=join?el('incoming').value.toUpperCase().replace(/[\s-]/g,''):Array.from(crypto.getRandomValues(new Uint8Array(10)),v=>alphabet[v%32]).join('');
 if(code.length!==10||[...code].some(c=>!alphabet.includes(c)))return statusText('Confira os dez caracteres do código.');
 const s=session={id:hex(crypto.getRandomValues(new Uint8Array(8))),other:null,out:Promise.resolve(),queue:Promise.resolve(),last:Date.now(),created:Date.now()};guest=join;
 el('host').disabled=el('accept').disabled=true;statusText('Conectando ao servidor de salas…');
 try{const digest=async label=>new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(label+code)));s.key=await crypto.subtle.importKey('raw',await digest('pimentas:key:'),'AES-GCM',false,['encrypt','decrypt']);const topic='pimentas-fight/v10/'+hex(await digest('pimentas:room:'));if(session!==s)return;
 function incoming(bytes){s.queue=s.queue.then(async()=>{if(session!==s||bytes.length<29)return;const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},s.key,bytes.slice(12));const m=JSON.parse(decoder.decode(raw));if(session!==s||m.from===s.id||(m.to&&m.to!==s.id))return;
 if(!guest&&m.type==='hello'){if(!s.other||s.other===m.from){s.other=m.from;netSend({type:'welcome'})}else netSend({type:'full',to:m.from});return}
 if(guest&&m.type==='full'&&!s.other)return failRoom('Sala cheia. Peça um novo código.');
 if(guest&&m.type==='welcome'&&!s.other){s.other=m.from;s.last=Date.now();netSend({type:'ready',fighter:selected[0]});return}
 if(m.from!==s.other)return;s.last=Date.now();receiveGame(m)
 }).catch(()=>{})}
 s.socket=roomSocket('wss://broker.emqx.io:8084/mqtt',topic,s.id,()=>{if(session!==s)return;s.connected=true;if(join){statusText('Procurando o anfitrião…');netSend({type:'hello'})}else{el('incoming').value=code.slice(0,5)+'-'+code.slice(5);el('copy').hidden=false;statusText('Sala aberta. Envie o código e aguarde o outro jogador.')}},incoming,()=>{if(session===s)failRoom('Conexão com o servidor encerrada. Tente criar ou entrar novamente.')});
 s.tick=setInterval(()=>{if(!s.connected&&Date.now()-s.created>15000)return failRoom('Servidor de salas indisponível nesta rede.');if(s.other){if(Date.now()-s.last>20000)return failRoom('O outro jogador perdeu a conexão.');netSend({type:'ping'})}else if(join&&s.connected){if(Date.now()-s.created>25000)return failRoom('Sala não encontrada. Confira o código e se o anfitrião está aguardando.');netSend({type:'hello'})}},1000)
 }catch{if(session===s)failRoom('Não foi possível abrir a conexão segura. Abra o jogo em um navegador atualizado.')}}
el('host').onclick=()=>enterRoom(false);el('accept').onclick=()=>enterRoom(true);el('copy').onclick=async()=>{try{await navigator.clipboard.writeText(el('incoming').value);statusText('Código copiado. Aguardando o outro jogador.')}catch{el('incoming').select();statusText('Código selecionado para copiar.')}};
el('closeNet').onclick=()=>el('net').close();el('net').addEventListener('close',()=>{if(phase==='menu'&&!el('net').open)disconnect()});


el('roomKeysBtn').onclick=()=>{
 const keys=el('roomKeys');
 keys.hidden=!keys.hidden;
 el('roomKeysBtn').setAttribute('aria-expanded',String(!keys.hidden));
 if(!keys.hidden)keys.firstElementChild.focus();
};
for(const character of [...alphabet,'⌫']){
 const key=document.createElement('button');
 key.type='button';
 key.textContent=character;
 if(character==='⌫')key.setAttribute('aria-label','Apagar caractere');
 key.onclick=()=>{
  const field=el('incoming');
  const value=field.value.toUpperCase().replace(/[\s-]/g,'');
  const next=character==='⌫'?value.slice(0,-1):(value+character).slice(0,10);
  field.value=next.length>5?next.slice(0,5)+'-'+next.slice(5):next;
 };
 el('roomKeys').append(key);
}
