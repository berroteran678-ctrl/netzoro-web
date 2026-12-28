(()=>{
 const $=s=>document.querySelector(s),film=$('#film'),root=document.documentElement,cinema=$('#cinema'),audio=$('#audio'),start=$('#start')
 const ctx=$('#glow').getContext('2d')
 let mounted=false,ended=false,started=false,timer,fade,paint,muted=false
 let engine,gain,source,buffer,bed=false
 history.scrollRestoration='manual'
 function unlock(){
   if(!engine){
     const AudioEngine=window.AudioContext||window.webkitAudioContext
     if(!AudioEngine)return
     engine=new AudioEngine()
     gain=engine.createGain()
     gain.gain.value=0
     gain.connect(engine.destination)
     fetch('fondo.mp3').then(r=>r.arrayBuffer()).then(b=>engine.decodeAudioData(b)).then(data=>{
       buffer=data
       if(bed)music(true)
     }).catch(()=>{})
   }
   if(engine.state!=='running')engine.resume().catch(()=>{})
 }
 function music(on){
   bed=on
   if(!gain||!buffer)return
   if(on&&!source){
     source=engine.createBufferSource()
     source.buffer=buffer
     source.loop=true
     source.connect(gain)
     source.start()
   }
   const now=engine.currentTime
   gain.gain.cancelScheduledValues(now)
   gain.gain.setTargetAtTime(on&&!muted?2.4:0,now,on && !muted ? 0.6 : 0.04)
   if(!on&&source){source.stop(now+.2);source=null}
 }
 let flight
 function clearFlight(){
   flight?.cancel()
   flight=null
   cinema.classList.remove('docking')
   $('#site').classList.remove('docking')
 }
 function flyToHeader(site){
   // Bounds of the N in the 540 x 960 closing frame, accounting for object-fit.
   const box=film.getBoundingClientRect()
   const fit=getComputedStyle(film).objectFit==='cover'?Math.max:Math.min
   const unit=fit(box.width/540,box.height/960)
   const x=box.left+box.width/2, y=box.top+box.height/2-106*unit
   const logo=$('#brand img')
   const dest=logo.getBoundingClientRect()
   if(!dest.width||!unit||!logo.animate)return false
   const dx=x-dest.left-dest.width/2, dy=y-dest.top-dest.height/2
   const scale=142*unit/dest.width
   // Cover only the baked-in mark, leaving the closing text to dissolve.
   for(const [key,value] of Object.entries({cx:x,cy:y,cw:152*unit,ch:132*unit})){
     cinema.style.setProperty('--'+key,value+'px')
   }
   cinema.classList.add('docking')
   site.classList.add('docking')
   const mobile=innerWidth<=700
   flight=logo.animate(mobile?[
     {transform:'translate('+dx+'px,'+dy+'px) scale('+scale+')'},
     {transform:'translate('+dx+'px,'+(dy+14)+'px) scale('+(scale*1.32)+')',offset:.25},
     {transform:'translate('+(dx*.76)+'px,'+(dy*.53)+'px) scale('+(scale*.9)+')',offset:.63},
     {transform:'translate(0,0) scale(1)'}
   ]:[
     {transform:'translate('+dx+'px,'+dy+'px) scale('+scale+')'},
     {transform:'translate(0,0) scale(1)'}
   ],{duration:mobile?1840:1350,easing:'cubic-bezier(.58,.02,.17,1)',fill:'both'})
   return true
 }
 function release(){
   if(ended||!started)return
   if(!window.buildStudio){addEventListener('load',release,{once:true});return}
   ended=true;cancelAnimationFrame(frame);clearTimeout(timer);clearInterval(paint)
   const closing=!reduced.matches && !film.error && film.currentTime>film.duration-.6
   if(!closing)film.pause()
   music(true)
   audio.hidden=false
   const site=$('#site')
   site.hidden=false
   if(!mounted){
     site.append($('#pages').content.cloneNode(true))
     window.buildStudio();mounted=true
   }
   root.classList.remove('screening')
   window.scrollTo({top:0,behavior:'instant'})
   const flying=closing && flyToHeader(site)
   cinema.classList.add('exit')
   cinema.inert=true
   $('#estudio').focus({preventScroll:true})
   fade=setTimeout(()=>{cinema.hidden=true;film.pause();clearFlight()},flying?(innerWidth<=700?1900:1400):950)
 }
 function soundIcon(){
   film.muted=muted
   audio.setAttribute('aria-label',muted?'Activar sonido':'Silenciar')
   $('#wave').setAttribute('d',muted?'M16 9l6 6m0-6-6 6':'M16 8q4 4 0 8m3-11q7 7 0 14')
 }
 const mark=start.querySelector('img'),word=start.querySelector('.signature span'),invite=start.querySelector('.invite')
 const reduced={matches:matchMedia('(prefers-reduced-motion: reduce)').matches}
 const effects=$('#effects')
 effects.hidden=!reduced.matches
 effects.querySelector('input').onchange=e=>{
   reduced.matches=!e.target.checked
   root.classList.toggle('cinematic',e.target.checked)
 }
 let frame
 function resetOpening(){
   cancelAnimationFrame(frame)
   start.classList.remove('depart')
   for(const item of [start,mark,word,invite])item.removeAttribute('style')
   start.hidden=false
 }
 function approach(){
   cancelAnimationFrame(frame)
   if(start.hidden)return
   start.classList.add('depart')
   const box=mark.getBoundingClientRect()
   const lift=start.clientHeight/2-box.top-box.height/2
   const scale=Math.min(10,Math.max(5,start.clientWidth/box.width*1.24))
   const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
   function draw(){
     const t=film.currentTime
     if(t>=.81||ended){start.hidden=true;audio.hidden=false;return}
     const mobile=innerWidth<=700
     const u=Math.min(1,t/.81)
     invite.style.opacity=1-ease(t/.17)
     word.style.opacity=1-ease(t/.32)
     if(!reduced.matches){
       word.style.transform='translateY('+(28*u)+'px) scale('+(1+.38*u)+')'
       mark.style.transform='translateY('+(lift*ease(t/(mobile ? .46 : .62)))+'px) scale('+(1+.34*u+(scale-1.34)*u*u*(mobile?1:u))+')'
       start.style.setProperty('--flare',String(ease((t-.24)/.31)*(1-ease((t-.55)/.24))))
     }
     start.style.opacity=1-ease((t-(mobile ? .43 : .366))/(mobile ? .38 : .444))
     frame=requestAnimationFrame(draw)
   }
   draw()
 }
 function fallback(){
   if(ended||document.hidden)return
   clearTimeout(timer)
   started=false
   music(false)
   resetOpening();audio.hidden=true
 }
 function watch(){
   clearTimeout(timer)
   timer=setTimeout(()=>{if(started&&!ended&&!document.hidden){if(film.paused)fallback();else release()}},13000)
 }
 function play(){
   if(ended||document.hidden)return
   started=true
   if(film.error){release();return}
   watch()
   film.play().catch(fallback)
 }
 film.onplaying=()=>{
   clearTimeout(timer);soundIcon()
   if(!start.hidden&&!start.classList.contains('depart'))approach()
   clearInterval(paint)
   paint=setInterval(()=>{if(ctx&&film.readyState>=2)ctx.drawImage(film,0,0,40,64)},83)
 }
 film.onended=release
 film.onerror=release
 film.onwaiting=watch
 film.ontimeupdate=()=>{
   if(!started||ended)return
   if(!bed&&film.currentTime>film.duration-3.5)music(true)
   if(!reduced.matches&&film.currentTime>film.duration-.48)release()
 }
 audio.onclick=()=>{muted=!muted;soundIcon();if(!muted)unlock();music(bed)}
 start.onclick=()=>{if(started)return;effects.hidden=true;unlock();soundIcon();play()}
 document.addEventListener('visibilitychange',()=>{
   if(!started)return
   if(document.hidden){clearTimeout(timer);film.pause();engine?.suspend().catch(()=>{})}
   else {unlock();if(!ended)play()}
 })
 window.revisit=()=>{
   clearTimeout(fade);clearFlight()
   unlock();music(false)
   $('#site').hidden=true;root.classList.add('screening')
   cinema.hidden=false;cinema.inert=false;cinema.classList.remove('exit')
   ended=false;resetOpening();audio.hidden=true;film.currentTime=0;soundIcon();play()
 }
})()
