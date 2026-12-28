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
 function release(){
   if(ended||!started)return
   if(!window.buildStudio){addEventListener('load',release,{once:true});return}
   ended=true;clearTimeout(timer);clearInterval(paint)
   film.pause()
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
   cinema.classList.add('exit')
   cinema.inert=true
   $('#estudio').focus({preventScroll:true})
   fade=setTimeout(()=>{cinema.hidden=true},950)
 }
 function soundIcon(){
   film.muted=muted
   audio.setAttribute('aria-label',muted?'Activar sonido':'Silenciar')
   $('#wave').setAttribute('d',muted?'M16 9l6 6m0-6-6 6':'M16 8q4 4 0 8m3-11q7 7 0 14')
 }
 function fallback(){
   if(ended||document.hidden)return
   clearTimeout(timer)
   started=false
   music(false)
   start.hidden=false;audio.hidden=true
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
   clearTimeout(timer);start.hidden=true;audio.hidden=false;soundIcon()
   clearInterval(paint)
   paint=setInterval(()=>{if(ctx&&film.readyState>=2)ctx.drawImage(film,0,0,40,64)},83)
 }
 film.onended=release
 film.onerror=release
 film.onwaiting=watch
 film.ontimeupdate=()=>{if(started&&!ended&&!bed&&film.currentTime>film.duration-3.5)music(true)}
 audio.onclick=()=>{muted=!muted;soundIcon();if(!muted)unlock();music(bed)}
 start.onclick=()=>{if(started)return;unlock();soundIcon();play()}
 document.addEventListener('visibilitychange',()=>{
   if(!started)return
   if(document.hidden){clearTimeout(timer);film.pause();engine?.suspend().catch(()=>{})}
   else {unlock();if(!ended)play()}
 })
 window.revisit=()=>{
   clearTimeout(fade)
   unlock();music(false)
   $('#site').hidden=true;root.classList.add('screening')
   cinema.hidden=false;cinema.inert=false;cinema.classList.remove('exit')
   ended=false;film.currentTime=0;soundIcon();play()
 }
})()
