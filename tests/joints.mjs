import {readFileSync} from 'node:fs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {Box3,Group,SpotLight,PointLight,Vector3} from 'three'
import {initial,all,systems,doors} from '../src/systems.ts'
import assert from 'node:assert/strict'

for (const pkg of ['car.glb','car-mobile.glb']){
 const file=readFileSync(process.argv[2]||'public/models/'+pkg)
 const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'')
 const names={}
 scene.traverse(o=>{names[o.name]=o})
 const api=systems(new Group(),[new SpotLight(),new SpotLight()],new PointLight(),names)
 const dims=()=>{
   scene.updateMatrixWorld(true)
   const box=n=>new Box3().setFromObject(names[n],true)
   return [...doors.map(s=>(s[1]==='L'?box('Door_'+s).max.z:-box('Door_'+s).min.z)),box('Bonnet').max.y,box('Hatch').max.y,box('Shade').getSize(new Vector3()).x,...doors.map(s=>box('Glass_'+s).getSize(new Vector3()).y)]
 }
 const closed=dims()
 api.set({...initial(),doors:all(true),windows:all(true),bonnet:true,hatch:true,shade:true})
 for(let k=0;k<35;k++)api.motion(1/60)
 const mid=dims()
 for(const [i,c] of doors.entries()){
  assert.ok(mid[7+i]>.18&&mid[7+i]<.34)
  assert.ok(names['Glass_'+c].visible)
  assert.equal(names['Glass_'+c].scale.y,1)
 }
 for(let k=35;k<120;k++)api.motion(1/60)
 const full=dims()
 const delta=full.map((v,i)=>Number((v-closed[i]).toFixed(4)))
 console.log(pkg,JSON.stringify({outwardDoors:delta.slice(0,4),bonnetRise:delta[4],hatchRise:delta[5],blindTravel:delta[6],glassChange:delta.slice(7)}))
 assert.ok(delta.slice(0,4).every(v=>v>.67)&&delta[4]>.9&&delta[5]>.5&&delta[6]>1.9&&delta.slice(7).every(v=>v<-.35))
 api.set(initial())
 for(let k=0;k<120;k++)api.motion(1/60)
 assert.ok(dims().every((v,i)=>Math.abs(v-closed[i])<.0001))
 if(process.argv[2])break
}
