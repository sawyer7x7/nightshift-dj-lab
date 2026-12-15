import {$,el,button,group} from './ui.js'
// Re-check the same authoritative price on commit, including grouped colors.
export function checkout(s,heading,items,commit,copy='',extras){
  const dialog=$('checkout'),total=items.reduce((a,i)=>a+i.cost,0)
  const lines=group('checkItems',...items.map(x=>group('costLine',group('',el('strong',x.name),el('small',x.category||'')),el('b',x.cost+' CR'))))
  const ok=button('Buy · '+total+' CR',()=>{
    if(total>s.credits||!commit(total)){status.textContent='Price or balance changed. Close and review before buying again.';return}
    dialog.close()
  },'primary')
  const status=el('p',total>s.credits?'Earn '+(total-s.credits)+' more CR to afford this.':copy)
  status.setAttribute('role','status')
  ok.disabled=total>s.credits
  const actions=group('guestActions',button('Go back',()=>dialog.close()),ok)
  const info=group('costLine checkoutTotal',el('span',s.credits+' CR available'),el('strong',total<=s.credits?s.credits-total+' CR left':total+' CR total'))
  dialog.replaceChildren(el('div','Confirm purchase · game credits','caption'),el('h2',heading),lines,info,status,actions)
  if(extras)dialog.append(extras)
  dialog.showModal()
}
