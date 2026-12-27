const filmFrames=$('frames')
stage.classList.add('outfit')
let run=0
const clamp01=x=>Math.min(1,Math.max(0,x))
async function welcome(){
 finishWalk()
 const id=++run,app=$('app'),movie=$('premiere'),mark=$('wordmark')
 intro.getAnimations({subtree:true}).forEach(a=>a.cancel())
 intro.hidden=false;app.inert=true
 const end=()=>{
  if(id!==run||intro.hidden)return
  intro.hidden=true;app.inert=false;movie.pause()
  if(!reduce&&active===1&&!sheet.open)go(target-1)
 }
 const anim=(el,frames,duration,delay=0,easing='cubic-bezier(.22,.72,.25,1)')=>el.animate(frames,{duration,delay,easing,fill:'both'})
 const film=intro.querySelector('.film'),credit=intro.querySelector('.credit')
 const fallback=intro.querySelector('.shot img')
 fallback.src=outfits[1];movie.style.opacity=0
 await Promise.race([Promise.allSettled([fallback.decode(),mark.decode()]),new Promise(r=>setTimeout(r,1500))])
 if(id!==run)return
 if(reduce){anim(intro,[{opacity:1},{opacity:0}],190,1700);setTimeout(end,1900);return}
 movie.style.opacity=0;movie.muted=true;movie.currentTime=0
 movie.onplaying=()=>{if(id===run&&!intro.hidden && performance.now()-start<350)movie.style.opacity=1}
 movie.play().catch(()=>{})
 const start=performance.now()
 anim(film,[{clipPath:'inset(0 48%)'},{clipPath:'inset(0 0%)'}],560)

 intro.querySelectorAll('.cut img').forEach((im,i)=>anim(im,[{transform:'scale(1.24) translateY('+(i?6:-6)+'%)'},{transform:'scale(1.05) translateY(0)'}],2650))
 anim(mark,[{clipPath:'inset(0 0 100%)',transform:'translateY(30px)'},{clipPath:'inset(0 0 0%)',transform:'translateY(0px)'}],560,95)
 const greeting=intro.querySelector('i')
 anim(greeting,[{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'},{offset:.86,opacity:1},{opacity:0}],2750,200)
 anim(credit.querySelector('b'),[{transform:'scaleX(0)'},{transform:'scaleX(1)'}],3000,0,'linear')
 anim(credit,[{opacity:1},{opacity:0}],260,2780)
 function frame(now){
  if(id!==run||intro.hidden)return
  const elapsed=now-start
  const look=elapsed<1000?0:elapsed<2000?1:2
  if(look!==frame.look){
   frame.look=look;$('ticker').textContent='0'+(look+1)+' / 03'
   if(look){
    anim(intro.querySelector('.flash'),[{opacity:.44},{opacity:0}],200)
    fallback.src=outfits[look===1?2:0]
   }
   if(movie.style.opacity==='0')anim(fallback,[{opacity:.7},{opacity:1}],180)
  }
  if(elapsed<3000){requestAnimationFrame(frame);return}
  const logo=$('brand').querySelector('img').getBoundingClientRect(),box=mark.parentNode.getBoundingClientRect()
  const dx=logo.left+logo.width/2-box.left-box.width/2,dy=logo.top+logo.height/2-box.top-box.height/2
  anim(mark.parentNode,[{transform:'none'},{transform:'translate('+dx+'px,'+dy+'px) scale('+logo.width/box.width+')'}],670,0,'cubic-bezier(.7,0,.19,1)')
  if(!matchMedia('(max-aspect-ratio:4/5)').matches)anim(mark,[{filter:'brightness(0) invert(1)'},{filter:'brightness(0) invert(0)'}],290,280)
  anim(film,[{clipPath:'inset(0 0%)',opacity:1},{clipPath:'inset(0 50%)',opacity:.4}],650,0,'cubic-bezier(.65,0,.23,1)')
  anim($('brand'),[{opacity:0},{opacity:1}],110,590)
  anim($('scene'),[{transform:'scale(1.12)'},{transform:'scale(1)'}],690)
  setTimeout(end,690)
 }
 requestAnimationFrame(frame)
 setTimeout(end,4050)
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
panel.append(media);filmFrames.append(detailMovie)
let playing=null,queued=0,serial=0
function showDetailFilm(open){
 detailMovie.pause();detailMovie.hidden=true
 if(!open)return
 detailMovie.src=rootFor(active)+'walk.mp4?v=24'
 detailMovie.onplaying=()=>{if($('app').classList.contains('inspect'))detailMovie.hidden=false}
 detailMovie.play().catch(()=>{})
}
function runwayHint(){
 $('poses').querySelector('small').textContent='Desliza para cambiar'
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
function go(v,start=0){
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
 media.src='cross/'+a+b+'.mp4?v=24'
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
    if(stalled>440||media.error)backup()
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
