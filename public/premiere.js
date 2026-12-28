(()=>{
 const $=s=>document.querySelector(s),film=$('#film'),root=document.documentElement,cinema=$('#cinema'),audio=$('#audio'),start=$('#start')
 const ctx=$('#glow').getContext('2d')
 let mounted=false,ended=false,trying=false,timer,fade,paint
 history.scrollRestoration='manual'
 function release(){
   if(ended)return
   if(!window.buildStudio){addEventListener('load',release,{once:true});return}
   ended=true;clearTimeout(timer);clearInterval(paint)
   film.pause()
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
   audio.setAttribute('aria-label',film.muted?'Activar sonido':'Silenciar')
   $('#wave').setAttribute('d',film.muted?'M16 9l6 6m0-6-6 6':'M16 8q4 4 0 8m3-11q7 7 0 14')
 }
 function fallback(){
   if(ended||document.hidden)return
   start.hidden=false;audio.hidden=true
 }
 function watch(){
   clearTimeout(timer)
   timer=setTimeout(()=>{if(!ended&&!document.hidden){if(film.paused)fallback();else release()}},13000)
 }
 async function play(){
   if(trying||ended||document.hidden)return
   trying=true;watch()
   try{await film.play()}
   catch(e){
    if(!document.hidden&&!ended){
     film.muted=true;soundIcon()
     try{await film.play()}catch{fallback()}
    }
   }finally{trying=false}
 }
 film.onplaying=()=>{
   clearTimeout(timer);start.hidden=true;audio.hidden=false;soundIcon()
   clearInterval(paint)
   paint=setInterval(()=>{if(ctx&&film.readyState>=2)ctx.drawImage(film,0,0,40,64)},83)
 }
 film.onended=release
 film.onerror=release
 film.onwaiting=watch
 film.ontimeupdate=()=>{if(film.currentTime>film.duration-1.5)audio.hidden=true}
 audio.onclick=()=>{film.muted=!film.muted;soundIcon();if(film.paused)play()}
 start.onclick=()=>{film.muted=false;play()}
 document.addEventListener('visibilitychange',()=>{
   if(ended)return
   if(document.hidden){clearTimeout(timer);film.pause()}
   else play()
 })
 window.revisit=()=>{
   clearTimeout(fade)
   $('#site').hidden=true;root.classList.add('screening')
   cinema.hidden=false;cinema.inert=false;cinema.classList.remove('exit')
   ended=false;film.currentTime=0;film.muted=false;play()
 }
 if(film.error)release()
 else play()
})()
