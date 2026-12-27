const selection=[[0,"Vestido naranja degradado","Vestidos",59],
[7,"Set chaleco y pantalón","Conjuntos",65],
[1,"Vestido negro corto","Vestidos",37],
[2,"Vestido rojo largo","Vestidos",48],
[8,"Set chaleco y short blanco","Conjuntos",68],
[14,"Blusa drapeada roja","Tops",28],
[16,"Cartera acolchada","Accesorios",25],
[21,"Lentes 008","Accesorios",8],
[22,"Lentes 015","Accesorios",8],
[18,"Cartera tote con estuche","Accesorios",39]].map(([num,name,category,price])=>({
 id:'p'+num,name,category,price,photo:'figures/'+num+'.webp',
 sizes:category==='Accesorios'?[]:['S','M','L']
}))
const byId=Object.fromEntries(selection.map(p=>[p.id,p]))
function jump(top){
 window.scrollTo({top,behavior:reduce?'instant':'smooth'})
}
function browse(){
 finishWalk();toggleFit(false);jump($('catalog').offsetTop)
}
function pick(p,origin){
 const dialog=$('item'),image=$('bigpic'),add=$('add')
 const from=origin.getBoundingClientRect()
 dialog.classList.toggle('jewel',!p.sizes.length); image.src=p.photo;image.alt=p.name
 $('itemTitle').textContent=p.name
 $('itemCat').textContent=p.category
 $('amount').textContent='$'+p.price
 $('choose').hidden=!p.sizes.length
 let size=selected[p.id]||''
 const buttons=p.sizes.map(s=>{
  const b=document.createElement('button');b.textContent=s
  b.onclick=()=>{size=selected[p.id]=s;update()}
  return b
 })
 function update(){
  buttons.forEach(b=>b.setAttribute('aria-pressed',b.textContent===size))
  add.disabled=!!p.sizes.length&&!size
 }
 $('options').replaceChildren(...buttons);update()
 add.onclick=()=>{
  if(add.disabled)return
  cart.push({id:p.id,size});save();dialog.close();bag()
 }
 dialog.showModal();dialog.scrollTop=0;origin.classList.add("lifted");dialog.onclose=()=>origin.classList.remove("lifted")
 if(!reduce){
  const to=image.getBoundingClientRect()
  const dx=from.left+from.width/2-to.left-to.width/2,dy=from.top+from.height/2-to.top-to.height/2
  const timing={duration:550,easing:'cubic-bezier(.21,.75,.2,1)'}
  image.animate([{transform:'translate('+dx+'px,'+dy+'px) scale('+from.height/to.height+')'},{transform:'none'}],timing)
  dialog.querySelector('.buy').animate([{transform:'translateX(65%)',opacity:0},{transform:'none',opacity:1}],timing)
 }
}
function populate(filter){
 const products=selection.filter(p=>filter==='Todo'||p.category===filter)
 $('catNum').textContent=products.length+' piezas'
 $('catTitle').textContent=filter==='Todo'?'La colección':filter
 for(const b of $('categories').children)b.setAttribute('aria-pressed',b.textContent===filter)
 $('gallery').replaceChildren(...products.map(p=>{
  const card=document.createElement('button')
  card.className=p.sizes.length?'piece':'piece jewel'
  card.innerHTML='<span class="portrait"><img loading="lazy" decoding="async" src="'+p.photo+'" alt=""></span><span class="pname">'+p.name+'</span><span class="value">$'+p.price+'</span>'
  card.onclick=()=>pick(p,card.querySelector('img'))
  return card
 }))
}
for(const label of ['Todo','Vestidos','Conjuntos','Tops','Accesorios']){
 const button=document.createElement('button')
 button.textContent=label
 button.onclick=()=>{populate(label);window.scrollTo({top:$('catalog').offsetTop,behavior:'instant'})}
 $('categories').append(button)
}
populate('Todo')
$('discover').onclick=browse
$('up').onclick=$('return').onclick=()=>jump(0)
$('basket').onclick=()=>bag()
function retreat(){
 const dialog=$('item'),img=$('bigpic'),origin=[...document.querySelectorAll('.piece img')].find(el=>el.src===img.src)
 if(reduce||!origin){dialog.close();return}
 if(dialog.classList.contains('returning'))return
 dialog.classList.add('returning')
 const a=img.getBoundingClientRect(),b=origin.getBoundingClientRect()
 const dx=b.left+b.width/2-a.left-a.width/2,dy=b.top+b.height/2-a.top-a.height/2
 dialog.querySelector('.buy').animate([{opacity:1},{opacity:0,transform:'translateX(45%)'}],330)
 img.animate([{transform:'none'},{transform:'translate('+dx+'px,'+dy+'px) scale('+b.height/a.height+')'}],{duration:340,easing:'ease-in-out'}).onfinish=()=>{dialog.close();dialog.classList.remove('returning')}
}
$('dismiss').onclick=retreat
$('item').onclick=e=>{if(e.target===$('item'))retreat()}
history.scrollRestoration='manual'
