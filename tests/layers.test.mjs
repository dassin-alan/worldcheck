import {test} from 'node:test'
import assert from 'node:assert/strict'
import {run,compare,profiles} from '../dist/core.js'
const pad=(id,y,width=12)=>({id,x:0,z:0,width,depth:3,bottom:y-.2,height:.2,color:1})
const site={revision:'bridge',floors:[pad('road',0),pad('bridge',3,4)],solids:[]}
const path={id:'underpass',points:[[-4,0],[4,0]]}
test('overpass from below, either direction and input order',()=>{
 for(const floors of [site.floors,site.floors.toReversed()])for(const reverse of [false,true]){
   const r=run({...site,floors},path,profiles.standard,reverse)
   assert.equal(r.failure,null)
   assert.ok(r.trace.every(f=>f.y===0))
 }
})
test('underside blocks a tall walker',()=>{
 const low={...site,floors:[pad('road',0),pad('bridge',2,4)]}
 assert.equal(run(low,path,profiles.tall).failure.reason,'HEADROOM')
})
test('two profiles or changed route points cannot imply a regression',()=>{
 const a=run(site,path,profiles.small)
 assert.throws(()=>compare(a,run(site,path,profiles.tall)))
 assert.throws(()=>compare(a,run(site,{...path,points:[[-5,0],[4,0]]},profiles.small)))
})
test('explicit starts and three storeys',()=>{
 const stacked={...site,floors:[pad('c',6),pad('b',3),pad('a',0)]}
 assert.equal(run(stacked,path,profiles.small).failure.reason,'AMBIGUOUS_START')
 for(const y of [0,3,6]){
   const r=run(stacked,{...path,startY:y},profiles.standard)
   assert.equal(r.failure,null)
   assert.ok(r.trace.every(f=>f.y===y))
 }
})
