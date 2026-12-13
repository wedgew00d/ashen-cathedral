// Small-scale dressing uses its own seed. The same triangles enter the reflected view,
// static sun occlusion and the low resolution depth pass for aerial scattering.
export function cathedral({v,arch,solid,tri,quad,rod,rim,sideArch,rand}){
 const {PI,sin,cos,pow}=Math
 const iron=10,brass=8,tau=2*PI
 function rail(x,y,z,r,t,k,segments=18){
  const p=i=>v(x+cos(tau*i/segments)*r,y,z+sin(tau*i/segments)*r)
  for(let j=0;j<segments;j++)rod(p(j),p(j+1),t,k,5)
 }
 function basket(s,Z){
  let x=s*2.52,z=Z-.65
  solid(x,1.173,z,.055,.424,.055,iron,1,8)
  solid(x,1.083,z,.029,.146,.029,iron,3,8)
  for(let [y,r,t,k] of [[1.19,.037,.011,brass],[1.26,.055,.012,iron],[1.51,.107,.013,brass],[1.585,.151,.014,iron],[1.69,.229,.016,iron],[1.859,.302,.018,iron],[1.833,.299,.007,brass]])rail(x,y,z,r,t,k)
  solid(x,1.46,z,.089,.134,.089,iron,3.4,18)
  solid(x,1.58,z,.282,.114,.282,iron,1.59,18)
  solid(x,1.686,z,.425,.025,.425,11,.94,18)
  for(let i=0;i<20;i++){
   let a=tau*i/20,p=(r,y,b=0)=>v(x+r*cos(a+b),y,z+r*sin(a+b))
   rod(p(.217,1.675),p(.301,1.85),.012,iron,5)
   rod(p(.203,1.66),p(.06,1.487),.008,iron,4)
   if(i%2===0){
    rod(p(.299,1.849),p(.348,1.973),.028,iron,5,.0012)
    rod(p(.292,1.837),p(.326,1.886),.025,brass,6,.015)
    for(let dir of [-1,1])rod(p(.306,1.871),p(.329,1.926,.068*dir),.014,iron,4,.002)
   }
   for(let t of [-1,1])rod(p(.256,1.776,t*.16),p(.28,1.813),.0061,iron,4)
   let w=rand()*.128+.036
   solid(x+rand()*.26-.13,1.701,z+rand()*.26-.13,w,.092,w,rand()<.7?11:iron,.54,5)
  }
  // Braced arms and a wrought spiral on the side facing the camera.
  for(let offset of [-.044,.044]){
   const q=(r,y)=>v(x+s*r,y,z+offset)
   rod(q(0,1.388),q(.889,1.388),.021,iron,5)
   let l=q(.04,1.362)
   for(let i=1;i<=12;i++){
    let u=i/12,b=q(.04+.756*u,1.362-.54*pow(u,2.3))
    rod(l,b,.017,iron,5);l=b
   }
   for(let [R,H,r] of [[.144,1.246,.098],[.592,1.246,.091],[.706,1.062,.08]]){
    let l
    for(let i=0;i<=17;i++){
     let a=i*.497,rad=r*(1.18-i*.057),b=q(R+sin(a)*rad,H+cos(a)*rad)
     if(l)rod(l,b,.011,iron,5)
     l=b
    }
   }
  }
  solid(s*3.243,.71,z,.088,.75,.194,iron,.81,6)
 }
 // Articulated moldings on engaged shafts. Leaves project beyond the octagonal neck.
 for(let side of [-1,1]){
  for(let z of [0,5,10,15]){
   if(z!==15)basket(side,z)
   for(let [y,w,h,t,k] of [[.27,2.044,.055,.986,1.31],[.339,1.941,.045,.99,.34],[.523,1.781,.046,1.01,1.21],[.808,1.612,.032,1.,1.11],[3.839,1.55,.071,1.077,1.16],[4.117,1.72,.086,1.059,1.],
   [4.19,1.844,.051,.953,.55],[4.331,1.803,.042,.991,1.13]]){
    solid(side*3.63,y,z,w,h,w,k,t,8)
   }
   for(let j=0;j<8;j++){
    let a=PI*j/4,x=side*3.63+.61*cos(a),Z=z+.61*sin(a)
    for(let [y,w,h,t] of [[.85,.35,.11,.84],[.964,.319,.042,1.07],[1.012,.307,.024,.94],[3.569,.319,.037,1.05],[3.623,.336,.22,1.38],[3.843,.456,.05,1.03]]){
     solid(x,y,Z,w,h,w,1.14,t,10)
    }
    for(let n=-2;n<=2;n++){
     let f=a+n*.689
     const pt=(radius,y,b)=>v(x+radius*cos(f+b),y,Z+radius*sin(f+b))
     let A=pt(.157,3.624,0),B=pt(.245,3.792,-.29),C=pt(.249,3.796,.29),D=pt(.291,3.823,0),E=pt(.254,3.742,0)
     tri(A,B,E,.79);tri(A,C,E,1.15);tri(D,B,E,.92);tri(D,C,E,1.28)
    }
   }
  }
  for(let z of [2.5,7.5,12.5]){
   for(let [y,w,h] of [[.08,.42,.14],[.253,.31,.04],[1.11,.262,.062],[1.228,.372,.13],[1.36,.45,.046]])solid(side*4.03,y,z,w,h,3.46,.84)
   solid(4.155*side,.22,z,.153,1.,3.38,.49)
   for(let j=-3;j<=3;j++){
    const Z=z+j*.46
    sideArch(side,3.961,.711,Z,.196,.045,.16,1.2)
    sideArch(side,3.899,.715,Z,.205,.014,.146,.64)
    for(let k of [-1,1]){
     solid(3.929*side,.226,Z+k*.202,.122,.51,.073,.97,.78,8)
     sideArch(side,3.928,.75,Z+k*.086,.083,.022,.087,.81)
    }
   }
   for(let j of [-1,0,1]){
    for(let k of [-1,1]){
     let Z=z+j*.77+.334*k
     solid(3.949*side,1.379,Z,.095,1.994,.084,1.15,1,8)
     solid(3.952*side,1.423,Z,.113,.15,.118,1.28,.71,8)
    }
    sideArch(side,3.911,3.85-.47*Math.abs(j),z+j*.77,.326,.023,.09,1.26)
   }
  }
  for(let Z of [5,10]){
   let X=2.553*side
   rod(v(X-.636,4.696,Z+1.019),v(X+.636,4.696,Z+1.019),.032,brass,8)
   for(let j of [-1,1]){
    rod(v(X+j*.574,4.696,Z+1.019),v(X+j*.719,4.696,Z+1.019),.082,brass,7,.004)
    rail(X+j*.536,4.759,Z+1.019,.045,.008,brass,8)
   }
  }
 }
 // Low blind tracery catches raking light on the terrace parapet.
 for(let i=-6;i<=6;i++){
  const tall=i%3===0
  if(tall){
   for(let [y,w,h,t] of [[.07,.989,.12,.925],[.919,.877,.068,1.11],[1.156,.821,.063,.871],[1.228,.28,.068,.52],[1.292,.123,.187,.064]])solid(i,y,-14,w,h,w,1.,t,8)
   arch(i,.45,-13.556,.227,.072,.12,1.27,9)
   arch(i,.45,-13.493,.189,.023,.064,.63,9)
   for(let s of [-1,1]){
    solid(i+s*.257,.163,-13.54,.077,.298,.138,1.32)
    arch(i+s*.087,.417,-13.527,.083,.024,.075,.96,7)
   }
   solid(i,.175,-13.566,.39,.31,.041,.24)
  }else{
   for(let j=-1;j<=1;j++){
    const x=i+j*.315
    solid(x,.095,-13.629,.23,.246,.045,.23)
    for(let s of [-1,1])solid(x+s*.132,.06,-13.601,.039,.226,.077,1.14)
    arch(x,.261,-13.597,.117,.036,.106,1.29,7)
    arch(x,.267,-13.551,.117,.013,.041,.67,7)
   }
  }
 }
 // Riveted iron, with repeated lancets at the door crown.
 for(let i=-6;i<=6;i++){
  arch(i*.286,2.712,14.961,.117,.028,.09,.37,7)
  for(let y of [.39,1.57,2.55])solid(i*.28,y-.046,14.956,.279,.087,.028,iron)
 }
 for(let s of [-1,1])for(let y of [.804,2.15]){
  const x=1.047*s
  for(let i=0;i<6;i++){
   const a=i*PI/3
   rim(x+.096*cos(a),y+.096*sin(a),14.921,.061,.009,8,10)
  }
  rim(x,y,14.934,.194,.014,iron,20)
 }
}
