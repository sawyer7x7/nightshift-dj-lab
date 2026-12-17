import {dollars} from './money.js'
import {$,el,button,group} from './ui.js'
// Re-check the same authoritative price on commit, including grouped colors.
export function checkout(s,heading,items,commit,copy='',extras){
  const dialog=$('checkout'),total=items.reduce((a,i)=>a+i.cost,0)
  const lines=group('checkItems',...items.map(x=>group('costLine',group('',el('strong',x.name),el('small',x.category||'')),el('b',dollars(x.cost)))))
  const ok=button('Buy · '+dollars(total),()=>{
    if(total>s.credits||!commit(total)){status.textContent='Price or balance changed. Close and review before buying again.';return}
    dialog.close()
  },'primary')
  const status=el('p',total>s.credits?'Earn '+dollars(total-s.credits)+' more to afford this.':copy)
  status.setAttribute('role','status')
  ok.disabled=total>s.credits
  const actions=group('guestActions',button('Go back',()=>dialog.close()),ok)
  const info=group('costLine checkoutTotal',el('span',dollars(s.credits)+' available'),el('strong',total<=s.credits?dollars(s.credits-total)+' left':dollars(total)+' total'))
  dialog.replaceChildren(el('div','Confirm purchase · in-game cash','caption'),el('h2',heading),lines,info,status,actions)
  if(extras)dialog.append(extras)
  dialog.showModal()
}
