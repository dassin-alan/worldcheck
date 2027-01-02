import {test} from 'node:test'
import assert from 'node:assert/strict'
import {district, names, changeSet, reachable, obstacles} from '../dist/districts.js'
import {run, mobility as profiles} from '../dist/core.js'
import {Grid} from '../dist/grid.js'

test('five districts, independent edges, both directions and six bodies',()=>{
 const keys=new Set()
 let traversals=0
 for(const name of names){
   const {site,routes}=district(name)
   for(const r of routes){
     const key=JSON.stringify([name,r.points,r.startY])
     assert(!keys.has(key));keys.add(key)
     for(const actor of Object.values(profiles))for(const back of [false,true]){
       const report=run(site,r,actor,back)
       assert.equal(report.failure,null,JSON.stringify([name,r.id,report.failure]))
       traversals++
     }
   }
   const edited=district(name,true)
   const diff=changeSet(site,edited.site,routes,profiles.standard)
   assert.ok(diff.lost.length>0)
   assert.deepEqual(changeSet(edited.site,site,routes,profiles.standard).recovered,diff.lost)
 }
 assert.ok(keys.size>=100)
 assert.ok(traversals>=1000)
})
test('broad phase never drops a rotated contact',()=>{
 const list=obstacles(1500), index=new Grid(list)
 for(let i=0;i<150;i++){
   const x=i*.41,z=i*.77
   assert.deepEqual(index.query(x,z,.32).filter(b=>index.touch(b,x,z,.32)),
                    list.filter(b=>index.touch(b,x,z,.32)))
 }
})
test('station decks never acquire vertical connections from XZ overlap',()=>{
 const {site,routes}=district('Station')
 const seen=reachable(site,routes,profiles.standard,'Station-0--6--6')
 assert.equal(seen.length,16)
 assert.ok(seen.every(s=>s.startsWith('Station-0-')))
})
