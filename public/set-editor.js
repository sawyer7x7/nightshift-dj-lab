import {el,group} from './ui.js'
import {generated,playable,techniques,timing,keyCode,harmonyNames,fullTitle,span} from './set-model.js'
import {trimSeconds,moveName,rateLabel,cueLine} from './set-route.js'
import {seconds} from './set-import.js'
import {input,choose,label,action} from './set-tools.js'
export function setEditor({item,prev,tab,move,drop,attach,estimate,change:commit,selectTab,drill,notice}){
  let t=item.cut
  const original=generated(t)
  const change=(fields,draw=false)=>{const step=commit(fields,draw);t=step.cut;return step}
  const root=group('setEditor')
  const tabs=group('setTabs')
  for(const [i,title] of ['Track','Transition'].entries()){
    const key=i?'Entry':'Details'
    const b=action(key,title,()=>selectTab(i))
    b.setAttribute('aria-pressed',String(tab===i))
    tabs.append(b)
  }
  const pin=action('Pin',t.pin?'Pinned':'Pin slot',()=>change({pin:!t.pin},true))
  pin.title='Keep this slot when suggesting an order'
  pin.setAttribute('aria-pressed',String(t.pin))
  const up=action('Up','↑',()=>move(-1)),down=action('Down','↓',()=>move(1))
  up.setAttribute('aria-label','Move track up');down.setAttribute('aria-label','Move track down')
  up.disabled=item.i===0;down.disabled=!item.hasNext
  const remove=action('Remove','Remove',drop)
  root.append(group('setBar',tabs,group('setArrange',pin,up,down,remove)))
  function fail(c,message,value){
    c.value=value
    notice(message,true)
  }
  const footer=group('setTrackFoot')
  if(!tab){
    const title=input('Title',t.title,140),artist=input('Artist',t.artist,120)
    const bpm=input('Bpm',t.bpm||'',8),length=input('Duration',t.length?trimSeconds(t.length):'',12)
    const key=input('Key',t.key,20)
    const energy=choose('Energy',[[0,'Rate…'],...Array.from({length:10},(_,i)=>[i+1,(i+1)+' / 10'])],t.energy)
    key.placeholder='5A / Cm';bpm.placeholder='124';bpm.inputMode='decimal'
    length.placeholder='04:00'
    for(const c of [title,artist,bpm,length,key])c.readOnly=original
    if(t.file)length.readOnly=true
    function name(c,k){
      c.onchange=()=>{
        const v=c.value.trim()
        if(!v&&k==='title'){fail(c,'Enter a track title.',t[k]);return}
        change({[k]:v})
      }
    }
    name(title,'title');name(artist,'artist')
    key.onchange=()=>{
      const v=keyCode(key.value)
      if(!v&&key.value.trim()){fail(key,'Use a wheel code like 8A or a key like Am.',t.key);return}
      key.value=v;change({key:v})
    }
    bpm.onchange=()=>{
      const v=Number(bpm.value.trim().replace(',','.'))
      if(bpm.value&&!(v>=40&&v<=260)){fail(bpm,'Enter 40 to 260 BPM or leave it blank.',t.bpm||'');return}
      bpm.value=v?Math.round(v*100)/100:''
      change({bpm:Number(bpm.value),estimate:false})
    }
    length.onchange=()=>{
      const v=seconds(length.value)
      if((length.value&&!v)||(v||240)<t.cue+1||v&&t.end>v){fail(length,'Length must cover both cues. Use seconds or mm:ss.',t.length?trimSeconds(t.length):'');return}
      length.value=v?trimSeconds(v):''
      change({length:v})
    }
    energy.onchange=()=>change({energy:+energy.value})
    const start=input('In',trimSeconds(t.cue),12),end=input('EndCue',t.end?trimSeconds(t.end):'',12)
    end.placeholder='Full track'
    start.onchange=()=>{
      const v=seconds(start.value)
      if(!v&&start.value&&!/^0+(:00){0,2}([.,]0+)?$/.test(start.value.trim())||v+1>(t.end||t.length||240)){fail(start,'Set the cue at least a second before the end.',trimSeconds(t.cue));return}
      start.value=trimSeconds(v);change({cue:v})
    }
    end.onchange=()=>{
      const v=seconds(end.value)
      if(end.value&&(v<t.cue+1||t.length&&v>t.length)||!end.value&&t.cue+1>(t.length||240)){fail(end,'Mix out after the cue and within the track.',t.end?trimSeconds(t.end):'');return}
      end.value=v?trimSeconds(v):'';change({end:v})
    }
    root.append(group('setFields',label('Title',title,'twice'),label('Artist',artist,'twice'),
      label(t.estimate?'BPM ≈':'BPM',bpm),label('Key',key),label('Energy',energy),label('Length',length),
      label('Start cue',start,'twice'),label('Play until',end,'twice')))
    if(!original)footer.append(action('Attach',t.file?'Replace audio':'Attach audio',attach))
    if(t.file)footer.append(action('Measure','Find BPM',estimate))
    footer.append(el('small',original?'Original master · Edit the cue, ending and intensity.':t.file?'Check estimated tempos by ear.':'Attach a record to hear it. Blank lengths use 4 min.'))
  }else{
    const title=el('strong',prev?prev.cut.title+'  →  '+t.title:'Opener · '+t.title,'setPairTitle')
    const info=group('setMoveText')
    const method=choose('Technique',Object.entries(techniques),t.method)
    const bars=choose('Bars',[[0,'Suggest'],...timing.map(n=>[n,n+' bars'])],t.bars)
    const play=action('Drill','Rehearse on two decks ↗',drill,'setAccent')
    const can=prev&&playable(t)&&playable(prev.cut)
    play.disabled=!can
    function refresh(s){
      const m=s.move
      if(m){
        const warnings=el('details')
        if(m.warnings.length){
          warnings.append(el('summary',m.warnings.length+' listening '+(m.warnings.length===1?'tip':'tips')))
          for(const hint of m.warnings)warnings.append(el('p',hint))
        }else warnings.hidden=true
        info.replaceChildren(el('strong',moveName(m)+' · '+rateLabel(m)),el('small',cueLine(m)),
          el('p',m.tip),el('small',[prev.cut.key||'?',t.key||'?'].join(' → ')+'  /  '+harmonyNames[m.key]),warnings)
        bars.disabled=method.value==='cut'
      }else info.replaceChildren(el('strong','Set the opening level'),el('p','Start on a clear downbeat. Keep a little headroom. Notice who starts moving before you bring in the second record.'),el('small','Play '+trimSeconds(span(t))+' · '+fullTitle(t)))
    }
    method.onchange=()=>refresh(change({method:method.value}))
    bars.onchange=()=>refresh(change({bars:+bars.value}))
    root.append(title)
    if(prev)root.append(group('setFields',label('Bring this track in',method,'twice'),label('Overlap',bars,'twice')))
    root.append(info)
    if(prev){
      footer.append(play)
      if(!can)footer.append(el('small','Attach both tracks in Track to rehearse.'))
    }
    refresh(item)
  }
  const note=input('Note',t.note,220)
  note.placeholder='What do you want to listen for?'
  note.onchange=()=>change({note:note.value.trim()})
  root.append(label('Booth reminder',note),footer)
  return root
}
