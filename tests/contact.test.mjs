import {test} from 'node:test'
import assert from 'node:assert/strict'
import {run,mobility} from '../dist/core.js'

const pad={id:'road',x:0,z:0,width:12,depth:5,bottom:-.2,height:.2,color:0}
const line={id:'lane',points:[[-4,0],[4,0]]}
const post={...pad,id:'fault',width:.04,depth:.04,bottom:0,height:2}
const obstacle=patch=>({solids:[{...post,...patch}]})
const deck=patch=>({floors:[pad,{...pad,id:'deck',width:3,...patch}]})
const joint=(y,offset=0)=>({floors:[
  {...pad,x:-3,width:6},
  {...pad,id:'far',x:3+offset,width:6,bottom:y-.2}
]})
const floor=patch=>({floors:[{...pad,...patch}]})
const elbow={points:[[-1,0],[0,0],[0,1]]}
const cases=[
  ['arch underside',deck({bottom:1.7,height:.35}),'HEADROOM'],
  ['upper floor without a declared start',deck({bottom:3,width:12}),'AMBIGUOUS_START'],
  ['step too high',joint(.25),'STEP_UP'],
  ['landing too low',joint(-.3),'DROP'],
  ['missing expansion joint',joint(0,.06),'NO_FLOOR'],
  ['mid-road raised plinth',deck({bottom:0,height:.4}),'STEP_UP'],
  ['below floor at spawn',{},'STEP_UP','standard',{startY:-1}],
  ['above floor at spawn',{},'DROP','standard',{startY:1}],
  ['wrong destination storey',{},'WRONG_LEVEL','standard',{endY:3}],
  ['rising grade',floor({rise:6}),'SLOPE'],
  ['descending grade',floor({rise:-6}),'SLOPE'],
  ['cross slope',floor({width:5,depth:12,yaw:Math.PI/2,rise:3}),'SLOPE'],
  ['unsupported shoulder',floor({depth:.8}),'EDGE','cart'],
  ['short lead into turn',{},'TURN_RADIUS','bicycle',elbow],
  ['hairpin reversal',{},'TURN_RADIUS','wheelchair',{points:[[-3,0],[0,0],[-3,0]]}],
  ['sub-tick bollard',obstacle({width:.002}),'OBSTRUCTION'],
  ['rotated gate wing',obstacle({z:.85,width:2,yaw:Math.PI/3}),'OBSTRUCTION'],
  ['hidden collider',obstacle({hidden:true}),'OBSTRUCTION'],
  ['spawning inside a pillar',obstacle({x:-4}),'OBSTRUCTION'],
  ['endpoint radius overlap',obstacle({x:4.22}),'OBSTRUCTION'],
  ['side swipe',obstacle({z:.28}),'OBSTRUCTION'],
  ['overhead duct',obstacle({bottom:1.65}),'HEADROOM'],
  ['height-specific canopy',obstacle({bottom:1.99}),'HEADROOM','tall'],
  ['hanging chain',obstacle({bottom:.6,height:.1}),'OBSTRUCTION'],
  ['wheelchair kerb',joint(.05),'STEP_UP','wheelchair'],
  ['cart-only width restriction',obstacle({z:.52}),'OBSTRUCTION','cart'],
  ['cycle ramp limit',floor({rise:2.5}),'SLOPE','bicycle'],
]
for(const [id,changes,reason,who='standard',path={}] of cases){
  test('contact / '+id,()=>{
    const site={revision:id,floors:[pad],solids:[],...changes}
    const report=run(site,{...line,...path},mobility[who])
    assert.equal(report.failure?.reason,reason)
    assert.equal(report.failure.tick,report.trace.length)
    assert.ok(report.failure.object)
    assert.ok([report.failure.x,report.failure.y,report.failure.z].every(Number.isFinite))
    const clear=run({revision:'control',floors:[pad],solids:[]},line,mobility[who])
    assert.equal(clear.failure,null)
  })
}