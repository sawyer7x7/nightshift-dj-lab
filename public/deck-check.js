import {$,el,button,group} from './ui.js'
import {DeckDrill} from './deck-drill.js'

const percent=x=>Number.isFinite(x)?Math.round(100*x)+'%':'—'
const name=d=>[d?.get_artist,d?.get_title].filter(Boolean).join(' — ')||'No title reported'
const legend=['Solo','Blend','Lows','Handoff']
function deck(id){
  const num=el('strong','D'+id),state=el('b','Waiting'),title=el('div','','rigTrack')
  const levels=el('div','','rigLevels'),fill=el('div','','rigFill')
  const card=group('rigCard',group('rigTop',num,state),title,levels,group('rigGrid',fill))
  function sync(value,quiet){
    card.classList.toggle('on',!!value)
    state.textContent=value?'On air':''
    if(!value)state.textContent=quiet?'Off air':'No data'
    title.textContent=value?name(value):'—'
    title.title=title.textContent
    levels.textContent=value?(value.get_bpm?value.get_bpm.toFixed(1)+' BPM':'No BPM')+'   /   Fader '+percent(value.volume)+'   /   Low '+percent(value.eq_low):''
    const b=value?.get_beatpos
    fill.style.width=(Number.isFinite(b)?(b-Math.floor(b))*100:0)+'%'
  }
  return {card,sync}
}
export function rigCheck({ready,clock,decks,linked,stopCheck}){
  const panel=$('deckDrill'),opener=$('rigTest')
  let test,timer
  function stop(){
    clearInterval(timer);test=null
    panel.replaceChildren()
  }
  panel.addEventListener('close',stop)
  function open(){
    if(!ready())return
    stopCheck();stop()
    const firstTime=!panel.open
    const close=button('×',()=>panel.close(),'x')
    close.setAttribute('aria-label','Close deck check')
    const status=el('p','','rigReading'),title=el('h2'),task=el('p','','rigPrompt')
    const info=el('small','This check reads deck data. Compare the bars, names and knobs with VirtualDJ. Use Check routing for sound.')
    const reset=button('Restart',open),skip=button('Skip lows',()=>{test.skip();paint()})
    skip.id='skipLows'
    const back=button('Inputs',()=>panel.close(),'primary')
    const steps=group('rigSteps',...legend.map((s,i)=>el('b','0'+(i+1)+' '+s)))
    const cards=[1,2,3,4].map(deck)
    const rows=group('rigCards',...cards.map(q=>q.card)),summary=group('rigFacts')
    const connect=button('Connect deck data',()=>{$('vdj').click();paint()})
    connect.id='rigConnect'
    panel.replaceChildren(close,el('div','Deck check  /  '+($('deckMethod').value==='fx'?'Master FX':'OSC'),'caption'),title,
      steps,task,status,rows,summary,info,group('rigActions',connect,skip,reset,back))
    if(firstTime)panel.showModal()
    panel.scrollTop=0
    test=new DeckDrill()
    let last=''
    function paint(){
      if(!panel.open||!test)return
      const t=clock(),set=decks.active(t),off=decks.silent(t)
      const when=Object.fromEntries(decks.rows.map(row=>[row.id,row.when.is_audible]))
      const lows=Object.fromEntries(decks.rows.map(row=>[row.id,row.when.eq_low]))
      if(linked())test.advance(t,set,off,when,lows)
      const active=test.current||[]
      const [heading,prompt]=test.instruction()
      if(last!==prompt){title.textContent=heading;task.textContent=prompt;last=prompt}
      const done=test.step===4
      rows.hidden=done;summary.hidden=!done;skip.hidden=test.step!==2
      connect.hidden=linked()
      for(const [i,b] of Array.from(steps.children).entries()){
        b.classList.toggle('now',i===test.step)
        b.classList.toggle('done',i<test.step&&!(test.skipped&&i===2))
      }
      if(done){
        clearInterval(timer)
        summary.replaceChildren(...test.findings().map(([k,v])=>group('',el('span',k),el('b',v))))
        status.textContent='The link saw a handoff. Try it in Free play with master audio to judge the timing and sound.'
        info.textContent='You can still practice if a field is missing. Titles help identify guest mixes. Enable stem controls before connecting to see those values. Closing clears this check and leaves the link connected.'
        return
      }
      for(const [i,card] of cards.entries())card.sync(active.find(d=>d.id===i+1),off.includes(i+1)&&t-when[i+1]<.52)
      const grid=test.grid
      status.textContent=!linked()?'Use Connect here or return to Inputs to select a different link.':
        t-decks.last>1.5?$('vdjState').textContent:
        set.length>2?'Leave just two decks on air for this check.':
        test.step===3&&!off.includes(test.first)&&!active.some(d=>d.id===test.first)?'Waiting for a fresh OFF report from D'+test.first+'.':
        grid?('Tempo difference '+grid.diff.toFixed(2)+' BPM'+(grid.half?' after half-time adjustment':'')+(grid.ms!=null?'  /  Grids about '+Math.round(grid.ms)+' ms apart':'  /  No grid comparison')):
        active.length?'On air  /  '+active.map(d=>'D'+d.id).join(' + ')+(test.controls.size?'  ·  Stem control seen':''):
        'Link connected. No playing deck reported on air yet.'
    }
    timer=setInterval(paint,90);paint()
  }
  opener.onclick=open
  return {input:m=>test?.input(m)}
}
