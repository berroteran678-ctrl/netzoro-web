const stage=$('editorial'),photos=[...stage.querySelectorAll('.still')]
const angle=0,settle=0
let turn=null
function paintAngle(){
 photos.forEach((el,i)=>el.style.opacity=i?0:1)
 passes.forEach(el=>el.style.opacity=0)
}
const bases=photos.map((p,i)=>{
 const base=p.firstElementChild
 return looks.map((look,j)=>{
  const img=j?new Image():base
  img.src=rootFor(j)+(look.id==='cocoa'&&i===0?'entry':['front','side','back'][i])+'.webp';if(j)base.after(img)
  img.alt=i?'':look.name
  img.hidden=!!j
  return img
 })
})
const passes=[]
let lastLook=-1
function displayStage(){
 const gap=pos-Math.round(pos)
 if(lastLook!==active){
   lastLook=active;runwayHint()
   bases.forEach(row=>row.forEach((el,j)=>el.hidden=j!==active))
   stage.dataset.look=active
   refreshSteps(active);resting()
   scene.setAttribute('aria-label',looks[active].name+'. Toca para elegir talla')
 }

}

// A drag never starts a transition. Only a short tap on the central look opens it.
let tap=null
scene.addEventListener('pointerdown',e=>{
 tap=null
 if(!e.isPrimary||e.button!==0||$('drawer').contains(e.target)||playing)return
 tap={x:e.clientX,y:e.clientY,id:e.pointerId}
})
scene.addEventListener('pointercancel',()=>{tap=null})
scene.addEventListener('pointermove',e=>{
 if(tap&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>9)tap=null
})
scene.addEventListener('pointerup',e=>{
 const t=tap;tap=null
 if(!t||t.id!==e.pointerId||playing||$('drawer').contains(e.target)||Math.hypot(e.clientX-t.x,e.clientY-t.y)>9)return
 const r=scene.getBoundingClientRect()
 if($('app').classList.contains('inspect')){
  if(e.clientX<r.left+r.width/2)toggleFit(false)
  return
 }
 if(Math.abs(t.x-r.left-r.width/2)<=Math.min(r.width*.25,r.height*.19))detail()
})
paintAngle(0)

function toggleFit(open){
 $('app').classList.toggle('inspect',open)
 $('product').inert=open
 if(open)$('drawer').scrollTop=0
 showDetailFilm(open)
 runwayHint()
 $('drawer').inert=!open
 $('product').setAttribute('aria-expanded',open)
}
function refreshSteps(j){
 $('west').firstChild.src=outfits[mod(j-1)]
 $('east').firstChild.src=outfits[mod(j+1)]
}
