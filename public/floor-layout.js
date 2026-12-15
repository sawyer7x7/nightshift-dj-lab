import {random} from './audience.js'
const {sin}=Math
export function layout(room,seed){
  const r=random(seed+room*301)
  const width=[6,10,13,13,19,8,15,17][room],rows=[4,7,8,9,13,6,10,11][room]
  const list=[]
  for(let j=0;j<rows;j++)for(let i=0;i<width;i++){
    if(r()<[.1,.046,.20,.29,.03,.14,.05,.11][room]&&(j>0||i<width*.3||i>width*.7))continue
    const x=(i-(width-1)/2)*(room===0?1.02:1.06)+(r()-.5)*.265+sin(j*1.05)*.2
    const z=-4.87+j*1.076+r()*.474
    list.push({x,z,row:j,angle:(r()-.5)*.59+Math.atan2(x,z+8.2)*.79})
  }
  return list
}
