import {group,icon} from './ui.js'

export function bondMeter(s,key){
  const n=s.hearts[key]||0
  const meter=group('friendHearts')
  meter.setAttribute('role','img')
  meter.setAttribute('aria-label',n+' of 5 friendship hearts')
  for(let i=0;i<5;i++){
    const h=icon('heart')
    if(i<n)h.classList.add('filled')
    meter.append(h)
  }
  return meter
}
