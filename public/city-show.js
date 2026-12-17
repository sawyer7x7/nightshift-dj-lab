import {group,el} from './ui.js'
import {portrait} from './portrait.js'
import {regulars} from './regulars.js'
import {action} from './city-sheet.js'
import {neighbors} from './street-stories.js'
import {setList,showCells,queueChoice,streetSlot,rememberShow,intensity} from './street-set.js'

export function streetShow({host,s,save,deck,talk},scene){
  const {point,title}=scene,key=point.key,last=s.bonds[key].at(-1)
  const set=setList(key,last.reply),name=regulars[key].name
  let mix=last.mix??0,current=-1,prev=0
  const call=el('p','','showCall')
  call.setAttribute('aria-live','polite')
  const bar=el('b','Setting up…')
  const clock=group('showClock',el('span',title),bar)
  const ticks=group('showBeats',...Array.from({length:16},()=>el('i')))
  ticks.setAttribute('aria-hidden','true')
  const phase=el('span','Next phrase','showPhase')
  const picks=group('showPicks')
  const face=portrait(key,s.look.artist,neighbors[key].color)
  const intro=group('showCaller',face,group('showLine',el('small',name),call))
  host.style.setProperty('--ctNote',neighbors[key].color)
  const prompt=group('showPrompt',group('showCountdown',phase,ticks),picks)
  const strip=group('showStrip',intro,prompt)
  host.append(clock,strip)
  function press(choice){
    const state=deck.state()
    if(state?.mode!=='tape'||current!==streetSlot(state.at).phrase||current>=3)return
    // Leave a short guard before the cut. It keeps the previous reservation
    // if an input arrives in the audio driver's final scheduling quantum.
    if((current+1)*8-state.at<.055)return
    mix=queueChoice(mix,current,choice)
    deck.update(showCells(set,mix))
    mark()
  }
  const keys=[0,1].map(i=>action('Layer'+i,'',()=>press(i)))
  function mark(){
    for(const [i,b] of keys.entries())b.setAttribute('aria-pressed',String(i===((mix>>current)&1)))
  }
  function cut(n){
    current=n
    const cue=set.cues[n],layers=showCells(set,mix)[4+n]
    scene.mask=layers
    scene.level=intensity(layers)
    if(cue){
      call.textContent=cue.line
      for(const [i,b] of keys.entries()){
        b.replaceChildren(el('kbd',i+1),el('span',cue.options[i][0]))
      }
      mark()
      phase.textContent='Up next'
    }else{
      call.textContent=set.finish[(mix>>2)&1]
      phase.textContent='Last phrase'
      picks.replaceChildren(el('b','Playing · '+set.cues[2].options[(mix>>2)&1][0]))
      strip.focus({preventScroll:true})
    }
  }
  picks.append(...keys)
  keys.forEach(b=>b.disabled=true)
  call.textContent='Pick the next sound or let me lead.'
  strip.tabIndex=-1;strip.focus({preventScroll:true})
  deck.start('tape',{index:4,cells:showCells(set,mix),done:()=>{
    if(rememberShow(s,key,mix))save()
    talk(point,'Mix saved on your flyer','That was fun. Let’s play again sometime.')
  }})
  return state=>{
    if(state?.mode!=='tape')return
    const {phrase,beat}=streetSlot(state.at)
    if(phrase!==current){
      keys.forEach(b=>b.disabled=false)
      cut(phrase)
    }
    if(beat===prev)return
    prev=beat
    bar.textContent='Beat '+beat+' / 16'
    for(const [i,tick] of [...ticks.children].entries())tick.classList.toggle('lit',i<beat)
  }
}
