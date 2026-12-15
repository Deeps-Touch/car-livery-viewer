import {readFileSync} from 'node:fs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {Box3,Vector3} from 'three'
import assert from 'node:assert/strict'
const load=async p=>{
 const buf=readFileSync(p),data=buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength)
 const json=JSON.parse(buf.subarray(20,20+buf.readUInt32LE(12)).toString())
 const scene=(await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(data,'')).scene
 scene.updateMatrixWorld(true)
 const size=new Box3().setFromObject(scene,true).getSize(new Vector3()).toArray()
 const poses={},parts=['Chassis_Sprung','Cabin','SteeringWheel','Bonnet','Hatch','Shade','Steer_FL','Steer_FR',...['Door','Glass','Wheel','Spring'].flatMap(n=>['FL','FR','RL','RR'].map(s=>n+'_'+s))]
 for(const name of parts){const o=scene.getObjectByName(name);assert.ok(o,'Missing '+name);poses[name]=o.matrixWorld.elements}
 const colors=new Set(),paint=[],uv=new Set()
 let tri=0,vinyl=0
 scene.traverse(o=>{
  if(!o.isMesh)return
  const g=o.geometry,m=o.material
  tri+=(g.index?.count??g.attributes.position.count)/3
  colors.add(m.name)
  if(o.name.startsWith('Vinyl_'))vinyl++
  if(m.name==='Body_Paint'){
   const u=g.attributes.uv;assert.ok(u,'no UV '+o.name)
   for(let i=0;i<u.count;i++)uv.add(u.getX(i).toFixed(6)+' '+u.getY(i).toFixed(6))
   paint.push(o.name)
  }
 })
 const count={tri,vinyl,paint:paint.length,uv:uv.size}
 assert.ok(tri>250000&&vinyl>=4&&paint.length>20&&uv.size>7000,JSON.stringify(count))
 for(const n of ['Windscreen','Panoramic glass','Privacy glass','Amber indicators','Day guide','Tail guide','High beam','Cove lamps'])assert.ok(colors.has(n),n)
 console.log(p,buf.byteLength,'bytes',Math.round(tri),'triangles',size,'m',paint.length,'paint parts',uv.size,'UV pairs',vinyl,'decals',json.extensionsRequired)
 return {poses,uv,paint,size,tri,vinyl}
}
const a=await load(process.argv[2]||'public/models/car.glb')
if(process.argv[3]){
 const b=await load(process.argv[3]);for(const k of Object.keys(a.poses))assert.ok(a.poses[k].every((v,i)=>Math.abs(v-b.poses[k][i])<.00001),k)
 assert.ok(a.size.every((v,i)=>Math.abs(v-b.size[i])<.0001))
 assert.equal(a.vinyl,b.vinyl);assert.equal(a.paint.length,b.paint.length)
 const lost=[...a.uv].filter(x=>!b.uv.has(x))
 assert.equal(lost.length,0,'UV changed')
 console.log('MATCHED: transforms, external dimensions, paint layout and artwork UV')
}
