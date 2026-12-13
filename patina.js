// Repeatable, mip-filtered relief. R = albedo break-up, GB = forward differences,
// A = eroded grain. All frequencies fit exactly into one tile.
import * as T from 'three'
export function reliefMap(){
 const W=512,L=W*W,H=new Float32Array(L),C=new Uint8Array(L*4)
 let seed=6229,random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const grid=Float32Array.from({length:65536},random)
 function noise(x,y,n){
  x*=n;y*=n
  const a=x|0,b=y|0,m=n-1
  let u=x-a,v=y-b;u*=u*(3-2*u);v*=v*(3-2*v)
  const p=(b&m)<<8,q=((b+1)&m)<<8,r=a&m,s=(a+1)&m
  return (grid[p+r]*(1-u)+grid[p+s]*u)*(1-v)+(grid[q+r]*(1-u)+grid[q+s]*u)*v
 }
 for(let i=0;i<L;i++){
  let x=(i%W)/W,y=(i>>9)/W,a=noise(x,y,8),b=noise(x,y,16),d=noise(x,y,32),e=noise(x,y,64),f=noise(x,y,128),g=noise(x,y,256),dust=random()
  let veins=Math.abs(.63*a+.24*b+.087*d+.043*e-.5)
  let crack=Math.max(0,1-veins*84)*Math.max(0,b*1.4-.42)
  let chip=Math.max(0,(.38*d+.23*f+.18*g+.21*dust-.679)*4.3)
  let stone=.26*a+.17*b+.162*d+.14*e+.119*f+.096*g+.053*dust
  let flake=Math.max(0,1-Math.abs(stone-.54)*40)
  H[i]=.33*a+.185*b+.17*d+.12*e+.093*f+.07*g-.12*chip-.128*crack+.032*flake
  C[i*4]=Math.max(0,Math.min(255,(stone-.5)*445+127+flake*11-crack*134-chip*87))
  C[i*4+3]=Math.min(255,12+214*chip+193*crack+24*flake+22*dust)
 }
 for(let i=0;i<L;i++){
  let row=i&~511
  let pack=d=>Math.min(255,Math.max(0,128+d*1110))
  C[i*4+1]=pack(H[row+((i-1)&511)]-H[row+((i+1)&511)])
  C[i*4+2]=pack(H[(i-W+L)%L]-H[(i+W)%L])
 }
 const map=new T.DataTexture(C,W,W)
 map.wrapS=map.wrapT=T.RepeatWrapping;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter
 map.generateMipmaps=true;map.anisotropy=1;map.needsUpdate=true;return map
}
// A repeat of two opposed acanthus scrolls. The alpha mask is used for
// both gilt and the shadow/highlight pair in the cut edges of the inlay.
export function scrollMap(){
 if(typeof document==='undefined')return null
 const el=document.createElement('canvas');el.width=512;el.height=128
 let ctx=el.getContext('2d')
 ctx.fillStyle='#000';ctx.fillRect(0,0,512,128);ctx.fillStyle='#fff';ctx.strokeStyle='#fff';ctx.lineCap='round'
 for(let j=0;j<2;j++){
  ctx.save();ctx.translate(j*256,0)
  const path=(shape,w=0)=>{let curve=new Path2D(shape);if(w){ctx.lineWidth=w;ctx.stroke(curve)}else ctx.fill(curve)}
  for(let b=0;b<2;b++){
   ctx.save()
   if(b){ctx.translate(256,128);ctx.rotate(Math.PI)}
   path('M0 64 C45 96 60 18 105 23 C147 28 124 70 109 54 C104 48 116 42 118 48',4.8)
   path('M25 70 C66 69 60 39 113 34 C79 49 87 78 25 70')
   path('M15 62 Q33 30 79 19 C47 38 66 44 15 62')
   path('M48 81 C91 75 78 54 97 50 Q104 81 48 81')
   path('M-8 9 L266 9',5);path('M-6 1 L266 1',4)
   for(let i=0;i<4;i++){ctx.beginPath();ctx.arc(15+i*12,22,3,0,7);ctx.fill()}
   ctx.restore()
  }
  path('M123 94 Q148 72 134 65 Q149 56 156 41 Q149 67 123 94')
  ctx.restore()
 }
 const tex=new T.CanvasTexture(el)
 tex.wrapS=T.RepeatWrapping;tex.anisotropy=1;return tex
}
