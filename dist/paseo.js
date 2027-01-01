'use strict';
const views=[{"title": "La terraza", "x": 0.67, "y": -7.04, "yaw": 11.515, "tilt": -3.349}, {"title": "Las tumbonas", "x": 3.6, "y": -5.06, "yaw": 10, "tilt": -16}, {"title": "La palmera", "x": 3.48, "y": 3.8, "yaw": -153, "tilt": -12}, {"title": "La escalera", "x": -3.35, "y": 4.95, "yaw": 146, "tilt": -13}, {"title": "El cocotero", "x": -4.02, "y": -4.22, "yaw": 37, "tilt": -9}];
// Cada vista es una esfera proyectada desde un único centro óptico.
// Una pasada por píxel, con una segunda textura solo durante los cambios.
function motor(canvas){
 const g=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false})
 if(!g)return porCPU(canvas)
 const shader=(type,code)=>{
  const s=g.createShader(type)
  g.shaderSource(s,code);g.compileShader(s)
  if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s))
  return s
 }
 const program=g.createProgram()
 g.attachShader(program,shader(g.VERTEX_SHADER,`
 attribute vec2 point;
 varying vec2 pos;
 void main(){pos=point;gl_Position=vec4(point,0.,1.);}`))
 g.attachShader(program,shader(g.FRAGMENT_SHADER,`
 precision highp float;
 varying vec2 pos;
 uniform sampler2D beforeImage;
 uniform sampler2D afterImage;
 uniform vec4 from,to;
 uniform float ratio,factor;
 vec2 sampleAt(vec4 eye){
   vec2 p=pos*vec2(ratio,1.)*eye.w;
   float forward=eye.z-p.y*eye.y;
   float height=eye.y+p.y*eye.z;
   return vec2(.5+(eye.x+atan(p.x,forward))*.1591549431,
      .5-asin(clamp(height*inversesqrt(1.+dot(p,p)),-1.,1.))*.3183098862);
 }
 void main(){
   vec3 a=texture2D(beforeImage,sampleAt(from)).rgb;
   if(factor>0.) a=mix(a,texture2D(afterImage,sampleAt(to)).rgb,factor);
   gl_FragColor=vec4(a,1.);
 }`))
 g.linkProgram(program)
 if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(program))
 g.useProgram(program)
 const point=g.getAttribLocation(program,'point')
 g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer())
 g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW)
 g.enableVertexAttribArray(point);g.vertexAttribPointer(point,2,g.FLOAT,false,0,0)
 const loc=k=>g.getUniformLocation(program,k)
 const start=loc('from'),end=loc('to'),alpha=loc('factor'),ratio=loc('ratio')
 g.uniform1i(loc('beforeImage'),0);g.uniform1i(loc('afterImage'),1)
 const limit=g.getParameter(g.MAX_TEXTURE_SIZE)
 function upload(image){
  const tex=g.createTexture()
  g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,tex)
  let source=image
  const w=image.naturalWidth
  if(w>limit||(w&(w-1))){
   const tmp=document.createElement('canvas')
   tmp.width=Math.min(limit,2**Math.floor(Math.log2(w)));tmp.height=tmp.width/2
   tmp.getContext('2d').drawImage(image,0,0,tmp.width,tmp.height)
   source=tmp
  }
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.REPEAT)
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE)
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR)
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR)
  g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,source)
  if(g.getError()!==g.NO_ERROR){g.deleteTexture(tex);throw Error('Textura no disponible')}
  return tex
 }
 function lens(loc,v){g.uniform4f(loc,v.yaw,Math.sin(v.pitch),Math.cos(v.pitch),v.mag)}
 function draw(scene,v,next=scene,dst=v,mix=0){
  const w=canvas.clientWidth,h=canvas.clientHeight
  const dpr=Math.min(2.45,Math.max(1,devicePixelRatio),Math.sqrt(2080000/(w*h)))
  const ww=Math.max(1,Math.round(dpr*w)),hh=Math.max(1,Math.round(dpr*h))
  if(canvas.width!==ww||canvas.height!==hh){
   canvas.width=ww;canvas.height=hh;g.viewport(0,0,ww,hh)
  }
  g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,scene)
  g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,next)
  g.uniform1f(ratio,w/h);g.uniform1f(alpha,mix)
  lens(start,v);lens(end,dst)
  g.drawArrays(g.TRIANGLES,0,3)
 }
 return {upload,draw,dispose:tex=>g.deleteTexture(tex),gl:true}
}

// Respaldo para navegadores con WebGL desactivado. Mismo encuadre y controles.
function porCPU(canvas){
 const context=canvas.getContext('2d',{alpha:false})
 function upload(img){
  const copy=document.createElement('canvas')
  copy.width=2048;copy.height=1024
  const ctx=copy.getContext('2d',{willReadFrequently:true})
  ctx.drawImage(img,0,0,2048,1024)
  return new Uint32Array(ctx.getImageData(0,0,2048,1024).data.buffer)
 }
 let pixels,rgba
 function draw(image,view){
  const w=canvas.clientWidth,h=canvas.clientHeight
  const d=Math.min(1,Math.sqrt(190000/(w*h)))
  const width=Math.round(w*d),height=Math.round(h*d)
  if(!pixels||canvas.width!==width||canvas.height!==height){
   canvas.width=width;canvas.height=height
   pixels=context.createImageData(width,height)
   rgba=new Uint32Array(pixels.data.buffer)
  }
  const {yaw,pitch,mag}=view,cos=Math.cos(pitch),sin=Math.sin(pitch)
  let k=0
  for(let j=0;j<height;j++){
   const y=mag*(1-(j+.5)*2/height)
   const f=cos-y*sin,up=sin+y*cos
   for(let i=0;i<width;i++){
    const x=mag*(i*2+1-width)/height
    const u=Math.floor(1024+(yaw+Math.atan2(x,f))*1024/Math.PI)&2047
    const v=Math.min(1023,Math.max(0,Math.floor(512-Math.asin(up/Math.sqrt(1+x*x+y*y))*1024/Math.PI)))
    rgba[k++]=image[u+v*2048]
   }
  }
  context.putImageData(pixels,0,0)
 }
 return {upload,draw,dispose:()=>{},gl:false}
}

'use strict'
const $=sel=>document.querySelector(sel)
const main=$('main'),dialog=$('dialog'),statusEl=$('#estado')
let canvas=$('canvas')
const PI=Math.PI,deg=PI/180
const wrap=k=>(k%views.length+views.length)%views.length
const clamp=(v,min,max)=>Math.min(max,Math.max(v,min))
const shortest=x=>Math.atan2(Math.sin(x),Math.cos(x))
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
let renderer,current=null,pose,index=0,targetIndex=0,req=0,id=0,transition=null,notice=0,preload=0
let speed=[0,0],lastTick=0,lastDrag=0,lastDistance=0,tap=false
const pts=new Map(),controls=[],pins=[]
const position=i=>({yaw:views[i].yaw*deg,pitch:views[i].tilt*deg,zoom:1})
function lens(cam=pose){
 const ratio=canvas.clientWidth/canvas.clientHeight
 const fov=clamp(78.78+(.8-ratio)*26,62,92)
 return {...cam,mag:Math.tan(fov*deg/2)/cam.zoom}
}
function say(message,wait=0){
 clearTimeout(notice)
 statusEl.hidden=!message
 statusEl.textContent=message
 if(wait)notice=setTimeout(()=>say(''),wait)
}
function load(i,full=false){
 return new Promise((resolve,reject)=>{
  const img=new Image()
  img.decoding='async'
  const timeout=setTimeout(()=>{
   img.onload=img.onerror=null
   img.removeAttribute('src')
   reject(new Error('No hay respuesta'))
  },full?30000:12000)
  img.onerror=()=>{clearTimeout(timeout);reject(new Error('Imagen no disponible'))}
  img.onload=()=>{
   clearTimeout(timeout)
   resolve(img)
  }
  img.src=window.fotos?.[i]||((full?'vista-':'rapida-')+(i+1)+'.jpg')
 })
}
// La imagen grande usa exactamente la orientación y el zoom actuales.
// Una descarga antigua nunca puede sustituir otra estación.
async function detalle(i,job){
 if(window.fotos||!renderer.gl||navigator.connection?.saveData)return
 try{
  const image=await load(i,true)
  if(id!==job||i!==index||transition||!renderer.gl)return
  const next=renderer.upload(image)
  renderer.dispose(current)
  current=next
  repaint()
 }catch{ /* La panorámica ligera sigue disponible si falla la de 4K. */ }
}
function suggest(){
 clearTimeout(preload)
 if(window.fotos||navigator.connection?.saveData||/2g/.test(navigator.connection?.effectiveType||'')||location.protocol==='file:')return
 // Dejar el siguiente JPEG en la caché HTTP sin crear otra textura.
 preload=setTimeout(()=>{
  if(document.hidden||transition||index!==targetIndex)return
  const href='rapida-'+(wrap(index+1)+1)+'.jpg'
  if(!document.querySelector('link[href="'+href+'"]')){
   const tag=document.createElement('link')
   tag.rel='prefetch';tag.as='image';tag.href=href
   document.head.append(tag)
  }
 },1450)
}
function label(){
 const v=views[index]
 $('h1').textContent=v.title
 $('#num').textContent=String(index+1).padStart(2,'0')
 $('#total').textContent=String(views.length).padStart(2,'0')
 $('#linea i').style.width=(index+1)*100/views.length+'%'
 $('#actual').textContent='Tu posición · '+v.title
 pins.forEach((pin,i)=>pin.setAttribute('aria-current',i===index))
 $('#prev').title=views[wrap(index-1)].title
 $('#next').title=views[wrap(index+1)].title
}
function createUI(){
 const line=[]
 views.forEach((v,i)=>{
  const button=document.createElement('button')
  button.className='destino'
  button.hidden=true
  button.setAttribute('aria-label','Ir a '+v.title.toLowerCase())
  const caption=document.createElement('span')
  caption.textContent=v.title
  button.append(caption)
  button.onclick=e=>{if(!e.detail||tap)go(i)}
  $('#lugares').append(button)
  controls.push(button)
  // Cámara ortográfica de Maderas 01, con el ligero giro de la toma cenital.
  const side=(v.x-.43)*.999934+(v.y+.73)*.01146
  const forward=(-(v.x-.43)*.01146+(v.y+.73)*.999934)*.9817+.15*.19035
  const x=.5+side/(16.94*.8),y=.5-forward/16.94
  line.push([400*x,500*y].join(','))
  const pin=document.createElement('button')
  pin.setAttribute('aria-label',(i+1)+'. '+v.title)
  pin.className='pin'
  pin.style.left=x*100+'%'
  pin.style.top=y*100+'%'
  const number=document.createElement('span')
  number.textContent=i+1;pin.append(number)
  pin.onclick=()=>{dialog.close();go(i)}
  pins.push(pin)
  $('#plano').append(pin)
 })
 $('#ruta path').setAttribute('d','M'+line.join(' L')+' Z')
}
function mark(v){
 const f=views[index],w=canvas.clientWidth,h=canvas.clientHeight
 const scale=h*.5/v.mag,cos=Math.cos(v.yaw),sin=Math.sin(v.yaw)
 const c=Math.cos(v.pitch),s=Math.sin(v.pitch)
 const spots=[]
 for(let i=0;i<views.length;i++){
  const el=controls[i],p=views[i],x=p.x-f.x,y=p.y-f.y
  const dx=x*cos-y*sin,dy=x*sin+y*cos
  const z=-1.535
  const front=dy*c+z*s
  const px=.5*w+dx*scale/front,py=.5*h-(z*c-dy*s)*scale/front
  const show=i!==index&&front>.12&&px>=27&&px<w-27&&py>85&&py<h-(h>520?148:103)
  if(show)spots.push({i,px,py,front})
  else el.hidden=true
 }
 const added=[]
 for(const item of spots.sort((a,b)=>a.front-b.front)){
  const {px,py,i}=item,el=controls[i]
  el.hidden=added.some(o=>Math.hypot(o.px-px,o.py-py)<55)
  if(!el.hidden){
   el.style.left=px+'px';el.style.top=py+'px'
   added.push(item)
  }
 }
}
function stopMotion(){
 speed=[0,0]
 pts.clear()
 lastDistance=0
 main.classList.remove('mirando')
}
function repaint(){
 if(!req&&current&&!document.hidden)req=requestAnimationFrame(update)
}
function render(){
 const v=lens()
 renderer.draw(current,v)
 mark(v)
}
function finish(){
 const job=transition
 if(!job)return
 transition=null
 if(current)renderer.dispose(current)
 current=job.tex;index=job.chosen;pose=job.to
 main.classList.remove('viaje')
 label();render();suggest();detalle(index,id)
}
function update(t){
 req=0
 if(!current)return
 if(transition){
  const {start,to,tex}=transition
  const u=clamp((t-start)/365,0,1)
  if(u>=1){finish();return}
  const f=u*u*(3-2*u)
  const a=lens(),b=lens(to)
  a.mag*=1-.105*f;b.mag*=1+.08*(1-f)
  renderer.draw(current,a,tex,b,f)
  repaint()
  return
 }
 if(!pts.size&&Math.abs(speed[0])+Math.abs(speed[1])>.000045){
  const dt=clamp(t-lastTick,0,36)
  lastTick=t
  pose.yaw=shortest(pose.yaw+speed[0]*dt)
  pose.pitch=clamp(pose.pitch+speed[1]*dt,-1.52,1.52)
  speed[0]*=Math.exp(-dt/115);speed[1]*=Math.exp(-dt/115)
  repaint()
 }
 render()
}
async function go(i){
 const job=++id
 i=wrap(i)
 if(transition)finish()
 targetIndex=i
 stopMotion()
 main.classList.remove('limpio')
 clearTimeout(preload)
 say('')
 if(current&&i===index){pose=position(i);repaint();return}
 const timer=setTimeout(()=>{if(job===id&&current)say('Abriendo '+views[i].title.toLowerCase()+'…')},320)
 try{
  const image=await load(i).catch(err=>{
   if(window.fotos||job!==id)throw err
   return load(i,true)
  })
  if(job!==id)return
  let tex
  try{tex=renderer.upload(image)}catch(err){
   if(!renderer.gl)throw err
   modoBasico()
   tex=renderer.upload(image)
  }
  say('')
  stopMotion()
  transition={chosen:i,tex,to:position(i),start:performance.now()}
  if(!current||reduce.matches||!renderer.gl){
   finish()
  }else{
   main.classList.add('viaje');repaint()
  }
  $('#inicio').hidden=true
 }catch(error){
  if(job!==id)return
  console.error(error)
  targetIndex=index
  if(!current){
   $('#inicio p').textContent='No se pudo abrir la panorámica. Revisa la conexión e inténtalo de nuevo.'
   $('#intentar').hidden=false
  }else say('Esta vista no cargó. Toca de nuevo para reintentar.',3200)
 }finally{clearTimeout(timer)}
}
function dragBegin(e){
 if(!current||transition||e.button!==0||!(e.target===canvas||e.target.closest('.destino')))return
 const down={x:e.clientX,y:e.clientY,el:e.target}
 pts.set(e.pointerId,{...down,start:down})
 tap=pts.size===1
 speed=[0,0];lastDrag=performance.now()
 e.target.setPointerCapture(e.pointerId)
 if(pts.size>1){
  const [a,b]=pts.values()
  lastDistance=Math.max(1,Math.hypot(b.x-a.x,b.y-a.y))
 }
}
function dragMove(e){
 const p=pts.get(e.pointerId)
 if(!p||transition)return
 const x=e.clientX-p.x,y=e.clientY-p.y
 p.x=e.clientX;p.y=e.clientY
 if(tap&&Math.hypot(p.start.x-p.x,p.start.y-p.y)<4)return
 tap=false
 main.classList.add('mirando')
 if(pts.size>1){
  const [a,b]=pts.values()
  const dist=Math.max(1,Math.hypot(b.x-a.x,b.y-a.y))
  pose.zoom=clamp(pose.zoom*dist/lastDistance,.86,1.95)
  lastDistance=dist;speed=[0,0]
 }else{
  const now=performance.now(),dt=clamp(now-lastDrag,7,75)
  const k=2*lens().mag/canvas.clientHeight
  const dy=-x*k,dp=y*k
  pose.yaw=shortest(pose.yaw+dy)
  pose.pitch=clamp(pose.pitch+dp,-1.52,1.52)
  speed=[clamp(dy/dt*.6+speed[0]*.4,-.003,.003),clamp(dp/dt*.6+speed[1]*.4,-.002,.002)]
  lastDrag=now
 }
 repaint()
}
function dragEnd(e){
 const p=pts.get(e.pointerId)
 if(!p)return
 pts.delete(e.pointerId)
 if(e.type!=='pointerup')tap=false
 if(pts.size)return
 main.classList.remove('mirando')
 lastTick=performance.now()
 if(reduce.matches||tap||lastTick-lastDrag>67||e.type!=='pointerup')speed=[0,0]
 if(tap&&p.el===canvas)main.classList.toggle('limpio')
 repaint()
}
main.addEventListener('pointerdown',dragBegin)
main.addEventListener('pointermove',dragMove)
for(const evt of ['pointerup','pointercancel','lostpointercapture'])main.addEventListener(evt,dragEnd)
main.onwheel=e=>{
 if(e.target!==canvas||!current||transition)return
 e.preventDefault()
 pose.zoom=clamp(pose.zoom*Math.exp(-.00145*e.deltaY),.86,1.95)
 repaint()
}
$('#prev').onclick=()=>go(targetIndex-1)
$('#next').onclick=()=>go(targetIndex+1)
$('#centrar').onclick=()=>go(index)
$('#intentar').onclick=()=>location.reload()
$('#mapa').onclick=()=>{
 if(transition)finish()
 stopMotion()
 dialog.showModal()
}
$('#cerrar').onclick=()=>dialog.close()
dialog.onclick=e=>{
 const rect=dialog.getBoundingClientRect()
 if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)dialog.close()
}
window.addEventListener('keydown',e=>{
 if(dialog.open||!current||transition||e.ctrlKey||e.altKey||e.metaKey)return
 const key=e.key
 if(key==='Escape'){main.classList.remove('limpio');return}
 if(key==='Home'){go(index);return}
 if(key==='PageDown'||key==='PageUp'){go(targetIndex+(key==='PageDown'?1:-1));return}
 if(!key.startsWith('Arrow')&&!['+','-','='].includes(key))return
 e.preventDefault()
 stopMotion()
 pose.yaw=shortest(pose.yaw+(key==='ArrowRight'?.11:key==='ArrowLeft'?-.11:0))
 pose.pitch=clamp(pose.pitch+(key==='ArrowUp'?.095:key==='ArrowDown'?-.095:0),-1.52,1.52)
 pose.zoom=clamp(pose.zoom*(key==='+'||key==='='?1.11:key==='-'?.90:1),.86,1.95)
 repaint()
})
window.addEventListener('resize',repaint)
window.addEventListener('blur',stopMotion)
document.addEventListener('visibilitychange',()=>{
 stopMotion()
 if(req)cancelAnimationFrame(req)
 req=0;repaint()
})
function modoBasico(){
 const copy=canvas.cloneNode(false)
 canvas.replaceWith(copy)
 canvas=copy
 current=null;transition=null
 main.classList.remove('viaje')
 renderer=porCPU(canvas)
}
function iniciar(){
 try{renderer=window.modoLigero?porCPU(canvas):motor(canvas)}
 catch{modoBasico()}
 if(renderer.gl)canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault()
  if(e.target!==canvas)return
  modoBasico()
  $('#inicio').hidden=false
  go(targetIndex)
 })
}
createUI()
iniciar()
go(0)
