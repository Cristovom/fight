const fxImages={};for(const name of ['pow','pancada']){const img=new Image();img.src='assets/ui/'+name+'.webp';fxImages[name]=img}
const art={};
async function loadSpecialArt(){
 const stuns=Object.keys(fighters).flatMap(id=>[0,1,2].map(frame=>id+'-stun'+frame));
 const charges=Object.keys(fighters).map(id=>id+'-charge');
 const poses=Object.keys(fighters).filter(id=>id!=='boxe').flatMap(id=>[0,1,2].map(n=>id+'-sp'+n));
 const props='train bike beer cola bread waiter0 waiter1 waiter2 lula0 lula1'.split(' ');
 await Promise.all([...charges,...poses,...props,...stuns].map(async id=>{
  const img=new Image();
  const folder=props.includes(id)?'effects':'fighters';
  img.src='assets/'+folder+'/'+id+'.webp';
  await img.decode();
  art[id]=img;
 }));
}
function drawFightCue(ctx,text,x,y){
 ctx.save();
 ctx.font='bold 19px sans-serif';
 ctx.textAlign='center';
 const width=ctx.measureText(text).width+22;
 const center=Math.min(W-width/2-4,Math.max(width/2+4,x));
 ctx.fillStyle='#21172c';
 ctx.fillRect(center-width/2,y-22,width,29);
 ctx.fillStyle='#ffe19a';
 ctx.fillText(text,center,y);
 ctx.restore();
}
function drawCharge(ctx,f,id){
 if(reducedVisuals){
  paint(ctx,id+'-charge',f.x,GY,260,f.dir);
  drawFightCue(ctx,'CARREGANDO',f.x,GY-280);
  return;
 }
 const pulse=.5+.5*Math.sin(f.t*12);
 const center=GY-129;
 ctx.save();
 const glow=ctx.createRadialGradient(f.x,center,10,f.x,center,85+pulse*20);
 glow.addColorStop(0,'rgba(253,176,255,.55)');
 glow.addColorStop(.5,'rgba(199,76,255,.29)');
 glow.addColorStop(1,'rgba(122,31,255,0)');
 ctx.fillStyle=glow;
 ctx.fillRect(f.x-110,center-110,220,220);
 ctx.restore();
 paint(ctx,id+'-charge',f.x,GY,260+pulse*3,f.dir);
 ctx.save();
 ctx.fillStyle=f.energy>=100?'#ffe095':'#f6c7ff';
 for(let i=0;i<5;i++){
  const t=(f.t*1.3+i/5)%1;
  const x=f.x+Math.cos(i*2.4+t*3.4)*64*(1-t*.4);
  const y=GY-45-t*185;
  ctx.globalAlpha=Math.sin(t*Math.PI)*.9;
  ctx.fillRect(x,y,3+i%2,6);
 }
 ctx.restore();
}
function paint(ctx,id,x,y,height,dir=1,angle=0){const im=art[id];if(!im)return;const w=im.width*height/im.height;ctx.save();ctx.translate(x,y);ctx.scale(dir,1);ctx.rotate(angle);ctx.drawImage(im,-w/2,-height,w,height);ctx.restore()}
function drawSignature(ctx,f,id){
 if(id==='boxe'){paint(ctx,'boxe-charge',f.x,GY,260,f.dir);return true}
 if(!art[id+'-sp0'])return false;const t=Math.min(1,f.t/1.6),step=t<.26?0:t<.64?1:2;const hop=id==='palmeiras'&&!reducedVisuals?Math.sin(t*Math.PI):0;let height=280;if(id==='shorts'&&step<2||id==='palmeiras')height=step===1?205:220;if(id==='oculos'&&step===1)height=320;paint(ctx,id+'-sp'+step,f.x-hop*90*f.dir,GY-hop*145,height,f.dir);return true}
const stunFrames=[0,1,2,1];
function drawStunned(ctx,f,id){
 if(reducedVisuals){
  paint(ctx,id+'-stun0',f.x,GY,285,f.dir);
  return;
 }
 const elapsed=STUN_DURATION-f.statusTime;
 const frame=stunFrames[Math.floor(Math.max(0,elapsed)*7)%stunFrames.length];
 const sway=Math.sin(elapsed*Math.PI*3.5)*4;
 paint(ctx,id+'-stun'+frame,f.x+sway,GY,frame===1?266:285,f.dir,sway*.003);
}

function drawCondition(ctx,f){
 if(f.statusTime<=0||f.hp<=0)return;
 if(reducedVisuals){
  const label=f.statusKind===2?'SONO':'ATORDOADO';
  drawFightCue(ctx,label+' '+Math.ceil(f.statusTime),f.x,GY-312);
  return;
 }
 ctx.save();
 ctx.fillStyle='#ffdb70';
 ctx.strokeStyle='#321f3d';
 ctx.lineWidth=3;
 ctx.font='bold italic 25px sans-serif';
 ctx.textAlign='center';
 const timeLeft=Math.ceil(f.statusTime);
 if(f.statusKind===2){
  ctx.strokeText('Z z z   '+timeLeft,f.x,GY-290);
  ctx.fillText('Z z z   '+timeLeft,f.x,GY-290);
 }else{
  const spin=(STUN_DURATION-f.statusTime)*7;
  for(let i=0;i<3;i++){
   const angle=spin+i*2*Math.PI/3;
   const x=f.x+Math.cos(angle)*34;
   const y=GY-307+Math.sin(angle)*10;
   ctx.strokeText('✦',x,y);
   ctx.fillText('✦',x,y);
  }
  ctx.font='bold 14px sans-serif';
  ctx.strokeText(timeLeft,f.x,GY-332);
  ctx.fillText(timeLeft,f.x,GY-332);
 }
 ctx.restore();
}

function passThrough(progress,impact,entry,exit){
 return progress<.5
  ? entry+(impact-entry)*progress*2
  : impact+(exit-impact)*(progress-.5)*2;
}

function drawEffects(ctx,f,d,id){
 drawCondition(ctx,f);
 if(f.anim!=='especial')return;
 if(reducedVisuals){
  drawFightCue(ctx,'ESPECIAL',f.x,GY-340);
  return;
 }
 const t=Math.min(1,f.t/1.6),dir=f.dir;
 const flight=Math.max(0,Math.min(1,(t-.48)/.37)),x=f.x+(d.x-f.x)*flight;
 if(id==='boxe'){
  const hit=Math.max(0,Math.min(1,(t-.12)/.36));
  const from=f.x-dir*130;
  const target=d.x-dir*76;
  const cameoX=from+(target-from)*hit;
  const fadeIn=Math.min(1,t*7),fadeOut=Math.min(1,(1-t)*7);
  ctx.save();
  ctx.globalAlpha=fadeIn*fadeOut;
  paint(ctx,t<.47?'lula0':'lula1',cameoX,GY,t<.47?365:285,dir);
  ctx.restore();
 }
 if(id==='palmeiras'){
  const height=345;
  const halfWidth=art.train.width*height/art.train.height*.5;
  const entry=dir===1?-halfWidth:W+halfWidth;
  const exit=dir===1?W+halfWidth:-halfWidth;
  const impact=d.x-dir*halfWidth*.86;
  paint(ctx,'train',passThrough(t,impact,entry,exit),GY-4,height,dir);
 }
 if(id==='oculos'){
  const height=188;
  const halfWidth=art.bike.width*height/art.bike.height*.5;
  const entry=Math.min(W+halfWidth,Math.max(-halfWidth,f.x-dir*halfWidth));
  const exit=dir===1?W+halfWidth:-halfWidth;
  for(let n=0;n<5;n++){
   const progress=(t-.19-n*.072)/.62;
   if(progress<=0||progress>=1)continue;
   ctx.save();
   ctx.globalAlpha=Math.min(1,progress*9,(1-progress)*12,(1-t)*14);
   const bikeX=passThrough(progress,d.x-dir*halfWidth*.85,entry,exit);
   paint(ctx,'bike',bikeX,GY-3,height,dir,Math.sin(progress*Math.PI)*-.1);
   ctx.restore();
  }
 }
 if((id==='celular'||id==='faixa')&&flight>0&&flight<1)
  paint(ctx,id==='celular'?'bread':'cola',x,GY-145-105*Math.sin(flight*Math.PI),id==='celular'?80:108,dir,flight*.65);
 if(id==='shorts'&&t>.15){
  const n=t<.4?0:t<.78?1:2;
  paint(ctx,'plataforma-sp'+n,d.x-dir*120,GY,275,dir);
 }
 if(id==='opeth'){
  const distance=Math.max(0,Math.abs(d.x-f.x)-34);
  const run=Math.min(1,t*2);
  const returnRun=Math.min(1,(t-.5)*3.5);
  const servingSpot=f.x+dir*106;
  const impactSpot=f.x+dir*distance;
  const position=t<.5
   ? f.x-dir*170+(impactSpot-f.x+dir*170)*run
   : impactSpot+(servingSpot-impactSpot)*returnRun;
  ctx.save();
  ctx.globalAlpha=Math.min(1,t*12,(1-t)*12);
  paint(ctx,t>.78?'waiter2':'waiter'+Math.floor(t*18)%2,position,GY,340,t<.5?dir:-dir);
  ctx.restore();
 }
}
