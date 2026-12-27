const filmFrames=$('frames')
stage.classList.add('outfit')
let run=0
const clamp01=x=>Math.min(1,Math.max(0,x))
async function welcome(){
 finishWalk()
 const id=++run,app=$('app'),brand=$('brand'),mark=$('wordmark')
 const bg=intro.querySelector('.silk'),sig=intro.querySelector('.signature'),text=sig.querySelector('svg'),ink=mark.parentNode
 intro.getAnimations({subtree:true}).forEach(a=>a.cancel())
 ink.classList.remove('glow')
 intro.hidden=false;app.inert=true
 const end=()=>{
  if(id!==run||intro.hidden)return
  intro.hidden=true;app.inert=false
  if(!reduce&&active===1&&!playing&&!sheet.open)go(target-1)
 }
 const anim=(el,frames,duration,delay=0,easing='cubic-bezier(.2,.73,.21,1)')=>el.animate(frames,{duration,delay,easing,fill:'both'})

 // Prepare the first crossing while the wordmark is still forming.
 const enter=!reduce&&active===1&&!sheet.open
 if(enter){
  media.src='cross/10.mp4?v=24'
  media.load()
  sheets['01'].decode().catch(()=>{})
 }
 const box=sig.getBoundingClientRect(),logo=brand.querySelector('img').getBoundingClientRect()
 const dx=logo.left+logo.width/2-box.left-box.width/2,dy=logo.top+logo.height/2-box.top-box.height/2
 const glide='cubic-bezier(.67,0,.18,1)'
 // Draw the visible part of each stroke, including on phones without SVG dash animation.
 const group=text.querySelector('g')
 group.querySelector('.nib')?.remove()
 const strokes=Array.from(group.querySelectorAll('path'),(p,i)=>{
  const d=p.dataset.full||p.getAttribute('d')
  p.dataset.full=d
  p.setAttribute('d',d)
  const len=p.getTotalLength(),n=Math.ceil(len/2)
  const points=Array.from({length:n+1},(_,k)=>{
   const pt=p.getPointAtLength(k*len/n)
   return pt.x.toFixed(2)+','+pt.y.toFixed(2)
  })
  p.setAttribute('d','')
  return {p,d,n,points,ms:[340,135,875,245,160,180,48,48][i]}
 })
 const nib=document.createElementNS('http://www.w3.org/2000/svg','circle')
 nib.setAttribute('class','nib');nib.setAttribute('r',4.7)
 nib.style.visibility='hidden';group.append(nib)
 ink.style.visibility='hidden'
 document.documentElement.classList.remove('opening')
 text.style.transform=reduce?'none':'translateY(105%) scale(1.18)'
 if(!reduce)anim(bg.firstChild,[{transform:'translateX(-21%) rotate(-27deg)'},{transform:'translateX(21%) rotate(-17deg)'}],4250,0,'ease-in-out')
 await new Promise(done=>{
  let previous=0,elapsed=-95,index=0
  function write(now){
   if(id!==run||intro.hidden){done();return}
   if(previous&&!document.hidden)elapsed+=Math.min(45,now-previous)
   previous=now
   while(index<strokes.length&&elapsed>=strokes[index].ms){
    const s=strokes[index++];s.p.setAttribute('d',s.d);elapsed-=s.ms
   }
   if(index===strokes.length){nib.remove();done();return}
   if(elapsed>=0){
    const s=strokes[index],k=Math.max(1,Math.floor(s.n*elapsed/s.ms))
    s.p.setAttribute('d','M'+s.points.slice(0,k+1).join(' '))
    if(!reduce&&index<6){
     const [x,y]=s.points[k].split(',')
     nib.style.visibility='visible'
     nib.setAttribute('cx',Number(x)+(index===5?26:0));nib.setAttribute('cy',y)
    }else nib.style.visibility='hidden'
   }
   requestAnimationFrame(write)
  }
  requestAnimationFrame(write)
 })
 if(id!==run||intro.hidden)return
 ink.style.visibility='visible'
 if(reduce){
  anim(ink,[{opacity:0},{opacity:1}],260)
  anim(intro,[{opacity:1},{opacity:0}],270,890);setTimeout(end,1170);return
 }
 ink.classList.add('glow')
 anim(text,[{transform:text.style.transform},{transform:'none'}],490,0,glide)
 anim(ink,[{clipPath:'inset(0 100% 0 0)',transform:'translateY(10%) scale(1.06)'},{clipPath:'inset(0 0% 0 0)',transform:'none'}],510,95,'cubic-bezier(.4,0,.16,1)')
 anim(group,[{opacity:1},{opacity:0}],340,710,'ease-in')
 anim(text,[{transform:'none'},{transform:'translateY(210%) scale(.22)'}],510,570,glide).effect.updateTiming({fill:'forwards'})
 const lift=anim(sig,[{transform:'none'},{transform:'translate('+dx+'px,'+dy+'px) scale('+logo.width/box.width+')'}],1320,970,'cubic-bezier(.52,0,.22,1)')
 // Feather the wine layer across the full viewport, independently of the logo.
 anim(bg,[{maskPosition:'50% 0%',opacity:1},{maskPosition:'50% 100%',opacity:0}],1390,910,'cubic-bezier(.35,0,.42,1)')
 anim(mark,[{filter:'brightness(0) invert(1) sepia(.22)'},{filter:'brightness(0)'}],215,1520)
 anim(brand,[{opacity:0},{opacity:1}],100,2230)
 anim($('scene'),[{transform:'translateY(3%) scale(1.06)'},{transform:'none'}],1390,930,'ease-out')
 app.querySelectorAll('nav,footer,header > :not(#brand)').forEach(el=>anim(el,[{opacity:0},{opacity:1}],450,1780))
 function cue(){
  if(id!==run||intro.hidden)return
  if((lift.currentTime||0)<930){requestAnimationFrame(cue);return}
  if(enter&&!playing&&active===1&&!sheet.open)go(target-1,0,true)
 }
 requestAnimationFrame(cue)
 lift.finished.then(()=>setTimeout(end,55),()=>{})
 setTimeout(end,2900)
}
const panel=document.createElement('div')
panel.className='screen'
stage.append(panel)
const stills=looks.map((a,i)=>{
 const img=new Image();img.alt=a.name;img.src='cross/'+i+'.webp?v=24'
 panel.append(img);return img
})
const sheets={}
for(const code of ['01','12','20']){
 const img=new Image();img.src='cross/'+code+'-sheet.webp?v=24';sheets[code]=img
}
const canvas=document.createElement('canvas')
canvas.width=360;canvas.height=480;canvas.hidden=true
const ctx=canvas.getContext('2d')
panel.append(canvas)
function player(){
 const v=document.createElement('video')
 v.muted=v.defaultMuted=v.playsInline=true
 for(const attr of ['playsinline','webkit-playsinline','muted','disablepictureinpicture'])v.setAttribute(attr,'')
 v.preload='auto';v.hidden=true
 return v
}
const media=player(),detailMovie=player()
panel.append(media)
let playing=null,queued=0,serial=0
let detailToken=0
function showDetailFilm(open){
 const id=++detailToken
 function reset(){
  if(id!==detailToken)return
  detailMovie.pause()
  detailMovie.onplaying=null
  detailMovie.remove()
  filmFrames.querySelector('.motion')?.remove()
  filmFrames.classList.remove('hasFilm')
 }
 if(!open){
  setTimeout(reset,reduce?0:620)
  return
 }
 reset()
 const root=rootFor(active)
 // Each explicit selection starts an independent animated image inside the sheet.
 const motion=new Image()
 motion.className='motion'
 motion.alt=looks[active].name
 motion.fetchPriority='high'
 motion.onload=()=>{
  if(id!==detailToken)return
  filmFrames.append(motion)
  filmFrames.classList.add('hasFilm')
 }
 motion.onerror=()=>{
  if(id!==detailToken)return
  detailMovie.hidden=false
  detailMovie.loop=true
  filmFrames.append(detailMovie)
  detailMovie.onplaying=()=>{if(id===detailToken)filmFrames.classList.add('hasFilm')}
  detailMovie.src=root+'walk.mp4?v=24'
  detailMovie.play().catch(reset)
 }
 motion.src=root+'motion.webp?v=32'
}
function runwayHint(){
 $('poses').querySelector('small').textContent='Usa las flechas'
}
function resting(){
 stills.forEach((img,i)=>img.hidden=i!==active)
}
function previewStep(a,b,t){
 const forward=mod(a+1)===b
 const img=sheets[forward?''+a+b:''+b+a]
 if(!img?.naturalWidth)return false
 const n=Math.round(16*clamp01(forward?t:1-t))
 ctx.drawImage(img,n%5*360,Math.floor(n/5)*480,360,480,0,0,360,480)
 canvas.hidden=false
 return true
}
function clearStep(){
 canvas.hidden=true
 media.hidden=true
}
function resetPlayer(){
 serial++;cancelAnimationFrame(raf)
 media.onended=media.onplaying=media.onerror=media.onloadedmetadata=null
 media.pause();clearStep();playing=null
}
function land(v){
 resetPlayer()
 pos=target=v;draw();resting();runwayHint()
 const d=queued;queued=0
 if(d)go(target+d)
}
function finishWalk(){
 queued=0
 if(playing)land(target)
 else clearStep()
}
function go(v,start=0,opening=false){
 if(playing){queued=Math.sign(v-target);return}
 const a=active,b=mod(v)
 if(a===b){clearStep();return}
 const token=++serial
 playing={a,b};target=v;caption(b)
 const hint=$('poses').querySelector('small')
 hint.textContent='Pasarela · '+looks[b].color
 const duration=1375
 let fallback=false,progress=start,last=performance.now(),stalled=0,previous=-1
 function backup(){
  if(token!==serial||fallback)return
  fallback=true;media.hidden=true;media.pause()
  previewStep(a,b,progress)
 }
 media.onerror=backup
 media.onended=()=>{if(token===serial&&!fallback)land(v)}
 media.onplaying=()=>{
  if(token!==serial||fallback)return
  if(media.currentTime+.02>=start*1.375)media.hidden=false
 }
 media.onloadedmetadata=()=>{if(start>0&&!fallback)media.currentTime=start*media.duration}
 if(!opening)media.src='cross/'+a+b+'.mp4?v=24'
 media.muted=true
 media.play().catch(backup)
 function tick(now){
  if(token!==serial)return
  const dt=Math.min(90,Math.max(0,now-last));last=now
  if(!document.hidden){
   if(!fallback){
    const time=media.currentTime
    if(time>previous+.002){stalled=0;previous=time}
    else stalled+=dt
    if(media.readyState>=2&&!media.seeking&&time>=start*1.375-.01&&time>0){
     media.hidden=false;canvas.hidden=true;progress=Math.max(progress,time/1.375)
    }
    if(stalled>(opening?125:440)||media.error)backup()
   }
   if(fallback){
    progress+=dt/duration
    previewStep(a,b,progress)
    if(progress>=1){land(v);return}
   }
  }
  raf=requestAnimationFrame(tick)
 }
 raf=requestAnimationFrame(tick)
}
