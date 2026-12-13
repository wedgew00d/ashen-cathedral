import {build} from 'esbuild'
import assert from 'node:assert/strict'
async function dimensions(source){
 const mod=await build({entryPoints:[source],bundle:true,minify:true,format:'esm',platform:'node',write:false})
 const {createKnight}=await import('data:text/javascript;base64,'+Buffer.from(mod.outputFiles[0].contents).toString('base64'))
 const hero=createKnight({})
 hero.update(0,0,0,0,0,9,true,()=>{})
 const spine=hero.root.children[0].children[0]
 const span=[Infinity,-Infinity]
 const shoulders=spine.children.filter(g=>g.isGroup&&g.position.x!==0&&g.children.length===1)
 assert.equal(shoulders.length,2)
 for(const side of shoulders){
  let m=side.children[0],e=m.matrixWorld.elements,p=m.geometry.attributes.position
  for(let i=0;i<p.count;i++){
   let x=p.getX(i)*e[0]+p.getY(i)*e[4]+p.getZ(i)*e[8]+e[12]
   span[0]=Math.min(span[0],x);span[1]=Math.max(span[1],x)
  }
 }
 hero.scene.traverse(m=>{if(m.isMesh)for(let a of Object.values(m.geometry.attributes))assert.ok(a.array.every(Number.isFinite))})
 return span[1]-span[0]
}
const old=await dimensions('knight041.js'),next=await dimensions('knight.js')
console.log({old,next,reduction:1-next/old})
assert.ok(next/old<.68&&next/old>.46)
