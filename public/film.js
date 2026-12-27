const filmFrames=$('frames'),strip=$('strip'),reel=$('reel')
stage.classList.add('outfit')
let run=0,track=null
const ease=t=>t*t*(3-2*t),clamp01=x=>Math.min(1,Math.max(0,x))
function welcome(){
 finishWalk()
 cancelAnimationFrame(settle);paintAngle(0)
 const id=++run
 const app=$('app')
 intro.hidden=false
 intro.getAnimations?.({subtree:true}).forEach(a=>a.cancel())
 app.inert=true
 strip.style.transform="none";
 const seq=[[1,1],[2,0],[1,2],[0,1],[2,0],[active,0]]
 strip.replaceChildren(...seq.map(([j,k])=>{
   const pic=new Image()
   pic.src=bases[k][j].src;pic.alt=''
   return pic
 }))
 const finish=()=>{
   if(id!==run||intro.hidden)return
   intro.hidden=true;app.inert=false
   if(active===1&&!reduce&&!sheet.open&&!app.classList.contains('inspect'))go(target-1)
   if(!reduce){
    for(const selector of ['header','.switch','nav','footer']){
     app.querySelector(selector).animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:400,easing:'ease-out'})
    }
   }
 }
 if(reduce){strip.replaceChildren(strip.lastChild);$('ticker').textContent=store.brand;setTimeout(finish,850);return}
 const opts={duration:580,easing:'cubic-bezier(.19,.8,.2,1)',fill:'both'}
 for(const [k,el] of [...intro.querySelectorAll('em,:scope>img')].entries()){
  el.animate([{opacity:0,transform:'translateY(18px)',letterSpacing:'.14em'},{opacity:1,transform:'none',letterSpacing:'normal'}],{...opts,delay:k*85})
 }
 reel.animate([{clipPath:'inset(50% 0)',opacity:.2},{clipPath:'inset(0)',opacity:1}],opts)
 const started=performance.now()
 function film(now){
  if(id!==run||document.hidden)return
  const elapsed=now-started
  const f=clamp01((elapsed-320)/1480)*5
  const n=Math.floor(f),phase=f-n
  const scroll=n+ease(clamp01((phase-.42)/.58))
  strip.style.transform='translateY('+(-scroll*100)+'%)'
  $('ticker').textContent='0'+(Math.round(scroll)+1)+'   /   06'
  if(f<5){requestAnimationFrame(film);return}
  const box=reel.getBoundingClientRect(),dest=filmFrames.getBoundingClientRect()
  const dx=dest.left+dest.width/2-box.left-box.width/2
  const dy=dest.top+dest.height/2-box.top-box.height/2
  const scale=dest.height/box.height
  for(const el of intro.querySelectorAll('em,:scope>img,small'))el.animate([{opacity:1},{opacity:0,transform:'translateY(-15px)'}],{duration:220,fill:'forwards'})
  reel.animate([{transform:'none'},{transform:'translate('+dx+'px,'+dy+'px) scale('+scale+')'}],{duration:680,easing:'cubic-bezier(.72,0,.16,1)',fill:'forwards'})
  const exit=intro.animate([{opacity:1,background:'#faf7f0'},{offset:.72,opacity:1,background:'#efc1a9'},{opacity:0,background:'#efc1a9'}],{duration:780,fill:'both'})
  exit.onfinish=finish;setTimeout(finish,950)
 }
 requestAnimationFrame(film)
}

const panel=document.createElement('div')
panel.className='screen'
stage.append(panel)
const stills=looks.map((a,i)=>{
 const img=new Image();img.alt=a.name;img.src='cross/'+i+'.webp?v=23'
 panel.append(img);return img
})
const sheets={}
for(const code of ['01','12','20']){
 const img=new Image();img.src='cross/'+code+'-sheet.webp?v=23';sheets[code]=img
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
 detailMovie.src=rootFor(active)+'walk.mp4?v=23'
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
 media.src='cross/'+a+b+'.mp4?v=23'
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
