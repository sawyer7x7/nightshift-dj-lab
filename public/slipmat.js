import {teachers,workshops} from './workshops.js'
const tau=Math.PI*2,{cos,sin}=Math
// Same original artwork on the workshop sleeve and both spinning platters.
export function paintMat(g,w,h,item){
  const idx=workshops.indexOf(item)
  const [a,b,d]=item.colors
  const circle=(r,fill=null,line=null,weight=1,x=0,y=0)=>{
    g.beginPath();g.arc(x,y,r,0,tau)
    if(fill){g.fillStyle=fill;g.fill()}
    if(line){g.strokeStyle=line;g.lineWidth=weight;g.stroke()}
  }
  const stroke=(color,width,from,to)=>{
    g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(...from);g.lineTo(...to);g.stroke()
  }
  g.save();g.translate(w/2,h/2);g.scale(w/512,h/512)
  circle(255,d);g.clip()
  for(let k=0;k<26;k++)circle(124+k*5,null,k%2?'#00000016':'#ffffff0e',2)
  g.save()
  if(idx===0||idx===5){
    const n=idx===0?12:17
    for(let j=0;j<n;j++){
      g.rotate(tau/n)
      g.strokeStyle=j%2?a:b;g.lineWidth=idx?5:8
      g.beginPath();g.ellipse(0,95,idx?60:32,idx?114:123,idx?.65:.22,0,tau);g.stroke()
    }
  }else if(idx===1||idx===3){
    const n=idx===1?17:10
    for(let j=0;j<n;j++){
      const r=72+j*(idx===1?9.5:15)
      g.rotate(.29);g.lineWidth=idx===1?5:10;g.strokeStyle=j%4===0?'#fff3c7':j%2?a:b
      g.beginPath();g.arc(0,0,r,-2.56,2.56);g.stroke()
      circle(7,j%2?b:a,null,1,-r,0)
    }
  }else if(idx===2||idx===6){
    for(let j=0;j<44;j++){
      const length=167+38*sin(j*tau*4/44)+14*cos(j*tau*12/44)
      g.rotate(tau/44)
      stroke(j%2?b:a,idx===2?12:7,[0,79],[idx===2?0:84,length])
      if(j%4===0)circle(8,'#fff0c0',null,1,0,213)
    }
  }else{
    for(let j=0;j<18;j++){
      const f=j/18*tau
      const r=idx===4?122+41*sin(f*3):140
      circle(j%3?53:82,j%2?a:b,d,4,r*cos(f),r*sin(f))
      circle(17,d,null,1,r*cos(f),r*sin(f))
      circle(6,'#fff3db',null,1,r*cos(f),r*sin(f))
    }
  }
  g.restore()
  circle(245,null,a,7);circle(235,null,b,3);circle(94,d,'#ffeacc',6)
  circle(84,a);circle(80,d)
  g.textAlign='center';g.font='900 italic 27px Segoe UI, sans-serif';g.fillStyle='#fff7de'
  g.fillText(item.mentor==='vinyl'?'BEA':item.mentor.toUpperCase(),0,-21,138)
  g.font='bold 17px monospace';g.fillStyle=b;g.fillText('N S    0'+(idx+1),0,41)
  circle(11,b);circle(6,'#141321')
  for(let j=0;j<52;j++){
    const f=j*tau/52
    circle(j%4?1.6:3.7,'#fff1cf',null,1,248*cos(f),248*sin(f))
  }
  g.restore()
}
export function turntables(rig,matId,y,z,d,scale){
  const mat=teachers[matId]
  if(!mat)return null
  const size=d*scale*1.677
  return [1,-1].map(k=>{
    const disk=rig.surface(k*.599*scale,y+.083,z+.015*scale,size,size,256,256,(g,w,h)=>paintMat(g,w,h,mat),0,true).m
    disk.material.alphaTest=.5;disk.material.transparent=false
    disk.rotation.set(-Math.PI*.5,0,Math.PI)
    return disk
  })
}
