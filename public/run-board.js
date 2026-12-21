import {beatStrip,setBeat} from './beat-count.js'
import {traceCard} from './run-chart.js'
import {$,el,button,group} from './ui.js'
import {action,saveAs} from './set-tools.js'
import {names,monitorModes,startModes,goalOf} from './run-plan.js'
import {waveHz} from './run-wave.js'
import {onClock} from './set-route.js'
import {boothFeed} from './console.js'
const {min,max,abs,round,floor,ceil}=Math
const colors=['#75eef5','#ffa0d6']
const text=(n,v)=>{if(n.textContent!==v)n.textContent=v}
function active(n,v){const s=String(!!v);if(n.getAttribute('aria-pressed')!==s)n.setAttribute('aria-pressed',s)}
function range(name,id,lo,hi,step,change){
  const n=el('input');n.type='range';n.id='run'+id;n.min=lo;n.max=hi;n.step=step
  n.setAttribute('aria-label',name);n.oninput=()=>change(+n.value)
  return n
}
function waveform(canvas,data,step,deck,tint){
  const w=canvas.width,h=canvas.height,c=canvas.getContext('2d')
  c.fillStyle='#0a0b1d';c.fillRect(0,0,w,h)
  if(!data||!step)return
  const len=16*60/(step.bpm||120),left=deck.pos-len*.25
  const a=step.bpm?left*step.bpm/60:0
  for(let i=0;i<16&&step.bpm;i++){
    const phase=i+ceil(a-step.cue*step.bpm/60)
    const x=round(w*((phase*60/step.bpm+step.cue-left)/len))
    c.fillStyle=phase%4?'#252440':'#514a68';c.fillRect(x,0,phase%4?1:2,h)
  }
  for(let j=0;j<w;j+=3){
    const point=round((left+j/w*len)*waveHz)*3
    if(point<0||point>=data.length)continue
    const power=data[point],low=data[point+1],height=max(2,h*Math.sqrt(power/255))
    c.fillStyle=tint;c.globalAlpha=.72
    c.fillRect(j,(h-height)/2,3,height)
    const mid=height*min(.9,low/(power+8))
    c.fillStyle='#f2e4db';c.globalAlpha=.67;c.fillRect(j,(h-mid)/2,2,mid)
  }
  c.globalAlpha=1
  c.fillStyle='#fff';c.fillRect(w*.25,0,3,h)
  c.fillStyle='#deff70'
  c.fillRect(w*(step.cue-left)/len,0,4,h)
}
const initialNote='Cue both to check the kicks. Return to Master before bringing the next record in.'
export function runBoard(){
  const root=$('setPlayer')
  let deck,player,last=-1,alert='',until=0,stop,update,controls={},minimized=false
  const say=v=>{alert=v;until=performance.now()+2800}
  function post(id,value){
    if(!player)return
    player.send(id,value)
    if(id==='hear'&&value!==0)say('Cue only changes what you hear. The room stays on Master.')
  }
  function start(bus){
    player=bus;last=-1;minimized=false;until=0
    const {run}=bus
    const go=(kind,v)=>()=>post(kind,v)
    const playButton=(id,name,fn,tip)=>{
      const x=button(name,fn);x.id='run'+id;x.title=tip||name;return x
    }
    player.reject=id=>{
      if(id==='fire')say('Start within four bars of the planned cue. Use Sync if it is already running.')
      if(id==='nudge')say('Start the incoming deck before nudging it.')
      if(id==='roll'||id==='hook')say('Only Nightshift stems have a separate hook.')
    }
    function card(i){
      const chip=el('b',names[i]),title=el('strong'),role=el('small')
      const time=el('time'),bpm=el('span'),level=el('i')
      const low=playButton('Low'+i,'Lows',go('low',i),'Toggle low frequencies on deck '+names[i])
      const hook=playButton('Hook'+i,'Hook',go('hook',i),'Toggle the isolated hook on '+names[i]+' · '+(i?'X':'Z'))
      const line=el('canvas');line.width=714;line.height=74
      line.setAttribute('aria-hidden','true')
      const count=beatStrip(i+1)
      const badge=group('runTitle',chip,title,count.node,role)
      const node=group('runCard',badge,line,group('runStrip',level),group('runDetails',bpm,time),group('runTone',low,hook))
      node.style.setProperty('--deck',colors[i])
      let old=null
      function paint(row){
        const s=row&&run.steps[row.j]
        node.classList.toggle('runEmpty',!row)
        count.paint(s?setBeat(row.pos,s.cue,s.bpm):null,!!row?.playing&&!row.pending&&!bus.state?.hold)
        if(!s){
          if(old!==null){waveform(line);text(title,'Deck clear');text(role,'');text(time,'—');text(bpm,'—');level.style.width='0%';old=null}
          low.disabled=hook.disabled=true;return
        }
        if(old!==row.j){text(title,s.cut.title);title.title=s.cut.title;old=row.j}
        text(role,row.pending?'CUE':!row.playing?'END':row.onAir?'ON AIR':'READY')
        role.classList.toggle('live',!row.pending&&row.onAir)
        text(time,onClock(row.pos)+' / '+onClock(s.stop))
        text(bpm,(row.tempo?row.tempo.toFixed(1)+' BPM':'Grid off')+(s.cut.key?' · '+s.cut.key:''))
        level.style.width=Math.min(100,Math.sqrt(row.level)*182)+'%'
        low.disabled=false;hook.disabled=!s.original
        text(low,'Lows '+(row.low?'on':'cut'));active(low,row.low)
        text(hook,s.original?'Hook '+(row.hook?'on':'off'):'Full mix');active(hook,s.original&&row.hook)
        waveform(line,bus.sheets[row.j],s,row,colors[i])
      }
      return {node,paint}
    }
    const cards=[card(0),card(1)]
    const title=el('strong',''),count=el('b',''),hint=el('span',''),charge=el('i')
    const top=group('runTop',title,count)
    const help=el('p',initialNote,'runHint')
    const monitor=el('select');monitor.id='runCue'
    monitor.setAttribute('aria-label','Listen to')
    monitorModes.forEach((n,i)=>monitor.add(new Option(n,i)))
    monitor.onchange=()=>post('hear',+monitor.value)
    const slim=playButton('Slim','Fold',()=>{
      minimized=!minimized;root.classList.toggle('runSlim',minimized);text(slim,minimized?'Open mixer':'Fold')
    },'Keep just the prompt and fader')
    const pause=playButton('Hold','Pause',go('hold'),'Pause practice · Space')
    pause.hidden=run.paid
    const back=playButton('Repair','Recover',go('rescue'),'Restore the current record to the master at the planned position')
    const phase=group('runPhase',charge)
    const keys=group('runPadKeys')
    const ride=playButton('Ride','Q · Ride',go('ride'),'Automate a smooth fader move through the transition. Tap again or drag to take over.')
    const trade=playButton('Trade','W · Bass',go('trade'),'Swap low controls now. Before a blend, arm the midpoint.')
    const roll=playButton('Roll','E · Carry',go('roll'),'Loop four bars of the old hook on top. Tap again to release it and open the new hook.')
    const cut=playButton('Cut','R · Cut',go('cut'),'Switch the fader and bass together. Tap early to arm the entry beat.')
    const fire=playButton('Fire','Start B',go('fire'),'Launch the waiting record by hand · F')
    const match=playButton('Sync','Sync',go('sync'),'Return to the planned beat and tempo · S')
    const nudge=[-1,1].map((f,i)=>playButton(i?'Later':'Earlier',i?'+':'−',go('nudge',f*.05),i?'Advance by 1/20 beat · ]':'Retard by 1/20 beat · ['))
    const pitch=range('Pitch of incoming deck','Pitch',-18,18,.05,v=>post('pitch',1+v/100))
    const pitchText=el('b','0%'),row=group('runPitch',...nudge,pitch,pitchText,match,fire)
    const fader=range('Crossfader A to B','Fade',0,1,.001,v=>post('x',v))
    const fade=group('runFade',el('b','A'),fader,el('b','B'))
    keys.append(ride,trade,roll,cut)
    const middle=group('runMixer',top,phase,hint,keys,fade,row)
    const grip=group('runHands',cards[0].node,middle,cards[1].node)
    const mode=el('small',startModes[run.script.method]+(run.script.tape?' · REC':''))
    const menu=group('runMenu',mode,monitor,pause,back,slim)
    const foot=group('runFoot',help,menu)
    controls={pause,cut,trade,ride,roll,match,fire}
    root.classList.remove('runSlim')
    root.replaceChildren(grip,foot);root.hidden=false
    document.body.classList.add('mixingSet')
    update=status=>{
      const {first:a,next:b,waiting,hold,x,t,monitor:hear}=status
      if(!a)return
      const source=run.steps[a.j],next=b&&run.steps[b.j]
      const before=next?next.at-t:0,after=source.end-t,unit=60/(a.tempo||120)
      const beat=next?before>0?before/unit:(next.mid-t)/unit:0
      const current=next&&before<=0
      const required=b?.pending&&!run.script.method?false:!!b?.pending
      cards[0].paint(a.side?b:a);cards[1].paint(a.side?a:b)
      const rule=next?.method==='cut'
      text(title,next?goalOf(next)+' · '+names[a.side]+' → '+names[b.side]:'Closing record')
      text(count,hold?'Paused':waiting>=0?'Loading…':!next?onClock(after)+' left':before>0?(before<unit*8?'In '+ceil(before/unit)+' beats':onClock(before)+' to cue'):required?'Start now':next.mid>t?'Swap in '+ceil(beat):ceil(after/unit)+' beats left')
      count.classList.toggle('coming',!!next&&abs(before)<unit*4||!!current&&abs(beat)<3)
      const total=next?next.seconds||unit:1
      charge.style.width=(next?before>0?max(0,1-before/(16*unit)):(1-after/total):1-after/run.duration)*100+'%'
      phase.classList.toggle('entered',!!current)
      text(hint,next?(before>0?'Next · ':'Incoming · ')+next.cut.title+(next.bars?' / '+next.bars+' bars':''):'Leave one clean groove on the master.')
      monitor.value=String(hear)
      text(pause,hold?'Resume':'Pause')
      text(back,'Recover')
      text(ride,status.ride?'Q · Riding':'Q · Ride')
      text(trade,status.queued?'W · Armed':'W · Bass')
      text(roll,status.roll?'E · Release':'E · Carry')
      text(cut,status.armed?'R · Armed':'R · Cut')
      active(ride,status.ride);active(trade,status.queued);active(cut,status.armed);active(roll,status.roll)
      ride.disabled=trade.disabled=match.disabled=!next||rule
      roll.disabled=!next||rule||!source.original
      cut.disabled=!next
      fire.disabled=!b||!b.pending||before>16*unit+.02
      text(fire,b?'F · '+names[b.side]:'Done')
      fire.hidden=!run.script.method&&fire.disabled
      pitch.disabled=!b
      pitch.value=b?round((b.speed-1)*2000)/20:0
      text(pitchText,(+pitch.value>0?'+':'')+Number(pitch.value).toFixed(1)+'%')
      for(const v of nudge)v.disabled=!b||b.pending
      if(!fader.matches(':active'))fader.value=status.ride?x:status.to
      let detail=''
      if(hold)detail='Paused. Your set timer and recording wait for you.'
      else if(waiting>=0)detail='Preparing '+run.steps[waiting]?.cut.title+'. The set clock is paused.'
      else if(hear)detail='Hearing '+monitorModes[hear]+'. The audience and recording still hear Master.'
      else if(performance.now()<until)detail=alert
      else if(!a.playing&&t>.2&&!current)detail='Select Recover to put the current record back on air.'
      else if(!current&&abs(x-a.side)>.86)detail='Your fader is away from the playing side. Select Recover to hear it.'
      else if(!next)detail='Keep the bass on deck '+names[a.side]+'. Let the last record finish.'
      else if(current&&required)detail='Launch '+names[b.side]+' with F. Try Sync to rejoin the planned beat.'
      else if(rule)detail=status.armed?'Cut armed. Listen to the last phrase.':'Press R early to arm the cut. Listen for the last downbeat.'
      else if(before>8*unit)detail=next.cut.note||initialNote
      else if(before>0&&run.script.method&&b.pending)detail='Start '+names[b.side]+' with F on the first beat. Count it in.'
      else if(before>0)detail='Q rides the blend. W arms a midpoint bass trade. Or use the fader yourself.'
      else if(next.method==='stem'&&!status.roll&&beat>1&&source.original)detail='E brings the old hook over the new beat. Release it on the bass trade.'
      else if(beat>1)detail='Check kick spacing. Trade bass on the midpoint with W.'
      else if(!b.low||a.low)detail='Trade the bass with W. Leave the new lows on.'
      else if(status.roll)detail='Press E to let the new hook take over.'
      else detail='Finish the fader toward '+names[b.side]+'. Listen for the new lead.'
      text(help,detail)
    }
  }
  function paint(n){
    if(!player||n-last<.042)return
    last=n;update(player.state)
  }
  function key(e){
    if(!player||e.altKey||e.metaKey||e.ctrlKey)return false
    const st=player.state
    const bank={KeyQ:['ride'],KeyW:['trade'],KeyE:['roll'],KeyR:['cut'],KeyF:['fire'],KeyS:['sync'],KeyZ:['hook',0],KeyX:['hook',1],KeyU:['hear',st.monitor?0:1],BracketLeft:['nudge',-.05],BracketRight:['nudge',.05],Comma:['x',st.to-.0625],Period:['x',st.to+.0625],Space:['hold']}
    if(e.code==='Space'&&e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible'))return false
    const cmd=bank[e.code]
    if(!cmd||e.shiftKey)return false
    if(!e.repeat||['x','nudge'].includes(cmd[0]))post(...cmd)
    return true
  }
  function feed(){
    if(!player)return null
    const {x,first:a,next:b}=player.state
    const low=k=>a?.side===k?a.low:b?.low
    return boothFeed(x||0,low(0),low(1))
  }
  function finish(){
    root.hidden=true;document.body.classList.remove('mixingSet')
    if(player)player.reject=null
    player=controls=update=null;root.replaceChildren()
  }
  return {start,paint,key,finish,feed}
}
export function boothResult(report,open,jump){
  const {done,attempts,required,file,run,notes,error}=report
  const name='Handed over '+done+' / '+attempts+(run.paid?' · '+required+' for full pay':'')
  const lines=[name,startModes[run.script.method]]
  const head=group('runReceipt',el('strong',name),el('span',startModes[run.script.method]))
  if(file){
    const dl=action('SaveTake','Save my mix · WAV',()=>saveAs(file.name,file),'setAccent')
    head.append(dl)
  }
  const list=group('runResults',head)
  if(error)list.append(el('p',error))
  if(!attempts)list.append(el('p','Stay until the first change to review your handoff.'))
  for(const note of notes){
    const info=group('',el('b',note.tag),el('p',note.copy))
    const links=group('runResultLinks')
    if(jump&&file)links.append(button('Play moment',()=>jump(note.t,note.copy)))
    links.append(button('Rehearse again',()=>open(run.steps[note.j].i)))
    const row=group('runResult',info,links)
    const chart=traceCard(note,file?jump:null)
    if(chart)row.append(chart)
    list.append(row)
    lines.push(onClock(note.t)+' · '+note.tag+' / '+note.copy)
  }
  $('study').prepend(list)
  return lines
}
