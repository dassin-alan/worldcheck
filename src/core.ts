import {Grid,local} from "./grid.js"
// Units are metres. A horizontal disk and vertical interval represent the walker.
export type Point = [number, number]
export type Box = {id:string, x:number, z:number, width:number, depth:number,
  bottom:number, height:number, color:number, rise?:number, hidden?:boolean, yaw?:number}
export type Site = {revision:string, floors:Box[], solids:Box[]}
export type Walker = {height:number, radius:number, step:number, slope:number,turnRadius?:number}
export type Path = {id:string, points:Point[],startY?:number,endY?:number}
export const profiles:Record<string,Walker> = {
  standard:{height:1.78,radius:.29,step:.22,slope:.42},
  small:{height:1.35,radius:.21,step:.17,slope:.35},
  tall:{height:2.04,radius:.42,step:.24,slope:.42}
}
export const mobility:Record<string,Walker> = {
  ...profiles,
  wheelchair:{height:1.34,radius:.38,step:.025,slope:.085,turnRadius:.8},
  bicycle:{height:1.85,radius:.35,step:.055,slope:.18,turnRadius:1.8},
  cart:{height:2.1,radius:.57,step:.06,slope:.15,turnRadius:2.2}
}
export type Frame = {x:number,y:number,z:number,tick:number,support:string}
export const HZ=60, SPEED=1.8
const EPS=1e-8
function support(b:Box,x:number,z:number) {
  const [u,v]=local(b,x,z)
  if (Math.abs(u)>b.width/2+EPS || Math.abs(v)>b.depth/2+EPS) return -Infinity
  return b.bottom+b.height+(b.rise??0)*(u/b.width+.5)
}
export function run(site:Site, route:Path, actor:Walker, reverse=false) {
  const points=route.points.slice()
  if(reverse) points.reverse()
  if((actor.turnRadius!==undefined && (!Number.isFinite(actor.turnRadius)||actor.turnRadius<=0))||!site.revision || !route.id || points.length<2 ||
    points.some(p=>p.length!==2 || !p.every(Number.isFinite)) ||
    [actor.radius,actor.height,actor.step,actor.slope].some(v=>!Number.isFinite(v)||v<=0) ||
    actor.radius<SPEED/HZ) throw Error("Invalid route or walker")
  const ids=new Set<string>()
  for(const b of [...site.floors,...site.solids]){
    if(ids.has(b.id)) throw Error("Duplicate geometry")
    ids.add(b.id)
    if(!b.id || ![b.x,b.z,b.bottom,b.height,b.width,b.depth,b.yaw??0,b.rise??0].every(Number.isFinite) ||
       b.width<=0||b.depth<=0||b.height<=0) throw Error("Invalid geometry")
  }
  // Store the complete input signature so a changed collider cannot reuse old evidence.
  const signature=JSON.stringify([site,route,actor,reverse,HZ,SPEED])
  const contract=JSON.stringify([route,actor,reverse,HZ,SPEED])
  const initial=reverse?route.endY:route.startY
  const target=reverse?route.startY:route.endY
  if([initial,target].some(v=>v!==undefined&&!Number.isFinite(v)))throw Error("Invalid route elevation")
  const trace:Frame[]=[]
  const space=new Grid(site.solids)
  const floorGrid=new Grid(site.floors)
  function sample(x:number,z:number) {
    const prev=trace.at(-1)
    const origin=prev?.y??initial
    const layers=floorGrid.query(x,z,0).map(b=>({b,h:support(b,x,z)}))
      .filter(t=>Number.isFinite(t.h))
      .sort((a,b)=>b.h-a.h||a.b.id.localeCompare(b.b.id))
    const reached=origin===undefined?layers:layers.filter(t=>Math.abs(t.h-origin)<=actor.step+EPS)
    const chosen=reached[0]??layers.slice().sort((a,b)=>Math.abs(a.h-origin!)-Math.abs(b.h-origin!))[0]
    const floor=chosen?.b,y=chosen?.h??origin??0
    const frame={x,y,z,tick:trace.length,support:floor?.id??"void"}
    const fail=(reason:string,object:string)=>({reason,object,...frame})
    if(!floor) return fail("NO_FLOOR","void")
    if(!prev&&initial===undefined&&layers.some(t=>y-t.h>actor.step+EPS))
      return fail("AMBIGUOUS_START",floor.id)
    if(Math.abs(floor.rise??0)/floor.width>actor.slope+EPS) return fail("SLOPE",floor.id)
    if(!reached.length)return fail(y>origin!?"STEP_UP":"DROP",floor.id)
    for(const {b,h} of layers){
      if(h<=y+EPS||h-b.height>=y+actor.height-EPS)continue
      return fail(h-b.height>y+actor.height*.5?"HEADROOM":"STEP_UP",b.id)
    }
    for(const b of space.query(x,z,actor.radius)) {
      if(y+actor.height<=b.bottom+EPS || y>=b.bottom+b.height-EPS || !space.touch(b,x,z,actor.radius)) continue
      return fail(b.bottom>y+actor.height*.5?"HEADROOM":"OBSTRUCTION",b.id)
    }
    if(actor.turnRadius){
      const half=actor.radius*.78
      const supported=[[half,0],[-half,0],[0,half],[0,-half]].every(([u,v])=>
        floorGrid.query(x+u,z+v,0).some(b=>Math.abs(support(b,x+u,z+v)-y)<=actor.step+actor.slope*half+EPS))
      if(!supported)return fail("EDGE",floor.id)
    }
    trace.push(frame)
    return null
  }
  let failure=sample(...points[0])
  for(let i=1;i<points.length&&!failure;i++){
    const [x,z]=points[i-1],dx=points[i][0]-x,dz=points[i][1]-z
    if(actor.turnRadius&&i>1){
      const ux=x-points[i-2][0],uz=z-points[i-2][1]
      const a=Math.hypot(ux,uz),b=Math.hypot(dx,dz)
      if(a*b>EPS){
        const cos=Math.max(-1,Math.min(1,(dx*ux+dz*uz)/(a*b)))
        if(actor.turnRadius*Math.tan(Math.acos(cos)/2)>Math.min(a,b)+EPS){
          failure={...trace[trace.length-1],tick:trace.length,reason:"TURN_RADIUS",object:route.id}
          break
        }
      }
    }
    const n=Math.ceil(Math.hypot(dx,dz)*HZ/SPEED)
    if(!Number.isFinite(n)||n+trace.length>100000) throw Error("Route exceeds step budget")
    for(let j=1;j<=n&&!failure;j++) failure=sample(x+dx*j/n,z+dz*j/n)
  }
  if(!failure&&target!==undefined){
    const last=trace.at(-1)!
    if(Math.abs(last.y-target)>EPS){
      trace.pop()
      failure={...last,reason:"WRONG_LEVEL",object:last.support}
    }
  }
  return {revision:site.revision,route:route.id,reverse,signature,contract,trace,failure,
    status:failure?"BLOCKED":"PASS"}
}
export function compare(before:ReturnType<typeof run>, after:ReturnType<typeof run>) {
  if(!before.contract||before.contract!==after.contract||before.route!==after.route||before.reverse!==after.reverse) throw Error("Different routes")
  return {sameInputs:before.signature===after.signature,from:before.status,to:after.status,
    regression:before.status==="PASS"&&after.status==="BLOCKED"}
}
