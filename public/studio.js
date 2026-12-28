window.buildStudio=()=>{
const find=s=>document.querySelector(s)
function group(id,run){
 const buttons=[...find(id).children]
 buttons.forEach((b,i)=>b.onclick=()=>{buttons.forEach(t=>t.setAttribute('aria-pressed',t===b));run(i,b.textContent)})
}
group('#color',(i,n)=>{const im=find('#shirt');im.src=['negro.webp','crema.webp','moka.webp'][i];im.alt='Franela EKO · '+n;selectWalk(i)})
const link=i=>find('#send').href='https://wa.me/584148762790?text='+encodeURIComponent('Hola, NETZORO. Me interesa '+['un catálogo interactivo','un recorrido virtual','desarrollar software a medida'][i]+' para mi negocio. ¿Podemos conversar?')
group('#topics',link);link(0)
const movie=find('#look')
const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches
let visible=false
movie.defaultMuted=movie.muted=true
movie.playsInline=true
function startLook(){
 if(visible && !document.hidden && movie.paused && !movie.error){
  movie.play().catch(()=>{}) // Retry on readiness or the next natural gesture.
 }
}
function syncLook(){
 if(!visible || document.hidden){
  movie.pause()
  if(!visible && movie.currentTime>0)movie.currentTime=0
  return
 }
 startLook()
}
new IntersectionObserver(([entry])=>{
 visible=entry.isIntersecting
 syncLook()
},{threshold:[0,.1,.5]}).observe(movie)
document.addEventListener('visibilitychange',syncLook)
movie.addEventListener('canplay',startLook)
for(const event of ['touchend','click','keydown']){
 document.addEventListener(event,startLook,{passive:true})
}

const watch=new IntersectionObserver(entries=>entries.forEach(e=>{
 if(e.isIntersecting)e.target.classList.add('seen')
}),{threshold:.06})
document.querySelectorAll('section h2,.stage,.services,#contacto,article,.horizon').forEach(el=>watch.observe(el))
if(!quiet) find('#color').addEventListener('click',ev=>{
 if(ev.target.matches('button'))find('#shirt').animate([{transform:'scale(1.09) rotate(-3deg)',filter:'brightness(1.28)'},{transform:'none',filter:'none'}],{duration:650,easing:'cubic-bezier(.15,.75,.2,1)'})
})
const walks=[...document.querySelectorAll('.walk')]
let focusWalk=0, onStage=false
function selectWalk(i){
 focusWalk=i
 walks.forEach((v,j)=>{
   v.classList.toggle('front',j===i)
   if(i!==j){v.pause();return}
   if(!onStage)return
   v.currentTime=0
   v.play().catch(()=>{})
 })
}
walks.forEach(v=>v.onended=()=>{if(!quiet&&onStage&&v===walks[focusWalk]){v.currentTime=0;v.play().catch(()=>{})}})
new IntersectionObserver(([e])=>{
 onStage=e.isIntersecting
 if(onStage&&!quiet) selectWalk(focusWalk)
 else walks.forEach(v=>v.pause())
},{threshold:.2}).observe(find('#eko .stage'))
const hotel=find('#brisa iframe')
function hotelVisibility(){
 const bounds=hotel.getBoundingClientRect()
 const shown=Math.min(innerHeight,bounds.bottom)-Math.max(0,bounds.top)
 hotel.contentWindow.postMessage({hotel:shown>Math.min(bounds.height,innerHeight)*.36},location.origin)
}
window.addEventListener('message',e=>{if(e.source===hotel.contentWindow&&e.data?.brisaReady)hotelVisibility()})
window.addEventListener('scroll',hotelVisibility,{passive:true})
window.addEventListener('resize',hotelVisibility)
hotel.onload=hotelVisibility


 find('#brand').onclick=()=>find('#estudio').scrollIntoView()
 find('.filmLink').onclick=e=>{e.preventDefault();window.revisit()}
}
