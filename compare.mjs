import {readFileSync} from 'node:fs'
import {district,changeSet} from './dist/districts.js'
import {mobility} from './dist/core.js'
import {isDeepStrictEqual} from 'node:util'
const [before='Station',after='Station',actor='standard']=process.argv.slice(2)
function read(name,closed){
 return name.endsWith('.json')?JSON.parse(readFileSync(name,'utf8')):district(name,closed)
}
const a=read(before,false),b=read(after,true)
if(!isDeepStrictEqual(a.routes,b.routes)||!Object.hasOwn(mobility,actor))throw Error('Require equal routes and a known actor')
const result=changeSet(a.site,b.site,a.routes,mobility[actor])
console.log(JSON.stringify({actor,...result},null,2))
if(result.lost.length)process.exitCode=2
