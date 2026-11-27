const fxImages={};for(const name of ['pow','pancada']){const img=new Image();img.src=name+'.webp';fxImages[name]=img}
const art={};
async function loadSpecialArt(){
 const charges=Object.keys(fighters).map(id=>id+'-charge');
 const poses=Object.keys(fighters).filter(id=>id!=='boxe').flatMap(id=>[0,1,2].map(n=>id+'-sp'+n));
 const props='train bike beer cola bread waiter0 waiter1 waiter2 lula0 lula1'.split(' ');
 await Promise.all([...charges,...poses,...props].map(async id=>{
  const img=new Image();
  img.src=id+'.webp';
  await img.decode();
  art[id]=img;
 }));
}
function drawCharge(f,id){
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
 paint(id+'-charge',f.x,GY,260+pulse*3,f.dir);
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
function paint(id,x,y,height,dir=1,angle=0){const im=art[id];if(!im)return;const w=im.width*height/im.height;ctx.save();ctx.translate(x,y);ctx.scale(dir,1);ctx.rotate(angle);ctx.drawImage(im,-w/2,-height,w,height);ctx.restore()}
function drawSignature(f,id){
 if(id==='boxe'){paint('boxe-charge',f.x,GY,260,f.dir);return true}
 if(!art[id+'-sp0'])return false;const t=Math.min(1,f.t/1.6),step=t<.26?0:t<.64?1:2;const hop=id==='palmeiras'?Math.sin(t*Math.PI):0;let height=280;if(id==='shorts'&&step<2||id==='palmeiras')height=step===1?205:220;if(id==='oculos'&&step===1)height=320;paint(id+'-sp'+step,f.x-hop*90*f.dir,GY-hop*145,height,f.dir);return true}
function drawEffects(f,d,i){if(f.statusTime>0){ctx.save();ctx.fillStyle='#ffdb70';ctx.font='bold italic 25px sans-serif';ctx.textAlign='center';ctx.fillText((f.statusKind===2?'Z z z':'✦ ✧ ✦')+'  '+Math.ceil(f.statusTime),f.x,GY-290);ctx.restore()}
 if(f.anim!=='especial')return;const id=selected[i],t=Math.min(1,f.t/1.6),dir=f.dir,flight=Math.max(0,Math.min(1,(t-.48)/.37)),x=f.x+(d.x-f.x)*flight;
 if(id==='boxe'){
  const hit=Math.max(0,Math.min(1,(t-.12)/.36));
  const from=f.x-dir*130;
  const target=d.x-dir*76;
  const cameoX=from+(target-from)*hit;
  const fadeIn=Math.min(1,t*7),fadeOut=Math.min(1,(1-t)*7);
  ctx.save();
  ctx.globalAlpha=fadeIn*fadeOut;
  paint(t<.47?'lula0':'lula1',cameoX,GY,t<.47?365:285,dir);
  ctx.restore();
 }
 if(id==='palmeiras'){const tx=dir===1?-520+2300*t:1800-2300*t;paint('train',tx,GY-4,195,dir)}
 if(id==='oculos'&&t>.24){for(let n=0;n<5;n++)paint('bike',f.x+dir*((t-.24)*2050-104*n),GY-3,100,dir)}
 if((id==='celular'||id==='faixa')&&flight>0&&flight<1)paint(id==='celular'?'bread':'cola',x,GY-145-105*Math.sin(flight*Math.PI),id==='celular'?80:108,dir,flight*.65);
 if(id==='shorts'&&t>.15){const n=t<.4?0:t<.78?1:2;paint('plataforma-sp'+n,d.x-dir*120,GY,275,dir)}
 if(id==='opeth'){const a=t<.5?Math.min(1,t*2):Math.max(0,1-(t-.5)*3.5);const pos=f.x+dir*72+(d.x-f.x-dir*72)*a;paint(t>.78?'waiter2':'waiter'+(Math.floor(t*16)%2),pos,GY,265,t<.5?dir:-dir);if(t>.65&&t<.8)paint('beer',pos-dir*56,GY-180,42,dir)}
}
