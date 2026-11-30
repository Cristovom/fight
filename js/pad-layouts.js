const padActionNames={
 left:'Esquerda',right:'Direita',jump:'Pular',duck:'Abaixar',punch:'Soco',
 kick:'Chute',block:'Defender',charge:'Carregar',special:'Especial',
};
const padLayouts={
 standard:{
  name:'Padrão do navegador',confirm:0,back:1,start:9,select:8,
  buttons:{jump:0,duck:11,punch:2,kick:1,block:4,charge:5,special:3},
  labels:{0:'× / A',1:'○ / B',2:'□ / X',3:'△ / Y',4:'L1 / LB',5:'R1 / RB',9:'Start',11:'R3',12:'↑',13:'↓',14:'←',15:'→'},
 },
 ps2:{
  name:'PS2 USB',confirm:2,back:1,start:9,select:8,
  buttons:{jump:2,duck:11,punch:3,kick:1,block:6,charge:7,special:0},
  labels:{0:'△',1:'○',2:'×',3:'□',4:'L2',5:'R2',6:'L1',7:'R1',9:'Start',11:'R3'},
 },
 ps2Direct:{
  name:'PS2 USB alternativo',confirm:1,back:2,start:9,select:8,
  buttons:{jump:1,duck:11,punch:0,kick:2,block:4,charge:5,special:3},
  labels:{0:'□',1:'×',2:'○',3:'△',4:'L1',5:'R1',8:'Select',9:'Start',11:'R3'},
 },
};
const stickDirection={
 left:'a:0:-1',right:'a:0:1',up:'a:1:-1',down:'a:1:1',
};
const dpadButtons={up:12,down:13,left:14,right:15};
const hatDirections=[['up'],['up','right'],['right'],['right','down'],
 ['down'],['down','left'],['left'],['left','up']];
const padGlyph={left:'←',right:'→',up:'↑',down:'↓'};

function layoutFor(pad,choice='auto'){
 if(choice!=='auto')return padLayouts[choice];
 if(pad?.mapping==='standard')return padLayouts.standard;
 const adapter=/twin usb|pantherlord|green.?asia|dualshock.?2|playstation.?2|\bps2\b|0810|0e8f/i.test(pad?.id||'');
 return adapter||pad?.buttons.length===12?padLayouts.ps2:padLayouts.standard;
}
function pressed(pad,button){
 return !!pad.buttons[button]&&(pad.buttons[button].pressed||pad.buttons[button].value>=.16);
}
const padFilters=new Map();
function forgetPadFilter(key){padFilters.delete(key)}

function axisDirection(value,axis){
 // An axis that reports an endpoint on connection must visit neutral first.
 if(Math.abs(value)<.30)axis.centered=true;
 if(!axis.centered)return 0;
 const threshold=axis.direction===Math.sign(value) ? .40 : .58;
 axis.direction=Math.abs(value)>=threshold?Math.sign(value):0;
 return axis.direction;
}
function hatPosition(value){
 const position=Math.round((value+1)*3.5);
 return position>=0&&position<8&&Math.abs(value-(-1+position*2/7))<.052?position:-1;
}
function readPad(pad){
 const key=padKey(pad);
 const memory=padFilters.get(key)||{axes:[],heldDirections:new Set()};
 padFilters.set(key,memory);
 const active=new Set();
 for(let i=0;i<pad.buttons.length;i++){
  const down=pressed(pad,i);
  if(i>=12&&i<=15){
   if(!memory.sampled&&down)memory.heldDirections.add(i);
   if(!down)memory.heldDirections.delete(i);
   if(memory.heldDirections.has(i))continue;
  }
  if(down)active.add('b:'+i);
 }
 for(let i=0;i<pad.axes.length;i++){
  const value=pad.axes[i];
  if(!Number.isFinite(value))continue;
  const axis=memory.axes[i]??={centered:false,direction:0,hat:false,sawZero:false,rest:value};
  const raw=pad.mapping!=='standard';
  const plausibleHat=(i===4&&pad.axes.length===5)||(i===9&&pad.axes.length>=10);
  if(raw&&i>=4&&value>1.02)axis.hat=true;
  if(raw&&plausibleHat&&Math.abs(value)<.05)axis.sawZero=true;
  const position=hatPosition(value);
  // An extra axis is a hat only after a neutral marker or a discrete
  // intermediate position. The -1 endpoint alone may be a resting trigger.
  if(raw&&plausibleHat&&axis.sawZero&&position>0&&position<7)axis.hat=true;
  if(axis.hat){
   // Do not synthesize a direction from the state exposed at connection.
   if(!memory.sampled&&position>=0)axis.bootPosition=position;
   if(position!==axis.bootPosition)axis.bootPosition=undefined;
   if(position>=0&&axis.bootPosition===undefined){
    for(const direction of hatDirections[position])active.add('h:'+i+':'+direction);
   }
   continue;
  }
  if(Math.abs(value)>1.02)continue;
  // Some adapters expose digital presses as excursions from an endpoint.
  let direction;
  if(raw&&i>=2&&Math.abs(axis.rest)>.8){
   const travel=value-axis.rest;
   axis.direction=Math.abs(travel)>=(axis.direction ? .35 : .65)?Math.sign(travel):0;
   direction=axis.direction;
  }else direction=axisDirection(value,axis);
  if(direction)active.add('a:'+i+':'+direction);
 }
 memory.sampled=true;
 return active;
}
function directionActive(active,direction){
 if(active.has(stickDirection[direction])||active.has('b:'+dpadButtons[direction]))return true;
 for(const signal of active)if(signal.startsWith('h:')&&signal.endsWith(':'+direction))return true;
 return false;
}
function actionActive(action,active,layout,binding){
 if(binding)return active.has(binding);
 if(action==='left'||action==='right')return directionActive(active,action);
 const button=active.has('b:'+layout.buttons[action]);
 if(action==='jump')return button||directionActive(active,'up');
 if(action==='duck')return button||directionActive(active,'down');
 return button;
}
function describeInput(signal,layout){
 const [type,index,direction]=signal.split(':');
 if(type==='b')return layout.labels[index]||'Botão '+(Number(index)+1);
 if(type==='h')return 'Direcional '+padGlyph[direction];
 if(index==='0')return 'Analógico '+(direction==='-1'?'←':'→');
 if(index==='1')return 'Analógico '+(direction==='-1'?'↑':'↓');
 return 'Eixo '+(Number(index)+1)+(direction==='-1'?' −':' +');
}
function actionLabel(action,layout,binding){
 if(binding)return describeInput(binding,layout);
 if(action==='left'||action==='right')return padGlyph[action];
 return describeInput('b:'+layout.buttons[action],layout);
}

function rawInputLabel(signal){
 const [type,index,direction]=signal.split(':');
 if(type==='b')return 'Botão '+(Number(index)+1);
 if(type==='h')return 'Direcional '+padGlyph[direction];
 return 'Eixo '+(Number(index)+1)+(direction==='-1'?' −':' +');
}
