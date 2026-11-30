const padActionNames={
 left:'Esquerda',right:'Direita',jump:'Pular',duck:'Abaixar',punch:'Soco',
 kick:'Chute',block:'Defender',charge:'Carregar',special:'Especial',
};
const padLayouts={
 standard:{
  name:'Padrão do navegador',confirm:0,back:1,start:9,
  buttons:{jump:0,duck:11,punch:2,kick:1,block:4,charge:5,special:3},
  labels:{0:'× / A',1:'○ / B',2:'□ / X',3:'△ / Y',4:'L1 / LB',5:'R1 / RB',9:'Start',11:'R3',12:'↑',13:'↓',14:'←',15:'→'},
 },
 ps2:{
  name:'PS2 USB',confirm:2,back:1,start:9,
  buttons:{jump:2,duck:11,punch:3,kick:1,block:6,charge:7,special:0},
  labels:{0:'△',1:'○',2:'×',3:'□',4:'L2',5:'R2',6:'L1',7:'R1',9:'Start',11:'R3'},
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
 // A standardized Gamepad is already normalized by the browser.
 if(pad?.mapping==='standard')return padLayouts.standard;
 if(choice!=='auto')return padLayouts[choice];
 const adapter=/twin usb|pantherlord|green.?asia|dualshock.?2|playstation.?2|\bps2\b|0810|0e8f/i.test(pad?.id||'');
 return adapter||pad?.buttons.length===12?padLayouts.ps2:padLayouts.standard;
}
function pressed(pad,button){
 return !!pad.buttons[button]&&(pad.buttons[button].pressed||pad.buttons[button].value>.6);
}
function hatAxes(pad){
 if(pad.mapping==='standard')return [];
 const axes=[];
 if(pad.axes.length===5)axes.push(4);
 if(pad.axes.length>=10)axes.push(9);
 for(let i=4;i<pad.axes.length;i++){
  if(Math.abs(pad.axes[i])>1.02&&!axes.includes(i))axes.push(i);
 }
 return axes;
}
function readPad(pad){
 const active=new Set();
 const hats=hatAxes(pad);
 for(let i=0;i<pad.buttons.length;i++)if(pressed(pad,i))active.add('b:'+i);
 for(let i=0;i<pad.axes.length;i++){
  const axis=pad.axes[i];
  if(hats.includes(i)){
   // Chrome exposes an eight-position HID hat on a single axis.
   const position=Math.round((axis+1)*3.5);
   if(position>=0&&position<8&&Math.abs(axis-(-1+position*2/7))<.09){
    for(const direction of hatDirections[position])active.add('h:'+i+':'+direction);
   }
  }else if(Math.abs(axis)>.55&&Math.abs(axis)<=1.02){
   active.add('a:'+i+':'+Math.sign(axis));
  }
 }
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
