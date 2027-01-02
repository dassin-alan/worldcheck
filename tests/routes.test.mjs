import {test} from 'node:test'
import assert from 'node:assert/strict'
import {JSDOM} from 'jsdom'
import {readFileSync} from 'node:fs'
import {campus,routes} from '../dist/site.js'
import {profiles,compare,run} from '../dist/core.js'
test('72 traversals including reverse and three bodies',()=>{
 for(const p of Object.values(profiles)) for(const r of routes) for(const d of [false,true]){
   const t=run(campus(),r,p,d)
   assert.equal(t.failure,null)
   assert.deepEqual(t,run(campus(),r,p,d))
   assert.ok(t.trace.length>100)
 }
})
for(const [fault,i,reason] of [['lintel',4,'HEADROOM'],['pinch',8,'OBSTRUCTION'],['gap',8,'NO_FLOOR'],['barrier',0,'OBSTRUCTION'],['step',4,'STEP_UP'],['steep',0,'SLOPE'],['low-canopy',0,'HEADROOM']]){
 test(fault,()=>{
  const a=run(campus(),routes[i],profiles.tall)
  const b=run(campus(fault),routes[i],profiles.tall)
  assert.equal(b.failure.reason,reason)
  assert.equal(b.trace.length,b.failure.tick)
  assert.deepEqual(compare(a,b),{sameInputs:false,from:'PASS',to:'BLOCKED',regression:true})
 })
}
test('clearance depends on profile and step direction',()=>{
 assert.equal(run(campus('low-canopy'),routes[0],profiles.small).failure,null)
 assert.equal(run(campus('step'),routes[4],profiles.standard,true).failure.reason,'DROP')
 assert.throws(()=>run(campus(),{id:'empty',points:[]},profiles.small))
})
test('offline viewer displays results and changes route on fault',()=>{
 const dom=new JSDOM(readFileSync('dist/index.html','utf8'),{runScripts:'dangerously',pretendToBeVisual:true})
 try{
  const doc=dom.window.document
  assert.equal(doc.querySelector('#total').textContent,'24 / 24')
  const box=doc.querySelector('#fault')
  box.value='gap';box.onchange()
  assert.match(doc.querySelector('#result').textContent,/NO_FLOOR/)
  assert.ok(doc.querySelectorAll('svg path').length>10)
  doc.querySelector('#turn').click()
  const zone=doc.querySelector('#zone')
  zone.value='Station';zone.onchange()
  assert.equal(doc.querySelector('#total').textContent,'144 / 144')
  const coverage=doc.querySelector('#network')
  assert.equal(coverage.disabled,false)
  coverage.checked=true;coverage.onchange()
  assert.match(doc.querySelector('#support').textContent,/Station-0/)
  assert.ok(doc.querySelectorAll('svg path').length>20)
  box.value='Construction';box.onchange()
  assert.match(doc.querySelector('#info').textContent,/REGRESSION/)
  const scrub=doc.querySelector('#time')
  scrub.value='8';scrub.oninput()
  assert.match(doc.querySelector('#frame').textContent,/^8 /)
 }finally{dom.window.close()}
})
