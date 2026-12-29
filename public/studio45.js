window.buildStudio=()=>{
const find=s=>document.querySelector(s)
function group(id,run){
 const buttons=[...find(id).children]
 buttons.forEach((b,i)=>b.onclick=()=>{buttons.forEach(t=>t.setAttribute('aria-pressed',t===b));run(i,b.textContent)})
}
group('#color',(i,n)=>{const im=find('#shirt');im.src=['negro.webp','crema.webp','moka.webp'][i];im.alt='Franela EKO · '+n;selectWalk(i)})
const link=i=>find('#send').href='https://wa.me/584148762790?text='+encodeURIComponent('Hola, NETZORO. Me interesa '+['un catálogo interactivo','un recorrido virtual','desarrollar software a medida'][i]+' para mi negocio. ¿Podemos conversar?')
group('#topics',link);link(0)
const stage=find('#itzo .stage'), label=find('#runLabel')
const looks=[
 ['white','Blanco',28,58,[70,69,67,65,63,59,56,52,49,47,46,45,45,44,44,44]],
 ['black','Negro',24,54,[68,67,65,63,59,56,52,49,46,44,44,44,44,44,44]],
 ['cocoa','Chocolate',19,40,[50,50,49,48,47,46,45,45,45,45,45]]
]
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const pool=Array.from({length:4},()=>{
 const c=document.createElement('canvas')
 c.width=432;c.height=768;c.setAttribute('aria-hidden','true');stage.append(c)
 return {c,ctx:c.getContext('2d'),key:''}
})
let queued=0,visible=false, pos=1, current=1, runFrame,delay,loading=false, runReady=false,moving=false
const bank={},mod=i=>((i%3)+3)%3
function drawRun(v){
 const h=Math.min(stage.clientHeight-54,stage.clientWidth*1.36),gap=Math.min(stage.clientWidth*.354,h*.51)
 const b=Math.floor(v)
 for(let i=b-1;i<=b+2;i++){
  let x=i-v,d=Math.abs(x),j=mod(i),s=pool[(i%4+4)%4],{c,ctx}=s
  c.hidden=d>=1.46
  if(c.hidden)continue
  let [id,name,cue,end,axis]=looks[j],n=Math.round(cue-Math.min(1,Math.max(-1,x))*(x>=0?cue:end-cue))
  let img=bank[id+(n>>3)]
  if(!img?.naturalWidth){if(!s.key.startsWith(id))c.hidden=true;continue}
  if(s.key!==id+n){
   let k=n>>2,center=axis[k]+((axis[k+1]??axis[k])-axis[k])*(n%4)/4,dx=Math.round((45-center)*4.8)
   ctx.clearRect(0,0,432,768)
   ctx.drawImage(img,n%4*432,((n>>2)%2)*768,432,768,dx,0,432,768)
   const g=ctx.createLinearGradient(0,0,432,0)
   g.addColorStop(Math.max(0,dx/432),'transparent');g.addColorStop(.31,'black')
   g.addColorStop(Math.min(.69,.92+dx/432),'black');g.addColorStop(Math.min(1,1+dx/432),'transparent')
   ctx.globalCompositeOperation='destination-in';ctx.fillStyle=g;ctx.fillRect(0,0,432,768);ctx.globalCompositeOperation='source-over';s.key=id+n
  }
  const t=Math.min(1,d),depth=t*t*(3-2*t)
  c.style.height=h+'px';c.style.width=h*.5625+'px'
  c.style.transform='translate(-50%,-50%) translate3d('+x*gap+'px,'+(-h*.027*depth)+'px,0) scale('+(1-.34*depth)+')'
  c.style.zIndex=d<=.5?3:1
  c.style.maskComposite='intersect';c.style.maskImage='linear-gradient(transparent,black 7% 94%,transparent),linear-gradient(90deg,transparent,black '+(29*(1-depth))+'%,black '+(71+29*depth)+'%,transparent)'
  c.style.opacity=(1-.045*depth)*Math.min(1,(1.46-d)/.46)
 }
 label.textContent='0'+(mod(Math.round(v))+1)+'  /  '+looks[mod(Math.round(v))][1]
}
function schedule(ms=2650){
 clearTimeout(delay)
 if(runReady&&visible&&!document.hidden&&!reduced.matches)delay=setTimeout(()=>advance(1,false),ms)
}
function advance(dir,manual=true){
 if(!visible)return
 if(!runReady||moving){if(manual)queued=dir;return}
 clearTimeout(delay);moving=true
 let start=performance.now(),from=current
 function step(now){
  const t=reduced.matches?1:Math.min(1,Math.max(0,(now-start)/1280))
  pos=from+dir*(.44*t+.56*t*t*(3-2*t));drawRun(pos)
  if(t<1)runFrame=requestAnimationFrame(step)
  else {current=pos=from+dir;moving=false;if(queued){const d=queued;queued=0;advance(d);return}schedule(manual?5100:2400)}
 }
 step(start)
}
async function loadRun(){
 if(loading)return
 loading=true
 const order=['black3','white7','cocoa0']
 for(const [id,,,end] of looks)for(let k=0;k<=end>>3;k++)if(!order.includes(id+k))order.push(id+k)
 async function worker(){
  while(order.length){
   const key=order.shift(),im=new Image()
   im.src='run45/'+key+'.webp'
   try{await im.decode();bank[key]=im;if(visible&&!moving)drawRun(pos)}catch{}
  }
 }
 await Promise.all(Array.from({length:4},worker))
 runReady=true;syncLook();if(visible&&queued){const d=queued;queued=0;advance(d)}
}
function syncLook(){
 clearTimeout(delay)
 if(!visible||document.hidden){cancelAnimationFrame(runFrame);queued=0;moving=false;current=pos=Math.round(pos);return}
 loadRun();drawRun(pos);if(!moving)schedule(1200)
}
find('#prevRun').onclick=()=>advance(-1)
find('#nextRun').onclick=()=>advance(1)
stage.addEventListener('click',e=>{
 if(e.target.closest('button'))return
 const x=(e.clientX-stage.getBoundingClientRect().left)/stage.getBoundingClientRect().width
 if(x<.31||x>.69)advance(x<.31?-1:1)
})
new ResizeObserver(()=>{if(visible)drawRun(pos)}).observe(stage)
document.addEventListener('visibilitychange',syncLook)
const watch=new IntersectionObserver(entries=>entries.forEach(e=>{
 if(e.isIntersecting)e.target.classList.add('seen')
}),{threshold:.06})
document.querySelectorAll('section h2,.stage,.services,#contacto,article,.horizon').forEach(el=>watch.observe(el))
find('#color').addEventListener('click',ev=>{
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
walks.forEach(v=>v.onended=()=>{if(onStage&&v===walks[focusWalk]){v.currentTime=0;v.play().catch(()=>{})}})
const hotel=find('#brisa iframe')
// One scroll timeline drives the light, camera, captions and video playback.
const sequence=find('#sequence'), projects=find('#proyectos'), screen=sequence.firstElementChild
const [eko,itzo,sunset,brisa,chill,cargo]=screen.children
const contact=find('#contacto')
const span=2.32
const last=()=>sequence.offsetHeight-screen.offsetHeight
find('header a[href="#contacto"]').addEventListener('click',e=>{
 e.preventDefault()
 window.scrollTo({top:scrollY+sequence.getBoundingClientRect().top+last(),behavior:'smooth'})
})
let pending=0, lastHotel=null, lastProgress=-1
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
 const p=span*clamp(-sequence.getBoundingClientRect().top/Math.max(1,sequence.offsetHeight-box.height))
 if(p!==lastProgress){
   lastProgress=p
   const a=ramp(p,.085,.345), b=ramp(p,.47,.69), c=ramp(p,.725,.945)
   layer(eko,1-a*a,1+.20*a,-10*a,1-ramp(a,.06,.55),a<.44)
   layer(itzo,a*(1-b*b),1+.15*(1-a)+1.42*b,9*(1-a),ramp(a,.46,.93)*(1-ramp(b,.02,.4)),a>=.44&&b<.5)
   layer(sunset,b*(1-c*c),1+.44*(1-b)+.24*c,0,1,false)
   const d=ramp(p,1.12,1.39), e=ramp(p,1.57,1.85), f=ramp(p,2.01,2.28)
   const light=x=>Math.sin(Math.PI*x)
   layer(brisa,c*(1-d*d),1+.17*(1-c)+.48*d,0,ramp(c,.18,.9)*(1-ramp(d,.04,.44)),c>.88&&d<.06)
   layer(chill,d*(1-e*e),1+.50*(1-d)+.21*e,5*(1-d)-8*e,ramp(d,.45,.98)*(1-ramp(e,.06,.52)),d>.52&&e<.45)
   layer(cargo,e*(1-f*f),1+.28*(1-e)+.65*f,5*(1-e),ramp(e,.38,.94)*(1-ramp(f,.02,.46)),e>.45&&f<.45)
   layer(contact,f,1,0,ramp(f,.2,.93),f>.72)
   contact.style.setProperty('--end',f)
   const sweep=e>0?e:a
   screen.style.setProperty('--beam',.86*light(a)+.74*light(e))
   screen.style.setProperty('--sweep',(sweep*98-49)+'%')
   screen.style.setProperty('--heat',.65*light(b)+.29*light(c)+.54*light(d)+.42*light(f))
   screen.style.setProperty('--glint',(f>0?67:50)+'%')
 }
 const showEko=view&&box.top<innerHeight*.85&&p<.31
 if(showEko!==onStage){
   onStage=showEko
   if(onStage)selectWalk(focusWalk)
   else walks.forEach(v=>v.pause())
 }
 if(showEko&&!loading)loadRun()
 const showItzo=view&&p>.145&&p<.674
 if(showItzo!==visible){visible=showItzo;syncLook()}
 signalHotel(view&&p>.8&&p<1.33&&box.bottom>box.height*.36)
}
function queue(){
 if(!pending)pending=requestAnimationFrame(update)
}
function ready(){lastHotel=null;queue()}
screen.append(contact)
projects.classList.add('tracking')
window.addEventListener('message',e=>{if(e.source===hotel.contentWindow&&e.origin===location.origin&&e.data?.brisaReady)ready()})
window.addEventListener('scroll',queue,{passive:true})
window.addEventListener('resize',queue)
document.addEventListener('visibilitychange',queue)
new ResizeObserver(queue).observe(sequence)
hotel.onload=ready
queue()
 find('#brand').onclick=()=>find('#estudio').scrollIntoView()
 find('.filmLink').onclick=e=>{e.preventDefault();window.revisit()}
}

