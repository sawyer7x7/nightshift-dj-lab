import {stageCalls,partAt} from './show-calls.js'
export const signatures=['roll','jack','rock','shuffle','salsa','wave','disco','heelToe']
export const auditions=[
  {name:'Try moves…'},
  {name:'My groove'},
  {name:'Glide',style:'glide'},
  {name:'Floor shuffle',style:'shuffle'},
  {name:'Disco',style:'disco'},
  {name:'Vogue',style:'vogue'},
  {name:'Body wave',style:'liquid'},
  {name:'Salsa',style:'salsa'},
  {name:'Lace step',style:'lace'},
  {name:'Footwork',style:'charleston'},
  ...stageCalls.map((c,i)=>({name:c.name,call:i}))
]
export function audition(p,m,which,t){
  const step=auditions[which]
  if(!step||!which)return
  const local=t*123/60,age=local%8
  if(step.style)m.style=m.old=step.style
  if(step.call!=null){
    const c=p.cue??={id:step.call,lead:true,hand:1,offset:0,delay:0,amp:1}
    c.age=age;c.amount=partAt(c,age)
  }
  return local
}
