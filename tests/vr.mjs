import {Group,Vector3,Quaternion,Euler} from 'three'
import assert from 'node:assert/strict'
import {tour,alignHead} from '../src/vrRig.ts'
import {readFileSync} from 'node:fs'
const source=readFileSync('src/config/assets.ts','utf8')
const views=Array.from(source.matchAll(/id:'(\w+)',name:'[^']*',eye:(\[.*?\]),at:(\[.*?\])/g),m=>({id:m[1],eye:m[2].slice(1,-1).split(',').map(Number),at:m[3].slice(1,-1).split(',').map(Number)}))
const stops=tour(views);assert.equal(stops.length,8)
const rig=new Group(),pos=new Vector3(.32,1.74,-.28)
for(const stop of stops)for(const yaw of [-2.7,-1.35,0,.22,2.7]){
 const q=new Quaternion().setFromEuler(new Euler(.13,yaw,.032,'YXZ'))
 alignHead(rig,stop,pos,q)
 const p=pos.clone().applyMatrix4(rig.matrixWorld)
 assert(p.distanceTo(new Vector3(...stop.eye))<1e-6)
 const target=new Vector3(...stop.at).sub(p).setY(0).normalize()
 const gaze=new Vector3(0,0,-1).applyQuaternion(q).applyQuaternion(rig.quaternion).setY(0).normalize()
 assert(target.distanceTo(gaze)<1e-6)
}
console.log('PASS XR head alignment: 2 exterior points + 6 seats, 40 poses')

