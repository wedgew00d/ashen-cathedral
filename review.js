import * as T from 'three'
import {createKnight as oldKnight} from './knight041.js'
import {createKnight} from './knight.js'
const $=id=>document.getElementById(id)
const world=$('world'),design=$('design'),shots=$('shots'),zoom=$('zoom')
const canvas=document.createElement('canvas')
world.prepend(canvas)
let mode=0,pace=0,speed=0,paused=false,spin=false,angle=2.58,pitch=.035,drag=null
let w=0,h=0,pixel=1,last=0,time=9,needs=true,start=true
let R,stages
const clamp=T.MathUtils.clamp
function scene(factory){
/* STUDIO */
 return {S,C,U,body,hero,light,depth}
}
function init(){
 R=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true})
 stages=[scene(oldKnight),scene(createKnight)]
}
function pressed(id,on){$(id).setAttribute('aria-pressed',on)}
function state(id,index,n){
 Array.from($(id).querySelectorAll('button')).slice(0,n).forEach((e,i)=>e.setAttribute('aria-pressed',i===index))
}
function change(i){
 mode=i;needs=true
 state('tabs',i,4)
 world.hidden=i>1;world.classList.toggle('solo',i===1);design.hidden=i!==2;shots.hidden=i!==3
 document.querySelector('footer').hidden=$('help').hidden=i>=2
 if(i===3&&!shots.hasAttribute('srcdoc'))shots.srcdoc=document.getElementById('plateData').textContent
}
function halt(v){paused=v;pressed('stop',v);$('stop').textContent=v?'再開':'停止';needs=true}
function rotate(b){spin=b;pressed('spin',spin);needs=true}
function shot(i){
 rotate(false);angle=[2.58,Math.PI,Math.PI/2,0,2.52][i];pitch=i===4?.066:.036
 zoom.value=i===4?85:0;state('views',i,5);needs=true
}
function motion(i){pace=i*3;state('motion',i,3);halt(false)}
function bind(id,n,fn){Array.from($(id).querySelectorAll('button')).slice(0,n).forEach((b,i)=>b.onclick=()=>fn(i))}
bind('tabs',4,change);bind('views',5,shot);bind('motion',3,motion)
$('spin').onclick=()=>rotate(!spin);$('stop').onclick=()=>halt(!paused)
canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY,angle,pitch];canvas.setPointerCapture(e.pointerId);rotate(false)}
canvas.onpointermove=e=>{
 if(!drag)return
 angle=drag[2]-(e.clientX-drag[0])*.009
 pitch=clamp(drag[3]+(e.clientY-drag[1])*.006,-.18,.61)
 state('views',-1,5);needs=true
}
canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=()=>drag=null
canvas.onwheel=e=>{zoom.value=clamp(+zoom.value-e.deltaY*.055,0,100);needs=true;e.preventDefault()}
zoom.oninput=()=>needs=true
window.onkeydown=e=>{
 if(e.code==='Space'&&mode<2&&e.target.tagName!=='BUTTON'){halt(!paused);e.preventDefault()}
 if(e.key==='Escape')change(0)
}
window.onresize=()=>needs=true
function frame(t){
 const delta=last?clamp((t-last)*.001,0,.075):0
 last=t
 if(mode>=2||(!needs&&paused&&!spin)){requestAnimationFrame(frame);return}
 if(!R)init()
 if(world.clientWidth!==w||world.clientHeight!==h){
  w=world.clientWidth;h=world.clientHeight
  pixel=Math.min(2,devicePixelRatio,Math.sqrt(2400000/(w*h)))
  R.setPixelRatio(pixel);R.setSize(w,h,false)
 }
 const stack=innerWidth<=590
 const width=mode||stack?w:Math.floor(w/2),height=mode||!stack?h:Math.floor(h/2)
 const z=+zoom.value/100
 if(spin)angle+=delta*.56
 const nt=Math.max(1,Math.ceil(delta*60)),dt=paused?0:delta/nt
 if(!paused||start)for(let k=0;k<nt;k++){
   time+=dt;speed=T.MathUtils.lerp(speed,pace,1-Math.exp(-10*dt))
   for(const {hero,U} of stages){
    U.time.value=time;U.distance.value+=speed*dt
    hero.update(0,0,0,speed*dt,dt,time,start,()=>{})
   }
   start=false
 }
 for(let j=mode;j<2;j++){
  const {hero,U,C,S,light,body,depth}=stages[j]
  const aspect=width/height
  const y=1.097+z*.645-speed*(.018+.007*z)
  const fwd=-.033+speed*(.016-.071*z)
  let vspan=2.505-1.73*z
  const stretch=1.02+.135*speed*Math.abs(Math.sin(angle))
  vspan=Math.max(vspan,(stretch*(1-z)+.78*z)/aspect)
  const dist=5.7
  C.aspect=aspect;C.fov=2*Math.atan(.5*vspan/dist)*180/Math.PI;C.updateProjectionMatrix()
  C.position.set(Math.sin(angle)*dist*Math.cos(pitch),y+dist*Math.sin(pitch),fwd+Math.cos(angle)*dist*Math.cos(pitch))
  C.lookAt(0,y,fwd);C.updateMatrixWorld()
  const x=mode||stack?0:width*j,by=mode||!stack?0:(1-j)*height
  U.size.value.set(width*pixel,height*pixel);U.origin.value.set(x*pixel,by*pixel)
  R.setScissorTest(false)
  hero.scene.overrideMaterial=depth
  R.setRenderTarget(body);R.render(hero.scene,light);R.setRenderTarget(null)
  hero.scene.overrideMaterial=null
  R.setViewport(x,by,width,height);R.setScissor(x,by,width,height);R.setScissorTest(true)
  R.render(S,C);R.autoClear=false;R.render(hero.scene,C);R.autoClear=true
 }
 needs=false
 requestAnimationFrame(frame)
}
change(0);shot(0);motion(0)
requestAnimationFrame(frame)
