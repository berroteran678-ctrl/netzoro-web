const key='runway-'+store.brand+'-16'
let saved=[],cart=[],selected={}
try{({saved,cart}=JSON.parse(localStorage.getItem(key))||{saved:[],cart:[]})}catch{}
const exists=id=>looks.some(a=>a.id===id)
saved=saved.filter(exists);cart=cart.filter(x=>byId[x.id] ? (byId[x.id].sizes.length ? byId[x.id].sizes.includes(x.size) : x.size==="") : exists(x.id)&&store.sizes.includes(x.size))
function save(){
 try{localStorage.setItem(key,JSON.stringify({saved,cart}))}catch{}
 $('bagCount').textContent=cart.length;$('qty').textContent=cart.length;$('qty').hidden=!cart.length
}
function caption(i){
 const a=looks[i]
 $('tone').textContent='Look '+pad(i+1)+' / '+a.color
 $('name').textContent=a.name
 $('collection').textContent=store.collection+'  ·  '+pad(i+1)+' / '+pad(looks.length)
 $('fav').classList.toggle('on',saved.includes(a.id))
 $('fav').setAttribute('aria-pressed',saved.includes(a.id))
}
function sizing(){
 const a=looks[active]
 $('lookTitle').textContent=a.name
 $('lookIndex').textContent='Look '+pad(active+1)+' · '+a.color
 $('sizes').replaceChildren(...store.sizes.map(size=>{
  const b=document.createElement('button');b.textContent=size
  b.setAttribute('aria-pressed',selected[a.id]===size)
  b.onclick=()=>{selected[a.id]=size;sizing()}
  return b
 }))
 $('summary').disabled=!selected[a.id]
}
function draw(){
 active=mod(target);caption(active);displayStage();sizing()
}
function detail(){finishWalk();toggleFit(true)}
function show(title,html){
 sheet.scrollTop=0;$('heading').textContent=title;$('body').innerHTML=html
 if(!sheet.open)sheet.showModal()
}
function list(f=false){
 finishWalk();toggleFit(false)
 show(f?'Favoritos':store.collection,(f?'':'<button class="browseAll" id="browseAll">Explorar catálogo <span>↓</span></button>')+looks.map((a,i)=>f&&!saved.includes(a.id)?'':'<button class="mini" data-i="'+i+'"><img src="'+outfits[i]+'" alt=""><div><small>'+a.color+'</small><p>'+a.name+'</p></div><span>↗</span></button>').join('')+(f&&!saved.length?'<p>Aún no has guardado prendas.</p>':'')+'<button id="saved" class="cta">'+(f?'Ver colección':'Favoritos ('+saved.length+')')+'</button>')
 if(!f)$('browseAll').onclick=()=>{sheet.close();browse()}
 $('saved').onclick=()=>list(!f)
 document.querySelectorAll('.mini[data-i]').forEach(b=>b.onclick=()=>{
  sheet.close()
  const i=+b.dataset.i
  if(i===active)return detail()
  const distance=mod(i-active)
  go(target+(distance>looks.length/2?distance-looks.length:distance))
 })
}
function bag(){
 finishWalk()
 show('Mi bolsa · '+cart.length,cart.map(({id,size},i)=>{
  const j=looks.findIndex(a=>a.id===id),a=byId[id]||looks[j]
  const info=(a.price?'$'+a.price:a.color)+(size?' · Talla '+size:'')
  return '<div class="mini"><img src="'+(a.photo||outfits[j])+'" alt=""><div><small>'+info+'</small><p>'+a.name+'</p></div><button data-remove="'+i+'">Quitar</button></div>'
 }).join('')+(cart.length?'<p>Bolsa de demostración. No se realizan cobros ni envíos.</p>':'<h2>Tu bolsa está vacía</h2>')+'<button class="cta" id="keep">Seguir explorando</button>')
 $('keep').onclick=()=>{sheet.close();toggleFit(false)}
 document.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{cart.splice(+b.dataset.remove,1);save();bag()})
}
$('summary').onclick=()=>{
 finishWalk()
 const id=looks[active].id,size=selected[id]
 if(!size)return
 cart.push({id,size});save();bag()
}
$('closeFit').onclick=()=>toggleFit(false)
$('bag').onclick=bag;$('menu').onclick=()=>list()
$('fav').onclick=()=>{
 finishWalk();const id=looks[active].id
 saved=saved.includes(id)?saved.filter(v=>v!==id):[...saved,id]
 save();caption(active)
}
$('product').onclick=detail
$('brand').onclick=()=>{finishWalk();toggleFit(false);pos=target=reduce?0:1;draw();welcome()}
sheet.querySelector('.close').onclick=()=>sheet.close()
sheet.onclick=e=>{if(e.clientY<sheet.getBoundingClientRect().top)sheet.close()}
function moveLook(dir){
 toggleFit(false);go(target+dir)
}
$('prev').onclick=()=>moveLook(-1);$('next').onclick=()=>moveLook(1)
onkeydown=e=>{
 if(!intro.hidden||sheet.open||$('item').open||window.scrollY>innerHeight/2)return
 if(e.key==='Escape')toggleFit(false)
 if(['ArrowLeft','ArrowRight'].includes(e.key))moveLook(e.key==='ArrowLeft'?-1:1)
}
document.title=store.brand+' · Pasarela'
document.querySelectorAll('#intro>img,#brand img').forEach(img=>{img.src=store.logo;img.alt=store.brand})
$('app').style.backgroundColor=store.background
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!intro.hidden)welcome()})
save();draw();toggleFit(false);welcome()
