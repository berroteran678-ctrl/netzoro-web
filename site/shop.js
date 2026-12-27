(()=>{
const host=document.querySelector('#coleccion'),root=host.attachShadow({mode:'open'});
root.innerHTML=`<link rel="stylesheet" href="bag.css?v=4">
<dialog aria-labelledby="bagTitle">
<header><div class="row"><img src="eko.png" alt="EKO"><button class="close" aria-label="Cerrar bolsa" data-close>×</button></div>
<div class="row heading"><h1 id="bagTitle">Mi bolsa</h1><span id="units" class="small" aria-live="polite"></span></div></header>
<div id="empty"><svg viewBox="0 0 64 72" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M8 20h48l4 46H4zM21 30V16a11 11 0 0 1 22 0v14"/><path d="M23 43h18m-9-9v18"/></svg><h2>Tu bolsa está vacía</h2><p>Elige una franela del perchero y dale tu estilo.</p><button class="cta" id="explore">Ver perchero →</button></div>
<div id="items"></div>
<footer id="checkout"><p id="help"></p><a class="cta" id="wa" target="_blank" rel="noopener"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 17a10 10 0 1 1 3 3L2 22z"/><path fill="currentColor" stroke="none" d="M8 6q-2 1-1 4 2 6 8 7 3 0 3-3l-3-1.6-1.4 1.5q-3-1-4-4l1.2-1.2L9.5 6z"/></svg>Pedir por WhatsApp</a>
<div class="orderActions"><button class="more" id="withPhoto">Enviar con foto</button><button class="more" data-close>Seguir eligiendo</button></div></footer></dialog>`;
const products=[
 ['No Looking Back','Franela oversize blanca · Letras negras','tee'],
 ['Eko Blanco','Hoodie blanco · Logo al frente y gráfico en la espalda','white'],
 ['K-pop Café','Hoodie café · Estampado de personajes al frente','cafe']
];
const sizes=['XS','S','M','L','XL','XXL','Por definir'];
const $=q=>root.querySelector(q),bag=$('dialog');
const ref=i=>'EKO–0'+(i+1);
const url=lines=>'https://wa.me/584123564116?text='+encodeURIComponent(message(lines));
function message(lines){
 return '¡Hola, Eko! Me interesa este outfit:\n'+lines.map(({i,s,n,design})=>'• '+n+' × '+(i===3?design:products[i][1])+' ('+products[i][0]+') · '+(s===6?'Necesito ayuda con la talla':'Talla '+sizes[s])).join('\n')+'\n¿Me confirman disponibilidad, precio y opciones de entrega?'
}
products.push(['Personalizada','Franela oversize','eko']);
let cart=[];
try{cart=JSON.parse(localStorage.ekoBag||'[]').filter(x=>x&&Number.isInteger(x.i)&&products[x.i]&&Number.isInteger(x.s)&&sizes[x.s]&&Number.isInteger(x.n)&&x.n>0&&x.n<=99)}catch{}
function count(){
 document.querySelector('#count').textContent=cart.reduce((n,x)=>n+x.n,0);
 try{localStorage.ekoBag=JSON.stringify(cart)}catch{}
}
const identify=item=>{
 const label=String(item.design||'');
 const c=palette.findIndex(p=>label.includes(p[0]));
 return {c,mark:prints.findIndex(p=>label.includes(p)),back:label.includes('espalda')}
};
function thumbnail(el,item){
 if(item.i!==3){el.src=products[item.i][2]+'.webp';return}
 if(/^data:image\/webp;base64,/.test(item.thumb||'')){el.src=item.thumb;return}
 if(String(item.design).startsWith("Hoodie")){el.src="cafe.webp";return}
 const {c,mark}=identify(item);
 if(c<0){el.src='eko.png';return}
 const im=blanks[c];
 function show(){
 const cv=document.createElement('canvas');cv.width=240;cv.height=300;
 const g=cv.getContext('2d');g.drawImage(im,0,0,240,300);
 if(mark>=0&&mark<3){
  const print=document.createElement('canvas');print.width=print.height=300;
  paint(print,mark,c?'#f8efe1':'#161616');g.drawImage(print,73,69,94,94)
 }
 el.src=cv.toDataURL('image/webp',.91)
 }
 if(im.naturalWidth)show();else im.addEventListener('load',show,{once:true})
}
function merge(){
 cart=cart.filter((a,i,all)=>{
  const b=all.find(b=>b.i===a.i&&b.s===a.s&&b.design===a.design&&(!String(a.design).includes('Mi diseño')||a.thumb===b.thumb));
  if(!b||b===a||b.n+a.n>99)return true;
  b.n+=a.n;return false
 })
}
function review(){
 count();const units=cart.reduce((n,x)=>n+x.n,0);
 $('#units').textContent=units+' '+(units===1?'prenda':'prendas');
 const items=$('#items'),pos=items.scrollTop;items.replaceChildren();items.hidden=!units;
 $('#empty').hidden=!!units;
 cart.forEach((item,k)=>{
 const {i,s,n}=item,a=document.createElement('article'),{c,mark,back}=identify(item);
 a.innerHTML='<div class="thumb"><img alt=""></div><div><h2></h2><p class="desc"></p><select aria-label="Cambiar talla"></select><div class="tools"><div class="qty"><button aria-label="Restar">−</button><span>'+n+'</span><button aria-label="Sumar">+</button></div><button class="del">Quitar</button></div></div>';
 const name=a.querySelector('h2'),desc=a.querySelector('.desc');
 if(i===3&&c>=0){
  name.textContent=String(item.design).startsWith("Hoodie")?"Hoodie":"Eko Original";
  const sw=document.createElement('i');sw.className='swatch';sw.style.backgroundColor=palette[c][1];
  desc.append(sw,palette[c][0]+' · '+(prints[mark]||'Personalizada')+(mark===3?'':back?' · Espalda':' · Frente'))
 }else{name.textContent=i===3?item.design:products[i][0];desc.textContent=products[i][1]}
 thumbnail(a.querySelector('img'),item);
 const select=a.querySelector('select');sizes.forEach((size,k)=>select.add(new Option('Talla '+size,k,false,k===s)));
 select.onchange=()=>{item.s=Number(select.value);merge();review()};
 const [minus,plus,del]=a.querySelectorAll('button');minus.disabled=n===1;plus.disabled=n===99;
 minus.onclick=()=>{item.n--;review()};plus.onclick=()=>{item.n++;review()};del.onclick=()=>{cart.splice(k,1);review()};items.append(a)
 });
 items.scrollTop=pos;
 $('#checkout').hidden=!units;
 $('#help').textContent='El chat de EKO se abrirá con tu pedido escrito.'+(cart.some(x=>String(x.design).includes('Mi diseño'))?' Adjunta tu diseño en el chat.':'');
 $('#wa').href=url(cart);
 if(!bag.open){bag.showModal();items.scrollTop=0}
}
document.querySelector('#bag').onclick=review;
count();
function currentLine(){
 const design=selectedLabel(),t=size;
 const item={i:3,s:t?sizes.indexOf(t):6,n:1,design};
 const c=color,print=logo;
 if(print===4&&custom){
  const saved=document.createElement("canvas");saved.width=saved.height=600;saved.getContext("2d").drawImage(art,0,0,600,600);item.artwork=saved.toDataURL("image/webp",.96);
  const cv=document.createElement('canvas');cv.width=240;cv.height=300;
  const g=cv.getContext('2d');
  if(blanks[c].naturalWidth){g.drawImage(blanks[c],0,0,240,300);g.drawImage(art,73,69,94,94);item.thumb=cv.toDataURL('image/webp',.92)}
 }
 return item
}
host.addTee=()=>{
 cart.push(currentLine());merge();review();$('#items').lastElementChild?.scrollIntoView({block:'nearest'})
};
root.querySelectorAll('[data-close]').forEach(el=>el.onclick=()=>bag.close());
$('#explore').onclick=()=>{bag.close();if(modal.open)modal.close();rail.focus()};
bag.onclick=e=>{if(e.target===bag&&e.clientX<bag.getBoundingClientRect().left)bag.close()};
const sheet=document.createElement('dialog');
sheet.id='photoOrder';sheet.setAttribute('aria-label','Foto del pedido');
sheet.innerHTML=`<header class="row"><h2>Foto del pedido</h2><button class="close" aria-label="Cerrar foto">×</button></header>
<section id="gallery"></section>
<footer><p id="hint" role="status">Preparando la foto…</p>
<button id="sharePhoto" class="cta" hidden>Compartir foto</button>
<a id="openChat" class="cta" target="_blank" rel="noopener">Abrir chat con el mensaje ↗</a></footer>`;
root.append(sheet);
const gallery=$('#gallery'),share=$('#sharePhoto'),hint=$('#hint'),chat=$('#openChat');
let generation=0,files=[],links=[];
function resetSheet(){
 generation++;links.forEach(u=>URL.revokeObjectURL(u));links=[];files=[];gallery.replaceChildren()
}
sheet.querySelector('button.close').onclick=()=>sheet.close();
sheet.onclose=resetSheet;
function picture(src){
 const im=new Image();im.src=src;return im.decode().then(()=>im)
}
async function garment(item){
 const {c,mark,back}=identify(item);
 if(item.i!==3)return picture(products[item.i][2]+'.webp');
 if(c<0||mark<0)return null;
 if(item.design.startsWith("Hoodie")){
  const swatch=document.createElement("canvas");swatch.width=swatch.height=540;
  paint(swatch,mark,c?"#f8efe1":"#161616");const ctx=swatch.getContext("2d");ctx.globalCompositeOperation="destination-over";ctx.fillStyle=palette[c][1];ctx.fillRect(0,0,540,540);return swatch
 }
 if(mark===4&&!item.artwork)return item.thumb&&/^data:image\/webp;base64,/.test(item.thumb)?picture(item.thumb):null;
 if(!back&&mark===0)return picture(shots[c]);
 const base=back?await picture(motionSource(c,takes[c].end)):await picture(blanks[c].src);
 if(mark===3)return base;
 const cv=document.createElement('canvas'),ink=document.createElement('canvas');
 ink.width=ink.height=768;
 if(mark===4){
  if(!/^data:image\/(webp|png);base64,/.test(item.artwork))return null;
  ink.getContext('2d').drawImage(await picture(item.artwork),0,0,768,768)
 }else paint(ink,mark,c?'#f8efe1':'#161616');
 cv.width=base.width;cv.height=base.height;
 const g=cv.getContext('2d',{willReadFrequently:true});
 g.drawImage(base,0,0);
 if(!back){applyArt(g,561,540,462,462,0,c,null,ink);return cv}
 const s=cv.height/360;
 backPrint(g,c,takes[c].end,s,ink);
 const crop=document.createElement('canvas');
 crop.width=Math.round(170*s);crop.height=Math.round((c===1?238:215)*s);
 crop.getContext('2d').drawImage(cv,-(cv.width-crop.width)/2,-(c===1?6:0)*s);
 return crop
}
async function pagePhoto(lines,page,total){
 const cv=document.createElement('canvas');
 cv.width=1080;cv.height=lines.length===1?1350:200+lines.length*500;
 const g=cv.getContext('2d'),white='#f6f3ed',orange='#ff7949';
 g.fillStyle='#171716';g.fillRect(0,0,cv.width,cv.height);
 const write=(t,x,y,font,fill=white,w=960,align='left')=>{
  g.textAlign=align;g.font=font;g.fillStyle=fill;g.fillText(t,x,y,w)
 };
 await brand.decode();
 g.save();g.filter='invert(1)';g.globalCompositeOperation='screen';g.drawImage(brand,50,29,140,72);g.restore();
 write('MI PEDIDO   /   '+String(page+1).padStart(2,'0')+' DE '+String(total).padStart(2,'0'),1028,78,'26px monospace',orange,760,'right');
 for(const [idx,item] of lines.entries()){
  const {c,mark,back}=identify(item),tee=item.i===3&&c>=0&&!String(item.design).startsWith('Hoodie');
  const single=lines.length===1,y=130+idx*500;
  const im=await garment(item);
  if(!im)throw Error('missing item');
  const x=single?54:46,bw=single?972:368,bh=single?928:458;
  g.save();g.beginPath();g.roundRect(x,y,bw,bh,26);g.clip();
  const gradient=g.createRadialGradient(x+bw/2,y+bh/2,0,x+bw/2,y+bh/2,bh*.7);
  gradient.addColorStop(0,'#3c3b38');gradient.addColorStop(1,'#20201f');
  g.fillStyle=gradient;g.fillRect(x,y,bw,bh);
  const scale=Math.min(bw/im.width,bh/im.height);
  g.drawImage(im,x+(bw-im.width*scale)/2,y+(bh-im.height*scale)/2,im.width*scale,im.height*scale);g.restore();
  const tx=single?58:464,ty=single?1110:y+111,max=single?960:562;
  const name=tee?'Eko Original · '+palette[c][0]:item.i===3?"Hoodie · "+palette[c][0]:products[item.i][0];
  const desc=tee?prints[mark]:item.i===3?prints[mark]+(back?" · Espalda":" · Frente"):products[item.i][1];
  write(tee?(mark===3?'LISA':back?'ESTAMPADO EN ESPALDA':'ESTAMPADO AL FRENTE'):'COLECCIÓN EKO',tx,ty,'bold 25px monospace',orange,max);
  write(name,tx,ty+64,'bold 51px Arial',white,max);
  write(desc,tx,ty+115,'35px Arial','#d3cec6',max);
  write('Talla '+(item.s===6?"por definir":sizes[item.s])+'   /   '+item.n+(item.n===1?' unidad':' unidades'),tx,ty+(single?177:205),'bold 33px Arial',white,max)
 }
 if(lines.length>1)write('EKO®    /    DROP 01',52,cv.height-36,'24px monospace','#ccc');
 g.fillStyle=orange;g.fillRect(0,cv.height-10,cv.width,10);
 const blob=await new Promise(resolve=>cv.toBlob(resolve,'image/jpeg',.94));
 if(!blob)throw Error('export');
 return new File([blob],'EKO-pedido-'+(page+1)+'.jpg',{type:'image/jpeg'})
}
function manual(){
 share.hidden=true;chat.className='cta';
 hint.textContent='Guarda '+(files.length===1?'la foto':'las fotos')+' y abre el chat de EKO. Adjunta '+(files.length===1?'la imagen':'las imágenes')+' antes de enviar.'
}
async function order(lines){
 resetSheet();const id=generation;
 const snapshot=lines.map(a=>({...a}));
 share.hidden=true;chat.href=url(snapshot);chat.className='cta';
 hint.textContent='Preparando la foto…';chat.hidden=true;sheet.showModal();gallery.scrollTop=0;
 const total=Math.ceil(snapshot.length/4);
 try{
  for(let i=0;i<total;i++){
   const file=await pagePhoto(snapshot.slice(i*4,i*4+4),i,total);
   if(id!==generation)return;
   files.push(file);
   const u=URL.createObjectURL(file);links.push(u);
   const div=document.createElement('div'),img=document.createElement('img'),save=document.createElement('a');
   img.src=u;img.alt='Pedido EKO '+(i+1)+' de '+total;save.href=u;save.download=file.name;
   save.textContent='Guardar foto'+(total>1?' '+(i+1):'')+' ↓';div.append(img,save);gallery.append(div)
  }
  chat.hidden=false;
  if(!navigator.share||!navigator.canShare?.({files})){manual();return}
  share.hidden=false;chat.className='more';
  const data={files,text:message(snapshot)};
  const withText=navigator.canShare(data);
  share.textContent=withText?'Compartir pedido con foto':total>1?'Compartir fotos':'Compartir foto';
  hint.textContent='Elige WhatsApp y selecciona EKO (+58 412 356 4116). Si no tienes el contacto, guarda la foto y adjúntala en el chat de EKO.';
  share.onclick=async()=>{
   try{await navigator.share(withText?data:{files})}
   catch(e){if(e.name!=='AbortError'&&generation===id)manual()}
  }
 }catch{
  if(id!==generation)return;
  resetSheet();chat.hidden=false;hint.textContent='No se pudo preparar la foto completa. Puedes enviar los detalles por texto.'
 }
}
$('#withPhoto').onclick=()=>{if(cart.length)order(cart)};
document.querySelector('a.send').onclick=e=>{e.preventDefault();order([currentLine()])};
})();
const pieces=[
 ['Original · Negro',1,0,false],
 ['Original · Café',2,0,false],
 ['Original · Marfil',0,0,false]
];
const rail=$('#rail'),modal=$('#product'),total=pieces.length;
let startTime=0,from=0;
let chosen=0,position=0,goal=0,hold,spacing=1,anim=0;
const wrap=i=>(i%total+total)%total;
function select(i){
 
 startTime=performance.now();from=position;goal=i;chosen=wrap(i);$('#name').textContent='Eko Original';$('.gesture').textContent='Oversize  /  '+palette[pieces[chosen][1]][0];
 document.querySelectorAll('#dots button').forEach((b,k)=>pressed(b,k===chosen));
 run()
}
const shots=['crema.webp','negro.webp','moka.webp'];
function photo(c){
 const node=document.createElement('div');node.className='still';
 node.innerHTML='<img draggable="false" src="'+shots[c]+'" alt=""><svg viewBox="0 0 1122 1402" aria-hidden="true"><path d="M561 133 V87 Q561 77 573 66 C607 24 548 12 548 42" fill="none" stroke="#cbc7bd" stroke-width="5.4" stroke-linecap="round"/></svg>';
 return node
}
const stage=$('.stage'),hero=photo(1),pose=$('#pose'),ctx=pose.getContext('2d',{willReadFrequently:true});
stage.append(hero);
let view=0,v=0,tick,dragging,frames=[],current=-1;
$('#magnify').onclick=()=>{pressed($('#magnify'),stage.classList.toggle('closeup'));draw(v)};
const labels=['En percha','De frente','De espalda'],dots=labels.map((label,i)=>button('#mediaDots',label,()=>go(i)));

const takes=[
 {dir:'ivory',stop:28,end:76,shift:-2},
 {dir:'omni',stop:26,end:78,shift:-4.2},
 {dir:'coffee',stop:32,end:79,shift:1}
];
function fitShirt(t){
 const ease=(a,b)=>{const f=Math.min(1,Math.max(0,(t-a)/(b-a)));return f*f*(3-2*f)};
 const img=hero.firstElementChild;
 hero.style.opacity=t>=1?0:1;
 pose.style.opacity=t<=0?0:1;
 if(t<=0||t>=1){
  hero.style.transform='translateX(-50%)';
  hero.style.transformOrigin=pose.style.transformOrigin='';
  hero.lastElementChild.style.opacity=img.style.maskImage=pose.style.maskImage=pose.style.transform='';
  return
 }
 // Match collar, sleeve span and hem to the worn shirt in each front photograph.
 const [cx,neck,span,hem]=[[102,66,114,189],[295,85,109,209],[500,67,111,189]][color];
 const ph=pose.offsetHeight,pw=pose.offsetWidth,hh=hero.offsetHeight,hw=hero.offsetWidth;
 const unit=Math.min(ph/360,pw/(color===1?182.25:200));
 const dx=pose.offsetLeft+pw/2+(cx-100-200*color)*unit-hero.offsetLeft;
 const dy=pose.offsetTop+ph/2+((neck+hem)/2-180)*unit-hero.offsetTop-(matchMedia('(max-width:800px)').matches?0:hh/2)-hh*.027;
 const fit=ease(0,.46),remove=ease(.37,.54);
 const sx=1+fit*(span*unit/(hw*.82)-1),sy=1+fit*((hem-neck)*unit/(hh*.765)-1);
 hero.style.transformOrigin='50% 52.7%';
 hero.style.transform='translateX(-50%) translate('+dx*fit+'px,'+dy*fit+'px) scale('+sx+','+sy+')';
 hero.lastElementChild.style.opacity=1-ease(0,.19);
 const edge=remove*108-6+ease(0,.23)*9;
 img.style.maskImage='linear-gradient(transparent '+edge+'%, black '+(edge+5)+'%)';
 // Uncover the arms and legs from the hem and the head from the collar.
 const head=ease(.40,.70),legs=ease(.29,.72);
 const collar=ph/2+(neck-180)*unit,waist=ph/2+(hem-180)*unit;
 pose.style.maskImage="linear-gradient(rgba(0,0,0,"+head+") "+(collar-12)+"px,black "+(collar+5)+"px,black "+(waist-5)+"px,rgba(0,0,0,"+legs+") "+(waist+32)+"px)";
 pose.style.opacity=ease(.27,.43);
 pose.style.transformOrigin='50% 40%';
 pose.style.transform='translateY('+(unit*6*(1-ease(.38,1)))+'px) scale('+(1+.022*Math.sin(Math.PI*ease(.42,1)))+')';
}
let paintedFrame=null;
function draw(n){
 v=n;
 fitShirt(Math.min(1,n*1.52));
 const take=takes[color];
 if(matchMedia("(max-width:800px) and (orientation:portrait)").matches){
  const focus=limit((n-.34)/.53)*limit((1.4-n)/.26);
  const reach=Math.pow(Math.max(0,1-Math.pow((n-1.20)/.16,2)),2);
  const offset=take.shift*focus+(color===2?5.4:color===1?3.7:1.4)*reach;
  const scale=1-(color===1?.046:.07)*focus-(color===1?.075:.04)*reach;
  pose.style.transform+=' translate('+offset+'%,'+(-2*focus)+'%) scale('+scale+')';
 }
 const target=Math.round(n<=1?take.stop*limit((n-.23)/.77):take.stop+(take.end-take.stop)*(n-1));
 let found=-1;
 frames.forEach((im,k)=>{if(im.complete&&im.naturalWidth && (found<0||Math.abs(k-target)<Math.abs(found-target)))found=k});
 if(found<0)return;
 const im=frames[found];
 const dpi=stage.classList.contains('closeup')?2:1;
 if(paintedFrame&&paintedFrame.im===im&&paintedFrame.dpi===dpi&&paintedFrame.logo===logo&&paintedFrame.side===side&&paintedFrame.custom===custom&&paintedFrame.brand===brand.naturalWidth)return;
 if(pose.width!==im.width*dpi){pose.width=im.width*dpi;pose.height=im.height*dpi}
 ctx.clearRect(0,0,pose.width,pose.height);ctx.drawImage(im,0,0,pose.width,pose.height);dress(ctx,color,found)
 paintedFrame={im,dpi,logo,side,custom,brand:brand.naturalWidth};
}
window.updateLook=()=>{
 renderRack();
 if(!modal.open)return;
 if(current===color){draw(v);return}
 current=color;
 $('.panel h1').textContent='Eko Original';
 ctx.clearRect(0,0,pose.width,pose.height);
 frames=[];
 const front=[],all=[];
 const {dir,end,stop}=takes[color];
 for(const k of [0,stop,end,...Array.from({length:end+1},(_,i)=>i)]){
  if(frames[k])continue;
  const im=frames[k]=new Image();
  im.decoding='async';
  im.src=motionSource(color,k);
  const decoded=im.decode().then(()=>{
   if(frames[k]===im && (k===0||k===end||k===stop||dragging))draw(v);
  });
  if(k<=stop)front.push(decoded);
  all.push(decoded)
 }
 readyFront=Promise.allSettled(front);readyFrames=Promise.allSettled(all);
 draw(v)
};
let poseGeneration=0,readyFrames=Promise.resolve(),readyFront=Promise.resolve();
function go(i,instant=false){
 stage.removeAttribute('aria-busy');
 const ticket=++poseGeneration;
 cancelAnimationFrame(tick);view=wrap(i);
 dots.forEach((b,k)=>pressed(b,k===view));
 stage.classList.toggle('onBody',view!==0);
 $('#currentView').textContent=labels[view];
 $('#modelLink').textContent=['Ver modelo →','Ver espalda →','Ver franela →'][view];
 const origin=v,distance=Math.abs(view-origin);
 let start,previous;
 const duration=Math.max(210,distance>1?2680:distance*(Math.min(view,origin)>=1?1490:1230));
 if(instant||origin===view)return draw(view);
 function step(now){
 if(ticket!==poseGeneration||!modal.open||dragging)return;
 start??=now;if(previous)start+=Math.max(0,now-previous-65);previous=now;
 const p=Math.min(1,Math.max(0,(now-start)/duration));
 const eased=.81*p+.19*p*p*(3-2*p);
 draw(p===1?view:origin+(view-origin)*eased);
 if(p<1)tick=requestAnimationFrame(step)
 }
 const play=()=>{if(ticket===poseGeneration&&modal.open&&!dragging)tick=requestAnimationFrame(step)};
 const ready=Math.max(view,origin)<=1?readyFront:readyFrames;
 if(frames.every(im=>im.complete&&im.naturalWidth))play();
 else {
  stage.setAttribute('aria-busy','true');
  ready.then(()=>{if(ticket===poseGeneration){stage.removeAttribute('aria-busy');play()}})
 }
}
function slideIntoDetail(source){
 if(reduced||!source)return;
 const target=hero.getBoundingClientRect(),panel=$('.panel');
 const dx=source.x+source.width/2-target.x-target.width/2;
 const dy=source.y+source.height/2-target.y-target.height/2;
 const ratio=source.height/target.height;
 const options={duration:560,easing:'cubic-bezier(.22,.75,.16,1)'};
 stage.classList.add('sliding');
 const flight=hero.animate([
 {transform:'translateX(-50%) translate('+dx+'px,'+dy+'px) scale('+ratio+')'},
 {transform:'translateX(-50%) translate(0,0) scale(1)'}
 ],options);
 panel.animate([{transform:'translateX(104%)',opacity:0},{transform:'translateX(0)',opacity:1}],options);
 flight.onfinish=()=>stage.classList.remove('sliding')
}
function detail(i,n=0){
 const source=(!modal.open&&i===chosen)?racks[i].cv.getBoundingClientRect():null;
 color=pieces[i][1];size='';stage.classList.remove('closeup');pressed($('#magnify'),false);if(n&&side===-1)n=2;
 $('.subtitle').textContent='Franela oversize';
 $('#navigation').close();modal.show();modal.scrollTop=0;$('.panel').scrollTop=0;go(n,true);refresh();slideIntoDetail(source)
}
$('#close').onclick=()=>modal.close();
$('#name').onclick=()=>detail(chosen);
$('#open').onclick=()=>detail(chosen);
$('#mediaPrev').ariaLabel='Vista anterior';$('#mediaNext').ariaLabel='Vista siguiente';
function advance(dir){if(v!==view)return;go(view+dir)}
$('#mediaPrev').onclick=()=>advance(-1);
$('#mediaNext').onclick=$('#modelLink').onclick=()=>advance(1);
modal.onkeydown=e=>{if(e.key==='ArrowLeft')advance(-1);if(e.key==='ArrowRight')advance(1)};
modal.onclose=()=>{poseGeneration++;stage.classList.remove('sliding');select(pieces.findIndex(p=>p[1]===color));cancelAnimationFrame(tick);dragging=null};
const racks=[];
function initRack(){
 pieces.forEach(([name,c,l,h],i)=>{
  const cv=photo(c);const profile=new Image();profile.className='profile';profile.src='side'+c+'.webp';profile.alt='';cv.append(profile);rail.append(cv);
  const card=button('#grid',name,()=>detail(i)),snap=new Image();
  snap.src=shots[c];snap.alt=name;card.append(snap);
  const note=document.createElement('span');note.textContent=(h?'Hoodie':'Oversize')+' · '+palette[c][0];
  card.append(name,note);racks.push({cv,snap});
  button('#dots',name,()=>select(goal+wrap(i-chosen+1)-1))
 });
 new ResizeObserver(()=>{run()}).observe(rail);
 select(0);
}
function run(){if(!anim)anim=requestAnimationFrame(layout)}
let railKey='';
const rod=$('#rod');
function chromeRail(w,h,sag){
 const key=[w,h,sag].join('/');if(key===railKey)return;railKey=key;
 rod.width=w*2;rod.height=rail.clientHeight*2;
 const g=rod.getContext('2d');g.scale(2,2);
 ['#383737','#77746e','#a49f97','#fffdf6','#b7b4ad','#686662','#323232'].forEach((col,j)=>{
 const y=.084*h+(j-3)*.85;g.lineWidth=1.5;g.strokeStyle=col;g.beginPath();g.moveTo(0,y);g.quadraticCurveTo(w/2,y+2*sag,w,y);g.stroke()
 })
}
function layout(now){
 anim=0;
 const u=Math.min(1,Math.max(0,(now-startTime)/310));
 if(!hold)position=reduced||u>=1?goal:from+(goal-from)*(1-(1-u)**3);
 const w=rail.clientWidth,h=racks[0].cv.clientHeight;
 const sag=Math.min(w*.072,h*.116);
 chromeRail(w,h,sag);
 spacing=Math.min(w*.416,Math.max(h*.61,w*.30));
 racks.forEach(({cv},k)=>{
  const t=wrap(k-position+1.5)-1.5,x=t*spacing,r=Math.abs(t);
  const drop=sag*(1-4*x*x/(w*w)), a=Math.min(1,r),depth=1-.18*a;
  const fit=Math.min(1,w*.92/h);
  cv.style.transform='translate(calc(-50% + '+x+'px),'+(drop+h*(.084-.032*depth*fit))+'px) scale('+depth*fit+','+depth*fit+')';
  const z=Math.min(1,Math.max(0,(a-.16)/.58)),p=z*z*(3-2*z);
 const [front,hook,edge]=cv.children;
 front.style.transform='perspective(1100px) rotateY('+(-Math.sign(t)*p*73)+'deg)';
 front.style.opacity=hook.style.opacity=String(1-p);
 edge.style.opacity=String(p);edge.style.transform='scaleX('+((t<0?-1:1)*(1+.48*(1-p)))+')';
 cv.style.zIndex=String(10-Math.round(r*4));
  cv.style.opacity=String(Math.max(0,Math.min(1,(1.5-r)*4))*(1-.09*a));
 });
 if(!hold&&position!==goal)run()
}
rail.onpointerdown=e=>{if(hold||e.button!==0)return;rail.setPointerCapture(e.pointerId);hold={id:e.pointerId,x:e.clientX,pos:position}};
rail.onpointermove=e=>{if(hold?.id!==e.pointerId)return;position=hold.pos+(hold.x-e.clientX)/spacing;run()};
rail.onpointerup=e=>{
 if(hold?.id!==e.pointerId)return;
 const dx=e.clientX-hold.x;hold=null;
 if(Math.abs(dx)<6){
 const t=Math.round(position+(e.clientX-rail.getBoundingClientRect().left-rail.clientWidth/2)/spacing);
 if(t===goal)detail(chosen);else select(t)
 }else select(Math.round(position-Math.sign(dx)*.33))
};
rail.onpointercancel=()=>{hold=null;select(Math.round(position))};
$('#prev').onclick=()=>select(goal-1);$('#next').onclick=()=>select(goal+1);
rail.onkeydown=e=>{if(e.key==='ArrowLeft')select(goal-1);if(e.key==='ArrowRight')select(goal+1);if(e.key==='Enter')detail(chosen)};
initRack();refresh()

const previewLook=['#negro','#cafe','#marfil'].indexOf(location.hash);if(previewLook>=0){
 const intro=document.getElementById('intro'),showPreview=()=>requestAnimationFrame(()=>detail(previewLook));
 if(intro.open)intro.addEventListener('close',showPreview,{once:true});else showPreview();
}
function motionSource(c,k){
 const dir=c===1&&k>=53?'back-black':takes[c].dir;
 return dir+'/'+k+'.webp'
}
