import {stamp} from './engine.js'
import {tastes,cues} from './audience.js'

export const lessonsByTaste=[
 ['release','Bring the bass down for four bars. Leave a soft hat or percussion loop to count against.'],
 ['drift','Blend for 16 bars. Listen for the two kicks separating as the blend goes on.'],
 ['bass','Swap the low end on a downbeat. Try again with the incoming kick a beat later and compare.'],
 ['phrase','Cut between two hooks on the one. Count the last four beats aloud before the cut.'],
 ['phase','Bring in a second percussion loop quietly. Check the snap of the kick and snare together.'],
 ['release','Give the peak some contrast. Remove one layer for eight beats, then return on the one.'],
 ['stems','Let one vocal finish its line before starting the other. Check the gap with both songs playing.'],
 ['stems','Keep the outgoing vocal while you switch the drums. Mute the incoming lead for one phrase.']
]

const byCount=(a,b)=>b.count-a.count||a.t-b.t
export function responseTable(floor,points){
  if(!floor?.sizes||floor.guests<2)return []
  const valid=points.filter(p=>p.ok&&p.groups)
  if(!valid.length)return []
  return floor.sizes.flatMap((size,id)=>{
    if(!size||!tastes[id])return []
    const avg=valid.reduce((sum,p)=>sum+p.groups[id],0)/(valid.length*size)
    const events=(floor.highlights||[]).filter(q=>q.groups?.[id]>0).map(q=>({...q,count:q.groups[id]})).sort(byCount)
    return [{id,size,name:tastes[id].name,mean:Math.round(avg*100),hits:events}]
  })
}

export function activityAt(points,t,hop,row){
  const width=Math.max(2.25,hop*2.2)
  const read=(a,b)=>{
    let sum=0,n=0
    for(const sample of points){
      if(sample.t<a||sample.t>=b)continue
      if(!sample.groups||!sample.ok)return null
      sum+=sample.groups[row.id];n++
    }
    return n?Math.round(100*sum/n/row.size):null
  }
  return {before:read(t-width,t),after:read(t,t+width),width}
}

export function squares(points,duration,row,n=52){
  const out=[]
  for(let i=0,j=0;i<n;i++){
    const t=duration*i/n
    while(j<points.length-1&&points[j].t<t)j++
    let ok=true,a=0,k=0
    for(let x=j;x<points.length&&points[x].t<=duration*(i+1)/n;x++){
      const item=points[x]
      if(!item.ok||!item.groups){ok=false;break}
      a+=item.groups[row.id];k++
    }
    if(!k&&ok){
      const r=points[j],l=points[j-1],item=l&&t-l.t<r.t-t?l:r
      if(item?.groups&&item.ok){a=item.groups[row.id];k=1}
    }
    out.push(k&&ok?a/k/row.size:null)
  }
  return out
}

export function floorText(floor,points){
  const rows=responseTable(floor,points)
  if(!rows.length)return []
  return ['Reading the room / Simulated. Average share dancing during sampled music, plus the biggest recorded reaction in each group.',...rows.map(row=>{
    const best=row.hits[0]
    const title=row.name+' ('+row.size+')   '+row.mean+'% dancing'
    return title+(best?'   /   '+stamp(best.t)+' '+cues[best.kind]+' · '+best.count+' reacted':'')
  })]
}
