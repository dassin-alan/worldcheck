import {run, type Site, type Box, type Path, type Walker} from "./core.js"
export const names=["Riverside","Station","Old town","Factory","City"]
const box=(id:string,x:number,z:number,width:number,depth:number,bottom:number,height:number,color:number,yaw=0)=>
  ({id,x,z,width,depth,bottom,height,color,yaw})
export function district(name:string,closed=false){
  const kind=names.indexOf(name)
  if(kind<0)throw Error("Unknown district")
  const floors:Box[]=[],solids:Box[]=[],routes:Path[]=[]
  const levels=kind===1?[0,3,6]:[0]
  // Piers, stacked concourses, alleys, loading aisles and a seeded tree.
  const [xs,zs]=[
    [[-6.2,-1.8,1.8,6.2],[-6,-3,0,3,6]],
    [[-6,-2,2,6],[-6,-2,2,6]],
    [[-5.7,-.5,5.3],[-6.5,-4,-1.4,1.3,3.9,6.5]],
    [[-6.5,-3.9,-1.3,1.3,3.9,6.5],[-5.75,0,5.75]],
    [[-6,-3,0,3,6],[-6,-3,0,3,6]],
  ][kind]
  function connected(i:number,j:number,east:boolean){
    if(kind===0&&east)return i===1?j===1||j===3:(i+j)%2===0
    if(kind===2&&east)return i===0?j!==2:j%3!==1
    if(kind===3&&!east)return j===0?i!==0:i!==0&&i!==5
    if(kind!==4)return true
    // Each vertex except the origin has exactly one parent to the west or south.
    const col=i+Number(east),row=j+Number(!east)
    const seed=Math.imul((col*73856093)^(row*19349663)^20270101,2654435761)
    const parentWest=row===0||(col>0&&seed<0)
    return parentWest===east
  }
  const color=[0x548e85,0xbb8944,0xbb6e50,0x648998,0x5171a1][kind]
  for(const y of levels){
    const grid=(x:number,z:number)=>name+"-"+y+"-"+x+"-"+z
    for(const x of xs)for(const z of zs){
      const id=grid(x,z)
      floors.push(box(id,x,z,2,2,y-.2,.2,0xbcc7c8))
      for(const [u,v] of [[xs[xs.indexOf(x)+1],z],[x,zs[zs.indexOf(z)+1]]]){
        if(u===undefined||v===undefined||!connected(xs.indexOf(x),zs.indexOf(z),u!==x))continue
        const key=id+"-to-"+grid(u,v)
        const bridge=kind===0&&u-x>0&&x===xs[1]
        floors.push(box(key,(u+x)/2,(v+z)/2,u===x?2:u-x-2,v===z?2:v-z-2,y-.2,.2,bridge?0xc6a875:0x8eaaab))
        routes.push({id:key,points:[[x,z],[u,v]],startY:y,endY:y})
        if(bridge)for(const sign of [-1,1])solids.push(box("rail-"+sign+key,0,z+sign*.95,u-x-2,.08,y,.6,0x375d62))
        if(kind===3&&x===u)solids.push(box("pipe-"+key,x,(z+v)/2,2,.22,2.45,.22,0xe18a54))
      }
    }
    for(let i=0;i<xs.length-1;i++)for(let j=0;j<zs.length-1;j++){
      const x=(xs[i]+xs[i+1])/2,z=(zs[j]+zs[j+1])/2
      if(kind===0&&i===1)continue
      const h=kind===4?1+((i*19+j*31)%7)*.72:kind===1?2.6:1.4+(i+j)%3*.5
      solids.push(box("block-"+grid(i,j),x,z,Math.min(1.55,xs[i+1]-xs[i]-1.7),Math.min(1.5,zs[j+1]-zs[j]-1.7),y,h,color,kind===2?.32:0))
    }
  }
  if(kind===0)solids.push(box("water",0,0,2,15,-.8,.12,0x3e95c7))
  if(closed){
    const [[x,z],[u,v]]=routes[0].points
    solids.push(box("construction",(x+u)/2,(z+v)/2,x===u?1.95:.16,z===v?1.95:.16,0,2.3,0xec6635))
  }
  const site:Site={revision:name+(closed?"/works":"/open"),floors,solids}
  return {site,routes}
}
export function changeSet(a:Site,b:Site,paths:Path[],actor:Walker){
  const map=(site:Site)=>new Map([...site.floors,...site.solids].map(s=>[s.id,JSON.stringify(s)]))
  const left=map(a),right=map(b)
  const changed=[...new Set([...left.keys(),...right.keys()])].filter(id=>left.get(id)!==right.get(id))
  const lost:string[]=[],recovered:string[]=[],contacts=[]
  for(const path of paths)for(const direction of [false,true]){
    const from=run(a,path,actor,direction),to=run(b,path,actor,direction)
    const edge=path.id+(direction?"/reverse":"/forward")
    if(!from.failure&&to.failure){lost.push(edge);contacts.push({edge,...to.failure})}
    if(from.failure&&!to.failure)recovered.push(edge)
  }
  return {changed,lost,recovered,contacts}
}
export function obstacles(n:number){
  return Array.from({length:n},(_,i)=>box("b"+i,i%40*2,Math.floor(i/40)*2,1,1.4,0,2,0,.01*i))
}

// Reachability here refers only to the tested path network.
export function reachable(site:Site,routes:Path[],actor:Walker,start:string){
  const links=new Map<string,Set<string>>()
  for(const path of routes)for(const reverse of [false,true]){
    const r=run(site,path,actor,reverse)
    if(r.failure)continue
    const first=r.trace[0].support,last=r.trace.at(-1)!.support
    if(!links.has(first))links.set(first,new Set())
    links.get(first)!.add(last)
  }
  if(!links.has(start))return []
  const visited=new Set([start])
  for(const node of visited)for(const target of links.get(node)??[])visited.add(target)
  return [...visited].sort()
}
