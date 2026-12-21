import {dollars,dollarRange} from './money.js'
import {feedKind} from './virtual-dj.js'
import {el,button,group,icon,$} from './ui.js'
import {canPlan,plans,bookingPay,payRange,playedFee,showcasePay,available,invite,helpers,contacts,skipChallenge,rivalScore} from './career.js'
import {rooms} from './engine.js'
import {trials,trialTip,supportsTrial} from './trials.js'
import {canVisit} from './visits.js'
import {bondMeter} from './friend-meter.js'
import {portrait} from './portrait.js'

// Choices go through the same checks as the street and booking settlement.
// Looking at someone here is a preview. Replacing a helper takes a separate click.
export function gigPlan({s,room,save,refresh,commitments}){
  const dialog=$('plans'),tabs=$('planTabs'),list=$('planList'),brief=$('planBrief')
  const src=feedKind($('source').value),minutes=+$('length').value,venue=rooms[room]
  const short=src==='arcade'||minutes<5
  const team=Object.keys(helpers).filter(key=>canVisit(s,key)||s.support===key)
  let selected=s.support||team.find(key=>available(s,key))||team[0]
  const more=el('details','','specialTerms')
  more.open=!!plans[s.plan]?.need
  const pages=[['Terms','vinyl',terms],['Support','heart',support],['Challenges','goal',challenges]]
  const show=(i,focus=false)=>{
    for(const [j,node] of [...tabs.children].entries())node.setAttribute('aria-pressed',String(j===i))
    list.hidden=i===2;$('planChallenges').hidden=i!==2
    pages[i][2]();sync()
    if(focus)tabs.children[i].focus()
    dialog.scrollTop=0
  }
  function sync(){
    const pair=s.support?contacts[s.support].name:''
    const trial=supportsTrial(s.trial,src)?trials[s.trial].name:''
    const quote=bookingPay(s,room,minutes,src)
    const price=short?'Open decks · up to '+dollars(showcasePay(room)):payRange(s,room,minutes,src)+' at '+venue.pass+'+ pts'
    brief.replaceChildren(group('termsPay',el('b',price),el('span',dollars(s.credits)+' in wallet')),
      el('p',short?'No rebooking. Plans below apply to a longer gig.':
        '5 min at '+venue.pass+' pts · '+dollars(playedFee(quote,{music:300},minutes))+'  /  Finish bonus · '+dollars(quote.finish)+' included'))
    const flags=[s.plan!==0,!!pair,!!trial||!!Object.keys(s.promises).length]
    for(const [i,node] of [...tabs.children].entries()){
      node.classList.toggle('hasPick',flags[i])
      node.setAttribute('aria-label',pages[i][0]+(flags[i]?' · active':''))
    }
  }
  function terms(){
    list.replaceChildren()
    if(short){list.append(el('p','Choose a 10, 30 or 60 minute booking to set your terms.'));return}
    more.replaceChildren(el('summary','Plans with friends'))
    for(const [i,p] of plans.entries()){
      const allowed=canPlan(s,i)
      const b=button('',()=>{
        if(!canPlan(s,i))return
        s.plan=i;save();refresh();sync()
        for(const v of list.querySelectorAll('.planChoice'))v.setAttribute('aria-pressed',String(v===b))
      },'planChoice')
      b.id='planChoice'+i
      b.setAttribute('aria-pressed',String(i===s.plan))
      b.disabled=!allowed
      const pay=score=>bookingPay(s,room,minutes,src,score,i).total
      const floor=pay(venue.pass),best=pay(100)
      const quote=allowed?dollarRange(floor,best):p.need?'2 ♥ · '+contacts[p.need].name:'Need '+dollars(p.cost)
      const title=i===5?p.title+' · Beat '+rivalScore(s,room):p.title
      const detail=p.need&&s.support===p.need?contacts[p.need].name+' is already helping you. Release them under Support first.':p.desc
      b.append(group('termsPay',el('b',title),el('span',quote)),el('small',detail))
      ;(p.need?more:list).append(b)
    }
    list.append(more,el('p','Estimates start at '+venue.pass+' points. Below that, the venue pays 65% of its base fee.','termsNote'))
  }
  function support(){
    list.replaceChildren()
    if(!team.length){
      list.append(el('p','Meet people in the city to invite someone to a gig.'))
      return
    }
    const options=group('supportFaces'),detail=group('helperDetails')
    function preview(key){
      selected=key
      for(const btn of options.children)btn.setAttribute('aria-pressed',String(btn.dataset.key===key))
      const helper=helpers[key],name=contacts[key].name
      const current=s.support===key,allowed=current||available(s,key)
      const label=current?'Release '+name:s.support?'Replace '+contacts[s.support].name+' with '+name:'Invite '+name
      const confirm=button(label,()=>{
        if(!invite(s,key))return
        save();refresh();sync();preview(key)
        $('confirmSupport').focus({preventScroll:true})
      },current?'':'primary')
      confirm.id='confirmSupport'
      const who=group('termsPay',el('b',name+' · '+helper.label),bondMeter(s,key))
      detail.replaceChildren(who,el('p',helper.note))
      if(!allowed)detail.append(el('span',plans[s.plan].need===key?'Already on the bill. Change your terms to invite them.':'Two hearts needed. Chat in the city or invite them over.','termsNote'))
      else detail.append(confirm)
    }
    for(const key of team){
      const {name,color}=contacts[key]
      const b=button('',()=>preview(key),'helperPick')
      b.append(portrait(key,s.look.artist,color),el('b',name))
      b.dataset.key=key;options.append(b)
    }
    list.append(options,detail)
    preview(selected)
  }
  function challenges(){
    const trial=$('trial')
    trial.replaceChildren(new Option('Free mix',''))
    for(const [key,v] of Object.entries(trials)){
      if(supportsTrial(key,src))trial.add(new Option(v.name,key))
    }
    trial.value=supportsTrial(s.trial,src)?s.trial:''
    const hint=()=>$('trialTip').textContent=trial.value?trialTip(trial.value,src):'Pick a technique for a bonus. Missing it has no penalty.'
    trial.onchange=()=>{s.trial=trial.value;hint();save();refresh();sync()}
    hint()
    const requests=$('commitments')
    requests.replaceChildren(commitments(s,src==='arcade',key=>{
      skipChallenge(s,key);save();challenges();sync();trial.focus({preventScroll:true})
    }))
    requests.querySelector('h3').textContent='From your texts'
  }
  tabs.replaceChildren()
  for(const [i,[label,glyph]] of pages.entries()){
    const b=button(label,()=>show(i))
    b.id='gigTab'+i;b.prepend(icon(glyph));tabs.append(b)
    b.onkeydown=e=>{
      if(!['ArrowRight','ArrowLeft'].includes(e.key))return
      e.preventDefault();show((i+(e.key==='ArrowRight'?1:pages.length-1))%pages.length,true)
    }
  }
  if(!dialog.open)dialog.showModal()
  show(0,true)
}
