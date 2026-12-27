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

function beginTurn(e){
 if(!e.isPrimary||$('drawer').contains(e.target))return
 scene.setPointerCapture(e.pointerId)
 turn={id:e.pointerId,x:e.clientX,y:e.clientY}
}
function dragTurn(e){
 if(turn?.id!==e.pointerId||playing||$('app').classList.contains('inspect'))return
 const dx=turn.x-e.clientX
 if(Math.abs(dx)<7&&!turn.dir)return
 turn.dir=Math.sign(dx)||1
 turn.progress=Math.min(.29,Math.abs(dx)/scene.clientWidth*.52)
 previewStep(active,mod(active+turn.dir),turn.progress)
}
function finishTurn(e){
 if(turn?.id!==e.pointerId)return
 const {x,y,dir,progress}=turn,dx=x-e.clientX
 turn=null
 if(e.type!=='pointerup'||Math.abs(dx)<Math.abs(y-e.clientY)){if(!playing)clearStep();return}
 if(Math.abs(dx)>=24){
  toggleFit(false)
  go(target+Math.sign(dx),dir===Math.sign(dx)?progress:0)
  return
 }
 if(!playing)clearStep()
 if(Math.abs(dx)>=7)return
 const rect=scene.getBoundingClientRect(),u=(x-rect.left)/rect.width
 const side=Math.min(.28,scene.clientHeight*.28/rect.width)
 if(!$('app').classList.contains('inspect')&&Math.abs(u-.5)>side)go(target+(u<.5?-1:1))
 else detail()
}
scene.addEventListener('pointerdown',beginTurn,true)
scene.addEventListener('pointermove',dragTurn,true)
for(const evt of ['pointerup','pointercancel','lostpointercapture'])scene.addEventListener(evt,finishTurn,true)
paintAngle(0)

function toggleFit(open){
 $('app').classList.toggle('inspect',open)
 showDetailFilm(open)
 runwayHint()
 $('drawer').inert=!open
 $('product').setAttribute('aria-expanded',open)
}
function refreshSteps(j){
 $('west').firstChild.src=outfits[mod(j-1)]
 $('east').firstChild.src=outfits[mod(j+1)]
}
