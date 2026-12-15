import {readFileSync} from 'node:fs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {Raycaster,Vector3} from 'three'
import {panelAt} from '../src/panelPick.ts'
import assert from 'node:assert/strict'
for(const path of ['car.glb','car-mobile.glb']){
 const b=readFileSync('public/models/'+path)
 const {scene:s}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')
 s.updateMatrixWorld(true)
 function probe(expect,from,towards){
  const ray=new Raycaster(new Vector3(...from),new Vector3(...towards).normalize())
  const hits=ray.intersectObject(s,true)
  assert.equal(panelAt(hits),expect,path+' '+from+' '+hits[0]?.object.name)
 }
 for(const side of [1,-1])for(const [x,ax] of [[-.478,'F'],[.433,'R']]){
  probe(ax+(side===1?'L':'R'),[x,.826,side*5],[0,0,-side])
  probe(ax+(side===1?'L':'R'),[x,1.362,side*5],[0,0,-side])
 }
 probe('bonnet',[-1.93,4,.38],[0,-1,0])
 probe('hatch',[6,.868,.38],[-1,0,0])
 probe(undefined,[-1.6375,.392,4],[0,0,-1])
 probe(undefined,[4,4,.4],[0,-1,0])
 console.log('PASS picking',path,'door skins, glass, hood, hatch, wheel, background')
}
