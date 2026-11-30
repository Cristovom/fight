const padHistory=new Map();
const assignedPads=[null,null];
const activePadIds=[null,null];
const padSource='gamepad';
const defaultBindingHint='Selecione uma ação. Depois, pressione o botão ou mova o direcional.';
const presetNames={custom1:'Personalizado 1',custom2:'Personalizado 2'};
let deviceSignature='',padFocus=null,capture=null,draft=null,navRepeat=null;

function connectedGamepads(){
 try{return Array.from(navigator.getGamepads?.()||[]).filter(pad=>pad?.connected)}
 catch{return []}
}
function padKey(pad){return pad.id+' @'+pad.index}
function editingPlayer(){return Number(el('editPlayer').value)}
function activeProfile(player){
 const profile=settings.profiles[player];
 return profile[profile.selected]||{};
}
function padFor(player,pads=connectedGamepads()){
 return pads.find(pad=>pad.index===assignedPads[player]);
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
function playerLayout(player,pad){
 return layoutFor(pad,settings.profiles[player].layout);
}
function displayDevices(pads){
 const i=editingPlayer();
 const signature=JSON.stringify([i,pads.map(padKey),settings.devices[i]]);
 if(signature===deviceSignature)return;
 deviceSignature=signature;
 const select=el('device');
 select.replaceChildren();
 addOption(select,'auto','Automático');
 addOption(select,'keyboard','Teclado');
 for(const pad of pads)addOption(select,padKey(pad),'Controle '+(pad.index+1)+' · '+pad.id);
 const value=settings.devices[i];
 if(!Array.from(select.options).some(option=>option.value===value)){
  addOption(select,value,'Controle salvo · desconectado');
 }
 select.value=value;
}
function updatePresetFields(){
 const profile=settings.profiles[editingPlayer()];
 el('padLayout').value=profile.layout;
 el('padPreset').value=draft?.slot||profile.selected;
}
function renderSummary(){
 const player=editingPlayer();
 const layout=playerLayout(player,padFor(player));
 const bindings=draft?.bindings||activeProfile(player);
 const box=el('padQuick');
 box.replaceChildren();
 for(const action of ['jump','punch','kick','duck','block','charge','special']){
  const item=document.createElement('span');
  const kbd=document.createElement('kbd');
  kbd.textContent=actionLabel(action,layout,bindings[action]);
  item.append(kbd,padActionNames[action]);
  box.append(item);
 }
}
function showSection(section){
 const controls=section==='controls';
 el('audioPane').hidden=controls;
 el('controlsPane').hidden=!controls;
 el('audioTab').setAttribute('aria-pressed',String(!controls));
 el('controlsTab').setAttribute('aria-pressed',String(controls));
 if(!controls)cancelCapture();
 if(controls){
  const pads=connectedGamepads();
  assignGamepads(pads);displayDevices(pads);updatePresetFields();renderSummary();updateInputTest(pads);
 }
}
el('audioTab').onclick=()=>showSection('audio');
el('controlsTab').onclick=()=>showSection('controls');

function statusTextForProfile(message){
 const notice=el('profileNotice');
 notice.textContent=message;
 notice.hidden=!message;
}
function closeEditor(focus=false){
 capture=null;
 draft=null;
 el('editMap').hidden=true;
 el('padQuick').hidden=false;
 el('profileActions').hidden=false;
 updatePresetFields();renderSummary();
 if(focus)el('editBindings').focus({preventScroll:true});
}
function renderEditor(){
 const player=editingPlayer();
 const pad=padFor(player);
 const layout=playerLayout(player,pad);
 el('mapping').replaceChildren();
 for(const [action,label] of Object.entries(padActionNames)){
  const b=document.createElement('button');
  b.type='button';b.dataset.action=action;
  b.setAttribute('aria-pressed',String(capture?.action===action));
  const binding=document.createElement('small');
  binding.textContent=actionLabel(action,layout,draft.bindings[action]);
  b.append(label,binding);
  b.onclick=()=>{
   if(capture?.action===action){cancelCapture('Mapeamento cancelado.');return}
   const connected=padFor(player);
   if(!connected){
    el('bindingNotice').textContent='Conecte um controle e pressione um botão para detectá-lo.';
    return;
   }
   capture={player,index:connected.index,action};
   for(const item of el('mapping').children)item.setAttribute('aria-pressed',String(item===b));
   el('bindingNotice').textContent='Comando para '+label.toLowerCase()+'. Pressione o botão ou mova o direcional. Start cancela.';
  };
  el('mapping').append(b);
 }
}
function cancelCapture(message){
 if(!capture)return;
 const {action}=capture;
 capture=null;
 el('bindingNotice').textContent=message||defaultBindingHint;
 if(!draft)return;
 renderEditor();
 el('mapping').querySelector('[data-action="'+action+'"]')?.focus({preventScroll:true});
}
el('editBindings').onclick=()=>{
 const profile=settings.profiles[editingPlayer()];
 const slot=profile.selected==='auto'?'custom1':profile.selected;
 draft={slot,bindings:{...profile[slot]}};
 el('editMap').hidden=false;
 el('padQuick').hidden=true;
 el('profileActions').hidden=true;
 updatePresetFields();renderEditor();statusTextForProfile('');
 el('bindingNotice').textContent=defaultBindingHint;
 el('mapping').firstElementChild.focus({preventScroll:true});
};
el('saveBindings').onclick=()=>{
 if(!draft)return;
 const profile=settings.profiles[editingPlayer()];
 const slot=draft.slot;
 profile[slot]={...draft.bindings};
 profile.selected=slot;
 savePreferences();closeEditor(true);statusTextForProfile(presetNames[slot]+' salvo.');
};
el('discardBindings').onclick=()=>{closeEditor(true);statusTextForProfile('')};
el('resetControls').onclick=()=>{
 if(!draft)return;
 capture=null;
 draft.bindings={};
 renderEditor();
 el('bindingNotice').textContent='Padrão restaurado para este perfil. Salve para aplicar.';
};
el('editPlayer').onchange=()=>{
 closeEditor();statusTextForProfile('');
 const pads=connectedGamepads();
 displayDevices(pads);updateInputTest(pads);
};
el('device').onchange=e=>{
 const i=editingPlayer();
 const device=e.target.value;
 if(device!=='auto'&&device!=='keyboard'&&settings.devices[1-i]===device)settings.devices[1-i]='auto';
 settings.devices[i]=device;
 clearInputs(mode==='remote'&&!guest?0:undefined);
 savePreferences();closeEditor();statusTextForProfile('');
 const pads=connectedGamepads();
 displayDevices(pads);
};
el('padPreset').onchange=e=>{
 const player=editingPlayer();
 settings.profiles[player].selected=e.target.value;
 savePreferences();closeEditor();statusTextForProfile('');
};
el('padLayout').onchange=e=>{
 settings.profiles[editingPlayer()].layout=e.target.value;
 savePreferences();closeEditor();statusTextForProfile('');
 updateInputTest(connectedGamepads());
};
el('settings').addEventListener('close',()=>{closeEditor();statusTextForProfile('')});
el('settings').addEventListener('cancel',e=>{
 if(capture){e.preventDefault();cancelCapture('Mapeamento cancelado.')}
 else if(draft){e.preventDefault();closeEditor(true)}
});

function padDirection(active){
 return ['up','down','left','right'].find(direction=>directionActive(active,direction))||'';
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
 if(el('settings').open){
  if(draft)closeEditor(true);
  else el('settings').close();
  return;
 }
 if(el('net').open){el('net').close();return}
 if(phase==='paused'){pauseGame();return}
 if(phase==='end'){menu();return}
 if(!el('lobby').hidden){
  el('lobby').hidden=true;el('entry').hidden=false;padSelect(el('entry'));
 }
}
function textIfChanged(node,value){
 if(node.textContent!==value)node.textContent=value;
}
function updateInputTest(pads){
 if(!el('settings').open||el('controlsPane').hidden)return;
 const player=editingPlayer();
 const pad=padFor(player,pads);
 const layout=playerLayout(player,pad);
 if(!pad){
  textIfChanged(el('padDetected'),'Controle não detectado');
  textIfChanged(el('padTest'),'Conecte o controle por USB ou Bluetooth e pressione um botão.');
  return;
 }
 const inputs=[...readPad(pad)].filter(signal=>/^b:|^h:|^a:[01]:/.test(signal));
 textIfChanged(el('padDetected'),layout.name+' · Controle '+(pad.index+1));
 textIfChanged(el('padTest'),inputs.length?inputs.map(signal=>describeInput(signal,layout)).join(' · '):'Pressione um botão ou mova o direcional para testar.');
}
function defaultInput(action,layout){
 if(action==='left'||action==='right')return stickDirection[action];
 return 'b:'+layout.buttons[action];
}
function handleCapture(pad,edges){
 if(!capture||capture.index!==pad.index||!edges.length)return;
 const {player,action}=capture;
 const layout=playerLayout(player,pad);
 if(edges.includes('b:'+layout.start)){cancelCapture('Mapeamento cancelado.');return}
 const movement=['left','right','jump','duck'].includes(action);
 const signal=edges.find(value=>value.startsWith('b:'))||(
  movement?edges.find(value=>value.startsWith('h:'))||edges[0]:null
 );
 if(!signal){el('bindingNotice').textContent='Use um botão para este comando.';return}
 const bindings=draft.bindings;
 const current=key=>bindings[key]||defaultInput(key,layout);
 const input=new Set([signal]);
 const conflict=Object.keys(padActionNames).find(key=>key!==action&&actionActive(key,input,layout,bindings[key]));
 if(conflict)bindings[conflict]=current(action);
 bindings[action]=signal;
 cancelCapture(padActionNames[action]+' · '+describeInput(signal,layout)+(conflict?' · comandos trocados':''));
}
function releaseChangedPads(pads){
 let changed=false;
 for(let i=0;i<2;i++){
  const old=activePadIds[i];
  const pad=padFor(i,pads);
  const next=pad?padKey(pad):null;
  if(old===next)continue;
  activePadIds[i]=next;
  changed=true;
  if(old===null)continue;
  if(!guest||i===0)for(const action of gameActions)control(i,action,false,padSource);
  if(capture?.player===i)cancelCapture('O controle foi desconectado ou alterado.');
  if(!pads.some(item=>padKey(item)===old)&&phase==='fight'){
   const notice=el('controlNotice');
   notice.textContent='Controle do Jogador '+(mode==='remote'&&guest?2:i+1)+' desconectado.';
   notice.hidden=false;
   if(mode!=='remote'&&(i===0||mode==='local'))pauseGame();
  }
 }
 return changed;
}
function pollGamepads(ts){
 const pads=connectedGamepads();
 assignGamepads(pads);
 const changed=releaseChangedPads(pads);
 displayDevices(pads);updateInputTest(pads);
 if(changed&&!el('controlsPane').hidden){if(draft)renderEditor();else renderSummary()}
 for(const key of padHistory.keys())if(!pads.some(pad=>padKey(pad)===key))padHistory.delete(key);
 let menuHandled=false;
 for(const pad of pads){
  const state=readPad(pad);
  const key=padKey(pad);
  const previous=padHistory.get(key)||new Set();
  const edges=[...state].filter(signal=>!previous.has(signal));
  padHistory.set(key,state);
  if(menuHandled)continue;
  const player=assignedPads.indexOf(pad.index);
  const layout=playerLayout(Math.max(0,player),pad);
  if(capture){handleCapture(pad,edges);continue}
  const start=edges.includes('b:'+layout.start);
  if(!el('settings').open&&!el('net').open&&phase==='fight'){
   if(start){
    if(mode==='remote')openSettings();
    else pauseGame();
    menuHandled=true;
    continue;
   }
   if(player<0||(player===1&&mode!=='local'))continue;
   const bindings=activeProfile(player);
   for(const action of gameActions){
    const binding=bindings[action];
    const active=actionActive(action,state,layout,binding);
    if(tapActions.has(action)&&active===actionActive(action,previous,layout,binding))continue;
    control(player,action,active,padSource);
   }
   continue;
  }
  const scope=padScope();
  if(edges.includes('b:'+layout.back)){cancelMenu();menuHandled=true;continue}
  if(edges.includes('b:'+layout.confirm)||start){pressMenuButton(scope);menuHandled=true;continue}
  const direction=padDirection(state);
  if(!direction){if(navRepeat?.index===pad.index)navRepeat=null;continue}
  const repeat=navRepeat?.index===pad.index&&navRepeat.direction===direction;
  if(repeat&&ts<navRepeat.until)continue;
  navRepeat={index:pad.index,direction,until:ts+(repeat?125:315)};
  moveFocus(scope,direction);
  menuHandled=true;
 }
}
