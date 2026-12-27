// Datos de la tienda. Cada carpeta contiene front, side y back en WebP y walk.mp4.
const store={brand:'ITZO',logo:'logo.png',collection:'Colección 01',background:'#efc1a9',sizes:['XS','S','M','L','XL'],demo:true}
const looks=[
 {id:'white',cue:28,exit:58,axis:[70,69,67,65,63,59,56,52,49,47,46,45,45,44,44,44],name:'Conjunto con encaje',color:'Blanco',duration:4,arrival:2.08,offset:.28,poses:false},
 {id:'black',cue:24,exit:54,axis:[68,67,65,63,59,56,52,49,46,44,44,44,44,44,44],name:'Top y pantalón amplio',color:'Negro',duration:4,arrival:1.8,offset:.24,poses:false},
 {id:'cocoa',cue:19,exit:40,axis:[50,50,49,48,47,46,45,45,45,45,45],name:'Vestido corto',color:'Chocolate',duration:3,arrival:1.15,offset:.05,poses:false}
]
const rootFor=j=>'products/'+looks[j].id+'/'
const outfits=looks.map((_,i)=>rootFor(i)+'front.webp')
const $=id=>document.getElementById(id),scene=$('scene'),sheet=$('sheet'),mod=x=>((x%looks.length)+looks.length)%looks.length
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches,intro=$('intro')
let pos=reduce?0:1,target=pos,active=-1,raf
const pad=n=>String(n).padStart(2,'0')
