// MQTT 3.1.1 over secure WebSocket, QoS 0. Each socket subscribes to its room.
const encoder=new TextEncoder(), decoder=new TextDecoder();
function mqttString(text){const bytes=encoder.encode(text);return [bytes.length>>8,bytes.length&255,...bytes]}
function packet(type,body){let n=body.length,len=[];do{let digit=n%128;n=Math.floor(n/128);len.push(digit|(n?128:0))}while(n);return Uint8Array.from([type,...len,...body])}
function roomSocket(url,topic,id,onReady,onData,onClose){
 const ws=new WebSocket(url,'mqtt');ws.binaryType='arraybuffer';let ping,buffer=new Uint8Array();
 ws.onopen=()=>ws.send(packet(16,[...mqttString('MQTT'),4,2,0,40,...mqttString(id)]));
 ws.onmessage=e=>{let chunk=new Uint8Array(e.data);buffer=new Uint8Array([...buffer,...chunk]);let i=0;
 while(i+2<=buffer.length){let start=i,type=buffer[i++]>>4,n=0,scale=1,digit;do{if(i>=buffer.length){buffer=buffer.slice(start);return}digit=buffer[i++];n+=(digit&127)*scale;scale*=128}while(digit&128);
 if(i+n>buffer.length){buffer=buffer.slice(start);return}let body=buffer.subarray(i,i+n);i+=n;
 if(type===2){if(body[1])return ws.close();ws.send(packet(130,[0,1,...mqttString(topic),0]))}
 if(type===9){if(body[2]===128)return ws.close();ping=setInterval(()=>{if(ws.readyState===1)ws.send(packet(192,[]))},15000);onReady()}
 if(type===3){let off=2+256*body[0]+body[1];if(off<=body.length&&body.length-off<16000)onData(body.slice(off))}
 }buffer=buffer.slice(i)};
 ws.onclose=()=>{clearInterval(ping);onClose()};return {send(bytes){if(ws.readyState===1&&ws.bufferedAmount<100000)ws.send(packet(48,[...mqttString(topic),...bytes]))},close(){clearInterval(ping);ws.close()}}
}
