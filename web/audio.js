'use strict';
(()=>{
const demo=$('demo'),player=$('player'),sample={id:'demo',name:'Horizonte',note:'Pulso Original',fav:false,created:0};
let track=sample,src=demo,liveUrl='',speed=1,repeating=false,filter='all',items=[sample],pendingSeek=null;
// The queue contains references to local entries, never a second copy of a Blob.
let playOrder=null,displayed=60;
const playingList=()=>playOrder?.includes(track)?playOrder:items;
function dailySelection(date=new Date()){
 const seed=date.getFullYear()*512+date.getMonth()*32+date.getDate();
 const keys=new Set(),choices=[];
 for(const song of items){
  if(song===sample)continue;
  const key=song.name.trim().toLowerCase()+'|'+song.blob.size;
  if(keys.has(key))continue;
  keys.add(key);
  let n=seed;for(const c of song.id)n=Math.imul(n^c.charCodeAt(0),16777619);
  n=Math.imul(n^(n>>>16),0x45d9f3b);
  choices.push({song,score:(n>>>0)/4294967296+(song.fav?.22:0)})
 }
 return choices.sort((a,b)=>b.score-a.score).slice(0,20).map(x=>x.song)
}
function nextSong(song){
 const order=playingList().filter(t=>t!==song);
 order.splice(order.indexOf(track)+1,0,song);
 playOrder=order;drawControls();renderLibrary();tell('A seguir · '+song.name)
}
function adjustFuture(song,action){
 const order=playingList().slice(),pos=order.indexOf(song),cursor=order.indexOf(track);
 if(pos<=cursor)return;
 if(!action)order.splice(pos,1);
 else if(pos+action>cursor&&pos+action<order.length){
  [order[pos],order[pos+action]]=[order[pos+action],order[pos]]
 }
 playOrder=order;drawControls();renderLibrary()
}
function openUpcoming(){
 displayed=60;filter='upcoming';library(true);
 if(innerWidth<=800)$('collection').scrollIntoView({block:'center'})
}
$('webQueue').onclick=$('openQueue').onclick=openUpcoming;
$('daily').onclick=()=>{
 const songs=dailySelection();
 if(!songs.length){tell('Adicione uma faixa à biblioteca para ouvir seu mix.');return}
 displayed=60;filter='daily';playOrder=songs;
 selectSong(songs[0]);drawControls();renderLibrary()
};
function jump(by){
 if(src===demo)seekDemo((pendingSeek??demo.currentTime)+by);
 else if(Number.isFinite(src.duration)){src.currentTime=Math.min(src.duration,Math.max(0,src.currentTime+by));times()}
}
$('rewindSong').onclick=()=>jump(-10);
$('forwardSong').onclick=()=>jump(10);
// Only connect Web Audio after an explicit request. The player also works without it.
const spectrum=$('webSpectrum'),specCtx=spectrum.getContext('2d');
let audioContext,analyser,frequencies,spectrumFrame,visibleMeter=true,lastDraw=0;
const meterPref=matchMedia('(prefers-reduced-motion: reduce)');
function tickSpectrum(now){
 spectrumFrame=0;
 if(spectrum.hidden||!analyser||document.hidden||!visibleMeter)return;
 if(now-lastDraw>=41||src.paused){
  lastDraw=now;analyser.getByteFrequencyData(frequencies);
  specCtx.clearRect(0,0,512,62);
  for(let i=0;i<40;i++){
   const start=Math.floor(2**(i*8/40)),end=Math.floor(2**((i+1)*8/40));
   let level=frequencies[start];
   for(let j=start+1;j<end;j++)level=Math.max(level,frequencies[j]);
   specCtx.fillStyle='#c1fc42';
   for(let k=0;k<=Math.floor(9*level/255);k++){
    specCtx.globalAlpha=.34+k*.07;specCtx.fillRect(3+i*12.8,57-k*6,8,4)
   }
  }
 }
 if(!src.paused&&!meterPref.matches&&!document.documentElement.hasAttribute('data-still'))spectrumFrame=requestAnimationFrame(tickSpectrum)
}
function refreshSpectrum(){cancelAnimationFrame(spectrumFrame);if(!spectrum.hidden)spectrumFrame=requestAnimationFrame(tickSpectrum)}
$('visualize').onclick=async()=>{
 try{
  if(!audioContext){
   const T=window.AudioContext||window.webkitAudioContext;
   if(!T||!specCtx)throw Error();
   audioContext=new T();analyser=audioContext.createAnalyser();analyser.fftSize=512;
   frequencies=new Uint8Array(analyser.frequencyBinCount);
   analyser.connect(audioContext.destination);
   for(const audio of [demo,player])audioContext.createMediaElementSource(audio).connect(analyser)
  }
  if(audioContext.state!=='running')await audioContext.resume();
  spectrum.hidden=!spectrum.hidden;mark($('visualize'),!spectrum.hidden);refreshSpectrum()
 }catch{tell('Visualizador indisponível neste navegador.')}
};
for(const el of [demo,player]){
 el.addEventListener('playing',refreshSpectrum);el.addEventListener('pause',refreshSpectrum)
}
if('IntersectionObserver' in window)new IntersectionObserver(([e])=>{visibleMeter=e.isIntersecting;refreshSpectrum()}).observe(spectrum);
document.addEventListener('visibilitychange',refreshSpectrum);
$('motionSwitch').addEventListener('click',refreshSpectrum);

function safePlay(){
 if(audioContext&&audioContext.state!=='running')audioContext.resume().catch(()=>{});
 (src===demo?player:demo).pause();
 src.play().catch(e=>{if(e.name!=='AbortError')tell('Não foi possível tocar. Escolha um formato aceito pelo navegador.')})
}
const waveform=$('wave').querySelector('canvas'),context=waveform.getContext('2d');
function draw(){
 const ratio=Math.min(window.devicePixelRatio||1,2),w=waveform.clientWidth,h=waveform.clientHeight;
 if(!w||!h||!context)return;
 if(waveform.width!==Math.round(w*ratio)||waveform.height!==Math.round(h*ratio)){
  waveform.width=Math.round(w*ratio);waveform.height=Math.round(h*ratio)
 }
 context.setTransform(ratio,0,0,ratio,0,0);context.clearRect(0,0,w,h);
 const bars=Math.floor(w/4),offset=+($('demoSeek').value)/48;
 context.lineWidth=2.15;context.lineCap='round';
 for(let i=0;i<bars;i++){
  const level=peaks[Math.floor(i*peaks.length/bars)]/100,x=(i+.5)*w/bars,amp=1.3+level*h*.414;
  context.strokeStyle=i/bars<offset?'#c1fc42':offset>0?'#787d75':'rgba(194,252,66,'+(.48+.5*level)+')';
  context.beginPath();context.moveTo(x,h/2-amp);context.lineTo(x,h/2+amp);context.stroke()
 }
}
window.addEventListener('resize',draw);
function times(){
 const t=pendingSeek??demo.currentTime;
 $('demoClock').textContent=stamp(t);$('demoSeek').value=t;draw();
 const total=Number.isFinite(src.duration)?src.duration:src===demo?48:0;
 $('seek').max=total||1;$('seek').disabled=!total;
 $('seek').value=src===demo?t:src.currentTime;
 $('seek').style.setProperty('--played', (total?100*$('seek').value/total:0)+'%');
 $('clock').textContent=stamp(+$('seek').value);$('duration').textContent=stamp(total)
}
function drawControls(){
 const active=!src.paused&&!src.ended;
 $('play').innerHTML=icon(active?'pause':'play');$('play').setAttribute('aria-label',active?'Pausar':'Reproduzir');
 $('playDemo').innerHTML=icon(demo.paused?'play':'pause');$('playDemo').setAttribute('aria-label',demo.paused?'Ouvir Horizonte':'Pausar Horizonte');
 $('vinyl').classList.toggle('spinning',active);
 $('track').textContent=track.name;$('track').title=track.name;$('artist').textContent=track.note;
 $('center').classList.toggle('own',track!==sample);
 mark($('like'),track.fav);$('like').setAttribute('aria-label',track.fav?'Retirar das favoritas':'Favoritar faixa');
 $('prev').disabled=$('next').disabled=playingList().length<=1;
 mark($('loop'),repeating);times()
}
function selectSong(song,autoplay=true){
 if(!items.includes(song))return;
 if(playOrder&&!playOrder.includes(song))playOrder=null;
 if(song!==track){
  src.pause();src.loop=false;
  track=song;src=song===sample?demo:player;
  if(liveUrl){player.removeAttribute('src');player.load();URL.revokeObjectURL(liveUrl);liveUrl=''}
  if(song!==sample){liveUrl=URL.createObjectURL(song.blob);player.preload='metadata';player.src=liveUrl}
  src.playbackRate=speed;src.loop=repeating;
  drawControls();renderLibrary()
 }
 if(autoplay)safePlay()
}
function step(delta){const queue=playingList();if(queue.length>1)selectSong(queue[(queue.indexOf(track)+delta+queue.length)%queue.length])}
for(const audio of [demo,player]){
 for(const event of ['play','pause','loadedmetadata','durationchange'])audio.addEventListener(event,drawControls);
 audio.addEventListener('timeupdate',times);
 audio.addEventListener('ended',()=>{drawControls();const q=playingList();if(audio===src&&(playOrder||audio===player)&&q.indexOf(track)<q.length-1)step(1)});
 audio.addEventListener('error',()=>{if(audio.getAttribute('src'))tell('Formato não reconhecido. Tente outro arquivo de áudio.')})
}
demo.addEventListener('loadedmetadata',()=>{if(pendingSeek!==null){demo.currentTime=pendingSeek;pendingSeek=null;times()}});
function seekDemo(value){
 const t=Math.min(48,Math.max(0,value));
 if(!demo.readyState){pendingSeek=t;demo.preload='metadata';demo.load()}else demo.currentTime=t;
 times()
}
$('demoSeek').oninput=e=>seekDemo(+e.target.value);
$('back10').onclick=()=>seekDemo((pendingSeek??demo.currentTime)-10);
$('forward10').onclick=()=>seekDemo((pendingSeek??demo.currentTime)+10);
$('playDemo').onclick=()=>{if(!demo.paused)demo.pause();else selectSong(sample)};
$('seek').oninput=e=>{if(src===demo)seekDemo(+e.target.value);else src.currentTime=+e.target.value};
$('play').onclick=()=>src.paused?safePlay():src.pause();
$('next').onclick=()=>step(1);$('prev').onclick=()=>step(-1);
$('loop').onclick=()=>{repeating=!repeating;src.loop=repeating;mark($('loop'),repeating)};
$('speed').onclick=()=>{
 const values=[.5,.75,1,1.25,1.5,1.75,2];
 speed=values[(values.indexOf(speed)+1)%values.length];src.playbackRate=speed;
 $('speed').textContent=String(speed).replace('.',',')+'×'
};
drawControls();

let db,stored=false;
function storageWarning(){$('localInfo').textContent='Não foi possível salvar no navegador. Guarde os MP3 antes de fechar esta aba.'}
function transaction(mode,storeFn){
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('tracks',mode),req=storeFn(tx.objectStore('tracks'));
  tx.oncomplete=()=>resolve(req.result);tx.onabort=tx.onerror=()=>reject(Error('storage'))
 })
}
async function startLibrary(){
 try{
  db=await new Promise((resolve,reject)=>{
   const req=indexedDB.open('pulsomp3-web',1);
   req.onupgradeneeded=()=>req.result.createObjectStore('tracks',{keyPath:'id'});
   req.onsuccess=()=>resolve(req.result);req.onerror=req.onblocked=()=>reject(Error('db'))
  });
  const old=await transaction('readonly',s=>s.getAll());stored=true;
  const saved=old.find(v=>v.id==='demo');if(saved)sample.fav=!!saved.fav;
  const existing=new Set(items.map(x=>x.id));
  for(const song of old){
   if(song.audioBytes instanceof ArrayBuffer){
    song.blob=new Blob([song.audioBytes],{type:song.audioType||'audio/mpeg'});
    delete song.audioBytes;delete song.audioType
   }
  }
  items.push(...old.filter(t=>!existing.has(t.id)&&t.blob instanceof Blob&&typeof t.name==='string').sort((a,b)=>b.created-a.created));
  drawControls();renderLibrary()
 }catch{storageWarning()}
}
const ready=startLibrary();
async function keep(song,remove=false){
 await ready;
 if(!stored){storageWarning();return}
 try{await transaction('readwrite',s=>remove?s.delete(song.id):s.put(song))}
 catch(error){
  // Some WebKit stores reject Files and Blobs but can persist their bytes.
  if(remove||!song.converted||!song.blob||song.blob.size>maxBytes||error.name==='QuotaExceededError'){storageWarning();return}
  try{
   const audioBytes=await song.blob.arrayBuffer();
   if(!items.includes(song))return;
   const {blob,...info}=song;
   await transaction('readwrite',s=>s.put({...info,audioBytes,audioType:blob.type}))
  }catch{storageWarning()}
 }
}
function toggleFav(song){song.fav=!song.fav;keep(song);drawControls();renderLibrary()}
$('like').onclick=()=>toggleFav(track);
function library(open){
 $('collection').hidden=!open;$('encodePane').hidden=open;mark($('toLibrary'),open);mark($('toLink'),!open&&mode==='link');mark($('toConvert'),!open&&mode==='local');
 if(open)renderLibrary()
}
$('toLibrary').onclick=()=>library(true);
all('[data-filter]').forEach(btn=>btn.onclick=()=>{filter=btn.dataset.filter;displayed=60;renderLibrary()});
function button(label,svg,action){
 const b=document.createElement('button');b.setAttribute('aria-label',label);b.title=label;
 b.innerHTML=icon(svg);b.onclick=action;return b
}
function saveSong(song){
 const anchor=document.createElement('a'),url=URL.createObjectURL(song.blob);
 anchor.href=url;anchor.download=song.filename;document.body.append(anchor);anchor.click();anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)
}
function removeSong(song){
 if(!confirm('Remover “'+song.name+'” da biblioteca deste navegador? Arquivos já baixados serão mantidos.'))return;
 if(song===track)selectSong(sample,false);
 items=items.filter(t=>t!==song);if(playOrder)playOrder=playOrder.filter(t=>t!==song);
 if(song===lastResult){discardResult();controls();feedback(defaultTip)}
 keep(song,true);showLinked();renderLibrary();drawControls()
}
function renderLibrary(){
 if($('collection').hidden)return;
 all('[data-filter]').forEach(btn=>mark(btn,btn.dataset.filter===filter));
 const list=$('songs');list.replaceChildren();
 const queue=playingList();
 const upcoming=filter==='upcoming';
 mark($('openQueue'),upcoming);mark($('daily'),filter==='daily');
 const shown=upcoming?queue.slice(queue.indexOf(track)+1):filter==='daily'?dailySelection():items.filter(s=>filter==='all'||(filter==='fav'?s.fav:s.converted));
 for(const [idx,song] of shown.slice(0,displayed).entries()){
  const row=document.createElement('div');row.className='song line';
  const select=button('Ouvir '+song.name,'play',()=>{if(!upcoming)playOrder=shown.slice();selectSong(song);drawControls();renderLibrary();if(innerWidth<=800)document.querySelector('.listen').scrollIntoView({block:'center'})});
  if(song===track)select.className='active';
  const label=document.createElement('div');label.className='stack';
  const name=document.createElement('b'),note=document.createElement('small');name.textContent=song.name;note.textContent=song.note;
  label.append(name,note);select.append(label);row.append(select);
  if(upcoming){
   const actions=document.createElement('div');actions.className='futureActions';
   for(const [delta,name,symbol] of [[-1,'Subir','↑'],[1,'Descer','↓'],[0,'Retirar da fila','×']]){
    const b=button(name+' · '+song.name,'next',()=>adjustFuture(song,delta));b.textContent=symbol;
    b.disabled=(delta===-1&&!idx)||(delta===1&&idx===shown.length-1);
    actions.append(b)
   }
   row.append(actions);list.append(row);continue
  }
  if(song!==track){
   const next=button('Tocar em seguida · '+song.name,'next',()=>nextSong(song));
   if(queue[queue.indexOf(track)+1]===song)next.className='nextInLine';
   row.append(next)
  }
  const favorite=button((song.fav?'Desfavoritar ':'Favoritar ')+song.name,'heart',()=>toggleFav(song));
  mark(favorite,song.fav);row.append(favorite);
  if(song.converted)row.append(button('Salvar '+song.name,'down',()=>saveSong(song)));
  if(song!==sample)row.append(button('Remover '+song.name,'x',()=>removeSong(song)));
  list.append(row)
 }
 if(shown.length>displayed){
  const more=document.createElement('button');more.className='btn moreRows';more.textContent='Mostrar mais';
  more.onclick=()=>{displayed+=60;renderLibrary()};list.append(more)
 }
 if(!shown.length){const p=document.createElement('p');p.className='hint';p.textContent=upcoming?'A fila está vazia. Em Todas, escolha uma faixa para tocar em seguida.':filter==='daily'?'Adicione uma faixa para montar seu mix.':filter==='fav'?'Use o coração para guardar suas favoritas aqui.':'Os arquivos convertidos aparecem aqui.';list.append(p)}
}
function makeTrack(file,rate=0){
 const id=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
 return {id,blob:file,filename:file.name,name:file.name.replace(/\.[^.]+$/,'')||file.name,
 note:rate?'MP3 · '+rate+' kbps':'Arquivo local',converted:!!rate,fav:false,created:Date.now()}
}
$('addSongs').onchange=async e=>{
 const files=Array.from(e.target.files).filter(f=>f.size>0);e.target.value='';
 if(!files.length)return;
 await ready;
 const fresh=files.map(f=>makeTrack(f));
 items.unshift(...fresh);playOrder=null;filter='all';selectSong(fresh[0],false);
 for(const song of fresh)await keep(song);
 tell(fresh.length===1?'Faixa adicionada.':'Faixas adicionadas.')
};

// Reconhecimento local. Só um arquivo direto autorizado inicia uma requisição.
function inspectMediaURL(input){
 const text=input.trim();
 if(!text)return {kind:'empty'};
 const invalid=message=>({kind:'invalid',message});
 if(text.length>4096||/[\s\\]/.test(text))return invalid('Cole um único endereço de áudio ou vídeo.');
 let url;
 try{url=new URL(/^(?:(?:www|music|m)\.)?(?:youtube\.com|youtu\.be)\//i.test(text)?'https://'+text:text)}
 catch{return invalid('Confira o link. Ele deve começar com https://')}
 if(url.username||url.password||!['http:','https:'].includes(url.protocol))return invalid('Use um link HTTPS sem usuário ou senha.');
 const host=url.hostname.toLowerCase().replace(/\.+$/,'');
 const domain=s=>host===s||host.endsWith('.'+s);
 if(domain('youtube.com')||domain('youtu.be')||domain('youtube-nocookie.com')){
  const parts=url.pathname.split('/').filter(Boolean);
  const id=domain('youtu.be')?parts[0]:parts[0]==='watch'?url.searchParams.get('v'):
           ['shorts','embed','live','v'].includes(parts[0])?parts[1]:null;
  if(!/^[a-zA-Z0-9_-]{11}$/.test(id||''))return invalid('Cole o link de um único vídeo do YouTube, em vez de um canal ou uma playlist.');
  return {kind:'youtube',id};
 }
 if(domain('googlevideo.com')||domain('ytimg.com')||domain('youtube.googleapis.com'))return invalid('Use o link da página do seu vídeo no YouTube ou o arquivo original.');
 if(url.protocol!=='https:'&&url.origin!==location.origin)return invalid('O link direto precisa começar com https://.');
 if(url.origin!==location.origin&&(!host.includes('.')||/^\d+\.\d+\.\d+\.\d+$/.test(host)||host.includes(':')||['localhost','local','internal','lan','home','localdomain'].some(domain)))return invalid('Use o link público de um arquivo de áudio ou vídeo.');
 url.hash='';
 let name=url.pathname.split('/').pop()||'Meu áudio';
 try{name=decodeURIComponent(name)}catch{}
 name=name.replace(/[\x00-\x1f\x7f<>:"/\\|?*\u202a-\u202e\u2066-\u2069]/g,' ').replace(/\s+/g,' ').trim().slice(0,140);
 if(/\.(?:m3u8?|mpd|html?|php|aspx?|js|json|zip|exe|apk)$/i.test(name))return invalid('O endereço deve apontar para o arquivo de mídia. Se já o salvou, use Do dispositivo.');
 return {kind:'direct',url:url.href,name:name||'Meu áudio'};
}
const maxBytes=100000000;
class MediaProblem extends Error{}
async function readDirectFile(link,signal,progress){
 const localAsset=new URL(link.url).origin===location.origin;
 const policy=localAsset?{mode:'same-origin',cache:'no-store',signal}:{mode:'cors',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',cache:'no-store',signal};
 // O player usa intervalos de bytes. A conversão precisa do MP3 inteiro,
 // mesmo se o navegador ainda tiver uma resposta parcial da reprodução.
 const sample=localAsset && link.url===new URL('assets/horizonte.mp3',location.href).href;
 const response=await fetch(sample?link.url+'?uso=conversao':link.url,policy);
 if(!response.ok||response.status===206)throw new MediaProblem('O servidor não entregou o arquivo completo. Confira o link ou use Do dispositivo.');
 const type=(response.headers.get('content-type')||'').split(';')[0].trim().toLowerCase();
 const suffix=/\.(mp3|wav|flac|oga|ogg|opus|weba|webm|m4[av]|mp4|mpe?g|aac|mov|aiff?|caf|3gp)$/i;
 const raw=!type||['application/octet-stream','binary/octet-stream','application/ogg','application/mp4'].includes(type);
 if(!((/^(audio|video)\//.test(type)&&!/mpegurl|playlist/.test(type))||(raw&&suffix.test(link.name))))throw new MediaProblem('Esse link não entregou um áudio ou vídeo. Cole o link direto do arquivo ou use Do dispositivo.');
 const total=Number(response.headers.get('content-length'))||0;
 const large='O arquivo passa de 100 MB. Escolha uma cópia menor ou use o app.';
 if(total>maxBytes)throw new MediaProblem(large);
 let data=[],received=0;
 if(response.body?.getReader){
  const reader=response.body.getReader();
  try{
   while(true){
    const {done,value}=await reader.read();
    if(done)break;
    received+=value.byteLength;
    if(received>maxBytes)throw new MediaProblem(large);
    data.push(value);progress(received,total)
   }
  }finally{reader.releaseLock()}
 }else{
  if(!total)throw new MediaProblem('O navegador não conseguiu verificar o tamanho. Use Do dispositivo.');
  const blob=await response.blob();received=blob.size;
  if(received>maxBytes)throw new MediaProblem(large);
  data=[blob];
 }
 if(!received)throw new MediaProblem('O arquivo recebido está vazio.');
 if(total&&received<total&&!response.headers.get('content-encoding'))throw new MediaProblem('A transferência foi interrompida. Tente de novo.');
 const filename=suffix.test(link.name)?link.name:'Áudio do link';
 const f=new File(data,filename,{type});
 const header=new TextDecoder().decode(await f.slice(0,256).arrayBuffer()).trimStart();
 if(/^(?:<!doctype|<html|<\?xml|#EXTM3U|<script)/i.test(header))throw new MediaProblem('O endereço abriu uma página ou playlist. Use o link direto de um arquivo.');
 return f
}

let rate=192,source=null,worker=null,seq=0,encoding=false,outURL='',output;
let mode='link',link={kind:'empty'},localFile=null,channelFile=null,lastResult=null,controller=null;
const entry=$('mediaURL'),alternate=$('creatorURL'),emptyHint=$('urlNote').textContent;
const appleMobile=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const isVideoPage=()=>mode==='link'&&link.kind==='youtube';
// Only the site's reviewed catalog can associate a public source with a video.
// Look up the ID locally. Never send pasted links to a resolver or to YouTube.
const sources=new Map();
try{
 for(const row of JSON.parse($('videoSources').textContent)){
  if(!row||!['id','title','credit','origin','media','size'].every(k=>typeof row[k]==='string'&&row[k].trim()))continue;
  if(!/^[\w-]{11}$/.test(row.id)||sources.has(row.id)||/[\\/:*?"<>|\x00-\x1f]/.test(row.title))continue;
  const direct=inspectMediaURL(row.media);
  if(direct.kind!=='direct'||!/^https:\/\//.test(direct.url)||!/^https:\/\//.test(row.origin))continue;
  sources.set(row.id,{...row,direct})
 }
}catch{ /* Manual imports remain available if the catalog is missing. */ }
let useManual=false;
const videoSource=()=>isVideoPage()&&!useManual?sources.get(link.id):null;
// Both link fields go through the same validation. A video page is never fetched.
function directSource(){
 if(mode!=='link')return null;
 if(link.kind==='direct')return link;
 const approved=videoSource();
 if(approved)return approved.direct;
 if(!isVideoPage()||$('fileSource').hidden)return null;
 const parsed=inspectMediaURL(alternate.value);
 return parsed.kind==='direct'?parsed:null
}
function setFileSource(byURL){
 channelFile=null;alternate.value='';$('ownName').textContent='Escolher arquivo';$('ownName').removeAttribute('title');
 $('studioSteps').open=false;
 $('fileSource').hidden=!byURL;$('chooseVideo').hidden=byURL;
 $('sourceSwitch').setAttribute('aria-expanded',String(byURL));
 $('sourceSwitch').innerHTML=byURL?icon('folder')+'Escolher arquivo do dispositivo':icon('link')+'Usar link direto do criador'
}
const defaultTip='Use apenas arquivos próprios ou com permissão para baixar e converter.';
const mb=n=>(n/1e6).toLocaleString('pt-BR',{maximumFractionDigits:1})+' MB';
function feedback(message,bad=false){$('feedback').textContent=message;$('feedback').classList.toggle('bad',bad)}
function discardResult(){
 output=null;lastResult=null;$('saveResult').hidden=true;$('resultName').hidden=true;$('convert').hidden=false;
 $('saveMp3').removeAttribute('href');
 if(outURL){URL.revokeObjectURL(outURL);outURL=''}
}
function controls(){
 const yt=isVideoPage(),approved=videoSource(),hasSource=mode==='local'?!!localFile:!!directSource()||(yt&&!!channelFile);
 $('urlNote').hidden=!!approved;
 $('approvedTrack').hidden=!approved;
 if(approved){
  $('approvedTitle').textContent=approved.title;
  $('approvedCredit').textContent=approved.size+' · '+approved.credit;
  $('approvedOrigin').href=approved.origin
 }
 $('youtubeHelp').hidden=!yt||!!output||!!approved;
 $('newSource').hidden=!yt||encoding||!output;
 if(yt)$('urlNote').textContent=output?'MP3 disponível neste navegador para este vídeo.':
   approved?'Áudio encontrado. Escolha a qualidade abaixo.':
   hasSource?'Arquivo selecionado para este vídeo.':useManual?'Escolha a nova fonte do áudio.':'Este vídeo não tem um áudio cadastrado no Pulso.';
 $('chooseVideo').classList.toggle('chosen',!!channelFile);
 $('sourceHint').hidden=$('studioSteps').hidden=!!channelFile||!$('fileSource').hidden;
 for(const name of ['qualityLine','rates'])$(name).hidden=yt&&!hasSource;
 $('convert').hidden=encoding||!!output||(yt&&!hasSource);
 $('convertLabel').textContent=mode==='local'?'Converter para MP3':'Converter e baixar MP3';
 $('convert').disabled=encoding||!hasSource;
 $('pending').hidden=!encoding;
 $('linkPane').setAttribute('aria-busy',String(encoding));
 for(const name of ['file','ownVideo','mediaURL','pasteURL','clearURL','exampleURL','creatorURL','sourceSwitch'])$(name).disabled=encoding;
 $('toLink').disabled=encoding&&mode!=='link';
 $('toConvert').disabled=encoding&&mode!=='local';
 all('[data-rate]').forEach(b=>b.disabled=encoding)
}
function busy(on){encoding=on;controls()}
function showLinked(){
 if(!isVideoPage()||encoding||output||channelFile||!$('fileSource').hidden)return;
 const approved=videoSource();
 const match=items.find(song=>song.converted&&song.videoId===link.id&&
    (!approved||(song.catalogFile===approved.direct.name&&song.rate===rate)));
 if(match)presentResult(match,false)
}
function hear(song){
 if(!song||!items.includes(song))return;
 selectSong(song);if(innerWidth<=800)document.querySelector('.listen').scrollIntoView({block:'center'})
}
$('listenResult').onclick=()=>hear(lastResult);
$('newSource').onclick=()=>{
 if(encoding)return;
 useManual=true;
 discardResult();setFileSource(false);controls();feedback(defaultTip);$('ownVideo').focus()
};
function checkAlternate(){
 const file=inspectMediaURL(alternate.value);
 const bad=file.kind==='invalid'||file.kind==='youtube';
 alternate.setAttribute('aria-invalid',String(bad));
 $('fileNote').classList.toggle('bad',bad);
 $('fileNote').textContent=file.kind==='youtube'?'Este também é um link do YouTube. Peça ao criador o link direto do arquivo.':
   file.message||'Use um arquivo de até 100 MB em HTTPS, com leitura permitida pelo servidor.';
 feedback(defaultTip);controls()
}
$('sourceSwitch').onclick=()=>{
 const byURL=$('fileSource').hidden;
 setFileSource(byURL);checkAlternate();
 if(byURL)alternate.focus();else $('ownVideo').focus()
};
alternate.oninput=checkAlternate;
function changeMode(next){
 if(encoding&&mode!==next)return;
 if(next!==mode){
  mode=next;discardResult();feedback(defaultTip);source=null;
  $('drop').hidden=mode!=='local';$('linkPane').hidden=mode==='local';
  if(mode==='link')showLinked();
 }
 library(false);controls()
}
$('toLink').onclick=()=>changeMode('link');
$('toConvert').onclick=()=>changeMode('local');
function updateURL(){
 if(encoding)return;
 const next=inspectMediaURL(entry.value);
 if(next.kind!=='youtube'||next.id!==link.id){useManual=false;setFileSource(false)}
 source=null;link=next;discardResult();
 const blank=next.kind==='empty',bad=next.kind==='invalid';
 $('clearURL').hidden=blank;$('pasteURL').hidden=!blank;
 entry.setAttribute('aria-invalid',String(bad));
 $('urlNote').classList.toggle('bad',bad);
 $('urlNote').textContent=bad?next.message:blank?emptyHint:'O servidor precisa permitir a leitura do arquivo pelo navegador. Limite de 100 MB.';
 feedback(defaultTip);showLinked();controls()
}
entry.oninput=updateURL;
// The iOS share sheet can include a title next to a single video URL.
function sharedVideo(text){
 const urls=text.match(/https?:\/\/[^\s<>"']+/gi);
 if(urls?.length!==1||text.length>4096)return null;
 const value=urls[0].replace(/[\])},.!?;:]+$/,'');
 const parsed=inspectMediaURL(value);
 return parsed.kind==='youtube'?'https://youtu.be/'+parsed.id:null
}
entry.onpaste=e=>{
 const video=sharedVideo(e.clipboardData?.getData('text/plain')||'');
 if(!video||encoding)return;
 e.preventDefault();entry.value=video;updateURL();entry.blur()
};
entry.onkeydown=alternate.onkeydown=e=>{
 if(e.key==='Enter'&&!$('convert').disabled&&!$('convert').hidden){e.preventDefault();$('convert').click()}
};
$('clearURL').onclick=()=>{entry.value='';updateURL();entry.focus()};
$('exampleURL').onclick=()=>{
 entry.value=new URL('assets/horizonte.mp3',location.href).href;updateURL();
 feedback('Exemplo do Pulso · Horizonte, 48 segundos. Escolha a qualidade e toque em converter.')
};
$('pasteURL').onclick=async()=>{
 try{
  const value=await navigator.clipboard.readText();
  if(encoding||mode!=='link'||entry.value.trim())return;
  if(!value.trim()||value.length>4096)throw Error();
 entry.value=sharedVideo(value)||value.trim();updateURL()
 }catch{entry.focus();feedback('Cole o link no campo acima usando o teclado ou o menu do celular.')}
};
function pickFile(f,viaVideo=false){
 if(!f||encoding||viaVideo!==(mode==='link')||(viaVideo&&link.kind!=='youtube'))return;
 if(!f.size){feedback('O arquivo está vazio. Escolha outro.',true);return}
 if(viaVideo){setFileSource(false);channelFile=f;$('ownName').textContent=f.name;$('ownName').title=f.name}
 else{localFile=f;$('filename').textContent=f.name;$('filetip').textContent=mb(f.size)+' · Trocar arquivo'}
 source=null;discardResult();controls();feedback('Arquivo pronto para conversão local.')
}
all('[data-rate]').forEach(b=>b.onclick=()=>{
 if(encoding||rate===+b.dataset.rate)return;
 rate=+b.dataset.rate;discardResult();controls();
 $('rateText').textContent=({128:'Compacta',192:'Equilibrada',320:'Máxima'})[rate];
 all('[data-rate]').forEach(el=>mark(el,el===b));feedback(defaultTip);
 if(videoSource())showLinked()
});
$('file').onchange=e=>{pickFile(e.target.files[0]);e.target.value=''};
$('ownVideo').onchange=e=>{pickFile(e.target.files[0],true);e.target.value=''};
const drop=$('drop');
for(const name of ['dragenter','dragover','dragleave','drop'])drop.addEventListener(name,e=>{
 e.preventDefault();drop.classList.toggle('over',name==='dragenter'||name==='dragover');
 if(name==='drop')pickFile(e.dataTransfer.files[0])
});
function stop(){
 seq++;if(worker)worker.terminate();worker=null;
 controller?.abort();controller=null;source=null;busy(false)
}
$('cancelEncode').onclick=()=>{stop();feedback('Conversão cancelada.')};
function fail(message){
 stop();
 if(videoSource())$('newSource').hidden=false;
 feedback(message||'Não foi possível ler o áudio. Experimente um MP3, WAV ou MP4 compatível com o navegador.',true)
}
function finish(data){
 if(!data.length){fail();return}
 const approved=videoSource();
 const filename=approved?approved.title+' - '+rate+' kbps.mp3':(source.name.replace(/\.[^.]+$/,'')||'Pulso')+'.mp3';
 const song=makeTrack(new File(data,filename,{type:'audio/mpeg'}),rate);
 if(isVideoPage())song.videoId=link.id;
 if(approved){song.catalogFile=approved.direct.name;song.rate=rate}
 song.note+=' · '+(mode==='local'?'Dispositivo':song.videoId?'Vídeo':'Link');
 items.unshift(song);keep(song);selectSong(song,false);stop();presentResult(song,true)
}
function presentResult(song,fresh){
 lastResult=song;
 // IndexedDB may restore a Blob without its original filename.
 output=song.blob instanceof File?song.blob:new File([song.blob],song.filename,{type:'audio/mpeg'});
 outURL=URL.createObjectURL(output);
 $('saveMp3').href=outURL;$('saveMp3').download=song.filename;
 $('resultName').textContent=song.filename+' · '+mb(output.size);
 $('resultName').hidden=false;$('saveResult').hidden=false;
 let share=false;
 try{share=typeof navigator.share==='function'&&!!navigator.canShare?.({files:[output]})}catch{}
 $('shareMp3').hidden=!share;
 $('shareLabel').textContent=appleMobile?'Salvar em Arquivos':'Compartilhar';
 $('saveResult').classList.toggle('apple',appleMobile&&share);
 controls();
 if(fresh&&mode==='link'){
  feedback(appleMobile?'Confirme o download. Se não aparecer, toque em Baixar MP3 ou use Compartilhar → Salvar em Arquivos.':'MP3 pronto. Se o download não começar, toque em Baixar MP3.');
  // A browser may require a new tap after encoding. Keep the real link visible.
  if('download' in $('saveMp3')){
   try{$('saveMp3').click()}catch{feedback('Seu MP3 está pronto. Toque em Baixar MP3.')}
  }
 }else if(appleMobile){
  feedback(share?'Toque em Baixar MP3 ou escolha Salvar em Arquivos.':'Toque em Baixar MP3. Se o áudio abrir, use Compartilhar → Salvar em Arquivos.')
 }else feedback(fresh?'MP3 pronto. Toque em Baixar MP3 para salvar sua cópia.':'Encontrei o MP3 na biblioteca. Você já pode ouvir ou baixar.')
}
$('shareMp3').onclick=async()=>{
 if(!output)return;
 const file=output;
 try{await navigator.share({files:[file]})}catch(e){
  if(file!==output||e.name==='AbortError')return;
  $('shareMp3').hidden=true;$('saveResult').classList.remove('apple');
  feedback(appleMobile?'Toque em Baixar MP3. Se o áudio abrir, use Compartilhar → Salvar em Arquivos.':'Use Baixar MP3 e compartilhe o arquivo pelo dispositivo.')
 }
};
if(!entry.value&&new URLSearchParams(location.search).get('exemplo')==='video'&&sources.has('y5niGi4k9vQ'))entry.value='https://youtu.be/y5niGi4k9vQ';
ready.then(showLinked);updateURL();
$('convert').onclick=async()=>{
 if(encoding||$('convert').disabled||$('convert').hidden)return;
 const token=++seq;
 $('percent').value=0;busy(true);
 const remote=directSource();
 if(remote){
  const current=new AbortController();controller=current;
  const timer=setTimeout(()=>current.abort(),90000);
  feedback('Buscando o arquivo autorizado…');
  let pct=-1;
  try{
   const file=await readDirectFile(remote,current.signal,(received,total)=>{
    if(token!==seq)return;
    const step=total?Math.min(100,Math.floor(100*received/total)):Math.floor(received/1e6);
    if(step===pct)return;pct=step;
    if(total)$('percent').value=pct*.3;else $('percent').removeAttribute('value');
    feedback('Recebendo arquivo · '+(total?pct+'%':mb(received)))
   });
   if(seq!==token)return;
   source=file
  }catch(err){
   if(token===seq)fail(current.signal.aborted?'O servidor demorou a responder. Tente novamente.':err instanceof MediaProblem?err.message:'Não foi possível acessar o link. O servidor pode exigir login, redirecionar ou bloquear a leitura. Use uma cópia autorizada em Do dispositivo.');
   return
  }finally{clearTimeout(timer)}
 }else source=mode==='local'?localFile:channelFile;
 if(!source||!source.size){fail('Escolha um arquivo com áudio.');return}
 $('percent').value=remote?30:0;feedback('Lendo áudio no dispositivo…');
 try{
  const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;
  const decoder=new Offline(2,1,44100);
  const raw=await source.arrayBuffer();
  if(seq!==token)return;
  const audio=await new Promise((resolve,reject)=>decoder.decodeAudioData(raw,resolve,reject));
  if(seq!==token)return;
  if(!audio.length||!audio.numberOfChannels)throw Error();
  const channels=Math.min(2,audio.numberOfChannels);
  const left=audio.getChannelData(0),right=channels===2?audio.getChannelData(1):null;
  const pieces=[];let pos=0;
  worker=new Worker('web/encoder.js');
  worker.onerror=()=>{if(seq===token)fail()};
  worker.onmessage=({data})=>{
   if(seq!==token)return;
   try{
    if(data.error)throw Error();
    if(data.buffer?.length)pieces.push(data.buffer);
    if(data.done){finish(pieces);return}
    if(pos>=left.length){worker.postMessage({flush:true});return}
    const end=Math.min(left.length,pos+1152*64),a=left.slice(pos,end),b=right?.slice(pos,end);
    worker.postMessage({left:a,right:b},b?[a.buffer,b.buffer]:[a.buffer]);
    pos=end;
    const pct=Math.min(99,Math.floor(100*pos/left.length));
    $('percent').value=remote?30+pct*.7:pct;feedback('Convertendo em MP3 · '+pct+'%')
   }catch{fail()}
  };
  worker.postMessage({start:true,channels,rate,sampleRate:audio.sampleRate})
 }catch{if(seq===token)fail()}
};
})();
