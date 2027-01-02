import assert from 'node:assert/strict'
import {test} from 'node:test'
import {run,mobility} from '../dist/core.js'
const slab={id:'base',x:0,z:0,width:10,depth:6,bottom:-.2,height:.2,color:0}
const line={id:'cross',points:[[-4,0],[4,0]]}
const floor=(b={})=>({...slab,...b})
const pier={...slab,id:'beam',bottom:0,height:1,width:.2,depth:2}
const cases=[
 ['rotated wall',{},[{...pier,yaw:.72}],'OBSTRUCTION'],
 ['footprint clipping',{},[{...pier,z:1.18}],'OBSTRUCTION'],
 ['low beam',{},[{...pier,bottom:1.77}],'HEADROOM'],
 ['hidden post',{},[{...pier,hidden:true}],'OBSTRUCTION'],
 ['starting overlap',{},[{...pier,x:-4}],'OBSTRUCTION'],
 ['end overlap',{},[{...pier,x:4}],'OBSTRUCTION'],
 ['below waist',{},[{...pier,bottom:.55}],'OBSTRUCTION'],
 ['overlap at crown',{},[{...pier,bottom:1.74,height:.01}],'HEADROOM'],
 ['oblique ramp',{yaw:Math.PI/2,rise:5,width:4,depth:10},[],'SLOPE'],
 ['negative grade',{rise:-5},[],'SLOPE'],
 ['short deck',{width:7},[],'NO_FLOOR'],
 ['offset deck',{z:4},[],'NO_FLOOR']
]
for(const [name,base,solids,reason] of cases)test(name,()=>{
 const r=run({revision:name,floors:[floor(base)],solids},line,mobility.standard)
 assert.equal(r.failure?.reason,reason)
})
test('service cart needs enough length to turn',()=>{
 const site={revision:'v1',floors:[slab],solids:[]}
 const route={id:'elbow',points:[[-1,0],[0,0],[0,1]]}
 assert.equal(run(site,route,mobility.cart).failure.reason,'TURN_RADIUS')
 assert.equal(run(site,route,mobility.standard).status,'PASS')
})
test('axle edge and retained clearance',()=>{
 const site={revision:'v1',floors:[floor({depth:.65})],solids:[]}
 assert.equal(run(site,line,mobility.cart).failure.reason,'EDGE')
 assert.equal(run(site,line,mobility.standard).status,'PASS')
})
