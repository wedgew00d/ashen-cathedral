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
uniform sampler2D bodyMap,ornament,reliefMap;
float shadowVisibility(vec3 N){
 vec3 q=(bodyVP*vec4(wp+N*.012,1.)).xyz*.5+.5;
 vec2 d=vec2(.00145,0.);
 float compare=q.z-.0012;
 return .25*(step(compare,texture2D(bodyMap,q.xy+d).r)+step(compare,texture2D(bodyMap,q.xy-d).r)+step(compare,texture2D(bodyMap,q.xy+d.yx).r)+step(compare,texture2D(bodyMap,q.xy-d.yx).r));
}
float sat(float x){return clamp(x,0.,1.);}
float n(vec2 x){return texture2D(noiseMap,x/256.).r;}
float power(float x,float b){return pow(sat(x),b);}
float crossSun(vec2 d){
 float a=atan(d.y,d.x),r=length(d);
 float spokes=abs(cos(a*2.));
 float spikes=.052+.174*power(spokes,14.)+.083*power(abs(sin(a*2.)),15.);
 float ringlets=(1.-smoothstep(.001,.004,abs(r-.124)))*power(abs(cos(4.*a)),6.);
 float disc=abs(r-.153);
 float marks=min(abs(r-.183),abs(r-.173))-.001;
 float med=max(1.-smoothstep(.0,.005,disc),1.-smoothstep(.0,.0025,marks));
 med=max(med,1.-smoothstep(-.003,.002,r-spikes));
 med*=smoothstep(.034,.038,r);
 med=max(med,ringlets);
 med*=.54+.46*step(0.,sin(8.*a));
 med=max(med,1.-smoothstep(.001,.003,abs(r-.049)));
 med=max(med,power(abs(cos(16.*a)),35.)*(1.-smoothstep(.002,.006,abs(r-.199))));
 return max(med,1.-smoothstep(.015,.018,r));
}
void main(){
 float m=floor(id+.5);
 vec3 pos=objectP;
 vec3 N=normalize(wn);vec3 V=normalize(cameraPosition-wp);
 if(dot(N,V)<0.)N=-N;
 float nv=sat(dot(N,V)),fres=power(1.-nv,3.);
 vec2 q=vec2(pos.x+.41*pos.z,pos.y+pos.z*.79);
 float grit=n(q*510.);
 vec4 rawMetal=texture2D(reliefMap,q*1.65);
 vec4 grain=texture2D(reliefMap,q*4.72+vec2(.31,.23));
 float ox=n(q*17.)*.34+n(q*52.)*.16+rawMetal.r*.34+grain.r*.16;
 float pits=max(grain.a-.22,.0);
 float mottled=smoothstep(.33,.71,ox);
 float scuffs=power(n(q*vec2(15.,630.)+grit),8.);
 vec3 alloy=vec3(.173,.186,.207);
 float metal=.91, rough=.23;
 float stitch=0.;
 if(m==1.){alloy=vec3(.71,.345,.103);rough=.27;}
 if(m==8.){alloy=vec3(.298,.327,.37);rough=.21;}
 if(m==2.){alloy=vec3(.071,.086,.119);rough=.36;}
 if(m==3.){alloy=vec3(.119,.052,.033);metal=.23;rough=.67;}
 if(m==6.){alloy=vec3(.11,.122,.132);rough=.6;
   vec2 cell=q*96.;cell.x+=floor(cell.y)*.5;
   float chain=smoothstep(.13,.38,length(fract(cell)-.5));alloy*=.42+chain*.91;}
 if(m==4.||m==7.||m==9.){
   metal=.028;rough=.81;
   alloy=m==9.?vec3(.411,.011,.02):vec3(.274,.012,.026);
   if(m==7.){
    float end=st.y;
    float edge=min(st.x,1.-st.x);
    float raw=n(st*vec2(130.,14.));
    float damage=n(st*vec2(210.,33.))*.47+raw*.53;
    float fray=smoothstep(.54,1.,end);
    if(end>.56 && (damage>.891-.177*fray || rawMetal.a>.79-.29*fray))discard;
    float knot=texture2D(ornament,vec2(end*11.,(edge-.012)*19.)).r;
    float ornate=knot*step(.012,edge)*step(edge,.065);
    alloy*=.72+.48*rawMetal.r+.19*grain.r;
    float hem=max(1.-smoothstep(.003,.009,abs(edge-.053)),1.-smoothstep(.001,.004,abs(edge-.08)));
    float compass=crossSun((st-vec2(.5,.355))*vec2(.97,1.36));
    float line=1.-smoothstep(.002,.006,abs(st.x-.5));
    compass=max(compass,line*smoothstep(.47,.5,end)*(1.-smoothstep(.6,.655,end)));
    stitch=max(ornate,max(hem*.78,compass))*smoothstep(.12,.32,damage)*(1.-smoothstep(.76,.974,end));
    alloy*=mix(.28,1.1,smoothstep(.04,.43,end));
    alloy*=1.-.72*smoothstep(.61,1.,end+.1*raw);
    alloy=mix(alloy,vec3(1.16,.611,.18),stitch);
    alloy*=.91+.16*n(st*vec2(276.,176.));
    metal+=.38*stitch;
   }
 }
 // The second coordinate is a physical distance from the lower rolled edge.
 float patina=1.,inlay=0.,glint=0.;
 if(st.y>0.&&m<3.){
  float y=st.y;
  vec2 ribbon=vec2(st.x*10.,(y-.011)*29.);
  vec2 dy=vec2(.0,.036);
  float height=texture2D(ornament,ribbon).r;
  float outline=texture2D(ornament,ribbon+dy).r-texture2D(ornament,ribbon-dy).r;
  float zone=smoothstep(0.,.025,ribbon.y)*(1.-smoothstep(.98,1.,ribbon.y));
  float wire=1.-smoothstep(.001,.0024,abs(y-.007));
  float scallop=1.-smoothstep(.0004,.0015,abs(y-.047-.007*abs(sin(st.x*62.832))));
  inlay=max(zone*height*.87,max(wire,.53*scallop));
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
 vec2 dimple=(rawMetal.gb-.5)*.114+(grain.gb-.5)*.075;
 N=normalize(N+metal*(.061*dent+vec3(dimple.x,dimple.y,.026*glint)+.017*(grit-.5)));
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
 env+=vec3(1.23,.703,.31)*(1.-smoothstep(.04,.18,abs(slope-.13)))*outside;
 env+=vec3(1.63,.8,.31)*power(dot(R,sun),8.)*(.53+outside*.65);
 env+=vec3(.78,.91,1.18)*power(dot(R,normalize(vec3(-.8,.69,.42))),33.);
 env+=vec3(.55,.217,.066)*power(dot(R,normalize(vec3(.7,.28,.82))),26.);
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
 vec3 diff=ambient*.67+flame*.92+vec3(1.6,.84,.31)*lit*h+vec3(.28,.38,.59)*sat(dot(N,worldKey));
 vec3 spec=env+vec3(2.4,1.25,.57)*lit*power(dot(R,sun),53.)+kicker;
 float wear=(.38+1.04*ox+.16*scuffs)*(1.-.66*pits);
 float scratches=power(n(q*vec2(22.,723.)+2.*n(q*43.)),13.)*smoothstep(.54,.8,n(q*23.));
 wear+=scratches*metal*.87;
 float brassing=power(1.-abs(rawMetal.r-.43),38.)*smoothstep(.53,.72,n(q*28.));
 float scrape=max(0.,rawMetal.a-.497)*3.+.43*scratches;
 alloy+=metal*vec3(.156,.122,.089)*brassing;
 vec3 col=alloy*(diff*(1.-.87*metal)+spec*metal*(.455+.511*mottled))*wear;
 col+=metal*(.065+.51*max(.0,glint)+.56*scrape+.055*scuffs)*(.46*spec+.22*diff)*(.24+.35*mottled);
 col+=vec3(.95,.393,.089)*inlay*max(0.,.154+.21*glint+.021*grit);
 col+=vec3(1.48,.773,.23)*pow(1.-nv,3.2)*sat(dot(sun,N)+.25)*(.33+outside*.82);
 if(m==1.)col+=vec3(.122,.055,.014)*(.55+.7*mottled);
 if(m==7.||m==4.)col*=.82+.5*grain.r;
 if(m==4.)col*=.59;
 if(m==0.||m==2.||m==8.){
   float slash=power(1.-abs(.45-n(q*vec2(42.,711.)+vec2(0.,q.x*566.))),74.);
   col+=vec3(.26,.21,.17)*slash*mottled*sat(dot(N,worldKey));
 }
 float edgeLight=power(1.-nv,4.1)*sat(dot(N,normalize(vec3(.15,.62,-.82)))+.36);
 col+=vec3(1.6,.701,.188)*edgeLight*metal*lit;
 if(m==9.)col+=vec3(.32,.023,.008)*power(1.-nv,2.)*smoothstep(.28,.57,ox);
 col+=fres*mix(vec3(.188,.215,.29),vec3(1.15,.574,.218),sat(dot(N,sun)+.25))*(.35+.67*metal+.27*outside);
 col+=vec3(1.,.36,.105)*power(1.-nv,1.5)*h*lit*.64;
 col*=mix(.36,1.,smoothstep(.0,.43,wp.y));
 col*=mix(m==7.?.84:.55,1.,direct)*patina;
 if(m==7.)col+=vec3(.037,.001,.002)*(1.-smoothstep(.65,1.,st.y));
 col+=vec3(1.,.576,.22)*direct*lit*power(dot(R,sun),133.)*metal*1.22;
 if(m==5.)col=vec3(5.,1.15,.087)*(1.+.19*sin(time*2.3));
 if(m==10.)col=vec3(.004,.003,.007)+vec3(.411,.083,.008)*exp(-abs(pos.y-.003)*176.)*step(pos.z,-.097);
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
function cuirass(g){
 // Laminated fauld, leather belt, mail skirt, and fluted shell.
 g.plate([[-.222,.25,.176],[.04,.183,.136],[.32,.161,.122]],MAIL)
 for(let i=0;i<4;i++){
  let y=.015+i*.053,w=.209-i*.012,d=.152-i*.008
  g.plate([[y,w,d,0,-.029],[y+.02,w-.002,d-.002,0,-.026],[y+.074,w-.02,d-.017,0,-.02]],i===1?BLACK:STEEL)
  g.ring(y,w+.001,d+.001,0,.004,i===0?BRASS:SILVER,0,-.028)
 }
 g.plate([[.176,.197,.145,0,-.067,.02],[.239,.19,.148,-.002,-.043,.024],[.398,.259,.171,-.02,-.019,.026],[.483,.253,.162,-.014,0,.013],[.562,.194,.136],[.596,.136,.117]],STEEL,0,40,.017)
 for(let s of [-1,1]){
  for(let i=0;i<3;i++){
   let u=.056*i
   g.bar(v(s*(.012+u),.179+u,-.163+u*.17),v(s*(.062+u),.392,-.214+u*.44),.0045,i===0?BRASS:SILVER,.006)
   g.bar(v(s*(.062+u),.392,-.214+u*.44),v(s*(.144+u*.28),.528,-.136+u*.25),.006,SILVER,.002)
  }
  g.ball(s*.213,.49,-.126,.052,.052,.028,BRASS)
  g.star(s*.213,.49,-.154,.037,SILVER)
  // A chain resting on the breastplate follows the arc of the shell.
  for(let i=0;i<14;i++){
   let u=i/14,a=s*.209*(1.-u),b=.491-.116*u+.02*u*u,c=-.152-.078*sin(u*1.57)
   let prev
   for(let k=0;k<=10;k++){
    let t=k*PI/5,d=.0123*cos(t),h=.0073*sin(t)
    let next=v(a+s*(d-.41*h),b+.39*d+h*(i%2?.61:.88),c+.31*d+(i%2?.93:-.44)*h)
    if(prev)g.bar(prev,next,.0027,BRASS,.0027,5)
    prev=next
   }
  }
 }
 g.ball(0,.392,-.226,.074,.074,.012,BLACK,24)
 g.ball(0,.392,-.233,.059,.059,.011,BRASS,24)
 g.ball(0,.392,-.238,.054,.054,.01,BLACK,24)
 g.star(0,.395,-.247,.091)
 g.ring(.022,.219,.162,0,.038,LEATHER)
 g.ring(-.012,.218,.164,0,.004,BRASS)
 g.ball(0,.021,-.168,.055,.049,.015,BRASS,24)
 g.ball(0,.021,-.174,.048,.041,.013,BLACK,24)
 g.star(0,.021,-.186,.04)
 g.ball(.221,-.048,-.062,.058,.08,.069,LEATHER)
 g.bar(v(.232,-.01,-.115),v(.235,-.073,-.114),.012,BRASS)
 for(let j=-3;j<=3;j++)g.ball(j*.055,.022,-.165+.006*j*j,.006,.006,.006,SILVER,7)
 // Gorget and folded crimson mantle
 g.plate([[.487,.205,.163],[.566,.155,.139],[.644,.149,.139]],BLACK)
 g.ring(.551,.174,.144,0,.012,BRASS)
 for(let i=0;i<5;i++){
  let old
  for(let j=0;j<=72;j++){
   let a=j*PI/36,w=.212-.0095*i+.007*sin(3*a+i*.56)
   let pt=v(w*sin(a),.562+.02*i-.035*cos(a)+.013*sin(2*a+.7*i)+.008*sin(7*a+i*.61),.009-(w-.006)*cos(a))
   let ring=[]
   for(let n=0;n<=12;n++){
    let b=n*PI/6,r=.021+.0025*sin(a*11+i+b),sn=sin(b),cs=cos(b)
    let normal=v(sin(a)*cs,sn,-cos(a)*cs)
    ring.push({normal,t:pt.clone().addScaledVector(normal,r)})
   }
   if(old)for(let n=0;n<12;n++){
    let l=old[n],r=old[n+1],s=ring[n+1],t=ring[n]
    g.face(l.t,r.t,s.t,VELVET,l.normal,r.normal,s.normal)
    g.face(s.t,t.t,l.t,VELVET,s.normal,t.normal,l.normal)
   }
   old=ring
  }
 }
}
function helm(g){
 g.plate([[-.142,.101,.113,.012],[-.08,.128,.136,.009],[.039,.131,.151,.016],[.092,.118,.136,.022],[.139,.075,.09,.028],[.157,.028,.045,.031],[.161,.007,.016,.027]],STEEL,0,32,.013)
 g.ring(-.103,.137,.148,.019,.011,SILVER)
 for(let i=0;i<3;i++){
  let y=-.143+i*.032
  g.plate([[y,.146,.159,.02],[y+.036,.127,.142,.017]],BLACK,0,32)
  g.ring(y,.146,.16,.02,.003,BRASS)
 }
 // Visor, brows and cheek panels. The slit is recessed below the brow.
 for(let s of [-1,1]){
  let temple=v(s*.133,.033,-.048),cheek=v(s*.114,-.086,-.098),chin=v(0,-.144,-.153)
  let nose=v(0,-.043,-.208),brow=v(0,.015,-.186),ridge=v(s*.081,.065,-.129)
  g.quad(brow,temple,cheek,nose,VOID)
  g.face(nose,cheek,chin,STEEL)
  g.bar(nose,cheek,.0026,SILVER,.0016)
  g.face(nose,cheek,v(s*.124,-.018,-.065),BLACK)
  g.face(v(0,.042,-.176),ridge,brow,SILVER)
  g.face(v(0,.042,-.176),ridge,v(0,.128,-.077),STEEL)
  g.bar(ridge,v(0,.042,-.176),.003,BRASS)
  g.face(brow,ridge,temple,STEEL)
  g.bar(brow,temple,.008,BRASS,.005)
  g.bar(v(.018*s,-.003,-.178),v(s*.105,.016,-.086),.0029,SLIT,.0012)
  g.bar(v(0,-.028,-.203),v(s*.128,.003,-.058),.008,SILVER,.006)
  g.bar(chin,cheek,.006,BRASS)
  for(let j=0;j<5;j++){
   let t=.125+j*.128
   let high=nose.clone().lerp(cheek,t),low=chin.clone().lerp(cheek,t)
   high.z-=.0017;low.z-=.0017
   let a=high.clone().lerp(low,.13),b=high.clone().lerp(low,.64)
   g.bar(a,b,.0041,VOID,.003)
   let edge=v(s*.0035,0,.0016)
   g.bar(a.clone().add(edge),b.clone().add(edge),.0012,SILVER,.0009)
  }
  g.ball(s*.135,.006,-.004,.014,.033,.033,BRASS)
  g.ball(s*.146,.006,-.004,.008,.024,.024,BLACK,24)
  g.ball(s*.151,.006,-.004,.006,.014,.014,BRASS,18)
  for(let i=0;i<12;i++){
   let t=PI*i/6
   g.ball(s*.149,.006+.027*cos(t),-.004+.027*sin(t),.0027,.0027,.0027,BRASS,6)
  }
  // Swept gilt temple vanes
  for(let i=0;i<3;i++){
   let a=v(s*.134,.015,.008+i*.026),b=v(s*(.167+i*.009),.123-i*.023,.084+i*.019),c=v(s*(.195+.008*i),.22-i*.047,.18+i*.021)
   g.bar(a,b,.017,BRASS,.022,6);g.bar(b,c,.022,i===0?BRASS:STEEL,.001,6)
   g.bar(a.clone().add(v(.017*s,0,0)),b.clone().add(v(.022*s,0,0)),.0027,BRASS)
   g.bar(b.clone().add(v(.022*s,0,0)),c,.0027,BRASS,.0004)
  }
 }
 g.bar(v(0,-.144,-.153),v(0,-.04,-.209),.006,BRASS,.009)
 g.bar(v(0,-.046,-.204),v(0,.039,-.179),.012,BRASS,.01,5)
 let crest=[v(0,.015,-.181),v(0,.075,-.145),v(0,.121,-.097),v(0,.159,-.036),v(0,.165,.067),v(0,.134,.133),v(0,.074,.168),v(0,-.096,.173)]
 for(let i=1;i<crest.length;i++)g.bar(crest[i-1],crest[i],.013,BRASS,.013,6)
 g.star(0,.067,-.154,.037)
 g.plate([[.158,.041,.052,.066],[.167,.048,.057,.066],[.18,.036,.044,.066],[.208,.037,.045,.066]],BRASS)
 g.ring(.193,.041,.05,.066,.004,BLACK)
 g.ring(.205,.041,.05,.066,.004,BRASS)
}
function arm(g,s){
 g.plate([[-.337,.075,.073],[-.185,.089,.094],[.014,.102,.108]],MAIL)
 g.ring(-.271,.092,.093,0,.011,LEATHER)
 g.plate([[-.233,.099,.096],[-.123,.112,.115],[-.059,.099,.109]],STEEL)
}
function shoulderPlate(g,s){
 for(let j=0;j<3;j++){
  let y=-.211+.065*j,w=.122+j*.016,d=.131+.013*j,x=s*(.018+.01*j)
  g.plate([[y,w,d,0,-.018],[y+.02,w,d],[y+.108,w*.79,d*.78]],j===1?BLACK:STEEL,x)
  g.ring(y,w+.002,d+.003,0,.007,j===1?SILVER:BRASS,x,-.018)
 }
 g.plate([[-.053,.181,.18],[-.012,.18,.182],[.022,.174,.181],[.061,.159,.171],[.082,.145,.158],[.105,.127,.134],[.124,.087,.092],[.135,.053,.05],[.138,.016,.017]],STEEL,s*.035,48,.009)
 g.ring(-.051,.185,.186,0,.008,BRASS,s*.035)
 for(let j=-3;j<=3;j++){
  let a=j*.47
  g.ball(s*(.036+.181*cos(a)),-.003,.184*sin(a),.005,.005,.005,BRASS,8)
 }
 for(let j=-1;j<=1;j++){
  let b=v(s*.183,.078,j*.056)
  g.bar(v(s*.048,.127,j*.043),v(s*.115,.123,j*.048),.007,BRASS,.007)
  g.bar(v(s*.115,.123,j*.048),b,.007,BRASS,.007)
  let e=v(s*(.214-.008*abs(j)),.003,j*.057)
  g.bar(b,e,.007,BRASS,.006)
  g.bar(e,v(s*(.217-.008*abs(j)),-.049,j*.057),.006,BRASS,.005)
 }
 g.bar(v(s*.12,.09,.046),v(s*.213,.17,.142),.041,STEEL,.002,7)
}
function forearm(g,s){
 g.ball(0,0,.011,.092,.084,.088,BLACK)
 g.ball(.068*s,0,.01,.053,.079,.096,STEEL)
 g.plate([[-.319,.068,.069],[-.209,.071,.074],[-.084,.087,.089],[-.046,.098,.092,0,-.038]],STEEL,0,20,.024)
 g.ring(-.069,.095,.093,0,.009,BRASS,0,-.024)
 g.ring(-.251,.074,.073,0,.012,LEATHER)
 g.ring(-.287,.079,.078,0,.011,BRASS)
 g.ball(0,-.361,0,.065,.086,.073,BLACK)
 for(let i=0;i<4;i++){
  let y=-.306-i*.021
  g.ring(y,.071-i*.001,.081,0,.012,STEEL)
  g.ball(-.012*s,-.415,(i-1.5)*.034,.049,.04,.019,STEEL,9)
 }
 g.ball(-.047*s,-.385,-.053,.026,.051,.028,LEATHER)
}
function thigh(g,s){
 g.plate([[-.462,.087,.099],[-.22,.11,.125],[-.022,.106,.117]],BLACK)
 g.ring(-.364,.111,.122,0,.01,SILVER)
 for(let i=0;i<3;i++){
  let y=-.31+.069*i,w=.13-i*.007
  g.plate([[y,w,.144,0,-.041],[y+.079,w-.01,.137,0,-.039]],STEEL,s*.012,24,.017)
  g.ring(y,w+.001,.145,0,.006,i===0?BRASS:BLACK,s*.012,-.041)
 }
 g.ball(0,-.458,-.027,.113,.11,.111,STEEL)
 g.ball(0,-.462,-.108,.069,.089,.049,BLACK)
 g.star(0,-.456,-.154,.041)
 g.bar(v(s*.071,-.475,.008),v(s*.15,-.399,.05),.069,STEEL,.005,6)
}
function shin(g){
 g.plate([[-.47,.069,.078],[-.362,.072,.074],[-.184,.097,.113,.019],[-.083,.092,.095],[-.021,.089,.086]],STEEL,0,24,.019)
 g.ring(-.094,.101,.105,0,.009,BRASS)
 g.ring(-.327,.085,.089,0,.016,LEATHER)
 g.bar(v(0,-.075,-.106),v(0,-.411,-.084),.012,SILVER,.007)
 g.ring(-.407,.085,.085,0,.011,BRASS)
}
function foot(g){
 g.plate([[-.106,.091,.156,-.054],[-.078,.095,.163,-.054],[-.025,.08,.128,-.038],[.037,.075,.083]],BLACK)
 for(let j=0;j<4;j++){
  let y=-.086,z=-.176+j*.046
  g.plate([[y,.094,.056,z],[y+.036+j*.009,.091,.052,z],[y+.059+j*.019,.061,.037,z]],STEEL)
  g.ring(y+.037+j*.009,.092,.051,z,.004,j===0?BRASS:BLACK)
 }
}
// A line of damped hinges with fixed-length links. The collar follows the
// breastplate, while inertia and crosswind propagate down the cloth.
function mantle(parent,mat,spine){
 const nx=56,ny=32,geo=new T.BufferGeometry(),size=(nx+1)*(ny+1)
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
   let pitch=.122+pace*(.67+.34*k)+.215*exp(-10*k)+wind*k*(.12+.12*pace)+.008*clamp(accel,-23,25)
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
  pivot.set(0,.597,.156).applyQuaternion(spine.quaternion).add(spine.position)
  axis.set(1,0,0).applyQuaternion(spine.quaternion)
  let X=pivot.x,Y=pivot.y,Z=pivot.z
  for(let j=0;j<=ny;j++){
   let a=strips[j],k=j/ny
   if(j){
    const len=1.305/ny
    X+=len*sin(a.roll);Y-=len*cos(a.pitch)*cos(a.roll);Z+=len*sin(a.pitch)*cos(a.roll)
    Z=max(Z,pivot.z+min(.135,.62*k)+.051*k,.312*min(1,k*2.9)+k*k*.106+min(.36,speed*.072)*smooth(min(1,k*1.58)))
   }
   for(let i=0;i<=nx;i++){
    let u=i/nx,f=2*u-1
    let folds=.033*cos(11.8*f+k*1.7)+.018*cos(24*f-k*3)+.009*sin(41*f-2*t*k)
    let edge=pow(k,7)*(.042*sin(28*f)+.028*cos(81*f)+.048*sin(7*f)+.07*abs(f)+.156*pow(max(0,sin(39*f)),12))
    let breeze=sin(5*k-3.8*t+2*f)*k*k
    let width=f*(.219+.237*k)
    let x=X+width+.058*breeze+.095*k*k
    let y=Y+edge+.022*sin(151*f)*k**6+.047*breeze-.05*f*f*(1-k)+width*axis.y*(1-k)+.068*sin(4*f-4.3*t)*k*k*speed/6
    let z=Z+width*axis.z*(1-k)+folds*(.47+1.03*k)-f*f*(.124-.051*k)+.048*abs(f)*k*sin(4*t+f*6)+.046*breeze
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
    let z=.061+(.534+.041*s)*u-.063*sin(5.82*u)+.016*speed*u*u
    let h=.19+(.236+.045*s)*sin(3.54*u)-.107*u*u+.014*f+.023*u*cos(t*5.1-u*6+f)+.017*speed*u*u
    let x=f*(.009+.052*sin(u*2.31))+.156*u+.017*sin(t*6.+j*.8)*u*u+u*u*(.079*sin(t*3.+f*.9-u*4)+turn*.023)
    let loose=j>66
    z+=.042*sin(j*569.)*u+.031*sin(4*u+j*3.1)*u
    h+=.031*sin(u*4+j*1.67)*u-.068*u*u+.007*sin(u*17.+j)*u
    x+=.037*sin(j*1.72+u*7.)*u
    if(loose){x+=.041*sin(j*2.46+u*3.)*u;h+=.024*cos(j*4.35)*sin(u*PI)}
    let w=(loose?.0014:.0087)*(1.-u*u)
    attr.setXYZ(k,x-w,h-w*f,z-w*s);attr.setXYZ(k+1,x+w,h+w*f,z+w*s)
   }
  }
  attr.needsUpdate=true;g.computeVertexNormals()
 }
}
export function createKnight(U){
 U.ornament={value:scrollMap()}
 if(!U.reliefMap)U.reliefMap={value:reliefMap()}
 const scene=new T.Scene(),root=group(scene),hip=group(root),spine=group(hip),head=group(spine,0,.787,0)
 const material=new T.ShaderMaterial({uniforms:U,vertexShader:vs,fragmentShader:fs,side:T.DoubleSide})
 function forge(parent,fn,s){
  let g=new Forge();fn(g,s);g.mesh(parent,material)
 }
 forge(spine,cuirass);forge(head,helm)
 let legs=[]
 for(let s of [-1,1]){
  let u=group(spine,s*.273,.496,0),l=group(u,0,-.342,0)
  let pauldron=group(spine,s*.273,.496,0)
  forge(pauldron,shoulderPlate,s);forge(u,arm,s);forge(l,forearm,s)
  let a=group(hip,s*.115,-.022,0),b=group(a,0,-.465,0),c=group(b,0,-.464,0)
  forge(a,thigh,s);forge(b,shin);forge(c,foot)
  legs.push({s,a,b,c,u,l,pauldron})
 }
 const drape=mantle(hip,material,spine),plume=crestHair(head,material)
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
  let height=mix(1.027,strideHeight,walking)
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
   if(reach>.929){let free=max(0,reach-.929);y0-=free*.84;z0*=.929/reach}
   let knee=acos(clamp((z0*z0+y0*y0-.465**2-.464**2)/(2*.465*.464),-.99999,.99999))
   let bend=-atan2(z0,y0)+knee*.5
   a.rotation.set(bend,0,s*.047*(1.-walking*.87))
   b.rotation.x=-knee
   c.rotation.set(knee-bend+(stance?.01:-.48*sin(tau*progress))*walking,-s*.109,-a.rotation.z)
   u.rotation.x=(.432+run*.332)*cos(phase+.46*run)*s*walking-.144+.103*walking-.035*run
   u.rotation.z=s*(.196+.029*breath+.051*walking)
   l.rotation.x=.39+walking*(.14+.62*run+.106*s*cos(phase))
   l.rotation.z=-s*.149
   pauldron.rotation.set(-.144+.33*(u.rotation.x+.144),0,u.rotation.z)
  }
  drape(dt,t,speed,turn,accel,reset);plume(t,speed,turn)
  root.updateMatrixWorld(true)
  legs.forEach(({c},i)=>feet[i].set(0,-.1,-.027).applyMatrix4(c.matrixWorld))
 }
 return {scene,root,feet,update,get facing(){return face},get speed(){return speed},get cycle(){return stepCycle}}
}
