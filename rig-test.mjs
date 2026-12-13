import {build} from 'esbuild'
import assert from 'node:assert/strict'
let mod=await build({entryPoints:['knight.js'],bundle:true,minify:true,format:'esm',platform:'node',write:false})
const {createKnight}=await import('data:text/javascript;base64,'+Buffer.from(mod.outputFiles[0].contents).toString('base64'))
let model=createKnight({}),calls=0,triangles=0
model.scene.traverse(m=>{if(m.isMesh){calls++;triangles+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3}})
console.log({calls,triangles})
for(let rate of [15,30,60,120]){
 let t=0,z=0,beats=0,lowest=1,plant=0,samples=0,clipped=0
 for(let i=0;i<rate*7;i++){
  const speed=t<1?0:t<3?3:t<6?6:0
  const dt=1/rate,travel=speed*dt
  z-=travel
  model.update(0,z,t<4?0:Math.PI*Math.min(1,(t-4)*2),travel,dt,t,i===0,()=>beats++)
  t+=dt
  assert.ok(Number.isFinite(model.facing+model.speed+model.cycle))
  for(let f of model.feet)assert.ok(Number.isFinite(f.y+f.x+f.z))
  if(t>1.4&&t<3||t>3.4&&t<5.95){
   const sole=Math.min(...model.feet.map(f=>f.y))
   if(sole<.015)plant++
   lowest=Math.min(lowest,sole)
   samples++
  }
  model.scene.traverse(m=>{
   if(!m.isMesh||!m.geometry.index)return
   const attr=m.geometry.attributes.position,el=m.matrixWorld.elements
   for(let j=0;j<attr.count;j+=11){
    let y=attr.getX(j)*el[1]+attr.getY(j)*el[5]+attr.getZ(j)*el[9]+el[13]
    if(!Number.isFinite(y)||y<-.03||y>2.6)clipped++
   }
  })
 }
 console.log({rate,beats,lowest,planted:plant/samples,clipped})
 assert.ok(beats>=17&&beats<=19)
 assert.ok(plant/samples>.65&&lowest>-.03)
 assert.equal(clipped,0)
 assert.ok(model.speed<.001)
}
