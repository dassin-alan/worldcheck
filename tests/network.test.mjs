import {test} from 'node:test'
import assert from 'node:assert/strict'
import {district,names,reachable} from '../dist/districts.js'
import {run,mobility} from '../dist/core.js'

test('five different graph structures even without district names or coordinates',()=>{
  const signatures = new Set(), edges=new Set()
  for (const name of names) {
    const {site,routes}=district(name)
    const degree=new Map()
    for (const r of routes) {
      const ends=[r.points[0],r.points.at(-1)].map(p=>[...p,r.startY].join(',')).sort()
      const id=ends.join('/')
      assert.ok(!edges.has(id), 'duplicate geometry '+id)
      edges.add(id)
      for (const p of ends) degree.set(p,(degree.get(p)??0)+1)
    }
    signatures.add([...degree.values()].sort().join(','))
    const seen=reachable(site,routes,mobility.standard,run(site,routes[0],mobility.standard).trace[0].support)
    assert.equal(seen.length,name==='Station'?16:degree.size)
    assert.deepEqual(district(name),{site,routes})
  }
  assert.equal(signatures.size,5)
  assert.equal(edges.size,168)
})

test('a walk that ends directly below its destination must fail, in both directions',()=>{
  const {site,routes}=district('Station')
  const route={...routes[0],endY:3}
  for (const reverse of [false,true]) {
    const result=run(site,route,mobility.standard,reverse)
    assert.equal(result.failure?.reason,'WRONG_LEVEL')
    assert.equal(result.failure.tick,result.trace.length)
    assert.equal(result.failure.y,reverse?3:0)
  }
})