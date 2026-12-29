const elevation=$('#elevation'),levels=$('#levels'),numbers=$('#numbers'),cut=$('#cutaway')
let unit=1,flying=false,visited=false
const roomId=()=>100*(current+1)+unit
const picture=rooms.map((r,i)=>{let im=new Image();return im})
function choice(){ coast.pause();
 if(flying)return
 cancelAnimationFrame(raf);clearTimeout(arrival);modal.close()
 if(!main.inert)invoker=document.activeElement
 main.inert=true;stage.hidden=false;stage.scrollTop=0
 suite.hidden=choices.hidden=true;elevation.hidden=false
 $('#backlist').style.visibility='hidden'
 selectFloor(current);levels.children[current].focus({preventScroll:true})
}
function stepRoom(offset){
 if(roomId()===204)return tourStep(offset)
 suite.classList.remove('entered')
 enter((current+offset+3)%3)
}
for(let i=0;i<3;i++){
 const level=document.createElement('button')
 level.textContent='PISO 0'+(i+1);level.onclick=()=>selectFloor(i);levels.append(level)
 for(let side=0;side<2;side++){
 const wing=document.createElement('div')
 wing.className=side?'wing east':'wing'
 wing.dataset.floor=i;wing.style.setProperty('--row',2-i)
 wing.style.setProperty('--line',(2-i)*50+'%')
 for(let j=0;j<3;j++){
 const u=1+3*side+j,b=document.createElement('button')
 b.className='cell';b.dataset.unit=u;b.style.setProperty('--col',(side?2-j:j)*50+'%')
 b.tabIndex=-1;b.setAttribute('aria-label','Piso '+(i+1)+', habitación '+(100*(i+1)+u))
 b.onclick=()=>i===current?fly(u):selectFloor(i)
 wing.append(b)
 }
 cut.append(wing)
 }
}
function selectFloor(i){
 if(flying)return
 current=i
 if(i===1)prepare204()
 Array.from(levels.children).forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
 cut.querySelectorAll('.wing').forEach(w=>w.classList.toggle('on',Number(w.dataset.floor)===i))
 $('#plan h2').textContent=rooms[i][0];$('#plan span').textContent='USD '+rooms[i][1]+' / noche'
 numbers.replaceChildren()
 $('.rule').textContent=i===1?'204 · RECORRIDO PANORÁMICO':'ELIGE TU HABITACIÓN'
 for(let u=1;u<=6;u++){
 const b=document.createElement('button')
 b.textContent=100*(i+1)+u;b.setAttribute('aria-label','Entrar en la habitación '+b.textContent)
 if(i===1&&u===4)b.className='featured'
 const cell=cut.querySelector('.on [data-unit="'+u+'"]')
 b.onpointerenter=b.onfocus=()=>cell.classList.add('chosen')
 b.onpointerleave=b.onblur=()=>cell.classList.remove('chosen')
 b.onclick=()=>fly(u);numbers.append(b)
 }
}
async function fly(u){
 if(flying)return
 flying=true;unit=u
 const cell=cut.querySelector('.on [data-unit="'+u+'"]'),view=$('#view')
 cell.classList.add('chosen')
 let zoom,layer
 try{
 if(roomId()!==204){if(!picture[current].src)picture[current].src='r'+current+'.webp';await picture[current].decode()}
 if(!matchMedia('(prefers-reduced-motion:reduce)').matches){
 stage.classList.add('inflight');stage.inert=true;stage.scrollTop=0
 const r=cell.getBoundingClientRect(),a=view.getBoundingClientRect(),cx=r.x+r.width/2-a.x,cy=r.y+r.height/2-a.y
 const dx=a.width/2-cx,dy=a.height/2-cy
 view.style.transformOrigin=cx+'px '+cy+'px'
 let scale=Math.max(a.width/r.width,a.height/r.height)
 zoom=view.animate([{transform:'translate(0,0) scale(1)'},{transform:'translate('+dx*.84+'px,'+dy*.84+'px) scale(2.6)',offset:.48},{transform:'translate('+dx+'px,'+dy+'px) scale('+scale+')'}],{duration:1650,easing:'cubic-bezier(.42,.02,.27,1)',fill:'both'})
 if(roomId()===204){await balcony();return}
 layer=document.createElement('div');layer.id='roomReveal';layer.style.backgroundImage='url(r'+current+'.webp)';stage.append(layer)
 const anim=layer.animate([{opacity:0,clipPath:'inset(38% 30%)',transform:'scale(.86)'},{opacity:1,clipPath:'inset(0%)',transform:'scale(1.015)'}],{delay:790,duration:850,easing:'ease-in-out',fill:'both'})
 await anim.finished
 }
 }finally{
 layer?.remove();zoom?.cancel();cell.classList.remove('chosen')
 stage.classList.remove('inflight');stage.inert=false;flying=false
 suite.classList.add('entered');enter(current)
 }
}
const film=document.createElement('video')
film.muted=true;film.playsInline=true;film.preload='auto'
film.setAttribute('muted','');film.setAttribute('playsinline','')
film.className='balcony'
function prepare204(){warmBath();if(!film.src)film.src='../204.mp4'}
async function balcony(){
 prepare204()
 film.currentTime=0;film.style.opacity=0;stage.append(film)
 let timer
 try{
 const end=new Promise(resolve=>{
 film.onended=film.onerror=resolve
 timer=setTimeout(resolve,9000)
 })
 await Promise.race([film.play(),new Promise((_,reject)=>setTimeout(reject,2000))])
 film.animate([{opacity:0,transform:'scale(.95)'},{opacity:1,transform:'scale(1)'}],{duration:570,delay:345,fill:'forwards',easing:'ease-in-out'})
 await end
 const still=document.createElement('div');still.id='roomReveal';still.className='arrival204';still.style.backgroundImage='url(../panorama.webp)';stage.append(still)
 await film.animate([{opacity:1},{opacity:0}],{duration:530,fill:'forwards'}).finished;still.remove()
 }catch{}finally{
 clearTimeout(timer);film.pause();film.onended=film.onerror=null
 film.getAnimations().forEach(a=>a.cancel());film.remove()
 }
}
