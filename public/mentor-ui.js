import {$,group,el,button} from './ui.js'
import {signRecord,status,teachers,workshops,fitMat} from './workshops.js'
import {contacts,line} from './career.js'
import {paintMat} from './slipmat.js'
import {byLesson} from './lessons.js'
import {byPair} from './pair-music.js'
import {pauseReview} from './review.js'
const tag=t=>el('small',t,'tapeLabel')
function art(item,size){
  const cover=el('canvas');cover.width=cover.height=size
  paintMat(cover.getContext('2d'),size,size,item)
  cover.setAttribute('aria-label',item.name+' slipmat')
  return cover
}
export function mentorClub({s,save,refresh,learn,practice,mix,preview}){
  const dialog=$('mentors')
  let changed=false
  function depart(task){
    for(const id of ['mentors','phone','report','academy','pairRecap','journal'])$(id).close()
    task()
  }
  function open(id){
    pauseReview()
    const unsigned=workshops.filter(w=>!s.study.signed.includes(w.id))
    const first=unsigned.find(w=>status(s,w.id).ready)||unsigned[0]||workshops[0]
    draw(teachers[id]||first)
    if(!dialog.open)dialog.showModal()
    dialog.scrollTop=0
  }
  function draw(item,celebrate=false){
    const {id,mentor,name,pair}=item,who=contacts[mentor],u=byLesson[id]
    const p=status(s,id),accent=item.colors[0]
    const exit=button('×',()=>dialog.close(),'labClose');exit.setAttribute('aria-label','Close workshops')
    const head=group('labHeader',group('',tag('Cue Lab  /  '+s.study.signed.length+' of 8 slipmats'),el('h2','Workshops')),exit)
    const rows=group('mentorList')
    for(const q of workshops){
      const info=status(s,q.id)
      const b=button('',()=>{draw(q);dialog.scrollTop=0},'mentorPick')
      b.dataset.mentor=q.id
      b.setAttribute('aria-pressed',String(q===item))
      b.style.setProperty('--stamp',q.colors[0])
      b.append(art(q,96),group('',el('b',contacts[q.mentor].name),el('small',byLesson[q.id].tag)),
        el('span',info.playing?'♫':info.signed?'✓':info.ready?'★':(Number(info.ear)+Number(!!info.booth))+'/2'))
      rows.append(b)
    }
    const sleeve=group('mentorSleeve',art(item,438),group('',tag(who.name+'   /   '+u.tag),el('h3',name),el('p',p.signed?item.reply:item.intro)))
    const desk=group('mentorDesk',sleeve);desk.style.setProperty('--stamp',accent)
    if(p.signed){
      desk.append(group('matNote',tag(celebrate?'Signed  /  New text from '+who.name:'Signed  /  '+who.name),el('p',item.why)))
      const fit=button(p.playing?'Restore plain platters':'Fit these slipmats',()=>{
        if(!fitMat(s,p.playing?'':id))return
        changed=true;save();draw(item)
      },'primary')
      fit.id='equipMat'
      const show=button('Deck cam · 9 ↗',()=>depart(preview))
      show.id='seeMat'
      desk.append(group('doLesson',fit,show),el('small',p.playing?'Fitted at home and on tour. Both platters show this design.':'The design changes the look of both decks. Your grade stays independent.'))
      const next=workshops.find(w=>!s.study.signed.includes(w.id))
      if(next)desk.append(button('Next workshop · '+contacts[next.mentor].name+' ↗',()=>draw(next),'nextMentor'))
      else desk.append(el('p','Full set · All eight designs are yours. Try the same ear tests at Fine detail.','matDone'))
    }else{
      const test=button(u.name+' ↗',()=>depart(()=>learn(id)),'startEar')
      const first=group('mentorStep',tag(p.ear?'01   ✓  Ear test fixed':'01   /   Hear the difference'),test)
      const booth=group('mentorStep practicePaths',tag(p.booth?'02   ✓  '+({pads:'Pad rehearsal',crate:'Checked handoff',pair:'Two-deck handoff',window:'Window take',live:'Live take',file:'Recording'})[p.booth]:'02   /   Try one route'))
      if(!p.booth){
        const pairStart=button(byPair[pair].name+' ↗',()=>depart(()=>mix(pair)))
        const pads=button('32s pads ↗',()=>depart(()=>practice(id,'arcade')))
        booth.append(group('mentorRoute',pairStart,el('small','Finish a guided handoff with these records.')),
          group('mentorRoute',pads,el('small','Match three of four cues and finish the pattern.')),
          group('mentorRoute',button('Use my mix ↗',()=>{
            const sources=group('mentorSources')
            for(const [mode,label] of [['window','VirtualDJ window'],['live','Live input'],['file','Local recording']]){
              sources.append(button(label+' ↗',()=>depart(()=>practice(id,mode))))
            }
            const prior=booth.querySelector('.mentorSources')
            if(prior)prior.remove();else booth.append(sources)
          }),el('small','Play 16s of music. Mark a moment with M, then end your take.')))
      }
      desk.append(first,booth)
      if(p.ready){
        const quiz=group('mentorQuiz',tag('03   /   '+who.name+' asks'),el('p',item.ask))
        const reply=el('p','','quizReply');reply.setAttribute('role','status')
        for(const [i,label] of item.choices.entries()){
          const b=button(label,()=>{
            if(!signRecord(s,id,i)){
              reply.textContent=item.why+' Try the other approach.'
              b.disabled=true;return
            }
            line(s,mentor,item.reply);save();changed=true;draw(item,true)
          },'mentorAnswer')
          quiz.append(b)
        }
        quiz.append(reply);desk.append(quiz)
      }else desk.append(el('small','Finish 01 and 02 for a question from '+who.name+'. Earn the signed slipmats and build your friendship. Any difficulty counts.'))
    }
    dialog.replaceChildren(head,group('mentorGrid',rows,desk))
    requestAnimationFrame(()=>{
      if(!rows.isConnected||rows.scrollWidth<=rows.clientWidth)return
      const b=rows.querySelector('[aria-pressed=true]')
      rows.scrollLeft=b.getBoundingClientRect().left-rows.getBoundingClientRect().left+(b.offsetWidth-rows.clientWidth)/2
    })
  }
  dialog.onclose=()=>{if(changed){changed=false;refresh()}}
  return {open}
}
