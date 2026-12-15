import assert from 'node:assert/strict'
import {parked,advance,distanceToTrack} from '../src/drive.ts'
function drive(s,throttle,steer=0,brake=false,q=parked(),hz=120){
 for(let i=0;i<s*hz;i++)advance(q,1/hz,throttle,steer,brake)
 return q
}
const f=drive(2,1),r=drive(2,-1),l=drive(1.45,1,1),d=drive(1.45,1,-1)
assert.ok(f.x<-10&&f.speed>0&&f.z===0&&f.signed>0)
assert.ok(r.x>6&&r.speed<0&&r.z===0&&r.signed<0)
assert.ok(l.z>1&&l.yaw>0&&d.z<-1&&d.yaw<0&&Math.abs(l.z+d.z)<1e-6)
assert.ok(drive(2,0,0,true,{...f}).speed===0)
assert.ok(drive(4,-1,0,false,{...f}).speed<0)
const q=parked()
for(let i=0;i<120*100;i++){
 advance(q,1/120,1,Math.sin(i/180),false)
 assert.ok(Math.abs(distanceToTrack(q.x,q.z))<7.69)
}
for(const m of [f,r,l,d])console.log([m.x,m.z,m.yaw,m.speed].map(n=>n.toFixed(3)).join(' '))
console.log('Passed: forward, reverse, left, right, braking, shifting into reverse, 100s barriers')
