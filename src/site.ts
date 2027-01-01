import type {Box,Site,Point,Path} from "./core.js"

export const faults=["clear","lintel","step","pinch","gap","barrier","steep","low-canopy"] as const
export type Fault=typeof faults[number]
export function campus(fault:Fault="clear"):Site {
  if(!faults.includes(fault)) throw Error("Unknown variant")
  const floors:Box[]=[], solids:Box[]=[]
  function pad(id:string,x:number,z:number,w:number,d:number,y=0,rise=0){
    floors.push({id,x,z,width:w,depth:d,bottom:y-.32,height:.32,rise,color:y||rise?0xe9b986:0xe3decc})
  }
  function block(id:string,x:number,z:number,width:number,depth:number,bottom:number,height:number,
                 color=0x537878, hidden=false){
    solids.push({id,x,z,width,depth,bottom,height,color,hidden})
  }
  pad("court",-4,0,6,13)
  for(const z of [-4,0,4]){
    pad("approach"+z,0,z,2,2.4)
    if(z===-4){
      const h=fault==="steep"?2.1:.6
      pad("ramp",3,z,4,2.4,0,h)
      pad("studio",6.5,z,3,3,h)
    } else if(z===0){
      for(let i=0;i<4;i++) pad("step"+i,1.5+i,z,1,2.4,(i+1)*.14+(fault==="step"?.32:0))
      pad("gallery",6.5,z,3,3,.56+(fault==="step"?.32:0))
    } else {
      if(fault!=="gap") pad("bridge",3,z,4,2.4)
      pad("garden",6.5,z,3,3)
    }
    for(const sign of [-1,1]){
      block("rail"+z+"-"+sign,3,z+sign*1.17,4,.13,-.25,1.28)
      block("wing"+z+"-"+sign,7,z+sign*1.4,2,.2,-.2,2.2)
    }
    block("wall"+z,7.9,z,.18,3,0,2.5,0x345364)
  }
  for(const sign of [-1,1]){
    block("gate"+sign,0,sign*.93,.36,.54,0,2.55)
    block("channel"+sign,3,4+sign*(fault==="pinch"?.36:.9),1.8,.24,0,.6,0xdc8752)
  }
  block("lintel",0,0,.38,2.4,fault==="lintel"?1.52:2.28,.27,0xe8874b)
  block("canopy",0,-4,.6,2.3,fault==="low-canopy"?1.9:2.38,.25,0xe8874b)
  if(fault==="barrier") block("hidden-proxy",2.8,-4,.16,1.82,.24,1.6,0xe44c38,true)
  return {revision:"quay-1/"+fault,floors,solids}
}
export const routes:Path[]=[]
for(const [i,z] of [-4,0,4].entries()){
  const entry:Point=[-3.5,z],end:Point=[6.8,z]
  for(const [j,origin] of [[-6,z],[-5,z+1],[-5,z-1],[-4,0]].entries()){
    routes.push({id:["Studio","Gallery","Garden"][i]+"-"+(j+1),
      points:[origin as Point,[origin[0],z],entry,end]})
  }
}
