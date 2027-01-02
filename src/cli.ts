import {readFileSync} from "node:fs"
import {mobility as profiles,run} from "./core.js"
import {campus,routes,faults,type Fault} from "./site.js"
const [variant="clear",who="standard",detail]=process.argv.slice(2)
const custom=variant.endsWith(".json")?JSON.parse(readFileSync(variant,"utf8")):null
if(!custom && !faults.includes(variant as Fault)) throw Error("Unknown revision")
const site=custom?.site??campus(variant as Fault)
const paths=custom?.routes??routes
if(!Array.isArray(paths)||!paths.length||!Object.hasOwn(profiles,who))throw Error("Invalid input")
const reports=paths.flatMap(route=>[false,true].map(reverse=>run(site,route,profiles[who],reverse)))
console.log(JSON.stringify(detail==="--trace"?reports:reports.map(({trace,signature,...r})=>({...r,ticks:trace.length})),null,2))
if(reports.some(r=>r.failure))process.exitCode=2
