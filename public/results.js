import {button,$,el,group} from './ui.js'
import {pauseReview} from './review.js'
import {stamp} from './engine.js'

// The short version is a pointer into the same evidence as the full report.
export function headline(notes,take,advice){
  const find=tag=>notes.find(n=>n.tag===tag&&n.copy)
  const warning=find('Input')||find('Signal')
  if(warning)return warning
  if(take?.error)return {tag:'Recording',copy:take.error}
  const l=take?.lesson
  if(l?.advice)return {tag:l.name+' · '+l.progress+'/'+l.total,t:l.steps?.at(-1)?.t,copy:l.advice}
  if(take?.clipping>1)return {tag:'Headroom',copy:'The limiter caught the master for '+Math.round(take.clipping)+' seconds. Lower both trims before the next blend.'}
  for(const tag of ['Headroom','Pulse','Level change','Grid','Pad timing','Pacing'])if(find(tag))return find(tag)
  const missed=take?.notes?.find(n=>n.ok===false&&n.copy)
  if(missed)return {tag:'Handoff',t:missed.t,copy:missed.copy}
  if(take?.desktop&&!take.attempts)return {tag:'Try a handoff',copy:'Bring in the other track and let it lead for two seconds. Keep the music going as you cross.'}
  return find('Blend')||find('Layers')||find('Handoff')||find('Try next')||(advice?{tag:'Energy',copy:advice}:null)||find('Floor reaction')||notes.find(n=>n.copy)
}

export function reportView(report,take,names,advice,jump){
  const stats=$('stats'),tabs=$('reportTabs'),spot=$('focusNote'),graph=$('quickGraph')
  const reason=$('scoreReason')
  reason.replaceChildren();reason.hidden=true
  stats.replaceChildren(...report.metrics.map((score,i)=>{
    const meter=el('i')
    meter.style.setProperty('--fill',Math.max(0,Math.min(100,score))+'%')
    const focus=report.breakdown?.[i]
    const item=focus?button('',()=>{
      const open=item.getAttribute('aria-expanded')!=='true'
      for(const node of stats.children)node.setAttribute('aria-expanded',String(node===item&&open))
      reason.hidden=!open
      reason.replaceChildren(el('strong',names[i]+' · '+focus.weight+'% of the score'),el('span',focus.tip))
    },'scoreMeter'):group('scoreMeter')
    if(focus){
      item.setAttribute('aria-controls',reason.id)
      item.setAttribute('aria-expanded','false')
      item.setAttribute('aria-label',names[i]+' '+score+' out of 100. Explain this score.')
      item.title='How '+names[i]+' works'
    }
    item.append(el('span',names[i]),el('b',score),meter)
    return item
  }))
  const receipts=$('receipts'),extras=[...receipts.children].slice(1)
  if(extras.length){
    const details=el('details')
    details.append(el('summary','Rewards & invites  ·  '+extras.length),...extras)
    receipts.append(details)
  }
  $('takeActions').replaceChildren(...$('study').querySelectorAll('.runReceipt'))
  tabs.replaceChildren()
  const pages=[
    ['Summary','Summary',true],
    ['Timeline','Timeline',!!$('review').children.length],
    ['Mix',take?'Mix':'Practice',!!$('study').children.length||!$('setReview').hidden],
    ['Notes','Notes · '+report.notes.length,!!(report.notes.length||$('tracks').textContent||$('coachSummary').textContent)]
  ]
  function choose(id){
    if(id!=='Timeline')pauseReview()
    for(const [name] of pages){
      $('recap'+name).hidden=id!==name
      $('tab'+name)?.setAttribute('aria-pressed',String(id===name))
    }
    $('report').scrollTop=0
  }
  for(const [id,label,show] of pages)if(show){
    const b=button(label,()=>choose(id))
    b.id='tab'+id
    b.setAttribute('aria-controls','recap'+id)
    tabs.append(b)
  }
  choose('Summary')
  spot.replaceChildren()
  const lead=headline(report.notes,take,advice)
  if(lead){
    const words=group('',el('b',lead.tag),el('p',lead.copy))
    spot.append(words)
    if(jump&&Number.isFinite(lead.t))spot.append(button(stamp(Math.max(0,lead.t))+' ↗',()=>jump(lead.t,lead.copy)))
  }
  graph.replaceChildren()
  const original=$('review').querySelector(':scope > canvas')
  if(original){
    const preview=original.cloneNode()
    preview.getContext('2d').drawImage(original,0,0)
    const more=button('',()=>{$('tabTimeline').focus();choose('Timeline')})
    more.setAttribute('aria-label','Explore the timeline')
    more.append(group('quickLegend',el('span','Energy'),el('span','Dancing'),el('b','Timeline ↗')),preview)
    graph.append(more)
  }
}

export function releaseReport(){
  for(const id of ['boothOffer','takeActions','focusNote','reportTabs','quickGraph'])$(id).replaceChildren()
}
