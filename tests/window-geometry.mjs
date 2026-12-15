import {readFileSync} from 'node:fs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {Vector3,Box3} from 'three'
const buf=readFileSync(process.argv[2]||'public/models/car.glb')
const s=(await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength),'')).scene
s.updateMatrixWorld(true)
for(const k of ['FL','RL','FR','RR']){
 const w=s.getObjectByName('Glass_'+k); console.log(k,w.getWorldPosition(new Vector3()).toArray().map(m=>m.toFixed(4)))
 w.traverse(o=>{if(o.isMesh){
 const b=new Box3().setFromObject(o,true)
 console.log(o.name,o.material.name,o.geometry.attributes.position.count, ...[b.min,b.max].map(v=>v.toArray().map(k=>k.toFixed(4)).join('/')))
 }})
}
