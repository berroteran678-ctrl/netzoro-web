(function(){
'use strict';
const views=[{"title": "La terraza", "x": 0.67, "y": -7.04, "yaw": 11.515, "tilt": -3.349}, {"title": "Las tumbonas", "x": 3.6, "y": -5.06, "yaw": 10, "tilt": -16}, {"title": "La palmera", "x": 3.48, "y": 3.8, "yaw": -153, "tilt": -12}, {"title": "La escalera", "x": -3.35, "y": 4.95, "yaw": 146, "tilt": -13}, {"title": "El cocotero", "x": -4.02, "y": -4.22, "yaw": 37, "tilt": -9}];
const legs={"12": {"start": [38.0, -8.0], "end": [3.0, -12.0], "duration": 1.4666666666666666}, "15": {"start": [-42.0, -8.0], "end": [17.0, -10.0], "duration": 1.9333333333333333}, "23": {"start": [3.0, -12.0], "end": [-104.0, -12.0], "duration": 2.8}, "21": {"start": [-76.0, -11.0], "end": [-42.0, -8.0], "duration": 1.4666666666666666}, "34": {"start": [-104.0, -12.0], "end": [-202.0, -11.0], "duration": 2.4}, "32": {"start": [-165.0, -12.0], "end": [-76.0, -11.0], "duration": 2.8}, "45": {"start": [-202.0, -11.0], "end": [-268.0, -9.0], "duration": 2.8}, "43": {"start": [-250.0, -12.0], "end": [-165.0, -12.0], "duration": 2.4}, "51": {"start": [-268.0, -9.0], "end": [-322.0, -8.0], "duration": 1.9333333333333333}, "54": {"start": [-343.0, -10.0], "end": [-250.0, -12.0], "duration": 2.8}};
// Cada posición contiene 16 x 8 teselas equirectangulares. El número de
// texturas y el tamaño de la reserva de GPU son independientes del paseo.
const COLS=16, ROWS=8, TILE=512, PAD=8, STEP=TILE+2*PAD
const COUNT=COLS*ROWS
const opts=new URLSearchParams(location.search)
const initial=Math.floor(Number(opts.get('p')))-1
const firstIndex=initial>=0&&initial<views.length?initial:0
const dir='../jardin/'
const preparing=()=>Boolean(transition?.walk?.behind)
const sceneNumber=()=>preparing()?transition.chosen:index
const canLoad=()=>!dialog.open&&!document.hidden&&(preparing()||(!transition&&index===targetIndex))
function assetPath(key){
 return dir+'p'+(Math.floor(key/COUNT)+1)+'/'+(key%COUNT)+'.webp'
}
const lite=opts.get('modo')==='ligero'||(opts.get('modo')!=='8k'&&navigator.connection?.saveData)
function quality(code,desc){
 const el=document.getElementById('calidad')
 if(el.dataset.state===code)return
 el.dataset.state=code
 el.textContent=code==='base'?'2K':code==='full'?'8K':'HD'
 el.setAttribute('aria-label',desc)
 el.title=desc
}
function regionList(yaw,pitch,mag,ratio){
 // Las curvas de cada lado se proyectan con la misma óptica que el shader.
 // Las muestras interiores priorizan la zona central, incluso al mirar un polo.
 const scores=new Float32Array(COUNT)
 const co=Math.cos(pitch),si=Math.sin(pitch),turn=COLS/(2*Math.PI)
 const halfW=mag*ratio,halfH=mag
 function point(x,y){
  const forward=co-y*si,up=si+y*co
  const lon=yaw+Math.atan2(x,forward)
  const lat=Math.atan2(up,Math.hypot(x,forward))
  const col=Math.floor(COLS/2+lon*turn)&15
  const row=Math.max(0,Math.min(7,Math.floor(ROWS/2-lat*turn)))
  const idx=row*COLS+col
  scores[idx]=Math.max(scores[idx],1/(1+x*x+y*y))
 }
 // Aumentar un pequeño margen permite desplazar la cámara sin descubrir juntas.
 const w=halfW*1.03,h=halfH*1.03
 for(let y=-9;y<=9;y++)for(let x=-9;x<=9;x++)point(x*w/9,y*h/9)
 for(let j=-44;j<=44;j++){
  point(j*w/44,h);point(j*w/44,-h)
  point(w,j*h/44);point(-w,j*h/44)
 }
 // Prueba inversa de todas las esquinas. Cubre gajos muy estrechos cerca del cenit.
 for(let row=0;row<=8;row++){
  const lat=(4-row)/turn,up=Math.sin(lat),f=Math.cos(lat)
  for(let col=0;col<16;col++){
   const a=(col-8)/turn-yaw,ax=f*Math.sin(a),front=f*Math.cos(a)
   const ay=up*co-front*si,depth=front*co+up*si
   if(depth<=0||Math.abs(ax)>w*depth||Math.abs(ay)>h*depth)continue
   const value=depth*depth
   for(const r of [row-1,row]){
    if(r<0||r>=ROWS)continue
    for(const c of [col,(col+15)&15])scores[r*16+c]=Math.max(scores[r*16+c],value)
   }
  }
 }
 const result=[]
 for(let i=0;i<COUNT;i++)if(scores[i])result.push(i)
 return result.sort((a,b)=>scores[b]-scores[a])
}
function zonas(g,loc,limit){
 if(lite||limit<2048||!window.fetch||!window.AbortController)return null
 const small=(navigator.deviceMemory||6)<=2
 const n=Math.min(Math.floor(limit/STEP),small?5:7)
 const rows=n
 const capacity=n*rows
 const pages=new Uint8Array(COUNT*4)
 const slots=[],cache=new Map(),pending=new Map(),bad=new Map(),ready=[]
 let scene=-1,wanted=[],keep=new Set(),lastPlan=null
 let timer=0,stop=false,dirty=true,stamp=0,lastMove=0,nextTry=0
 const parallel=small?2:4
 function alloc(unit,w,h,filter,bytes){
  const texture=g.createTexture()
  g.activeTexture(unit);g.bindTexture(g.TEXTURE_2D,texture)
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,filter)
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,filter)
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE)
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE)
  g.texImage2D(g.TEXTURE_2D,0,g.RGBA,w,h,0,g.RGBA,g.UNSIGNED_BYTE,bytes)
  if(g.getError()!==g.NO_ERROR){g.deleteTexture(texture);return null}
  return texture
 }
 const lut=alloc(g.TEXTURE3,COLS,ROWS,g.NEAREST,pages)
 const atlas=alloc(g.TEXTURE2,n*STEP,rows*STEP,g.LINEAR,null)
 if(!atlas||!lut){g.deleteTexture(atlas);g.deleteTexture(lut);return null}
 g.uniform2f(loc('atlasSize'),n*STEP,rows*STEP)
 function abortExtra(){
  for(const [key,ctrl]of pending)if(!keep.has(key))ctrl.abort()
  for(let j=ready.length-1;j>=0;j--)if(!keep.has(ready[j].key))ready.splice(j,1)[0].image.close?.()
 }
 function cancel(){
  clearTimeout(timer);keep.clear();wanted=[];lastPlan=null
  abortExtra()
 }
 function suspend(){
  cancel()
  nextTry=0
 }
 function destroy(){
  stop=true;cancel()
  g.deleteTexture(lut);g.deleteTexture(atlas)
 }
 async function decoded(blob){
  if(typeof createImageBitmap==='function'){
   try{return await createImageBitmap(blob)}catch{}
  }
  const img=new Image(),url=URL.createObjectURL(blob)
  try{
   await new Promise((res,rej)=>{img.onload=res;img.onerror=rej;img.src=url})
   return img
  }finally{URL.revokeObjectURL(url)}
 }
 async function request(key){
  const ctrl=new AbortController()
  pending.set(key,ctrl)
  let expired=false
  const timeout=setTimeout(()=>{expired=true;ctrl.abort()},12000)
  let image
  try{
   const res=await fetch(assetPath(key),
             {signal:ctrl.signal,cache:'force-cache'})
   if(!res.ok)throw new Error('Zona no disponible')
   image=await decoded(await res.blob())
   if(image.width!==STEP||image.height!==STEP)throw new Error('Tamaño de zona inesperado')
   if(stop||!keep.has(key))return
   bad.delete(key);ready.push({key,image});image=null
  }catch{
   if(keep.has(key)&&!stop&&(!ctrl.signal.aborted||expired)){
    const tries=(bad.get(key)?.tries||0)+1
    bad.set(key,{tries,time:Date.now()+(tries===1?1250:30000)})
   }
  }finally{
   image?.close?.()
   clearTimeout(timeout)
   pending.delete(key)
   if(!stop){pump();repaint()}
  }
 }
 function pump(){
  clearTimeout(timer)
  if(stop||!canLoad())return
  if(lastMove&&performance.now()-lastMove<85){timer=setTimeout(()=>{abortExtra();pump();repaint()},90);return}
  const now=Date.now()
  nextTry=Infinity
  for(const key of wanted){
   if(pending.size>=parallel||pending.size+ready.length>=parallel+1)break
   if(cache.has(key)||pending.has(key)||ready.some(a=>a.key===key))continue
   const failed=bad.get(key)
   if(failed?.time>now){if(failed.tries<3)nextTry=Math.min(nextTry,failed.time);continue}
   request(key)
  }
  if(isFinite(nextTry))timer=setTimeout(pump,Math.max(0,nextTry-now)+20)
 }
 function saveTile(now){
  // Solo una transferencia por cuadro, con prioridad a la interacción táctil.
  const job=ready.shift()
  if(!job)return
  const {key,image}=job
  let slot
  if(slots.length<capacity){
   slot={x:slots.length%n,y:Math.floor(slots.length/n)}
   slots.push(slot)
  }else{
   for(const s of slots)if(!keep.has(s.key)&&(!slot||s.used<slot.used))slot=s
  }
  if(!slot){image.close?.();return}
  cache.delete(slot.key)
  g.activeTexture(g.TEXTURE2);g.bindTexture(g.TEXTURE_2D,atlas)
  g.texSubImage2D(g.TEXTURE_2D,0,slot.x*STEP,slot.y*STEP,g.RGBA,g.UNSIGNED_BYTE,image)
  image.close?.()
  slot.key=key;slot.used=++stamp;slot.birth=now
  cache.set(key,slot);dirty=true
  pump()
 }
 function plan(view,ratio,now){
  const {yaw,pitch,mag}=view
  const prev=lastPlan
  const diff=prev?Math.max(Math.abs(prev.yaw-yaw),Math.abs(prev.pitch-pitch),Math.abs(prev.mag-mag)):0
  const changed=!prev||diff>.003||prev.ratio!==ratio
  if(!changed)return
  const delay=prev&&diff>.065&&now-prev.at<110
  if(prev&&now-prev.at<60&&prev.ratio===ratio){repaint();return}
  lastPlan={yaw,pitch,mag,ratio,at:now}
  const keys=regionList(yaw,pitch,mag,ratio).map(k=>scene*COUNT+k)
  wanted=keys.slice(0,capacity)
  keep=new Set(wanted)
  for(const key of keep){const slot=cache.get(key);if(slot)slot.used=++stamp}
  lastPlan.limited=keys.length>capacity
  if(delay){
   lastMove=now
   clearTimeout(timer)
   timer=setTimeout(()=>{abortExtra();pump();repaint()},95)
  }else{abortExtra();pump()}
 }
 function paint(view,ratio,mix){
  if(stop)return
  const now=performance.now()
  // Reiniciar el índice incluso si el mapa quedó abierto durante la descarga.
  if(scene!==sceneNumber()){
   cancel();scene=sceneNumber();dirty=true;bad.clear();lastMove=0
  }
  if(!mix&&canLoad()){
   plan(view,ratio,now)
   if(ready.length&&now-lastMove>70)saveTile(now)
  }
  let fading=false
  if(dirty){
   pages.fill(0)
   for(const slot of slots){
    if(Math.floor(slot.key/COUNT)!==scene)continue
    const offset=(slot.key%COUNT)*4
    const opacity=reduce.matches?255:Math.min(255,Math.round(255*(now-slot.birth)/160))
    pages[offset]=slot.x;pages[offset+1]=slot.y;pages[offset+2]=opacity
    if(opacity<255)fading=true
   }
   g.activeTexture(g.TEXTURE3);g.bindTexture(g.TEXTURE_2D,lut)
   g.texSubImage2D(g.TEXTURE_2D,0,0,0,COLS,ROWS,g.RGBA,g.UNSIGNED_BYTE,pages)
   dirty=fading
  }
  if(wanted.length&&canLoad()&&sceneNumber()===scene){
   if(wanted.every(k=>cache.has(k))&&!fading&&!lastPlan.limited)quality('full','Zona visible con detalle de la panorámica 8K')
   else if(lastPlan.limited||wanted.some(k=>bad.has(k)))quality('mixed','Detalle parcial en esta zona')
   else quality('loading','Cargando el detalle 8K de esta zona')
  }
  if(fading||ready.length&&canLoad()&&now-lastMove>70)repaint()
 }
 return {paint,suspend,destroy}
}
// El reloj de la escena no se interrumpe al arrastrar, soltar o ampliar.
// La proyección consume el campo al girar. En reposo se guarda el color
// sin desplazar y el mismo campo anima la copia sin reconsultar el mosaico.
function ambiente(g,canvas,shader,point,mainProgram,limit){
 const button=$('#brisa')
 const small=(navigator.deviceMemory||6)<=2
 let enabled=!reduce.matches,valid=true,raf=0,cached=false
 let mapIndex=-1,loaded=false,inflight,raw,field,screen,fb,calc,present
 let last=0,started=0,interval=small?50:1000/30,late=0
 let fw=0,fh=0,sw=0,sh=0,locations,poseAt=0,prev=null
 const originTime=performance.now()
 const frame={u:0,v:0,cache:false}
 const target=g.TEXTURE_2D
 const vert=`
 attribute vec2 point;
 varying vec2 pos;
 void main(){pos=point;gl_Position=vec4(point,0.,1.);}`
 const frag=`
 precision highp float;
 varying vec2 pos;
 uniform sampler2D surfaces;
 uniform vec2 origin,extent;
 uniform vec3 forward,side,up;
 uniform float elapsed,gain,footprint;
 const float PI=3.1415926536;
 void main(){
   vec2 plane=pos*extent;
   vec3 ray=forward+side*plane.x+up*plane.y;
   vec3 d=normalize(ray);
   vec2 uv=vec2(.5+atan(d.x,d.y)/6.2831853072,.5-asin(clamp(d.z,-1.,1.))/PI);
   vec2 w=texture2D(surfaces,uv).rg;
   vec3 shift=vec3(0.);
   float light=0.;
   float t=elapsed;
   if(w.x>0. && ray.z<-.01){
     // Intersección con el plano de la piscina en metros. Cuatro frentes de onda.
     vec2 p=origin+ray.xy*(1.707/-ray.z);
     vec2 q=p+.047*sin(p.yx*2.2+vec2(.63,-.37)*t);
     float a=dot(q,vec2(8.9,3.4))-3.35*t;
     float b=dot(q,vec2(-12.5,11.1))-4.41*t;
     float c=dot(q,vec2(5.6,-23.7))-5.37*t+.52*sin(a);
     float e=dot(q,vec2(32.4,8.1))-6.36*t+.64*sin(b);
     // Suprimir las ondas más finas al ocupar menos de unos cuatro píxeles.
     float area=footprint/(d.z*d.z);
     float fine=1.-smoothstep(.033,.079,area);
     float mid=1.-smoothstep(.066,.151,area);
     float far=1.-.83*smoothstep(.12,.31,area);
     vec2 slope=vec2(.77,.30)*sin(a)+vec2(-.49,.45)*sin(b)*mid
               +fine*(vec2(.12,-.48)*sin(c)+vec2(.29,.07)*sin(e));
     float grazing=1.-abs(d.z);
     shift=w.x*far*(.00295+.00075*grazing)*vec3(slope,.72*slope.y-.38*slope.x);
     float glint=smoothstep(1.02,1.71,slope.x-.72*slope.y);
     float shimmer=sin(a)+mid*.73*cos(b)+fine*(.63*sin(c)+.38*cos(e));
     light=w.x*far*((.011+.005*grazing)*shimmer+glint*(.053+.045*grazing));
   }
   if(w.y>0.){
     // El viento sigue la misma dirección en el mundo a cualquier ángulo.
     float phase=dot(d,vec3(5.,-2.,3.));
     float gust=sin(1.27*t+phase)+.31*sin(2.09*t+1.7*phase)
              +.18*sin(2.65*t+dot(d,vec3(-13.,16.,21.)));
     float bend=sin(1.43*t+phase+.76);
     shift+=w.y*.0084*(vec3(.88,.5,.07)*gust+vec3(-.12,.19,.35)*bend);
     light+=w.y*.004*bend;
   }
   // Derivada de la proyección en perspectiva. La orilla del visor queda fija.
   float fade=gain*(1.-smoothstep(.935,1.,max(abs(pos.x),abs(pos.y))));
   vec2 delta=(vec2(dot(shift,side),dot(shift,up))-plane*dot(shift,forward))/(2.*extent);
   gl_FragColor=vec4(vec3(128.)/255.+fade*vec3(delta*16.,light*3.),1.);
 }`
 const show=`
 precision highp float;
 varying vec2 pos;
 uniform highp sampler2D photo,flow;
 void main(){
   vec2 st=pos*.5+.5;
   vec3 f=texture2D(flow,st).rgb-vec3(128.)/255.;
   vec3 rgb=texture2D(photo,st+f.xy*.0625).rgb;
   gl_FragColor=vec4(rgb+f.z*vec3(.23,.32,.34),1.);
 }`
 function program(src){
  const p=g.createProgram()
  for(const [type,code] of [[g.VERTEX_SHADER,vert],[g.FRAGMENT_SHADER,src]]){
   const s=shader(type,code)
   g.attachShader(p,s);g.deleteShader(s)
  }
  g.bindAttribLocation(p,point,'point');g.linkProgram(p)
  if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p))
  return p
 }
 function texture(unit,repeat=false){
  const tex=g.createTexture()
  g.activeTexture(g.TEXTURE0+unit);g.bindTexture(target,tex)
  g.texParameteri(target,g.TEXTURE_WRAP_S,repeat?g.REPEAT:g.CLAMP_TO_EDGE)
  g.texParameteri(target,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE)
  for(const key of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(target,key,g.LINEAR)
  return tex
 }
 function setup(){
  if(calc)return
  try{
   calc=program(frag);present=program(show)
   raw=texture(4,true);field=texture(5);screen=texture(6);fb=g.createFramebuffer()
   g.useProgram(present)
   g.uniform1i(g.getUniformLocation(present,'photo'),6)
   g.uniform1i(g.getUniformLocation(present,'flow'),5)
   g.useProgram(calc)
   locations={}
   for(const key of ['elapsed','origin','extent','forward','up','side','gain','surfaces','footprint'])
    locations[key]=g.getUniformLocation(calc,key)
   g.uniform1i(locations.surfaces,4)
  }finally{g.useProgram(mainProgram)}
 }
 function stop(){
  cancelAnimationFrame(raf);raf=0;cached=false;prev=null
 }
 function destroy(){
  stop();valid=false;button.hidden=true
  if(inflight)inflight.onload=inflight.onerror=null
  inflight=null
  for(const tex of [raw,screen,field])if(tex)g.deleteTexture(tex)
  if(fb)g.deleteFramebuffer(fb)
  for(const p of [calc,present])if(p)g.deleteProgram(p)
  reduce.removeEventListener?.('change',preference)
  button.onclick=null
 }
 function sync(){
  button.hidden=!valid
  button.dataset.on=String(enabled)
  button.title=enabled?'Pausar el agua y las palmeras':'Animar el agua y las palmeras'
  button.setAttribute('aria-label',button.title)
 }
 function change(next){
  stop();enabled=next;started=performance.now();sync();repaint()
 }
 function preference(){change(!reduce.matches)}
 button.onclick=()=>change(!enabled)
 reduce.addEventListener?.('change',preference)
 sync()
 function allowed(){
  return valid&&enabled&&!transition&&!dialog.open&&!document.hidden&&index===targetIndex
 }
 function prepareMap(){
  if(mapIndex===index)return
  if(inflight)inflight.onload=inflight.onerror=null
  mapIndex=index;loaded=false
  const img=inflight=new Image()
  img.decoding='async';img.fetchPriority='low'
  img.onload=()=>{
   if(img!==inflight||!valid)return
   if(img.naturalWidth!==2048||img.naturalHeight!==1024){destroy();return}
   if(allowed())repaint()
  }
  img.onerror=()=>{if(img===inflight)destroy()}
  img.src='../brisa/aire'+(mapIndex+1)+'.webp'
 }
 function initMap(){
  setup()
  if(loaded)return
  g.activeTexture(g.TEXTURE4);g.bindTexture(target,raw)
  g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL,g.NONE)
  try{g.texImage2D(target,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,inflight)}
  finally{g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL,g.BROWSER_DEFAULT_WEBGL)}
  if(g.getError()!==g.NO_ERROR)throw Error('No hay espacio para la máscara')
  started=performance.now()
  loaded=true;inflight=null;prev=null
 }
 function sizeField(aspect){
  // Reservar una sola textura. El giro usa un rectángulo de menor tamaño.
  // El presupuesto no depende de los píxeles físicos ni del zoom.
  const scale=(small?366:594)/Math.max(1,aspect)
  const x=Math.max(1,Math.round(aspect*scale)),y=Math.max(1,Math.round(scale))
  if(fw===x&&fh===y)return
  fw=x;fh=y
  g.activeTexture(g.TEXTURE5);g.bindTexture(target,field)
  g.texImage2D(target,0,g.RGBA,fw,fh,0,g.RGBA,g.UNSIGNED_BYTE,null)
  g.bindFramebuffer(g.FRAMEBUFFER,fb)
  g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,target,field,0)
  const ok=g.checkFramebufferStatus(g.FRAMEBUFFER)===g.FRAMEBUFFER_COMPLETE
  g.bindFramebuffer(g.FRAMEBUFFER,null)
  if(!ok)throw Error('Campo no disponible')
 }
 function setView(v,ratio){
  const sx=Math.sin(v.yaw),cx=Math.cos(v.yaw),sy=Math.sin(v.pitch),cy=Math.cos(v.pitch)
  g.useProgram(calc)
  g.uniform3f(locations.side,cx,-sx,0)
  g.uniform3f(locations.up,-sx*sy,-cx*sy,cy)
  g.uniform3f(locations.forward,sx*cy,cx*cy,sy)
  g.uniform2f(locations.origin,views[index].x,views[index].y)
  g.uniform2f(locations.extent,ratio*v.mag,v.mag)
  g.useProgram(mainProgram)
 }
 function project(t,width,height){
  g.useProgram(calc);g.bindFramebuffer(g.FRAMEBUFFER,fb)
  g.viewport(0,0,width,height)
  g.uniform1f(locations.footprint,2*1.707*prev.mag/height)
  g.uniform1f(locations.elapsed,(t-originTime)*.001)
  const f=Math.max(0,Math.min(1,(t-started)/520))
  g.uniform1f(locations.gain,f*f*(3-2*f))
  g.disable(g.DITHER);g.drawArrays(g.TRIANGLES,0,3);g.enable(g.DITHER)
  g.bindFramebuffer(g.FRAMEBUFFER,null)
  g.viewport(0,0,canvas.width,canvas.height)
  g.useProgram(mainProgram)
 }
 function presentCache(){
  g.useProgram(present);g.drawArrays(g.TRIANGLES,0,3)
  g.useProgram(mainProgram)
 }
 function tick(){
  raf=0
  // Si ya se va a dibujar la cámara, compartir ese cuadro.
  if(!allowed()||req)return
  const now=performance.now(),dt=now-last
  if(dt<interval-1.5){raf=requestAnimationFrame(tick);return}
  if(!cached){repaint();return}
  late=dt>interval*1.65?late+1:Math.max(0,late-.35)
  if(late>=4){interval=interval<49?50:1000/12;late=0}
  last=now
  project(now,fw,fh)
  presentCache()
  raf=requestAnimationFrame(tick)
 }
 function before(v,ratio,fast){
  cancelAnimationFrame(raf);raf=0;cached=false
  if(!allowed())return
  prepareMap()
  if(!loaded&&(!inflight?.complete||!inflight.naturalWidth))return
  try{
   initMap()
   sizeField(ratio)
   const t=performance.now()
   if(!prev||v.yaw!==prev.yaw||v.pitch!==prev.pitch||v.mag!==prev.mag||ratio!==prev.ratio){
    poseAt=t
    prev={yaw:v.yaw,pitch:v.pitch,mag:v.mag,ratio}
    setView(v,ratio)
   }
   // El tiempo sigue avanzando también durante un pellizco y la inercia.
   // Esperar a que se complete el gesto para guardar la vista.
   frame.cache=!req&&!pts.size&&!fast&&t-poseAt>=145&&Math.max(canvas.width,canvas.height)<=limit
   const span=small||fast?252:344
   const k=frame.cache?1:Math.min(1,span/Math.max(fw,fh))
   const x=Math.max(1,Math.round(fw*k)),y=Math.max(1,Math.round(fh*k))
   project(t,x,y)
   frame.u=frame.cache?0:x/fw
   frame.v=frame.cache?0:y/fh
   frame.maxU=(x-.5)/fw
   frame.maxV=(y-.5)/fh
   last=t
   if(!req)raf=requestAnimationFrame(tick)
   return frame
  }catch(error){
   console.warn('Brisa en pausa',error)
   g.bindFramebuffer(g.FRAMEBUFFER,null);g.useProgram(mainProgram)
   g.viewport(0,0,canvas.width,canvas.height)
   destroy()
  }
 }
 function capture(){
  const w=canvas.width,h=canvas.height
  g.activeTexture(g.TEXTURE6);g.bindTexture(target,screen)
  if(w!==sw||h!==sh){
   sw=w;sh=h
   g.copyTexImage2D(target,0,g.RGB,0,0,w,h,0)
   if(g.getError()!==g.NO_ERROR){destroy();return}
  }else g.copyTexSubImage2D(target,0,0,0,0,0,w,h)
  // En el mismo fotograma se aplica el campo ya calculado. Nunca se
  // presenta al usuario el fotograma intermedio sin animación.
  presentCache();cached=true;late=0
 }
 return {before,capture,stop,destroy,active:()=>Boolean(raf)}
}
// Cada vista es una esfera proyectada desde un único centro óptico.
// Al girar se corrige el rayo antes de consultar el mosaico 8K.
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
 uniform float ratio,factor,hasTiles;
 uniform sampler2D pages,sheet;
 uniform vec2 atlasSize;
 uniform highp sampler2D motion;
 uniform vec4 activeArea;
 vec2 sampleAt(vec4 eye,vec2 at){
   vec2 p=at*vec2(ratio,1.)*eye.w;
   float forward=eye.z-p.y*eye.y;
   float height=eye.y+p.y*eye.z;
   return vec2(.5+(eye.x+atan(p.x,forward))*.1591549431,
      .5-asin(clamp(height*inversesqrt(1.+dot(p,p)),-1.,1.))*.3183098862);
 }
 void main(){
   vec3 delta=vec3(0.);
   if(activeArea.x>0.)
     delta=texture2D(motion,min((pos*.5+.5)*activeArea.xy,activeArea.zw)).rgb-vec3(128.)/255.;
   vec2 uv=sampleAt(from,pos+delta.xy*.125);
   vec3 a=texture2D(beforeImage,uv).rgb;
   if(hasTiles>.5){
     vec2 grid=vec2(fract(uv.x),clamp(uv.y,0.,.999999))*vec2(16.,8.);
     vec4 cell=texture2D(pages,(floor(grid)+.5)/vec2(16.,8.));
     if(cell.b>0.){
       vec2 pixel=floor(cell.rg*255.+.5)*528.+8.+fract(grid)*512.;
       a=mix(a,texture2D(sheet,pixel/atlasSize).rgb,cell.b);
     }
   }
   if(factor>0.) a=mix(a,texture2D(afterImage,sampleAt(to,pos)).rgb,factor);
   gl_FragColor=vec4(a+delta.z*vec3(.23,.32,.34),1.);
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
 const area=loc('activeArea')
 const motionTex=loc('motion')
 let detail=null,fx=null
 function enable(){
  if(lite||detail)return
  if(!fx&&limit>=2048)fx=ambiente(g,canvas,shader,point,program,limit)
  detail=zonas(g,loc,limit)
  if(!detail)return
  g.uniform1i(loc('sheet'),2);g.uniform1i(loc('pages'),3)
  g.uniform1f(loc('hasTiles'),1)
 }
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
 // Solo adaptar la resolución de dibujo ante una serie de cuadros lentos.
 // Las teselas 8K y el campo de visión se mantienen. Un gesto de zoom,
 // una parada o un cambio de escena recuperan la resolución de reposo.
 let lastFrame=null,debt=0,fastUntil=0,wake=0,learnedUntil=0
 function drawingScale(v,scene,normal,w,h,mix){
  if(normal<=1.10&&w*h<=390000)return normal
  const now=performance.now(),prev=lastFrame
  lastFrame={time:now,yaw:v.yaw,pitch:v.pitch,mag:v.mag,scene}
  if(!prev||prev.scene!==scene||mix||pts.size>1||prev.mag!==v.mag||dialog.open){
   clearTimeout(wake);fastUntil=debt=0
   return normal
  }
  const dt=now-prev.time
  const motion=Math.abs(prev.yaw-v.yaw)+Math.abs(prev.pitch-v.pitch)
  if(dt>160)debt=0
  if(motion>.0015&&(pts.size||Math.abs(speed[0])+Math.abs(speed[1])>.00005)){
   // No repetir los primeros cuadros lentos en cada cambio de dirección.
   // Sólo aprender de cuadros sucesivos en movimiento y reintentar tras 12 s.
   lastFrame.moving=true
   if(!fastUntil&&prev.moving&&dt>4&&dt<160){
    debt=dt>27?debt+1:Math.max(0,debt-.45)
    if(debt>=2)learnedUntil=now+12000
   }
   if(learnedUntil>now||fastUntil>now){
    fastUntil=now+145;debt=0
    clearTimeout(wake)
    wake=setTimeout(()=>{fastUntil=0;repaint()},155)
   }
  }
  if(fastUntil<=now){fastUntil=0;return normal}
  return Math.min(normal,Math.max(.78,Math.sqrt(360000/(w*h))))
 }
 function draw(scene,v,next=scene,dst=v,mix=0){
  const w=canvas.clientWidth,h=canvas.clientHeight
  const normal=Math.min(2.45,Math.max(1,devicePixelRatio),Math.sqrt(2080000/(w*h)))
  const dpr=drawingScale(v,scene,normal,w,h,mix)
  const ww=Math.max(1,Math.round(dpr*w)),hh=Math.max(1,Math.round(dpr*h))
  if(canvas.width!==ww||canvas.height!==hh){
   canvas.width=ww;canvas.height=hh;g.viewport(0,0,ww,hh)
  }
  detail?.paint(v,w/h,mix)
  const state=fx?.before(v,w/h,fastUntil>0)
  g.uniform1i(motionTex,state?.u?5:0)
  g.uniform4f(area,state?.u||0,state?.v||0,state?.maxU||0,state?.maxV||0)
  g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,scene)
  g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,next)
  g.uniform1f(ratio,w/h);g.uniform1f(alpha,mix)
  lens(start,v);lens(end,dst)
  g.drawArrays(g.TRIANGLES,0,3)
  if(state?.cache)fx.capture()
 }
 return {upload,draw,warm:v=>detail?.paint(v,canvas.clientWidth/canvas.clientHeight,0),dispose:tex=>g.deleteTexture(tex),gl:true,enable,animated:()=>fx?.active(),
  suspend:()=>{fx?.stop();detail?.suspend()},destroy:()=>{clearTimeout(wake);fx?.destroy();detail?.destroy()}}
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
 return {upload,draw,warm:v=>detail?.paint(v,canvas.clientWidth/canvas.clientHeight,0),dispose:()=>{},gl:false}
}
// Óptica de los planos de Cycles. La imagen tiene píxeles de 1.2:1 antes de encajarla.
const filmW=.76
let pendingWalk=null
function route(a,b){
 const step=wrap(b-a)<=views.length/2?1:-1
 const links=[]
 for(let i=a;i!==b;i=wrap(i+step))links.push(String(i+1)+String(wrap(i+step)+1))
 return links
}
function orientation([yaw,pitch]){
 return {yaw:shortest(yaw*deg),pitch:pitch*deg,zoom:1}
}
function easeStep(t){return t*t*(3-2*t)}
function filmView(v){
 const w=canvas.clientWidth||1,h=canvas.clientHeight||1
 return {...v,mag:Math.min(lens(v).mag,filmW*h/w,1)}
}
function fitWalk(w){
 const h=(canvas.clientHeight||1)/filmView(w.origin).mag
 if(w.height===h)return
 w.height=h
 for(const m of w.clips){
  m.style.width=(h*filmW)+'px'
  m.style.height=h+'px'
 }
}
function discardWalk(w){
 if(!w||w.stopped)return
 w.stopped=true
 clearTimeout(w.guard);clearTimeout(w.start);clearTimeout(w.corner);clearTimeout(w.fade)
 w.abort.abort()
 w.cancel?.()
 for(const m of w.clips){
  m.onended=m.onplaying=m.onerror=m.onloadeddata=m.oncanplay=null
  m.pause()
  const url=m.src
  m.removeAttribute('src');m.load();m.remove()
  if(url.startsWith('blob:'))URL.revokeObjectURL(url)
 }
}
function planWalk(a,b){
 if(!current||a===b||!renderer.gl||lite||reduce.matches||document.hidden||
    !window.AbortController||!window.fetch||!window.URL?.createObjectURL||
    !document.createElement('video').canPlayType('video/mp4; codecs="avc1.640020"'))return null
 const keys=route(a,b)
 const w={origin:orientation(legs[keys[0]].start),dest:orientation(legs[keys[keys.length-1]].end),
          keys,abort:new AbortController(),clips:[],phase:'align',behind:false}
 // Descargar únicamente el recorrido elegido. Sin peticiones al reproducir, incluso al girar
 // en una esquina o si baja la velocidad de la red a mitad del camino.
 const loads=keys.map(async key=>{
  const m=document.createElement('video')
  w.clips.push(m)
  m.className='paso'
  m.playsInline=m.muted=m.defaultMuted=m.disablePictureInPicture=true
  m.setAttribute('playsinline','');m.setAttribute('webkit-playsinline','')
  m.setAttribute('aria-hidden','true')
  m.preload='auto'
  $('#sombra').before(m)
  const res=await fetch(key+'.mp4',{signal:w.abort.signal,cache:'force-cache'})
  if(!res.ok)throw Error('Tramo no disponible')
  const file=await res.blob()
  if(w.stopped)return false
  const ok=await new Promise(resolve=>{
   const done=value=>{m.onloadeddata=m.oncanplay=m.onerror=null;resolve(value)}
   m.onerror=()=>done(false)
   m.onloadeddata=m.oncanplay=()=>done(true)
   m.src=URL.createObjectURL(file)
   m.load()
  })
  return ok&&m.videoWidth>0
 })
 fitWalk(w)
 const limit=new Promise(resolve=>{
  w.cancel=()=>resolve(false)
  w.guard=setTimeout(w.cancel,5200)
 })
 w.ready=Promise.race([Promise.all(loads).then(r=>r.every(Boolean)).catch(()=>false),limit])
 .then(ok=>{
  clearTimeout(w.guard)
  if(!ok)discardWalk(w)
  return ok&&!w.stopped
 })
 return w
}
function startWalk(job){
 const w=job.walk
 job.to=w.dest
 w.delta=shortest(w.origin.yaw-pose.yaw)
 const delta=Math.hypot(w.delta,w.origin.pitch-pose.pitch)
 w.turn=clamp(115+delta*390+Math.abs(Math.log(pose.zoom))*230,155,1250)
 main.classList.add('andando')
 $('#llegar').hidden=false
}
function land(job){
 const w=job.walk
 if(w.stopped||w.phase==='landing')return
 clearTimeout(w.guard);clearTimeout(w.start);clearTimeout(w.corner)
 w.behind=true
 w.phase='landing'
 w.arrived=null
 repaint()
}
function playLeg(job,number){
 const w=job.walk,m=w.clips[number]
 w.phase='play'
 const active=()=>!w.stopped&&transition===job&&w.phase==='play'&&w.number===number
 w.number=number
 clearTimeout(w.guard)
 const arrive=()=>{if(active())land(job)}
 w.guard=setTimeout(arrive,legs[w.keys[number]].duration*1000+1850)
 m.onerror=arrive
 m.onended=()=>{
  if(!active())return
  if(number+1<w.clips.length)playLeg(job,number+1)
  else land(job)
 }
 m.onplaying=()=>{
  if(!active())return
  m.onplaying=null
  // En las rutas dobles se puede preparar la esquina mientras la primera
  // cámara está frenando. El segundo vídeo ya tiene el mismo encuadre.
  if(!number&&w.clips.length>1){
   w.corner=setTimeout(()=>{
    if(active()&&m.duration-m.currentTime<.14)w.clips[1].classList.add('empalme','visible')
   },Math.max(0,m.duration*1000-90))
  }
  if(number)m.classList.add('empalme')
  m.classList.add('visible')
  w.fade=setTimeout(()=>{
   if(!active())return
   if(number)w.clips[number-1].classList.remove('visible')
   if(!w.behind){w.behind=true;repaint()}
  },number?90:70)
 }
 try{m.play()?.catch(arrive)}catch{arrive()}
}
function advance(t,job){
 const w=job.walk
 fitWalk(w)
 if(w.phase==='align'){
  const u=clamp((t-job.start)/w.turn,0,1),f=easeStep(u)
  const a=lens(),b=filmView(w.origin)
  renderer.draw(current,{yaw:a.yaw+w.delta*f,pitch:a.pitch+(b.pitch-a.pitch)*f,mag:a.mag+(b.mag-a.mag)*f})
  if(u<1)repaint()
  else{
   // El navegador compone el cambio de capa sobre la posición inmóvil.
   // El primer paso arranca con la superficie de vídeo ya visible.
   w.phase='ready'
   w.clips[0].classList.add('visible')
   w.start=setTimeout(()=>{if(!w.stopped&&transition===job)playLeg(job,0)},145)
  }
  return
 }
 const to=filmView(job.to)
 if(w.phase==='ready')return
 if(w.phase==='play'){
  // El decodificador del navegador lleva el movimiento. No redibujar la esfera
  // en cada cuadro. La reserva de texturas de la llegada se llena por zonas.
  if(w.behind)renderer.warm(to)
  return
 }
 if(w.arrived==null){
  w.arrived=t
  renderer.draw(job.tex,to)
  for(const m of w.clips)m.classList.remove('visible','empalme')
 }
 const elapsed=t-w.arrived
 if(elapsed>=145){
  const natural=lens(job.to)
  const f=easeStep(clamp((elapsed-145)/295,0,1))
  if(f>=1||Math.abs(natural.mag-to.mag)<.001){finish();return}
  to.mag+=f*(natural.mag-to.mag)
 }
 renderer.draw(job.tex,to)
 repaint()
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
let renderer,current=null,pose,index=0,requested=0,req=0,id=0,transition=null,notice=0,preload=0
// El ambiente y las teselas de la posición actual siguen vivos durante la descarga.
let targetIndex=0
let speed=[0,0],lastTick=0,lastDrag=0,lastDistance=0,tap=false
const pts=new Map(),controls=[],pins=[]
const position=i=>i===2&&opts.get('vista')==='hojas'
 ?{yaw:50*deg,pitch:-7*deg,zoom:1}
 :{yaw:views[i].yaw*deg,pitch:views[i].tilt*deg,zoom:1}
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
function load(i){
 return new Promise((resolve,reject)=>{
  const img=new Image()
  img.decoding='async'
  img.fetchPriority='high'
  const timeout=setTimeout(()=>{
   img.onload=img.onerror=null;img.removeAttribute('src')
   reject(new Error('No hay respuesta'))
  },16000)
  img.onerror=()=>{clearTimeout(timeout);reject(new Error('Imagen no disponible'))}
  img.onload=()=>{clearTimeout(timeout);resolve(img)}
  img.src=dir+'base-'+(i+1)+'.jpg'
 })
}
function suggest(){
 clearTimeout(preload)
 if(lite||navigator.connection?.saveData||/2g/.test(navigator.connection?.effectiveType||'')||location.protocol==='file:')return
 // Dejar el siguiente JPEG en la caché HTTP sin crear otra textura.
 preload=setTimeout(()=>{
  if(document.hidden||transition||index!==requested)return
  const href=dir+'base-'+(wrap(index+1)+1)+'.jpg'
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
 discardWalk(job.walk)
 $('#llegar').hidden=true
 main.classList.remove('andando')
 if(current)renderer.dispose(current)
 current=job.tex;index=job.chosen;pose=job.to
 main.classList.remove('viaje')
 quality('base','Panorámica ligera')
 label();render();suggest()
 // Primero pintar la esfera y dar paso al gesto. Abrir la reserva de detalle después.
 if(!lite&&renderer.gl)requestAnimationFrame(()=>{
  if(!current||!renderer.gl)return
  renderer.enable();repaint()
 })
}
function update(t){
 req=0
 if(!current)return
 if(transition?.walk){advance(t,transition);return}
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
 discardWalk(pendingWalk);pendingWalk=null
 requested=i
 targetIndex=index
 stopMotion()
 main.classList.remove('limpio')
 clearTimeout(preload)
 say('')
 if(current&&i===index){pose=position(i);repaint();return}
 let walk=pendingWalk=planWalk(index,i)
 if(walk)repaint()
 const timer=setTimeout(()=>{if(job===id&&current)say((walk?'Preparando el camino hacia ':'Abriendo ')+views[i].title.toLowerCase()+'…')},320)
 try{
  const [image,ready]=await Promise.all([load(i),walk?.ready])
  if(job!==id)return
  pendingWalk=null
  targetIndex=i
  renderer.suspend?.()
  if(!ready||document.hidden||reduce.matches){discardWalk(walk);walk=null}
  let tex
  try{tex=renderer.upload(image)}catch(err){
   if(!renderer.gl)throw err
   discardWalk(walk);walk=null
   modoBasico()
   tex=renderer.upload(image)
  }
  say('')
  stopMotion()
  transition={chosen:i,tex,to:position(i),start:performance.now(),walk}
  if(!current||reduce.matches||!renderer.gl||document.hidden){
   finish()
  }else{
   if(walk)startWalk(transition)
   main.classList.add('viaje');repaint()
  }
  $('#inicio').hidden=true
 }catch(error){
  discardWalk(walk)
  if(job!==id)return
  pendingWalk=null
  console.error(error)
  targetIndex=requested=index;repaint()
  if(!current){
   $('#inicio p').textContent='No se pudo abrir la panorámica. Revisa la conexión e inténtalo de nuevo.'
   $('#intentar').hidden=false
  }else say('Esta vista no cargó. Toca de nuevo para reintentar.',3200)
 }finally{clearTimeout(timer)}
}
function dragBegin(e){
 if(transition?.walk&&e.target===canvas&&e.button===0){finish();return}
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
 if(tap&&p.el===canvas){
  main.classList.toggle('limpio')
  if(renderer.animated?.())return
 }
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
$('#llegar').onclick=finish
$('#prev').onclick=()=>go(requested-1)
$('#next').onclick=()=>go(requested+1)
$('#centrar').onclick=()=>go(index)
$('#intentar').onclick=()=>location.reload()
$('#mapa').onclick=()=>{
 if(index!==requested&&!transition){
  id++;discardWalk(pendingWalk);pendingWalk=null;requested=index;say('')
 }
 if(transition)finish()
 stopMotion()
 renderer.suspend?.()
 dialog.showModal()
}
dialog.addEventListener('close',repaint)
$('#cerrar').onclick=()=>dialog.close()
dialog.onclick=e=>{
 const rect=dialog.getBoundingClientRect()
 if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)dialog.close()
}
window.addEventListener('keydown',e=>{
 if(transition?.walk&&e.key==='Escape'){finish();return}
 if(dialog.open||!current||transition||e.ctrlKey||e.altKey||e.metaKey)return
 const key=e.key
 if(key==='Escape'){main.classList.remove('limpio');return}
 if(key==='Home'){go(index);return}
 if(key==='PageDown'||key==='PageUp'){go(requested+(key==='PageDown'?1:-1));return}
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
 if(document.hidden&&transition?.walk)finish()
 if(document.hidden)renderer.suspend?.()
 if(req)cancelAnimationFrame(req)
 req=0;repaint()
})
function modoBasico(){
 discardWalk(pendingWalk);pendingWalk=null;discardWalk(transition?.walk)
 $('#llegar').hidden=true;main.classList.remove('andando')
 renderer?.destroy?.()
 const copy=canvas.cloneNode(false)
 canvas.replaceWith(copy)
 canvas=copy
 current=null;transition=null
 main.classList.remove('viaje')
 $('#brisa').hidden=true
 renderer=porCPU(canvas)
}
function iniciar(){
 try{renderer=motor(canvas)}
 catch{modoBasico()}
 if(renderer.gl)canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault()
  if(e.target!==canvas)return
  modoBasico()
  $('#inicio').hidden=false
  go(requested)
 })
}
createUI()
iniciar()
const backup=new URLSearchParams(opts)
backup.set('modo','ligero')
$('#alternativa').href='?'+backup.toString()
$('#inicio p').textContent='Abriendo '+views[firstIndex].title.toLowerCase()+'…'
go(firstIndex)
})();
