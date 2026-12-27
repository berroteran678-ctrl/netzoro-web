'use strict';
const canvas=document.querySelector('canvas');
const {sin,cos,PI,hypot,min,max}=Math, sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),unit=a=>a.map(x=>x/hypot(...a)),cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d],sat=x=>min(1,max(0,x)),ease=t=>sat(t)**2*(3-2*sat(t));
function rotate([x,y,z],[a,b,c]){
 let u=y*cos(a)-z*sin(a),v=z*cos(a)+y*sin(a),r=x*cos(b)+v*sin(b);
 return [r*cos(c)-u*sin(c),r*sin(c)+u*cos(c),v*cos(b)-x*sin(b)]
}
const det=([x,y],[a,b])=>x*b-y*a;
function triangulate(p){
 const ids=p.map((_,i)=>i),faces=[];
 while(ids.length>3){
 let k=ids.findIndex((b,i)=>{
 let a=ids.at(i-1),c=ids[(i+1)%ids.length];
 let left=(a,b,c)=>det(sub(p[b],p[a]),sub(p[c],p[a]));
 return left(a,b,c)>0&&!ids.some(j=>j!==a&&j!==b&&j!==c&&left(a,b,j)>=0&&left(b,c,j)>=0&&left(c,a,j)>=0)
 });if(k<0)throw Error('Perfil incorrecto');
 faces.push([ids.at(k-1),ids[k],ids[(k+1)%ids.length]]);ids.splice(k,1)
 }return [...faces,ids]
}
let parts=[];
function solid(profile,center,depth,bevel,travel,spin,metal){
 const p=profile.map(([a,b])=>[a-center[0],center[1]-b]).reverse(),faces=[];
 const inset=p.map((b,i)=>{
 let [a,c]=unit(sub(b,p.at(i-1))),[d,e]=unit(sub(p[(i+1)%p.length],b)),f=1/(1+a*d+c*e);
 return [-(c+e)*f,(a+d)*f]});
 const ring=(r,z)=>p.map(([x,y],i)=>[x+inset[i][0]*r,y+inset[i][1]*r,z]);
 const levels=[[bevel,-depth],[bevel*.83,-depth+.035*bevel],[.07*bevel,-depth+.85*bevel],[0,-depth+bevel],[0,depth-bevel],[.07*bevel,depth-.85*bevel],[bevel*.83,depth-.035*bevel],[bevel,depth]].map(v=>ring(...v));
 for(let tri of triangulate(p)){faces.push(tri.map(i=>levels.at(-1)[i]),tri.slice().reverse().map(i=>levels[0][i]))}
 for(let k=1;k<levels.length;k++)p.forEach((_,i)=>{let j=(i+1)%p.length,l=levels[k-1],h=levels[k];faces.push([l[i],l[j],h[j],h[i]])});
 parts.push({faces,center:[center[0]-360,309-center[1],metal?62:-59],travel,spin,metal})
}
for(let side of [-1,1])for(let up of [-1,1]){
 let x=360+side*258,y=309-up*152;
 solid([[x-94,y-150],[x+94,y-150],[x+94,y+150],[x-94,y+150]],[x,y],65,14,[side*(205+up*38),up*183,side*up*230-110],[up*.46,side*.58,-side*up*.25],0)
}
const top=[[8,7],[212,7],[422,218],[234,218],[234,253],[380,253],[275,358],[8,107]];
solid(top,[211,164],53,10,[176,149,264],[-.44,.58,.27],1);
solid(top.map(([x,y])=>[720-x,618-y]),[509,454],53,10,[-115,-162,174],[.46,-.59,.23],1);
let gl=canvas.getContext('webgl',{antialias:true,alpha:true,premultipliedAlpha:false}),ctx,program,buffer;
if(gl){
 program=gl.createProgram();
 function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(program,s)}
 shader(gl.VERTEX_SHADER,`attribute vec3 pos,norm,local;attribute float mat; uniform vec2 scale; varying vec3 N,V,P;varying float M;
 void main(){N=norm;P=local;V=pos;M=mat;gl_Position=vec4(pos.xy*scale, pos.z*1.006-44.,pos.z);}`);
 shader(gl.FRAGMENT_SHADER,`precision highp float;
 uniform float glint; varying vec3 N,P,V;varying float M;
 float grain(vec2 v){return fract(sin(dot(mod(v,500.),vec2(12.9898,78.233)))*43758.5453);}
 float band(float v,float w){return exp(-v*v/w);}
 void main(){
 vec3 n=normalize(N),eye=normalize(vec3(-V.xy,V.z)),r=reflect(-eye,n);
 float f=1.-max(0.,dot(n,eye));
 float u=r.x*.72+r.y*.95+P.y*.0012-P.x*.00055;
 float intensity=.11+.39*max(0.,n.z)+.21*n.y+.14*n.x;
 intensity+=.82*band(u-.04,.105)+.64*band(u+.92,.024)+1.15*band(u-.94,.022)+.27*band(r.y+.53,.044);
 intensity+=.75*band(r.x+.89,.008)+.37*band(r.y-.85,.007);
 intensity+=1.2*band((P.x+.34*P.y)*.0025-glint,.033);
 vec3 tint=mix(vec3(.86,.89,.94),vec3(1.23,.42,.043),M);
 vec3 col=tint*max(.055,intensity);
 col+=vec3(1.,.56,.28)*pow(f,3.)*.56;
 col+=vec3(1.,.86,.68)*max(intensity-1.14,0.)*.54;
 float g=grain(floor(vec2((P.x*.4+P.y+P.z*.61)*2.,P.x*.032)));
 col=min(col,vec3(.68))+.32*(1.-exp(-max(col-.68,vec3(0.))*2.35));col*=.91+.14*g+.063*grain(gl_FragCoord.xy);
 gl_FragColor=vec4(col,1.);}`);
 gl.linkProgram(program);gl.useProgram(program);buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 for(const [name,size,off] of [['pos',3,0],['norm',3,3],['local',3,6],['mat',1,9]]){let a=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,size,gl.FLOAT,false,40,off*4)}
 gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0)
}else ctx=canvas.getContext('2d');
let w,h,d,dirty=true,last=0;
function resize(){w=canvas.clientWidth;h=canvas.clientHeight;d=min(2,devicePixelRatio);canvas.width=w*d;canvas.height=h*d;dirty=true;if(gl)gl.viewport(0,0,canvas.width,canvas.height)}
resize();
const data=new Float32Array(120000);
const gallery=document.querySelector('#studio'), cards=[...document.querySelectorAll('#stills button')];
const pictures=cards.map(card=>document.querySelector('#panels').appendChild(card.querySelector('img').cloneNode()));
const stories=[...document.querySelectorAll('.story article')], copper=document.getElementById('copper');
let selected=-1;
const span=()=>h*.72;
cards.forEach((card,j)=>card.onclick=()=>move(route[2].start+span()*(j+.35)));
function cinema(pos,intro,ending,quiet){
 const section=route[2],phase=(pos-section.start)/span();
 const amount=ease((pos-route[1].end)/(section.start-route[1].end))*(1-ease((pos-section.end)/(route[3].start-section.end)));
 const choice=Math.min(3,Math.max(0,Math.floor(phase)));
 const change=selected!==choice;
 selected=choice;
 pictures.forEach((pic,j)=>{
  const progress=phase-j;
  const a=j?ease((progress+.17)/.34):1, b=j===3?0:ease((progress-.83)/.34);
  const alpha=a*(1-b);
  pic.style.visibility=alpha>0&&amount>0?'visible':'hidden';
  if(alpha&&amount){
   pic.style.opacity=amount*(j>0&&progress<.17?1:1-ease((progress-.99)/.18));
   const edge=quiet?100:128*a-14;
   pic.style.clipPath=j&&!quiet?'polygon(0 0,'+edge+'% 0,'+(edge+14)+'% 100%,0 100%)':'none';
   const k=sat(progress);
   pic.style.transform=quiet?'none':'scale('+(1.04+.14*k+.16*(1-amount))+') translateX('+((j%2?1:-1)*(k-.5)*5)+'%)';
  }
  const txt=stories[j];
  txt.style.visibility=amount>0&&alpha>.01?'visible':'hidden';
  txt.style.opacity=quiet?Number(j===choice):alpha;
  txt.style.transform=quiet?'none':'translateY('+((1-a-b)*50)+'px)';
  if(change){txt.inert=j!==choice;cards[j].setAttribute('aria-pressed',j===choice)}
 });
 const c=pos/total;
 copper.style.opacity=(.44+.5*ease(intro))*(1-amount)*(1-ending*.57);
 copper.style.transform=quiet?'none':'scale('+(1.16+.38*Math.sin(c*PI*3)**2)+') translate3d('+(-6+12*c)+'%,0,0) rotate('+(-6+12*c)+'deg)';
}
function draw(progress){
 const dolly=1-reveal;
 const q=sat((progress-.64)/.36),fly=ease(q);
 // The orbit and the six meshes share a reversible scroll clock.
 // Ease out while the camera starts moving through the opening.
 const t=sat(progress/.71);
 const phase=t*(.55+t*(1.9-1.45*t));
 const yaw=2*PI*phase+.068-.88*dolly,pitch=.065+.38*dolly*cos(phase*PI*2)+.245*sin(phase*PI*2);
 let roll=-.47*dolly+.055*sin(phase*PI*4);
 let radial=1650+950*phase-115*sin(phase*PI*2)**2;
 const initialDistance=radial;
 radial-=fly*3450;
 roll+=.09*sin(PI*fly);
 let focal=min(w/1.04,h/1.11)*2.05,idx=0,paths=[],extent=0;
 for(let part of parts){
 const {faces,center,travel,spin,metal}=part;
 const u=phase+(metal?.165:.085)*sin(PI*phase);
 const angles=spin.map(v=>v*u);
 const lift=sin(PI*u);
 let tr=center.map((c,i)=>c+travel[i]*u);
 tr[1]+=Math.sign(center[1])*lift*(metal?78:22);
 if(metal)tr[0]-=Math.sign(travel[0])*lift*46;
 const vertices=new Map();
 for(let face of faces){
 let vs=face.map(pt=>{if(!vertices.has(pt)){let v=rotate(pt,angles).map((x,i)=>x+tr[i]);let [x,y,z]=rotate(v,[0,-yaw,0]);let a=rotate([x,y,z],[pitch,0,roll]);a[2]=radial-a[2];vertices.set(pt,a);extent=max(extent,Math.abs(a[0]/(a[2]+initialDistance-radial))/(w*.444),Math.abs(a[1]/(a[2]+initialDistance-radial))/(h*.344))}return vertices.get(pt)});
 let local=vs.map(([x,y,z])=>[x,y,-z]),n=unit(cross(sub(local[1],local[0]),sub(local[2],local[0])));
 if(dot(n,local[0])>=0)continue;
 if(gl){for(let i of vs.length===3?[0,1,2]:[0,1,2,0,2,3]){data.set(vs[i],idx);data.set(n,idx+3);data.set(face[i],idx+6);data[idx+9]=metal;idx+=10}}
 else if(vs.every(a=>a[2]>12))paths.push({vs,n,metal,z:vs.reduce((s,a)=>s+a[2],0)/vs.length})
 }}
 focal=min(focal,1/extent)*(1-.48*fly)*(.82+.18*ease(progress*5))*(1+3.9*dolly);
 renderMeshes(focal,idx,paths)
}
function renderMeshes(focal,idx,paths){
 if(gl){gl.uniform1f(gl.getUniformLocation(program,"glint"),reveal*4.-2.);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform2f(gl.getUniformLocation(program,'scale'),2*focal/w,2*focal/h);gl.bufferData(gl.ARRAY_BUFFER,data.subarray(0,idx),gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,idx/10)}
 else{
 ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);ctx.translate(w/2,h/2);
 for(let {vs,n,metal} of paths.sort((a,b)=>b.z-a.z)){
 let o=(n[0]+n[1])*w*.17,g=ctx.createLinearGradient(-w*.28+o,-h*.22,w*.24+o,h*.24);
 (metal?['#6c2101','#f96300','#ffbe61','#ec5602','#792201','#ff8833']:['#303338','#94989d','#fff','#64666a','#353638','#c6c6c6']).forEach((c,i)=>g.addColorStop(i/5,c))
 ctx.beginPath();for(let [x,y,z] of vs)ctx.lineTo(focal*x/z,-focal*y/z);ctx.closePath();ctx.fillStyle=ctx.strokeStyle=g;ctx.lineWidth=.7;ctx.stroke();ctx.fill();ctx.fillStyle='rgba(0,0,0,'+sat(.52-.46*n[2]-.23*n[1])+')';ctx.fill()
 }}
}
const $=s=>document.querySelector(s),scenes=[gallery,$('#servicios'),$('#gallery'),$('#planes'),$('#contacto')],links=[...document.querySelectorAll('nav a')],menu=$('#menu'),nav=$('nav'),floor=$('#floor'),ambient=$('#ambient'),flare=$('#flare'),motion=matchMedia('(prefers-reduced-motion: reduce)');

let route=[],total=1,opening=1,distance=0,previousWidth=0,previousHeight=0;
const move=v=>scrollTo(0,Math.round(max(0,min(total,v))));
function measure(){
 const previous=route,old=scrollY;
 resize();let top=$('header').offsetTop+$('header').offsetHeight+22,bottom=max(32,h*.058),space=h-top-bottom;
 const edge='linear-gradient(transparent '+(top-22)+'px,black '+top+'px,black '+(h-bottom)+'px,transparent '+(h-bottom+22)+'px)';
 $('#flight').style.webkitMaskImage=edge;
 $('#flight').style.maskImage=edge;
 opening=h*1.38;let cur=opening;
 route=scenes.map((el,i)=>{
 const height=el.offsetHeight,extra=max(0,height-space),start=cur,hold=i===2?span()*4:h*(i===4?.1:.24),y=top+max(0,(space-height)/2);
 const end=start+hold+extra;
 cur=end+h*.85;
 return {el,start,end,extra,hold,y,height}
 });
 total=route.at(-1).end;document.body.style.height=Math.ceil(total+innerHeight)+'px';
 if(previous.length){
 let index=previous.findLastIndex(v=>old>=v.start-1);
 if(index>=0){
 const prev=previous[index],now=route[index];
 let v=old>prev.end?now.end+(old-prev.end)*h/previousHeight:now.start+min(old-prev.start,now.end-now.start);
 if(old>=previous.at(-1).end-2)v=total;
 move(v);distance=scrollY
 }else if(w!==previousWidth){move(old*h/previousHeight);distance=scrollY}
 }
 previousHeight=h;previousWidth=w;dirty=true
}
measure();distance=scrollY;
const observer=new ResizeObserver(entries=>{if(entries.some(e=>route.some(v=>v.el===e.target&&v.height!==e.target.offsetHeight)))measure()});
scenes.forEach(el=>observer.observe(el));window.onresize=measure;
function showMenu(v){nav.classList.toggle('open',v);menu.setAttribute('aria-expanded',v);menu.textContent=v?'Cerrar':'Menú'}
menu.onclick=()=>{showMenu(!nav.classList.contains('open'))};
document.addEventListener('click',e=>{if(e.target!==menu)showMenu(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape')showMenu(false)})
motion.addEventListener('change',()=>{dirty=true;endFilm()});
document.querySelectorAll('header a').forEach(link=>link.onclick=e=>{
 e.preventDefault();showMenu(false);
 let i=links.indexOf(link);if(i<0){beginFilm();return}move(i===4?total:route[i].start+route[i].hold*(i===2?.07:.35))
})
// Each gate is a pair of original meshes. Recycle it only behind the lens.
function passage(pos,q,ending){
 const mobile=w<=760&&h>550, f=min(w,h)*1.42;
 let stage=0,s=0,drift=0;
 for(let i=0;i<4;i++){
   const a=route[i];
   if(pos<a.start)break;
   stage=i;s=sat((pos-a.end)/(route[i+1].start-a.end));
   drift=i+ease((pos-a.start)/(a.end-a.start));
 }
 const join=ease((ending-.54)/.46);
 const speed=sin(PI*s)**2, clock=stage+ease(s)+.16*drift;
 const start=ease((q-.675)/.325);
 const mix=(a,b,t)=>a+(b-a)*t;
 const gate=[2,0,1,2][stage];
 const zoom=mobile?.64:.55;
 const focus= min(w/1.04,h/1.11)*2.05*zoom/f;
 let idx=0,paths=[];
 for(const [j,part] of parts.entries()){
   const {faces,center,metal}=part;
   const pair=[0,1,1,0,2,2][j],side=j===4?1:j===5?-1:Math.sign(center[0]);
   let u=s+(side*.04), pass=pair===gate;
   const toward=pass?ease((u-.08)/.47):0;
   const returned=pass&&u>.55;
   const reentry=returned?ease((u-.55)/.405):1;
   const z0=(metal?1820:1490+pair*420)*(1+.11*sin(clock*3+j));
   const depth=returned?mix(4870,z0,reentry):mix(z0,-420,toward);
   const angle=clock*1.85+pair*2.09;
   let x=side*(.495+.022*sin(angle*2)),y=.34*cos(angle+(side<0?PI:0));
   const bank=sin(PI*s)*[1,-1,.8,-.65][stage];
   const dive=pass&&!returned?sin(PI*toward):0;
   x-=side*(.16*speed+.13*dive);
   y=y*(1-speed*.85)+.085*side*bank;
   const spread=(1-reentry)*.47+(1-start)*.5;
   let cx=(x+side*spread)*w/f*(returned?depth:z0);
   let cy=y*h/f*(returned?depth:z0);
   const tilt=[.45*sin(angle)+bank*.56,side*(.48+.44*cos(angle)+1.6*speed),side*(angle*.48+bank*.52)];
   const roll=.19*bank;
   const finalRot=[.13,-.34,-.11];
   const ax=tilt.map((v,k)=>mix(v,finalRot[k],join));
   const target=rotate(rotate(center,[0,-.34,0]),[.13,0,-.11]);
   const origin=rotate([cx,cy,0],[0,0,roll]);
   const vertices=new Map();
   for(const face of faces){
     let vs=face.map(pt=>{
       if(!vertices.has(pt)){
         const [a,b,c]=rotate(rotate(pt,[0,ax[1],0]),[ax[0],0,ax[2]+roll]);
         let z=mix(depth,1650-target[2],join)-c;
         const size=mix(1,focus,join);
         let vx=(mix(origin[0],target[0],join)+a)*size+join*(mobile?0:.26*w)*z/f;
         let vy=(mix(origin[1],target[1],join)+b)*size+join*(mobile?.14*h:0)*z/f;
         vertices.set(pt,[vx,vy,z])
       }
       return vertices.get(pt)
     });
     let local=vs.map(([x,y,z])=>[x,y,-z]),n=unit(cross(sub(local[1],local[0]),sub(local[2],local[0])));
     if(dot(n,local[0])>=0)continue;
     if(gl){for(let i of vs.length===3?[0,1,2]:[0,1,2,0,2,3]){data.set(vs[i],idx);data.set(n,idx+3);data.set(face[i],idx+6);data[idx+9]=metal;idx+=10}}
     else if(vs.every(a=>a[2]>12))paths.push({vs,n,metal,z:vs.reduce((s,a)=>s+a[2],0)/vs.length})
   }
 }
 renderMeshes(f,idx,paths)
}
function present(pos){
 const cover=document.getElementById('cover');
 cover.style.opacity=1-ease(pos/(h*.37));
 const intro=sat(pos/opening),q=sat((intro-.64)/.36),arrival=ease((q-.28)/.72),quiet=motion.matches;
 const ending=sat((pos-route[3].end)/(route[4].start-route[3].end));
 cinema(pos,intro,ending,quiet);
 let active=-1,burst=0,sweep=0;
 route.forEach(({el,start,end,extra,hold,y},i)=>{
 const incoming=i?sat((pos-route[i-1].end)/(start-route[i-1].end)):arrival;
 const outgoing=i<4?sat((pos-end)/(route[i+1].start-end)):0;
 let enter=i?ease((incoming-.22)/.78):ease((q-.08)/.53),leave=ease(outgoing/.78);
 let opacity=enter*(1-leave);
 if(opacity>.48||(incoming>=.5&&outgoing<.5))active=i;
 el.inert=opacity<.61;
 el.style.visibility=opacity<.001?'hidden':'visible';el.style.opacity=opacity;
 if(!opacity)return;
 let pan=i===2?0:min(extra,max(0,pos-start-hold*.42));
 let u=1-enter,v=leave,dx=0,dy=0,scale=1,ry=0,rz=0;
 if(!quiet){
 if(i===0){scale=.83+.17*arrival+.25*v;dx=-20*v;ry=-14*v;dy=h*.13*(1-arrival)}
 if(i===1){dy=h*(.13*u-.19*v);scale=1+.15*v}
 if(i===2){dy=h*(.14*u-.1*v);scale=1-.09*u+.07*v}
 if(i===3){dy=h*.14*u;scale=1-.13*u+.18*v;ry=-12*v}
 if(i===4){dy=h*.22*u;scale=1-.28*u}
 }
 el.style.transform='translate3d('+dx+'vw,'+(y-pan+dy)+'px,0) perspective(1300px) rotateY('+ry+'deg) rotateZ('+rz+'deg) scale('+scale+')';
 if(i===0||i===1||i===3){
  const items=el.querySelectorAll(i===0?'h1,p':i===1?'details':'article');
  items.forEach((item,k)=>{
   const z=quiet?0:sat(u*(1.1+.23*k));
   item.style.transform='translate3d(0,'+(z*(42+k*9))+'px,0)'+(i===3?' perspective(800px) rotateX('+(z*24)+'deg)':'');
   item.style.opacity=1-z;
   if(i===0&&k===0)item.style.clipPath='inset(0 0 '+(z*98)+'% 0)';
  });
 }
 if(outgoing>0&&outgoing<1){burst=sin(PI*outgoing)**4;sweep=outgoing}
 });
 links.forEach((a,i)=>a.classList.toggle('active',i===active))
 ambient.style.transform='translate('+(32*sin(pos/total*PI*4))+'%, '+(15*cos(pos/total*PI*3))+'%)';
 ambient.style.opacity=arrival*(.42+.58*burst);
 flare.style.opacity=quiet?0:burst*.52;flare.style.transform='translateX('+((sweep-.5)*87)+'%)';
 floor.style.opacity=1-arrival;
 const cruising=q>=.675;
 const finish=ease((ending-.54)/.46);
 canvas.style.opacity=quiet?(ending>.6?1:1-arrival):cruising? (active===2?.05:.32)+.64*max(burst,finish):1;
 canvas.style.maskImage=cruising&&!quiet?'linear-gradient(90deg,black,rgba(0,0,0,'+(.22+.78*max(burst,finish))+') 24% 76%,black)':'none';
 if(quiet&&ending>.6)passage(total,1,1);
 else if(quiet||!cruising)draw(quiet?0:intro);
 else passage(pos,q,ending);

}
const film=$('#film'),cuts=[...film.querySelectorAll('#cuts img')],word=film.querySelector('.signature');
let reveal=1,elapsed=0,stamp=0,started=false,finished=false,generation=0;
const root=document.documentElement;
function endFilm(){
 if(finished)return;
 finished=true;reveal=1;film.hidden=true;root.classList.remove('premiere');root.classList.add('entered');dirty=true;
}
function beginFilm(){
 const run=++generation;
 root.classList.add('premiere');root.classList.remove('entered');
 move(0);distance=0;dirty=true;film.hidden=false;elapsed=0;stamp=0;started=false;finished=false;
 film.style.clipPath='none';word.style.transform='none';
 cuts.forEach(im=>im.style.opacity=0);
 const ready=()=>{if(run===generation)started=true};
 Promise.race([Promise.allSettled([word,...cuts].map(im=>im.decode())),new Promise(r=>setTimeout(r,1100))]).then(ready);
}
beginFilm();
document.addEventListener('visibilitychange',()=>stamp=0);
addEventListener('pageshow',e=>{if(e.persisted&&!demo.open)beginFilm()});
addEventListener('keydown',e=>{if(e.key==='Escape'||e.key==='Tab')endFilm()});
function rollFilm(now){
 if(!started||document.hidden)return;
 if(stamp)elapsed+=min(85,now-stamp);
 stamp=now;
 const t=elapsed;
 if(motion.matches){
  cuts.forEach((el,i)=>el.style.opacity=Number(i===Math.floor(t/400)));
  if(t>=1250)endFilm();return;
 }
 const open=ease((t-1830)/630);
 reveal=1-(1-sat((t-1830)/1370))**3;
 word.style.transform='scale('+(1+.12*ease(t/1600)-.32*open)+')';
 cuts.forEach((im,i)=>{
  const age=t-240-184*i, out=ease((t-1550-i*29)/200);
  im.style.opacity=sat(age/44)*(1-out);
  im.style.transform='translateY('+((1-ease(age/148))*14-out*14)+'%) rotate('+[-7,6,-4,9,-9,4,-2][i]+'deg) scale('+(.84+.03*i+.08*ease(age/140)-.27*out)+')';
 });
 if(t>=1830){
  const edge=107-156*open;
  film.style.clipPath='polygon(0 0,'+edge+'% 0,'+(edge+45)+'% 100%,0 100%)';
  dirty=true;
 }
 if(t>2250){root.classList.add('entered');root.classList.remove('premiere')}
 if(t>=3200||t>2250&&scrollY>1)endFilm();
}
function frame(now){
 requestAnimationFrame(frame);let dt=min(80,now-last);last=now;
 if(!finished)rollFilm(now);
 let target=max(0,min(total,scrollY));if(!dirty&&distance===target)return;
 distance+=motion.matches?target-distance:(target-distance)*(1-Math.exp(-dt/78));if(Math.abs(target-distance)<.25)distance=target;
 dirty=false;present(distance)
}
requestAnimationFrame(frame)

const demo=$('#eko'),tones=[...demo.querySelectorAll('[aria-pressed]')];
$('#showEko').onclick=()=>{
 demo.showModal()
};
tones.forEach((tone,i)=>tone.onclick=()=>{
 tones.forEach((opt,j)=>opt.setAttribute('aria-pressed',i===j));
 demo.querySelectorAll('img').forEach((img,j)=>img.classList.toggle('current',i===j));
 demo.querySelector('output').textContent=tone.getAttribute('aria-label')
});
demo.onclick=e=>{if(e.target===demo)demo.close()};
