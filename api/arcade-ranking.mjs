import {createHash} from 'node:crypto';
import rules from '../shared/arcade-ranking.js';
const {normalizeArcadeName,validArcadeTime}=rules;

const timesKey='{pimentas-arcade-v17}:times';
const profilesKey='{pimentas-arcade-v17}:profiles';
const limit=20;
const rememberBest=`
local prior=redis.call('ZSCORE',KEYS[1],ARGV[1])
if not prior or tonumber(ARGV[2])<tonumber(prior) then
 redis.call('ZADD',KEYS[1],ARGV[2],ARGV[1])
 redis.call('HSET',KEYS[2],ARGV[1],ARGV[3])
 return tonumber(ARGV[2])
end
return tonumber(prior)
`;
const readRanking=`
local players=redis.call('ZRANGE',KEYS[1],0,tonumber(ARGV[1])-1,'WITHSCORES')
local rows={}
for i=1,#players,2 do
 local info=redis.call('HGET',KEYS[2],players[i])
 if info then
  rows[#rows+1]={players[i],players[i+1],info}
 end
end
return rows
`;
const reply=(body,status=200,headers={})=>Response.json(body,{status,headers:{'Cache-Control':'no-store',...headers}});

async function redis(command){
 const {UPSTASH_REDIS_REST_URL:url,UPSTASH_REDIS_REST_TOKEN:token}=process.env;
 if(!url||!token)throw Error('Ranking sem banco configurado');
 const response=await fetch(url,{
  method:'POST',
  headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
  body:JSON.stringify(command),
  signal:AbortSignal.timeout(5500),
 });
 if(!response.ok)throw Error('Falha no armazenamento');
 const result=await response.json();
 if(!Object.hasOwn(result,'result'))throw Error('Comando rejeitado');
 return result.result;
}
function playerId(token){
 return createHash('sha256').update(token).digest('hex');
}

export async function GET(){
 try{
  const rows=await redis(['EVAL',readRanking,2,timesKey,profilesKey,limit]);
  return reply({entries:rows.map(([id,ms,encoded])=>({...JSON.parse(encoded),id,ms:Number(ms)}))});
 }catch{
  return reply({error:'Ranking indisponível'},503);
 }
}

export async function POST(request){
 const origin=request.headers.get('origin');
 if(origin&&origin!==new URL(request.url).origin)return reply({error:'Origem inválida'},403);
 if(!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')){
  return reply({error:'Formato inválido'},415);
 }
 if(Number(request.headers.get('content-length'))>1024)return reply({error:'Envio muito longo'},413);
 let score;
 try{
  const body=await request.text();
  if(body.length>1024)return reply({error:'Envio muito longo'},413);
  score=JSON.parse(body);
 }catch{
  return reply({error:'Envio inválido'},400);
 }
 const name=normalizeArcadeName(score?.name);
 const {token,fighter,ms}=score??{};
 if(!name||typeof token!=='string'||!/^[0-9a-f]{48}$/.test(token)||
  typeof fighter!=='string'||!/^[a-z0-9-]{1,32}$/.test(fighter)||!validArcadeTime(ms)){
  return reply({error:'Recorde inválido'},400);
 }
 const id=playerId(token);
 try{
  const best=await redis(['EVAL',rememberBest,2,timesKey,profilesKey,id,ms,JSON.stringify({name,fighter})]);
  return reply({id,bestMs:Number(best)});
 }catch{
  return reply({error:'Ranking indisponível'},503);
 }
}
