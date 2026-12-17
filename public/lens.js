import {$,el,group,button} from './ui.js'
import {getProperty} from './market.js'
import {rooms,stamp} from './engine.js'
import {addFrame,frameLimit,removeFrame,rollLimit} from './album.js'
import {angles,homeShots,Director} from './director.js'
import {blocks} from './city-map.js'
import {regulars} from './regulars.js'
import {nightLabel} from './night-out.js'
const pref='nightshift.lighting'
const title=f=>f.friend?nightLabel(f)+' · '+regulars[f.friend].name:f.room===8?'At home':rooms[f.room].name
function download(src,name){
  const a=el('a');a.href=src;a.download=name;document.body.append(a);a.click();a.remove()
}
export function miniature(frame){
  const small=el('canvas');small.width=512;small.height=288
  const g=small.getContext('2d')
  const scale=Math.max(512/frame.width,288/frame.height)
  const w=frame.width*scale,h=frame.height*scale
  // Fit portrait framing on phones, with cropped wings around the full shot.
  if(frame.width<frame.height){
    g.filter='blur(9px) brightness(.42)'
    g.drawImage(frame,(512-w)/2-12,(288-h)/2-12,w+24,h+24)
    g.filter='none'
    const iw=frame.width*288/frame.height
    g.drawImage(frame,(512-iw)/2,0,iw,288)
  }else g.drawImage(frame,(512-w)/2,(288-h)/2,w,h)
  for(const quality of [.84,.72,.59,.43]){
    const image=small.toDataURL('image/jpeg',quality)
    if(image.length<frameLimit)return image
  }
}
export function viewfinder({output,lighting,career:s,get,render,warn,save,refresh,setView}){
  const dialog=$('lens'),director=new Director()
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  let still=reduced,soft=reduced,queued='',back=null,needsHome=false
  try{
    const prefs=JSON.parse(localStorage.getItem(pref))
    if(typeof prefs?.still==='boolean')still=prefs.still
    if(typeof prefs?.soft==='boolean')soft=prefs.soft
  }catch{}
  const options=()=>{
    render.options({still,soft})
    try{localStorage.setItem(pref,JSON.stringify({still,soft}))}catch{}
  }
  options()
  const viewTitle=(copy,heading,exit)=>group('lensHead',group('',el('div',copy,'caption'),el('h2',heading)),button('×',exit,'x'))
  const where=()=>get().room===8?homeShots:angles
  function pictures(callback){
    back=callback||null
    const exit=()=>dialog.close()
    const head=viewTitle('Local · '+s.roll.length+' / '+rollLimit,'Photo roll',exit)
    const grid=group('rollGrid')
    const intro=el('p','P saves a frame from the 3D game. Set a photo on the console at your current home, or use one from the night in a Pulse recap.')
    for(const f of s.roll){
      const b=button('',()=>detail(f))
      const img=el('img');img.src=f.image;img.alt=title(f)
      b.append(img,el('b',title(f)),el('small','Night '+f.at+(s.projectors[s.address]===f.id?'  ·  On display':'')))
      grid.append(b)
    }
    dialog.replaceChildren(head,intro,grid)
    if(!s.roll.length)dialog.append(el('div','Your first shot will appear here.','emptyRoll'))
    if(!back)dialog.append(button('‹ Camera',menu))
    if(!dialog.open)dialog.showModal()
    dialog.scrollTop=0
  }
  function detail(f){
    const show=()=>pictures(back)
    const featured=s.projectors[s.address]===f.id
    const pin=button(featured?'Restore home visuals':'Show on home console',()=>{
      if(featured)delete s.projectors[s.address]
      else s.projectors[s.address]=f.id
      needsHome=true;save();detail(f)
    },'primary')
    const img=el('img','','fullShot');img.alt=title(f);img.src=f.image
    const room=getProperty(s).name
    const del=button('Remove',()=>{
      confirm.hidden=false;del.hidden=true
    })
    const confirm=group('discardRoll',el('p','Remove this photo? Recaps using it will switch to venue art.'),
      button('Keep',()=>detail(f)),button('Remove photo',()=>{
        removeFrame(s,f.id);needsHome=true;save();show()
      }))
    confirm.hidden=true
    const label=f.friend?blocks[f.area].name:(f.room===8?homeShots:angles)[f.camera]
    dialog.replaceChildren(viewTitle('Night '+f.at+'  /  '+f.artist,title(f),()=>dialog.close()),img,
      el('p',label+(f.seconds?' · '+stamp(f.seconds):'')+'   /   '+(featured?'On display · ':'Home · ')+room),
      group('camActions',button('‹ Roll',show),pin,button('Save JPEG',()=>download(f.image,'Nightshift-'+f.id+'.jpg')),del),confirm)
    dialog.scrollTop=0
  }
  function queue(still){
    if(!still&&s.roll.length>=rollLimit){pictures();warn('Your roll is full. Save or remove a photo to make space.');return}
    queued=still?'png':'roll';if(dialog.open)dialog.close()
  }
  function expose(){
    if(!queued)return
    const action=queued;queued=''
    try{
      const {room,seconds,camera}=get()
      const frame=$('scene')
      if(action==='png'){
        frame.toBlob(blob=>{
          if(!blob){warn('Could not export this frame.');return}
          const url=URL.createObjectURL(blob)
          download(url,'Nightshift-night-'+s.night+'-'+Date.now()+'.png')
          setTimeout(()=>URL.revokeObjectURL(url),5000)
        })
        return
      }
      const image=miniature(frame)
      if(addFrame(s,{image,room,camera,seconds:Math.round(seconds)})){
        save()
        if(!document.body.classList.contains('clean'))warn('In the roll · '+s.roll.length+' / '+rollLimit+'  ·  Phone → Pulse')
      }else warn('Could not save the photo. Try Download PNG in Camera.')
    }catch{warn('Could not capture this frame.')}
  }
  function toggle(){
    if(get().room===8||get().editing)return
    director.auto=!director.auto;director.reset()
    setView(director.auto?0:get().camera,true)
  }
  function check(label,checked,action){
    const box=el('input')
    box.type='checkbox';box.checked=checked
    box.onchange=()=>{action(box.checked);options()}
    const line=el('label');line.append(box,document.createTextNode(label));return line
  }
  function menu(){
    back=null
    const {room,camera,playing,editing}=get()
    const header=viewTitle(playing?'On air · clock continues':'3D view','Camera',()=>dialog.close())
    const grid=group('shotGrid')
    for(const [i,name] of where().entries()){
      const btn=button(name,()=>{setView(i);dialog.close()},camera===i?'selected':'')
      btn.prepend(el('kbd',i+1));grid.append(btn)
    }
    const auto=button('0   /   Auto director   ·   '+(director.auto?'On':'Off'),()=>{toggle();dialog.close()},director.auto?'lensOn':'')
    auto.hidden=room===8||editing
    auto.title='Change angles at phrase boundaries and on musical accents'
    const hide=button('H · Hide controls',()=>{dialog.close();document.body.classList.add('clean')})
    const shot=button('P · Take photo',()=>queue(false),'primary')
    const cues=button('L · Lighting desk ↗',()=>{dialog.close();lighting()})
    cues.id='lightMenu';cues.hidden=room===8
    dialog.replaceChildren(header,grid,auto,cues,group('camChecks',
      check('Steady camera',still,v=>still=v),check('Gentle lights',soft,v=>soft=v)),
      group('camActions',shot,button('Roll · '+s.roll.length+'/'+rollLimit,()=>pictures()),button('Save full PNG',()=>queue(true)),hide),
      el('p','Photographs capture only the game. PNG saves the full frame without the controls. Tap the scene or press H to bring controls back.'))
    if(room!==8)dialog.append(output.menu())
    if(!dialog.open)dialog.showModal()
    dialog.scrollTop=0
  }
  $('camMenu').onclick=menu
  dialog.onclose=()=>{
    if(needsHome){refresh();needsHome=false}
    if(back){const callback=back;back=null;callback()}
  }
  $('cleanExit').onclick=()=>document.body.classList.remove('clean')
  document.addEventListener('click',e=>{
    if(document.body.classList.contains('clean')&&[document.body,document.documentElement,$('scene')].includes(e.target))document.body.classList.remove('clean')
  })
  return {
    key(k){
      if(k==='p'){queue(false);return true}
      if(k==='0'){toggle();return true}
      return false
    },
    manual(){director.auto=false;director.reset()},
    reset(){director.reset()},
    get still(){return still},get soft(){return soft},
    get enabled(){return director.auto&&get().room!==8&&!get().editing},
    direct(beat,energy,events,playing,circle){
      if(!this.enabled)return
      const next=director.cue(beat,energy,events,playing,circle)
      if(next!==null)setView(next,true)
    },
    expose,pictures
  }
}
