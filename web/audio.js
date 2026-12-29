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

const maxFallbackBytes=100000000;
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
  if(remove||!song.blob||song.blob.size>maxFallbackBytes||error.name==='QuotaExceededError'){storageWarning();return}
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
 $('collection').hidden=!open;$('encodePane').hidden=open;mark($('toLibrary'),open);mark($('toConvert'),!open);
 if(open)renderLibrary()
}
$('toConvert').onclick=()=>library(false);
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
 keep(song,true);renderLibrary();drawControls()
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

const appleMobile=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const defaultTip=$('feedback').textContent;
const drop=$('drop');
let rate=192,source=null,worker=null,seq=0,encoding=false,outURL='',output=null,lastResult=null;
function fileSize(n){
 if(n<1000)return n+' B';
 const unit=n<1e6?1000:1e6;
 return (n/unit).toLocaleString('pt-BR',{maximumFractionDigits:1})+(unit===1000?' kB':' MB');
}
function feedback(message,bad=false){
 $('feedback').textContent=message;$('feedback').classList.toggle('bad',bad)
}
function discardResult(){
 output=null;lastResult=null;
 $('saveResult').hidden=true;$('resultName').hidden=true;
 $('saveMp3').removeAttribute('href');
 if(outURL){URL.revokeObjectURL(outURL);outURL=''}
}
function controls(){
 $('convert').hidden=encoding||!!output;
 $('convert').disabled=encoding||!source;
 $('pending').hidden=!encoding;
 $('file').disabled=encoding;
 drop.setAttribute('aria-disabled',String(encoding));
 all('[data-rate]').forEach(b=>b.disabled=encoding)
}
$('listenResult').onclick=()=>{
 if(!lastResult||!items.includes(lastResult))return;
 selectSong(lastResult);
 if(innerWidth<=800)document.querySelector('.listen').scrollIntoView({block:'center'})
};
function pickFile(f){
 if(!f||encoding)return;
 discardResult();
 source=f.size?f:null;
 $('filename').textContent=source?f.name:'Escolher áudio ou vídeo';
 $('filetip').textContent=source?fileSize(f.size)+' · Trocar arquivo':'Selecione um arquivo do dispositivo';
 controls();
 feedback(source?'Arquivo pronto para conversão local.':'O arquivo está vazio. Escolha outro.',!source)
}
all('[data-rate]').forEach(b=>b.onclick=()=>{
 if(encoding||rate===+b.dataset.rate)return;
 rate=+b.dataset.rate;discardResult();controls();
 $('rateText').textContent=({128:'Compacta',192:'Equilibrada',320:'Máxima'})[rate];
 all('[data-rate]').forEach(el=>mark(el,el===b));feedback(defaultTip)
});
$('file').onchange=e=>{pickFile(e.target.files[0]);e.target.value=''};
for(const name of ['dragenter','dragover','dragleave','drop'])drop.addEventListener(name,e=>{
 e.preventDefault();drop.classList.toggle('over',!encoding&&(name==='dragenter'||name==='dragover'));
 if(name==='drop')pickFile(e.dataTransfer.files[0])
});
function stop(){
 seq++;worker?.terminate();worker=null;encoding=false;controls()
}
$('cancelEncode').onclick=()=>{stop();feedback('Conversão cancelada.')};
function fail(){
 stop();
 feedback('Não foi possível ler o áudio. Experimente um MP3, WAV ou MP4 compatível com o navegador.',true)
}
function finish(data){
 if(!data.length){fail();return}
 const filename=(source.name.replace(/\.[^.]+$/,'')||'Pulso')+'.mp3';
 output=new File(data,filename,{type:'audio/mpeg'});
 const song=makeTrack(output,rate);
 lastResult=song;items.unshift(song);keep(song);selectSong(song,false);stop();
 outURL=URL.createObjectURL(output);
 $('saveMp3').href=outURL;$('saveMp3').download=filename;
 $('resultName').textContent=filename+' · '+fileSize(output.size);
 $('resultName').hidden=false;$('saveResult').hidden=false;
 let share=false;
 try{share=typeof navigator.share==='function'&&!!navigator.canShare?.({files:[output]})}catch{}
 $('shareMp3').hidden=!share;
 $('shareLabel').textContent=appleMobile?'Salvar em Arquivos':'Compartilhar';
 $('saveResult').classList.toggle('apple',appleMobile&&share);
 feedback(appleMobile&&share?'Toque em Baixar MP3 ou escolha Salvar em Arquivos.':'MP3 pronto. Toque em Baixar MP3 para salvar sua cópia.')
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

controls();
$('convert').onclick=async()=>{
 if(encoding||!source||output)return;
 const token=++seq;
 $('percent').value=0;encoding=true;controls();
 feedback('Lendo áudio no dispositivo…');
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
    $('percent').value=pct;feedback('Convertendo em MP3 · '+pct+'%')
   }catch{fail()}
  };
  worker.postMessage({start:true,channels,rate,sampleRate:audio.sampleRate})
 }catch{if(seq===token)fail()}
};
})();
