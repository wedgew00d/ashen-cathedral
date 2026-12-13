// Silhouette hierarchy: needle roofs, high viaducts, recessed lancets,
// slopes full of overlapping rooftops and a tiered citadel east of the gap.
export function buildCity({solid,quad,tri,v,arch,rod,house,rand}){
 const {sin,cos,PI}=Math
 function needle(x,y,z,w,height){
  solid(x,y,z,w,height*.19,w,.76,.86,6)
  solid(x,y+height*.178,z,w*1.17,height*.034,w*1.17,1.38,1,6)
  solid(x,y+height*.212,z,w*.96,height*.71,w*.96,.4,.038,6)
  solid(x,y+height*.911,z,w*.09,height*.145,w*.09,1,.35)
 }
 function belfry(x,y,z,w,h,bright){
  solid(x,y-h,z,w,h,w,.63)
  for(let d of [0,.41,.725])solid(x,y-d*h,z,1.13*w,.043*w,1.13*w,1.24)
  solid(x,y,z,1.1*w,1.42*w,1.1*w,.32,.045,8)
  needle(x,y+1.29*w,z,.08*w,.53*w)
  for(let s of [-1,1]){
   for(let t of [-1,1]){
    const a=x+s*.5*w,b=z+t*.49*w
    solid(a,y-h,b,.163*w,h+.2*w,.154*w,1.01)
    needle(a,y+.2*w,b,.201*w,(.48+.52*rand())*w)
   }
   for(let k=0;k<3;k++){
    let u=(k-1)*w*.247,d=w*.517,lit=bright&&rand()<.81
    let m=lit?-.54:.042
    for(let j of [0,1]){
     let Y=y-w*(1.18+j*1.31)
     let tone=j===0?m:.09
     solid(x+u,Y,z+d,w*.158,w*.81,w*.044,tone)
     solid(x+u,Y+w*.81,z+d,w*.158,w*.223,w*.044,tone,.02)
     solid(x+u,Y,z+d*1.058,w*.021,w*.914,w*.024,.39)
     solid(x+u+w*.103,Y-.08*w,z+d,w*.034,w*1.19,w*.089,1.26)
     solid(x+s*d,Y,z+u,.035*w,.81*w,.141*w,tone)
    }
   }
  }
 }
 for(let i=0;i<9;i++){
  const x=45+i*4.32,y=7+i*1.68+sin(i*1.57)*2.77
  belfry(x,y,-85-i*1.1,1.24+rand()*1.55,35,i%3===0)
 }
 // A lit stepped castle, built on the cliff. Its highest pinnacles break the skyline.
 for(let l=0;l<4;l++){
  let x=68+3*l,z=-96-7*l,y=4+4.75*l,w=38-6.7*l
  solid(x,y-54,z,w,54,w*.41,.69)
  solid(x,y,z,1.01*w,.46,w*.42,1.38)
  for(let i=0;i<w/1.48;i++){
    let xx=x-w*.5+i*1.48
    solid(xx,y-4.47,z+.211*w,.283,5.28,.76,.96)
    solid(xx+.72,y-3.43,z+w*.207,1.14,2.5,.29,rand()<.16?-.44:.068)
    needle(xx,y+.65,z+.211*w,.32,1.12+rand()*1.14)
  }
  for(let side of [-1,1])belfry(x+side*w*.5,y+2.2,z+w*.205,2.24,23,true)
 }
 for(let i=-4;i<=4;i++)belfry(76+i*2.265,31-Math.abs(i)*1.61+rand()*3,-116+rand()*10,1.56+rand()*1.32,29,i%3===0)
 // Several open bridges make gaps between the districts legible through mist.
 function crossing(x,z,y,count,w){
  for(let i=0;i<count;i++){
   let X=x+i*w
   solid(X,y-43,z,.131*w,43,.23*w,.82)
   solid(X+w*.5,y-.98,z,w,1.08,.25*w,.74)
   solid(X+w*.5,y,z,w,.26,.291*w,1.65)
   arch(X+w*.5,y-.857*w-.61,z,.435*w,.084*w,w*.205,.96,7)
   for(let j=0;j<6;j++)solid(X+j*w/6,y,z,.116,.56,.155,1.07)
   solid(X+w*.5,y+.54,z,w,.093,.213,1.22)
   if(!(i%3))needle(X,y+.16,z,.46,2.2)
  }
 }
 crossing(-72,-78,7,5,8.9);crossing(-21,-116,6.3,5,8.8)
 crossing(-2,-56,.97,6,6.74);crossing(36,-80,5.04,6,8.6)
 // Flying buttresses, the cardinal buttress towers and fine roofline.
 for(let [X,Y,Z,W] of [[-25,18,-96,10],[47,12,-57,6],[-55,11,-49,6]]){
  for(let s of [-1,1]){
   let left=X+s*W*1.125
   belfry(left,Y+W*.45,Z+W*.145,.268*W,44,true)
   for(let i=0;i<6;i++){
    let a=X+s*(.545+i*.083)*W
    needle(a,Y+(.05+i*.077)*W,Z+.411*W,.052*W,(.14+rand()*.24)*W)
   }
   for(let l=0;l<3;l++){
    let y=Y+W*(.312-l*.754)
    rod(v(left,y,Z+.347*W),v(X+s*W*.595,y-W*.32,Z+W*.347),.115*W,1.,5,.038*W)
    arch(X+.844*W*s,y-.595*W,Z+.347*W,.23*W,.043*W,.126*W,1.38,7)
   }
   for(let r=0;r<5;r++){
    let x=X+s*(.055+.103*r)*W
    solid(x,Y-1.61*W,Z+.402*W,.029*W,.536*W,.047*W,1.26)
    needle(x,Y-1.074*W,Z+.402*W,.033*W,.15*W)
   }
   for(let t of [.005,.044])rod(v(X,Y+W*(.88+t),Z+.382*W),v(X+s*.6*W,Y-.046*W+W*t,Z+.382*W),.022*W,1.48,5)
  }
 }
 // Districts low in the valley deliberately leave a gap around the sun.
 for(let s of [-1,1])for(let i=0;i<48;i++){
  let z=-34-rand()*47,x=s<0?-rand()*44-2:21+rand()*41
  let y=-6+rand()*5.3+sin(x*.3)*1.24-.49*Math.max(0,8-Math.abs(x-14))
  house(x,y,z,1.2+rand()*2.7,26)
  if(i%5===0)belfry(x,y+4.1,z,1.02+rand()*.94,24,false)
 }
 for(let [x,y,z,w] of [[-12,7,-73,2.7],[-7,10,-87,2.54],[2,8,-96,1.68],[10,11,-119,2.08],[-31,6,-37,2.3],[31,5,-37,2.55],[-27.6,15.6,-80,2.14],[-16.8,22,-98,2.32],[41,10,-67,1.78]])belfry(x,y,z,w,29,true)
 for(let s of [-1,1]){
  const x=6*s,z=-13.33
  for(let a of [-1,1]){
   needle(x+a*.48,1.25,z+.39,.139,.84)
   solid(x+a*.45,.07,z+.37,.11,1.24,.13,.86)
  }
  for(let i=1;i<=5;i++)solid(x,1.41+i*.205,z,.93-i*.135,.047,.93-i*.135,1.05,1,8)
  needle(x,2.473,z,.092,.43)
 }
}
