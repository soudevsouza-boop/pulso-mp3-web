'use strict';
importScripts('lame.js');
let engine;
function pcm(a){
 const result=new Int16Array(a.length);
 for(let j=0;j<a.length;j++)result[j]=Math.round(Math.max(-1,Math.min(1,a[j]))*(a[j]<0?32768:32767));
 return result
}
self.onmessage=({data:d})=>{
 try{
  if(d.start){engine=new lamejs.Mp3Encoder(d.channels,d.sampleRate,d.rate);postMessage({ready:true});return}
  if(d.flush){postMessage({buffer:engine.flush(),done:true});return}
  const left=pcm(d.left),right=d.right?pcm(d.right):null;
  postMessage({buffer:right?engine.encodeBuffer(left,right):engine.encodeBuffer(left)})
 }catch{postMessage({error:true})}
}
