import {visits,canVisit,completeVisit} from './visits.js'
import {contacts,available,invite,helpers,plans} from './career.js'
import {padById} from './arcade.js'
import {$,button} from './ui.js'

export function hangout({s,showScreen,navigate,goHome,start,save}){
  let who,reply=''
  function paint(){
    const guest=contacts[who],info=visits[who],hearts=s.hearts[who]||0
    const eligible=s.lastVisit!==s.night&&hearts<5
    $('visitStatus').textContent='Night '+s.night+'   /   '+guest.name+'   ·   '+'♥'.repeat(hearts)+'♡'.repeat(5-hearts)
    $('visitName').textContent=info.title
    $('visitLine').textContent='“'+(reply||info.hello)+'”'
    const actions=$('visitOptions')
    const jam=button('Play together · 32s ↗',()=>start(true,who),'primary')
    jam.title=info.pads.map(id=>padById[id][2]).join(' · ')
    actions.replaceChildren(jam)
    const talk=button(info.ask,()=>{
      reply=info.answer
      if(completeVisit(s,who))save()
      paint()
    })
    if(!reply)actions.append(talk)
    const planned=s.support===who
    if(planned||available(s,who)){
      const add=button(planned?'✓ Helping next gig':'Ask for support',()=>{
        if(!planned&&s.support&&add.textContent!=='Replace '+contacts[s.support].name+'?'){
          add.textContent='Replace '+contacts[s.support].name+'?';return
        }
        if(invite(s,who)){save();paint()}
      })
      add.title=planned?'Remove from next gig':helpers[who].note
      actions.append(add)
    }
    actions.append(button('Home',goHome))
    $('visitHint').textContent=eligible?'Talk for one heart, or play together and land three cues for two hearts. One visit earns hearts each night.':
      plans[s.plan]?.need===who?'You already have plans with '+guest.name+' tonight.':
      hearts>=2?helpers[who].label+' · '+helpers[who].note:'Two hearts unlock gig support. Visit after your next gig for more.'
  }
  function open(key){
    if(!canVisit(s,key))return
    who=key;reply='';navigate('visiting')
    showScreen(8,{visitor:who,section:'visit'})
    $('camera').hidden=true
    window.scrollTo(0,0);paint()
  }
  function finish(game,done){
    const gain=done?completeVisit(s,who,game.hits):0
    if(done){reply=visits[who].takeaway;save()}
    paint()
    const name=contacts[who].name
    return {name,copy:done?(gain?'+'+gain+' heart'+(gain===1?'':'s')+' with '+name+'. ':'')+reply:
      'Finish the mix with at least two attempts and one matching cue. You can try again anytime.'}
  }
  return {open,finish}
}
