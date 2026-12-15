import {position,bound,cross} from './prep-plan.js'

const colors=['#a9edff','#ff85c5']
const fill=(ctx,x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
export function drawPrep(view,track,index,plan,now=null,zoom=false){
  const c=view.getContext('2d'),w=view.width,h=view.height
  fill(c,0,0,w,h,'#0c0b18')
  c.font='bold 20px Consolas,monospace';c.textAlign='center'
  if(!track){
    c.fillStyle='#89859c';c.fillText(index?'Cue the incoming record':'Cue the outgoing record',w/2,h*.55)
    return
  }
  const {wave,bass,peak,cue,bpm,hz,length}=track
  const color=colors[index],s=60/bpm
  const span=zoom?Math.min(s*16,length):length
  const start=zoom?bound(cue-span*.29,0,length-span):0
  view.window={start,span}
  const x=t=>Math.round((t-start)*w/span)
  if(plan){
    const end=x(plan.endCues[index])
    fill(c,x(cue),0,end-x(cue),h,index?'#381e3a':'#142a40')
    for(let col=x(cue);col<=Math.min(end,w);col+=2){
      const f=cross(plan,plan.seconds*(col-x(cue))/Math.max(1,end-x(cue)))
      const y=(1-(index?f:1-f))*20
      fill(c,col,y+4,2,3,color)
    }
  }
  const half=h*.35
  for(let j=0;j<w;j++){
    const from=Math.floor((start+j*span/w)*hz),to=Math.min(wave.length,Math.ceil((start+(j+1)*span/w)*hz))
    let p=0,b=0
    for(let i=from;i<to;i++){p=Math.max(p,wave[i]);b=Math.max(b,bass[i])}
    const total=half*Math.sqrt(p/peak),low=half*Math.sqrt(b/peak)
    fill(c,j,h*.53-total,1,Math.max(1,2*total),color)
    fill(c,j,h*.53-low,1,2*low,index?'#bc386c':'#3d87bd')
  }
  const stride=zoom?1:span/s<240?4:16
  for(let n=-Math.ceil((cue-start)/s/stride)*stride;n<(start+span-cue)/s;n+=stride){
    const i=x(cue+s*n)
    fill(c,i,0,n%4?1:2,h,n%4?'#ffffff36':'#ffffff61')
  }
  function line(t,label,ink,y){
    const i=x(t)
    if(i<0||i>w)return
    fill(c,Math.max(0,i-2),0,4,h,ink)
    const width=c.measureText(label).width+13,left=bound(i+4,0,w-width)
    fill(c,left,y,width,26,ink)
    c.fillStyle='#0c0b18';c.fillText(label,left+width*.5,y+20)
  }
  if(plan)line(plan.switchCues[index],plan.style==='trade'?'LOW':plan.style==='cut'?'CUT':'CHECK','#ffca8c',h-26)
  line(cue,position(cue),color,0)
  if(now!=null)line(now,'▶','#e1ff71',h-26)
}
