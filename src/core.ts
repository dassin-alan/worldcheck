// Units are metres. A horizontal disk and vertical interval represent the walker.
export type Point = [number, number]
export type Box = {id:string, x:number, z:number, width:number, depth:number,
  bottom:number, height:number, color:number, rise?:number, hidden?:boolean}
export type Site = {revision:string, floors:Box[], solids:Box[]}
export type Walker = {height:number, radius:number, step:number, slope:number}
export type Path = {id:string, points:Point[]}
export const profiles:Record<string,Walker> = {
  standard:{height:1.78,radius:.29,step:.22,slope:.42},
  small:{height:1.35,radius:.21,step:.17,slope:.35},
  tall:{height:2.04,radius:.42,step:.24,slope:.42}
}
export type Frame = {x:number,y:number,z:number,tick:number}
export const HZ=60, SPEED=1.8
const EPS=1e-8
function support(b:Box,x:number,z:number) {
  if (Math.abs(x-b.x)>b.width/2+EPS || Math.abs(z-b.z)>b.depth/2+EPS) return -Infinity
  return b.bottom+b.height+(b.rise??0)*((x-b.x)/b.width+.5)
}
function touches(b:Box,x:number,z:number,r:number){
  const dx=Math.max(0,Math.abs(x-b.x)-b.width/2)
  const dz=Math.max(0,Math.abs(z-b.z)-b.depth/2)
  return dx*dx+dz*dz<r*r-EPS
}
export function run(site:Site, route:Path, actor:Walker, reverse=false) {
  const points=route.points.slice()
  if(reverse) points.reverse()
  if(!site.revision || !route.id || points.length<2 ||
    points.some(p=>p.length!==2 || !p.every(Number.isFinite)) ||
    [actor.radius,actor.height,actor.step,actor.slope].some(v=>!Number.isFinite(v)||v<=0) ||
    actor.radius<SPEED/HZ) throw Error("Invalid route or walker")
  for(const b of [...site.floors,...site.solids]){
    if(!b.id || ![b.x,b.z,b.bottom,b.height,b.width,b.depth,b.rise??0].every(Number.isFinite) ||
       b.width<=0||b.depth<=0||b.height<=0) throw Error("Invalid geometry")
  }
  // Store the complete input signature so a changed collider cannot reuse old evidence.
  const signature=JSON.stringify([site,route,actor,reverse,HZ,SPEED])
  const trace:Frame[]=[]
  function sample(x:number,z:number) {
    const prev=trace.at(-1)
    let y=-Infinity, floor:Box|undefined
    for(const b of site.floors){
      const h=support(b,x,z)
      if(h>y){floor=b;y=h}
    }
    const frame={x,y:floor?y:(prev?.y??0),z,tick:trace.length}
    const fail=(reason:string,object:string)=>({reason,object,...frame})
    if(!floor) return fail("NO_FLOOR","void")
    if(Math.abs(floor.rise??0)/floor.width>actor.slope+EPS) return fail("SLOPE",floor.id)
    if(prev && Math.abs(y-prev.y)>actor.step+EPS)
      return fail(y>prev.y?"STEP_UP":"DROP",floor.id)
    for(const b of site.solids) {
      if(y+actor.height<=b.bottom+EPS || y>=b.bottom+b.height-EPS || !touches(b,x,z,actor.radius)) continue
      return fail(b.bottom>y+actor.height*.5?"HEADROOM":"OBSTRUCTION",b.id)
    }
    trace.push(frame)
    return null
  }
  let failure=sample(...points[0])
  for(let i=1;i<points.length&&!failure;i++){
    const [x,z]=points[i-1],dx=points[i][0]-x,dz=points[i][1]-z
    const n=Math.ceil(Math.hypot(dx,dz)*HZ/SPEED)
    if(n+trace.length>100000) throw Error("Route exceeds step budget")
    for(let j=1;j<=n&&!failure;j++) failure=sample(x+dx*j/n,z+dz*j/n)
  }
  return {revision:site.revision,route:route.id,reverse,signature,trace,failure,
    status:failure?"BLOCKED":"PASS"}
}
export function compare(before:ReturnType<typeof run>, after:ReturnType<typeof run>) {
  if(before.route!==after.route||before.reverse!==after.reverse) throw Error("Different routes")
  return {sameInputs:before.signature===after.signature,from:before.status,to:after.status,
    regression:before.status==="PASS"&&after.status==="BLOCKED"}
}
