(()=>{
 'use strict';
 const doc=document.documentElement;
 const key='veil.site.theme';
 function restore(){
  try{
   const value=sessionStorage.getItem(key);
   if(value==='dark'||value==='light')doc.dataset.theme=value;
  }catch{}
 }
 restore();
 function mount(){
 const daylight=matchMedia('(prefers-color-scheme:light)');
 const reduce=matchMedia('(prefers-reduced-motion:reduce)');
 const theme=document.querySelector('.change'),menu=document.querySelector('.compact');
 if(!theme||!menu)return;
 // Native radios handle Tab and arrow keys. The thumb and gestures are optional.
 function mountPicker(){
  const box=document.querySelector('.appearance');
  if(!box)return ()=>{};
  const track=box.querySelector('.picker'),thumb=box.querySelector('.thumb');
  const radios=Array.from(track.querySelectorAll('input'));
  const name=box.querySelector('.modeName');
  const clamp=x=>Math.max(0,Math.min(radios.length-1,x));
  let pos=0,velocity=0,goal=0,frame=0,last=0,drag=null,suppressClick=false;
  function paint(){thumb.style.transform='translateX('+(pos*100)+'%)'}
  function stop(){
   cancelAnimationFrame(frame);frame=0;
   velocity=0;pos=goal;paint();
  }
  // Exact critically damped spring in segment units. Retarget without restarting.
  function tick(now){
   const dt=Math.max(0,Math.min(.08,(now-last)/1000));
   last=now;
   const w=26,x=pos-goal,v=velocity+w*x,k=Math.exp(-w*dt);
   pos=clamp(goal+(x+v*dt)*k);
   velocity=(velocity-w*v*dt)*k;
   if(Math.abs(pos-goal)<.001&&Math.abs(velocity)<.01)return stop();
   paint();frame=requestAnimationFrame(tick);
  }
  function settle(instant=false){
   if(instant||reduce.matches||document.hidden)return stop();
   if(!frame){last=performance.now();frame=requestAnimationFrame(tick)}
  }
  function update(instant=false){
   goal=radios.findIndex(r=>r.value===(doc.dataset.theme||'system'));
   radios[goal].checked=true;
   name.textContent=radios[goal].getAttribute('aria-label');
   if(!drag)settle(instant);
  }
  track.addEventListener('change',e=>choose(e.target.value));
  track.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0||drag)return;
   suppressClick=false;
   const width=thumb.getBoundingClientRect().width;
   if(!width)return;
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,t:e.timeStamp,width,active:false};
   // Keep clicks on a label native. Capture on the label, not the entire track.
   const label=e.target.closest('label');
   if(label&&label.hasPointerCapture?.(e.pointerId)===false)label.setPointerCapture(e.pointerId);
  });
  track.addEventListener('pointermove',e=>{
   if(e.pointerId!==drag?.id)return;
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
   if(!drag.active){
    if(Math.abs(dx)<6||Math.abs(dx)<Math.abs(dy))return;
    drag.active=true;
    drag.origin=pos;
    cancelAnimationFrame(frame);frame=0;velocity=0;
    track.classList.add('dragging');
   }
   const dt=e.timeStamp-drag.t;
   if(dt>0)velocity=Math.max(-7,Math.min(7,(e.clientX-drag.last)*1000/(dt*drag.width)));
   drag.last=e.clientX;drag.t=e.timeStamp;
   pos=clamp(drag.origin+dx/drag.width);paint();
  });
  track.addEventListener('click',e=>{
   if(suppressClick&&e.detail!==0){e.preventDefault();suppressClick=false}
  },true);
  function release(e){
   if(e.pointerId!==drag?.id)return;
   const state=drag;drag=null;
   track.classList.remove('dragging');
   if(!state.active)return;
   if(e.type!=='pointerup')return settle();
   // A pointer release can dispatch a click on the original label.
   suppressClick=true;
   if(e.timeStamp-state.t>70)velocity=0;
   const index=Math.round(clamp(pos+velocity*.028));
   choose(radios[index].value);
   radios[index].focus({preventScroll:true});
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])track.addEventListener(type,release);
  watch(reduce,()=>{if(!drag)stop()});
  box.hidden=false;
  update(true);
  return update;
 }
 const watch=(m,fn)=>m.addEventListener?m.addEventListener('change',fn):m.addListener(fn);
 const updatePicker=mountPicker();
 function current(){return doc.dataset.theme||(daylight.matches?'light':'dark')}
 function sync(instant=false){
  const dark=current()==='dark';
  theme.setAttribute('aria-label',dark?'Включить светлую тему':'Включить тёмную тему');
  document.querySelectorAll('meta[name=theme-color]').forEach(meta=>{meta.content=dark?'#000000':'#f5f5f7'});
  updatePicker(instant);
 }
 function choose(value){
  if(value==='system')delete doc.dataset.theme;
  else doc.dataset.theme=value;
  try{
   if(value==='system')sessionStorage.removeItem(key);
   else sessionStorage.setItem(key,value);
  }catch{}
  sync();
 }
 theme.hidden=false;sync(true);
 theme.addEventListener('click',()=>choose(current()==='dark'?'light':'dark'));
 window.addEventListener('pageshow',()=>{restore();sync(true);menu.open=false});
 watch(daylight,()=>sync(true));
 watch(matchMedia('(min-width:768px)'),()=>{menu.open=false});
 menu.addEventListener('click',e=>{if(e.target.closest('a'))menu.open=false});
 document.addEventListener('click',e=>{if(menu.open&&!menu.contains(e.target))menu.open=false});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.open){menu.open=false;menu.querySelector('summary').focus()}});
 document.addEventListener('focusin',e=>{if(menu.open&&!menu.contains(e.target))menu.open=false});
 const hero=document.querySelector('.hero'),art=document.querySelector('.art');
 if(!hero||!art)return;
 let raf=0,past=false,io=null,heroH=0;
 function visible(){return !document.hidden&&!reduce.matches}
 function refresh(){
  raf=0;if(!visible())return;
  const offset=Math.max(0,window.scrollY);
  if(offset>=heroH){if(!past){hero.classList.add('past');past=true}return}
  if(past){hero.classList.remove('past');past=false}
  art.style.setProperty('--shift',Math.round(offset*.1)+'px');
 }
 function request(){if(!raf&&visible()&&(!past||window.scrollY<heroH))raf=requestAnimationFrame(refresh)}
 function resize(){heroH=hero.offsetHeight;request()}
 function reset(){
  if(raf)cancelAnimationFrame(raf);raf=0;doc.classList.toggle('paused',document.hidden);
  if(io)io.disconnect();
  document.querySelectorAll('.enter').forEach(el=>el.classList.remove('enter'));
  art.style.removeProperty('--shift');if(!visible())return;resize();
  if(!('IntersectionObserver' in window))return;
  io=new IntersectionObserver(entries=>{
   for(const e of entries){
    if(!e.isIntersecting)continue;
    const el=e.target;
    if(!el.closest(':target')&&!el.contains(document.activeElement))el.classList.add('enter');
    io.unobserve(el);
   }
  },{rootMargin:'0px 0px -2% 0px',threshold:.02});
  document.querySelectorAll('[data-rise]').forEach(n=>{if(n.getBoundingClientRect().top>innerHeight)io.observe(n)});
 }
 document.addEventListener('animationend',e=>{if(e.animationName==='present')e.target.classList.remove('enter')});
 document.addEventListener('focusin',e=>e.target.closest('.enter')?.classList.remove('enter'));
 watch(reduce,reset);document.addEventListener('visibilitychange',reset);
 window.addEventListener('resize',resize,{passive:true});window.addEventListener('scroll',request,{passive:true});
 window.addEventListener('pagehide',()=>{if(raf)cancelAnimationFrame(raf);raf=0;io?.disconnect()});
 window.addEventListener('pageshow',reset);reset();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});
 else mount();
})();
// Public announcement on GitHub Pages only. Keep the app, mirrors, offline files and errors out.
;(() => {
  const script = document.currentScript;
  const site = 'https://veilchat.github.io';
  const page = location.pathname;
  const id = script?.dataset.websiteId;
  if (!id || location.origin !== site ||
      !['/', '/index.html', '/security.html', '/privacy.html', '/terms.html'].includes(page)) return;
  const blocked = () => navigator.globalPrivacyControl === true ||
    [navigator.doNotTrack, window.doNotTrack, navigator.msDoNotTrack].some(v => ['yes','1'].includes(String(v)));
  function start() {
    if (blocked() || document.visibilityState !== 'visible' || document.prerendering) return;
    document.removeEventListener('visibilitychange', start);
    document.removeEventListener('prerenderingchange', start);
    if (document.querySelector('script[data-domains="veilchat.github.io"]')) return;
    const tracker = document.createElement('script');
    tracker.defer = true;
    tracker.async = true;
    tracker.referrerPolicy = 'no-referrer';
    tracker.crossOrigin = 'anonymous';
    tracker.src = 'https://cloud.umami.is/script.js';
    Object.assign(tracker.dataset, {
      websiteId:id, domains:'veilchat.github.io', hostUrl:'https://gateway.umami.is',
      autoTrack:'false', doNotTrack:'true', fetchCredentials:'omit',
      excludeSearch:'true', excludeHash:'true', performance:'false', errors:'false'
    });
    tracker.addEventListener('load', () => {
      if (blocked()) return;
      // Only a page view. Drop referrer paths, hashes, URL parameters, user IDs and custom events.
      let referrer = '';
      try {
        const from = new URL(document.referrer);
        if (from.origin !== site && ['http:', 'https:'].includes(from.protocol)) referrer = from.origin;
      } catch {}
      const path = page === '/index.html' ? '/' : page;
      window.umami?.track(({website, hostname, language, title}) =>
        ({website, hostname, language, title, url:site + path, referrer}));
    }, {once:true});
    document.head.append(tracker);
  }
  if (blocked()) return;
  window.addEventListener('load', () => {
    document.addEventListener('visibilitychange', start);
    document.addEventListener('prerenderingchange', start);
    start();
  }, {once:true});
})();
