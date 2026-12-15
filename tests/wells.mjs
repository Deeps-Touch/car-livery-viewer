import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {Raycaster,PerspectiveCamera,Vector2} from 'three'
const buf=readFileSync(process.argv[2]||'public/models/car.glb')
const s=(await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength),'')).scene
s.updateMatrixWorld(true)
// Original inspection camera, including the formerly exposed footwell and carpet.
for(const side of [-1,1])for(const [view,x,ctr,pts]of [['front',-2.12,-1.637,[[620,125],[782,208],[801,279],[737,192],[597,138]]],['rear',.997,1.467,[[796,269],[802,318],[757,164],[479,249],[766,192]]]]){
 const cam=new PerspectiveCamera(Math.atan(.182)*360/Math.PI,1280/431,.018,1250)
 cam.position.set(x,.56,3.716*side);cam.lookAt(ctr,.439,.895*side);cam.updateMatrixWorld(true)
 for(const [u,v] of pts){
  const ray=new Raycaster();ray.setFromCamera(new Vector2((u/640-1)*side,1-2*(v-59)/431),cam)
  const hits=ray.intersectObject(s,true)
  assert.match(hits[0]?.object.material.name||'',/^(Arch liner|Rubber)$/,view+' '+side+' '+u+' '+v+' '+hits[0]?.object.name)
 }
}
