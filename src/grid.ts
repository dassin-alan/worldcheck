import type {Box} from "./core.js"
const size=4
const cell=(x:number)=>Math.floor(x/size)
export function local(b:Box,x:number,z:number){
  const c=Math.cos(b.yaw??0), s=Math.sin(b.yaw??0)
  return [(x-b.x)*c-(z-b.z)*s,(x-b.x)*s+(z-b.z)*c]
}
export class Grid {
  private cells=new Map<string,number[]>()
  private wide:number[]=[]
  constructor(private boxes:Box[]){
    boxes.forEach((b,i)=>{
      const r=Math.hypot(b.width,b.depth)/2
      if(r>32||Math.max(Math.abs(b.x),Math.abs(b.z))>1e8){this.wide.push(i);return}
      for(let x=cell(b.x-r);x<=cell(b.x+r);x++)for(let z=cell(b.z-r);z<=cell(b.z+r);z++){
        const key=x+","+z
        if(!this.cells.has(key))this.cells.set(key,[])
        this.cells.get(key)!.push(i)
      }
    })
  }
  query(x:number,z:number,r:number){
    if(r>32||Math.max(Math.abs(x),Math.abs(z))>1e8)return this.boxes
    const ids=new Set(this.wide)
    for(let a=cell(x-r);a<=cell(x+r);a++)for(let b=cell(z-r);b<=cell(z+r);b++){
      for(const i of this.cells.get(a+","+b)??[])ids.add(i)
    }
    return Array.from(ids).sort((a,b)=>a-b).map(i=>this.boxes[i])
  }
  touch(b:Box,x:number,z:number,r:number){
    const [u,v]=local(b,x,z)
    return Math.hypot(Math.max(0,Math.abs(u)-b.width/2),Math.max(0,Math.abs(v)-b.depth/2))<r-1e-8
  }
}
