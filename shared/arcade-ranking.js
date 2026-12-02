(function(){
 function normalizeArcadeName(value){
  if(typeof value!=='string')return '';
  const name=value.normalize('NFC').trim().replace(/ +/g,' ');
  return /^[\p{L}\p{M}\p{N} _.-]{2,24}$/u.test(name)&&/[\p{L}\p{N}]/u.test(name)?name:'';
 }
 function validArcadeTime(ms){
  return Number.isSafeInteger(ms)&&ms>=1000&&ms<=86400000;
 }
 const rules={normalizeArcadeName,validArcadeTime};
 if(typeof module==='object')module.exports=rules;
 else window.arcadeRankingRules=rules;
})();
