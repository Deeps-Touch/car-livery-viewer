import {chassis} from '../src/suspension.ts'
import assert from 'node:assert/strict'
let samples=0
for(let h=-8;h<=8;h++)for(let p=-6;p<=6;p++)for(let r=-7;r<=7;r++){
 const s=chassis(h*.006,p*.005,r*.008)
 const max=Math.max(...s.travel.map(Math.abs))
 assert.ok(max<=.03500001)
 for(const [i,t] of s.travel.entries()){
  const x=i<=1?-1.6375:1.4675,z=(i%2?-1:1)*(i<2?.8625:.864)
  assert.ok(Math.abs(x*Math.sin(s.pitch)-z*Math.sin(s.roll)+s.heave-t)<.00004)
 }
 samples++
}
assert.deepEqual(chassis(.015,0,0).travel,[.015,.015,.015,.015])
console.log('Suspension',samples,'poses within ±35mm')
