import {test} from 'node:test'
import assert from 'node:assert/strict'
import {JSDOM} from 'jsdom'
import {readFileSync} from 'node:fs'

// Drives the bundled viewer with a fixed clock and a manual rAF queue so
// timestamps can be delivered in any order, including before the start time.
function harness(){
  const queued=new Map()
  let next=1, clock=1000
  const dom=new JSDOM(readFileSync('dist/index.html','utf8'),{runScripts:'dangerously',pretendToBeVisual:true,beforeParse(window){
    Object.defineProperty(window.performance,'now',{value:()=>clock,configurable:true})
    window.requestAnimationFrame=cb=>{const id=next++;queued.set(id,cb);return id}
    window.cancelAnimationFrame=id=>{queued.delete(id)}
  }})
  const doc=dom.window.document
  function flush(timestamp){
    const batch=[...queued.values()]
    queued.clear()
    for(const cb of batch)cb(timestamp)
  }
  return {doc,flush,start:clock,pending:()=>queued.size,close:()=>dom.window.close()}
}

test('replay converts milliseconds at 2×, tolerates early timestamps and clamps bounds',()=>{
  const h=harness()
  try{
    const {doc,flush,start,pending}=h
    const frame=()=>doc.querySelector('#frame').textContent
    const support=()=>doc.querySelector('#support').textContent
    const fps=()=>doc.querySelector('#fps').textContent
    assert.equal(frame(),'0 / 428')
    assert.equal(pending(),1)
    // A rAF callback stamped 10 ms before performance.now() is still frame 0.
    flush(start-10)
    assert.equal(frame(),'0 / 428')
    assert.match(support(),/^Support · \S+ \/ -?\d+\.\d{2} m$/)
    assert.equal(pending(),1)
    // 2× of 60 Hz is 120 samples per second: 500 ms advances 60 frames.
    flush(start+500)
    assert.equal(frame(),'60 / 428')
    flush(start+1000)
    assert.equal(frame(),'120 / 428')
    assert.match(fps(),/^\d+\.\d fps · local replay$/)
    // A late callback stops on the last real sample and schedules nothing more.
    flush(start+1000000)
    assert.equal(frame(),'428 / 428')
    assert.equal(doc.querySelector('#time').value,'428')
    assert.match(support(),/^Support · \S+ \/ -?\d+\.\d{2} m$/)
    assert.equal(pending(),0)
  }finally{h.close()}
})

test('slider pauses replay and play restarts from frame zero',()=>{
  const h=harness()
  try{
    const {doc,flush,start,pending}=h
    const frame=()=>doc.querySelector('#frame').textContent
    const fps=()=>doc.querySelector('#fps').textContent
    flush(start-10)
    flush(start+500)
    assert.equal(frame(),'60 / 428')
    const scrub=doc.querySelector('#time')
    scrub.value='8';scrub.oninput()
    assert.equal(frame(),'8 / 428')
    assert.equal(fps(),'Paused')
    assert.equal(pending(),0)
    flush(start+1000)
    assert.equal(frame(),'8 / 428')
    doc.querySelector('#play').click()
    assert.equal(frame(),'0 / 428')
    assert.equal(pending(),1)
    flush(start+250)
    assert.equal(frame(),'30 / 428')
    flush(start+1000)
    assert.equal(frame(),'120 / 428')
    assert.match(fps(),/^\d+\.\d fps · local replay$/)
  }finally{h.close()}
})
