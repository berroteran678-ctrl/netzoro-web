suite.insertAdjacentHTML('beforeend',`<div id="tour" hidden>
<div id="sweep"><img id="wide" src="../panorama.webp" alt="Suite Caribe con baño, balcón al mar y dormitorio" draggable="false"></div>
<div id="near"></div>
<video id="bathFilm" playsinline muted preload="none" aria-label="Entrada al baño de la 204"></video>
<div class="tourLabel">SUITE CARIBE &nbsp; / &nbsp; 204</div>
<button class="turn prev" aria-label="Girar a la izquierda">‹</button>
<button class="turn next" aria-label="Girar a la derecha">›</button>
<div id="tourbar">
<div id="places"><button>Baño</button><button>Balcón</button><button>Dormitorio</button></div>
<button class="cta" onclick="booking()">Reservar · USD 185 por noche</button>
<small>DEMO · TARIFA ILUSTRATIVA</small></div></div>`)
const tour=$('#tour'),wide=$('#wide'),near=$('#near'),spots=[.131,.5,.79],tabs=[...$('#places').children]
const sweep=$('#sweep'),reduced204=matchMedia('(prefers-reduced-motion: reduce)')
let spot=1,down=null,span=0,center=.5,depth=0,detail=1,motion=0
const clamp204=t=>Math.max(0,Math.min(1,t))
function ease204(t){t=clamp204(t);return t*t*(3-2*t)}
function draw204(){
 const half=tour.clientWidth/2
 const x=Math.min(0,Math.max(2*half-span,half-span*center))
 if(detail===0&&!reduced204.matches&&filmPhase!=="fallback"){
  const v=filmPhase==="playing"?ease204(depth/.45):0
  wide.style.transform="translate3d("+x+"px,0,0)"
  sweep.style.transform="scale("+(1+depth*.025)+")"
  near.style.opacity=0
  bathFilm.style.opacity=v
  bathFilm.style.transform="scale("+(1-.06*(1-v))+")"
  return
 }
 bathFilm.style.opacity=0
 const im=near.children[detail]
 const ready=im?.naturalWidth>0
 const blend=ready?ease204((depth-.32)/.44):0
 wide.style.transform='translate3d('+x+'px,0,0)'
 sweep.style.transform='scale('+(1+depth*.62)+')'
 near.style.opacity=blend
 near.style.transform='scale('+(1+.19*depth)+')'
}
function frame204(){
 if(tour.hidden||!tour.clientWidth)return
 span=Math.max(tour.clientHeight*3,tour.clientWidth*2.45)
 wide.style.width=span+'px';wide.style.top=(tour.clientHeight-span/3)/2+'px'
 draw204()
}
new ResizeObserver(frame204).observe(tour)
function showDetail204(i){
 if(i!==0&&detail===0)resetBath()
 detail=i
 Array.from(near.children).forEach((im,j)=>im.hidden=i!==j)
}
function tourShow(on){
 resetBath()
 cancelAnimationFrame(motion)
 suite.classList.toggle('touring',on);tour.hidden=!on
 if(!on)return
 warmBath()
 if(!near.children.length)tabs.forEach((b,i)=>{
  const im=new Image();im.alt=b.textContent;im.onload=draw204;im.src='../close'+i+'.webp';near.append(im)
 })
 down=null;center=.5;depth=0;showDetail204(1);frame204();pick204(1,false)
}
function pick204(i,advance=true){
 cancelAnimationFrame(motion);down=null
 spot=Math.max(0,Math.min(2,i))
 tabs.forEach((b,j)=>b.setAttribute('aria-pressed',j===spot))
 $('.prev').disabled=spot===0;$('.next').disabled=spot===2
 const start=center,z=depth,end=spots[spot],same=detail===spot
 const distance=Math.abs(end-start),lead=same?0:z*.21
 const duration=advance&&!reduced204.matches?Math.max(650,980+distance*1200+lead*1450):0
 const began=performance.now()
 function animate(now){
  const t=duration?clamp204((now-began)/duration):1
  const p=clamp204((t-lead)/(1-lead))
  center=start+(end-start)*ease204(p/.78)
  if(t<lead)depth=z*(1-ease204(t/lead))
  else{
   if(detail!==spot)showDetail204(spot)
   const base=same?z:0,delay=distance>.08?.38:0
   depth=advance?base+(1-base)*ease204((p-delay)/(1-delay)):0
  }
  if(spot===0&&advance&&p>=.77)startBath()
  draw204()
  if(t<1)motion=requestAnimationFrame(animate)
 }
 animate(began)
}
function tourStep(d){if(spot+d>=0&&spot+d<=2)pick204(spot+d)}
tabs.forEach((b,i)=>b.onclick=()=>pick204(i))
$('.prev').onclick=()=>tourStep(-1);$('.next').onclick=()=>tourStep(1)
tour.onpointerdown=e=>{
 if(e.target.closest('button')||!e.isPrimary)return
 down={x:e.clientX,id:e.pointerId}
 tour.setPointerCapture(e.pointerId)
}
tour.onpointermove=e=>{
 if(down?.id!==e.pointerId||reduced204.matches)return
 const dx=e.clientX-down.x
 if(!down.moved&&Math.abs(dx)>5){
  cancelAnimationFrame(motion);Object.assign(down,{moved:true,start:center,z:depth})
 }
 if(!down.moved)return
 depth=down.z*(1-ease204(Math.abs(dx)/105))
 center=Math.max(spots[0],Math.min(spots[2],down.start-dx*(1-depth)*1.45/span))
 draw204()
}
tour.onpointerup=tour.onpointercancel=e=>{
 if(down?.id!==e.pointerId)return
 const dx=e.clientX-down.x,moved=down.moved;down=null
 if(Math.abs(dx)>32&&e.type==='pointerup')pick204(spot-Math.sign(dx))
 else if(moved)pick204(spot)
}
const bathFilm=$('#bathFilm')
let filmPhase='idle',filmRun=0
function warmBath(){
 if(!bathFilm.src&&!reduced204.matches){
  bathFilm.muted=true;bathFilm.preload='auto';bathFilm.src=bathFilm.canPlayType('video/mp4; codecs="avc1.64001f"')?'../bath204.mp4':'bath204.webm';bathFilm.load()
 }
}
function resetBath(){
 filmRun++;bathFilm.pause();filmPhase='idle';bathFilm.style.opacity=0
 if(bathFilm.readyState)bathFilm.currentTime=0
}
function startBath(){
 if(filmPhase!=='idle'||spot!==0||reduced204.matches)return
 const run=++filmRun
 filmPhase='loading'
 warmBath()
 const fallback=()=>{
  if(run!==filmRun)return
  filmPhase='fallback';draw204()
 }
 bathFilm.onerror=fallback
 bathFilm.play().then(()=>{
  if(run!==filmRun)return
  filmPhase='playing';draw204()
 }).catch(fallback)
 setTimeout(()=>{if(run===filmRun&&filmPhase==='loading'){filmRun++;bathFilm.pause();filmPhase='fallback';draw204()}},2500)
}
