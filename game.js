import {cathedral} from './cathedral.js'
import {buildCity} from './city.js'
import {createKnight} from './knight.js'
import * as T from 'three'
const $=id=>document.getElementById(id), R=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true}), C=new T.PerspectiveCamera(62,1,.055,960), S=new T.Scene()
document.body.prepend(R.domElement)
let seed=23456
const rand=()=> (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296, {sin,cos,PI,sqrt,abs,min,max,exp}=Math
let bytes=Uint8Array.from({length:256*256},()=>rand()*256), tex=new T.DataTexture(bytes,256,256,T.RedFormat)
tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true
let sun=new T.Vector3(.261,.184,-1).normalize()
let U={detail:{value:1},roots:{value:null},art:{value:1},lightField:{value:null},screen:{value:new T.Vector2()},vol:{value:1},steps:{value:16},mirror:{value:null},mirrorVP:{value:new T.Matrix4()},water:{value:1},age:{value:1},noiseMap:{value:tex},sun:{value:sun},time:{value:0},lightVP:{value:new T.Matrix4()},depthMap:{value:null},fx:{value:1}}
const common=`
uniform float detail;uniform sampler2D roots;uniform float art;uniform sampler2D lightField;uniform vec2 screen;uniform sampler2D mirror;uniform mat4 mirrorVP;uniform float water,age,vol,steps;
uniform sampler2D noiseMap,depthMap,reliefMap;
uniform vec3 sun;
uniform float time,fx;
uniform mat4 lightVP;
varying vec3 p;
float n(vec2 x){vec2 f=fract(x);return texture2D(noiseMap,(floor(x)+f*f*(3.-2.*f)+.5)/256.).r;}
float fb(vec2 x){return .49*n(x)+.26*n(x*2.13)+.14*n(x*4.37)+.07*n(x*9.1)+.04*n(x*19.3);}
// Sample the static light frustum along the eye ray. Use a world-anchored cloud mask.
vec3 shafts(vec3 d,float distanceToSurface){
if(vol<.5)return vec3(0.);
float lim=min(distanceToSurface,23.);
float stepL=lim/steps;
vec3 origin=(lightVP*vec4(cameraPosition,1.)).xyz*.5+.5;
vec3 dir=(lightVP*vec4(d,0.)).xyz*.5;
float jitter=.5+.68*(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5);
float scattering=0.;
float mist=0.;
for(int i=0;i<20;i++){
if(float(i)>=steps)break;
float t=(float(i)+jitter)*stepL;
vec3 q=origin+dir*t;
vec3 wp=cameraPosition+d*t;
float lit=step(q.z-.00018,texture2D(depthMap,clamp(q.xy,.001,.999)).r);
float cloud=n(q.xy*vec2(24.,7.)+vec2(time*.016,1.));
float density=exp(-abs(wp.y-1.3)*.235)*(.21+.79*smoothstep(.29,.74,cloud));
float local=1.-smoothstep(1.,7.,-wp.z);
scattering+=lit*density*local;
mist+=max(0.,1.-abs(wp.y-.11)*1.6)*(.22+cloud*.72);
}
float phase=pow(max(dot(d,sun),0.),9.);
return vec3(1.,.578,.283)*scattering*stepL*(.0052+.038*phase)+vec3(.55,.52,.67)*mist*stepL*.022;
}
vec3 air(vec3 d){return mix(vec3(.48,.49,.57),vec3(1.16,.715,.385),pow(max(0.,dot(d,sun)),7.));}
vec4 grade(vec3 v){
 v=max(v,vec3(.0005));float luma=dot(v,vec3(.2126,.7152,.0722));
 v=mix(vec3(luma),v,.884);
 vec3 result=pow(v*(1.65*v+.25)/(v*(1.65*v+.85)+.21),vec3(.811));
 return vec4(result*vec3(.988,1.,1.012)+vec3(.021,.023,.028),1.);
}
`
const sky=new T.Mesh(new T.SphereGeometry(760,40,32),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:U,vertexShader:`varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,fragmentShader:common+`
void main(){
vec3 d=normalize(p);float h=max(0.,d.y),a=length(d-sun);
vec2 uv=d.xz/(h+.075)*1.7+vec2(.004*time,0.);
float m=fb(uv)+.24*fb(uv*5.);
float cover=smoothstep(.43,.77,m+.16*h);
vec3 clear=mix(air(d)*1.38,vec3(.12,.17,.27),smoothstep(0.,.63,h));
vec3 cloud=mix(vec3(1.22,.67,.36),vec3(.065,.072,.108),smoothstep(.39,.72,m+h*.22));
vec3 col=mix(clear,cloud,cover)+vec3(1.,.49,.17)*(.137/(a+.012)+.42*exp(-5.*a))*(1.-.8*cover);
col+=vec3(4.,2.65,1.35)*(1.-smoothstep(.031,.032,a));
col=mix(air(d),col,smoothstep(-.04,.11,d.y));
if(art>.5){
// Shape, self-shadow and silver lining are sampled on the same moving layer.
vec2 wind=d.xz/(h+.126)*2.33+vec2(.0055*time,.0);
vec2 warper=vec2(fb(wind*.69),fb(wind*.72+21.4));
vec2 p0=(wind+1.11*(warper-.5))*vec2(1.38,1.29);
vec2 sunUV=normalize(sun.xz-d.xz*.8+vec2(.0007))*.065;
vec2 small=p0*3.18;
float base=fb(p0*.731);
float turbulent=.39*fb(small)+.34*fb(small*2.)+.27*fb(small*5.29);
float billow=fb(wind*vec2(1.86,3.48)+warper*1.14);
 float skyMask=.416*base+.269*turbulent+.315*billow+.086*smoothstep(.135,.377,h)-.085*exp(-a*6.8);
 skyMask+=.015*smoothstep(.02,.166,h);
float thick=smoothstep(.382,.542,skyMask);
float offset=fb(p0*.731+sunUV*.83);
float crest=smoothstep(.0,.19,base-offset);
float rim=exp(-61.*abs(skyMask-.448))*(.39+.7*turbulent);
float heat=exp(-3.14*a);
vec3 heavy=mix(vec3(.129,.117,.126),vec3(.025,.046,.073),smoothstep(.416,.653,skyMask));
heavy*=.35+.76*turbulent+smoothstep(.46,.67,billow)*.16;
 heavy+=vec3(.164,.107,.071)*smoothstep(.0,.18,billow-base)*(.29+heat*.67);
heavy+=vec3(.48,.162,.052)*heat*(.23+crest)*pow(1.-smoothstep(.449,.669,skyMask),2.);
vec3 clearDusk=mix(vec3(1.4,.504,.171),vec3(.071,.103,.155),smoothstep(.09,.48,h));
clearDusk+=vec3(1.71,.616,.119)*heat*heat;
col=mix(clearDusk,heavy,thick);
col+=vec3(1.1,.415,.117)*rim*(.11+heat*heat*3.51);
col+=vec3(1.,.427,.127)*(.092/(a+.021))*mix(1.,.04,thick);
col+=vec3(1.21,.372,.063)*exp(-a*8.)*(1.-thick*.76);
col+=vec3(6.,4.6,2.5)*(1.-smoothstep(.022,.0238,a));
col=mix(vec3(.82,.447,.237)+heat*vec3(.73,.36,.113),col,smoothstep(-.031,.125,d.y));
}
if(vol>.5){
float halo=exp(-a*5.);
col*=mix(vec3(.85,.91,1.15),vec3(1.15,.93,.8),halo);
col+=vec3(1.,.42,.085)*halo*.39;
}
gl_FragColor=grade(col+vol*texture2D(lightField,gl_FragCoord.xy/screen).rgb);}
`}))
sky.renderOrder=8;S.add(sky)
let P=[],N=[],K=[]
function tri(a,b,c,k){
let f=new T.Vector3().subVectors(b,a).cross(new T.Vector3().subVectors(c,a)).normalize()
for(let v of [a,b,c]){P.push(v.x,v.y,v.z);N.push(f.x,f.y,f.z);K.push(k)}
}
const v=(...a)=>new T.Vector3(...a)
function quad(a,b,c,d,k){tri(a,b,c,k);tri(a,c,d,k)}
function solid(x,y,z,w,h,d,k=1,t=1,count=4,rot=0){
let A=[],B=[]
for(let i=0;i<count;i++){
let a=(i+.5)*2*PI/count+rot,dx=w*.5*cos(a)/cos(PI/count),dz=d*.5*sin(a)/cos(PI/count)
A.push(v(x+dx,y,z+dz));B.push(v(x+t*dx,y+h,z+t*dz))}
for(let i=0;i<count;i++){let j=(i+1)%count;quad(A[i],B[i],B[j],A[j],k)}
for(let i=2;i<count;i++){tri(B[0],B[i],B[i-1],k);tri(A[0],A[i-1],A[i],k)}
}
function flush(){
let g=new T.BufferGeometry()
for(let [name,b,l] of [['position',P,3],['normal',N,3],['kind',K,1]])g.setAttribute(name,new T.Float32BufferAttribute(b,l))
let mesh=new T.Mesh(g,mat);S.add(mesh);P=[];N=[];K=[];return mesh
}
const mat=new T.ShaderMaterial({uniforms:U,side:T.DoubleSide,vertexShader:`
uniform float detail,time; attribute float kind; varying float k;varying vec3 p,N;
void main(){p=position;N=normal;k=kind;
if(detail>.5&&((kind>2.99&&kind<3.01)||kind==1.6||kind==1.9||kind==1.7)){
 float span=abs(position.x)>4.?8.:4.69;
 float f=clamp((span-position.y)*.52,0.,1.);
 float phase=position.z*.67+position.x*.91;
 p.z+=f*f*(.11*sin(time*2.35+position.y*3.6+phase)+.14*sin(time*1.47+phase)+.064*sin(time*3.1+position.x*9.3));
}
gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}
`,fragmentShader:common+`
varying float k;varying vec3 N;
// Signed relief from dressed masonry, repeated column profiles and mortar.
float flutes(vec2 p){
float a=atan(p.y,p.x);
float angle=floor(a/0.785398+.5)*.785398;
return length(p-.61*vec2(cos(angle),sin(angle)))-.14;
}
float profile(vec3 q){
float radius=length(q.xz);
float pillar=min(radius-.637,flutes(q.xz));
float band=min(max(radius-1.,abs(q.y-.16)-.16),max(radius-.88,abs(q.y-.66)-.08));
band=min(band,max(radius-.84,abs(q.y-4.34)-.08));
band=min(band,max(radius-1.01,abs(q.y-4.81)-.1));
return min(min(pillar,band),min(q.y,4.35-q.x-3.63));
}
vec2 contact(vec3 pos,vec3 norm){
vec3 q=vec3(abs(pos.x)-3.63,pos.y,mod(pos.z+2.5,5.)-2.5);
norm.x*=sign(pos.x);
float cavity=0.,wear=0.;
if(pos.z> -1.05&&pos.z<15.4&&q.y<5.15){
float sd=profile(q);
float shortD=profile(q+norm*.067)-sd;
float longD=profile(q+norm*.32)-sd;
cavity=.49*(1.-smoothstep(.002,.063,shortD))+.51*(1.-smoothstep(.03,.31,longD));
vec3 T=normalize(cross(norm,abs(norm.y)<.85?vec3(0,1,0):vec3(1,0,0)));
vec3 B=cross(T,norm);
float curve=(profile(q+T*.078)+profile(q-T*.078)+profile(q+B*.078)+profile(q-B*.078)-4.*sd);
wear=smoothstep(.009,.075,curve);
cavity=max(cavity,.8*smoothstep(.014,.085,-curve));
}
return vec2(cavity,wear);
}
// Radial leadwork and three tints of fractured glass in linear light.
vec3 glass(vec3 pos,float id){
 vec2 t=vec2(pos.x,pos.y-5.84)/1.793;
 if(id< -12.5)t=vec2(pos.x,pos.y-11.89)/1.27;
 vec2 cell=t;
 float amber=0.,line=0.,pale=0.;
 if(id> -11.5){
  float j=mod(pos.z,5.)-2.5;
  cell=vec2((j-.77*floor(j/.77+.5))/.335,(pos.y-1.4)*2.8);
  vec2 lattice=vec2(cell.y+cell.x,cell.y-cell.x);
  vec2 seam=abs(fract(lattice+.5)-.5);
  float h=min(seam.x,seam.y);
  line=1.-smoothstep(.008,.065,h);
  amber=smoothstep(.73,.85,abs(cell.x))+.76*(1.-smoothstep(.15,.31,length(vec2(cell.x,mod(cell.y+.95,1.9)-.95))));
  pale=.45*smoothstep(.62,.96,cos(cell.y*3.21));
 }else{
  float r=length(t),theta=atan(t.y,t.x)*1.9098593;
  float u=fract(theta)-.5;
  vec2 local=vec2(u*.52*r,r-.60);
  float slot=length(local*vec2(1.7,1.22));
  float petal=length(vec2(u*.52*r,r-.753));
  float band=min(abs(r-.924),abs(r-.215));
  line=1.-smoothstep(.006,.024,min(min(abs(slot-.329),abs(petal-.152)),min(abs(band-.05),abs(u)*r*.52)));
  amber=max(1.-smoothstep(.012,.034,band),1.-smoothstep(.084,.139,petal));
  amber=max(amber,1.-smoothstep(.144,.18,r));
  pale=.84*(1.-smoothstep(.013,.036,abs(slot-.26)));
  line*=smoothstep(.08,.168,r);
 }
 float frost=.236+.64*fb(cell*8.)+.171*n(cell*24.);
 vec3 tint=mix(vec3(.04,.114,.44),vec3(.19,.68,1.12),smoothstep(.34,.79,frost));
 tint=mix(tint,vec3(1.14,1.42,1.73),pale);
 tint=mix(tint,vec3(2.78,.923,.164),min(1.,amber));
 float shaft=smoothstep(.32,.98,frost);
 if(id> -11.5){
   vec2 part=vec2(cell.x,mod(cell.y+.95,1.9)-.95);
   float petal=abs(abs(part.x)+abs(part.y)*.67-.33);
   line=max(line,.83*(1.-smoothstep(.014,.077,petal)));
   tint*=mix(vec3(.34,.38,.63),vec3(.94,.83,.77),shaft);
   tint*=.35+.65*smoothstep(1.33,3.97,pos.y);
 }
 vec2 fine=cell*vec2(3.7,4.)+.24*vec2(frost,n(cell*9.));
 vec2 grid=abs(fract(vec2(fine.x-fine.y,fine.x+fine.y))-.5);
 float lattice=1.-smoothstep(.012,.084,min(grid.x,grid.y));
 float iris=abs(sin(atan(cell.y,cell.x)*16.));
 float stria=(1.-smoothstep(.0,.16,iris))*step(-12.6,id)*step(id,-11.5);
 tint*=.62+.81*fb(cell*23.+.81*frost);
 tint+=vec3(1.16,.421,.029)*pow(max(0.,amber),2.)*frost;
 return tint*(.44+.86*frost)*(1.-.918*line)*(1.-.47*lattice-.34*stria)*(id> -11.5?.61:1.28);
}
uniform float withKnight;
uniform vec3 bodyPos,soleA,soleB;
uniform mat4 bodyVP;
uniform sampler2D bodyMap;
float sole(vec3 foot){
 vec2 d=p.xz-foot.xz;
 return exp(-dot(d,d)*52.)*exp(-max(.0,foot.y)*11.);
}
float shadowAt(){
 vec3 q=(bodyVP*vec4(p,1.)).xyz*.5+.5;
 if(max(abs(q.x-.5),abs(q.y-.5))>.492)return 1.;
 float shadow=0.;
 float softness=.0019+.0029*smoothstep(.1,1.8,length(bodyPos.xz-p.xz));
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)shadow+=step(q.z-.003,texture2D(bodyMap,q.xy+softness*vec2(i,j)).r);
 float occlusion=1.-.68*max(sole(soleA),sole(soleB));
 float under=1.-.37*exp(-dot(p.xz-bodyPos.xz,p.xz-bodyPos.xz)*4.);
 return occlusion*under*mix(.42,1.,shadow/9.);
}
float visibility(vec3 normal){
vec3 q=(lightVP*vec4(p+normal*.046,1.)).xyz*.5+.5;
if(max(abs(q.x-.5),abs(q.y-.5))>.497)return 1.;
float s=0.;
for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)s+=step(q.z-.00058,texture2D(depthMap,q.xy+vec2(i,j)/2048.).x);
return s/9.*smoothstep(-.04,.145,dot(normal,sun));}
void main(){
vec3 D=p-cameraPosition;float dist=length(D);D/=dist;
float a=length(sun-D);
vec3 norm=faceforward(N,D,N);
vec3 col=vec3(.043,.038,.058)*k;
if(dist<42.&&k>0.){
vec2 u=abs(N.y)>.65?p.xz:vec2(abs(N.x)>.7?p.z:p.x,p.y);
float f=fb(u*1.8),g=n(u*71.),r=n(u*23.);
float b=.105+f*.59+g*.068+r*.14;
float coarse=smoothstep(3.6,13.,dist);
if(detail>.5&&p.y>.04){
 g=mix(g,.5,.79*coarse);
 r=mix(r,.5,.62*coarse);
}
bool ground=abs(p.y)<.055&&norm.y>.67;
float pool=fb(u*.94+f*.12)+.17*fb(u*2.24)-.085;
float wet=smoothstep(.355,.57,pool);
float moss=0.;
float occ=1.;
if(age>.5){
float crack=abs(fb(u*2.5+f*.7)-.47);
float vein=(1.-smoothstep(.001,.014,crack))*smoothstep(.47,.58,fb(u*.68));
b*=1.-vein*.29;
float run=fb(u*vec2(5.,.48));
float stain=mix(run,f,abs(norm.y));
b*=.71+.54*stain;
float side=smoothstep(1.28,3.2,abs(p.x));
float base=1.-smoothstep(.06,1.16,p.y);
float shelter=max(side,1.-smoothstep(0.,1.34,p.z+14.));
moss=base*smoothstep(.53,.72,.48*fb(u*2.1)+.24*g+.28*f+.14*shelter-.28*(1.-shelter));
if(ground){
float contact=length(vec2(abs(p.x)-3.63,mod(p.z+2.5,5.)-2.5));
occ*=mix(.28,1.,smoothstep(.95,1.8,contact));
occ*=smoothstep(-.06,.57,p.z+13.59)*.72+.28;
}
wet*=1.-moss;
}
float root=0.,edgeWear=0.,cavity=0.,pitting=0.;
vec3 relief=vec3(0.);
if(art>.5&&age>.5&&k>.38&&k<=2.&&abs(p.x)<7.2&&abs(p.z)<17.){
if(ground){
float bed=texture2D(roots,(p.xz+.115*vec2(f-.5,r-.5)+vec2(8.,16.))/vec2(16.,32.)).r;
root=smoothstep(.167,.68,bed+(g-.5)*.22+(r-.5)*.32+(f-.5)*.42);
moss=max(moss,root*.97);
occ*=1.-.38*smoothstep(.49,.95,bed);
wet*=1.-root;
}else if(p.y>.01){
vec2 ac=contact(p,norm);
cavity=ac.x;edgeWear=ac.y;
float exterior=step(3.98,abs(p.x));
float H=mix(.54,.43,exterior);
float y=p.y/H+.011*(g-.5)+.035*(f-.5);
float row=floor(y);
vec2 block=vec2(u.x/1.04+.44*mod(row,2.)+.022*f,y);
vec2 edge=(.5-abs(fract(block)-.5))*vec2(1.04,H);
if(exterior<.5&&p.z> -1.1&&p.z<15.4)edge.x=1.;
float joint=mix(min(edge.x,edge.y),.1,smoothstep(4.65,5.1,p.y)*(1.-exterior));
if(abs(norm.y)>.76)joint=.1;
float aa=min(.04,dist*.00085);float bevel=1.-smoothstep(.002,.028+aa,joint);
float groove=(1.-smoothstep(.001,.009+aa,joint))*.014/(.014+aa);
float face=n(floor(block)+.5);
float erosion=smoothstep(.33,.76,fb(u*vec2(6.,.59)+r*.08));
float pits=smoothstep(.59,.83,n(u*49.)*.52+r*.48);
pitting=pits*(.36+erosion*.5);
float damage=clamp(cavity*(.68+.55*erosion)+groove*.84+.19*bevel,0.,1.);
edgeWear=max(edgeWear,.68*bevel*(1.-groove));
cavity=damage;
occ*=mix(1.,.24,cavity);
b*=max(.36,.98+.30*(face-.5)+.41*(f-.44)-.26*pitting-.225*erosion+.18*edgeWear);
float flank=sign(fract(block.y)-.5);
relief=vec3(0.,flank*bevel*.51,0.)+vec3(g-.5,r-.5,n(u*51.)-.5)*(.16+.26*pitting)*(1.-.78*coarse);
moss=max(moss,cavity*erosion*(1.-smoothstep(.32,1.6,p.y)));
wet*=.34;
}}
// Paving joints follow slab()'s stagger, including negative row indices.
// Each chip breaks the specular response as well as the color.
vec4 A=texture2D(reliefMap,u*.703+.012*vec2(f,r));
vec4 B=texture2D(reliefMap,u*1.87);
float detailGrain=(A.r-.5)*.73+(B.r-.5)*.46;
float broken=clamp(A.a*1.35+B.a*.64-.22,0.,1.);
float joint41=0.,edge41=0.;
if(age>.5&&k<=2.){
 float silt=fb(u*vec2(5.,.67)+.07*A.r);
 b*=max(.22,.99+detailGrain*.92-.51*broken);
 if(ground){
  float row=floor(p.z+.5);
  vec2 local=vec2(p.x-sign(row)*mod(abs(row),2.)*.35,p.z+.5)+vec2(A.r-.5,B.r-.5)*.037;
  vec2 edges=.5-abs(fract(local)-.5);
  float gap=min(edges.x,edges.y)+detailGrain*.043-broken*.018;
  float w=min(.022,.00135*dist);
  joint41=1.-smoothstep(.003,.014+w,gap);
  edge41=(1.-smoothstep(.016,.058+w,gap))*(1.-joint41);
  b*=mix(1.,.42,joint41);
  wet=smoothstep(.397,.52,pool+.18*detailGrain-.015*A.a-.03*edge41+.018);
  wet*=1.-max(moss,.75*joint41);
  occ*=1.-.48*joint41;
  vec2 bias=(step(edges.xy,edges.yx)*sign(fract(local)-.5))*.174*edge41;
  relief+=vec3(bias.x,0.,bias.y);
 }else{
  float rain=smoothstep(.51,.775,silt+.19*detailGrain);
  occ*=max(.27,1.-.38*rain-.21*broken);
  float qz=mod(p.z+2.5,5.)-2.5;
  if(abs(p.x)>2.45&&p.z>-1.2&&p.z<15.5&&abs(qz)<1.03){
    float neck=min(min(abs(p.y-3.57),abs(p.y-3.86)),min(abs(p.y-.963),abs(p.y-.533)));
    occ*=.45+.55*smoothstep(.004,.094,neck);
    float crease=abs(fract((p.y+.014*detailGrain)*1.853)-.5);
    b*=.94+.17*silt;
    wet=.15+.29*silt;
  }
  if(abs(p.z+14.)<.53)occ*=.49+.51*smoothstep(.0,.21,p.y);
 }
 vec2 chipN=(.51*(A.gb-.5)+.29*(B.gb-.5))*(1.-.76*wet)*(1.-.54*coarse);
 relief+=abs(norm.y)>.65?vec3(chipN.x,0.,chipN.y):abs(norm.x)>.7?vec3(0.,chipN.y,chipN.x):vec3(chipN,0.);
}

vec3 nn=normalize(norm+relief+vec3(r-.5,g-.5,n(u*32.)-.5)*(.17-.128*wet)*(1.-.72*coarse));
float lit=visibility(norm);
float ao=mix(.19,1.,smoothstep(-1.,3.,2.-p.z))*mix(.45,1.,smoothstep(0.,.85,p.y)+max(N.y,0.)*(1.-smoothstep(0.,.85,p.y)));
vec3 stone=vec3(.207,.207,.201)*k*pow(b*1.87,1.6);
stone=mix(stone,vec3(.134,.158,.052)*(.25+1.38*g),moss);
stone=mix(stone,vec3(.114,.201,.044)*(.51+.88*r+.57*g),root*.91);
stone*=mix(vec3(1.),vec3(.63,.51,.407),cavity);
if(k<2.)stone*=mix(vec3(.572,.677,.755),vec3(1.034,.942,.821),smoothstep(.26,.69,f+.24*detailGrain));
stone+=vec3(.086,.073,.052)*edgeWear*(.45+.83*g);
if(k>2.)stone=vec3(.5,.019,.017)*b;
if(k>4.&&k<7.)stone=mix(vec3(.085,.133,.045),vec3(.51,.31,.096),clamp(k-5.,0.,1.))*(.54+.57*f);
if(k>7.)stone=k>8.5?mix(vec3(.033,.021,.018),vec3(.21,.07,.032),n(u*vec2(66.,1.6))):vec3(.57,.286,.061)*(.66+.65*r);
if(k>9.5)stone=vec3(.029,.021,.019)*(.55+1.4*A.r);
if(k>2.5&&k<3.5&&detail>.5){
 vec2 texel=vec2((abs(p.x)-2.552)/.46,p.y-3.83);
 if(abs(p.x)>4.)texel=vec2((abs(p.x)-5.02)/.8,(p.y-5.55)*.5);
 float t=abs(texel.x);
 texel.y*=1.25;
 float ring=abs(length(texel)-.56);
 float spoke=abs(atan(texel.y,texel.x));
 float radius=length(texel);
 float sunburst=step(radius,.26+.24*pow(abs(cos(4.*spoke)),9.));
 float arc=abs(radius-.745)-.019;
 float border=1.-smoothstep(.0,.025,abs(t-.792));
 float dots=(1.-smoothstep(.014,.051,abs(fract(spoke*3.81972+.5)-.5)))*(1.-smoothstep(.014,.06,abs(arc)));
 
 float hem=1.-smoothstep(.009,.035,min(abs(t-.873),min(ring,abs(ring-.064))));
 hem=max(max(hem,dots),max(sunburst,border));
 hem*=smoothstep(.03,.43,f);
 
 float weave=2.*sin(p.x*44.+sin(p.y*12.)*.76)+sin(p.x*26.+p.y*4.);
 stone*=.83+.092*weave;
 stone=mix(vec3(.14,.009,.018)*(.6+.46*r),vec3(.7,.373,.104),hem)*(.85+.117*weave);
 wet=0.;
}
col=stone*vec3(.39,.448,.529)*(.66+.4*norm.y)*ao;
col+=lit*(stone*max(dot(nn,sun),0.)*1.6+pow(max(0.,dot(reflect(D,nn),sun)),48.)*(.24+wet)*(p.y>.055?.5:1.))*vec3(1.6,.79,.32);
if(norm.y>.9&&(!ground||water<.5))col+=vec3(.52,.33,.2)*wet*pow(1.-abs(D.y),4.)*ao;
for(int i=0;i<3;i++){
vec3 l=vec3(sign(p.x)*2.51,1.97,-.65+float(i)*5.)-p;
float h=max(.001,length(l));
float phi=float(i)*9.05+sign(p.x)*7.11;
float flicker=2.8+.2*sin(time*8.+p.z);
if(detail>.5)flicker=2.84+.24*sin(7.*time+phi)+.12*sin(13.26*time+phi*3.);
col+=vec3(1.07,.402,.099)*(stone*(.19+max(dot(nn,l/h),0.))+pow(max(0.,dot(reflect(D,nn),l/h)),24.)*.65)*flicker/(.12+h*h);}
if(k<=2.&&p.y>.06&&abs(p.x)<6.7&&p.z< -1.2&&p.z>-14.9){
 float alt=smoothstep(.23,1.24,p.y);
 col+=vec3(.265,.162,.081)*pow(max(0.,nn.y),3.)*(.63+.47*A.r)*(.16+alt);
 col+=vec3(.036,.042,.052)*(.51+.81*detailGrain)*occ;
}
if(detail>.5&&p.z>-.4&&p.z<16.2&&abs(p.x)<5.6){
 float bay=mod(p.z,5.)-2.5;
 vec3 src=vec3(sign(p.x)*4.04,2.98,p.z-bay)-p;
 float d2=dot(src,src);
 float cool= (1.14+max(dot(nn,normalize(src)),0.))/(1.+d2);
 vec3 rear=vec3(0.,5.84,15.1)-p;
 float shrine=1./(1.+dot(rear,rear)*.29);
 vec3 blue=vec3(.211,.348,.665);
 col+=stone*blue*(cool*.91+shrine*.94);
 col+=vec3(.081,.082,.099)*stone*max(0.,p.y-4.5)*.35;
 // Color bleeding from the clerestory, attenuated at the sill.
 vec2 litUV=vec2(bay+.16*(4.-abs(p.x)),.91*(4.-abs(p.x))+.11*bay);
 float panes=1.-smoothstep(.19,.378,abs(mod(litUV.x+.385,.77)-.385));
 float pool=(1.-smoothstep(.8,1.34,abs(litUV.x)))*smoothstep(1.,1.58,litUV.y)*(1.-smoothstep(3.04,3.96,litUV.y+.7*abs(litUV.x)));
 vec2 frame=litUV*vec2(4.13,3.);
 float bands=.61+.28*cos(frame.x+frame.y)*cos(frame.x-frame.y);
 if(ground)col+=.43*pool*panes*bands*mix(vec3(.055,.185,.55),vec3(.46,.163,.022),smoothstep(.21,.51,abs(litUV.x))*.4)*(.14+.63*f);
 if(p.z>12.&&p.y<3.2)col+=stone*vec3(.32,.157,.068)*(.82+.32*cos(p.x*2.2));
 if(k>7.&&k<8.5)col+=vec3(.18,.077,.013)*(.5+g);
}
if(k>9.5){
  col*=.21;
  col+=vec3(.047,.024,.014)*pow(1.-abs(dot(norm,D)),2.);
  if(k>10.5)col=vec3(2.32,.31,.013)*smoothstep(.13,.76,A.r+detailGrain)*(1.12+.37*sin(time*7.+p.x*16.));
  if(k>11.5)col=vec3(.308,.023,.006)*(.096+1.39*max(dot(nn,sun),0.)+.41*A.r)*(1.-.79*broken);
  if(k>12.5)col=vec3(.61,.525,.38)*(.51+.47*max(dot(nn,sun),0.));
}
if(k>7.&&k<8.5)col*=.53+.66*A.r;
if(k>8.5&&k<9.5){
 float hinge=abs(fract((p.x+.1415)/.283)-.5);
 float stud=1.-smoothstep(.413,.493,hinge);
 float groove=1.-smoothstep(.006,.026,abs(hinge-.392));
 col*=mix(.41,.92,stud)*(.53+.72*A.r-.2*broken)*(1.-.4*groove);
}
if(k<=2.&&age>.5&&p.y>.02&&dist<23.){
 vec3 src=vec3(sign(p.x)*2.52,2.,5.*floor((p.z+3.15)/5.)-.65)-p;
 float heat=1./(.57+dot(src,src));
 float sparkle=pow(max(.0,dot(normalize(src),reflect(D,nn))),44.);
 col+=vec3(1.,.58,.24)*sparkle*heat*(.24+1.52*wet)*A.r;
 col+=vec3(.18,.163,.155)*(.21+.51*edgeWear)*max(0.,detailGrain)*max(.0,nn.y+.23);
}
col*=occ;
if(art>.5&&age>.5&&p.y>.025&&k<2.&&abs(p.z)<16.){
float rim=pow(1.-abs(dot(D,norm)),3.);
col+=vec3(.045,.055,.092)*(.19+edgeWear+rim*.67)*occ*(1.-.6*pitting);
}
if(k>4.&&k<7.&&art>.5){
float tip=smoothstep(.0,.137,p.y);
col*=mix(vec3(.38,.52,.24),vec3(.97,1.07,.76),tip);
col+=vec3(.019,.032,.006)*(1.-tip)*smoothstep(.0,.05,p.y);
}
if(ground&&water>.5){
vec4 proj=mirrorVP*vec4(p,1.);
vec2 uv=proj.xy/max(.001,proj.w)*.5+.5;
float w=wet;
vec2 slope=(vec2(r,g)-.5)*.004+vec2(f-.5,n(u*7.)-.5)*.021;
uv+=slope*(1.86-w)+(A.gb+B.gb-1.)*(.032-.024*w);
vec2 extent=vec2(.002,.009)*(.95-w*.72);
vec3 refl=texture2D(mirror,uv).rgb*.4;
refl+=.15*(texture2D(mirror,uv+extent).rgb+texture2D(mirror,uv-extent).rgb+texture2D(mirror,uv+vec2(extent.x,-extent.y)).rgb+texture2D(mirror,uv+vec2(-extent.x,extent.y)).rgb);
if(detail>.5){
 float flick=sin(7.*time+sign(p.x)*7.11+9.05*floor((p.z+3.15)/5.));
 refl.rg*=1.+.115*flick*smoothstep(.09,.44,refl.r-refl.b);
}
float fres=.24+.76*pow(1.-abs(D.y),3.);
col*=vec3(.72,.835,.99)*(.76+.27*A.r);
col=mix(col,col*.38+refl*refl*fres*1.45,(.04+.79*w)*(1.-moss)*occ);
// Reflected fire is narrow on intact puddles. Exposed shale breaks it
// into an elongated trail of warm facets that follows the camera.
vec2 turbulence=A.gb-.5+(B.gb-.5)*.54;
float s=wet*wet;
float sparkle=clamp(.44+2.34*detailGrain+2.56*abs(turbulence.x),.11,1.9);
vec3 upward=normalize(vec3(turbulence.x*(.29-.245*s),1.,turbulence.y*(.34-.286*s)));
vec3 wr=reflect(D,upward);
float skyY=max(wr.y,0.);
float trail=pow(max(.0,dot(normalize(wr.xz),normalize(sun.xz))),141.);
float path=trail*(.34+.66*pow(1.-clamp(skyY,0.,1.),2.4));
vec3 sheen=vec3(1.,.57,.224)*path*(.19+1.57*s)*sparkle*(1.-.74*smoothstep(2.,10.,p.z));
sheen+=vec3(.153,.172,.199)*(.27+2.18*A.r)*edge41*(1.-wet)*(.52+.5*nn.z);
// Reflect the fire centres through the floor plane. Stretch the microfacet
// lobes along the view ray, preserving gaps between the large stones.
vec2 along=normalize(D.xz+vec2(.0001));
vec2 across=vec2(-along.y,along.x);
float chip=clamp(.59+2.29*detailGrain+1.35*abs(turbulence.y),.16,1.23);
for(int j=0;j<3;j++){
 vec3 lamp=vec3(sign(p.x)*2.52,2.013,-.65+float(j)*5.);
 vec2 foot=mix(cameraPosition.xz,lamp.xz,cameraPosition.y/(lamp.y+cameraPosition.y));
 vec2 uvLight=p.xz-foot;
 float side=dot(uvLight,across)+.24*turbulence.x;
 float reach=dot(uvLight,along)+.32*turbulence.y;
 float spread=.068+.019*length(lamp.xz-cameraPosition.xz);
 float streak=exp(-side*side/(spread*spread)-reach*reach*.54);
 float centre=exp(-side*side*76.-reach*reach*3.51);
 float flash=.92+.11*sin(time*6.7+8.4*float(j)+p.x*.64);
 sheen+=vec3(1.62,.413,.067)*flash*(.21+.93*wet)*chip*(streak+1.25*centre);
}
vec2 windowFoot=mix(cameraPosition.xz,vec2(0.,15.13),cameraPosition.y/(5.84+cameraPosition.y));
vec2 gap=p.xz-windowFoot;
sheen+=vec3(.94,.437,.186)*exp(-1.69*gap.x*gap.x-.32*gap.y*gap.y)*chip*wet;
col+=sheen*(1.-moss)*occ*(1.-broken);
}
if(ground&&withKnight>.5&&length(bodyPos.xz-p.xz)<4.25)col*=shadowAt();
}else if(k< -10.)col=glass(p,k);else if(k<0.)col=vec3(2.4,.72,.17)*(-k);
else col+=vec3(.24,.12,.052)*max(dot(norm,sun),0.)*k;
// Parallax city and haze. Sculpted bands of stone remain visible between banks of light.
if(art>.5&&dist>22.&&k>0.&&dist<272.){
 float y=p.y,x=abs(norm.z)>.58?p.x:p.z;
 vec2 uv=vec2(x*.88,y*.423);
 float block=n(floor(uv)+.5);
 float arc=fract(uv.y);
 float ax=abs(fract(uv.x)-.5);
 float lintel=arc+.29*ax+.61*ax*ax;
 float opening=(1.-smoothstep(.148,.214,ax))*smoothstep(.16,.22,arc)*(1.-smoothstep(.81,.876,lintel));
 float fascia=1.-smoothstep(.028,.077,abs(lintel-.865));
 float detailMask=smoothstep(.65,.97,1.-abs(norm.y));
 float wall=step(.088,k)*detailMask;
 float shade=.52+.38*n(p.xy*.53)+.23*block;
 float cut=shade*(.74+.53*step(.38,ax)+.12*fascia-.62*opening);
 vec3 slate=mix(vec3(.073,.087,.114),vec3(.146,.127,.115),block);
 float graze=pow(max(0.,dot(norm,normalize(vec3(.7,.37,-.47)))),3.);
 float towerTrim=smoothstep(.94,.994,fract(uv.y*3.6));
 vec3 litCity=slate*(.58+.45*norm.y)+vec3(.536,.247,.082)*graze*(.31+.69*block);
 litCity*=mix(.51+.24*towerTrim,cut,wall)*k;
 litCity*=.47+1.2*fb(p.xy*vec2(1.34,1.76)+p.z*.39);
 litCity+=vec3(1.88,.571,.076)*opening*smoothstep(.777,.866,block)*wall;
 litCity+=vec3(.44,.196,.054)*smoothstep(1.1,1.56,k)*(.44+.65*block);
 col=mix(col,litCity,smoothstep(22.,32.,dist));
}
float haze=max(0.,dist-4.)*(.00072+.00041*fx);
if(dist>23.){
 float structure=fb(p.xz*.04+time*.009);
 float nearMist=1.-smoothstep(-7.,4.,p.y+2.42*structure);
 haze+=smoothstep(24.,93.,dist)*(.059+.49*nearMist)*(.25+1.09*structure);
 haze+=smoothstep(76.,216.,dist)*.16;
}
haze+=smoothstep(194.,397.,dist)*1.86;
vec3 fogColour=mix(vec3(.32,.363,.45),vec3(1.09,.566,.277),exp(-3.14*a));
col=mix(col,fogColour,1.-exp(-haze));
col+=vec3(1.,.47,.18)*exp(-8.*a)*(.26*(1.-exp(-dist*.046))+.016)*fx;
if(vol>.5){
 float facing=max(dot(D,sun),0.);
 float valley=smoothstep(30.,107.,dist);
 float ang=atan(D.x-sun.x,.045+sun.y-D.y);
 float ray=fb(vec2(ang*5.8+time*.012,5.5));
 float beams=smoothstep(.317,.799,ray)*pow(facing,16.)*smoothstep(.018,.205,sun.y-D.y);
 float band=exp(-abs(p.y+6.5+5.*sin(p.x*.093+p.z*.023+time*.053))*.143);
 float drift=fb(p.xz*.055+time*.014);
 col=mix(col,vec3(.79,.801,.855),valley*band*smoothstep(.35,.81,drift)*.347);
 col+=vec3(1.,.55,.234)*valley*(beams*.76+.23*exp(-9.*a));
 col+=texture2D(lightField,gl_FragCoord.xy/screen).rgb;
}
gl_FragColor=grade(col);}
`})
// Pointed arches built from voussoirs
function arch(x,y,z,r,width,depth,k,steps=18){
for(let s of [-1,1])for(let i=0;i<steps;i++){
let pt=(j,w,d)=>{let a=j/steps*PI/3;return v(x+s*((2*r+w)*cos(a)-r),y+(2*r+w)*sin(a),z+d)}
let a=i+.009,b=i+.991,l=depth/2,c=k*(.78+.3*rand())
for(let f of [-l,l])quad(pt(a,0,f),pt(b,0,f),pt(b,width,f),pt(a,width,f),c)
for(let w of [0,width])quad(pt(a,w,l),pt(b,w,l),pt(b,w,-l),pt(a,w,-l),c)
}}
function tower(x,y,z,w,h,detail=0){
let roof=w*(1.1+rand()*1.9),base=y-h
solid(x,base,z,w,h,w,.83)
for(let a of [0,.12,.45])solid(x,y-a*h,z,w*1.13,w*.09,w*1.13,1)
solid(x,y,z,w*1.15,roof,w*1.15,.45,.018,8)
solid(x,y+roof,z,w*.035,w*.54,w*.035,.5,.01)
if(!detail)return
for(let s of [-1,1]){
for(let b of [-1,1]){
let X=x+s*w*.485,Z=z+b*w*.485
solid(X,base,Z,w*.21,h+w*.39,w*.21,.72,1,6)
solid(X,y+w*.36,Z,w*.25,w*.84,w*.25,.62,.02,6)}
for(let j=0;j<3;j++){
let X=x+s*w*(.075+.123*j)
solid(X,y-w*.89,z+w*.505,w*.078,w*.65,w*.026,rand()<.27?-.41:.09)
solid(X,y-w*.24,z+w*.505,w*.078,w*.135,w*.025,.11,.01)
}}
if(detail==2){
for(let i=-2;i<=2;i++){
let X=x+i*w*.179
solid(X,y-w*2.9,z+w*.506,w*.096,w*1.58,w*.036,.12)
solid(X,y-w*1.32,z+w*.506,w*.096,w*.24,w*.036,.12,.01)
solid(X+w*.079,y-w*3.12,z+w*.523,w*.032,w*2.08,w*.084,1.25)}
for(let i=0;i<3;i++)solid(x,y-w*(.93+i*.067),z,w*1.15,w*.032,w*1.15,1.3)
}
if(detail==2)for(let j=1;j<=5;j++)solid(x,y+roof*j/6,z,w*1.22*(1-j/6),w*.047,w*1.22*(1-j/6),.85,1,8)
}
for(let j=0;j<3;j++){
let last
for(let i=0;i<=2400;i++){
let a=PI*i/1200,rad=290+105*j,H=6+sin(7*a+j)*21+sin(19*a)*16+sin(43*a)*7+sin(120*a)*3+sin(230*a)*1.8+rand()*4+j*20
let b=v(rad*cos(a),H,rad*sin(a))
if(last)quad(last,b,v(b.x,-140,b.z),v(last.x,-140,last.z),.7)
last=b}}
seed=3137;for(let i=0;i<750;i++){
let x=rand()*430-215,z=-35-rand()*230,y=-49+rand()*29+sin(x*.072)*10+sin(z*.11)*8
if(Math.abs(x)<23&&z>-74)y-=22
let w=2+rand()*6
if(rand()<.16)tower(x,y+rand()*15,z,w*.62,65)
else {solid(x,y-65,z,w,65,w,.85);solid(x,y,z,w,4,w,.45,.05)}
}
for(let [x,z,w,y] of [[-25,-119,52,6],[-92,-91,34,22],[93,-121,38,9],[12,-198,28,7],[-57,-47,18,4],[50,-55,13,3]]){
for(let i=0;i<41;i++){
let a=rand()*PI*2,d=rand()*w*.55,H=y-d*.33-rand()*9
solid(x+cos(a)*d,-86,z+sin(a)*d,w*.35,86+H,w*.32,.51,.5,6,rand())}
for(let i=0;i<29;i++){
let dx=(rand()-.5)*w,dz=(rand()-.5)*w*.53
tower(x+dx,y+(1-Math.abs(dx)*1.7/w)*w*(.16+rand()*.58)-Math.abs(dz)*.8,z+dz,1.5+rand()*w*.093,65,1)}
tower(x,y+w*.74,z,w*.164,70,2)
}
for(let [base,z,top] of [[-115,-83,4],[-34,-67,-14],[8,-134,1]]){
for(let i=0;i<6;i++){
let x=base+i*16
solid(x,top-67,z,3,54,5,.67)
arch(x+8,top-13,z,6.5,1.8,4,.84,9)
solid(x+8,top-3,z,16,3,5,.7)
solid(x+8,top,z,16,.39,5.6,1)
tower(x,top+2,z,2,16)
}}
for(let [X,Y,Z,W] of [[-25,18,-96,10],[47,12,-57,6],[-55,11,-49,6]]){
solid(X,Y-47,Z,W*1.34,47,W*.64,.56)
for(let j=-3;j<=3;j++){
solid(X+j*W*.165,Y-3.55*W,Z+W*.326,.074*W,2.35*W,.02*W,.09)
solid(X+j*W*.165,Y-1.2*W,Z+W*.326,.074*W,.112*W,.02*W,.09,.01)
solid(X+j*W*.165+.076*W,Y-3.55*W,Z+W*.328,.022*W,2.44*W,.05*W,1.5)
}
for(let d of [0,.1,1.,1.04])solid(X,Y-W*d,Z,W*1.397,W*.032,W*.717,1.4)
solid(X,Y,Z,W*1.44,W*.92,W*.74,.34,.02)
rose(X,Y-W*.55,Z+W*.33,W*.415)
for(let j of [-1,1]){
let x=X+j*W*.746
solid(x,Y-50,Z,W*.32,50+W*.41,W*.84,.81)
solid(x,Y+W*.41,Z,W*.39,W*1.09,W*.83,.39,.01)
for(let t=0;t<4;t++)solid(x,Y-W*t*.61,Z,W*.39,.38,W*.92,1.31)
for(let i=0;i<3;i++){
let bx=X+j*W*(.89+i*.32),h=Y-W*(1+i*.46)
solid(bx,Y-48,Z,W*.1,48+h-Y,W*.15,.67)
solid(bx,h,Z,W*.12,.47*W,W*.19,.48,.01)
arch(bx-j*.16*W,h-.29*W,Z,W*.133,W*.039,W*.14,.73,6)
}}}
for(let s of [-1,1]){tower(31*s,5,-37,5,70,2);tower(23*s,-4,-48,3.2,70,1)}
flush()
// Secondary skyline. Preserve a gap around the sun and vary roof pitch and ridge length.
const storeSeed=seed;seed=81390
function house(x,y,z,w,h){
let d=w*(.55+rand()*.6),m=.38+rand()*.57
solid(x,y-h,z,w,h,d,m)
solid(x,y,z,w*1.07,.17,d*1.13,1.24)
let a=v(x-w*.55,y,z+d*.56),b=v(x+w*.55,y,z+d*.56),c=v(x+w*.55,y,z-d*.56),e=v(x-w*.55,y,z-d*.56)
let ry=y+w*(.39+rand()*.5),l=v(x-w*.46,ry,z),r=v(x+w*.46,ry,z)
quad(a,b,r,l,.29);quad(l,r,c,e,.35);tri(l,e,a,.42);tri(b,c,r,.42)
solid(x+w*.31,ry-.87,z,.29,1.38,.36,.7)
for(let j=-1;j<=1;j++){
let k=rand()<.21?-.17:.055
solid(x+w*.26*j,y-w*.57,z+d*.51,w*.088,w*.32,.08,k)
}}
for(let [cx,cz,span,y,levels] of [[-52,-77,41,-1,3],[-6,-109,31,2,2],[66,-98,59,-3,3],[-90,-149,57,16,2],[92,-161,69,19,2],[13,-175,38,9,2]]){
for(let row=0;row<levels;row++){
for(let u=-span/2;u<span/2;){
let w=2.1+rand()*3.6,x=cx+u,z=cz+row*5+rand()*2
let top=y+rand()*6.4-row*4.4+Math.sin(x*.26)*2.15-(cx===66?Math.max(0,53-x)*1.15:0)
house(x,top,z,w,36)
if(rand()<.15)tower(x,top+5+rand()*6,z-2,w*.54,25)
u+=w*.94
}}}
// Stone bridge balustrades, piers and miniature pointed arcades
for(let [base,z,top] of [[-115,-83,4],[-34,-67,-14],[8,-134,1]]){
for(let j=0;j<6;j++){
let x=base+j*16
solid(x+8,top+.99,z+2.23,16,.16,.26,1.1)
solid(x+8,top-2.04,z+2.51,16,.23,.47,.96)
for(let i=1;i<16;i++)solid(x+i,top+.35,z+2.23,.17,.67,.24,.61)
for(let i=0;i<8;i++){
solid(x+2*i,top-1.83,z+2.55,.23,1.91,.29,.87)
solid(x+2*i+1,top-1.76,z+2.535,1.12,1.23,.087,.065)}
for(let s of [-1,1]){
solid(x+s*1.19,top-38,z+2.62,.71,36.9,.98,.56)
solid(x+s*1.19,top-1.12,z+2.62,.85,2.89,1.03,.7,.04)
}}}
// Paired pinnacle clusters, open tracery and gold-lit lancets around the rose windows.
for(let [X,Y,Z,W] of [[-25,18,-96,10],[47,12,-57,6],[-55,11,-49,6]]){
for(let s of [-1,1]){
for(let i of [.61,.86]){
let x=X+s*i*W,z=Z+.45*W
solid(x,Y-30,z,.076*W,30+.72*W,.1*W,.84)
solid(x,Y+.72*W,z,.096*W,.43*W,.12*W,.47,.018,6)
for(let q=0;q<7;q++)solid(x,Y+(.66-q*.27)*W,z,.103*W,.019*W,.127*W,1.38)}
for(let i=0;i<4;i++){
let x=X+s*W*(.522+.068*i),z=Z+W*.47
solid(x,Y-W*.99,z,W*.038,W*.81,.12,i==2?-.21:.08)
solid(x,Y-W*.18,z,W*.038,W*.11,.12,.14,.04)}
if(s===1)for(let j=0;j<3;j++)arch(X,Y-W*.58,Z+W*(.362+j*.009),W*(.44+j*.035),.024*W,.04*W,.7+.3*j,12)
}
for(let i=-2;i<=2;i++)solid(X+i*W*.094,Y+.083*W,Z+W*.35,W*.041,W*(.57-.14*Math.abs(i)),.09,.093)
}
buildCity({solid,tri,quad,v,arch,rod,house,rand})
seed=storeSeed
const extras=flush()
// Broken corners and two rings of hand-cut bevels. Isolate the floor seed.
function slab(x,z,h,k){
let saved=seed;seed=(x*78643+z*911+469439)|0
let ring=[]
for(let i=0;i<4;i++){
let a=PI*.5*i,c=cos(a),s=sin(a)
let cut=.018+.11*rand()**2
for(let [u,w] of [[-.495+cut,.496],[-.24,.495-rand()*.012],[.1,.497-rand()*.012],[.492-cut,.495]]){
let dx=u*c+w*s,dz=w*c-u*s
ring.push([v(x+dx,-.066,z+dz),v(x+dx,h-.016-rand()*.021,z+dz),v(x+dx*.964,h,z+dz*.964)])}}
for(let i=0;i<ring.length;i++){
let a=ring[i],b=ring[(i+1)%ring.length]
quad(a[0],a[1],b[1],b[0],k*.61)
quad(a[1],a[2],b[2],b[1],k*1.15)
tri(v(x,h,z),b[2],a[2],k)}
seed=saved}
for(let i=-14;i<=16;i++)for(let j=-7;j<7;j++){
let x=j+.5+(i%2)*.35
slab(x,i,-.02+rand()*.017,.68+.37*rand())}
solid(0,-1,1,14,.94,32,.35)
for(let z=0;z<=15;z+=5){
for(let s of [-1,1]){
let x=s*3.63
for(let i=0;i<16;i++)solid(x,i*.54,z,1.24,.537,1.24,.77+rand()*.21,1,8)
for(let i=0;i<8;i++)solid(x+.61*cos(i*PI/4),0,z+.61*sin(i*PI/4),.28,5.1,.28,.84,1,8)
for(let [y,w,h,t] of [[0,2,.32,1],[.32,1.94,.29,.83],[.61,1.74,.12,1],[.74,1.57,.15,.88],[4.26,1.58,.13,1],[4.4,1.52,.34,1.32],[4.74,2,.17,1],[4.93,1.92,.08,1]])solid(x,y,z,w,h,w,.94,t,8)
if(z<15){
solid(s*4.85,0,z+2.5,1,11,5,.68)
for(let j=0;j<4;j++)solid(s*4.25,.15,z+.78+j*1.15,.3,6,.22,.84)

}
if(z===5||z===10){
for(let j=0;j<27;j++){
let X=s*(2.1+j*.034),b=3.05+.67*Math.abs(j-13)/13+.21*Math.sin(j*437.)+.08*Math.cos(j*52),Z=z+.96+.055*cos(j*.47)
let edge=X+s*.034,endZ=z+.96+.055*cos((j+1)*.47)
for(let q=0;q<12;q++){
 let y=b+(4.7-b)*q/12,top=b+(4.7-b)*(q+1)/12
 quad(v(X,y,Z),v(edge,y,endZ),v(edge,top,endZ),v(X,top,Z),3)
}
}}
if(z===0||z===5){
for(let j=0;j<21;j++){
let X=s*(4.23+j*.076),b=2.2+rand()*.31+.4*cos(j*.3)
solid(X,b,z-.88,.08,8-b,.06,3)
solid(X,3.1,z-.92,.08,.043,.03,1.7)
}}
}
for(let [r,w,d,k] of [[2.86,.19,1.6,1],[3.05,.32,1.38,.72],[3.37,.13,1.63,1.15],[3.5,.56,1.05,.69]])arch(0,4.9,z,r,w,d,k)
}
// Radial traceries and rear lancets
function rose(x,y,z,r){
for(let i=0;i<72;i++){
let a=i*PI/36,b=(i+1)*PI/36
let pt=(a,d,f)=>v(x+cos(a)*r*d,y+sin(a)*r*d,z+f)
tri(pt(a,0,0),pt(a,1,0),pt(b,1,0),.12)
for(let [lo,hi] of [[.09,.15],[.34,.39],[.91,.95],[1,1.09]])
quad(pt(a,lo,.04),pt(a,hi,.04),pt(b,hi,.04),pt(b,lo,.04),1.3)
if(i%6===0){
quad(pt(a-.042,.14,.05),pt(a-.02,.92,.05),pt(a+.02,.92,.05),pt(a+.042,.14,.05),1.36)
for(let j of [-1,1])tri(pt(a+j*.044,.4,.025),pt(a+j*.15,.82,.025),pt(a+j*.216,.56,.025),-.47)
}
}}
rose(0,5.84,15.28,1.77)
for(let s of [-1,1])for(let i=0;i<3;i++){
let X=s*(.34+i*.65)
solid(X,0,15.32,.54,2.54,.16,.23)
arch(X,2.52,15.21,.27,.066,.18,1.1,7)
solid(X+.31*s,0,15.21,.11,2.58,.18,1.2)
}
solid(0,10,7.87,10,1,15.26,.49);solid(0,0,16,11,11,1,.65)
for(let s of [-1,1]){
for(let i=0;i<7;i++){
let z=-2*i-1.3
solid(6*s,0,z,.8,.54,2,.72);solid(6*s,.54,z,.94,.15,2,.98)
if(i%3==0)tower(6*s,1.45,z,.81,1.5,1)}
tower(s*6,6,-1,2,7,1)}
for(let j=-6;j<=6;j++){
solid(j,0,-14,.99,.55,.7,.71);solid(j,.55,-14,.99,.14,.82,.95)
if(j%3==0){solid(j,0,-14,.83,1,.83,.66);solid(j,1,-14,.95,.17,.95,.99)}}
for(let i=0;i<410;i++){
let x=(rand()<.5?-1:1)*(2.35+rand()*3.3),z=rand()*28-14,w=rand()**3*.42+.034
solid(x,-.04,z,w,w*.65,w*.71,.44+rand()*.42,.68,5,rand()*6)}
// Terrace coping and creeping ivy
let near=flush()
// The nave is built in metres. Separate batches allow matched viewpoints with and without the new fabric.
const naveSeed=seed
function rod(a,b,r,k,sides=7,tip=r){
 const dir=b.clone().sub(a).normalize(),u=v(0,1,0)
 if(Math.abs(dir.y)>.95)u.set(0,0,1)
 u.cross(dir).normalize()
 let w=dir.clone().cross(u)
 const ring=(i,x,h)=>x.clone().addScaledVector(u,cos(i*2*PI/sides)*h).addScaledVector(w,sin(i*2*PI/sides)*h)
 for(let i=0;i<sides;i++)quad(ring(i,a,r),ring(i+1,a,r),ring(i+1,b,tip),ring(i,b,tip),k)
}
function rim(x,y,z,rad,r,k,count=56){
 const point=i=>v(x+cos(i*PI*2/count)*rad,y+sin(i*PI*2/count)*rad,z)
 for(let i=0;i<count;i++)rod(point(i),point(i+1),r,k,6)
}
function disc(x,y,z,r,k){
 const point=i=>v(x+r*cos(i*PI/48),y+r*sin(i*PI/48),z)
 for(let i=0;i<96;i++)tri(v(x,y,z),point(i+1),point(i),k)
}
// Glazing, stone archivolts and gilded spokes on the choir screen
disc(0,5.84,15.17,1.796,-12)
for(let [r,z,w,k] of [[1.81,15.15,.104,1.16],[1.98,15.22,.085,.65],[1.69,15.094,.035,8],[.36,15.11,.043,8],[.79,15.113,.039,.34]])
 rim(0,5.84,z,r,w,k)
for(let i=0;i<12;i++){
 let a=i*PI/6
 rod(v(.36*cos(a),5.84+.36*sin(a),15.11),v(1.7*cos(a),5.84+1.7*sin(a),15.11),.036,.31)
 let b=a+PI/12
 rim(1.32*cos(b),5.84+1.32*sin(b),15.12,.302,.023,.46,20)
}
for(let j=-2;j<=2;j++)solid(0,3.31+j*.099,15.255,5.98,.094,.36+.06*cos(j*PI),j===0?8:.93)
for(let i=0;i<14;i++){
 let x=(i-6.5)*.283
 solid(x,0,15.078,.278,2.97,.114,9)
 for(let y of [.35,1.53,2.51])solid(x,y,14.994,.28,.084,.066,.26)
}
for(let s of [-1,1]){
 solid(s*2.14,0,15.07,.31,3.25,.52,1.14,1,8)
 for(let y of [.13,.42,2.78,2.98])solid(s*2.14,y,15.07,.41,.129,.59,8,1,8)
 rim(s*.28,1.4,14.905,.129,.021,8,18)
 solid(s*.28,1.5,14.951,.1,.15,.109,8)
}
// Split timber door, iron strapwork and trefoil ends
for(let s of [-1,1]){
 solid(.049*s,0,14.994,.08,3,.07,.218)
 for(let h of [.39,1.57,2.55]){
  for(let i=0;i<7;i++){
   let X=(.148+.28*i)*s
   solid(X,h,14.938,.038,.036,.048,8,.61,6)
  }
  for(let d of [-1,1]){
   let a=v(s*1.96,h,14.946)
   for(let j=1;j<=19;j++){
    let phi=j*.232
    let b=v(s*(1.96-.049*j-.104*sin(phi)),h+d*(.123*(1.-cos(phi))+.012*j),14.949)
    rod(a,b,.034,.218,5);a=b
   }
   rim(a.x,a.y,14.94,.064,.017,8,12)
  }
 }
 for(let h of [1.34,1.46,1.58])solid(s*.288,h,14.958,.194,.13,.029,.28,1,4)
 for(let h of [.78,2.16])for(let i=0;i<2;i++){
  let at=(q)=>v(s*(1.05+(.38+i*.04)*cos(q)),h+(.49+i*.04)*sin(q),14.986)
  for(let j=0;j<4;j++)rod(at(j*PI/2),at((j+1)*PI/2),.024,i===0?.22:8,5)
  if(i===0)rim(s*1.05,h,14.973,.19,.028,.21,20)
 }
}

// A fitted barrel shell with paired diagonal ribs and pendants.
for(let s of [-1,1]){
 const arc=(j,z)=>{let a=j*PI/72;return v(s*(5.96*cos(a)-2.98),4.9+5.96*sin(a),z)}
 for(let j=0;j<24;j++)quad(arc(j,0),arc(j+1,0),arc(j+1,15.35),arc(j,15.35),.51+.081*cos(j*2))
 for(let i=0;i<3;i++)for(let d of [-1,1]){
  let pt=j=>{let a=j*PI/72;return v(s*(5.89*cos(a)-2.945),4.9+5.89*sin(a),5*i+2.5+d*(2.5-j/24*2.5))}
  for(let j=0;j<24;j++)rod(pt(j),pt(j+1),.097,.85,8)
 }
}
for(let z of [2.5,7.5,12.5]){
 solid(0,9.65,z,.32,.36,.32,.71,3.18,12)
 solid(0,9.87,z,1.06,.1,1.06,8,1,12)
 rod(v(0,9.75,z),v(0,7.58,z),.023,8)
 for(let i=0;i<8;i++){
  let a=i*PI/4,pt=v(.53*cos(a),7.66,z+.53*sin(a))
  rod(v(0,8.64,z),pt,.013,8,4)
  solid(pt.x,7.55,pt.z,.09,.24,.09,.75,1,6)
  solid(pt.x,7.79,pt.z,.068,.153,.068,-1.4,.04,5)
 }
 for(let [y,w,h,k,t] of [[7.48,.34,.27,.34,1.47],[7.69,.55,.12,8,.73],[7.08,.082,.42,8,4],[7.558,1.14,.072,8,1]]){
  if(w>1)for(let i=0;i<8;i++){let pt=j=>v(.536*cos(j*PI/4),y,z+.536*sin(j*PI/4));rod(pt(i),pt(i+1),.051,8)}
  else solid(0,y,z,w,h,w,k,t,8)
 }
}
// Recessed pointed lights in each bay. Axis swaps let the same arch builder face into the aisle.
function sideArch(s,x,y,z,r,w,d,k){
 let first=P.length;arch(z,y,x,r,w,d,k,12)
 for(let a of [P,N])for(let i=first;i<a.length;i+=3){let prev=a[i];a[i]=s*a[i+2];a[i+2]=prev}
}
for(let s of [-1,1])for(let z of [2.5,7.5,12.5]){
 for(let [y,w,h,d,k] of [[.12,3.29,.19,.38,.76],[1.03,3.1,.17,.56,1.04],[1.21,3.1,.07,.49,8],[1.31,3.08,.09,.4,.87]])
  solid(4.08*s,y,z,d,h,w,k)
 for(let j of [-1,0,1]){
  let Z=z+j*.77,h=3.85-.47*Math.abs(j)
  for(let i=0;i<15;i++){
   const low=1.4+i/15*(h-.819),high=1.4+(i+1)/15*(h-.819)
   let at=(y,d)=>v(4.026*s,y,Z+d*(y<=h?.327:sqrt(Math.max(0,.654**2-(y-h)**2))-.327))
   quad(at(low,-1),at(high,-1),at(high,1),at(low,1),-11)
  }
  sideArch(s,4.01,h,Z,.325,.067,.15,.92)
  for(let d of [-1,1])solid(4.012*s,1.39,Z+d*.35,.139,h-1.38,.071,.73)
  for(let y=1.95;y<h;y+=.58)solid(4.01*s,y,Z,.058,.031,.648,.19)
 }
 for(let i=0;i<2;i++)sideArch(s,4.02-i*.07,3.01,z,1.2+i*.125,.12,.28,.85)
 for(let d of [-1,1])solid(s*3.97,1.3,z+d*1.29,.3,1.81,.27,1,1,8)
}
// The outer portal, its stepped edges, and a crowned spire
for(let s of [-1,1]){
 solid(s*4.57,0,.05,1.43,11.3,1.09,.84)
 for(let i=0;i<20;i++){
  let x=i*.203,curve=4.9+sqrt(Math.max(0,6.31**2-(3.05+x)**2))
  let high=15.72-x*1.15
  solid(s*(x+.103),curve,-.053,.211,high-curve,.92,.74)
  solid(s*(x+.103),high,-.076,.22,.172,1.31,.92)
 }
 rod(v(0,15.78,-.71),v(s*4.6,10.48,-.71),.145,1.3)
 for(let i=0;i<5;i++)solid(s*(i*.41+.205),10.53,-.605,.13,2.86-i*.524,.24,.87)
 for(let j of [0,1]){
  let x=s*(4.32+.92*j),y=12.46-2.83*j
  solid(x,0,-.38,.82,y,1.32,.88)
  for(let h of [.5,2.2,4.8,y-1.9,y-.47,y])solid(x,h,-.39,1.06,.139,1.49,1)
  solid(x,y,-.42,.97,3.34,1.49,.46,.014,8)
  for(let i of [-1,0,1]){
   solid(x+i*.244,5.22,-1.076,.135,y-5.99,.103,.15)
   solid(x+i*.244,y-.77,-1.076,.135,.215,.103,.15,.014)
  }
 }
 for(let z of [5,10]){
  rod(v(s*3.43,4.74,z+.93),v(s*1.98,4.74,z+.93),.046,8)
  solid(s*2.55,4.64,z+.962,.974,.109,.095,8)
 }
 rod(v(4.2*s,8.13,-.9),v(6.11*s,8.13,-.9),.05,8)
 solid(s*5.02,7.961,-.902,1.64,.207,.12,8)
}
disc(0,11.89,-.804,1.27,-13)
rim(0,11.89,-.839,1.35,.12,1.15)
rim(0,11.89,-.914,1.21,.033,8)
for(let d of [0,1,2])solid(0,15.72+d*.51,-.12,.74-.19*d,.7,.74-.19*d,.86,.68,8)
solid(0,17.16,-.12,.35,1.67,.35,8,.014,8)
// Buttressed transepts frame the outer portal. Keep the silhouette well above the eaves.
for(let s of [-1,1]){
 for(let j=0;j<3;j++){
  let x=s*(7.92+j*4.18),z=3.6+j*2.3,h=9.9-j*1.33
  solid(x,-7,z,4.42,h+7,6.25,.66)
  solid(x,h,z,4.55,3.4,6.47,.36,.016)
  for(let y of [1.4,1.71,h-.45,h-.13])solid(x,y,z,4.55,.173,6.6,1.11)
  for(let a of [-1,0,1]){
   let X=x+1.035*a,zt=z-3.16
   solid(X,2.2,zt,.73,h-4.1,.17,.14)
   solid(X,h-1.9,zt,.73,1.12,.17,.17,.015)
   arch(X,h-1.9,zt,.39,.089,.38,1.2,8)
   for(let e of [-1,1]){
    solid(X+.426*e,1.78,zt,.093,h-3.65,.26,1.06)
    solid(X+.134*e,2.67,zt-.101,.129,h-4.98,.069,(j+a+e)%2===0?-.13:.34)
   }
  }
  tower(x+1.9*s,h+2.41,z-3.41,1.27,16,1)
 }
 for(let dx of [0,.38]){
  let x=s*(5.53+dx)
  solid(x,0,-1.09,.34,9.36,.44,.86,1,8)
  solid(x,9.36,-1.09,.46,1.86,.55,.67,.012,8)
 }
 for(let y of [4.88,5.16,9.79,10.12]){
  solid(s*4.52,y,-1.17,1.74,.142,.66,1.36)
 }
 solid(4.39*s,11.42,-1.14,1.25,.15,.51,1.09)
 solid(4.38*s,12.45,-.56,.7,3.67,.82,.83,1,8)
 solid(4.38*s,16.12,-.56,.89,3.95,1.01,.42,.012,8)
 for(let a of [-1,1]){
  let x=s*4.38+a*.47
  solid(x,11.51,-1.04,.29,3.15,.4,.85,1,8)
  solid(x,14.66,-1.04,.39,2.02,.51,.56,.014,8)
 }
 for(let j=0;j<4;j++)solid(4.38*s,13+.8*j,-.56,.91,.126,1.,1.18,1,8)
 // Adjacent pilasters and carved cornices
 for(let a of [-1,0,1]){
  let x=s*(3.36+.34*a)
  solid(x,4.94,-.703,.257,5.1,.234,.93,1,7)
  solid(x,10.04,-.703,.367,1.73,.32,.86,.03,7)
 }
 for(let j=0;j<3;j++){
  let x=(2.21+.43*j)*s
  solid(x,9.47,-.539,.28,1.71,.25,.19)
  arch(x,11.18,-.559,.14,.045,.22,1.1,6)
 }
}
for(let j=0;j<2;j++)solid(0,10.18+j*.153,-.54,8.64,.15,.39,1.13)
seed=11257;cathedral({v,arch,solid,rod,tri,quad,rim,sideArch,rand})
seed=naveSeed
const nave=flush()

function ivy(X,Y,Z,L,side=1){
let a=v(X,Y,Z)
for(let i=0;i<L;i++){
let b=v(a.x+(rand()-.5)*.12,a.y-.077,a.z+.004)
let off=v(.009,0,0)
quad(a,b,b.clone().add(off),a.clone().add(off),.38)
for(let sign of [-1,1]){
let d=(.044+rand()*.094)*(1-.6*i/L),k=5+rand()**3*.63
let tip=v(a.x+d*sign,a.y-d*(.56+rand()),a.z+d*.57*side)
let mid=a.clone().lerp(tip,.46);mid.z+=d*.39*side
let l=v(mid.x-d*.48,mid.y-sign*d*.38,mid.z-.024)
let r=v(mid.x+d*.48,mid.y+sign*d*.38,mid.z-.024)
tri(a,l,mid,k);tri(a,r,mid,k+.14);tri(mid,l,tip,k+.1);tri(mid,r,tip,k)}
a=b}}
for(let sign of [-1,1]){
for(let z of [0,5,10]){
for(let j=0;j<6;j++)ivy(sign*(2.89+rand()*.56),4.96,z+1.025,5+Math.floor(rand()*31))
for(let j=0;j<4;j++)ivy(sign*(2.67+rand()*.62),.8,z+1.03,5+Math.floor(rand()*6))}
for(let j=0;j<9;j++)ivy(sign*(2.24+rand()*3.4),.73,-13.54,4+Math.floor(rand()*7))
}
// A single density field is shared by all blades of each tuft and the paving.
const herbs=[];const bedData=new Uint8Array(1024*2048)
function plantBed(x,z,h){
let cx=(x+8)*64,cz=(z+16)*64,r=64*(.237+.52*h)
for(let j=Math.floor(cz-r);j<=cz+r;j++)for(let i=Math.floor(cx-r);i<=cx+r;i++){
let dx=(i-cx)/r,dz=(j-cz)/r
let a=Math.max(0,1.-dx*dx-.94*dz*dz+.185*Math.sin(dx*6+cz)*Math.cos(dz*7+cx))
let idx=j*1024+i
bedData[idx]=Math.min(255,bedData[idx]+Math.floor(270*a))
}}
for(let i=0;i<520;i++){
let X=(rand()>.5?1:-1)*(1.32+rand()*4.22),Z=rand()*27-13.5
if(Z>0&&Math.abs(X)>4.3)continue
let H=.05+rand()**2*.41;plantBed(X+.09,Z+.08,H);herbs.push([X+.09,Z+.08,H])
for(let j=0;j<12;j++){
let root=v(X+rand()*.18,-.03,Z+rand()*.16),a=rand()*PI*2
let h=H*(.46+rand()*.63),w=.006+rand()*.014
let tip=root.clone().add(v(h*cos(a)*.72,h,h*sin(a)*.72))
let m=root.clone().lerp(tip,.45);m.y+=.122*h
let l=v(w*sin(a),0,-w*cos(a)),k=5+rand()**2
quad(root.clone().sub(l),root.clone().add(l),m.clone().add(l),m.clone().sub(l),k)
tri(m.clone().add(l),m.clone().sub(l),tip,k+.13)
}}
let bedTex=new T.DataTexture(bedData,1024,2048,T.RedFormat)
bedTex.magFilter=bedTex.minFilter=T.LinearFilter;bedTex.needsUpdate=true;U.roots.value=bedTex
let plants=flush()
// Short leaves extend across the moss line and hide the cut ends of the taller blades.
const plantSeed=seed
for(let [x,z,h] of herbs){
for(let j=0;j<13;j++){
let a=rand()*PI*2,scale=.65+rand()*.6,d=(.09+h*.24)*scale
let start=v(x+.12*(rand()-.5),-.022,z+.12*(rand()-.5))
let end=start.clone().add(v(d*cos(a),.028+rand()*.065,d*sin(a)))
let mid=start.clone().lerp(end,.54);mid.y+=.031*scale
let w=v(-sin(a)*.024*scale,-.013,cos(a)*.024*scale)
let l=mid.clone().add(w),r=mid.clone().sub(w);r.y-=.027
let k=5+rand()*.36
tri(start,l,mid,k);tri(start,mid,r,k+.1);tri(mid,l,end,k);tri(mid,end,r,k+.12)
}}
// Terra-cotta leaves, speedwell flowers, chips of shale. Leaf heights are
// relative to the tufts already placed into the ground occlusion field.
for(let [x,z,h] of herbs){
 if(h>.187&&rand()<.51){
  for(let j=0;j<7;j++){
   let u=x+.45*(rand()-.5),w=z+.41*(rand()-.5),d=.055+rand()*.113
   let tip=v(u+.034,d,w)
   tri(v(u,-.015,w),v(u+.006,-.014,w),tip,5.63)
   for(let k=0;k<4;k++){
    let a=k*1.57+u,r=.012+rand()*.012
    let end=tip.clone().add(v(r*cos(a),r*.56,r*sin(a)))
    let e=v(.011*sin(a),.002,-.011*cos(a))
    tri(tip,end.clone().sub(e),end.clone().add(e),13)
   }
  }
 }
 for(let j=0;j<7;j++){
  let u=x+.86*(rand()-.5),w=z+.76*(rand()-.5),a=rand()*PI*2
  let r=.021+.048*rand(),A=v(u,.0,w),B=v(u+r*cos(a),.016,w+r*sin(a)),E=v(.41*r*sin(a),-.011,-.41*r*cos(a))
  let mid=A.clone().lerp(B,.6);mid.y=.012+rand()*.012
  quad(A,mid.clone().add(E),B,mid.clone().sub(E),rand()<.38?12:5.7)
 }
}
for(let s of [-1,1])for(let i=0;i<600;i++){
 let x=(1.44+rand()*3.7)*s,z=rand()*26-13.4,w=.018+rand()**3*.115
 let a=v(x,-.016,z),b=v(x+w*.91,-.011,z+w*.63),c=v(x-w*.66,-.013,z+.46*w),tip=v(x+w*.36,w*rand()*.61,z+w*.46)
 tri(a,tip,b,1.09);tri(b,c,tip,.39);tri(c,tip,a,.84)
}
for(let sign of [-1,1])for(let j=0;j<15;j++){
 const X=sign*(2.48+rand()*2.98),h=Math.abs(X)<3.41?1.19:.718
 let x=X
 for(let i=0;i<8;i++){
  let y=h-i*.072+.07*rand(),z=-13.468+rand()*.045
  const start=v(x,y,z)
  x+=(rand()-.5)*.154
  for(let j=0;j<2;j++){
   let a=(.49+1.17*rand())*(j?1:-1),d=.027+.087*rand()
   let e=v(x+d*sin(a),y-d*.9,z+.084)
   let l=v(d*.34,d*.27*sin(a),-.012)
   let p=start.clone().lerp(e,.48);p.z+=.035
   let mat=rand()<.44?12:5.24+rand()*.66
   for(let m of [-1,1]){
    let t=p.clone().addScaledVector(l,m)
    tri(p,t,e,mat);tri(start,p,t,mat)
   }
  }
 }
}

seed=plantSeed
const groundLeaves=flush()
let lamp=new T.OrthographicCamera(-23,23,23,-23,1,126)
lamp.position.copy(sun).multiplyScalar(60);lamp.lookAt(0,0,0);lamp.updateMatrixWorld()
U.lightVP.value.multiplyMatrices(lamp.projectionMatrix,lamp.matrixWorldInverse)
let rt=new T.WebGLRenderTarget(2048,2048);rt.depthTexture=new T.DepthTexture(2048,2048)
let cast=new T.Scene();const shadowNave=nave.clone();cast.add(shadowNave,near.clone());cast.overrideMaterial=new T.MeshBasicMaterial({side:T.DoubleSide})
function bakeDepth(){shadowNave.visible=nave.visible;R.setRenderTarget(rt);R.render(cast,lamp);R.setRenderTarget(null)}
bakeDepth();U.depthMap.value=rt.depthTexture
let flames=[]
for(let s of [-1,1])for(let z of [0,5,10]){
let m=new T.Mesh(new T.PlaneGeometry(3.5,3.5),new T.ShaderMaterial({uniforms:{...U,phase:{value:z*1.81+s*7.11}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:`varying vec2 a;void main(){a=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:common+`
varying vec2 a;uniform float phase;
void main(){
 if(detail<.5){vec2 q=a;q.x+=.045*(n(vec2(q.y*13.-time*3.,time))-.5);float r=length(q*vec2(2.15,1.));float f=1.-smoothstep(.023,.103,r+.067*n(q*36.-time*4.));gl_FragColor=vec4(vec3(1.,.32,.044)*(.53*exp(-12.*length(a))+2.*f)+vec3(.9,.7,.4)*f*f,1.);return;}
 vec2 q=a*3.5;
 float t=time+phase;
 float h=q.y+.168;
 float glow=.321*exp(-6.6*length(q))+.131*exp(-3.7*length(q*vec2(1.,.83)));
 vec3 c=glow*vec3(1.,.285,.038);
 if(abs(q.x)<.44&&h>-.203&&h<.86){
  float bend=.055*sin(4.2*t-9.*h)+.052*sin(6.3*t-6.*h+phase);
  float x=q.x-.075*h-h*bend;
  x+=(fb(vec2(10.*x,6.*h-3.4*t))-.5)*(.088+.19*h);
  vec2 a1=vec2(8.*x,5.*h-4.5*t);
  float flow=.61*n(a1)+.27*n(a1*2.1+phase)+.12*n(a1*4.3);
  float wisps=n(a1*vec2(2.14,1.58)-t);
  float body=0.;
  for(int i=-1;i<=1;i++){
   float j=float(i);
   float line=x-j*(.121-.06*h)+(.38-flow)*(.072+.36*h);
   float rise=mix(.624,.34,abs(j))+.078*sin(t*7.+phase+j*5.);
   float width=.089-.04*abs(j);
   float tongue=1.-h/rise-abs(line)/width+.64*(flow-.5)+.31*(wisps-.5);
   body=max(body,tongue);
  }
  body*=smoothstep(-.168,-.064,h);
  body+=.82*(fb(vec2(x*26.,h*14.-time*7.))-.5)*smoothstep(.0,.17,body);
  c+=vec3(.567,.091,.004)*exp(-12.*abs(body-.08))*step(.01,body);
  c+=vec3(.241,.141,.096)*exp(-2.3*abs(x))*smoothstep(.11,.63,h)*(1.-smoothstep(.55,.85,h))*flow;
  c+=vec3(1.13,.194,.013)*smoothstep(0.,.21,body);
  c+=vec3(1.,.573,.061)*smoothstep(.15,.64,body);
  c+=vec3(.78,.78,.69)*smoothstep(.54,.94,body);
 }
 gl_FragColor=vec4(c,1.);
}
`}))
m.position.set(s*2.52,2.03,z-.65);S.add(m);flames.push(m)}
// Sparks rising over six fire bowls
let sparksGeo=new T.BufferGeometry()
sparksGeo.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:6*64*3},()=>rand()),3))
let sparks=new T.Points(sparksGeo,new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:`
uniform float time;varying float hot;
void main(){
float t=fract(position.y+time*(.39+.29*position.x));
float id=floor(position.z*6.);
vec3 p=vec3((mod(id,2.)*2.-1.)*2.52,1.97,5.*floor(id*.5)-.65);
p.y+=t*(.69+position.x*1.15);
p.x+=sin(41.*position.z+t*7.)*(.08+t*.09)+t*t*.23;
p.z+=cos(134.*position.y+4.*t)*.15;
vec4 q=modelViewMatrix*vec4(p,1.);
gl_Position=projectionMatrix*q;
gl_PointSize=clamp((3.+position.x*6.)/max(.1,-q.z),1.,4.);
hot=(1.-t)*(1.-t)*(.54+.46*sin(t*21.+position.y*34.));}`,
fragmentShader:`varying float hot;void main(){gl_FragColor=vec4(1.,.315,.045,hot*(1.-smoothstep(.13,.52,length(gl_PointCoord-.5))));}`}))
sparks.frustumCulled=false;S.add(sparks)
let motes=new T.BufferGeometry()
motes.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:3200*3},()=>rand()),3))
let ash=new T.Points(motes,new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:`
uniform float time;varying float fade;
void main(){float t=time*.13;vec3 p=position*vec3(23.,12.,35.)-vec3(11.5,0.,18.);
p.x+=sin(t+p.z)*1.1;p.y=mod(p.y-t*.44+.22*sin(t*2.+p.x),12.);
vec4 eye=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*eye;gl_PointSize=clamp(14./max(-eye.z,.2),1.,5.);
fade=smoothstep(0.,2.,-eye.z)*(1.-smoothstep(5.,19.,-eye.z))*(.18+.16*sin(t*7.+p.x*9.));}`,fragmentShader:`
varying float fade;void main(){gl_FragColor=vec4(1.,.68,.31,fade*(1.-smoothstep(.1,.5,length(gl_PointCoord-.5))));}`}))
ash.frustumCulled=false;S.add(ash)
// Render the reflected view with a small independent material to avoid sampling the active attachment.
const MC=C.clone(),mirrorRT=new T.WebGLRenderTarget(640,360),mirrorMat=new T.ShaderMaterial({uniforms:{sun:U.sun,time:U.time,detail:U.detail},vertexShader:mat.vertexShader,side:T.DoubleSide,fragmentShader:`
varying float k;varying vec3 p,N;uniform vec3 sun;
void main(){
if(p.y<.016 && abs(p.z)<18. && abs(p.x)<12.)discard;
vec3 d=normalize(p-cameraPosition);
vec3 c=vec3(.065,.068,.086)*min(1.,k);
if(k<0.)c=vec3(1.,.5,.18);if(k< -10.)c=vec3(.16,.31,.68)*(.55+.29*cos(17.*p.y));
float h=length(p-vec3(sign(p.x)*2.51,2.,clamp(floor((p.z+3.15)/5.)*5.,0.,10.)-.65));
c+=vec3(.41,.094,.02)/(.38+h*h);
float fog=1.-exp(-length(p-cameraPosition)*.0038);
gl_FragColor=vec4(mix(c,vec3(.93,.61,.43),fog),1.);}`})
U.mirror.value=mirrorRT.texture
const hero=createKnight(U)
const bodyShadow=new T.WebGLRenderTarget(512,512)
bodyShadow.depthTexture=new T.DepthTexture(512,512)
const bodyLight=new T.OrthographicCamera(-2.7,2.7,2.7,-2.7,.2,12)
const depthOnly=new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false})
Object.assign(U,{bodyMap:{value:bodyShadow.depthTexture},bodyVP:{value:new T.Matrix4()},bodyPos:{value:v()},soleA:{value:hero.feet[0]},soleB:{value:hero.feet[1]},withKnight:{value:1}})
let exitDetail=false,third=true,facing=0,poseReset=true,cameraArm=3.28,aimHeight=1.24,shoulder=.27,arm=3.28,viewId=7
function characterShadow(){
 if(!U.withKnight.value)return
 let outdoor=1-smoothstep(-1.5,3,z)
 bodyLight.position.set(x+1.42,5.44-outdoor*2.78,z-2.1-outdoor*2.31)
 bodyLight.lookAt(x,.69,z);bodyLight.updateMatrixWorld()
 U.bodyVP.value.multiplyMatrices(bodyLight.projectionMatrix,bodyLight.matrixWorldInverse)
 hero.scene.overrideMaterial=depthOnly
 R.setRenderTarget(bodyShadow);R.render(hero.scene,bodyLight);R.setRenderTarget(null)
 hero.scene.overrideMaterial=null
}
function smoothstep(a,b,t){
 let k=clamp((t-a)/(b-a),0,1);return k*k*(3-2*k)
}
function cameraStyle(){
 exitDetail=false
 $('mode').textContent=third?'一人称へ':'三人称へ'
 $('arm').disabled=!third
 $('arm').value=cameraArm;$('span').value=cameraArm.toFixed(1)+' m'
 U.withKnight.value=third?1:0
 oldMirror=''
}
function swapCamera(){
 third=!third;facing=yaw
 poseReset=true;viewId=third?7:1
 cameraArm=3.28;arm=cameraArm;shoulder=.27;aimHeight=1.24
 if(third)pitch=clamp(pitch,-.42,.11)
 fov(baseAngle());cameraStyle()
}
function setPortrait(i){
 third=true;viewId=i;poseReset=true;inside=true;moving=0
 if(i===7){x=-.24;z=9.92;yaw=0;pitch=-.058;facing=0;cameraArm=3.28;aimHeight=1.27;shoulder=.31;fov(C.aspect<1?68:58)}
 if(i===8){x=-.18;z=4.98;yaw=PI+.58;pitch=.035;facing=0;cameraArm=3.49;aimHeight=1.058;shoulder=0;fov(C.aspect<1?56:42)}
 if(i===9){x=0;z=-5.87;yaw=-.32;pitch=.058;facing=PI+.29;cameraArm=1.49;aimHeight=1.722;shoulder=0;inside=false;fov(C.aspect<1?55:39)}
 if(i===0){x=-.47;z=-8.56;yaw=-.032;pitch=-.016;facing=-.286;cameraArm=3.87;aimHeight=1.318;shoulder=.42;inside=false;fov(C.aspect<1?64:51)}
 arm=cameraArm;cameraStyle()
}
function follow(dt){
 // Orbit about the chest, retract at the parapet, doors and inner columns.
 let h=aimHeight,side=shoulder*min(1,C.aspect),dx=cos(yaw)*side+sin(yaw)*cos(pitch)*cameraArm,dz=-sin(yaw)*side+cos(yaw)*cos(pitch)*cameraArm,dy=-sin(pitch)*cameraArm
 let range=cameraArm
 for(let j=1;j<=64;j++){
  let f=j/64,px=x+dx*f,pz=z+dz*f,py=h+dy*f
  if(pz>14.74||py<.21||pz< -13.53&&py<1.36||abs(px)>5.4&&py<2.61||
     pz> -1.34&&(abs(px)>3.51||abs(px)>2.38&&abs(pz-5*Math.round(pz/5))<1.27)
     ||pz<0&&pz> -2.5&&abs(px)>4.6){range=cameraArm*(j-1)/64;break}
 }
 arm=abs(arm-range)<.002?range:min(range,arm+(range-arm)*(1-exp(-12*dt)))
 let f=arm/cameraArm
 C.position.set(x+dx*f,h+dy*f,z+dz*f)
 C.rotation.set(pitch,yaw,0,'YXZ')
 // The long cloak can reach the lens well before it touches the spine.
 const rear=max(0,cos(yaw-hero.facing)),collapse=.93+rear*(.15+.068*hero.speed)
 U.withKnight.value=arm>collapse?1:0
 if(!U.withKnight.value)C.position.set(x,1.72,z)
}
$('mode').onclick=swapCamera
$('arm').oninput=e=>{cameraArm=+e.target.value;arm=cameraArm;$('span').value=cameraArm.toFixed(1)+' m'}
let strideNoise
function stepSound(run){
 if(!audio||!third||paused)return
 if(!strideNoise){
   strideNoise=ac.createBuffer(1,Math.floor(ac.sampleRate*.2),ac.sampleRate)
   const d=strideNoise.getChannelData(0)
   for(let j=0;j<d.length;j++)d[j]=(rand()-.5)*2
 }
 const start=ac.currentTime
 for(let i=0;i<3;i++){
  const src=ac.createBufferSource(),filter=ac.createBiquadFilter(),g=ac.createGain()
  src.buffer=strideNoise;filter.type=i?'bandpass':'lowpass'
  filter.frequency.value=[238,1680,4470][i]*(.95+rand()*.13);filter.Q.value=i?4.35:1.7
  let t=start+[0,.012,.062][i]
  g.gain.setValueAtTime([.62,.099,.047][i]*(.85+.22*run),t);g.gain.exponentialRampToValueAtTime(.00001,t+.18)
  src.connect(filter).connect(g).connect(master);src.start(t)
 }
}

let oldMirror=''
function reflectScene(){
if(!U.water.value)return
let next=[C.position.x,C.position.z,U.withKnight.value,third?Math.floor(U.time.value*12):0,C.fov,U.detail.value,U.art.value,U.vol.value,x,z,yaw,pitch,C.position.y,C.aspect,quality,U.age.value].join()
if(next===oldMirror)return
oldMirror=next
let f=C.getWorldDirection(v());f.y*=-1
MC.position.copy(C.position);MC.position.y=-C.position.y-.022
MC.lookAt(f.add(MC.position));MC.projectionMatrix.copy(C.projectionMatrix);MC.updateMatrixWorld()
U.mirrorVP.value.multiplyMatrices(MC.projectionMatrix,MC.matrixWorldInverse)
sky.position.copy(MC.position);ash.visible=false
let meshes=S.children.filter(o=>o.material===mat)
for(let o of meshes)o.material=mirrorMat
for(let f of flames)f.quaternion.copy(MC.quaternion)
let enabled=U.vol.value;U.vol.value=0;R.setRenderTarget(mirrorRT);R.render(S,MC);if(U.withKnight.value){R.autoClear=false;R.render(hero.scene,MC);R.autoClear=true}R.setRenderTarget(null);U.vol.value=enabled
for(let o of meshes)o.material=mat
for(let f of flames)f.quaternion.copy(C.quaternion)
sky.position.copy(C.position);ash.visible=true
}
// Only nearby masonry can shorten the first 23 metres of a ray.
// Integrate shaft light at reduced resolution, reconstructing the endpoint from depth.
const depthRT=new T.WebGLRenderTarget(1,1),lightRT=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
depthRT.depthTexture=new T.DepthTexture(1,1)
const lightCamera=new T.OrthographicCamera(-1,1,1,-1,0,1)
const depthScene=new T.Scene(),zMat=new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false})
depthScene.add(new T.Mesh(near.geometry,zMat));const naveDepth=new T.Mesh(nave.geometry,zMat);depthScene.add(naveDepth)
const field=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
uniforms:{depthMap:U.depthMap,noiseMap:U.noiseMap,sun:U.sun,time:U.time,steps:U.steps,lightVP:U.lightVP,vol:U.vol,invP:{value:C.projectionMatrixInverse},camW:{value:C.matrixWorld},sceneZ:{value:depthRT.depthTexture}},
vertexShader:`varying vec2 tc;void main(){tc=uv;gl_Position=vec4(position.xy,0.,1.);}`,
fragmentShader:common.replace("lightVP*vec4(cameraPosition,1.)","lightVP*camW[3]").replace("wp=cameraPosition","wp=camW[3].xyz").replace("vec3 shafts","uniform mat4 invP,camW;vec3 shafts")+`
varying vec2 tc;
uniform sampler2D sceneZ;
void main(){
float z=texture2D(sceneZ,tc).r;
vec4 q=invP*vec4(tc*2.-1.,z*2.-1.,1.);
vec3 d=mat3(camW)*q.xyz;
gl_FragColor=vec4(shafts(normalize(d),length(d)/q.w),1.);}`}))
field.frustumCulled=false
U.lightField.value=lightRT.texture
function scatter(){
if(!U.vol.value)return
R.setRenderTarget(depthRT);R.render(depthScene,C)
R.setRenderTarget(lightRT);R.render(field,lightCamera);R.setRenderTarget(null)
}
let quality=matchMedia('(pointer:coarse)').matches?1:0
function size(){U.steps.value=[20,12,6][quality];let w=innerWidth,h=innerHeight;let prior=C.aspect;C.aspect=w/h;
 if((prior<1)!==(C.aspect<1)){
   const presets={7:[58,68],8:[42,56],9:[39,55],0:[51,64]}
   let pair=third?presets[viewId]:[viewId===6?71:62,80]
   if(pair&&C.fov===pair[+(prior<1)])C.fov=pair[+(C.aspect<1)]
 }
 C.updateProjectionMatrix();$('lens').value=C.fov;$('degree').value=C.fov+'°';R.setPixelRatio(Math.min(devicePixelRatio,Math.sqrt([3600000,1450000,540000][quality]/w/h)));R.setSize(w,h);R.getDrawingBufferSize(U.screen.value);let sc=[.48,.37,.31][quality];for(let rt of [depthRT,lightRT])rt.setSize(Math.ceil(U.screen.value.x*sc),Math.ceil(U.screen.value.y*sc));let width=[720,480,256][quality];mirrorRT.setSize(width,Math.round(width/C.aspect));oldMirror="";$('q').textContent='画質　'+['高','中','低'][quality]}
size();onresize=size;$('q').onclick=()=>{quality=(quality+1)%3;size()}
let x,z,yaw,pitch,moving=0,paused=false,offset=0,held=0
function fov(value){
 C.fov=value;C.updateProjectionMatrix()
 $('lens').value=value;$('degree').value=value+'°';oldMirror=''
}
const baseAngle=()=>C.aspect<1?80:62
function shot(i){
 if(i>=7||i===0&&third){setPortrait(i);return}
 third=false;viewId=i;cameraStyle();poseReset=true
 const poses=[
 [0,-9,0,.084], [0,12.7,0,.061],[-.55,3.08,-.041,.105],
 [.61,7.23,-.85,-.29],[.35,-5.52,-.77,-.737],[0,5.1,PI,.273],[0,-13.14,PI,.462]]
 ;[x,z,yaw,pitch]=poses[i];moving=0;inside=z>0
 fov(i===6?Math.max(71,baseAngle()):baseAngle())
}
function settings(show){$('panel').hidden=!show;$('menu').setAttribute('aria-expanded',String(show))}
const keys=new Set(),hide=()=>{settings(false);document.body.classList.toggle('off')}
$('h').onclick=hide
$('menu').onclick=()=>settings($('panel').hidden)
$('warp').onclick=()=>{shot(z>0?0:third?7:1);settings(false)}
for(let b of document.querySelectorAll('[data-shot]'))b.onclick=()=>{shot(+b.dataset.shot);settings(false)}
$('lens').oninput=e=>fov(+e.target.value)
$('save').onclick=()=>{
 const link=document.createElement('a')
 link.href=R.domElement.toDataURL('image/png')
 link.download='Ashen-Cathedral-'+Date.now()+'.png';link.click()
}
$('freeze').onclick=()=>{
 const now=performance.now()
 if(paused)offset+=now-held
 else held=now
 paused=!paused;$('freeze').textContent=paused?'T　時間再開':'T　時間停止'
}
onkeydown=e=>{
 if(e.target.tagName==='INPUT'&&e.code.startsWith('Arrow'))return
 keys.add(e.code);if(e.repeat)return
 if(e.code==='Escape')settings(false)
 if(e.code==='KeyR')shot(third?7:1)
 if(e.code==='KeyC')swapCamera()
 if(/^Digit[1-9]$/.test(e.code))shot(+e.code.at(-1))
 if(e.code==='KeyJ')toggle('detail')
 if(e.code==='KeyK')toggle('art')
 if(e.code==='KeyF')$('meter').hidden=!$('meter').hidden
 if(e.code==='KeyH')hide()
 if(e.code==='KeyV')shot(0)
 if(e.code==='KeyT')$('freeze').click()
 if(e.code==='KeyL')toggle('vol')
 if(e.code==='KeyP')toggle('water')
 if(e.code==='KeyB')toggle('age')
 if(e.code==='KeyG')U.fx.value=1-U.fx.value
}
onkeyup=e=>keys.delete(e.code)
let ax=0,az=0,dash=false,look,stick,lx,ly
onblur=()=>{keys.clear();ax=az=0;dash=false;stick=look=null;pad.firstChild.style.transform=''}
const pad=$('pad')
if(matchMedia('(pointer:coarse)').matches)$('help').textContent='左パッド　移動・外側で走る　　スワイプ　視点'
onpointerdown=e=>{if(pad.contains(e.target)){stick=e.pointerId;pad.setPointerCapture(stick)}else if(e.target===R.domElement){settings(false);look=e.pointerId;lx=e.clientX;ly=e.clientY;R.domElement.setPointerCapture(look)}}
const clamp=(a,l,h)=>Math.max(l,Math.min(h,a))
onpointermove=e=>{if(e.pointerId===look){yaw-=(e.clientX-lx)*.004;pitch=clamp(pitch-(e.clientY-ly)*.004,-1.35,1.4);lx=e.clientX;ly=e.clientY}
if(e.pointerId===stick){let b=pad.getBoundingClientRect();let dx=e.clientX-b.left-b.width/2,dy=e.clientY-b.top-b.height/2,len=Math.hypot(dx,dy)
 dash=len>(dash?36:43);let factor=len<4?0:1/Math.max(len,31)
 ax=dx*factor;az=dy*factor;pad.firstChild.style.transform='translate('+ax*31+'px,'+az*31+'px)'}}
onpointercancel=onpointerup=e=>{if(e.pointerId===look)look=null;if(e.pointerId===stick){stick=null;ax=az=0;dash=false;pad.firstChild.style.transform=''}}
// A bell with inharmonic partials at the threshold
let ac,master,inside=true,audio=false
function bell(){
if(!audio)return
for(let [ratio,gain] of [[.5,.11],[1,.116],[1.19,.042],[1.51,.034],[2.01,.038],[2.7,.015],[3.91,.009],[5.43,.004]]){
let o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime
o.frequency.value=146.8*ratio;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(gain,t+.024);g.gain.exponentialRampToValueAtTime(.0001,t+10/Math.sqrt(ratio))
o.connect(g).connect(master);o.start();o.stop(t+15)}}
$('sound').onclick=()=>{
if(!ac){ac=new AudioContext();master=ac.createGain();master.gain.value=0;master.connect(ac.destination)
let data=ac.createBuffer(1,ac.sampleRate*6,ac.sampleRate),samples=data.getChannelData(0)
for(let i=0;i<samples.length;i++)samples[i]=(rand()-.5)*.38
let src=ac.createBufferSource(),filter=ac.createBiquadFilter();filter.frequency.value=420;filter.Q.value=1.8
let lfo=ac.createOscillator(),amount=ac.createGain();amount.gain.value=165;lfo.frequency.value=.082;lfo.connect(amount).connect(filter.frequency);lfo.start()
src.buffer=data;src.loop=true;src.connect(filter).connect(master);src.start()}
ac.resume();audio=!audio;master.gain.setTargetAtTime(audio?+$('gain').value/100:0,ac.currentTime,.06);$('sound').textContent=audio?'音 ON':'音 OFF';bell()}
$('gain').oninput=e=>{$('percent').value=e.target.value+'%';if(audio)master.gain.setTargetAtTime(+e.target.value/100,ac.currentTime,.045)}
function toggle(k){
U[k].value=1-U[k].value
plants.visible=!!U.age.value;groundLeaves.visible=!!(U.age.value&&U.art.value)
if(k==='detail'){nave.visible=naveDepth.visible=!!U.detail.value;bakeDepth()}
if(k==='art')extras.visible=!!U.art.value
$(k).textContent=({detail:'J　聖堂',art:'K　風化・王都',water:'P　反射',age:'B　植生・汚れ',vol:'L　光霧'})[k]+(U[k].value?' ON':' OFF')
}
for(let k of ['water','age','vol','art','detail'])$(k).onclick=()=>toggle(k)
// A small group of circling ravens. Rigid body, articulated wings, banking through the turn.
const birdGeo=new T.BufferGeometry(),birdCount=9
const birdVerts=new Float32Array(birdCount*9*12)
birdGeo.setAttribute('position',new T.BufferAttribute(birdVerts,3).setUsage(T.DynamicDrawUsage))
let flock=new T.Mesh(birdGeo,new T.MeshBasicMaterial({color:0x47353b,side:T.DoubleSide,fog:false}))
flock.frustumCulled=false
S.add(flock)
function glide(t){
 let at=0
 for(let i=0;i<birdCount;i++){
  let phi=i*.598+1.9*sin(i*42.88),period=t*.237+phi*.19
  let bank=.25+.14*sin(phi+t*.8),heading=period+.48
  let cx=12+19*cos(period)+i*1.63,cy=11+1.94*sin(phi+period*2)+.71*i,cz=-62+10*sin(period)+4*cos(phi)
  const pt=(x,y,z)=>{
   let a=x*cos(bank)-y*sin(bank),b=x*sin(bank)+y*cos(bank)
   return [cx+cos(heading)*a-sin(heading)*z,cy+b,cz+sin(heading)*a+cos(heading)*z]
  }
  function polygon(a,b,c){for(let q of [a,b,c])for(let j=0;j<3;j++)birdVerts[at++]=q[j]}
  let flap=sin(14*t+phi*17)*Math.max(0,sin(t*1.4+phi*2))
  let nose=pt(0,.028,.28),tail=pt(0,.019,-.26),stern=pt(0,-.043,-.16)
  for(let s of [-1,1]){
   let root=pt(s*.071,0,.048),joint=pt(s*.32,.065+.19*flap,.132),
   edge=pt(s*.283,.057+.19*flap,-.074),tip=pt(s*(.703-.088*flap*flap),.033+.46*flap,-.116)
   polygon(nose,root,tail);polygon(root,joint,edge);polygon(root,edge,stern)
   polygon(joint,tip,edge);polygon(stern,pt(s*.088,0,-.324),tail);polygon(stern,nose,root)
  }
 }
 birdGeo.attributes.position.needsUpdate=true
}
let last=performance.now(),intervalStart=last,frames=0
function frame(t){
if(++frames&&t-intervalStart>=1000){
$('meter').textContent=(frames*1000/(t-intervalStart)).toFixed(1)+' FPS　'+R.domElement.width+' × '+R.domElement.height
frames=0;intervalStart=t}
let dt=clamp((t-last)*.001,0,.1);last=t;U.time.value=((paused?held:t)-offset)*.001
let a=ax+keys.has('KeyD')-keys.has('KeyA'),b=az+keys.has('KeyS')-keys.has('KeyW'),speed=((dash||keys.has('ShiftLeft')||keys.has('ShiftRight'))?6:3)*dt/Math.max(1,Math.hypot(a,b))
yaw+=(keys.has('ArrowLeft')-keys.has('ArrowRight'))*dt*1.6
if(paused&&third)speed=0
let prevX=x,prevZ=z;let nz=clamp(z+(b*cos(yaw)-a*sin(yaw))*speed,-13.22,14.28)
if(nz< -2.48||Math.abs(x)<=2.12)z=nz
// The brazier bowl is wider than the shaft, so allow space for the shoulders.
let bound=z< -2.48?5.14:2.12
if(third&&speed>0&&(a||b)&&z>-1.7&&z<11){
 const d=abs(z+.65-5*Math.round((z+.65)/5))
 bound-=.42*(1-smoothstep(.26,1.12,d))
}
x=clamp(x+(a*cos(yaw)+b*sin(yaw))*speed,-bound,bound)
if(inside&&z<0){bell();inside=false}if(z>5)inside=true;moving+=Math.hypot(x-prevX,z-prevZ)
if(third){
 const travel=Math.hypot(x-prevX,z-prevZ)
 if(travel>1e-6){
  facing=Math.atan2(prevX-x,prevZ-z)
  if(viewId===9)exitDetail=true
 }
 if(exitDetail){
  const fade=1-exp(-dt*7)
  let goal=C.aspect<1?68:58
  cameraArm+=(3.28-cameraArm)*fade;aimHeight+=(1.27-aimHeight)*fade
  shoulder+=(.31-shoulder)*fade
  fov(Math.round((C.fov+(goal-C.fov)*fade)*100)/100)
  $('arm').value=cameraArm;$('span').value=cameraArm.toFixed(1)+' m'
  if(Math.abs(3.28-cameraArm)<.02){
   viewId=7;cameraArm=3.28;aimHeight=1.27;shoulder=.31;fov(goal);cameraStyle()
  }
 }
 hero.update(x,z,facing,travel,paused?0:dt,U.time.value,poseReset,stepSound)
 poseReset=false;U.bodyPos.value.set(x,0,z)
 follow(dt)
}else{
 C.position.set(x,1.79+.026*sin(moving*3.9),z);C.rotation.set(pitch,yaw,0,'YXZ')
}
sky.position.copy(C.position);for(let f of flames)f.quaternion.copy(C.quaternion)
$('warp').textContent=z>0?'眺望へ':'入口へ'
if(window.__check){window.__check={x,z,yaw,pitch,quality,fov:C.fov,moving,third,arm:third?arm:0,face:third?hero.facing:0,cycle:third?hero.cycle:0,shown:U.withKnight.value};window.fixtureTime=U.time.value;if(window.noDraw){requestAnimationFrame(frame);return}}
flock.visible=false;sparks.visible=false;characterShadow();scatter();reflectScene();R.autoClear=false;R.clear();ash.visible=false;sky.visible=false;for(let f of flames)f.visible=false;S.overrideMaterial=pre;R.render(S,C);S.overrideMaterial=null;flock.visible=!!U.detail.value;if(flock.visible)glide(U.time.value);sparks.visible=!!U.vol.value;ash.visible=true;sky.visible=true;for(let f of flames)f.visible=true;R.render(S,C);if(U.withKnight.value)R.render(hero.scene,C);R.autoClear=true;requestAnimationFrame(frame)}
const pre=new T.ShaderMaterial({uniforms:{time:U.time,detail:U.detail},vertexShader:mat.vertexShader,fragmentShader:"void main(){gl_FragColor=vec4(0.);}",side:T.DoubleSide,colorWrite:false,polygonOffset:true,polygonOffsetUnits:12,polygonOffsetFactor:1});shot(7);frame(last)
