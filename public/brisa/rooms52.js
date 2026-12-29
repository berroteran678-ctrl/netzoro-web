const rooms=[
 ['Jardín',120,'32 m² · Cama king · Hasta 2 huéspedes','Terraza privada entre palmeras y buganvillas.'],
 ['Suite Caribe',185,'48 m² · Cama king · Hasta 2 huéspedes','Balcón con vista al mar y desayuno para dos.'],
 ['Presidencial',340,'95 m² · Cama king · Hasta 2 huéspedes','Piscina privada, sala y terraza hacia el atardecer.']
]
const stage=$('#rooms'),suite=$('#suite'),choices=$('#choices'),bookEl=$('#book'),from=$('#from'),to=$('#to'),dates=$('#dates'),receipt=$('#receipt')
let current=1,arrival,invoker
function arrive(i){
 clearTimeout(arrival)
 if(i===231&&!main.inert)arrival=setTimeout(function check(){
 if(drag){arrival=setTimeout(check,120);return}
 if(target===231&&!modal.open&&!main.inert)choice()
 },1050)
}
rooms.forEach(([name,price],i)=>{
 let b=document.createElement('button')
 b.style.animationDelay=i*.08+'s'
 b.innerHTML='<img loading="lazy" alt="" src="r'+i+'.webp"><span><strong>'+name+'</strong><b>↗</b>USD '+price+' / noche</span>'
 b.onclick=()=>{choice();selectFloor(i)};$('#grid').append(b)
})
function compareRooms(){
 elevation.hidden=true;
 clearTimeout(arrival);cancelAnimationFrame(raf);modal.close()
 if(!main.inert)invoker=document.activeElement
 main.inert=true;stage.hidden=false;choices.hidden=false;suite.hidden=true
 document.getElementById("backlist").style.visibility="visible";stage.scrollTop=0
 $('#grid').children[current].focus({preventScroll:true})
}
function leave(){
 elevation.hidden=true;stage.hidden=true;main.inert=false;clearTimeout(arrival);invoker?.focus?.({preventScroll:true});go(0)
}
function enter(i){
 elevation.hidden=true;current=i;choices.hidden=true;suite.hidden=false;stage.scrollTop=0
 $('#backlist').style.visibility='visible'
 tourShow(roomId()===204)
 let [name,price,info,more]=rooms[i]
 $('#scene').innerHTML='<img src="r'+i+'.webp" alt="'+name+' · '+more+'">'
 $('#scene').getAnimations().forEach(a=>{a.cancel();a.play()})
 $('#which').textContent='HAB. '+roomId()
 $('#rname').textContent=name;$('#info').textContent=info;$('#more').textContent=more
 $('#openbook').textContent='Reservar  ·  USD '+price+' por noche'
 $('#backlist').focus({preventScroll:true})
}
let sx,sy
suite.addEventListener('touchstart',e=>{if(roomId()===204)return;sx=e.touches[0].clientX;sy=e.touches[0].clientY},{passive:true})
suite.addEventListener('touchend',e=>{if(roomId()===204)return;let dx=e.changedTouches[0].clientX-sx;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(e.changedTouches[0].clientY-sy))stepRoom(dx<0?1:-1)},{passive:true})
addEventListener('keydown',e=>{if(stage.hidden||bookEl.open||flying)return
 if(e.key==='Escape')suite.hidden?leave():choice()
 if(!suite.hidden&&['ArrowLeft','ArrowRight'].includes(e.key))stepRoom(e.key==='ArrowRight'?1:-1)
})
const iso=t=>new Date(t).toISOString().slice(0,10),day=86400000
function booking(){
 $('#bookname').textContent=rooms[current][0]+' · '+roomId();dates.hidden=false;receipt.hidden=true
 from.min=iso(Date.now()-4*3600000)
 if(!from.value||from.value<from.min)from.value=iso(Date.parse(from.min)+day)
 update();bookEl.showModal();bookEl.scrollTop=0
}
function update(){
 if(!from.value){$('#sum').textContent='Elige la llegada';return}
 to.min=iso(+from.valueAsDate+day)
 if(!to.value||to.value<to.min)to.value=to.min
 let nights=(to.valueAsNumber-from.valueAsNumber)/day
 $('#sum').textContent=nights+' noche'+(nights===1?'':'s')+' · Total USD '+nights*rooms[current][1]
}
dates.onchange=update
dates.onsubmit=e=>{e.preventDefault();if(!dates.reportValidity())return;update()
 $('#summary').textContent='Habitación '+roomId()+' · '+from.value.split('-').reverse().join('/')+' – '+to.value.split('-').reverse().join('/')+' · '+$('#people').selectedOptions[0].text+' · '+$('#sum').textContent
 dates.hidden=true;receipt.hidden=false;bookEl.scrollTop=0}

