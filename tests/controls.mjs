import {initial,all,systems,openPanels,resolveLamps} from '../src/systems.ts'
import {Group,SpotLight,PointLight,Mesh,MeshStandardMaterial,Vector3} from 'three'
import assert from 'node:assert/strict'
const car=new Group(),parts={},fronts=[new SpotLight(),new SpotLight()],tail=new PointLight()
for(const s of ['FL','FR','RL','RR']){
 parts['Door_'+s]=new Group();parts['Glass_'+s]=new Group()
}
for(const s of ['Bonnet','Hatch','Shade'])parts[s]=new Group()
const sys=systems(car,fronts,tail,parts)
const amber=new MeshStandardMaterial({name:'Amber indicators'});sys.bind(new Mesh(),amber)
assert.equal(resolveLamps(initial(),'fog'),'low')
assert.equal(resolveLamps(initial(),'studio'),'day')
assert.equal(resolveLamps({...initial(),power:false},'fog'),'off')
sys.set({...initial(),doors:all(true),windows:all(true),bonnet:true,hatch:true,shade:true,hazard:true})
assert.ok(openPanels(sys.state)&&sys.locked)
for(let i=0;i<160;i++)sys.motion(1/60)
assert.ok(parts.Door_FL.rotation.y<0&&parts.Door_FR.rotation.y>0&&parts.Door_RL.rotation.y<0&&parts.Door_RR.rotation.y>0)
for(const n of ['FL','FR','RL','RR'])assert.equal(parts['Glass_'+n].visible,false)
assert.ok(new Vector3(-1,0,0).applyEuler(parts.Bonnet.rotation).y>0)
assert.ok(new Vector3(1,0,0).applyEuler(parts.Hatch.rotation).y>0)
assert.equal(parts.Shade.scale.x,1)
sys.lamps(0,'fog',false,false);assert.ok(amber.emissiveIntensity>1&&fronts[0].intensity>0)
sys.lamps(380,'fog',false,false);assert.equal(amber.emissiveIntensity,0)
let a=fronts[0].distance
sys.set({...initial(),lights:'high'});sys.lamps(800,'fog',false,false);assert.ok(fronts[0].distance>a)
sys.set(initial());assert.equal(sys.locked,true)
for(let i=0;i<120;i++)sys.motion(1/60)
assert.ok(!sys.locked&&parts.Door_FR.rotation.y===0&&parts.Glass_FR.visible)
sys.set({...initial(),power:false});sys.lamps(900,'fog',false,false)
assert.equal(fronts[0].intensity,0);assert.ok(sys.locked)
console.log('PASS doors, windows, hatch, bonnet, blind, blink phase, light modes and ignition lock')

