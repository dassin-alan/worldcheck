import * as T from "three"
import { SVGRenderer } from "three/examples/jsm/renderers/SVGRenderer.js"
import {campus,routes,faults,type Fault} from "./site.js"
import {run,profiles,compare,type Box,HZ} from "./core.js"

const scene=new T.Scene()
const camera=new T.OrthographicCamera(-11,11,9,-9,.1,100)
const renderer=new SVGRenderer()
renderer.setSize(880,720)
renderer.setPrecision(2)
renderer.setClearColor(new T.Color(0x102634),1)
document.querySelector("main")!.append(renderer.domElement)
function el(id:string){return document.getElementById(id) as HTMLInputElement}
function options(id:string,items:string[]){
  items.forEach(s=>el(id).append(new Option(s,s)))
}
options("route",routes.map(r=>r.id))
options("actor",Object.keys(profiles))
options("fault",[...faults])
let angle=.66, timer=0
function draw(){
  camera.position.set(Math.sin(angle)*18,18,Math.cos(angle)*18)
  camera.lookAt(0,0,0)
  renderer.render(scene,camera)
}
function mesh(shape:T.BufferGeometry,x:number,y:number,z:number,color:number){
  const m=new T.Mesh(shape,new T.MeshLambertMaterial({color}))
  m.position.set(x,y,z)
  scene.add(m)
  return m
}
function place(b:Box){
  const box=new T.BoxGeometry(b.width,b.height,b.depth)
  if(b.rise){
    const p=box.attributes.position
    for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+b.rise*(p.getX(i)/b.width+.5))
    box.computeVertexNormals()
  }
  const m=mesh(box,b.x,b.bottom+b.height/2,b.z,b.color)
  if(b.hidden){m.material.transparent=true;m.material.opacity=.4}
}
function refresh(){
  cancelAnimationFrame(timer)
  scene.traverse(o=>{if(o instanceof T.Mesh||o instanceof T.Line){o.geometry.dispose();o.material.dispose()}})
  scene.clear()
  const route=routes.find(r=>r.id===el("route").value)!
  const actor=profiles[el("actor").value],reverse=el("reverse").checked
  const site=campus(el("fault").value as Fault)
  const report=run(site,route,actor,reverse)
  const base=run(campus(),route,actor,reverse)
  const diff=compare(base,report)
  const sun=new T.DirectionalLight(0xfff1d9,2.15)
  sun.position.set(-4,10,4)
  scene.add(sun,new T.AmbientLight(0xffffff,1.6))
  site.floors.forEach(place)
  site.solids.forEach(place)
  for(const z of [-5.6,5.6])for(const x of [-6,-3,-1.6]){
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
  const count=routes.flatMap(r=>[false,true].map(d=>run(site,r,actor,d))).filter(r=>!r.failure).length
  el("total").textContent=count+" / 24"
  const start=performance.now()
  function animate(now:number){
    const i=Math.min(report.trace.length-1,Math.floor((now-start)*HZ*2))
    const p=report.trace[i]??f!
    body.position.set(p.x,p.y+actor.height*.36,p.z)
    head.position.set(p.x,p.y+actor.height*.86,p.z)
    draw()
    if(i<report.trace.length-1)timer=requestAnimationFrame(animate)
  }
  animate(start)
}
for(const id of ["actor","reverse","route","fault"])el(id).onchange=refresh
el("play").onclick=refresh
el("turn").onclick=()=>{angle+=Math.PI/3;draw()}
el("fault").onchange=()=>{
  const k=el("fault").value
  el("route").value=(["lintel","step"].includes(k)?"Gallery":["pinch","gap"].includes(k)?"Garden":"Studio")+"-1"
  if(k==="low-canopy")el("actor").value="tall"
  refresh()
}
refresh()
