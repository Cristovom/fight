const padActionNames={
 left:'Mover para a esquerda',right:'Mover para a direita',jump:'Pular',block:'Defender',
 punch:'Soco',kick:'Chute',charge:'Carregar',special:'Especial',
};
const standardButtons={left:14,right:15,jump:12,block:4,punch:0,kick:2,charge:5,special:3};
const standardLabels={0:'inferior · A/×',1:'direito · B/○',2:'esquerdo · X/□',3:'superior · Y/△',
 4:'LB/L1',5:'RB/R1',6:'LT/L2',7:'RT/R2',8:'Select',9:'Start',12:'direcional ↑',
 13:'direcional ↓',14:'direcional ←',15:'direcional →'};
const padHistory=new Map();
const assignedPads=[null,null];
let deviceSignature='',testMessage='',padFocus=null,capture=null,navRepeat=null;
const padSource='gamepad';

function connectedGamepads(){
 try{return Array.from(navigator.getGamepads?.()||[]).filter(pad=>pad?.connected)}
 catch{return []}
}
function pressed(pad,button){
 return !!pad?.buttons[button]&&(pad.buttons[button].pressed||pad.buttons[button].value>.6);
}
function padKey(pad){return pad.id+' @'+pad.index}
function mappedButton(player,action){
 const override=settings.bindings[player][action];
 return Number.isInteger(override)&&override>=0?override:standardButtons[action];
}
function assignGamepads(pads){
 const used=new Set();
 for(let i=0;i<2;i++){
  const choice=settings.devices[i];
  if(choice==='auto')continue;
  assignedPads[i]=null;
  if(choice==='keyboard')continue;
  const id=choice.slice(0,choice.lastIndexOf(' @'));
  const pad=pads.find(p=>padKey(p)===choice)
   ||(pads.filter(p=>p.id===id).length===1?pads.find(p=>p.id===id):null);
  if(pad&&!used.has(pad.index)){
   assignedPads[i]=pad.index;used.add(pad.index);
  }
 }
 for(let i=0;i<2;i++){
  if(settings.devices[i]!=='auto')continue;
  const existing=pads.find(pad=>pad.index===assignedPads[i]&&!used.has(pad.index));
  assignedPads[i]=existing?.index??null;
  if(existing)used.add(existing.index);
 }
 for(let i=0;i<2;i++){
  if(settings.devices[i]!=='auto'||assignedPads[i]!==null)continue;
  const pad=pads.find(pad=>!used.has(pad.index));
  if(pad){assignedPads[i]=pad.index;used.add(pad.index)}
 }
}
function addOption(select,value,label){
 const option=document.createElement('option');
 option.value=value;option.textContent=label;select.append(option);
}
function renderDevices(pads){
 const signature=JSON.stringify([pads.map(padKey),settings.devices]);
 if(signature===deviceSignature)return;
 deviceSignature=signature;
 for(let i=0;i<2;i++){
  const select=el('device'+i);
  select.replaceChildren();
  addOption(select,'auto','Automático');
  addOption(select,'keyboard','Teclado');
  for(const pad of pads)addOption(select,padKey(pad),'Controle '+(pad.index+1)+' · '+pad.id);
  const value=settings.devices[i];
  if(!Array.from(select.options).some(option=>option.value===value)){
   addOption(select,value,'Controle salvo · fora da lista');
  }
  select.value=value;
 }
}
function describeBinding(index){
 return 'Botão '+(index+1)+(standardLabels[index]?' · '+standardLabels[index]:'');
}
function updateMapping(){
 const player=Number(el('editPlayer').value);
 el('mapping').replaceChildren();
 for(const [action,label] of Object.entries(padActionNames)){
  const b=document.createElement('button');
  b.type='button';
  b.textContent=label+' · '+describeBinding(mappedButton(player,action));
  b.onclick=()=>{
   if(assignedPads[player]===null){
    el('bindingNotice').textContent='Conecte ou selecione um controle para esse jogador.';
    return;
   }
   capture={player,action,button:b};
   el('bindingNotice').textContent='Pressione o botão para '+label.toLowerCase()+' ou Esc para cancelar.';
  };
  el('mapping').append(b);
 }
}
function endCapture(message){
 if(!capture)return;
 const action=capture.action;
 capture=null;
 el('bindingNotice').textContent=message;
 updateMapping();
 const index=Object.keys(padActionNames).indexOf(action);
 el('mapping').children[index]?.focus({preventScroll:true});
}
for(let i=0;i<2;i++){
 el('device'+i).onchange=e=>{
  const device=e.target.value;
  if(device!=='auto'&&device!=='keyboard'&&settings.devices[1-i]===device){
   settings.devices[1-i]='auto';
  }
  settings.devices[i]=device;
  endCapture('');
  clearInputs(mode==='remote'&&!guest?0:undefined);savePreferences();renderDevices(connectedGamepads());
 };
}
el('editPlayer').onchange=()=>{endCapture('');updateMapping()};
el('resetControls').onclick=()=>{
 capture=null;
 settings.devices=['auto','auto'];settings.bindings=[{},{}];
 clearInputs(mode==='remote'&&!guest?0:undefined);savePreferences();renderDevices(connectedGamepads());updateMapping();
 el('bindingNotice').textContent='Mapeamento padrão restaurado.';
};
el('settings').addEventListener('close',()=>{capture=null;el('bindingNotice').textContent=''});
el('settings').addEventListener('cancel',e=>{
 if(capture){e.preventDefault();endCapture('Mapeamento cancelado.')}
});
updateMapping();

function padDirection(pad){
 const x=pad.axes[0]||0,y=pad.axes[1]||0;
 if(pressed(pad,12)||y<-.55)return 'up';
 if(pressed(pad,13)||y>.55)return 'down';
 if(pressed(pad,14)||x<-.55)return 'left';
 if(pressed(pad,15)||x>.55)return 'right';
 return '';
}
function padScope(){
 if(el('settings').open)return el('settings');
 if(el('net').open)return el('net');
 if(!el('entry').hidden)return el('entry');
 return document.querySelector('main');
}
function menuItems(scope){
 if(scope===el('entry'))return [scope];
 return [...scope.querySelectorAll('button:not(:disabled), select:not(:disabled), input:not([disabled])')]
  .filter(node=>node.getClientRects().length>0&&node.tabIndex>=0&&!node.closest('#pads'));
}
function padSelect(node){
 if(!node)return;
 padFocus?.classList.remove('pad-focus');
 padFocus=node;node.classList.add('pad-focus');
 node.focus({preventScroll:true});
 node.scrollIntoView({block:'nearest',inline:'nearest'});
}
function adjustField(node,amount){
 if(node instanceof HTMLSelectElement){
  const index=Math.max(0,Math.min(node.options.length-1,node.selectedIndex+amount));
  node.selectedIndex=index;node.dispatchEvent(new Event('change',{bubbles:true}));
 }else{
  node.valueAsNumber=Math.max(Number(node.min),Math.min(Number(node.max),node.valueAsNumber+amount*(Number(node.step)||1)));
  node.dispatchEvent(new Event('input',{bubbles:true}));
 }
}
function moveFocus(scope,direction){
 const items=menuItems(scope),current=document.activeElement;
 if(!items.includes(current)){padSelect(items[0]);return}
 const horizontal=direction==='left'||direction==='right';
 const sign=direction==='up'||direction==='left'?-1:1;
 if(horizontal&&(current instanceof HTMLSelectElement||current.type==='range')){
  adjustField(current,sign);return;
 }
 const box=current.getBoundingClientRect();
 let next=null,best=Infinity;
 for(const candidate of items){
  if(candidate===current)continue;
  const target=candidate.getBoundingClientRect();
  const dx=target.left+target.width/2-box.left-box.width/2;
  const dy=target.top+target.height/2-box.top-box.height/2;
  const along=(horizontal?dx:dy)*sign;
  const across=Math.abs(horizontal?dy:dx);
  if(along<=5)continue;
  const cost=along+across*2.6;
  if(cost<best){best=cost;next=candidate}
 }
 if(!next)next=items[items.indexOf(current)+sign];
 padSelect(next||current);
}
function pressMenuButton(scope){
 const items=menuItems(scope);
 const target=items.includes(document.activeElement)?document.activeElement:items[0];
 if(!target)return;
 if(target instanceof HTMLSelectElement){adjustField(target,1);return}
 if(target===el('incoming')){el('roomKeysBtn').click();return}
 if(target.type==='range'){adjustField(target,1);return}
 padSelect(target);target.click();
}
function cancelMenu(){
 if(el('settings').open){el('settings').close();return}
 if(el('net').open){el('net').close();return}
 if(phase==='paused'){pauseGame();return}
 if(phase==='end'){menu();return}
 if(!el('lobby').hidden){
  el('lobby').hidden=true;el('entry').hidden=false;padSelect(el('entry'));
 }
}
function updateInputTest(pads){
 if(!el('settings').open)return;
 const i=Number(el('editPlayer').value);
 const pad=pads.find(p=>p.index===assignedPads[i]);
 const down=pad?.buttons.flatMap((_,j)=>pressed(pad,j)?[j+1]:[])||[];
 const direction=pad?padDirection(pad):'';
 const msg=pad
  ?'Controle '+(pad.index+1)+' · '+(down.length?'Botões '+down.join(', '):'Nenhum botão pressionado')+(direction?' · Direcional ativo':'')
  :'Nenhum controle ativo para o Jogador '+(i+1)+'.';
 if(testMessage!==msg){testMessage=msg;el('padTest').textContent=msg}
}
function handleCapture(pad,edges){
 if(!capture||assignedPads[capture.player]!==pad.index||!edges.length)return;
 const {player,action}=capture;
 const button=edges[0];
 if(button===9){
  endCapture('Start está reservado para pausa e configurações.');
  return;
 }
 const oldButton=mappedButton(player,action);
 const conflict=Object.keys(standardButtons).find(key=>key!==action&&mappedButton(player,key)===button);
 if(conflict)settings.bindings[player][conflict]=oldButton;
 settings.bindings[player][action]=button;
 savePreferences();
 endCapture(padActionNames[action]+' · '+describeBinding(button)+(conflict?' · botões trocados':''));
}
function pollGamepads(ts){
 const pads=connectedGamepads();
 const old=[...assignedPads];
 assignGamepads(pads);
 renderDevices(pads);updateInputTest(pads);
 for(let i=0;i<2;i++){
  if(old[i]===null||old[i]===assignedPads[i])continue;
  if(!guest||i===0){
   for(const action of gameActions)control(i,action,false,padSource);
  }
  if(!pads.some(pad=>pad.index===old[i])&&phase==='fight'){
   const notice=el('controlNotice');
   notice.textContent='Controle do Jogador '+(mode==='remote'&&guest?2:i+1)+' desconectado.';
   notice.hidden=false;
   if(mode!=='remote'&&(i===0||mode==='local'))pauseGame();
  }
 }
 for(const index of padHistory.keys())if(!pads.some(pad=>pad.index===index))padHistory.delete(index);
 for(const pad of pads){
  const down=pad.buttons.map((_,index)=>pressed(pad,index));
  const previous=padHistory.get(pad.index)||[];
  const edges=down.flatMap((value,i)=>value&&!previous[i]?[i]:[]);
  padHistory.set(pad.index,down);
  if(capture){handleCapture(pad,edges);continue}
  if(!el('settings').open&&!el('net').open&&phase==='fight'){
   if(edges.includes(9)){
    if(mode==='remote')openSettings();
    else pauseGame();
    break;
   }
   const player=assignedPads.indexOf(pad.index);
   if(player<0||(player===1&&mode!=='local'))continue;
   const axis=pad.axes[0]||0;
   const axes={
    left:axis<-.45,right:axis>.45,jump:(pad.axes[1]||0)<-.55,
   };
   // Analog jump tracks its own transitions independently of the mapped button.
   const priorAxis=previous[pad.buttons.length]||false;
   down[pad.buttons.length]=axes.jump;
   for(const action of gameActions){
    const index=mappedButton(player,action);
    const active=!!(down[index]||axes[action]);
    const wasActive=!!(previous[index]||(action==='jump'&&priorAxis));
    if(tapActions.has(action)&&active===wasActive)continue;
    control(player,action,active,padSource);
   }
   continue;
  }
  const scope=padScope();
  if(edges.includes(1)){cancelMenu();break}
  if(edges.includes(0)||edges.includes(9)){pressMenuButton(scope);break}
  const direction=padDirection(pad);
  if(!direction){if(navRepeat?.index===pad.index)navRepeat=null;continue}
  if(navRepeat?.index===pad.index&&navRepeat.direction===direction&&ts<navRepeat.until)continue;
  const repeat=navRepeat?.index===pad.index&&navRepeat.direction===direction;
  navRepeat={index:pad.index,direction,until:ts+(repeat?125:315)};
  moveFocus(scope,direction);
 }
}
