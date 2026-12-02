const padHistory=new Map();
const lastPadInput=new Map();
const assignedPads=[null,null];
const activePadIds=[null,null];
const padSource='gamepad';
const defaultBindingHint='Selecione uma ação. Depois, pressione o botão ou mova o direcional.';
const presetNames={custom1:'Personalizado 1',custom2:'Personalizado 2'};
let deviceSignature='',padFocus=null,capture=null,draft=null,fieldEdit=null;
const configActions={...padActionNames,menuConfirm:'Confirmar no menu',menuBack:'Voltar no menu'};

function connectedGamepads(){
 try{return Array.from(navigator.getGamepads?.()||[]).filter(pad=>pad?.connected)}
 catch{return []}
}
function padKey(pad){return pad.id+' @'+pad.index}
function editingPlayer(){return Number(el('editPlayer').value)}
function activeProfile(player,pad){
 const profile=settings.profiles[player];
 const learned=calibrationFor(player,pad);
 return profile.selected==='auto'?learned:{...learned,...profile[profile.selected]};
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
function profileActionLabel(action,layout,binding,learned){
 if(binding&&binding===learned[action]){
  const step=calibrationSteps.find(item=>item.actions.includes(action));
  if(step)return step.label.split(' (')[0];
 }
 if(action==='menuConfirm'||action==='menuBack'){
  return describeInput(binding||'b:'+(action==='menuConfirm'?layout.confirm:layout.back),layout);
 }
 return actionLabel(action,layout,binding);
}
function renderSummary(){
 const player=editingPlayer();
 const pad=padFor(player);
 const layout=playerLayout(player,pad);
 const learned=calibrationFor(player,pad);
 const bindings=draft?{...learned,...draft.bindings}:activeProfile(player,pad);
 const box=el('padQuick');
 box.replaceChildren();
 for(const action of ['jump','punch','kick','duck','block','charge','special']){
  const item=document.createElement('span');
  const kbd=document.createElement('kbd');
  kbd.textContent=profileActionLabel(action,layout,bindings[action],learned);
  item.append(kbd,padActionNames[action]);
  box.append(item);
 }
}
function showSection(section){
 for(const name of ['audio','controls','display']){
  el(name+'Pane').hidden=name!==section;
  el(name+'Tab').setAttribute('aria-pressed',String(name===section));
 }
 if(section!=='controls'){endCalibration();cancelCapture()}
 else{
  const pads=connectedGamepads();
  assignGamepads(pads);displayDevices(pads);updatePresetFields();renderSummary();updateInputTest(pads);
 }
}
for(const section of ['audio','controls','display']){
 el(section+'Tab').onclick=()=>showSection(section);
}

function statusTextForProfile(message){
 const notice=el('profileNotice');
 notice.textContent=message;
 notice.hidden=!message;
}
function closeEditor(focus=false){
 endCalibration();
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
 const learned=calibrationFor(player,pad);
 const bindings={...learned,...draft.bindings};
 el('mapping').replaceChildren();
 for(const [action,label] of Object.entries(configActions)){
  const b=document.createElement('button');
  b.type='button';b.dataset.action=action;
  b.setAttribute('aria-pressed',String(capture?.action===action));
  const binding=document.createElement('small');
  binding.textContent=profileActionLabel(action,layout,bindings[action],learned);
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
   el('bindingNotice').textContent='Comando para '+label.toLowerCase()+'. Pressione o botão ou mova o direcional. Start ou Select cancela.';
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
 const pads=connectedGamepads();
 assignGamepads(pads);
 savePreferences();closeEditor();statusTextForProfile('');
 displayDevices(pads);updateInputTest(pads);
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
el('settings').addEventListener('close',()=>{endFieldEdit(false);closeEditor();statusTextForProfile('')});
el('net').addEventListener('close',()=>endFieldEdit(false));
el('replayDialog').addEventListener('close',()=>endFieldEdit(false));
el('settings').addEventListener('cancel',e=>{
 if(endFieldEdit(false)){e.preventDefault();return}
 if(calibration){e.preventDefault();endCalibration(true);return}
 if(capture){e.preventDefault();cancelCapture('Mapeamento cancelado.')}
 else if(draft){e.preventDefault();closeEditor(true)}
});

function newDirection(active,previous){
 return ['up','down','left','right'].find(direction=>directionActive(active,direction)&&!directionActive(previous,direction));
}
function padScope(){
 if(el('settings').open)return el('settings');
 if(el('net').open)return el('net');
 if(el('records').open)return el('records');
 if(el('replayDialog').open)return el('replayDialog');
 if(trainingDialog.open)return trainingDialog;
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
 const {top,bottom}=node.getBoundingClientRect();
 if(!node.closest('#lobbyMenu')||top<0||bottom>innerHeight){
  node.scrollIntoView({block:'nearest',inline:'nearest'});
 }
}
function adjustField(node,amount){
 if(node instanceof HTMLSelectElement){
  const index=Math.max(0,Math.min(node.options.length-1,node.selectedIndex+amount));
  node.selectedIndex=index;
 }else{
  node.valueAsNumber=Math.max(Number(node.min),Math.min(Number(node.max),node.valueAsNumber+amount*(node===el('replayTimeline')?2000:Number(node.step)||1)));
  node.dispatchEvent(new Event('input',{bubbles:true}));
 }
}
function stepMenu(scope,offset){
 if(fieldEdit){adjustField(fieldEdit.node,offset);return}
 const items=menuItems(scope);
 const index=items.indexOf(document.activeElement);
 padSelect(items[Math.max(0,Math.min(items.length-1,index+offset))]);
}
function endFieldEdit(commit){
 if(!fieldEdit)return false;
 const {node,value}=fieldEdit;
 fieldEdit=null;
 delete node.dataset.padEditing;
 if(!commit)node.value=value;
 else if(value!==node.value)node.dispatchEvent(new Event('change',{bubbles:true}));
 return true;
}
document.addEventListener('focusin',event=>{
 if(fieldEdit&&fieldEdit.node!==event.target)endFieldEdit(false);
});
el('net').addEventListener('cancel',event=>{
 if(endFieldEdit(false))event.preventDefault();
});
function moveFocus(scope,direction){
 const items=menuItems(scope),current=document.activeElement;
 if(!items.includes(current)){padSelect(items[0]);return}
 const horizontal=direction==='left'||direction==='right';
 const sign=direction==='up'||direction==='left'?-1:1;
 if(fieldEdit?.node===current){adjustField(current,sign);return}
 if(horizontal&&current.type==='range'){adjustField(current,sign);return}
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
 if(target instanceof HTMLSelectElement){
  if(fieldEdit?.node===target){endFieldEdit(true);return}
  endFieldEdit(false);
  fieldEdit={node:target,value:target.value};target.dataset.padEditing='true';
  padSelect(target);
  return;
 }
 if(target===el('incoming')){el('roomKeysBtn').click();return}
 if(target===el('arcadeName')){el('arcadeKeysBtn').click();return}
 if(target.type==='range'){adjustField(target,1);return}
 padSelect(target);target.click();
}
function cancelMenu(){
 if(endFieldEdit(false))return;
 if(el('settings').open){
  if(calibration)endCalibration(true);
  else if(draft)closeEditor(true);
  else el('settings').close();
  return;
 }
 if(el('net').open){el('net').close();return}
 if(el('records').open){el('records').close();return}
 if(el('replayDialog').open){el('replayDialog').close();return}
 if(trainingDialog.open){trainingDialog.close();return}
 if(phase==='paused'){pauseGame();return}
 if(phase==='end'){menu();return}
 if(!el('lobby').hidden){
  el('lobby').hidden=true;el('entry').hidden=false;padSelect(el('entry'));
 }
}
function textIfChanged(node,value){
 if(node.textContent!==value)node.textContent=value;
}
function updateMenuHint(pads){
 const pad=padFor(0,pads)||pads[0];
 const hint=el('padHints');
 hint.hidden=!pad;
 el('padSettingsHint').hidden=!pad;
 if(!pad)return;
 const player=Math.max(0,assignedPads.indexOf(pad.index));
 const layout=playerLayout(player,pad);
 const bindings=activeProfile(player,pad);
 const learned=calibrationFor(player,pad);
 const confirm=bindings.menuConfirm&&bindings.menuConfirm!==learned.menuConfirm
  ?describeInput(bindings.menuConfirm,layout):'X';
 const back=bindings.menuBack&&bindings.menuBack!==learned.menuBack
  ?describeInput(bindings.menuBack,layout):'○';
 textIfChanged(hint,confirm+' Confirmar · '+back+' Voltar · Direcional ou analógico para navegar');
}
function updateInputTest(pads){
 if(!el('settings').open||el('controlsPane').hidden)return;
 const player=editingPlayer();
 const pad=padFor(player,pads);
 el('calibratePad').disabled=!pad;
 if(!pad){
  textIfChanged(el('padDetected'),'Controle não selecionado');
  textIfChanged(el('padTest'),pads.length?'Selecione o controle em Dispositivo.':'Conecte o controle e pressione um botão.');
  textIfChanged(el('padLastInput'),'');
  return;
 }
 const layout=playerLayout(player,pad);
 const inputs=padHistory.get(padKey(pad))||new Set();
 const calibrated=Object.keys(calibrationFor(player,pad)).length>0;
 textIfChanged(el('padDetected'),(calibrated?'Controle configurado':layout.name)+' · Controle '+(pad.index+1));
 textIfChanged(el('padTest'),inputs.size
  ?'Sinal atual · '+[...inputs].map(rawInputLabel).join(' · ')
  :'Em repouso · pressione X ou ○ para testar.');
 const last=lastPadInput.get(padKey(pad));
 textIfChanged(el('padLastInput'),last?'Último sinal · '+last.map(rawInputLabel).join(' · '):'');
}

function defaultInput(action,layout){
 if(action==='left'||action==='right')return stickDirection[action];
 return 'b:'+layout.buttons[action];
}
function handleCapture(pad,edges){
 if(!capture||capture.index!==pad.index||!edges.length)return;
 const {player,action}=capture;
 const layout=playerLayout(player,pad);
 if(edges.includes('b:'+layout.start)||edges.includes('b:'+layout.select)){cancelCapture('Mapeamento cancelado.');return}
 const movement=['left','right','jump','duck'].includes(action);
 const signal=calibrationInput(edges,layout)||(
  movement?edges.find(value=>value.startsWith('h:'))||edges[0]:null
 );
 if(!signal){el('bindingNotice').textContent='Use um botão para este comando.';return}
 const bindings=draft.bindings;
 const learned=calibrationFor(player,pad);
 const current=key=>bindings[key]||learned[key]||defaultInput(key,layout);
 const input=new Set([signal]);
 const menuAction=action.startsWith('menu');
 let conflict;
 if(menuAction){
  const other=action==='menuConfirm'?'menuBack':'menuConfirm';
  const initial=action==='menuConfirm'?layout.confirm:layout.back;
  const otherInitial=other==='menuConfirm'?layout.confirm:layout.back;
  if(signal===(bindings[other]||learned[other]||'b:'+otherInitial)){
   conflict=other;
   bindings[other]=bindings[action]||learned[action]||'b:'+initial;
  }
 }else{
  conflict=Object.keys(padActionNames).find(key=>key!==action&&actionActive(key,input,layout,bindings[key]||learned[key]));
  if(conflict)bindings[conflict]=current(action);
 }
 bindings[action]=signal;
 cancelCapture(configActions[action]+' · '+describeInput(signal,layout)+(conflict?' · comandos trocados':''));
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
  if(calibration?.player===i){
   endCalibration(true);
   statusTextForProfile('O controle foi desconectado ou alterado. Selecione-o para configurar.');
  }
  if(!pads.some(item=>padKey(item)===old)&&phase==='fight'){
   const notice=el('controlNotice');
   notice.textContent='Controle do Jogador '+(mode==='remote'&&guest?2:i+1)+' desconectado.';
   notice.hidden=false;
   if(mode!=='remote'&&(i===0||mode==='local'))pauseGame();
  }
 }
 return changed;
}
function pollGamepads(){
 const pads=connectedGamepads();
 assignGamepads(pads);
 const changed=releaseChangedPads(pads);
 displayDevices(pads);
 if(changed&&!el('controlsPane').hidden){if(draft)renderEditor();else renderSummary()}
 for(const key of padHistory.keys()){
  if(!pads.some(pad=>padKey(pad)===key)){padHistory.delete(key);lastPadInput.delete(key);forgetPadFilter(key)}
 }
 let menuHandled=false;
 for(const pad of pads){
  const state=readPad(pad);
  const key=padKey(pad);
  const previous=padHistory.get(key)||new Set();
  const edges=[...state].filter(signal=>!previous.has(signal));
  padHistory.set(key,state);
  if(edges.length)lastPadInput.set(key,edges);
  if(menuHandled)continue;
  const player=assignedPads.indexOf(pad.index);
  const layout=playerLayout(Math.max(0,player),pad);
  if(calibration){handleCalibration(pad,edges);continue}
  if(capture){handleCapture(pad,edges);continue}
  const start=edges.includes('b:'+layout.start);
  const select=edges.includes('b:'+layout.select);
  const bindings=activeProfile(Math.max(0,player),pad);
  const confirm=edges.includes(bindings.menuConfirm||'b:'+layout.confirm);
  const back=edges.includes(bindings.menuBack||'b:'+layout.back);
  if(!el('settings').open&&!el('net').open&&!trainingDialog.open&&phase==='fight'){
   if(start&&player>=0){
    if(mode==='remote')openSettingsFromPad();
    else pauseGame();
    menuHandled=true;
    continue;
   }
   if(player<0||(player===1&&mode!=='local'))continue;
   for(const action of gameActions){
    const binding=bindings[action];
    const active=actionActive(action,state,layout,binding);
    if(tapActions.has(action)&&active===actionActive(action,previous,layout,binding))continue;
    control(player,action,active,padSource);
   }
   continue;
  }
  const scope=padScope();
  if(scope===el('entry')){
   if(edges.some(signal=>signal.startsWith('b:'))||calibrationInput(edges,layout)||confirm){pressMenuButton(scope);menuHandled=true}
   continue;
  }
  if(back||select){cancelMenu();menuHandled=true;continue}
  if(confirm||start){pressMenuButton(scope);menuHandled=true;continue}
  const direction=newDirection(state,previous);
  if(direction){moveFocus(scope,direction);menuHandled=true;continue}
  // Shoulders also move focus on USB adapters that expose no usable D-pad.
  const leftBumper=edges.includes(bindings.block||'b:'+layout.buttons.block);
  const rightBumper=edges.includes(bindings.charge||'b:'+layout.buttons.charge);
  if(leftBumper||rightBumper){
   stepMenu(scope,leftBumper?-1:1);
   menuHandled=true;
  }
 }
 updateMenuHint(pads);updateInputTest(pads);
}
function openSettingsFromPad(){
 openSettings();
 showSection('controls');
 padSelect(el('controlsTab'));
}
