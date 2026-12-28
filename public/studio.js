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
const lookObserver=new IntersectionObserver(([entry])=>{
 if(tracking)return
 visible=entry.isIntersecting
 syncLook()
},{threshold:[0,.1,.5]})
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
const ekoObserver=new IntersectionObserver(([e])=>{
 if(tracking)return
 onStage=e.isIntersecting
 if(onStage&&!quiet) selectWalk(focusWalk)
 else walks.forEach(v=>v.pause())
},{threshold:.2})
const hotel=find('#brisa iframe')
// One scroll timeline drives the light, camera, captions and video playback.
const sequence=find('#sequence'), projects=find('#proyectos'), screen=sequence.firstElementChild
const [eko,itzo,sunset,brisa]=screen.children
const tall=matchMedia('(min-height:620px)')
let tracking=false, pending=0, lastHotel=null, lastProgress=-1
const clamp=x=>Math.min(1,Math.max(0,x))
function ramp(x,a,b){const n=clamp((x-a)/(b-a));return n*n*(3-2*n)}
function layer(el,alpha,zoom,offset,caption,enabled){
 const css=el.style
 css.setProperty('--show',alpha>0?'visible':'hidden')
 css.setProperty('--alpha',alpha)
 css.setProperty('--zoom',zoom)
 css.setProperty('--move',offset+'vw')
 css.setProperty('--shift',((1-caption)*18)+'px')
 css.setProperty('--text',caption)
 if(el.inert===enabled)el.inert=!enabled
}
function signalHotel(active,force=false){
 if(force||active!==lastHotel){
   lastHotel=active
   hotel.contentWindow?.postMessage({hotel:active},location.origin)
 }
}
function update(){
 pending=0
 const box=screen.getBoundingClientRect()
 const view=!document.hidden&&box.height>0&&box.bottom>0&&box.top<innerHeight
 const p=clamp(-sequence.getBoundingClientRect().top/Math.max(1,sequence.offsetHeight-box.height))
 if(p!==lastProgress){
   lastProgress=p
   const a=ramp(p,.085,.345), b=ramp(p,.47,.69), c=ramp(p,.725,.945)
   layer(eko,1-a*a,1+.20*a,-10*a,1-ramp(a,.06,.55),a<.44)
   layer(itzo,a*(1-b*b),1+.15*(1-a)+1.42*b,9*(1-a),ramp(a,.46,.93)*(1-ramp(b,.02,.4)),a>=.44&&b<.5)
   layer(sunset,b*(1-c*c),1+.44*(1-b)+.24*c,0,1,false)
   layer(brisa,c,1+.17*(1-c),0,ramp(c,.18,.9),c>.88)
   screen.style.setProperty('--beam',.86*Math.sin(Math.PI*a))
   screen.style.setProperty('--sweep',(a*98-49)+'%')
   screen.style.setProperty('--heat',.65*Math.sin(Math.PI*b)+.29*Math.sin(Math.PI*c))
 }
 const showEko=view&&box.top<innerHeight*.85&&p<.31
 if(showEko!==onStage){
   onStage=showEko
   if(onStage)selectWalk(focusWalk)
   else walks.forEach(v=>v.pause())
 }
 const showItzo=view&&p>.145&&p<.674
 if(showItzo!==visible){visible=showItzo;syncLook()}
 signalHotel(view&&p>.8&&box.bottom>box.height*.36)
}
function queue(){
 if(tracking){if(!pending)pending=requestAnimationFrame(update)}
 else hotelVisibility()
}
function hotelVisibility(){
 const bounds=hotel.getBoundingClientRect()
 const shown=Math.min(innerHeight,bounds.bottom)-Math.max(0,bounds.top)
 signalHotel(!document.hidden&&shown>Math.min(bounds.height,innerHeight)*.36)
}
function ready(){lastHotel=null;queue()}
function layout(){
 tracking=!quiet&&tall.matches
 projects.classList.toggle('tracking',tracking)
 lastProgress=-1
 if(!tracking){
   cancelAnimationFrame(pending);pending=0
   for(const item of screen.children)item.inert=false
   lookObserver.unobserve(movie);lookObserver.observe(movie)
   ekoObserver.unobserve(find('#eko .stage'));ekoObserver.observe(find('#eko .stage'))
 }
 queue()
}
window.addEventListener('message',e=>{if(e.source===hotel.contentWindow&&e.origin===location.origin&&e.data?.brisaReady)ready()})
window.addEventListener('scroll',queue,{passive:true})
window.addEventListener('resize',queue)
document.addEventListener('visibilitychange',queue)
new ResizeObserver(queue).observe(sequence)
tall.addEventListener('change',layout)
hotel.onload=ready
layout()
 find('#brand').onclick=()=>find('#estudio').scrollIntoView()
 find('.filmLink').onclick=e=>{e.preventDefault();window.revisit()}
}
