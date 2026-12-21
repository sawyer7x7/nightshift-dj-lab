import {playedRoom} from './side-stages.js'
import {compareMixes} from './compare-ui.js'
import {$,button,group,el,icon} from './ui.js'
import {isAudio,displaySource,metricNames,phaseNames,related,keepLine} from './logbook.js'
import {byLesson} from './lessons.js'
import {rooms,stamp} from './engine.js'
import {pauseReview} from './review.js'

const caption=t=>el('div',t,'caption')
const change=v=>v===0?'Even':(v>0?'+':'')+v
export function briefBars(id,actual=[]){
  const box=group('briefBars')
  rooms[id].target.forEach((target,i)=>{
    const value=actual[i],goal=Math.round(100*target)
    const marker=el('b');marker.style.left=goal+'%';marker.title='Brief · '+goal+'%'
    const fill=el('i');fill.style.width=(value??goal)+'%'
    box.append(group('briefPart',group('labRow',el('span',phaseNames[i]),el('strong',actual.length?(value==null?'–':value+'%')+' / '+goal+'%':goal+'%')),group('briefRail',fill,marker)))
  })
  return box
}
export function scoringGuide(id,type,values,advice,shape){
  const details=el('details','','weightGuide')
  details.append(el('summary','How was this scored?'))
  if(isAudio(type)){
    details.append(el('p','Average energy heard / promoter target'),briefBars(id,values))
    if(advice)details.append(el('p',advice))
    if(shape)details.append(el('p',shape))
    details.append(el('small','Arc 40% follows the brief in each third and the direction of your build. Flow 20% checks quiet gaps. Groove 20% follows the audible pulse. Changes 20% compares four-second passages for shifts in energy, tone and estimated pace.'))
    details.append(el('small','One strong contrast can carry each 96-second section. Missing input is excluded. Deck and MIDI events help explain moments without adding points. These are listening prompts, not a measure of musical taste.'))
  }else if(type==='freestyle'){
    details.append(el('small','Energy arc 31% · move timing 29% · phrases played 22% · variety 18%. The game follows the energy of your playable layers. Try spacing changes over multiple phrases.'))
  }else{
    details.append(el('small','Timing 63% · matched cues 29% · longest streak 8%. Variety describes how many different requested moves you landed. Cue Lab’s Beat trainer lets you check the timing of your taps and apply a pad correction.'))
  }
  return details
}
export function addComparison(r,text,save){
  const combined=[r.memo,text.trim()].filter(Boolean).join(' · ')
  if(combined.length>220)return 'Keep the total note under 220 characters. You have '+Math.max(0,220-r.memo.length-(r.memo?3:0))+' left.'
  r.memo=combined;save()
  return true
}

export function journalUI({s,save,learn,again,booth}){
  const panel=$('journal')
  let filter='all'
  const modes={all:'All takes',paid:'Bookings',practice:'Practice',retry:'Revisit',keep:'Favorites'}
  function open(item=null){
    pauseReview()
    if(item)filter='all'
    draw(item)
    if(!panel.open)panel.showModal()
    panel.scrollTop=0
  }
  function draw(entry){
    const list=s.journal.filter(r=>filter==='all'||(filter==='paid'?r.paid:filter==='practice'?!r.paid:r.flag===filter))
    const record=list.includes(entry)?entry:list[0]
    const close=button('×',()=>panel.close(),'labClose');close.setAttribute('aria-label','Close journal')
    const h=group('labHeader',group('',caption('Cue Lab  /  '+s.journal.length+' of 40 recent takes'),el('h2','Mix journal')),close)
    const select=group('journalPicks')
    for(const [key,name] of Object.entries(modes)){
      const b=button(name,()=>{filter=key;draw(record)})
      b.setAttribute('aria-pressed',String(filter===key));select.append(b)
    }
    if(booth){
      const open=button('Booth replay ↗',booth,'duoLink')
      open.id='journalBooth';select.append(group('boothJournal',open))
    }
    const body=group('journalBody'),notice=el('small','Keeps the last 40 music and pad takes of 12 seconds or more. Metrics and your notes stay in the local career and its exports. No audio, titles or file names.','journalNote')
    panel.replaceChildren(h,select,body,notice)
    if(!record){
      body.append(el('p',s.journal.length?'No takes here yet. Use a flag on a take to find it here.':'Try a pad pattern, free play or a booking. Open this journal after your set to choose a focus.'))
      return
    }
    const left=group('journalList')
    for(const r of list){
      const row=button('',()=>{
        const scroll=left.scrollTop
        draw(r);panel.querySelector('.journalList').scrollTop=scroll
      })
      const symbol=r.flag==='keep'?'★ ':r.flag==='retry'?'↺ ':''
      row.append(group('labRow',el('b',symbol+playedRoom(rooms,r).name),el('strong',r.score)),el('small','#'+r.num+'  ·  '+displaySource(r.type)+'  ·  '+stamp(r.seconds)))
      row.setAttribute('aria-pressed',String(r===record))
      left.append(row)
    }
    const matches=related(s,record).filter(r=>r.num<=record.num).slice(0,8)
    const prior=matches[1],r=record
    const sequence=group('journalRun')
    for(const item of matches.slice().reverse()){
      const bar=button('',()=>{filter='all';draw(item)})
      const g=el('i');g.style.height=Math.max(2,item.score*.37)+'px'
      bar.append(g,el('small',item.score))
      bar.disabled=r===item
      bar.title='Take '+item.num+' · '+item.score+'/100'
      bar.setAttribute('aria-label',bar.title)
      sequence.append(bar)
    }
    const flags=group('journalFlags')
    for(const [key,name] of [['retry','↺ Revisit'],['keep','★ Favorite']]){
      const b=button(name,()=>{r.flag=r.flag===key?'':key;save();draw(r)})
      b.setAttribute('aria-pressed',String(r.flag===key));flags.append(b)
    }
    const main=group('journalRight',group('labRow',caption('Take '+r.num+'  /  '+(r.paid?'Night '+r.night:'Practice')),flags),
      group('journalHeadline',group('',el('h4',playedRoom(rooms,r).name),el('small',displaySource(r.type)+' · '+stamp(r.seconds)+'  /  '+r.floor+'% dancing')),
        el('b',r.score+'/100')))
    const stats=group('journalStats')
    metricNames(r.type).forEach((name,i)=>{
      const diff=prior?change(r.ratings[i]-prior.ratings[i]):''
      stats.append(group('',el('small',name),el('strong',r.ratings[i]),el('span',diff)))
    })
    main.append(stats)
    if(prior)main.append(group('journalCompare',group('',el('strong',change(r.score-prior.score)+' vs #'+prior.num),el('small','Same venue and mode')),sequence))
    else main.append(el('small','Play this venue and mode again to compare. Bookings compare at the same length.'))
    if(isAudio(r.type)){
      main.append(el('small','Energy heard / brief'),briefBars(r.room,r.arc))
    }
    if(r.lead)main.append(el('small',(r.at==null?'':stamp(r.at)+'  ·  ')+r.lead))
    if(r.markers.length)main.append(el('small','Markers   /   '+r.markers.map(stamp).join('   ')))
    main.append(group('journalAdvice',el('strong',byLesson[r.focus].name),el('p',keepLine(r))))
    const memo=el('textarea')
    memo.rows=2;memo.maxLength=220;memo.placeholder='What worked? What will you try next?'
    memo.setAttribute('aria-label','Private practice note');memo.value=r.memo
    const status=el('small','Notes save automatically.','journalSave')
    memo.oninput=()=>{r.memo=memo.value.slice(0,220);save();status.textContent='Saved in this career  ·  '+r.memo.length+'/220'}
    function closeAll(){
      for(const id of ['journal','phone','report','academy'])$(id).close()
    }
    const retry=button('Practice again ↗',()=>{closeAll();again(r)},'primary')
    main.append(memo,status,group('labRow',button('Open ear test',()=>{closeAll();learn(r.focus)}),retry))
    if(isAudio(r.type)){
      const compare=button('Compare recordings ↗',()=>compareMixes({
        markers:r.markers,skill:r.focus,note:q=>addComparison(r,q,save),exit:()=>{memo.value=r.memo}
      }),'duoLink')
      compare.id='journalCompareAudio';main.append(compare)
    }
    body.append(left,main)
    left.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'})
  }
  return {open}
}
