(()=>{
 const dialog=$('#intro'),cover=$('#cover'),mark=$('#mark'),meter=$('#meter'),replay=$('#repeatIntro');
 const cast=Array.from(document.querySelectorAll('#cast img'));
 const stack=cast.map(el=>el.parentNode),letters=[...mark.children];
 let raf,runId=0,animations=[];
 const clamp=x=>Math.min(1,Math.max(0,x));
 function finish(){
  runId++;cancelAnimationFrame(raf);
  clearTimeout(window.introGuard);
  animations.forEach(a=>a.cancel());animations=[];
  if(dialog.open)dialog.close();
 }
 function arrive(){
  function glide(el,frames,duration,delay=0){
   animations.push(el.animate(frames,{duration,delay,easing:'cubic-bezier(.18,.76,.18,1)',fill:'both'}))
  }
  glide($('#rod'),[{translate:'0 -14%',opacity:0},{translate:'0 0',opacity:1}],470);
  racks.forEach(({cv},i)=>{
   const offset=wrap(i-chosen+1)-1;
   glide(cv,[{translate:offset*65+'% -12%',rotate:offset*7+'deg',scale:offset?'.92':'1.24',filter:'blur(4px)'},{translate:'0 0',rotate:'0deg',scale:'1',filter:'drop-shadow(1px 12px 12px #0004)'}],635,offset?60:0)
  });
  document.querySelectorAll('header,.edition,#dots,.picker,.gesture,#open').forEach((el,i)=>glide(el,[{opacity:0,translate:'0 16px'},{opacity:1,translate:'0 0'}],390,150+i*24))
 }
 async function start(){
  const id=++runId;

  if(!dialog.open)dialog.showModal();
  cover.style.clipPath='none';cover.style.opacity=1;
  letters.forEach(el=>{el.style.opacity=1;el.style.transform='none'});
  stack.forEach(el=>el.style.opacity=0);
  meter.style.opacity=1;meter.textContent='000';
  await Promise.race([Promise.allSettled(cast.map(el=>el.decode())),new Promise(resolve=>setTimeout(resolve,1600))]);
  if(document.hidden)await new Promise(ok=>document.addEventListener('visibilitychange',ok,{once:true}));
  if(id!==runId||!dialog.open)return;

  if(matchMedia('(prefers-reduced-motion: reduce)').matches){
   const stills=cast.slice(0,3).filter(el=>el.naturalWidth);
   const begin=performance.now();
   function fade(time){
    if(id!==runId)return;
    const t=(time-begin)/2150;
    meter.textContent=String(Math.floor(100*clamp(t))).padStart(3,'0');
    stills.forEach((el,i)=>{
     el.parentNode.style.opacity=clamp((t*3-i)*4);
     el.parentNode.style.transform='none';
    });
    cover.style.opacity=1-clamp((t-1)*5);
    if(t>=1.2)return finish();
    raf=requestAnimationFrame(fade);
   }
   window.introGuard=setTimeout(finish,4200);
   raf=requestAnimationFrame(fade);
   return;
  }
  letters.forEach(el=>el.style.opacity=0);
  await new Promise(requestAnimationFrame);
  if(id!==runId||!dialog.open)return;
  window.introGuard=setTimeout(finish,5200);
  const begin=performance.now();
  let entered=false,last=-1;
  function frame(time){
   if(id!==runId)return;
   const t=Math.max(0,time-begin);
   const u=clamp(t/2150),progress=u<.5?4*u**3:1-(-2*u+2)**3/2;
   const count=Math.floor(100*progress);
   if(count!==last){meter.textContent=String(count).padStart(3,'0');last=count}
   meter.style.opacity=1-clamp((t-2310)/110);
   letters.forEach((el,i)=>{
    const q=clamp((t-65-i*330)/255),out=clamp((t-2580-i*52)/185);
    el.style.opacity=clamp(q*3)*(1-out);
    el.style.transform='translateY('+(35*(1-q)**3-32*out*out)+'%)';
   });
   stack.forEach((card,i)=>{
    const age=t-105-i*151,end=t-2210-(8-i)*31;
    const f=clamp(age/95),g=clamp(end/95);
    const angle=[-6,7,-9,9,-4,5,-7,4,0][i];
    card.style.opacity=clamp(age/28)*(1-g);
    card.style.transform='rotate('+angle+'deg) scale('+(.83+i*.021-.12*(1-f)-g*.14)+')';
   });
   if(t>=2710){
    if(!entered){entered=true;arrive()}
    const pts=['0% 0%','100% 0%'];
    for(let j=6;j>=0;j--){
     const z=clamp((t-2710-(6-j)*27)/380),h=(100*(1-z*z*(3-2*z)))+'%';
     pts.push((j+1)*100/7+'% '+h,j*100/7+'% '+h)
    }
    cover.style.clipPath='polygon('+pts.join(',')+')'
   }
   if(t>=3490)return finish();
   raf=requestAnimationFrame(frame)
  }
  raf=requestAnimationFrame(frame)
 }
 $('#skipIntro').onclick=finish;
 dialog.oncancel=e=>{e.preventDefault();finish()};
 replay.onclick=()=>{window.scrollTo({top:0,behavior:'instant'});start()};
 if(dialog.open)start();
})();
