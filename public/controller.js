import {deckMix,setFader} from './layers.js'
import {$,button,el} from './ui.js'
import {pads,padById} from './arcade.js'
import {audioTime} from './audio.js'
import {intensityAt} from './mixmodes.js'
import {rooms,clamp} from './engine.js'

export function controller(){
  let game=null,lastKey='',lit=-10
  const controls={}
  const cross=$('cross')
  cross.oninput=()=>setFader(game,+cross.value/100,audioTime())
  function trigger(id){
    if(!game)return
    const time=audioTime()
    if(game.tap(id,time)){lastKey=id;lit=game.beat(time)+.54}
  }
  for(const [id,key,name,tip] of pads){
    const b=button('',()=>trigger(id),'pad')
    b.append(el('kbd',key),el('span',name));b.title=tip
    b.setAttribute('aria-label',key+' · '+name);$('pads').append(b);controls[id]=b
  }
  $('throw').onclick=()=>trigger('echo')
  function start(next){
    game=next;lastKey='';lit=-10
    $('playable').hidden=!game
    document.body.classList.toggle('arcade',!!game)
    $('playable').classList.toggle('freestyle',!!game?.free)
    $('freemix').hidden=!game?.free
    for(const k of Object.values(controls)){
      k.classList.remove('layerOn');k.removeAttribute('aria-pressed')
    }
    if(!game)return
    $('throw').hidden=game.deck===0
    $('padExtra').hidden=!game.deck
    $('pads').classList.toggle('lesson',!!game.lesson)
    $('pads').style.setProperty('--columns',Math.max(2,new Set(game.targets.map(c=>c.id)).size))
    for(const [id,b] of Object.entries(controls))b.hidden=game.lesson&&!game.targets.some(x=>x.id===id)
    update(0)
  }
  function update(t){
    if(!game)return
    const b=game.beat(t),goal=game.target(t)
    if(game.free){
      const mix=deckMix(game,b)
      const extent=Math.round(mix.x*100)
      if(+cross.value!==extent)cross.value=extent
      $('mixA').classList.toggle('active',extent<87)
      $('mixB').classList.toggle('active',extent>13)
      $('lowSide').textContent=mix.active
      for(const layer of ['vocal','drums']){
        controls[layer].classList.toggle('layerOn',mix[layer])
        controls[layer].setAttribute('aria-pressed',String(mix[layer]))
      }
      const target=rooms[game.room].target[Math.min(2,Math.floor(3*t/game.duration))],actual=intensityAt(game,b)
      const phrase=Math.min(8,Math.floor(b/16)+1),onTarget=Math.abs(actual-target)<.1
      $('cueTotal').textContent='Phrase '+phrase+' / 8'
      $('streak').textContent=game.slots.size+' played · ×'+game.combo
      $('padGoal').textContent='Aim for '+Math.round(target*100)+'% energy'
      $('countIn').textContent='Beat '+(1+Math.floor(b)%4)
      $('playable').classList.toggle('strike',onTarget)
      $('timingBar').hidden=false
      $('hitZone').style.left=(target-.1)*100+'%'
      $('cursor').style.left=100*actual+'%'
      $('moveHint').textContent=b<game.until?game.message:b<7?'Play any pad on the beat. Try one move per phrase.':onTarget?'In range · let the groove breathe.':actual<target?'Add drums, a bass swap or a drop.':'Try a blend, a vocal chop or a break.'
      for(const [id,k] of Object.entries(controls)){
        k.classList.remove('aim')
        k.classList.toggle('hit',id===lastKey&&b<lit)
      }
      $('throw').disabled=b-game.lastEcho<4
      $('throw').textContent=$('throw').disabled?'Echo tail…':'Space · Echo'
      $('ahead').textContent=game.deck>=2?'Next · '+Math.round(100*rooms[game.room].target[Math.min(2,Math.floor(3*t/game.duration)+1)])+'%':''
      return
    }
    $('hitZone').style.left=''
    const d=goal?goal.at-game.pressedBeat(t):-10,open=d<=1.18&&d>=-1.15
    const hint=goal?padById[goal.id]:null
    const index=game.targets.indexOf(goal)
    $('cueTotal').textContent=goal?'Cue '+(index+1)+' / '+game.targets.length:'Last phrase'
    $('streak').textContent=game.hits+' hits · ×'+game.combo+' streak'
    $('padGoal').textContent=hint?hint[1]+'  /  '+hint[2]:'Ride it out'
    $('countIn').textContent=!goal?'':open?'PLAY NOW':Math.ceil(d)+' beats'
    $('playable').classList.toggle('strike',open)
    $('timingBar').hidden=!goal
    $('cursor').style.left=clamp(83.333-8.333*d,0,99.5)+'%'
    $('moveHint').textContent=b<game.until?game.message:
      hint?(game.lesson&&b<7?'Press the lit pad as the line reaches green.':hint[3]):'Finish the phrase for your promoter notes.'
    for(const [id,k] of Object.entries(controls)){
      k.classList.toggle('aim',id===goal?.id)
      k.classList.toggle('hit',id===lastKey&&b<lit)
    }
    $('throw').disabled=b-game.lastEcho<4
    $('throw').textContent=$('throw').disabled?'Echo tail…':'Space · Echo'
    const next=game.targets[index+1]
    $('ahead').textContent=game.deck>=2&&goal&&next&&d<8?'Next · '+padById[next.id][2]:''
  }
  function key(e){
    if(!game)return false
    if(game.free&&(e.key===','||e.key==='.')){
      e.preventDefault()
      const t=audioTime(),state=deckMix(game,game.beat(t))
      setFader(game,state.x+(e.key===','?-.05:.05),t)
      return true
    }
    const hit=pads.find(p=>p[1]===e.key.toUpperCase()&&!controls[p[0]].hidden)
    if(hit||e.code==='Space'&&game.deck){
      e.preventDefault()
      if(!e.repeat)trigger(hit?hit[0]:'echo')
      return true
    }
    return false
  }
  return {start,update,key}
}
