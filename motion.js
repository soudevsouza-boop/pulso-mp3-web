'use strict';
(()=>{
  const root=document.documentElement;
  const hero=document.getElementById('inicio');
  const studio=document.querySelector('.listen');
  const stage=hero.querySelector('.stage');
  const trigger=document.getElementById('motionSwitch');
  const os=matchMedia('(prefers-reduced-motion: reduce)');
  const fine=matchMedia('(pointer:fine) and (min-width:801px)');
  const demo=document.getElementById('demo');
  const player=document.getElementById('player');
  const banner=document.querySelector('.version');
  let enabled=!os.matches && !root.hasAttribute('data-still');
  let onScreen=true,active=false,playingDemo=false;
  const clamp=x=>Math.min(1,Math.max(0,x));
  const svgNS='http://www.w3.org/2000/svg';

  // Cada plataforma tem um traçado próprio, com o mesmo motivo de ondas da capa.
  document.querySelectorAll('.builds article').forEach((card,index)=>{
    const svg=document.createElementNS(svgNS,'svg');
    svg.setAttribute('class','contour');
    svg.setAttribute('viewBox','0 0 240 96');
    svg.setAttribute('preserveAspectRatio','none');
    svg.setAttribute('aria-hidden','true');
    const patterns=[
      y=>'M-10 '+(66-y*.8)+' C63 '+(22+y*1.8)+' 75 '+(115-y*1.8)+' 139 '+(51-y*.6)+' S213 '+(8+y*1.7)+' 260 '+(13+y),
      y=>'M-10 '+(38+y*.92)+' C60 '+(101-y)+' 82 '+(5-y*.65)+' 142 '+(36+y*.69)+' S209 '+(58-y*.9)+' 260 '+(12-y),
      y=>'M-10 '+(31+y)+' C80 '+(12+y*2.4)+' 95 '+(99-y)+' 151 '+(51-y*.85)+' S210 '+(33+y*.8)+' 260 '+(8+y*1.8)
    ];
    for(let i=0;i<15;i++){
      const line=document.createElementNS(svgNS,'path');
      line.setAttribute('d',patterns[index%3](i*2.45));
      line.setAttribute('stroke','currentColor');line.setAttribute('fill','none');
      line.setAttribute('opacity',String(.22+.62*Math.sin(i*Math.PI/15)));
      line.setAttribute('stroke-width','.75');
      svg.append(line);
    }
    card.append(svg);
  });

  function bar(group,h,duration,offset){
    const item=document.createElement('i');
    item.style.setProperty('--h',h+'%');
    item.style.setProperty('--t',duration+'ms');
    item.style.setProperty('--phase',-offset+'ms');
    group.append(item);
  }
  const eq=document.createElement('i');
  eq.className='eq';eq.setAttribute('aria-hidden','true');
  [38,79,100,66,88,39].forEach((h,i)=>bar(eq,h,540+i*77,i*260));
  banner.querySelector('svg')?.replaceWith(eq);
  const meter=document.querySelector('.meter');
  // Só desenha as extremidades visíveis do equalizador.
  for(let i=0;i<2;i++){
    const group=document.createElement('div');
    for(let j=0;j<23;j++){
      const amp=peaks[(j*11+3)%peaks.length];
      bar(group,Math.round(8+amp*.96*(.3+.7*j/22)),380+amp*6,113*j);
    }
    meter.append(group);
  }
  function paintAudio(){
    playingDemo=!demo.paused&&!demo.ended&&!demo.seeking;
    active=playingDemo||(!player.paused&&!player.ended);
    hero.classList.toggle('is-demo',playingDemo);
    studio.classList.toggle('is-playing',active);
  }
  for(const audio of [player,demo]){
    for(const event of ['playing','pause','ended','seeked','emptied','error'])audio.addEventListener(event,paintAudio);
  }
  paintAudio();

  // A barra no cabeçalho acompanha a rolagem, incluindo mudanças na altura das dúvidas.
  const reading=document.getElementById('reading');
  let scrollFrame=0;
  function position(){
    scrollFrame=0;
    const distance=root.scrollHeight-innerHeight;
    reading.style.transform='scaleX('+(distance>0?clamp(scrollY/distance):0)+')';
  }
  function update(){if(!scrollFrame)scrollFrame=requestAnimationFrame(position)}
  addEventListener('scroll',update,{passive:true});
  addEventListener('resize',update);
  if('ResizeObserver' in window)new ResizeObserver(update).observe(document.body);
  position();

  // Entradas únicas. Sem JavaScript, todo o conteúdo permanece visível.
  const arrivals=new Set();
  if(enabled&&'IntersectionObserver' in window&&Element.prototype.animate){
    const delays=new WeakMap();
    const watch=new IntersectionObserver(entries=>{
      for(const entry of entries){
        if(!entry.isIntersecting)continue;
        const el=entry.target;
        watch.unobserve(el);
        if(!enabled||entry.boundingClientRect.top<0||el.matches(':focus-within'))continue;
        const effect=el.animate([{opacity:0,translate:'0 25px'},{opacity:1,translate:'0 0'}],{
          duration:650,delay:delays.get(el),easing:'cubic-bezier(.16,1,.3,1)',fill:'backwards'
        });
        arrivals.add(effect);
        effect.oncancel=effect.onfinish=()=>arrivals.delete(effect);
      }
    },{rootMargin:'0px 0px 1% 0px',threshold:0});
    function enter(selector,gap=0){
      document.querySelectorAll(selector).forEach((el,i)=>{
        delays.set(el,Math.min(240,i*gap));
        watch.observe(el);
      });
    }
    enter('.facts>div',70);
    enter('.title,.studio,.sums,.faq>div:first-child,.bottom');
    enter('.builds article',85);
    enter('.faq details',45);
    document.addEventListener('focusin',e=>{
      for(const effect of arrivals)if(effect.effect.target.contains(e.target))effect.cancel();
    });
  }

  // Microinterações por toque e mouse.
  document.addEventListener('pointerdown',e=>{
    if(!enabled||e.button!==0||!e.isPrimary)return;
    const target=e.target.closest('.btn:not(:disabled),.support');
    if(!target)return;
    const box=target.getBoundingClientRect(),r=Math.max(box.width,box.height);
    const ink=document.createElement('span');
    ink.className='ink';ink.setAttribute('aria-hidden','true');
    Object.assign(ink.style,{left:(e.clientX-box.left-r)+'px',top:(e.clientY-box.top-r)+'px',width:(r*2)+'px',height:(r*2)+'px'});
    target.append(ink);
    setTimeout(()=>ink.remove(),620);
  },{passive:true});
  let px=0,py=0,pointerFrame=0;
  function move(){
    pointerFrame=0;
    stage.style.setProperty('--px',px.toFixed(1)+'px');
    stage.style.setProperty('--py',py.toFixed(1)+'px');
  }
  function center(){px=py=0;move()}
  hero.addEventListener('pointermove',e=>{
    if(!enabled||!fine.matches||e.pointerType!=='mouse')return;
    const box=hero.getBoundingClientRect();
    px=(e.clientX/innerWidth-.5)*24;
    py=((e.clientY-box.top)/box.height-.5)*16;
    if(!pointerFrame)pointerFrame=requestAnimationFrame(move);
  },{passive:true});
  hero.addEventListener('pointerleave',center);

  // Ondas e partículas. Resolução e frequência limitadas, sem processamento do áudio do usuário.
  const field=document.getElementById('stream');
  const ctx=field.getContext('2d');
  const tau=Math.PI*2;
  const particles=Array.from({length:47},(_,i)=>({
    x:(i*.618034)%1,y:Math.sin(i*27.2)*Math.cos(i*2.68),
    angle:(i*1.45)%tau,r:.6+.78*(.5+.5*Math.sin(i*3.8)),speed:.009+.004*(i%5)
  }));
  let w=0,h=0,painted=0,elapsed=0,timer=0,raf=0,envelope=0,gradient;
  function resize(){
    if(!ctx)return;
    const ratio=Math.min(devicePixelRatio||1,1.5);
    w=Math.min(1680,Math.round(field.clientWidth*ratio));
    if(!w)return;
    h=Math.round(w/3);
    field.width=w;field.height=h;
    ctx.setTransform(w/1080,0,0,h/360,0,0);
    gradient=ctx.createLinearGradient(0,0,1080,0);
    [[0,0],[.09,.05],[.19,.65],[.3,1],[.41,.24],[.48,0],[.61,0],[.7,.75],[.85,1],[1,0]].forEach(([x,a])=>gradient.addColorStop(x,'rgba(183,255,48,'+a+')'));
    draw(elapsed);
  }
  function draw(t){
    if(!ctx||!w)return;
    ctx.clearRect(0,0,1080,360);
    const peak=playingDemo?(peaks[Math.floor(demo.currentTime*peaks.length/48)]||0)/100:0;
    envelope+=(peak-envelope)*.16;
    const a=t*.64, b=Math.sin(t*.8);
    const y=(x,j)=>175+Math.sin(x*4.2*Math.PI+a*.9+j*.55)*35*(1+envelope*.3)
      +Math.cos(x*8*Math.PI-a*1.43+j*.9)*(18+envelope*20)
      +Math.sin(x*2.2*Math.PI+a+j*.32)*25 +j*22+14*b;
    ctx.strokeStyle=gradient;
    const n=w<900?9:15;
    for(let i=0;i<n;i++){
      const j=2*i/(n-1)-1;
      ctx.beginPath();
      ctx.globalAlpha=(.34-.23*Math.abs(j))*(1+envelope*.8);
      ctx.lineWidth=i===(n-1)/2?1.65:.82;
      for(let x=0;x<=1080;x+=9)ctx.lineTo(x,y(x/1080,j));
      ctx.stroke();
    }
    ctx.fillStyle='#d8ff7c';
    for(const dot of particles){
      const x=(dot.x+t*dot.speed)%1;
      const edge=clamp(Math.min(x*6,(1-x)*6,(Math.abs(x-.53)-.13)*12));
      if(!edge)continue;
      const at=y(x,dot.y)+dot.y*103;
      const radius=dot.r*(1+envelope*.42);
      ctx.globalAlpha=(.45+.42*Math.sin(t*1.3+dot.angle))*edge;
      ctx.beginPath();ctx.arc(x*1080,at,radius,0,tau);ctx.fill();
    }
    for(let i=0;i<5;i++){
      const x=(i*.222+t*(.053+.01*i))%1;
      const edge=clamp(Math.min(x*8,(1-x)*6,(Math.abs(x-.53)-.13)*12));
      if(!edge)continue;
      const at=y(x,(i-2)/3);
      ctx.globalAlpha=edge*.94;
      const flare=ctx.createRadialGradient(x*1080,at,0,x*1080,at,13);
      flare.addColorStop(0,'#efffb4');flare.addColorStop(.13,'#caff51');flare.addColorStop(.34,'#befe434d');flare.addColorStop(1,'#c2ff3a00');
      ctx.fillStyle=flare;ctx.fillRect(x*1080-13,at-13,26,26);
    }
    ctx.globalAlpha=1;
  }
  function tick(now){
    raf=0;
    if(!enabled||!onScreen||document.hidden)return;
    elapsed+=painted?Math.min(90,now-painted)/1000:0;
    painted=now;draw(elapsed);
    timer=setTimeout(()=>{raf=requestAnimationFrame(tick)},fine.matches?24:34);
  }
  function sync(){
    clearTimeout(timer);cancelAnimationFrame(raf);painted=0;
    if(enabled&&onScreen&&!document.hidden&&ctx)raf=requestAnimationFrame(tick);
  }
  function settings(){
    enabled=!os.matches&&!root.hasAttribute('data-still');
    trigger.hidden=os.matches;
    trigger.innerHTML=icon(enabled?'pause':'play')+(enabled?'Pausar animações':'Ativar animações');
    if(!enabled){
      center();
      for(const effect of arrivals)effect.cancel();
      draw(elapsed);
    }
    sync();
  }
  trigger.addEventListener('click',()=>{
    root.toggleAttribute('data-still',enabled);
    try{localStorage.setItem('pulso-motion',enabled?'off':'on')}catch{}
    settings();
  });
  addEventListener('storage',event=>{
    if(event.key!=='pulso-motion')return;
    root.toggleAttribute('data-still',event.newValue==='off');
    settings();
  });
  if(os.addEventListener)os.addEventListener('change',settings);
  else os.addListener(settings);
  if('IntersectionObserver' in window){
    const rest=new IntersectionObserver(entries=>{
      for(const item of entries){
        item.target.classList.toggle('asleep',!item.isIntersecting);
        if(item.target===hero){onScreen=item.isIntersecting;sync()}
      }
    });
    rest.observe(hero);rest.observe(studio);
  }
  if('ResizeObserver' in window)new ResizeObserver(resize).observe(stage);
  else addEventListener('resize',resize);
  document.addEventListener('visibilitychange',sync);
  resize();settings();
})();
