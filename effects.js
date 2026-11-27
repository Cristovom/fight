const fxImages={};for(const name of ['pow','pancada']){const img=new Image();img.src=name+'.webp';fxImages[name]=img}
const art={};
async function loadSpecialArt(){const ids=Object.keys(fighters).filter(id=>id!=='boxe').flatMap(id=>[0,1,2].map(n=>id+'-sp'+n));await Promise.all([...ids,...'train bike beer cola bread whip waiter0 waiter1 waiter2'.split(' ')].map(async id=>{let img=new Image();img.src=id+'.webp';await img.decode();art[id]=img}))}
function paint(id,x,y,height,dir=1,angle=0){const im=art[id];if(!im)return;const w=im.width*height/im.height;ctx.save();ctx.translate(x,y);ctx.scale(dir,1);ctx.rotate(angle);ctx.drawImage(im,-w/2,-height,w,height);ctx.restore()}
function drawSignature(f,id){if(!art[id+'-sp0'])return false;const t=Math.min(1,f.t/1.6),step=t<.26?0:t<.64?1:2;const hop=id==='palmeiras'?Math.sin(t*Math.PI):0;let height=280;if(id==='shorts'&&step<2||id==='palmeiras')height=step===1?205:220;if(id==='oculos'&&step===1)height=320;paint(id+'-sp'+step,f.x-hop*90*f.dir,GY-hop*145,height,f.dir);return true}
function drawEffects(f,d,i){if(f.statusTime>0){ctx.save();ctx.fillStyle='#ffdb70';ctx.font='bold italic 25px sans-serif';ctx.textAlign='center';ctx.fillText((f.statusKind===2?'Z z z':'✦ ✧ ✦')+'  '+Math.ceil(f.statusTime),f.x,GY-290);ctx.restore()}
 if(f.anim!=='especial')return;const id=selected[i],t=Math.min(1,f.t/1.6),dir=f.dir,flight=Math.max(0,Math.min(1,(t-.48)/.37)),x=f.x+(d.x-f.x)*flight;
 if(id==='palmeiras'){const tx=dir===1?-520+2300*t:1800-2300*t;paint('train',tx,GY-4,195,dir)}
 if(id==='oculos'&&t>.24){for(let n=0;n<5;n++)paint('bike',f.x+dir*((t-.24)*2050-104*n),GY-3,100,dir)}
 if((id==='celular'||id==='faixa')&&flight>0&&flight<1)paint(id==='celular'?'bread':'cola',x,GY-145-105*Math.sin(flight*Math.PI),id==='celular'?80:108,dir,flight*.65);
 if(id==='shorts'&&t>.15){const n=t<.4?0:t<.78?1:2;paint('plataforma-sp'+n,d.x-dir*120,GY,275,dir)}
 if(id==='opeth'){const a=t<.5?Math.min(1,t*2):Math.max(0,1-(t-.5)*3.5);const pos=f.x+dir*72+(d.x-f.x-dir*72)*a;paint(t>.78?'waiter2':'waiter'+(Math.floor(t*16)%2),pos,GY,265,t<.5?dir:-dir);if(t>.65&&t<.8)paint('beer',pos-dir*56,GY-180,42,dir)}
}
