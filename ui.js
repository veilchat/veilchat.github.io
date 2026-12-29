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
 function current(){return doc.dataset.theme||(daylight.matches?'light':'dark')}
 function sync(){
  const dark=current()==='dark';
  theme.setAttribute('aria-label',dark?'Включить светлую тему':'Включить тёмную тему');
  document.querySelectorAll('meta[name=theme-color]').forEach(meta=>{meta.content=dark?'#000000':'#f5f5f7'});
 }
 theme.hidden=false;sync();
 theme.addEventListener('click',()=>{
  doc.dataset.theme=current()==='dark'?'light':'dark';
  try{sessionStorage.setItem(key,doc.dataset.theme)}catch{}
  sync();
 });
 window.addEventListener('pageshow',()=>{restore();sync();menu.open=false});
 const watch=(m,fn)=>m.addEventListener?m.addEventListener('change',fn):m.addListener(fn);
 watch(daylight,sync);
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
  art.style.setProperty('--shift',Math.round(offset*.5)+'px');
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
