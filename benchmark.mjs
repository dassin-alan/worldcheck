import {cpus,totalmem} from 'node:os'
import {Grid} from './dist/grid.js'
import {obstacles,names,district,changeSet} from './dist/districts.js'
import {mobility} from './dist/core.js'
import {strict as assert} from 'node:assert'
const result={cpu:cpus()[0]?.model,ramBytes:totalmem(),node:process.version,platform:process.platform,measurements:[],closures:{}}
for(const n of [1000,10000,100000]){
 const all=obstacles(n),start=performance.now(),grid=new Grid(all)
 const indexed=performance.now()
 const sample=direct=>Array.from({length:80},(_,i)=>{
   const x=i%40*2,z=i*13%(n/40)*2
   return (direct?all:grid.query(x,z,.42)).filter(b=>grid.touch(b,x,z,.42)).map(b=>b.id)
 })
 const hits=sample(false),done=performance.now(),baseline=sample(true)
 assert.deepEqual(hits,baseline)
 result.measurements.push({n,buildMs:indexed-start,indexMs:done-indexed,linearMs:performance.now()-done,heapBytes:process.memoryUsage().heapUsed})
}
for(const name of names){
 const {site,routes}=district(name)
 result.closures[name]=changeSet(site,district(name,true).site,routes,mobility.standard)
}
console.log(JSON.stringify(result,null,2))
