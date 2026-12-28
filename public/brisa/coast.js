const $=s=>document.querySelector(s),coast=$('#coast'),main=$('main'),bar=$('#bar'),modal=$('dialog'),names=['La costa','La piscina','El arco','Recepción'],stops=[0,71,167,231]
let target=0,raf,drag=null,inView=false,run=true,queued=null
const calm=!new URLSearchParams(location.search).has('cine')&&matchMedia('(prefers-reduced-motion:reduce)').matches
function updateCoast(i){
 target=i
 const chapter=stops.reduce((a,v,j)=>Math.abs(v-i)<Math.abs(stops[a]-i)?j:a,0)
 $('#fill').style.width=$('#bar b').style.left=i/231*100+'%'
 bar.setAttribute('aria-valuenow',i)
 $('#num').textContent='0'+(chapter+1)+' / 04'
 if($('#title').textContent!==names[chapter])$('#title').textContent=names[chapter]
 $('.brand').style.opacity=matchMedia('(min-aspect-ratio:4/5)').matches?1:Math.max(0,1-i/42)
 $('#hint').textContent=i===231?'ELEGIR PISO Y HABITACIÓN ↗':'DESLIZA LA BARRA'
 $('#jump').ariaLabel=i===231?'Elegir piso':'Avanzar a '+names[stops.findIndex(v=>v>i)]
}
function sync(){
 if(inView&&run&&!main.inert&&!modal.open&&!drag)coast.play().catch(()=>{})
 else coast.pause()
}
function go(i){
 clearTimeout(arrival)
 if(!coast.duration){queued=i;coast.load();return}
 coast.currentTime=coast.duration*i/231
 updateCoast(i);run=!calm&&i!==231
 sync()
 if(i===231&&!drag)arrive(i)
}
coast.onloadedmetadata=()=>{if(queued!==null){let v=queued;queued=null;go(v)}}
coast.ontimeupdate=()=>{if(!drag&&coast.duration)updateCoast(Math.min(231,Math.round(coast.currentTime*231/coast.duration)))}
coast.onended=()=>{updateCoast(231);if(inView&&!main.inert&&!drag)arrive(231)}
coast.onerror=()=>{$('#error').hidden=false}
$('#error').onclick=()=>{$('#error').hidden=true;coast.load();run=true;sync()}
$('#jump').onclick=()=>target===231?choice():go(stops.find(v=>v>target))
$('#hint').onclick=()=>target===231?choice():$('#jump').click()
$('#list').onclick=()=>{coast.pause();modal.showModal()}
modal.onclose=sync
$('#close').onclick=()=>modal.close()
names.forEach((n,i)=>{let b=document.createElement('button');b.innerHTML=n+'<small>0'+(i+1)+'</small>';b.onclick=()=>{modal.close();go(stops[i])};$('nav').append(b)})
function move(e){if(e.pointerId!==drag)return;let r=bar.getBoundingClientRect();go(Math.max(0,Math.min(231,Math.round(231*(e.clientX-r.left)/r.width))))}
bar.onpointerdown=e=>{drag=e.pointerId;bar.setPointerCapture(drag);coast.pause();move(e)}
bar.onpointermove=move
bar.onlostpointercapture=()=>{drag=null;if(target===231)arrive(231);else sync()}
bar.onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();go(Math.max(0,Math.min(231,target+(/Up|Right/.test(e.key)?8:-8))))}}
main.onclick=e=>{if(e.target.closest('footer,header,button'))return;run=true;if(coast.ended)go(0);else sync()}
run=!calm
function visibility(active){
 if(active===inView)return;inView=active
 if(!inView)clearTimeout(arrival)
 else if(coast.ended&&!main.inert)arrive(231)
 sync()
}
window.addEventListener('message',e=>{
 if(e.source===parent&&e.origin===location.origin&&e.data?.hotel!==undefined)visibility(e.data.hotel)
})
if(window===parent)visibility(true)
else parent.postMessage({brisaReady:true},location.origin)
coast.onpause=()=>{if(run&&inView&&!coast.ended&&!main.inert&&!modal.open&&!drag&&!document.hidden)setTimeout(sync,180)}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()})
