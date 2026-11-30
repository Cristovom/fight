const calibrationSteps=[
 {actions:['menuConfirm','jump'],label:'X (cruz)'},
 {actions:['menuBack','kick'],label:'○ (bolinha)'},
 {actions:['punch'],label:'□ (quadrado)'},
 {actions:['special'],label:'△ (triângulo)'},
 {actions:['block'],label:'L1'},
 {actions:['charge'],label:'R1'},
 {actions:['duck'],label:'R3 (clique no analógico direito)'},
];
let calibration=null;

function calibrationKey(pad){
 return JSON.stringify([pad.id,pad.mapping,pad.buttons.length,pad.axes.length]);
}

function calibrationFor(player,pad){
 if(!pad||settings.profiles[player].layout!=='auto')return {};
 return settings.padCalibration[calibrationKey(pad)]||{};
}

function refreshCalibration(message){
 const step=calibrationSteps[calibration.step];
 const ready=calibration.step>=2;
 el('calibrationPrompt').textContent=step
  ?'Pressione '+step.label+' · '+(calibration.step+1)+' de '+calibrationSteps.length
  :'Botões registrados. Salve para jogar.';
 el('calibrationNote').textContent=message||(ready
  ?'Start salva. Select cancela.'
  :'Solte os outros botões e pressione o botão indicado.');
 el('skipCalibration').hidden=!ready||!step;
 el('saveCalibration').disabled=!ready;
}

function endCalibration(focus=false){
 if(!calibration)return;
 calibration=null;
 el('calibration').hidden=true;
 el('padQuick').hidden=false;
 el('profileActions').hidden=false;
 if(focus)padSelect(el('calibratePad'));
}

function saveCalibration(){
 if(!calibration||calibration.step<2)return;
 const {key,player,bindings}=calibration;
 settings.padCalibration[key]=bindings;
 settings.profiles[player].layout='auto';
 settings.profiles[player].selected='auto';
 savePreferences();
 endCalibration(true);
 updatePresetFields();
 renderSummary();
 statusTextForProfile('Controle salvo. X confirma e ○ volta.');
}

function calibrationInput(edges,layout){
 return edges.find(signal=>signal.startsWith('b:')&&signal!=='b:'+layout.start&&signal!=='b:'+layout.select)
  ||edges.find(signal=>/^a:(?:[2-9]|[1-9]\d+):/.test(signal));
}

function handleCalibration(pad,edges){
 if(padKey(pad)!==calibration.device||!edges.length)return;
 const layout=playerLayout(calibration.player,pad);
 if(edges.includes('b:'+layout.select)){endCalibration(true);return}
 if(edges.includes('b:'+layout.start)){
  if(calibration.step>=2)saveCalibration();
  else refreshCalibration('Registre X e ○ antes de salvar.');
  return;
 }
 const step=calibrationSteps[calibration.step];
 if(!step){
  if(edges.includes(calibration.bindings.menuConfirm))saveCalibration();
  return;
 }
 const signal=calibrationInput(edges,layout);
 if(!signal)return;
 if(Object.values(calibration.bindings).includes(signal)){
  refreshCalibration('Esse botão já foi registrado. Pressione '+step.label+'.');
  return;
 }
 for(const action of step.actions)calibration.bindings[action]=signal;
 calibration.step++;
 refreshCalibration();
}

el('calibratePad').onclick=()=>{
 const player=editingPlayer();
 const pad=padFor(player);
 if(!pad){statusTextForProfile('Selecione um controle conectado em Dispositivo.');return}
 closeEditor();
 statusTextForProfile('');
 calibration={key:calibrationKey(pad),device:padKey(pad),player,step:0,bindings:{}};
 el('calibration').hidden=false;
 el('padQuick').hidden=true;
 el('profileActions').hidden=true;
 refreshCalibration();
 padSelect(el('cancelCalibration'));
};
el('skipCalibration').onclick=()=>{
 if(!calibration||calibration.step<2||calibration.step>=calibrationSteps.length)return;
 calibration.step++;
 refreshCalibration();
 if(el('skipCalibration').hidden)padSelect(el('saveCalibration'));
};
el('saveCalibration').onclick=saveCalibration;
el('cancelCalibration').onclick=()=>endCalibration(true);
