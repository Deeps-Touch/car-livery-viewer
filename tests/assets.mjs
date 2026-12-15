import fs from 'node:fs'
import assert from 'node:assert/strict'
import {scenes} from '../src/config/scenes.ts'
const list=n=>JSON.parse(fs.readFileSync('src/config/'+n+'.json','utf8'))
const gallery=list('gallery'),paints=[...list('liveries'),...list('stills')]
function file(f){
 assert.ok(fs.statSync('public/'+f).size>80,'Empty '+f)
}
for(const p of gallery){file('renders/'+p.file);if(p.small)file('renders/'+p.small)}
assert.equal(new Set(gallery.map(p=>p.file)).size,gallery.length)
for(const l of paints){
 if(l.map){file(l.map);file(l.map.replace('textures/livery/','textures/mobile/'))}
 file('thumbs/'+l.id+'.webp');file('thumbs/'+l.id+'-hero.webp')
 for(let i=0;i<7;i++)file('proofs/'+l.id+'-'+i+'.webp')
}
for(const s of scenes){file('hdr/'+s.hdr+'.hdr');file('hdr/'+s.hdr+'.webp')}
for(const f of ['crimson.mp4','poster.jpg','finale.mp4','finale.jpg','cobalt.mp4','cobalt.jpg'])file('film/'+f)
file('textures/UV_Outline.svg')
console.log('PASS',scenes.length,'environments,',paints.length,'choices,',paints.length*7,'proofs,',gallery.length,'stills')
