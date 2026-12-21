import {arcFit} from './musical-shape.js'

// Only measured music and the venue's published brief belong here. Keep
// device state, practice assists, audience counts and career state out.
const weights=[30,25,25,20]
const unit=n=>Math.max(0,Math.min(1,n))
export function mixGrade(target,{time,phases,targetError,penalty,gaps,grooveTime,shape}){
  const duration=Math.max(1,time)
  const arc=arcFit(target,phases,unit(1-2.48*targetError/duration))
  const flow=unit(1-3.2*penalty/duration-.06*gaps)
  const groove=unit(grooveTime/duration)
  const dynamics=shape.grade()
  const parts=[arc,flow,groove,dynamics]
  return {
    score:time?Math.round(parts.reduce((n,v,i)=>n+v*weights[i],0)):0,
    metrics:parts.map(v=>time?Math.round(v*100):0),dynamics
  }
}
const pct=n=>Math.round(n*100)+'%'
export function explainMix(target,{time,phases,gaps,conflict,shape}){
  if(!time)return
  const actual=phases.map(p=>p.time?pct(p.sum/p.time):'–')
  const noise=conflict>=1?' About '+Math.round(conflict)+'s of competing rhythms. A tempo ride can also sound like this.':''
  const silence=gaps===0?'No long silences.':gaps+' quiet '+(gaps===1?'gap':'gaps')+' over 2.6s.'
  const tips=[
    'Energy by third · '+actual.join(' → ')+'. The room asked for '+target.map(pct).join(' → ')+'.',
    silence+noise+' Listen for a snare that stays steady through the handoff.',
    'A clear repeating pulse earns groove, even with the bass cut. Try keeping a hat or clap audible as you blend.',
    shape.describe()||'Let two phrases play before comparing their sound. Try trading a melody while the rhythm holds.'
  ]
  return tips.map((tip,i)=>({weight:weights[i],tip}))
}
