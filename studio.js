// Offline motion-sheet stage. The rig, meshes, solvers and materials are from the game.
import * as T from 'three'
import {createKnight} from './knight.js'
const R=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
document.body.append(R.domElement)
R.setSize(innerWidth,innerHeight)
const C=new T.PerspectiveCamera(35,innerWidth/innerHeight,.05,120),S=new T.Scene()
const v=(...a)=>new T.Vector3(...a)
let seed=23456
const rand=()=> (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296
let noise=new T.DataTexture(Uint8Array.from({length:256*256},()=>rand()*256),256,256,T.RedFormat)
noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.magFilter=noise.minFilter=T.LinearFilter;noise.needsUpdate=true
let white=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);white.needsUpdate=true
let body=new T.WebGLRenderTarget(512,512)
body.depthTexture=new T.DepthTexture(512,512)
const light=new T.OrthographicCamera(-2.7,2.7,2.7,-2.7,.2,12)
light.position.set(1.42,4.8,-2.51);light.lookAt(0,.7,0);light.updateMatrixWorld()
let U={sun:{value:v(.64,.36,-1).normalize()},noiseMap:{value:noise},depthMap:{value:white},lightVP:{value:new T.Matrix4().makeScale(.1,.1,.1)},time:{value:0},bodyMap:{value:body.depthTexture},bodyVP:{value:new T.Matrix4().multiplyMatrices(light.projectionMatrix,light.matrixWorldInverse)},distance:{value:0},size:{value:new T.Vector2(innerWidth,innerHeight)},aim:{value:v()}}
const hero=createKnight(U),depth=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide})
U.a={value:hero.feet[0]};U.b={value:hero.feet[1]}
const cyclorama=new T.Mesh(new T.SphereGeometry(59,24,14),new T.ShaderMaterial({side:T.BackSide,uniforms:U,
 vertexShader:`varying vec3 wp;void main(){wp=position;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
 fragmentShader:`varying vec3 wp;uniform float distance,time;uniform mat4 bodyVP;
 uniform vec3 a,b,sun;uniform vec2 size;uniform sampler2D bodyMap,noiseMap;
 float n(vec2 st){return texture2D(noiseMap,st/256.).r;}
 float shade(vec3 foot,vec3 p){vec2 d=foot.xz-p.xz;return exp(-dot(d,d)*36.)*exp(-11.*max(0.,foot.y));}
 void main(){
 vec3 dir=normalize(wp-cameraPosition);
 vec2 uv=(gl_FragCoord.xy-.5*size)/size.y;
 float radius=dot(uv,uv);
 vec3 c=mix(vec3(.21,.229,.296),vec3(.06,.054,.075),smoothstep(.0,.5,dir.y+.08));
 c+=vec3(.34,.15,.048)*pow(max(.0,dot(dir,sun)),4.);
 c+=vec3(.38,.19,.07)*exp(-radius*4.);
 if(dir.y<-.002){
  vec3 p=cameraPosition+dir*((-.022-cameraPosition.y)/dir.y);
  float r=length(p.xz);
  vec2 tile=p.xz-vec2(0.,distance);
  float q=n(tile*6.4)*.36+n(tile*24.)*.21+n(tile*63.)*.06;
  float seam=min(abs(fract(tile.y)-.5),abs(fract(tile.x+.5*floor(tile.y+.5))-.5));
  vec3 floorCol=vec3(.13,.133,.163)*(.6+q)*mix(.61,1.,smoothstep(.0,.009,seam));
  floorCol+=vec3(.29,.167,.081)*smoothstep(.16,.43,q)*smoothstep(-.65,-.1,dir.y);
  vec3 sh=(bodyVP*vec4(p,1.)).xyz*.5+.5;float v=0.;
  if(max(abs(sh.x-.5),abs(sh.y-.5))<.495){
   for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)v+=step(texture2D(bodyMap,sh.xy+vec2(i,j)*.003).r,sh.z-.003);
  }
  floorCol*=1.-.067*v;
  floorCol*=1.-.52*exp(-r*r*1.8);
  floorCol*=1.-.77*max(shade(a,p),shade(b,p));
  c=mix(floorCol,c,smoothstep(1.1,12.,r));
 }
 c*=.27+.73*exp(-2.15*radius);
 gl_FragColor=vec4(c,1.);
 }`}))
S.add(cyclorama)
const curve=(t,a,b)=>{let x=T.MathUtils.clamp((t-a)/(b-a),0,1);return x*x*(3-2*x)}
window.take=(frame,fps)=>{
 const dt=1/fps,t=frame*dt
 const walk=curve(t,1.12,1.48),run=curve(t,3.27,3.67),stop=curve(t,5.83,6.34)
 const pace=(walk*3+run*3)*(1-stop)
 // Use two substeps to give the same cadence as play.
 for(let j=0;j<2;j++){
  let d=pace*dt*.5
  U.time.value=2+t+j*dt*.5;U.distance.value+=d
  hero.update(0,0,0,d,dt*.5,U.time.value,frame===0&&j===0,()=>{})
 }
 const angle=-2.68+.86*curve(t,.06,2.6)+.42*curve(t,2.6,5.)+1.72*curve(t,4.53,7.91)
 const dolly=curve(t,.05,1.36)
 const dist=1.96+2.37*dolly+.28*run-.33*stop
 C.position.set(Math.sin(angle)*dist,1.66-.68*dolly+.39*stop,Math.cos(angle)*dist)
 C.lookAt(0,1.62-.523*dolly-.046*run+.1*stop,-.18*walk*(1-stop))
 C.updateMatrixWorld()
 hero.scene.overrideMaterial=depth
 R.setRenderTarget(body);R.render(hero.scene,light);R.setRenderTarget(null);hero.scene.overrideMaterial=null
 R.render(S,C);R.autoClear=false;R.render(hero.scene,C);R.autoClear=true
 return R.domElement.toDataURL('image/jpeg',.96).split(',')[1]
}
