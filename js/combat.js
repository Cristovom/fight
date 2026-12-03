const cv=document.getElementById('c'),ctx=cv.getContext('2d');
const W=1280,GY=655,FPS={especial:2.5,queda:5,andar:12,soco:16,chute:14,pulo:11,dano:12,defesa:16};
const STUN_DURATION=5;
const BED_STUN_DURATION=10;
const BED_SLEEP_DURATION=5;
const BED_TRAPPED=3, BED_SLEEPING=4, BED_APPROACH=5, BED_LEAVING=6;
const PUNCH_LINK_TIME=6/FPS.soco;
const ACT={
 especial:{f:[2],reach:1280,dmg:19},
 soco:{f:[4,5],reach:170,dmg:6,energyGain:4},
 chute:{f:[5],reach:205,dmg:10,energyGain:6},
};
const keys={},press={};let guardDummy=false,sparks=[];
function load(){const ps=[];for(const k in A){if(k==='bg'){const i=new Image();i.src=A.bg;A.bgi=i;ps.push(i.decode());continue}
 A[k].forEach(f=>{f.img=new Image();f.img.src=f.s;ps.push(f.img.decode())})}return Promise.all(ps)}
const mk=(x,dir,dummy)=>({x,dir,anim:'idle',t:0,hp:100,hit:false,dummy,rel:false,vx:0,kb:0,kbd:1,statusTime:0,statusKind:0,energy:0,cool:0,ko:0,punchLanded:false,kickQueued:false,comboKick:false,specialOrigin:x,specialTarget:x});
const P=mk(420,1,false),D=mk(860,-1,true);
const set=(f,a)=>{
 f.anim=a;f.t=0;f.hit=false;f.rel=false;
 f.punchLanded=false;f.kickQueued=false;f.comboKick=false;
};
const idx=f=>Math.floor(f.t*(FPS[f.anim]||1));
const free=f=>f.anim==='idle'||f.anim==='andar'||f.anim==='defesa'||f.anim==='carga'||f.anim==='agachado';
const jumping=f=>f.anim==='pulo'&&idx(f)>=2&&idx(f)<=6;
function beginSpecial(f,o){
 set(f,'especial');f.cool=3;f.energy=0;
 f.specialOrigin=f.x;f.specialTarget=o.x;
}
function specialMovement(f,id){
 if(id!=='oculos'&&id!=='plataforma')return;
 const bike=id==='oculos', direction=f.dir, origin=f.specialOrigin, target=f.specialTarget;
 const approach=origin+direction*Math.max(0,(target-origin)*direction-(bike?95:150));
 const progress=Math.max(0,Math.min(1,(f.t-(bike ? .34 : .22))/(bike ? .46 : .58)));
 if(f.t<=.8)f.x=origin+(approach-origin)*progress;
 else{
  const destination=bike?target+direction*110:approach-direction*36;
  const recovery=Math.min(1,(f.t-.8)/(bike ? .4 : .6));
  f.x=approach+(destination-approach)*recovery;
 }
}
function bikePassing(f,id){
 return id==='oculos'&&f.anim==='especial'&&f.t>=.72&&f.t<=1.25;
}
function hasBedStatus(f,kind){
 return f.hp>0&&f.statusTime>0&&f.statusKind===kind;
}
function bedTransition(f){
 return hasBedStatus(f,BED_APPROACH)||hasBedStatus(f,BED_LEAVING);
}
function clearStatus(f){
 f.statusTime=0;f.statusKind=0;set(f,'idle');
}
function advanceBedSequence(f,o,dt){
 if(f.statusKind===BED_SLEEPING){
  f.statusTime=Math.max(0,f.statusTime-dt);
  if(f.statusTime>0)return;
  if(!hasBedStatus(o,BED_TRAPPED)){clearStatus(f);return}
  // Step off the same bed, choosing the side with enough room at the walls.
  const preferred=f.x-f.dir*185;
  f.specialTarget=preferred>=90&&preferred<=W-90?preferred:f.x+f.dir*185;
  f.dir=f.specialTarget<f.x?1:-1;
  set(f,'andar');f.back=true;
  f.statusKind=BED_LEAVING;f.statusTime=.32;
  return;
 }
 if(f.statusKind===BED_APPROACH&&!hasBedStatus(o,BED_TRAPPED)){
  clearStatus(f);
  return;
 }
 const approaching=f.statusKind===BED_APPROACH;
 const target=approaching?o.x:f.specialTarget;
 f.t+=dt;
 f.x+=(target-f.x)*Math.min(1,dt/f.statusTime);
 f.statusTime=Math.max(0,f.statusTime-dt);
 if(f.statusTime>0)return;
 if(approaching){
  f.x=o.x;
  set(f,'idle');f.statusKind=BED_SLEEPING;f.statusTime=BED_SLEEP_DURATION;
 }else clearStatus(f);
}
function update(f,o,inp,dt,onStrike){
 f.cool=Math.max(0,(f.cool||0)-dt);
 if(f.statusTime>0&&f.hp>0){
  if(bedTransition(f)||f.statusKind===BED_SLEEPING)advanceBedSequence(f,o,dt);
  else{
   f.statusTime=Math.max(0,f.statusTime-dt);
   if(!f.statusTime)clearStatus(f);
  }
  return;
 }
 f.t+=dt;
 if(f.ko>0){f.ko-=dt;if(f.ko<=0){f.hp=100;set(f,'idle');f.x=f.dummy?860:420}}
 if(free(f)&&f.ko<=0){
  if(Math.abs(o.x-f.x)>10)f.dir=o.x>f.x?1:-1;
  if(inp.block){if(f.anim!=='defesa')set(f,'defesa')}
  else if(f.anim==='defesa'&&!f.rel){f.rel=true;f.t=5/FPS.defesa}
  if(f.anim==='defesa'&&(inp.block||idx(f)<8)){
   if(inp.block&&idx(f)>4)f.t=4/FPS.defesa; if(!inp.block&&idx(f)>=8)set(f,'idle')
  }else{
   const mv=(inp.right?1:0)-(inp.left?1:0);
   if(inp.charge&&!inp.special){
    if(f.anim!=='carga')set(f,'carga');
    f.energy=Math.min(100,f.energy+40*dt);
   }else if(inp.special&&f.energy>=100&&!f.cool){beginSpecial(f,o)}else if(inp.punch)set(f,'soco');else if(inp.kick)set(f,'chute');
   else if(inp.jump){set(f,'pulo');f.vx=mv*240}
   else if(inp.duck){if(f.anim!=='agachado')set(f,'agachado')}
   else if(mv){if(f.anim!=='andar')set(f,'andar');f.x+=mv*190*dt;f.back=mv!==f.dir}
   else if(f.anim!=='idle')set(f,'idle');
  }
 }else{
  const a=f.anim;
  const id=a==='especial'?selected[f===P?0:1]:null;
  const n=id==='oculos'?5:A[a]?A[a].length:4;
  if(id)specialMovement(f,id);
  if(a==='pulo'&&idx(f)>=2&&idx(f)<=6)f.x+=f.vx*dt;
  if(a==='dano'){f.x+=f.kbd*f.kb*dt;f.kb=Math.max(0,f.kb-700*dt)}
  if(a==='soco'&&inp.kick)f.kickQueued=true;
  if(ACT[a]&&!f.hit&&ACT[a].f.includes(idx(f))){
   const outcome=strike(f,o,a);
   if(outcome)onStrike?.(f,a,outcome);
  }
  if(a==='soco'&&f.punchLanded&&f.kickQueued&&f.t>=PUNCH_LINK_TIME){
   set(f,'chute');f.comboKick=true;
  }else if(idx(f)>=n&&f.ko<=0)set(f,'idle');
 }
 f.x=Math.max(90,Math.min(W-90,f.x));
}
function strike(a,d,kind){
 if(d.anim==='queda')return;
 const attack=ACT[kind];
 const specialId=kind==='especial'?selected[a===P?0:1]:null;
 const reach=specialId==='oculos'?180:specialId==='plataforma'?245:attack.reach;
 const distance=(d.x-a.x)*a.dir;
 if(distance<-30||distance>reach)return;
 a.hit=true;
 if(jumping(d)){sparks.push({x:d.x,y:GY-60,t:0,txt:'ESQUIVOU',c:'#ffd84a'});return}
 const blocked=d.anim==='defesa'&&!d.rel&&idx(d)>=3;
 if(blocked){d.hp=Math.max(0,d.hp-1);d.x+=a.dir*16;sparks.push({x:d.x,y:GY-190,t:0,txt:'BLOQUEOU',c:'#6cc4ff'});return 'blocked'}
 if(specialId==='camiseta'){set(d,'dano');d.statusTime=STUN_DURATION;d.statusKind=1;return 'hit'}
 if(specialId==='vinho'){
  set(d,'dano');d.dir=-a.dir;d.statusTime=BED_STUN_DURATION;d.statusKind=BED_TRAPPED;
  set(a,'andar');a.back=false;
  a.statusKind=BED_APPROACH;a.statusTime=Math.max(.24,Math.abs(d.x-a.x)/620);
  return 'hit';
 }
 const combo=kind==='chute'&&a.comboKick&&d.anim==='dano'&&!d.statusTime;
 d.hp=Math.max(0,d.hp-attack.dmg);
 if(attack.energyGain)a.energy=Math.min(100,a.energy+attack.energyGain);
 if(kind==='soco'&&d.hp>0)a.punchLanded=true;
 set(d,kind==='especial'||!d.hp?'queda':'dano');d.kb=260;d.kbd=a.dir;
 sparks.push({x:Math.max(92,Math.min(W-92,d.x)),y:GY-190,t:0,
  txt:combo?'2 GOLPES':kind==='chute'?'POW!':'PAF!',c:combo?'#ffdf62':'#ff6a3d'});
 if(d.hp<=0)d.ko=1.8;
 return combo?'combo':'hit';
}
function sprite(f){
 if(f.anim==='idle')return{fr:A.defesa[0],br:1};
 const n=A[f.anim].length;let i=Math.min(n-1,idx(f));
 if(f.anim==='andar'){i=idx(f)%n;if(f.back)i=n-1-i}
 return{fr:A[f.anim][i],br:1,i}
}
function drawF(f){
 const s=sprite(f);ctx.save();ctx.translate(f.x,GY);ctx.scale(f.dir,1);
 const br=f.anim==='idle'?1+Math.sin(performance.now()/380)*.008:1;ctx.scale(1,br);
 if(f.dummy&&'filter' in ctx)ctx.filter='hue-rotate(150deg) saturate(1.15)';
 ctx.drawImage(s.fr.img,-s.fr.ax,-s.fr.ay,s.fr.w,s.fr.h);ctx.restore();
}
