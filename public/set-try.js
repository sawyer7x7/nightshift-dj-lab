import {reserved,matchesGig} from './calendar.js'
import {$,group,el} from './ui.js'
import {available,bookingOption,runPlan,captureLimit,startModes,goalOf} from './run-plan.js'
import {action,label,choose,workerPanel,confirmChange} from './set-tools.js'
import {schedule,onClock} from './set-route.js'
import {setupRecords} from './run-sound.js'
export function trySet({plan,s,selected,again,ranked,content,report,begin}){
  if(plan.tracks.length<2){report('Add at least one more record.',true);return}
  const route=schedule(plan)
  const bar=group('tryBar')
  const rows=[[0,'Full set · '+onClock(route.duration)],...route.steps.slice(1).map(q=>[q.i,'Only '+(q.i+1)+'. '+q.cut.title])]
  const section=choose('Range',rows,again&&selected?selected:0)
  const mode=choose('LaunchMode',startModes.map((n,i)=>[i,n]),again?.method||0)
  const take=el('input');take.type='checkbox';take.id='setTape';take.checked=!!again?.tape
  const career=el('input');career.type='checkbox';career.id='setPaid'
  const choices=group('tryChoices'),tag=el('b'),tip=el('p'),hint=el('small')
  const button=action('PlaySet','Go onstage ↗',go,'primary')
  const caption=el('strong',''),body=el('p')
  const options=group('tryOptions')
  const paidText=el('span','Play for a fee'),recordText=el('span','Keep a stereo WAV')
  function line(input,text){const field=el('label');field.append(input,text);return field}
  const paidLine=line(career,paidText)
  choices.append(label('Rehearse',section),label('Deck launch',mode))
  options.append(line(take,recordText),paidLine)
  if(!ranked){career.disabled=true;paidLine.hidden=true}
  function request(){return {change:+section.value,method:+mode.value,tape:take.checked,paid:!career.disabled&&career.checked}}
  function draw(){
    const i=+section.value,challenge=+mode.value,why=available(plan,i)
    const locked=i?'Select Full set to play a booking.':bookingOption(plan,s.unlocked)
    career.disabled=!ranked||!!locked||!!why
    if(career.disabled)career.checked=false
    paidText.textContent='Career · '+plan.minutes+' min'
    body.textContent=[
      'The game starts each record on its cue and matches the planned tempo. You ride the fader, trade bass and decide which hook stays.',
      'The incoming tempo follows the plan. Start it yourself. Nudge early or late kicks and listen before opening the fader.',
      'Start at the original tempo. Match by ear with the pitch slider. Try Cue both, then return to Master. Sync is available on planned blends.'
    ][challenge]
    const step=route.steps[i||1]
    const missing=why||''
    button.disabled=!!missing
    const run=missing?null:runPlan(plan,request())
    const recording=run&&run.duration<=captureLimit
    take.disabled=!recording
    if(!recording)take.checked=false
    recordText.textContent=recording?'Keep WAV · up to '+Math.ceil(run.duration*192000/1e6)+' MB':'WAV available up to 15 min'
    caption.textContent=(i?'Two records':plan.tracks.length+' records')+(run?' · '+onClock(run.duration):'')+' · '+(career.checked?'Career':'Practice')
    tag.textContent='First change · '+goalOf(step.move)
    tip.textContent=step.move.method==='cut'?'Press R before the cut to switch on one. Try it by hand when you’re ready.':
      'Press Q to ride the blend. Press W when the marker reaches the midpoint to swap lows. Finish with the incoming side up.'
    hint.textContent=career.checked?'Play the whole slot, keep a steady pulse and complete at least half the handoffs yourself.':ranked&&locked?locked:'The promoter reviews your master. Practice keeps your credits and bookings unchanged.'
    button.textContent=career.checked?'Start booking ↗':'Play here ↗'
    const plain=plan.tracks.some(t=>!!t.file)
    report(missing||(plain?'Attached files play as stereo. Only Nightshift originals have isolated hooks. ':'')+'Tempo also shifts pitch. Cue changes your current output. Use headphones. The WAV captures the master alone.',!!missing)
  }
  function go(){
    const held=career.checked&&reserved(s)
    if(held&&!matchesGig(held,plan.room,null)){
      confirmChange('Play a different booking?', 'Finishing this paid slot releases your hold on '+held.name+'. You can keep the date and rehearse for free instead.', 'Play this booking',start)
    }else start()
  }
  function start(){
    const run=runPlan(plan,request())
    workerPanel('Loading both decks',(signal,progress)=>setupRecords(run,signal,progress),player=>begin(player),message=>report(message,true))
  }
  for(const v of [section,mode,career,take])v.onchange=draw
  bar.append(caption,button)
  const top=group('tryTalk',tag,tip)
  content.append(el('strong','Mix with the crowd'),choices,body,top,options,hint,bar)
  if(selected>0){
    const focus=action('ThisCut','Just this change',()=>{section.value=String(selected);draw()},'setAccent')
    bar.insertBefore(focus,button)
  }
  draw()
}
