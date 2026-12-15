// Model performances are actual mixes of the exported records. The analyzer
// receives only the mono result and the pair, never these settings.
export function renderBlend(pair,masters,{late=0,entry=96,out=32,incoming=32,lead=1.137,nudge=0}={}){
  const [a,b]=masters,rate=a.rate,step=60*rate/pair.bpm
  const head=Math.round(rate*lead),start=head+Math.round(entry*step+late*rate)
  const samples=new Float32Array(start+b.frames)
  let x=0,y=0
  const cut=1-Math.exp(-2*Math.PI*205/rate)
  for(let i=0;i<samples.length;i++){
    const ai=i-head,bi=i-start,t=bi/step,amount=Math.max(0,Math.min(1,t/64))
    const A=ai<0||ai>=a.frames?0:(a.left[ai]+a.right[ai])*.5
    // Accelerate B over four beats for the correction exercise.
    const u=Math.min(1,Math.max(0,(t-26)/4))
    const at=bi-nudge*rate*(1-u*u*(3-2*u)),k=Math.floor(at),f=at-k
    const B=k<0?0:((b.left[k]+b.right[k])*(1-f)+((b.left[k+1]||0)+(b.right[k+1]||0))*f)*.5
    x+=cut*(A-x);y+=cut*(B-y)
    samples[i]=.91*((1-amount)*(A-(t>=out?.93:0)*x)+amount*(B-(t<incoming?.93:0)*y))
  }
  return samples
}
export const examples={
  aligned:{name:'Clean blend'},early:{name:'Early entrance',late:-.068},late:{name:'Late entrance',late:.075},both:{name:'Bass overlap',incoming:4,out:60},dip:{name:'Bass gap',out:24,incoming:40},nudge:{name:'Jog correction',nudge:.062}
}
