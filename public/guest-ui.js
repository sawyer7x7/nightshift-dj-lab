import {$,button,group,el} from './ui.js'
import {acts,starts,handover,totalBeats,loopIn,printedBeats,labelFor} from './lineups.js'
import {cueBar} from './relay.js'
import {sleeve,stampCue} from './vinyl.js'
import {printGuest} from './booth.js'
import {guestState,guestControls} from './audio.js'

export function guestUI({configure,unselect,getSession}){
  let draft,source,fromHome,saving=false
  const panel=$('lineup'),stage=$('guestConsole')
  const tabs=(items,selected,apply)=>group('segmented',...items.map(([value,label])=>{
    const b=button(label,()=>{apply(value);display();$('lineup').querySelector('[data-pick="'+value+'"]')?.focus({preventScroll:true})})
    b.setAttribute('aria-pressed',selected===value);b.dataset.pick=value;return b
  }))
  async function download(b,status){
    if(saving)return
    saving=true;b.disabled=true;b.textContent='Rendering…';status.textContent='Writing a local stereo WAV at 44.1 kHz…'
    try{
      const {data,file}=await printGuest(draft.key,draft.short,true)
      const a=el('a')
      a.href=URL.createObjectURL(new Blob([data],{type:'audio/wav'}));a.download=file
      document.body.append(a);a.click();a.remove()
      setTimeout(()=>URL.revokeObjectURL(a.href),30000)
      status.textContent='WAV ready · Check your downloads. Keep the NS code in the title.'
    }catch(error){status.textContent='Could not create WAV. '+error.message}
    finally{saving=false;b.textContent='Save WAV ↓';b.disabled=false}
  }
  function display(){
    const {key,short}=draft,act=acts[key],live=source!=='arcade',offset=short?starts[2]:0
    panel.style.setProperty('--act',act.color)
    const card=group('guestArtists',...Object.entries(acts).map(([id,person])=>{
      const b=button('',()=>{draft.key=id;display();$('guestPick-'+id).focus({preventScroll:true})},'guestArtist')
      b.id='guestPick-'+id;b.setAttribute('aria-pressed',key===id);b.style.setProperty('--act',person.color)
      b.append(sleeve(id),group('',el('b',person.name),el('small',person.style),el('small',person.bpm+' BPM · '+person.code)))
      return b
    }))
    const header=group('rowTitle',group('',el('div','Guest mixes  /  Nightshift Originals','caption'),el('h2','Back-to-back')),button('×',()=>panel.close(),'x'))
    header.lastChild.setAttribute('aria-label','Close back-to-back')
    const trackList=group('trackList',...act.tracks.map((title,i)=>{
      const skip=short&&i<2
      return group(skip?'dim':'',el('small','0'+(i+1)),el('b',title),el('span',skip?'Skip':stampCue(starts[i]-offset,act.bpm)))
    }))
    const info=group('setList',el('div',act.key+'  /  '+labelFor(key,short),'mono'),el('p','“'+act.intro+'”'),trackList,
      group('guestCues',...[[handover,'Mix in'],[loopIn,'Loop 32'],[totalBeats,'End']].map(([pos,label])=>group('',el('small',label),el('b',stampCue(pos-offset,act.bpm))))))
    const guide=group('guestGuide',el('div','Your setup','caption'),
      tabs([['window','VDJ window'],['live','Live input'],['arcade','Play here']].filter(([id])=>id!=='window'||!navigator.userAgent.includes('Electron/')),source,v=>source=v),
      tabs([[false,'3 tracks'],[true,'Closer only']],short,v=>draft.short=v))
    if(live){
      const find=el('label','','guestAuto'),box=el('input')
      box.type='checkbox';box.checked=draft.matchSound!==false;box.id='guestFind'
      box.onchange=()=>{draft.matchSound=box.checked}
      find.append(box,document.createTextNode('Follow this WAV by sound · original BPM'))
      guide.append(find,el('p','1. Save the WAV. Load it on one VirtualDJ deck and check the first kick against the grid.'),
        el('p',source==='live'?'2. In Inputs, choose a clean master feed. Connect deck data for automatic cues.':'2. Connect deck data in Inputs if available. Share the VirtualDJ window with audio when starting.'),
        el('p','3. Start listening here, then play the WAV. Mix out on the FLX10. Set the last 32-beat loop in VirtualDJ if needed.'))
    }else{
      guide.append(el('p',act.story),el('p','Play the last record against yours. The closer loops while you practise. Move the fader, swap lows with W and finish on the next downbeat.'),
        el('p','Try Q for a guided 8-bar blend or R for a cut. Your first record follows the guest tempo and key.'))
    }
    const hint=el('small',live?'Only your master plays. Matching is local. Confirm the handoff yourself without deck data.':'Your set clock and score begin when the guest fades out.','downloadNote')
    hint.setAttribute('role','status')
    const file=button('Save WAV ↓',()=>download(file,hint))
    const open=button(fromHome?'Choose venue ↗':'Add to gig ↗',()=>{
      panel.close();configure({...draft},source)
    },'primary')
    const cancel=button('Solo set',()=>{panel.close();unselect()})
    panel.replaceChildren(header,card,group('guestGrid',info,guide),group('guestFooter',hint,group('guestActions',cancel,file,open)))
  }
  function open(pick,current,home=false){
    fromHome=home;draft=pick?{...pick}:{key:'ren',short:false}
    source=['live','window','arcade'].includes(current)?current:'window'
    if(source==='window'&&navigator.userAgent.includes('Electron/'))source='live'
    display();panel.showModal();panel.scrollTop=0
  }
  function move(name,v){
    const q=getSession(),r=q?.relay
    if(!r||r.done)return
    if(!r.live){guestControls(name,v);return}
    if(name==='take')r.confirm()
    if(name==='clock')r.manual(q.time,r.short)
    if(name==='last')r.manual(q.time,true)
  }
  function start(r){
    stage.hidden=!r;document.body.classList.toggle('relay',!!r)
    $('end').textContent=r?'Leave warm-up':'End set'
    if(!r)return
    stage.style.setProperty('--act',r.act.color)
    $('guestLive').hidden=!r.live;$('guestGame').hidden=r.live
    $('guestName').textContent=r.act.name;$('guestArt').replaceChildren(sleeve(r.key,200))
    $('guestFader').value=0
    draw(r)
  }
  function draw(r){
    const act=r.act,waiting=r.mode==='wait',third=r.last
    const g=r.live?null:guestState(),inLoop=g&&g.beat>=totalBeats
    const title=waiting?'Waiting for '+labelFor(r.key,r.short):act.tracks[r.track]
    const left=Math.ceil(Math.max(0,handover-r.beat)/4)
    const label=waiting?'Play the WAV on your deck':r.ended?'File ended · waiting for you':inLoop?'Final 8 bars · looping':!third?'Record '+(r.track+1)+' / 3':'Closer · bar '+cueBar(r.beat-starts[2])+' / 32'
    $('guestNow').textContent=title
    const via=r.mode==='deck'?'D'+r.guestId+' · '+(r.grid?'grid':r.sound?'WAV match':'estimated'):
      r.mode==='sound'?r.sound?'WAV match':'last match':r.mode==='manual'?'manual':'listening'
    $('guestPos').textContent=label+'  /  '+(r.live?via:Math.round(r.bpm)+' BPM')
    const plan=r.plan
    const canCount=r.live&&third
    $('blendDrill').hidden=!canCount
    if(canCount){
      $('guestCount').textContent=plan?plan.clock:'Optional · Start on your first downbeat'
      const dots=$('guestDots')
      dots.hidden=!plan||plan.lost||plan.position>=plan.goal
      if(!dots.hidden)for(let i=0;i<4;i++)dots.children[i].classList.toggle('playing',i===Math.floor(plan.position)%4)
      $('guestBlend').disabled=!r.signal||!!r.error
      $('guestBlend').textContent=plan?'B · Restart':'B · Count blend'
      $('guestBass').disabled=!plan||plan.lost||!r.signal||!!r.error||plan.eq!=null
      $('guestBass').textContent=plan?.eq!=null?'✓ EQ read':plan?.trade!=null?'✓ Marked':'M · Mark lows'
    }
    $('guestProgress').style.width=waiting?'0%':Math.min(100,100*(r.beat-r.origin)/printedBeats(r.short))+'%'
    let hint=r.ready?act.intro:'Mix point in '+left+(left===1?' bar':' bars')+'. Cue your first record and listen for the one.'
    if(r.live){
      $('startGuest').hidden=r.mode==='manual'||r.mode==='deck'&&r.grid
      $('lastGuest').hidden=r.last&&r.mode!=='wait'
      $('takeGuest').disabled=!r.canConfirm
      $('startGuest').textContent=r.mode==='sound'?'Manual clock':'Start guest clock'
      if(waiting)hint=r.finding?'Play the selected WAV at its original BPM. Allow a few seconds for a match, or use the manual clock.':'Keep the NS code in the title for deck sync. Without deck data, start the clock when you press play.'
      if(!r.signal&&!waiting)hint='No master signal. Check Inputs before taking the floor.'
      else if(r.error)hint=r.error
      else if(plan&&canCount)hint=plan.cue
      else if(r.last&&!r.ended&&+$('guestBars').value*4>totalBeats-r.beat)hint='That count runs past the end. Loop the final 32 beats on your deck, or try a shorter blend.'
      else if(r.last&&r.mode==='deck'&&r.lock&&r.otherId)hint='Both decks are live. Ease the guest out when you’re ready.'
      else if(r.mode==='sound'&&!r.sound&&!third)hint='Match paused. Check the WAV and tempo. You can also set the closer manually when you hear it.'
      else if(r.mode==='sound'&&r.sound&&r.ready)hint=r.beat>=loopIn-8?'Loop the last 32 beats on your deck if needed. Confirm after the guest is off.':'Blend on your deck. Confirm when the guest is off and your mix is playing alone.'
      else if(r.mode==='sound'&&r.sound&&!r.ready)hint='Mix point in '+left+(left===1?' bar.':' bars.')+' Cue your track and listen for the one.'
      else if(r.canConfirm)hint='Guest off air? Confirm when only your track is playing.'
      else if(r.beat>=loopIn-8&&!waiting)hint='Set a 32-beat loop in VirtualDJ if you need more time.'
    }else if(g){
      $('skipGuest').hidden=third;$('guestMix').hidden=!third
      const value=Math.round(g.displayShare*100)
      if(+$('guestFader').value!==value)$('guestFader').value=value
      $('guestLow').textContent=g.swapped?'Lows · you':g.lowAt!=null?'Swap queued':'Lows · guest'
      $('guestFader').disabled=$('fastBlend').disabled=$('fastCut').disabled=g.end!==null
      $('tradeLow').disabled=g.end!==null||g.lowAt!=null
      if(third)hint=g.end!=null?'Your set starts in '+Math.max(1,Math.ceil(g.end-g.beat))+(g.end-g.beat<=1?' beat.':' beats.')+' Get ready.':
        g.enter>g.beat?'Your record comes in on the next bar.':g.share>0?'Trade the bass once, then fade all the way right to take the floor.':'Ride the fader, or press Q for an 8-bar blend. The final 8 bars loop.'
    }
    $('guestTip').textContent=hint
  }
  const keys={q:'blend',w:'swap',r:'cut'}
  function key(e){
    const r=getSession()?.relay
    if(!r||r.done||!r.last)return false
    const k=e.key.toLowerCase()
    if(r.live){
      if(e.repeat||!['b','m'].includes(k))return false
      $(k==='b'?'guestBlend':'guestBass').click();e.preventDefault();return true
    }
    if(k===','||k==='.'){move('fade',Math.min(1,Math.max(0,+$('guestFader').value/100+(k===','?-.08:.08))));e.preventDefault();return true}
    if(!keys[k])return false
    if(!e.repeat)move(keys[k]);e.preventDefault();return true
  }
  for(const [id,type] of Object.entries({startGuest:'clock',lastGuest:'last',takeGuest:'take',skipGuest:'skip',fastBlend:'blend',fastCut:'cut',tradeLow:'swap'})){
    $(id).onclick=()=>move(type)
  }
  $('guestBars').onchange=()=>$('guestBars').blur()
  $('guestBlend').onclick=()=>{
    const r=getSession()?.relay
    if(!r||r.done)return
    r.count(+$('guestBars').value);draw(r)
  }
  $('guestBass').onclick=()=>{
    const r=getSession()?.relay
    if(!r?.plan||r.done||!r.signal)return
    r.plan.mark();draw(r)
  }
  $('guestFader').oninput=e=>move('fade',+e.target.value/100)
  return {open,start,draw,key}
}
