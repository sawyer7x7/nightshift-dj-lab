import {onClock,moveName} from './set-route.js'
import {reminder} from './prep-plan.js'
import {$} from './ui.js'
import {stamp} from './engine.js'

// A small, user-requested document above the DJ window. Only copies text
// and meters from this tab. It never reads a different window or sends MIDI.
export function miniBooth({current,warn}){
  const opener=$('miniOpen')
  const feature=window.documentPictureInPicture
  const desktop=navigator.userAgent.includes('Electron/')
  let active=null,panel=null,next=0,opening=false
  function availability(q){
    opener.hidden=!q?.coach||!(desktop||feature?.requestWindow)
    if(!q?.coach)close()
  }
  function close(){
    const child=active
    panel=active=null;next=0
    opener.setAttribute('aria-pressed','false')
    if(child&&!child.closed)child.close()
  }
  opener.onclick=async()=>{
    if(active){close();return}
    const session=current()
    if(!session?.coach||opening)return
    opening=true
    try{
      const child=desktop?window.open('','nightshift-mini','popup,width=410,height=266'):
        await feature.requestWindow({width:410,height:266})
      if(!child)throw Error('Mini booth could not open')
      if(session!==current()){child.close();return}
      active=child
      active.addEventListener('pagehide',()=>{if(active===child)close()},{once:true})
      panel=build(child.document)
      opener.setAttribute('aria-pressed','true')
      next=0
    }catch{
      close()
      warn('Mini booth unavailable. Try the Coach panel or keep Nightshift beside VirtualDJ.')
    }finally{opening=false}
  }
  function build(doc){
    doc.title='Nightshift · Mini booth'
    const style=doc.createElement('style')
    style.textContent=css
    doc.head.append(style)
    const nodes={}
    function add(parent,tag,id,text=''){
      const el=doc.createElement(tag)
      el.id=id;el.textContent=text
      parent.append(el);nodes[id]=el
      return el
    }
    const top=add(doc.body,'header','head')
    add(top,'b','logo','NIGHTSHIFT')
    add(top,'span','clock')
    const row=add(doc.body,'div','row')
    add(row,'strong','state')
    add(row,'b','value')
    add(add(doc.body,'div','meter'),'div','level')
    add(doc.body,'div','song')
    add(doc.body,'div','grid')
    const gig=add(doc.body,'div','gig')
    add(gig,'progress','rebook').setAttribute('aria-label','Rebooking progress')
    add(gig,'span','target')
    gig.hidden=true
    add(doc.body,'p','tip')
    const controls=add(doc.body,'footer','controls')
    const actions={setNext:'Next ›',phraseAnchor:'B · Set one',markAnchor:'M · Mark',tap:'Tap BPM',forceStart:'Start now',startGuest:'Start clock',lastGuest:'Last track',guestBlend:'B · Count',guestBass:'M · Lows',takeGuest:'My mix is in'}
    for(const [id,label] of Object.entries(actions)){
      const button=add(controls,'button',id,label)
      button.onclick=()=>{
        if(button.disabled||button.hidden||!current()?.coach)return
        $(id).click()
        next=0
      }
    }
    doc.addEventListener('keydown',e=>{
      const cues=current()?.warmup?{m:'guestBass',b:'guestBlend',t:'tap'}:{m:'markAnchor',b:'phraseAnchor',t:'tap'}
      const b=nodes[cues[e.key.toLowerCase()]]
      if(!b||e.repeat||e.ctrlKey||e.metaKey||e.altKey||b.hidden||b.disabled)return
      b.click();e.preventDefault()
    })
    return nodes
  }
  function update(n,q,s,ds,power,moving,guests){
    if(!panel||n<next||!q?.coach)return
    next=n+.09
    const p=panel,c=q.coach,t=q.time,pre=q.warmup||q.waiting
    const words=c.lines(t,s,ds)
    const phrase=c.count.read(t)
    const heat=Math.round(power*100)
    const text=(id,copy)=>{if(p[id].textContent!==copy)p[id].textContent=copy}
    text('clock',q.waiting?'Clock paused':q.warmup?'Guest · score paused':stamp(t)+(q.booked?' / '+stamp(q.duration):'')+' · '+($('clock').textContent.split('·').slice(1).join('·').trim()||'Listening'))
    text('state',s.lost?'Input lost':q.warmup?$('guestNow').textContent:q.waiting?'Waiting for music':$('reaction').textContent)
    text('value',!s.pulse||s.lost?'—':heat+'% · '+(moving||0)+'/'+guests+' dancing')
    p.level.style.width=(s.lost?0:heat)+'%'
    const cheer=!pre&&s.pulse&&!s.lost&&!$('floorToast').hidden?$('floorToast'):null
    p.song.classList.toggle('cheer',!!cheer)
    text('song',cheer?cheer.firstChild.textContent+' · '+cheer.lastChild.textContent:
      q.warmup?$('guestPos').textContent:q.waiting?'Bring up your master':$('song').textContent)
    p.gig.hidden=!!pre||!q.awards?.paid
    if(!p.gig.hidden){
      p.rebook.value=q.awards.progress()
      text('target',$('bookingStatus').textContent+(q.awards.tips?' · $'+q.awards.tips:''))
    }
    const mix=q.warmup&&q.relay?.last&&q.live
    text('grid',mix?(q.relay.plan?.clock||'B · Count '+$('guestBars').value+' bars from your first beat'):pre?$('signal').textContent:words.sub)
    if(mix){
      text('guestBlend',q.relay.plan?'B · Restart':'B · Count')
      text('guestBass',q.relay.plan?.eq!=null?'✓ EQ read':q.relay.plan?.trade!=null?'✓ Marked':'M · Lows')
    }
    const line=phrase?'Bar '+phrase.bar+'/'+phrase.bars+' · Beat '+phrase.beat+(phrase.guess?' est.':'')+'   /   ':''
    text('tip',q.warmup?$('guestTip').textContent:q.waiting?$('moment').textContent:c.count.paused||line+(q.prep?reminder(q.prep,phrase):words.tip))
    const list=q.follow&&!pre?q.follow:null
    p.setNext.hidden=!list||list.internal||list.reference||!list.steps[list.current+1]
    p.setNext.disabled=p.setNext.hidden
    if(list){
      const {track,next:up,active:mixing,elapsed,left}=list.state(t)
      const plan=mixing?'Blending · '+mixing.cut.title:up?(track?'Next '+onClock(left)+' · ':'First · ')+up.cut.title:'Closer · '+onClock(left)
      text('grid',plan)
      if(!p.setNext.hidden)text('setNext',track?'Next ›':'First ›')
      if(!s.lost){
        const tip=list.internal?'Listen to the master.':mixing?(elapsed<mixing.focus?'Midpoint in '+onClock(mixing.focus-elapsed):'A out in '+onClock(mixing.at+mixing.move.seconds-elapsed)):up?.move?moveName(up.move)+' · Cue A at '+onClock(up.move.aCue):'Listen for one clear groove.'
        text('tip',line+(list.internal?document.querySelector('.runHint')?.textContent||tip:tip))
      }
    }
    for(const id of ['startGuest','lastGuest','guestBlend','guestBass','takeGuest','forceStart','markAnchor','phraseAnchor','tap']){
      const source=$(id)
      const visible=id==='guestBlend'||id==='guestBass'?mix:id==='forceStart'?!!q.waiting:id.endsWith('Guest')?q.warmup:!pre
      p[id].hidden=!visible||source.hidden||mix&&id==='startGuest'
      p[id].disabled=source.disabled
    }
    if(!pre){
      const saved=c.marks.at(-1)
      text('markAnchor',saved&&t-saved.t<2?'✓ '+stamp(saved.t):'M · Mark '+c.marks.length+'/12')
      text('phraseAnchor',phrase?'B · New one':'B · Set one')
    }
  }
  return {update,availability}
}

const css=`
  :root{color-scheme:dark;font:600 12px/1.4 "Segoe UI",sans-serif;color:#f6f5eb;background:#0e0c1b}
  body{margin:0;box-sizing:border-box;padding:12px 15px;background:radial-gradient(ellipse at top left,#272049 0,transparent 74%);min-height:100vh;display:flex;gap:6px;flex-flow:column}
  header,#row,footer{display:flex;align-items:center;justify-content:space-between;gap:6px}
  #logo{font:bold italic 14px/1 "Arial Black",sans-serif;color:#dcfe66;letter-spacing:-.5px}
  #clock,#grid,#value{font:600 11px/1.4 Consolas,monospace;font-variant-numeric:tabular-nums;color:#8af5e7}
  #clock{text-align:right;color:#e8e5fa}
  #state{text-transform:uppercase;font:900 italic 20px/1.18 "Arial Black",sans-serif;letter-spacing:-.6px;min-width:0}
  #state,#song,#grid{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
  #song{color:#e2e1f3;font-size:12px}
  #song.cheer,#gig{color:#dcfe66}
  #gig:not([hidden]){display:flex;gap:9px;align-items:center;font:600 11px/1.3 Consolas,monospace}
  #rebook{height:6px;flex:1;min-width:25px;max-width:108px;accent-color:#dcfe66}
  #value{white-space:nowrap}
  #meter{background:#353145;height:4px;border-radius:3px;overflow:hidden}
  #level{background:linear-gradient(90deg,#82ffe6,#dcfe66);height:100%;transition:width .14s}
  p{margin:1px 0 3px;color:#fff2bc;line-height:1.35}
  footer{margin-top:auto;justify-content:start;flex-wrap:wrap}
  button{background:#231f36;border:1px solid #4c4860;color:#fffcf4;font:700 12px/1.2 "Segoe UI",sans-serif;padding:8px 10px;cursor:pointer;border-radius:5px}
  footer:has(#setNext:not([hidden])) button{padding:7px}
  button:hover{border-color:#cdfff2}
  button:disabled{opacity:.45;cursor:default}
  button#markAnchor,button#takeGuest{background:#dcfe66;color:#181724;border-color:transparent}
  @media(max-height:230px){body{padding:7px 11px;gap:3px}#state{font-size:16px}}
  @media(max-width:330px){body{padding:8px}button{padding:6px 5px}#logo{display:none}}
`
