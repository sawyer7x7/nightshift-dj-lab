import {auditions} from './runway.js'
import {costOf,basket,saveOutfit,getProperty} from './market.js'
import {checkout} from './register.js'
import {rooms} from './engine.js'
import {$,el,button,group} from './ui.js'
import {applyCollection,collections,categoryNames,identity,normalizeLook,fields,hex} from './look.js'
import {snapshot,restore} from './career.js'

const sections={
  artist:[['Face & hair','face skin eyes iris brows nose detail hair dye beard liner lip art piercing'],['Build & height','build height'],['Style','hat accessory ears phones performance'],['Outfit','outfit fabric shirt trim logo pants trouser shoeType shoe wrist']],
  stage:[['Signature','banner font mark booth frame'],['Show','palette vibe mural beams floor motion']],
  home:[['Room','layout view curtains walls linen wood'],['Furniture','console seat rug shelf sidecar corner'],['Atmosphere','accent lights lamp sign overhead'],['Collection','posters display plant plush companion']]
}
export function designer({lighting,s,render,preview,goHome,save,warn}){
  let draft,tab,previewRoom=2,rotation=0,zoom=false,dragX=null,timer
  let backTo=null,showEyes=false
  function reflectBill(){
    const {items,total}=basket(s,draft.look)
    $('applyLook').textContent=total?'Review · '+total:'Save look'
    $('cartInfo').textContent=(total?items.length+' new · '+total+' CR':tab==='home'?getProperty(s).name:'Owned choices')+'   /   '+s.credits+' CR available'
    $('cartInfo').classList.toggle('short',total>s.credits)
    $('cartInfo').title=items.map(x=>x.name+' · '+x.cost+' CR').join(' / ')
  }
  const audition=$('runway')
  for(const [i,step] of auditions.entries())audition.add(new Option(step.name,i))
  audition.onchange=()=>{
    if(+audition.value&&zoom){zoom=false;showEyes=false;$('zoom').textContent='Face view'}
    audition.classList.toggle('on',+audition.value>0);draw()
  }
  const active=()=>!$('designer').hidden
  function draw(){
    clearTimeout(timer);reflectBill()
    const withoutGlasses=tab==='artist'&&showEyes&&zoom&&!!draft.look.artist.accessory
    const restore=$('eyeView')
    if(restore){
      restore.hidden=!draft.look.artist.accessory
      restore.textContent=withoutGlasses?'Show eyewear':'See eyes'
      restore.setAttribute('aria-pressed',String(withoutGlasses))
    }
    const look=withoutGlasses?{...draft.look,artist:{...draft.look.artist,accessory:0}}:draft.look
    preview({...draft,look,section:tab,previewRoom,editing:true,turn:rotation,closeup:zoom,runway:tab==='artist'?+audition.value:0})
  }
  function show(){
    $('designer').hidden=false
    $('rotate').hidden=tab!=='artist'
    $('zoom').textContent=zoom?'Full body':'Face view'
    $('tabs').replaceChildren()
    for(const [key,name] of Object.entries(categoryNames)){
      const b=button(name,()=>{tab=key;show()},key===tab?'active':'')
      b.id=key==='stage'?'stageLink':key==='home'?'homeStyle':'artistStyle'
      b.setAttribute('aria-pressed',String(tab===key));$('tabs').append(b)
    }
    const root=$('choices')
    root.replaceChildren()
    if(tab==='artist'||tab==='stage'){
      const input=el('input');input.maxLength=24;input.value=draft.name;input.placeholder='Your stage name';input.autocomplete='off'
      input.id='nameEdit'
      input.oninput=()=>{
        draft.name=identity(input.value)
        clearTimeout(timer);timer=setTimeout(draw,220)
      }
      const label=el('label','Artist name','nameField');label.append(input);root.append(label)
    }
    function menu(label,id){
      const row=el('label',label,'editField')
      const select=el('select');select.id=id;row.append(select);root.append(row)
      return select
    }
    if(tab==='stage'){
      const room=menu('Preview venue','viewRoom')
      rooms.forEach((v,i)=>room.add(new Option(v.name,i)))
      room.value=previewRoom
      room.onchange=()=>{previewRoom=Number(room.value);draw()}
      const cues=button('Lighting desk ↗',()=>{draw();lighting()});cues.id='lightEdit';root.append(cues)
    }
    const collection=menu(tab==='artist'?'Wardrobe':tab==='stage'?'Show style':'Room style','collection')
    collection.add(new Option('Try a look…',''))
    collections.forEach(([name],i)=>collection.add(new Option(name,i)))
    collection.onchange=()=>{
      if(collection.value!==''&&applyCollection(draft.look,tab,Number(collection.value)))show()
    }
    for(const [title,keys] of sections[tab]){
      const div=group('editSection',el('h3',title))
      if(tab==='artist'&&title==='Face & hair'){
        const b=button('See eyes',()=>{
          showEyes=!showEyes;zoom=true;$('zoom').textContent='Full body';draw()
        })
        b.id='eyeView';b.title='Hide eyewear in the face preview only'
        div.firstChild.append(b)
      }
      for(const id of keys.split(' ')){
        const [label,choices,paints]=fields[tab][id]
        const row=el('label',label,'editField')
        const value=el('select');value.id='pick-'+id
        value.setAttribute('aria-label',label)
        choices.forEach((name,i)=>{
          const cost=costOf(s,tab,id,i)
          value.add(new Option(name+(cost?' · '+cost+' CR':''),i))
        })
        value.value=draft.look[tab][id];row.append(value);div.append(row)
        const colors=group('swatches')
        const reflect=()=>{
          for(const [i,b] of Array.from(colors.children).entries()){
            b.setAttribute('aria-pressed',String(i===+value.value))
          }
        }
        value.onchange=()=>{
          if(id==='accessory')showEyes=false
          draft.look[tab][id]=+value.value;reflect();draw()
        }
        if(paints){
          paints.forEach(([name,n],i)=>{
            const b=button('',()=>{value.value=i;value.onchange()})
            const cost=costOf(s,tab,id,i)
            b.title=name+(cost?' · '+cost+' CR':'')
            b.classList.toggle('unbought',!!cost);b.setAttribute('aria-label',label+' · '+b.title)
            b.style.setProperty('--chip',hex(n));colors.append(b)
          })
          div.append(colors);reflect()
        }
      }
      root.append(div)
    }
    root.scrollTop=0;draw()
  }
  $('shuffleLook').onclick=()=>{
    const options=fields[tab]
    for(const [id,[,choices]] of Object.entries(options)){
      const owned=choices.map((_,i)=>i).filter(i=>!costOf(s,tab,id,i))
      draft.look[tab][id]=owned[Math.floor(Math.random()*owned.length)]
    }
    show()
  }
  function cancel(){clearTimeout(timer);$('designer').hidden=true;$('rotate').hidden=true;goHome();backTo?.();backTo=null}
  $('cancelLook').onclick=cancel
  $('applyLook').onclick=()=>{
    const {items,total}=basket(s,draft.look)
    const apply=amount=>{
      if(!saveOutfit(s,draft,amount))return false
      save();cancel();return true
    }
    if(!total){apply(0);return}
    const remove=button('Remove unowned items',()=>{
      for(const [part,options] of Object.entries(draft.look))for(const [id,i] of Object.entries(options)){
        if(costOf(s,part,id,i))options[id]=s.look[part][id]
      }
      $('checkout').close();show()
    },'clearCart')
    checkout(s,'Save this look?',items,apply,'Your purchases stay in your collection across homes. Paint colors unlock once for both outfits and interiors.',remove)
  }
  function slots(){
    const list=$('slots');list.replaceChildren()
    for(let i=0;i<3;i++){
      const item=s.presets[i]
      const info=group('',el('strong',item?.name||'Empty slot'),el('p',item?[fields.artist.outfit[1][item.look.artist.outfit],fields.stage.vibe[1][item.look.stage.vibe],fields.home.view[1][item.look.home.view]].join(' / '):'Save your current preview here.'))
      const load=button('Load',()=>{
        restore(draft,i);$('presets').close();show()
      })
      load.disabled=!item
      const store=button(item?'Replace':'Store',()=>{
        if(item&&store.textContent==='Replace'){store.textContent='Confirm';return}
        snapshot(draft,i);save();slots()
      })
      store.disabled=!!basket(s,draft.look).total
      if(store.disabled){store.textContent='Preview';store.title='Purchase this look before storing it.'}
      list.append(group('slot',el('span','0'+(i+1),'caption'),info,load,store))
    }
  }
  $('presetOpen').onclick=()=>{slots();$('presets').showModal()}
  $('zoom').onclick=()=>{
    zoom=!zoom;if(showEyes){showEyes=false;draw()}else render.zoom(zoom);$('zoom').textContent=zoom?'Full body':'Face view'
  }
  function rotate(a){rotation+=a;render.turn(rotation)}
  $('ccw').onclick=()=>rotate(-Math.PI/4)
  $('cw').onclick=()=>rotate(Math.PI/4)
  window.addEventListener('pointerdown',e=>{
    if(active()&&tab==='artist'&&!e.target.closest('button,aside,header,dialog,select,input')&&!document.querySelector('dialog[open]'))dragX=e.clientX
  })
  window.addEventListener('pointermove',e=>{if(dragX!=null&&active()&&tab==='artist'){rotate((e.clientX-dragX)*.014);dragX=e.clientX}})
  for(const end of ['pointerup','pointercancel','blur'])window.addEventListener(end,()=>{dragX=null})
  return {active,cancel,open(key,pick=null,back=null){
    tab=key;rotation=0;zoom=false;showEyes=false
    audition.value=0;audition.classList.remove('on')
    backTo=back
    draft={look:normalizeLook(s.look),name:s.name,presets:s.presets}
    if(pick){
      draft.look[key][pick.id]=pick.i
      zoom=key==='artist'&&['hat','ears','accessory','phones','art','piercing','liner','lip'].includes(pick.id)
      showEyes=key==='artist'&&pick.id==='liner'
    }
    show()
    if(pick)$('pick-'+pick.id)?.scrollIntoView({block:'center'})
  }}
}
