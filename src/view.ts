import * as T from "three"
import { SVGRenderer } from "three/examples/jsm/renderers/SVGRenderer.js"
import {names,district} from "./districts.js"
import {campus,routes as quay,faults,type Fault} from "./site.js"
import {run,mobility as profiles,compare,type Box,HZ} from "./core.js"

const scene=new T.Scene()
const camera=new T.OrthographicCamera(-11,11,9,-9,.1,100)
const eye=new T.PerspectiveCamera(60,880/720,.04,200)
const renderer=new SVGRenderer()
renderer.setSize(880,720)
renderer.setPrecision(2)
renderer.setClearColor(new T.Color(0x102634),1)
document.querySelector("main")!.append(renderer.domElement)
function el(id:string){return document.getElementById(id) as HTMLInputElement}
function options(id:string,items:string[]){
  items.forEach(s=>el(id).append(new Option(s,s)))
}
let routes=quay
options("zone",["Quay",...names])
options("route",routes.map(r=>r.id))
options("actor",Object.keys(profiles))
options("fault",[...faults])
el("network").disabled=true
let angle=.66, timer=0
function draw(){
  camera.position.set(Math.sin(angle)*18,18,Math.cos(angle)*18)
  camera.lookAt(0,0,0)
  const mode=el("camera").value
  if(mode==="Map") renderer.render(scene,camera)
  else renderer.render(scene,eye)
}
function mesh(shape:T.BufferGeometry,x:number,y:number,z:number,color:number){
  const m=new T.Mesh(shape,new T.MeshLambertMaterial({color}))
  m.position.set(x,y,z)
  scene.add(m)
  return m
}
const supports=new Map<string,T.MeshLambertMaterial>()
function place(b:Box){
  const box=new T.BoxGeometry(b.width,b.height,b.depth)
  if(b.rise){
    const p=box.attributes.position
    for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+b.rise*(p.getX(i)/b.width+.5))
    box.computeVertexNormals()
  }
  const m=mesh(box,b.x,b.bottom+b.height/2,b.z,b.color)
  m.rotation.y=b.yaw??0
  supports.set(b.id,m.material)
  if(b.hidden){m.material.transparent=true;m.material.opacity=.4}
}
function refresh(){
  cancelAnimationFrame(timer)
  scene.traverse(o=>{if(o instanceof T.Mesh||o instanceof T.Line){o.geometry.dispose();o.material.dispose()}})
  scene.clear()
  supports.clear()
  const route=routes.find(r=>r.id===el("route").value)!
  const actor=profiles[el("actor").value],reverse=el("reverse").checked
  const zone=el("zone").value, demo=zone==="Quay"
  const site=demo?campus(el("fault").value as Fault):district(zone,el("fault").value==="Construction").site
  const reference=demo?campus():district(zone).site
  const report=run(site,route,actor,reverse)
  const base=run(reference,route,actor,reverse)
  const diff=compare(base,report)
  const sun=new T.DirectionalLight(0xfff1d9,2.15)
  sun.position.set(-4,10,4)
  scene.add(sun,new T.AmbientLight(0xffffff,1.6))
  const show=(b:Box)=>!el("isolate").checked||zone!=="Station"||
    Math.abs(b.bottom-(route.startY??0))<1
  site.floors.filter(show).forEach(place)
  site.solids.filter(show).forEach(place)
  if(demo)for(const z of [-5.6,5.6])for(const x of [-6,-3,-1.6]){
    mesh(new T.CylinderGeometry(.08,.1,1,6),x,.5,z,0x674435)
    mesh(new T.ConeGeometry(.56,1.55,7),x,1.42,z,0x339986)
  }
  const points=report.trace.map(p=>new T.Vector3(p.x,p.y+.045,p.z))
  scene.add(new T.Line(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color:0x008978,linewidth:4})))
  const f=report.failure
  if(f)mesh(new T.SphereGeometry(.26,10,8),f.x,f.y+.35,f.z,0xfa3928)
  const body=mesh(new T.CylinderGeometry(actor.radius*.76,actor.radius,actor.height*.72,9),0,0,0,0x184dae)
  const head=mesh(new T.SphereGeometry(actor.height*.14,10,7),0,0,0,0xffb359)
  const info=el("info")
  info.textContent=site.revision+"  /  "+(diff.regression?"REGRESSION":report.status)
  info.className=f?"fail":""
  el("result").textContent=f?f.reason+" · "+f.object+" · tick "+f.tick+" · XYZ "+
    [f.x,f.y,f.z].map(n=>n.toFixed(2)).join(", "):"Route clear · "+report.trace.length+" samples"
  const tested=performance.now()
  let count=0
  for(const path of routes){
    const clear=[false,true].filter(d=>!run(site,path,actor,d).failure).length
    count+=clear
    if(!el("network").checked||demo||path.startY!==route.startY)continue
    const line=path.points.map(([x,z])=>new T.Vector3(x,(path.startY??0)+.075,z))
    scene.add(new T.Line(new T.BufferGeometry().setFromPoints(line),new T.LineBasicMaterial({
      color:clear===2?0x007a71:0xed442c, linewidth:clear===2?2:5
    })))
  }
  el("total").textContent=count+" / "+routes.length*2
  el("result").textContent+=" · Sweep "+(performance.now()-tested).toFixed(0)+" ms"
  const start=performance.now()
  const scrub=el("time")
  scrub.max=String(Math.max(0,report.trace.length-1))
  let lastSupport:T.MeshLambertMaterial|undefined
  let firstPaint=0,intervals=0
  el("fps").textContent="Measuring replay…"
  function pose(i:number){
    scrub.value=String(i)
    el("frame").textContent=i+" / "+scrub.max
    const p=report.trace[i]??f!
    lastSupport?.emissive.setHex(0)
    lastSupport=supports.get(p.support)
    lastSupport?.emissive.setHex(0x886100)
    el("support").textContent="Support · "+p.support+" / "+p.y.toFixed(2)+" m"
    body.position.set(p.x,p.y+actor.height*.36,p.z)
    head.position.set(p.x,p.y+actor.height*.86,p.z)
    const first=el("camera").value==="First person"
    body.visible=head.visible=!first
    const from=report.trace[Math.max(0,i-1)]??p,to=report.trace[i+1]??p
    const delta=new T.Vector3(to.x-from.x,0,to.z-from.z).normalize()
    if(!delta.length())delta.x=1
    eye.position.set(p.x,p.y+actor.height*.88+(first?0:2.4),p.z).addScaledVector(delta,first?0:-3.4)
    eye.lookAt(p.x+delta.x*3,p.y+actor.height*.75,p.z+delta.z*3)
    draw()
  }
  scrub.oninput=()=>{cancelAnimationFrame(timer);el("fps").textContent="Paused";pose(+scrub.value)}
  function animate(now:number){
    const max=+scrub.max
    // rAF timestamps are milliseconds and can predate the captured start.
    const elapsed=Math.max(0,now-start)
    const i=Math.min(max,Math.max(0,Math.floor(elapsed*HZ*2/1000)))
    pose(i)
    if(elapsed>0){
      if(firstPaint===0) firstPaint=now
      else if(now>firstPaint) el("fps").textContent=(++intervals*1000/(now-firstPaint)).toFixed(1)+" fps · local replay"
    }
    if(i<max)timer=requestAnimationFrame(animate)
  }
  animate(start)
}
el("zone").onchange=()=>{
  const zone=el("zone").value
  routes=zone==="Quay"?quay:district(zone).routes
  el("network").disabled=zone==="Quay"
  el("route").replaceChildren()
  el("fault").replaceChildren()
  options("route",routes.map(r=>r.id))
  options("fault",zone==="Quay"?[...faults]:["Open","Construction"])
  refresh()
}
for(const id of ["network","camera","isolate","actor","reverse","route","fault"])el(id).onchange=refresh
el("play").onclick=refresh
el("turn").onclick=()=>{angle+=Math.PI/3;draw()}
el("fault").onchange=()=>{
  if(el("zone").value!=="Quay"){el("route").value=routes[0].id;refresh();return}
  const k=el("fault").value
  el("route").value=(["lintel","step"].includes(k)?"Gallery":["pinch","gap"].includes(k)?"Garden":"Studio")+"-1"
  if(k==="low-canopy")el("actor").value="tall"
  refresh()
}
refresh()
