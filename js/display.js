const motionQuery=matchMedia('(prefers-reduced-motion: reduce)');
let reducedVisuals=false, changingFullscreen=false;
const fullscreenButtons=[el('fullscreenBtn'),el('fullscreenSetting')];
const displayRoot=document.documentElement;
const displayHint=el('fullscreenHint');

function applyVisualEffects(){
 reducedVisuals=settings.visualEffects==='reduced'||(settings.visualEffects==='system'&&motionQuery.matches);
 displayRoot.classList.toggle('reduced-visuals',reducedVisuals);
 if(!el('match').hidden&&backgrounds[arena])render(0);
}
el('visualEffects').value=settings.visualEffects;
el('visualEffects').onchange=event=>{
 settings.visualEffects=event.target.value;
 savePreferences();
 applyVisualEffects();
};
motionQuery.addEventListener('change',applyVisualEffects);
applyVisualEffects();

function syncFullscreen(){
 const native=Boolean(document.fullscreenElement);
 const expanded=displayRoot.classList.contains('expanded-game');
 for(const button of fullscreenButtons){
  button.textContent=native?'Sair da tela cheia':expanded?'Sair do modo ampliado':'Tela cheia';
  button.setAttribute('aria-pressed',String(native||expanded));
 }
 displayHint.textContent=expanded?'Modo ampliado na janela.':'Atalho no teclado: F.';
}
async function toggleFullscreen(){
 if(changingFullscreen)return;
 if(displayRoot.classList.contains('expanded-game')){
  displayRoot.classList.remove('expanded-game');
  syncFullscreen();
  return;
 }
 changingFullscreen=true;
 try{
  if(document.fullscreenElement)await document.exitFullscreen();
  else if(document.fullscreenEnabled&&navigator.userActivation?.isActive!==false)await displayRoot.requestFullscreen();
  else displayRoot.classList.add('expanded-game');
 }catch{
  if(!document.fullscreenElement)displayRoot.classList.add('expanded-game');
 }finally{
  changingFullscreen=false;
  syncFullscreen();
 }
}
for(const button of fullscreenButtons)button.onclick=toggleFullscreen;
document.addEventListener('fullscreenchange',syncFullscreen);
addEventListener('keydown',event=>{
 if(event.code!=='KeyF'||event.defaultPrevented||event.repeat||event.ctrlKey||event.altKey||event.metaKey)return;
 if(event.target.closest?.('input, select, textarea, [contenteditable]'))return;
 event.preventDefault();
 toggleFullscreen();
});
syncFullscreen();
