import {scrollMap,reliefMap} from './patina.js'
// ASHEN CATHEDRAL | The sentinel of the western gate
import * as T from 'three'
const {cos,sin,atan2,acos,PI,hypot,exp,abs,min,max,pow,sqrt}=Math, tau=PI*2
const clamp=(x,l,h)=>max(l,min(h,x)), mix=(a,b,t)=>a+(b-a)*t, smooth=t=>t*t*(3-2*t)
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const group=(parent,x=0,y=0,z=0)=>{
 const m=new T.Group();parent.add(m);m.position.set(x,y,z);return m
}
// Finish identifiers shared by every rigid and soft part.
const STEEL=0,BRASS=1,BLACK=2,LEATHER=3,VELVET=4,SLIT=5,MAIL=6,CLOTH=7,SILVER=8,PLUME=9,VOID=10
const vs=`
attribute float finish;
varying float id;
varying vec3 wp,wn,objectP;
varying vec2 st;
void main(){
 id=finish; st=uv; objectP=position;
 wp=(modelMatrix*vec4(position,1.)).xyz;
 wn=normalize((vec4(normalMatrix*normal,0.)*viewMatrix).xyz);
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}`
const fs=`
varying float id;
varying vec3 wp,wn,objectP;
varying vec2 st;
uniform float time,detail;
uniform sampler2D noiseMap,depthMap;
uniform mat4 lightVP,bodyVP;uniform vec3 sun;
uniform sampler2D bodyMap,ornament,reliefMap,heraldry;
float shadowVisibility(vec3 N){
 vec3 q=(bodyVP*vec4(wp+N*.012,1.)).xyz*.5+.5;
 vec2 d=vec2(.00145,0.);
 float compare=q.z-.0012;
 return .25*(step(compare,texture2D(bodyMap,q.xy+d).r)+step(compare,texture2D(bodyMap,q.xy-d).r)+step(compare,texture2D(bodyMap,q.xy+d.yx).r)+step(compare,texture2D(bodyMap,q.xy-d.yx).r));
}
float sat(float x){return clamp(x,0.,1.);}
float n(vec2 x){return texture2D(noiseMap,x/256.).r;}
float power(float x,float b){return pow(sat(x),b);}
void main(){
 float m=floor(id+.5);
 vec3 pos=objectP;
 vec3 N=normalize(wn);vec3 V=normalize(cameraPosition-wp);
 if(dot(N,V)<0.)N=-N;
 float nv=sat(dot(N,V)),fres=power(1.-nv,3.);
 vec2 q=vec2(pos.x+.41*pos.z,pos.y+pos.z*.79);
 if(m==7.)q=st*vec2(.66,1.46);
 if(m==11.)q=st*vec2(.13,.67);
 float grit=n(q*510.);
 vec4 rawMetal=texture2D(reliefMap,q*1.65);
 vec4 grain=texture2D(reliefMap,q*4.72+vec2(.31,.23));
 float ox=n(q*17.)*.34+n(q*52.)*.16+rawMetal.r*.34+grain.r*.16;
 float pits=max(grain.a-.22,.0);
 float mottled=smoothstep(.33,.71,ox);
 float scuffs=power(n(q*vec2(15.,630.)+grit),8.);
 vec3 alloy=vec3(.2,.206,.235);
 float metal=.91, rough=.23;
 float stitch=0.;
 if(m==1.){alloy=vec3(.69,.413,.178);rough=.27;}
 if(m==8.){alloy=vec3(.298,.327,.37);rough=.21;}
 if(m==2.){alloy=vec3(.071,.086,.119);rough=.36;}
 if(m==3.){alloy=vec3(.119,.052,.033);metal=.23;rough=.67;}
 float clothMask=0.;
 if(m==6.){
  vec2 cell=vec2((pos.x+pos.z*.86)*112.,(pos.y+pos.z*.11)*129.);
  cell.x+=.5*floor(cell.y);
  float side=mod(floor(cell.y),2.)*2.-1.;
  vec2 loop=fract(cell)-.5;
  loop.x+=.27*loop.y*side;
  float rr=length(loop*vec2(1.17,.92));
  float band=1.-smoothstep(.061,.128,abs(rr-.342));
  float filtered=smoothstep(.21,1.07,length(fwidth(pos))*116.);
  float shade=(.102+band*(.92+.87*loop.y))*mix(.68,1.,step(.0,loop.x*side));
  alloy=vec3(.221,.208,.193)*mix(shade,.235,filtered);
  N=normalize(N+vec3(loop.x*.71,loop.y*1.55,.01)*band*(1.-filtered));
  rough=.64;metal=.54;
 }
 if(m==4.||m==7.||m==9.||m==11.){
   metal=.012;rough=.87;clothMask=1.;
   alloy=m==9.?vec3(.176,.006,.012):vec3(.144,.013,.016);
   if(m==7.||m==11.){
    float end=st.y,edge=min(st.x,1.-st.x);
    float raw=n(st*vec2(110.,27.));
    float damage=n(st*vec2(290.,83.))*.41+raw*.3+grain.r*.29;
    float fray=smoothstep(.57,.985,end);
    if(m==7.){
     if(end>.58 && (damage>.9-.273*fray || rawMetal.a>.84-.38*fray || end>.986+.021*(damage-.44)))discard;
     float embroidery=texture2D(heraldry,vec2(.5+(st.x-.5)*.738,st.y)).r;
     float hem=1.-smoothstep(.0005,.004,abs(edge-.013));
     float worn=1.-smoothstep(.13,.69,end+.24*(raw-.55));
     stitch=max(embroidery,hem*.88*worn);
     alloy*=.53+.57*smoothstep(.0,.3,end);
     alloy*=1.-.56*smoothstep(.61,1.,end+.06*raw);
     alloy+=vec3(.057,.022,.009)*smoothstep(.56,.92,end+.13*raw);
    }else{
     float hem=max(1.-smoothstep(.002,.011,abs(edge-.061)),1.-smoothstep(.001,.007,abs(edge-.098)));
     float thread=1.-smoothstep(.002,.006,abs(end-.981));
     float f=abs(st.x-.5),tip=.959-.129*sqrt(f)*(.9+.22*cos(f*14.));
     float crown=1.-smoothstep(.002,.007,abs(end-tip));
     stitch=max(max(.86*hem,thread),max(crown*step(f,.39),smoothstep(.01,1.,.99-17.*f)*smoothstep(.755,.85,end)));
     alloy*=1.-.65*smoothstep(.77,1.,end);
    }
    stitch*=smoothstep(.14,.36,damage);
    alloy=mix(alloy,vec3(.92,.52,.179),stitch);
    metal+=.25*stitch;
   }
   alloy*=.27+.84*rawMetal.r+.44*grain.r+.41*(grit-.5);
 }
 // The second coordinate is a physical distance from the lower rolled edge.
 float patina=1.,inlay=0.,glint=0.;
 if(st.y>0.&&m<3.){
  float y=st.y;
  vec2 ribbon=vec2(st.x*12.,(y-.006)*69.);
  vec2 dy=vec2(.0,.036);
  float height=texture2D(ornament,ribbon).r;
  float outline=texture2D(ornament,ribbon+dy).r-texture2D(ornament,ribbon-dy).r;
  float zone=smoothstep(0.,.025,ribbon.y)*(1.-smoothstep(.98,1.,ribbon.y));
  float wire=1.-smoothstep(.001,.0024,abs(y-.007));
  float scallop=1.-smoothstep(.0004,.0015,abs(y-.022-.003*abs(sin(st.x*62.832))));
  inlay=max(zone*height*.6,max(wire*.52,.14*scallop));
  // Incised borders along the ridges of the cuirass.
  if(pos.y>.2&&pos.y<.54&&pos.z<-.113){
   float f=abs(pos.x)-.25*(pos.y-.18);
   float vine=texture2D(ornament,vec2(8.*pos.y,abs(f-.029)*34.)).r;
   inlay=max(inlay,vine*.7*step(abs(f-.029),.029));
  }
  patina=mix(.32,1.,smoothstep(.0,.021,y+.012*(ox-.5)))*mix(1.,.48,zone);
  alloy=mix(alloy,vec3(.77,.405,.144),inlay*(.6+.4*mottled));
  glint=outline*zone;
  patina*=clamp(1.+glint*.87,.23,1.87);
 }
 if(m==9.){
   float hair=n(vec2(st.x*34.,st.y*4.));
   alloy*=.35+1.1*hair;
   if(hair<.038+.052*st.y)discard;
 }
 rough+=.22*(ox-.45);
 vec3 dent=vec3(n(q*36.)-.5,n(q*70.)-.5,n(q*126.)-.5);
 vec2 dimple=(rawMetal.gb-.5)*.061+(grain.gb-.5)*.041;
 N=normalize(N+metal*(.044*dent+vec3(dimple.x,dimple.y,.026*glint)+.017*(grit-.5)));
 float direct=shadowVisibility(N);
 vec3 R=reflect(-V,N);
 float sky=smoothstep(-.36,.7,R.y);
 float outside=1.-smoothstep(-2.,5.,wp.z);
 vec3 ambient=mix(vec3(.17,.112,.11),vec3(.42,.535,.83),N.y*.5+.5);
 ambient+=vec3(.085,.1,.14)*outside;
 // Approximate the long windows, their mullions and the warm west sky
 // in reflection space, with the brightest strips broken by worn metal.
 vec3 env=mix(vec3(.042,.032,.029),vec3(.218,.289,.414),sky);
 float slope=R.y+.009*(grit-.5);
 float stripe=power(1.-abs(slope-.24),15.);
 float sweep=abs(R.x);
 float projected=wp.z+R.z*(3.86-sign(R.x)*wp.x)/max(.27,sweep);
 float window=abs(fract(projected*.2+.5)-.5);
 float arch=smoothstep(.14,.35,window)*smoothstep(.085,.2,sweep);
 float pane=pow(abs(sin(projected*4.4)),.44);
 float daylight=smoothstep(-.18,.2,slope)*(1.-smoothstep(.72,.98,slope));
 float hall=arch*daylight*(1.-outside);
 env+=vec3(.56,.72,1.03)*((.29+1.03*arch)*stripe+.61*hall*pane);
 env+=vec3(.97,.584,.31)*(1.-smoothstep(.04,.18,abs(slope-.13)))*outside;
 env+=vec3(1.63,.8,.31)*power(dot(R,sun),8.)*(.53+outside*.65);
 env+=vec3(.69,.79,1.08)*power(dot(R,normalize(vec3(-.8,.69,.42))),33.);
 env+=vec3(.55,.217,.066)*power(dot(R,normalize(vec3(.7,.28,.82))),26.);
 // Broad vertical sky lobes keep the jaw readable when backlit.
 env+=vec3(.38,.414,.51)*power(dot(R,normalize(vec3(-.45,.42,-.8))),9.);
 env+=vec3(.72,.694,.59)*power(dot(R,normalize(vec3(.67,.27,-.48))),24.);
 env+=vec3(.295,.32,.37)*(.72+sky)*power(dot(R,V),8.);
 env+=vec3(.111,.128,.157)*smoothstep(-.74,.14,R.y);
 vec3 worldKey=normalize(vec3(-.41,.86,-.45));
 vec3 lCoord=(lightVP*vec4(wp,1.)).xyz*.5+.5;
 float lit=step(lCoord.z-.0006,texture2D(depthMap,lCoord.xy).r);
 float h=sat(dot(N,sun));
 vec3 flame=vec3(0.),kicker=vec3(0.);
 for(int i=0;i<6;i++){
  float side=i<3?-1.:1.;
  vec3 l=vec3(side*2.52,2.12,mod(float(i),3.)*5.-.65)-wp;
  float d2=dot(l,l);l=normalize(l);
  vec3 c=vec3(1.,.38,.091)*(2.8+.21*sin(time*7.+float(i)*9.05))/(.84+d2);
  flame+=c*sat(dot(N,l));
  kicker+=c*power(dot(R,l),mix(134.,12.,rough))*4.8;
 }
 vec3 diff=ambient*.73+flame*.92+vec3(1.6,.84,.31)*lit*h+vec3(.28,.38,.59)*sat(dot(N,worldKey));
 vec3 spec=env+vec3(2.4,1.25,.57)*lit*power(dot(R,sun),53.)+kicker;
 float wear=(.35+1.13*ox+.1*scuffs)*(1.-.66*pits);
 float scratches=power(n(q*vec2(22.,723.)+2.*n(q*43.)),13.)*smoothstep(.54,.8,n(q*23.));
 wear+=scratches*metal*.87;
 float brassing=power(1.-abs(rawMetal.r-.43),38.)*smoothstep(.53,.72,n(q*28.));
 float scrape=max(0.,rawMetal.a-.497)*3.+.43*scratches;
 alloy+=metal*vec3(.156,.122,.089)*brassing;
 vec3 col=alloy*(diff*(1.-.87*metal)+spec*metal*(.655+.381*mottled))*wear;
 col+=metal*(.065+.51*max(.0,glint)+.56*scrape+.055*scuffs)*(.46*spec+.22*diff)*(.24+.35*mottled);
 col+=vec3(.95,.393,.089)*inlay*max(0.,.154+.21*glint+.021*grit);
 col+=vec3(1.48,.773,.23)*pow(1.-nv,3.2)*sat(dot(sun,N)+.25)*(.33+outside*.82);
 if(m==1.)col+=vec3(.154,.082,.032)*(.55+.7*mottled);
 if(m==7.||m==4.||m==11.)col*=.79+.47*grain.r;
 if(m==4.)col*=.87;
 if(m==0.||m==2.||m==8.){
   float slash=power(1.-abs(.45-n(q*vec2(42.,711.)+vec2(0.,q.x*566.))),74.);
   col+=vec3(.26,.21,.17)*slash*mottled*sat(dot(N,worldKey));
 }
 float edgeLight=power(1.-nv,4.1)*sat(dot(N,normalize(vec3(.15,.62,-.82)))+.36);
 col+=vec3(1.36,.689,.283)*edgeLight*metal*lit;
 if(m==9.)col+=vec3(.32,.023,.008)*power(1.-nv,2.)*smoothstep(.28,.57,ox);
 col+=fres*mix(vec3(.188,.215,.29),vec3(1.15,.574,.218),sat(dot(N,sun)+.25))*(.15+.54*metal+.13*outside);
 col+=vec3(1.,.36,.105)*power(1.-nv,1.5)*h*lit*.64;
 col*=mix(.54,1.,smoothstep(.0,.37,wp.y));
 if(clothMask>0.){
   float fiber=n(q*vec2(370.,67.));
   float sheen=power(1.-nv,3.)*(.025+.093*sat(N.y+.12));
   col=mix(col,alloy*(.185+diff*.71+vec3(.25,.16,.115)*nv+vec3(.33,.16,.095)*stitch),.46);
   col=min(col,alloy*2.8+vec3(.022));
   col+=vec3(.89,.243,.113)*sheen*(.43+fiber);
   col+=vec3(.204,.092,.029)*stitch*(.52+.53*grit);
   col*=.79+.38*n(q*vec2(234.,101.)); if(m==11.||m==4.)col*=.76;
   if(m==7.){
    float furrow=n(st*vec2(54.,6.));
    float drape=n(st*vec2(17.,3.)+furrow*.42);
    col*=.51+.53*drape+.36*furrow;
    col+=vec3(.053,.025,.014)*smoothstep(.43,.91,st.y)*smoothstep(.4,.7,grain.r);
   }
 }
 col*=mix(clothMask>0.?.79:.64,1.,direct)*patina;
 if(m==1.)col+=vec3(.109,.064,.024)*(.57+ox);
 if(m==6.){
  float distanceFade=smoothstep(1.85,3.94,length(wp-cameraPosition));
  col=min(col,alloy*1.17+.019)+vec3(.045,.039,.029)*(.37+grit)*(.23+direct*.46);
  col=mix(col,vec3(.047,.043,.04)*(.74+.37*N.y+.27*grit),distanceFade*.53);
 }
 if(m==7.)col+=vec3(.037,.001,.002)*(1.-smoothstep(.65,1.,st.y));
 col+=vec3(1.,.576,.22)*direct*lit*power(dot(R,sun),133.)*metal*1.22;
 if(m==5.)col=vec3(5.,1.15,.087)*(1.+.19*sin(time*2.3));
 if(m==10.)col=vec3(.0015,.001,.002);
 col=max(vec3(.0008),col);
 gl_FragColor=vec4(pow(col*(1.65*col+.25)/(col*(1.65*col+.85)+.21),vec3(.82))+vec3(.016,.016,.019),1.);
}
`
// A batch for each moving bone. Section rows contain height, half-width,
// half-depth, front/back offset, optional point and flare at the front.
class Forge{
 constructor(){this.P=[];this.N=[];this.M=[];this.U=[]}
 face(a,b,c,m,an,bn,cn){
  if(!an){an=v().subVectors(b,a).cross(v().subVectors(c,a)).normalize();bn=cn=an}
  this.P.push(...a.toArray(),...b.toArray(),...c.toArray());this.N.push(...an.toArray(),...bn.toArray(),...cn.toArray())
  this.M.push(m,m,m);this.U.push(0,0,0,0,0,0)
 }
 quad(a,b,c,d,m){this.face(a,b,c,m);this.face(a,c,d,m)}
 plate(rows,m=STEEL,x=0,count=24,flutes=0){
  let last,lower=0
  for(let [y,w,d,z=0,point=0,keel=0] of rows){
   let ring=[]
   for(let i=0;i<count;i++){
    let t=i*tau/count,f=pow(max(0,cos(t)),6),r=1+flutes*cos(t*8)
    ring.push(v(x+w*sin(t)*r,y+point*f,z-d*cos(t)*r-keel*f))
   }
   if(last){
    let ns=ring.map((pt,i)=>v().subVectors(ring[(i+1)%count],ring[(i+count-1)%count]).cross(v().subVectors(pt,last[i])).normalize())
    for(let i=0;i<count;i++){let j=(i+1)%count
     this.face(last[i],last[j],ring[j],m,ns[i],ns[j],ns[j])
     this.face(last[i],ring[j],ring[i],m,ns[i],ns[j],ns[i])
     if(rows[0][1]>.069&&rows.at(-1)[0]-rows[0][0]>.031){
      let u=i/count,v=(i+1)/count,h=y-rows[0][0],a=this.U.length-12
      for(let f of [u,lower,v,lower,v,h,u,lower,v,h,u,h])this.U[a++]=f
     }
    }
   }
   if(!last||rows.at(-1)[0]===y)for(let i=2;i<count;i++)this.face(ring[0],ring[i-1],ring[i],m)
   last=ring;lower=y-rows[0][0]
  }
 }
 ring(y,w,d,z=0,t=.008,m=BRASS,x=0,point=0){
  this.plate([[y-t,w*.98,d*.98,z,point],[y-.45*t,w,d,z,point],[y+.45*t,w,d,z,point],[y+t,w*.98,d*.98,z,point]],m,x)
 }
 ball(x,y,z,w,h,d,m=BLACK,steps=12){
  let sec=[]
  for(let j=0;j<=8;j++){let a=PI*(j/8-.5);sec.push([y+h*sin(a),max(.0001,w*cos(a)),max(.0001,d*cos(a)),z])}
  this.plate(sec,m,x,steps)
 }
 bar(a,b,r,m=BRASS,r2=r,n=8){
  let u=v().subVectors(b,a).normalize(),l=v(0,1,0)
  if(abs(u.y)>.95)l.set(0,0,1)
  l.cross(u).normalize();let k=v().crossVectors(u,l)
  let pt=(x,w,i)=>x.clone().addScaledVector(l,w*cos(i*tau/n)).addScaledVector(k,w*sin(i*tau/n))
  for(let i=0;i<n;i++)this.quad(pt(a,r,i),pt(a,r,i+1),pt(b,r2,i+1),pt(b,r2,i),m)
 }
 star(x,y,z,r,m=BRASS){
  let q=i=>v(x+cos(i*PI/8)*r*(i%2?.32:i%4?.72:1),y+sin(i*PI/8)*r*(i%2?.32:i%4?.72:1),z)
  for(let i=0;i<16;i++)this.face(q(i),q(i+1),v(x,y,z-r*.24),m)
  this.ball(x,y,z-r*.25,r*.19,r*.19,r*.116,BRASS,16)
 }
 mesh(parent,mat){
  let g=new T.BufferGeometry()
  for(let [k,b,n] of [['position',this.P,3],['normal',this.N,3],['finish',this.M,1],['uv',this.U,2]])g.setAttribute(k,new T.Float32BufferAttribute(b,n))
  let o=new T.Mesh(g,mat);parent.add(o);return o
 }
}
// Lofted plates have longitudinally continuous normals. Small, separate
// rolled edges keep their own normal discontinuity along the profile.
function fabric(g,nu,nv,fn,m=STEEL,tex=null,loop=false){
 const rows=[]
 for(let j=0;j<=nv;j++){
  let ring=[]
  for(let i=0;i<=nu;i++)ring.push(fn(i/nu,j/nv,i,j))
  rows.push(ring)
 }
 const buffers=rows.map((row,j)=>row.map((p,i)=>{
  let du=v().subVectors(row[loop?(i+1)%nu:min(i+1,nu)],row[loop?(i+nu-1)%nu:max(i-1,0)])
  let dv=v().subVectors(rows[min(j+1,nv)][i],rows[max(j-1,0)][i])
  return {p,n:du.cross(dv).normalize(),uv:tex?tex(i/nu,j/nv,p,i,j):null}
 }))
 function tri(a,b,c){
  g.face(a.p,b.p,c.p,m,a.n,b.n,c.n)
  if(tex)g.U.splice(g.U.length-6,6,...a.uv,...b.uv,...c.uv)
 }
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){
  const r=buffers[j],s=buffers[j+1]
  tri(r[i],r[i+1],s[i+1]);tri(r[i],s[i+1],s[i])
 }
}
function curved(g,fn,r,material=BRASS,n=16,r2=r,sides=5){
 let prev=fn(0)
 for(let i=1;i<=n;i++){
  let next=fn(i/n);g.bar(prev,next,mix(r,r2,(i-1)/n),material,mix(r,r2,i/n),sides);prev=next
 }
}
function stitch(g,path,r,m=BRASS,taper=1,n=16){
 let curve=new T.CatmullRomCurve3(path.map(a=>v(...a)))
 curved(g,u=>curve.getPoint(u),r,m,n,r*taper)
}
function form(g,rows,m=STEEL,ribs=0,dec=false,seg=40){
 const fn=(u,k,i,j)=>{
  let [y,w,d,z=0,pt=0,r=0,x=0]=rows[j],a=u*tau,b=cos(a),front=max(0,b),flute=1+ribs*(cos(10*a)+.35*cos(18*a))
  return v(x+w*sin(a)*flute,y+pt*front**6,z-d*b*flute-r*front**19)
 }
 fabric(g,seg,rows.length-1,fn,m,dec?(u,k,p,i,j)=>[u,rows[j][0]-rows[0][0]]:null,true)
 for(let j of [0,rows.length-1]){
  let p=fn(0,0,0,j)
  for(let i=2;i<seg;i++)g.face(p,fn((i-1)/seg,0,0,j),fn(i/seg,0,0,j),m)
 }
}
// A raised ornament follows the curved shell instead of floating in front.
function flower(g,x,y,z,size,m=BRASS){
 const samp=i=>{let r=i%2?.25:i%4?.575:i%8?.88:1.31
  return v(x+size*r*sin(i*PI/8),y+size*r*cos(i*PI/8),z)}
 const peak=v(x,y,z-.008)
 for(let i=0;i<16;i++)g.face(samp(i),samp(i+1),peak,m)
 g.ball(x,y,z-.008,.006,.009,.004,VELVET,8)
}

function helm(g){
 // Two continuous shells meet at a swept slit. The dark band sits
 // a little behind their lips, and tapers toward both hinges.
 const epic=a=>max(0,cos(a)), tip=a=>exp(-5.8*abs(a))
 function rim(a,below=0){
  let c=cos(a),f=epic(a),b=abs(sin(a))
  return v(.092*sin(a)*(1-.019*below),.016+.011*b-.027*f-.024*tip(a)-below*(.005+.023*f),
   .009-.108*c-.027*f**4-.025*tip(a)+below*.009*f)
 }
 function dome(a,t){
  const base=rim(a),q=.5*PI*t
  let f=epic(a),fl=1+.009*cos(a*10)*sin(t*PI)
  return v(base.x*cos(q)*fl,base.y+(.121-base.y)*sin(q),mix(.019,base.z,cos(q)*fl)+.032*f*sin(q)*cos(q))
 }
 function face(a,t){
  let base=rim(a,1),s=sin(a),f=epic(a),p=tip(a)
  let end=v(.083*s,-.061-.051*f**3-.043*p+.013*abs(s),.018-.104*cos(a)-.025*f**5-.017*p)
  let vtx=base.lerp(end,t)
  vtx.z+=.005*sin(t*PI)*f;vtx.x-=.006*s*sin(t*PI)
  return vtx
 }
 const map=u=>(u-.5)*tau
 fabric(g,80,20,(u,k)=>dome(map(u),k*.998),STEEL,(u,k)=>[u,k*.25],true)
 fabric(g,80,10,(u,t)=>face(map(u),t),STEEL,null,true)
 fabric(g,80,3,(u,t)=>rim(map(u),0).lerp(rim(map(u),1),t).add(v(0,0,.006*epic(map(u))*sin(t*PI))),VOID,null,true)
 for(const s of [-1,1]){
  const edge=(a,t)=>face(s*a,t).add(v(s*.001,0,-.001))
  curved(g,u=>rim(s*u*PI),.0023,BRASS,38,.0017)
  curved(g,u=>rim(s*u*1.58,1),.0017,BRASS,20,.0006)
  curved(g,u=>edge(u*PI,1),.0023,BRASS,38,.0013)
  curved(g,u=>edge(u*1.63,.951),.0008,SILVER,20)
  for(let a of [.19,.63,1.08,1.77,2.45]){
   curved(g,t=>dome(s*(a+.06*sin(t*PI)),t*.97).add(v(s*.0005,.0003,0)),.0017,a===.19?BRASS:SILVER,15,.0006)
  }
  curved(g,t=>edge(.094+1.25*(1-t)**1.52,t),.0018,BRASS,17,.0005)
  curved(g,t=>edge(.06+.33*(1-t)**1.38,t),.0011,SILVER,12,.0005)
  curved(g,t=>edge(.25+.84*(1-t),t),.0009,BRASS,12,.0005)
  // Gilded leaf tracery, folded along the temple, attached at the hinge.
  for(let j=0;j<3;j++){
   const base=v(s*.086,-.021+j*.001,-.038+j*.018)
   const end=v(s*(.108+j*.009),.086-.026*j,.043+j*.037)
   function leaf(t,d=0){
    let p=base.clone().lerp(end,t),arch=sin(t*PI)
    p.y+=(.013+d*.015)*arch;p.z-=d*.007*arch
    p.x+=s*arch*(.009-.006*abs(d));return p
   }
   for(let side of [-1,1])fabric(g,12,1,(t,k)=>leaf(t,side*k),side>0?BRASS:BLACK)
   curved(g,t=>leaf(t,0),.002,BRASS,10,.0005)
   curved(g,t=>leaf(t,-1),.0015,BRASS,10,.0006)
  }
  g.ball(.093*s,.003,-.019,.006,.012,.012,BRASS,12)
  g.ball(.099*s,.003,-.019,.003,.007,.007,BLACK,10)
  for(let j=0;j<6;j++){
   let p=rim(s*(1.67+.20*j));g.ball(p.x,p.y+.008,p.z,.0028,.0028,.0028,BRASS,6)
  }
 }
 // The gilded meridian thins over the crown.
 const ridge=t=>dome(0,t)
 curved(g,t=>ridge(t),.0039,BRASS,24,.0021)
 curved(g,t=>face(0,t),.0024,BRASS,16,.0016)
 for(let s of [-1,1]){
  function fn(t){const p=ridge(t);p.y+=.010*t*t;p.z+=.017*t**4;return p}
  fabric(g,16,2,(t,k)=>fn(t).lerp(dome(s*(.022+.107*sin(t*PI)),t*.86),k),BRASS)
  curved(g,t=>fn(t),.002,BRASS,13,.001)
  curved(g,t=>dome(s*(.04+.126*(1-t)),t*.52+.18),.0014,BRASS,13,.0004)
 }
 // Slim coronet above the slit, folded to a raised leaf at the peak.
 const crown=t=>ridge(t*.63).add(v(0,.035*t**4,-.006*t))
 for(let s of [-1,1]){
  const detail=(u,k)=>{
    let a=dome(s*(.057+.18*sin(u*PI)),u*.61)
    return crown(u).lerp(a,k)
  }
  fabric(g,21,3,detail,BRASS)
  curved(g,t=>detail(t,.92),.0018,BRASS,22,.0008)
  curved(g,t=>detail(t,.57),.0011,BLACK,22,.0004)
  for(let j=0;j<6;j++){
   let p=detail(.4+j*.072,.35)
   g.ball(p.x,p.y,p.z,.0018,.002,.0018,BRASS,6)
  }
 }
 g.plate([[.107,.036,.04,.051],[.118,.038,.043,.051],[.138,.027,.032,.051]],BLACK)
 for(let j=0;j<3;j++)g.ring(.114+.012*j,.037-.004*j,.04-.003*j,.051,.0025,BRASS)
}
function shoulderPlate(g,s){
 // Cut each lame on the outer half of the arm. The V is lowest on
 // the lateral seam. The top rolls inward to follow the collarbone.
 for(let j=2;j>=0;j--){
  let a=j===0?.098:j===1?.083:.074
  function fn(u,k){
   let t=(u-.5)*(j?3.71:4.26),f=cos(t),side=sin(t)
   let z=(j===0?.116:.088-.004*j)*side
   let drop=.043*(1-abs(side)**.76)*max(0,f)
   let y=.014-.055*j-drop-.025*max(0,-f)
   let foot=v(.003+.007*j+a*f,y,z)
   let point=v(.002+.004*j+(.064-.003*j)*f,.092-.055*j,z*.79)
   if(j===0){
    const angle=k*PI/2
    return v(s*(-.036*k*k+(.003+a*f)*cos(angle)),mix(y,.095,sin(angle)),z*cos(angle)+.006*k)
   }
   foot.x*=s;point.x*=s
   return foot.lerp(point,k)
  }
  fabric(g,40,j?6:13,fn,STEEL,(u,k)=>[u*.49,k*.14])
  curved(g,u=>fn(u,0),.0025,BRASS,38)
  curved(g,u=>fn(u,.055),.0012,SILVER,38)
  if(j===0)for(let e of [0,1])curved(g,k=>fn(e,k),.0025,BRASS,16)
  curved(g,k=>fn(.5,k),.0019,j===0?BRASS:SILVER,13,.001)
  for(let dir of [-1,1]){
   if(!j)curved(g,k=>fn(.5+dir*.19*k**1.42,k*.84),.0013,BRASS,12,.0006)
   for(let u of [.21,.39]){
    let p=fn(.5+u*dir,.099)
    g.ball(p.x,p.y,p.z,.0032,.0032,.0032,BRASS,6)
   }
  }
 }
}

function cuirass(g){
 // Flexible mail below the fluted plackart; a pointed breastplate.
 form(g,[[-.142,.165,.116],[.014,.165,.112],[.146,.125,.094],[.352,.143,.11],[.451,.164,.113],[.501,.138,.099]],MAIL)
 for(let i=0;i<3;i++){
  let w=.18-i*.013,d=.131-i*.008,y=-.013+.063*i
  form(g,[[y,w,d,0,-.025,.005],[y+.016,w-.003,d-.002,0,-.023,.006],[y+.104,w-.025,d-.013,0,-.026,.01]],i===0?BLACK:STEEL,.009)
  g.ring(y,w+.001,d+.001,0,.003,i?SILVER:BRASS,0,-.024)
 }
 const chest=(a,t)=>{
  let s=sin(a),c=cos(a),f=max(0,c)
  let rib=(.0029*cos(a*10)+.0014*cos(a*16))*sin(PI*t)
  let w=.141+.045*sin(PI*.82*t)-.043*t**5+rib
  let d=.105+.039*sin(PI*.9*t)-.025*t**6+rib
  const y0=.22-.094*exp(-abs(a)*3.65)
  return v(s*w,mix(y0,.532+.016*c,t),-c*d-.012*t-(.032-.013*t)*f**28)
 }
 fabric(g,96,17,(u,t)=>chest((u-.5)*tau,t),STEEL,(u,t)=>[u,t*.33],true)
 for(let s of [-1,1]){
  const line=(fn,r,m=BRASS,b=.0006,n=21)=>curved(g,u=>{let p=fn(u);p.z-=.0009;p.x+=s*.0004;return p},r,m,n,b)
  line(u=>chest(s*PI*u,0),.0029,BRASS,.0014,42)
  line(t=>chest(s*(.008+.38*sin(t*1.37)**2),t),.0033,BRASS,.0022)
  line(t=>chest(s*(.022+.96*t**1.13),t),.0033,BRASS,.0023)
  line(t=>chest(s*(.094+.65*t**1.4),t*.76),.0016,SILVER,.0007)
  line(t=>chest(s*(.29+.96*t),t*.81),.0014,SILVER,.001)
  line(t=>chest(s*(1.51-.79*t),t),.0042,BRASS,.0015)
  line(t=>chest(s*(1.44-.79*t),t),.0014,BRASS,.0012)
  // Two pointed arches with nested cusps echo the nave windows.
  for(let j=0;j<2;j++){
   line(t=>chest(s*(.012+(.35-.04*j)*t),.602+.145*j+.133*sin(t*PI)+.042*t),.0026-.0005*j,BRASS,.0017)
   line(t=>chest(s*(.444+.61*t),.595+.055*j+.089*sin(t*PI)+.041*t),.002-j*.0006,BRASS,.0009)
  }
  for(let i=0;i<6;i++){
   let t=.22+.105*i,p=chest(s*(1.47-.79*t),t)
   g.ball(p.x,p.y,p.z,.0026,.0026,.0026,BRASS,6)
  }
 }
 curved(g,t=>chest(0,t),.0036,BRASS,22,.0044)
 // Two leather belts are closed loops. The buckles follow the local slope.
 function belt(dir){
  let high=dir>0,at=high?-.14:.42
  const pt=(a,vv,lift=0)=>{
   const s=sin(a),c=cos(a),y=(high?.073:.058)+.066*dir*s+.013*sin(a*2+.21)*dir
   let h=y+.0185*vv,w=.186-h*.217+(high?0:.006)+lift
   return v(s*w,h,-(.144-h*.13+(high?0:.006)+lift)*c-.006*max(0,c)**6)
  }
  fabric(g,76,4,(t,k)=>pt((t-.5)*tau,k*2-1),LEATHER,null,true)
  for(let side of [-1,1]){
   curved(g,u=>pt(u*tau,side),.00185,BLACK,64)
   curved(g,u=>pt(u*tau,side*.85,.001),.00077,BRASS,64)
  }
  for(let j=-5;j<=5;j++){
   let p=pt(at+j*.245,0,.0015)
   g.ball(p.x,p.y,p.z,.0035,.0035,.0035,BLACK,6)
  }
  function buckle(u,t){return pt(at+.149*u,t*1.23,.006)}
  for(let i of [-1,1]){
   curved(g,u=>buckle(i,2*u-1),.0034,BRASS,5)
   curved(g,u=>buckle(2*u-1,i),.0034,BRASS,5)
  }
  g.bar(buckle(-1,0),buckle(.5,0),.002,BRASS)
 }
 belt(1);belt(-1)
 form(g,[[.43,.128,.098],[.53,.094,.085],[.62,.073,.069],[.753,.072,.073]],MAIL,0,false,34)
 g.ring(.603,.086,.081,0,.003,BRASS)
 // Draped cowl. Increase the drop of the lower folds towards one clavicle.
 function wrap(a,k){
  let f=cos(a),s=sin(a),back=max(0,-f),front=max(f,0)
  let y=.516-.064*front**3-.076*back**4+.039*s*(1-.5*k)+.017*sin(a*3+.95)*(.55-k)
  let slope=.639+.012*sin(a*2+.62)
  let ripple=sin(PI*7*k+1.57*sin(2*a-2*k)+sin(4*a+4*k)*.91+.29*sin(11*a+4*k))+.31*sin(PI*14*k+2*a+.8*sin(5*a+7*k))
  let w=mix(.219,.092,k**1.26)+.02*sin(PI*k)+.0086*ripple+.004*sin(11*a-1.5*k)
  let d=mix(.196,.092,k**1.36)+.013*sin(PI*k)+.0097*ripple
  return v(w*s,mix(y,slope,k)+.007*sin(3*a+k*4)+.001*ripple+.004*sin(3.1*k+a*7),-d*f-.009*front+.006*sin(a*9+k*5))
 }
 fabric(g,112,46,(u,k)=>wrap((u-.5)*tau,k),VELVET,null,true)
 for(let i of [0,.032])curved(g,u=>wrap((u-.5)*tau,i),i?.00094:.002,i?BRASS:LEATHER,102)
 // The top edge folds back into the collar.
 fabric(g,66,5,(u,t)=>{let a=(u-.5)*tau;let p=wrap(a,1);p.lerp(v(.068*sin(a),.596,-.068*cos(a)),t);p.y+=.009*sin(t*PI);return p},VELVET,null,true)
}

// A four-faceted diamond cop with folded side gussets.
function cop(g,s,y,x,z,w,h,d){
 const tip=v(x,y,z-d),back=v(x,y,z+d*.25)
 const pts=[v(x,y+h,z-.009),v(x+w,y+.004,z+.002),v(x,y-h*1.21,z-.018),v(x-w,y+.004,z+.002)]
 for(let j=0;j<4;j++){
  let a=pts[j],b=pts[(j+1)%4]
  const c=a.clone().lerp(b,.5);c.y+=j===0||j===3?-.014:.014;c.z+=.005
  g.face(a,c,tip,STEEL);g.face(c,b,tip,STEEL)
  g.face(a,back,c,BLACK);g.face(b,c,back,BLACK)
  stitch(g,[a.toArray(),c.toArray(),b.toArray()],.0018,BRASS,1,7)
  g.bar(a,tip,.0021,j%2===0?BRASS:SILVER,.0013)
 }
}
function arm(g,s){
 form(g,[[-.305,.05,.052],[-.24,.053,.058],[-.157,.06,.069],[-.078,.064,.072],[.004,.062,.064],[.055,.035,.047]],MAIL,0,false,28)
 g.ring(-.226,.056,.061,0,.006,LEATHER)
 g.ring(-.219,.057,.062,0,.0018,BRASS)
 g.ring(-.064,.068,.075,0,.0034,BLACK)
 for(let j=0;j<2;j++)stitch(g,[[.056*s,-.154,-.03],[.058*s,-.179,-.014+j*.024],[.054*s,-.207,.011+j*.017]],.0016,BRASS)
}
function forearm(g,s){
 g.ball(0,0,.002,.056,.061,.059,MAIL)
 form(g,[[-.288,.049,.052,0,-.023,.006],[-.269,.046,.045,0,-.017,.005],[-.245,.039,.041,0,-.008,.004],[-.198,.041,.044,0,0,.005],[-.11,.057,.061,0,0,.009],[-.062,.061,.066,0,-.007,.009],[-.025,.055,.056,0,-.012,.007]],STEEL,.013,true,32)
 g.ring(-.287,.05,.052,0,.0022,BRASS,0,-.022)
 g.ring(-.039,.061,.063,0,.0024,BRASS)
 const side=new Forge()
 cop(side,s,.001,0,-.045,.057,.077,.039)
 // Reorient elbow facets toward the outside of the elbow.
 for(let attr of [side.P,side.N])for(let j=0;j<attr.length;j+=3){
  let x=attr[j];let z=attr[j+2]
  attr[j]=-s*z*.83+s*x*.558
  attr[j+2]=z*-.558-x*.83
 }
 for(let k of ['P','M','N','U'])g[k].push(...side[k])
 for(let f of [-1,1]){
  stitch(g,[[0,-.305,-.058],[s*.009,-.209,-.049],[f*.023,-.107,-.064],[f*.043,-.073,-.054]],.0021,BRASS,.52)
  stitch(g,[[0,-.168,-.055],[f*.017,-.131,-.062],[f*.026,-.139,-.055]],.0015,BRASS,.43)
 }
 // Hand and fingers, separated at the knuckles and bent inwards.
 form(g,[[-.373,.031,.045,0],[-.336,.032,.05,0],[-.293,.029,.04],[-.267,.035,.039]],LEATHER,0,false,18)
 form(g,[[-.369,.033,.05,0,0,0,.008*s],[-.341,.034,.053,0,0,0,.007*s],[-.314,.032,.045,0,0,0,.004*s],[-.284,.037,.041]],STEEL,.024,false,24)
 for(let i=0;i<4;i++){
  const z=(i-1.5)*.024,y=-.367+(i===3?.013:0)
  let p=v(.013*s,y,z)
  g.ball(p.x,p.y,p.z,.018,.019,.013,STEEL,8)
  for(let j=0;j<3;j++){
   let q=p.clone().add(v(-s*(.005+j*.007),-(.031-.007*j)*(i===3?.87:1),-.0013))
   g.bar(p,q,.0117-j*.001,STEEL,.0103-j*.001,8)
   g.ball(q.x,q.y,q.z,.0116-j*.001,.009,.0116-j*.001,j===2?STEEL:BLACK,7)
   p=q
  }
 }
 g.bar(v(-.012*s,-.328,-.033),v(-.034*s,-.361,-.062),.019,STEEL,.014)
 g.bar(v(-.034*s,-.361,-.062),v(-.053*s,-.392,-.052),.014,BLACK,.011)
}
function thigh(g,s){
 form(g,[[-.476,.061,.067],[-.373,.072,.074],[-.182,.081,.098],[-.08,.088,.098],[.026,.087,.093]],BLACK,.018,true,30)
 form(g,[[-.27,.084,.094],[-.172,.089,.101],[-.043,.091,.104],[.008,.086,.101]],MAIL,0,false,30)
 for(let f of [-1,1]){
  stitch(g,[[.038*f,-.112,-.1],[.033*f,-.264,-.088],[.017*f,-.397,-.073]],.002,SILVER,.32)
 }
 for(let j=0;j<3;j++){
  // The tassets fan across the outer thigh, leaving the mail visible inside.
  function plate(u,k){
   let ang=mix(-.31+j*.23,2.5,u),x=sin(ang),z=cos(ang)
   let low=-.098-.075*j-.115*u+.033*z-.058*max(0,x)**5
   let radius=.107-.004*j-.018*k
   return v(s*(radius*x+.001),mix(low,.068-.071*j-.045*u,k),-(radius+.014)*z)
  }
  fabric(g,29,5,plate,STEEL,(u,k)=>[u*.51,k*.165])
  curved(g,u=>plate(u,0),.0026,BRASS,29)
  curved(g,u=>plate(0,u),.0017,BRASS,10)
  curved(g,u=>plate(.47-.14*u,u),.0017,SILVER,10,.0009)
 }
 g.ball(0,-.458,.002,.072,.07,.072,BLACK,16)
 cop(g,s,-.462,0,-.072,.073,.075,.054)
 for(let i of [-1,1])g.ball(i*.069,-.461,-.014,.005,.014,.014,BRASS)
}
function shin(g){
 form(g,[[-.531,.046,.056,0,-.025,.006],[-.49,.042,.049,-.001,-.013,.005],[-.446,.038,.046,0,-.004,.004],[-.354,.044,.056,.009,0,.009],[-.23,.062,.086,.017,0,.009],[-.157,.072,.091,.019,0,.009],[-.114,.067,.081,.01,0,.007],[-.07,.069,.072,.002,0,.008],[-.039,.063,.065,0,0,.006]],STEEL,.011,true,32)
 g.ring(-.529,.047,.058,0,.0026,BRASS,0,-.026)
 g.ring(-.096,.07,.081,.007,.003,BRASS,0,-.034)
 stitch(g,[[0,-.553,-.062],[0,-.436,-.052],[0,-.333,-.059],[0,-.181,-.081],[0,-.111,-.082]],.0021,BRASS,.7,23)
 for(let f of [-1,1]){
  stitch(g,[[0,-.539,-.065],[.023*f,-.38,-.04],[.049*f,-.208,-.054],[.069*f,-.153,-.006]],.0017,BRASS,.55)
  stitch(g,[[0,-.282,-.076],[.018*f,-.222,-.075],[.055*f,-.161,-.046],[.065*f,-.121,-.027]],.0015,BRASS,.91)
  stitch(g,[[0,-.18,-.083],[.033*f,-.149,-.072],[.057*f,-.114,-.043]],.0019,BRASS,.81)
 }
}
function foot(g){
 // Elongated tapered sabaton. Cross-sections follow the arch of the foot.
 form(g,[[-.106,.049,.072,.003],[-.087,.053,.073,.003],[-.039,.052,.065,.003],[.037,.041,.05]],LEATHER,0,false,20)
 const shell=(u,t,j=0)=>{
  let a=(u-.5)*PI,w=.004+.052*(1-(1-t)**5)-.007*t*t
  let h=.014+.147*pow(t,1.68)-.051*pow(t,8)
  return v((w+.002*j)*sin(a),-.105+(h+.004*j)*cos(a)**.68,-.217+.263*t)
 }
 fabric(g,22,19,(u,t)=>shell(u,t*.965),BLACK)
 for(let j=0;j<5;j++){
  let t=.017+j*.177
  fabric(g,16,5,(u,k)=>shell(u,t+k*.193,1-k),STEEL)
  curved(g,u=>shell(u,t,1),.0017,j%2?SILVER:BRASS,15)
 }
 curved(g,t=>shell(.5,t*.96,1),.0017,BRASS,20,.001)
}

// Split velvet fall. Outer panels are carried by the thighs. The
// central one clears the forward knee and trails into a pointed hem.
function tabard(parent,mat){
 const nx=18,ny=28,n=(nx+1)*(ny+1),geo=new T.BufferGeometry(),idx=[],uv=[]
 const pos=new T.BufferAttribute(new Float32Array(9*n),3).setUsage(T.DynamicDrawUsage)
 for(let j=0;j<3;j++)for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++){
  let a=n*j+y*(nx+1)+x
  uv.push(x/nx,y/ny)
  if(y<ny&&x<nx)idx.push(a,a+1,a+nx+1,a+nx+1,a+1,a+nx+2)
 }
 geo.setAttribute('position',pos);geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('finish',new T.Float32BufferAttribute(new Float32Array(n*3).fill(11),1))
 geo.setIndex(idx)
 const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false;parent.add(mesh)
 return function(t,legs,speed,turn,spine){
  for(let j=0;j<3;j++){
   const leg=legs[j===1?0:1],s=j===0?0:leg.s
   let forward=j===0?max(legs[0].a.rotation.x,legs[1].a.rotation.x):leg.a.rotation.x
   let amount=min(1,speed*.25)
   let angle=forward*(j?.95:.87)+amount*.052
   let z=-.146,height=.044
   for(let iy=0;iy<=ny;iy++){
    let k=iy/ny,r=k*k,drop=k*(j===0?.794:j===1?.409:.512)
    const ds=(j===0?.794:j===1?.409:.512)/ny
    const hinge=smooth(clamp((drop-.384)/.279,0,1))
    const bend=mix(angle*(.95+.056*sin(3.6*k)),.009+.127*sin(5.2*t-5*k)*amount,hinge)
    if(iy>0){height-=cos(bend)*ds;z-=sin(bend)*ds}
    for(let ix=0;ix<=nx;ix++){
     let u=ix/nx,f=u*2-1
     let w=j===0?.052:.033
     let x=(s*.055+f*w)*(.99+.25*k)+s*r*.023+(turn*.0035+.015*sin(3.5*t-7*k+j))*r
     let y=height+pow(k,5)*(j?.034*f*s:.061*abs(f))+.01*r*sin(f*4+j-t*2.7)
     let crease=.006*cos(7*f+k*4)+.004*sin(13*f-k*1.47)+.008*f*f
     let zz=z+crease+(j?.004:-.011)+.013*abs(x)*4+min(.047,speed*.005)*r-.009*sin(k*PI*2.8-t*3)*k
     // Tuck the roots behind both belts. Blend into leg space below the buckle.
     let tuck=smooth(clamp((.032-y-.105*abs(x))/.108,0,1))
     zz=mix(-.133+.31*abs(x),zz,tuck)
     zz+=spine.rotation.y*x*(1-k)-spine.rotation.x*(-.03)*max(0,1-6*k)
     pos.setXYZ(j*n+iy*(nx+1)+ix,x,y,zz)
    }
   }
  }
  pos.needsUpdate=true;geo.computeVertexNormals()
 }
}
// Threadwork for the mantle, kept in its own UV space as the cloth moves.
function heraldry(){
 if(typeof document==='undefined')return null
 const c=document.createElement('canvas');c.width=1024;c.height=2048
 const ctx=c.getContext('2d');ctx.fillRect(0,0,1024,2048)
 ctx.translate(512,706)
 ctx.lineJoin='round';ctx.lineCap='round';ctx.fillStyle=ctx.strokeStyle='#fff'
 const ink=(d,w=0)=>{let p=new Path2D(d);if(w){ctx.lineWidth=w;ctx.stroke(p)}else ctx.fill(p)}
 for(let i=0;i<8;i++){
  ctx.save();ctx.rotate(i*PI/4)
  const h=i%2?131:i%4?232:211
  ink('M-31 -57 Q-9 -89 0 -'+h+' Q9 -89 31 -57 Z',4)
  ink('M-1 -64 L-1 -'+h+' Q7 -101 23 -64 Z')
  ink('M-34 -66 L-53 -114 L-45 -71 Z')
  ctx.restore()
 }
 for(let i of [26,39,48,56,62]){
  ctx.beginPath();ctx.arc(0,0,i,0,tau);ctx.lineWidth=i===48?8:3;ctx.stroke()
 }
 for(let i=0;i<12;i++){
  ctx.rotate(PI/6);ink('M0 0 Q-16 -9 0 -39 Q16 -9 0 0')
 }
 for(let s of [-1,1]){
  ctx.save();ctx.scale(s,1)
  for(let d of [-1,1]){
   ctx.save();ctx.scale(1,d)
   ink('M0 189 Q20 129 69 117 Q96 106 91 76 Q111 95 97 135 Q88 154 83 189 Q67 168 75 147 Q39 143 31 179 L0 237',3)
   ink('M0 263 C11 168 95 232 103 114 C115 243 31 196 0 263')
   ink('M0 316 Q17 257 62 240 L49 231 Q70 235 75 203 Q48 245 0 267',3.8)
   ink('M0 180 Q6 224 11 253 L0 367 Z')
   ink('M0 325 Q18 305 19 319 Q8 324 0 353 Z')
   ink('M0 366 L7 382 L0 406 L-7 382 Z')
   ctx.restore()
  }
  ink('M0 392 L5 387 L0 741 Z',2.6)
  ink('M0 543 L9 571 L0 627 L-9 571 Z',2.5)
  ctx.restore()
 }
 const tex=new T.CanvasTexture(c);tex.anisotropy=2;tex.flipY=false;return tex
}

// A line of damped hinges with fixed-length links. The collar follows the
// breastplate, while inertia and crosswind propagate down the cloth.
function mantle(parent,mat,spine){
 const nx=90,ny=45,geo=new T.BufferGeometry(),size=(nx+1)*(ny+1)
 const p=new T.BufferAttribute(new Float32Array(size*3),3).setUsage(T.DynamicDrawUsage)
 let uv=[],ix=[],strips=[]
 for(let j=0;j<=ny;j++){
  strips.push({pitch:.26,roll:0,dp:0,dr:0})
  for(let i=0;i<=nx;i++){
   let a=j*(nx+1)+i;uv.push(i/nx,j/ny)
   if(i<nx&&j<ny)ix.push(a,a+nx+1,a+1,a+1,a+nx+1,a+nx+2)
  }
 }
 geo.setAttribute('position',p);geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('finish',new T.Float32BufferAttribute(new Float32Array(size).fill(CLOTH),1));geo.setIndex(ix)
 const mesh=new T.Mesh(geo,mat);parent.add(mesh);mesh.frustumCulled=false
 let remain=0
 const pivot=v(),axis=v()
 function step(t,speed,turn,accel,reset){
  const d=1/90,pace=speed/6
  for(let j=1;j<=ny;j++){
   let a=strips[j],k=j/ny,parent=strips[j-1]
   let wind=sin(3.82*t-6.3*k)+.48*sin(t*6.7-10*k)
   let pitch=.122+pace*(.49+.54*k)+.215*exp(-10*k)+wind*k*(.12+.174*pace)+.008*clamp(accel,-23,25)
   let roll=(.21*sin(t*2.11-4.8*k)+.1+.095*sin(t*3.7-6*k)+turn*.076)*(.35+.65*k)
   let w=20-9*k
   if(reset){a.pitch=pitch;a.roll=roll;a.dp=a.dr=0}
   else{
    let lag=j==1?0:.33
    a.dp+=((mix(pitch,parent.pitch,lag)-a.pitch)*w*w-a.dp*w*1.51)*d
    a.dr+=((mix(roll,parent.roll,lag)-a.roll)*w*w-a.dr*w*1.34)*d
    a.pitch=clamp(a.pitch+d*a.dp,-.18,1.32)
    a.roll=clamp(a.roll+d*a.dr,-.72,.72)
   }
  }
 }
 return (dt,t,speed,turn,accel,reset)=>{
  if(reset){remain=0;step(t,speed,turn,accel,true)}
  remain+=dt
  while(remain>=1/90){step(t-remain,speed,turn,accel,false);remain-=1/90}
  pivot.set(0,.537,.145).applyQuaternion(spine.quaternion).add(spine.position)
  axis.set(1,0,0).applyQuaternion(spine.quaternion)
  let X=pivot.x,Y=pivot.y,Z=pivot.z
  for(let j=0;j<=ny;j++){
   let a=strips[j],k=j/ny
   if(j){
    const len=1.53/ny
    X+=len*sin(a.roll);Y-=len*cos(a.pitch)*cos(a.roll);Z+=len*sin(a.pitch)*cos(a.roll)
    Z=max(Z,pivot.z+min(.096,.58*k)+.024*k,.241*min(1,k*2.9)+k*k*.057+min(.36,speed*.072)*smooth(min(1,k*1.58)))
   }
   for(let i=0;i<=nx;i++){
    let u=i/nx,f=2*u-1
    let folds=.026*cos(12.1*f+k*1.7)+.013*cos(20*f-k*3)+.008*sin(37*f-1.7*t*k)+.006*cos(46*f+3.1*k)+.003*sin(70*f-k*9.)
    let edge=pow(k,7)*(.042*sin(28*f)+.028*cos(81*f)+.048*sin(7*f)+.07*abs(f)+.088*pow(max(0,sin(39*f)),12))
    let breeze=sin(5*k-3.8*t+2*f)*k*k
    let width=f*(.173+.154*k)
    let x=X+width+.058*breeze+.122*k*k
    let y=Y+edge+.016*sin(151*f)*k**6+.025*abs(sin(91*f))*k**9+.047*breeze-.044*f*f*(1-k)+width*axis.y*(1-k)+.068*sin(4*f-4.3*t)*k*k*speed/6
    let z=Z+width*axis.z*(1-k)+folds*(.39+.96*k)-f*f*(.069-.015*k)+.048*abs(f)*k*sin(4*t+f*6)+.046*breeze+.062*sin(8.1*t-10*k+f*1.2)*k*k*speed/6
    p.setXYZ(j*(nx+1)+i,x,y,z)
   }
  }
  p.needsUpdate=true;geo.computeVertexNormals()
 }
}
// A single dynamic mesh of overlapping tapered locks, swept from the casque.
function crestHair(parent,mat){
 const n=96,segments=27,g=new T.BufferGeometry(),attr=new T.BufferAttribute(new Float32Array(n*2*(segments+1)*3),3).setUsage(T.DynamicDrawUsage),index=[],uv=[]
 for(let j=0;j<n;j++)for(let i=0;i<=segments;i++){
  let k=(j*(segments+1)+i)*2
  uv.push(0,i/segments,1,i/segments)
  if(i<segments)index.push(k,k+1,k+2,k+2,k+1,k+3)
 }
 g.setIndex(index);g.setAttribute('position',attr);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('finish',new T.Float32BufferAttribute(new Float32Array(attr.count).fill(PLUME),1))
 let m=new T.Mesh(g,mat);m.frustumCulled=false;parent.add(m)
 return (t,speed,turn)=>{
  for(let j=0;j<n;j++){
   let f=sin(j*35.73),s=cos(j*35.73)
   for(let i=0;i<=segments;i++){
    let k=(j*(segments+1)+i)*2,u=i/segments
    let z=.051+(.376+.033*s)*u-.039*sin(5.98*u)+.016*speed*u*u
    let h=.131+(.089+.031*s)*sin(4.23*u)-.134*u*u+.006*f+.015*u*cos(t*5.1-u*6+f)+.017*speed*u*u
    let x=f*(.009+.042*sin(u*2.31))+.155*u+.017*sin(t*6.+j*.8)*u*u+u*u*(.079*sin(t*3.+f*.9-u*4)+turn*.023)
    let loose=j>79
    z+=.042*sin(j*569.)*u+.031*sin(4*u+j*3.1)*u
    h+=.024*sin(u*4+j*1.67)*u-.032*u*u+.007*sin(u*17.+j)*u
    x+=.037*sin(j*1.72+u*7.)*u
    if(loose){x+=.041*sin(j*2.46+u*3.)*u;h+=.024*cos(j*4.35)*sin(u*PI)}
    let w=(loose?.0013:.0097)*(1.-u*u)
    attr.setXYZ(k,x-w,h-w*f,z-w*s);attr.setXYZ(k+1,x+w,h+w*f,z+w*s)
   }
  }
  attr.needsUpdate=true;g.computeVertexNormals()
 }
}
export function createKnight(U){
 U.ornament={value:scrollMap()};U.heraldry={value:heraldry()}
 if(!U.reliefMap)U.reliefMap={value:reliefMap()}
 const scene=new T.Scene(),root=group(scene),hip=group(root),spine=group(hip),head=group(spine,0,.745,-.023)
 const material=new T.ShaderMaterial({uniforms:U,vertexShader:vs,fragmentShader:fs,side:T.DoubleSide})
 function forge(parent,fn,s){
  let g=new Forge();fn(g,s);g.mesh(parent,material)
 }
 forge(spine,cuirass);forge(head,helm)
 let legs=[]
 for(let s of [-1,1]){
  let u=group(spine,s*.181,.478,0),l=group(u,0,-.290,0)
  let pauldron=group(spine,s*.181,.478,0)
  forge(pauldron,shoulderPlate,s);forge(u,arm,s);forge(l,forearm,s)
  let a=group(hip,s*.089,-.022,0),b=group(a,0,-.465,0),c=group(b,0,-.54,0)
  forge(a,thigh,s);forge(b,shin);forge(c,foot)
  legs.push({s,a,b,c,u,l,pauldron})
 }
 const frontCloth=tabard(hip,material),drape=mantle(hip,material,spine),plume=crestHair(head,material)
 const feet=[v(),v()]
 let speed=0,stepCycle=0,walking=0,turn=0,accel=0,face=0
 function update(x,z,heading,distance,dt,t,reset,call){
  if(reset){
   face=heading;turn=0;stepCycle=0;speed=0;walking=0;accel=0
  }
  let prev=speed,instant=dt>0?distance/dt:speed
  if(dt>0){
   let delta=atan2(sin(heading-face),cos(heading-face)),d=clamp(delta,-dt*12,dt*12)
   face+=d
   turn=mix(turn,d/dt,1-exp(-dt*11))
   speed=mix(speed,instant,1-exp(-dt*15))
   accel=mix(accel,(speed-prev)/dt,1-exp(-dt*9))
   walking=mix(walking,min(1,instant*1.4),1-exp(-dt*22))
  }
  const run=smooth(clamp((speed-3.)/2.55,0,1)),stride=1.86+run*1.21
  let prior=stepCycle
  stepCycle+=distance/stride
  if(Math.floor(prior*2)!==Math.floor(stepCycle*2))call(run)
  const phase=stepCycle*tau,swing=sin(phase),lift=-cos(2*phase),breath=sin(t*2.54)
  root.position.set(x,-.013,z);root.rotation.y=face
  // The ankle follows a linear stance phase and a lifted return path.
  const strideHeight=mix(.961+.029*lift,.942-.046*cos(2*phase-1.88),run)
  let height=mix(1.125,strideHeight+.078,walking)
  hip.position.set(-.026*sin(phase)*walking,height,0)
  spine.rotation.set(-.033-.004*breath-(.098+run*.19)*walking-.002*accel,-.126*cos(phase+.38*run)*walking,.016*swing*walking-.009*turn)
  head.rotation.set(.026+.013*breath+(.074+.14*run)*walking,.105*cos(phase+.38*run)*walking+.046*sin(.91*t),.018*sin(.88*t))
  spine.position.y=.007*breath
  for(let {s,a,b,c,u,l,pauldron} of legs){
   let p=(stepCycle+(s>0?.5:0))%1
   let duty=mix(.506,.284,run),sweep=stride*duty
   let stance=p<duty
   let progress=stance?p/duty:(p-duty)/(1-duty)
   let footZ=stance?(progress-.5)*sweep:(.5-smooth(progress))*sweep
   let lift=stance?0:pow(sin(PI*progress),1.37)*(.18+.28*run)
   let z0=mix(.084*s,footZ,walking),y0=height-.022-.107-lift*walking
   let reach=hypot(z0,y0)
   if(reach>1.005){y0*=1.005/reach;z0*=1.005/reach}
   let knee=acos(clamp((z0*z0+y0*y0-.465**2-.54**2)/(2*.465*.54),-.99999,.99999))
   let bend=-atan2(z0,y0)+atan2(.54*sin(knee),.465+.54*cos(knee))
   a.rotation.set(bend,0,s*.088*(1.-walking*.87))
   b.rotation.x=-knee
   c.rotation.set(knee-bend+(stance?.01:-.48*sin(tau*progress))*walking,-s*.109,-a.rotation.z)
   u.rotation.x=(.432+run*.332)*cos(phase+.46*run)*s*walking-.104+.063*walking-.035*run
   u.rotation.z=s*(.246+.014*breath+.034*walking)
   l.rotation.x=.213+walking*(.317+.62*run+.106*s*cos(phase))
   l.rotation.z=-s*.186
   pauldron.rotation.set(-.045+.57*(u.rotation.x+.09),0,u.rotation.z*.55)
  }
  frontCloth(t,legs,speed,turn,spine);drape(dt,t,speed,turn,accel,reset);plume(t,speed,turn)
  root.updateMatrixWorld(true)
  legs.forEach(({c},i)=>feet[i].set(0,-.1,-.027).applyMatrix4(c.matrixWorld))
 }
 return {scene,root,feet,update,get facing(){return face},get speed(){return speed},get cycle(){return stepCycle}}
}
