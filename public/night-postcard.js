import {el,button,group} from './ui.js'
import {portrait} from './portrait.js'
import {miniature} from './lens.js'
import {addFrame,rollLimit} from './album.js'
import {safeName,saveAs} from './set-tools.js'

function lettering(g,text,x,y,px,limit,color,anchor='left',italic=false){
  g.save()
  g.font=(italic?'italic 900 ':'700 ')+px+'px "Segoe UI", Arial, sans-serif'
  g.textAlign=anchor;g.textBaseline='middle';g.fillStyle=color
  g.fillText(text,x,y,limit);g.restore()
}

// A postcard always has the same landscape composition. Map-only play can
// keep a print too, using the two original pixel portraits.
export function souvenir(s,pick,frame,pose=0){
  const canvas=el('canvas','','nightPrint')
  const w=canvas.width=1280,h=canvas.height=720
  const g=canvas.getContext('2d'),tone=pick.show?.tone||pick.color
  const names=pick.name+' + '+s.name
  canvas.setAttribute('role','img')
  canvas.setAttribute('aria-label',names+' · '+pick.place+' · Night '+pick.night)
  g.imageSmoothingEnabled=false
  if(frame)g.drawImage(frame,0,0,w,h)
  else{
    const sky=g.createLinearGradient(0,0,w,h)
    sky.addColorStop(0,'#21172f');sky.addColorStop(1,'#453474')
    g.fillStyle=sky;g.fillRect(0,0,w,h)
    for(let j=0;j<10;j++){
      g.strokeStyle=j%2?tone:'#827eb7';g.lineWidth=7
      g.beginPath();g.ellipse(650,382,420+37*j,169+32*j,-.3,0,2*Math.PI);g.stroke()
    }
    for(const [i,key] of [pick.key,'me'].entries()){
      g.save();g.translate(w/2+(i===0?-211:211),341);g.rotate(pose?(i?.146:-.146):0)
      g.fillStyle='#fff6d3';g.fillRect(-195,-195,390,408)
      g.drawImage(portrait(key,s.look.artist,i?'#d7ff50':tone),-184,-184,368,368)
      g.restore()
    }
  }
  const fade=g.createLinearGradient(0,432,0,693)
  fade.addColorStop(0,'#0b062000');fade.addColorStop(1,'#0b0620ee')
  g.fillStyle=fade;g.fillRect(0,432,w,288)
  g.fillStyle='#120e23e0';g.fillRect(32,32,332,51)
  lettering(g,'NIGHT LINE   /   '+String(pick.night).padStart(2,'0'),55,57,26,285,tone)
  lettering(g,names,48,631,61,870,'#fffbef','left',true)
  lettering(g,pick.place.toUpperCase()+'    /    '+pick.title.toUpperCase(),51,676,24,845,tone)
  for(let i=0;i<16;i++){
    g.fillStyle=[tone,'#fdcf83','#ed8bd1','#a5effb'][Math.floor(i/4)]
    const height=22+Math.round(57*(1+Math.sin(i*.8+pick.night))*.5)
    g.fillRect(1029+i*12,646-height,8,height)
  }
  lettering(g,pick.party?pick.show.bpm+' BPM':'AFTER HOURS',1219,674,22,185,'#fffbef','right')
  g.strokeStyle='#fff6df';g.lineWidth=16;g.strokeRect(7,7,w-14,h-14)
  return canvas
}
export function showSouvenir({host,s,save,back},pick,photo,memory){
  const note=el('p',memory?.line||'One more for the album.','nightQuote')
  const status=el('small','','nightSaved')
  status.setAttribute('role','status')
  const name=safeName(s.name+' + '+pick.name+' - '+pick.title+' - Night '+pick.night)
  const saveRoll=button('Keep in roll',()=>{
    const image=miniature(photo)
    if(!image||!addFrame(s,{image,room:8,camera:0,area:pick.area,friend:pick.key,party:pick.party})){
      status.textContent='Couldn’t add this one. You can still save the PNG.'
      return
    }
    save();saveRoll.disabled=true;saveRoll.textContent='Kept ✓'
    status.textContent='Saved · Phone → Pulse → Photo roll'
  },'primary')
  saveRoll.id='nightKeep'
  const download=button('Save PNG',()=>{
    photo.toBlob(blob=>{
      if(blob)saveAs(name+'.png',blob)
      else status.textContent='Couldn’t save the picture. Please try again.'
    },'image/png')
  })
  download.id='nightDownload'
  const close=button('Back outside',back)
  close.id='nightBack'
  if(s.roll.length>=rollLimit){saveRoll.disabled=true;status.textContent='Photo roll full · You can still save the PNG.'}
  const e=memory?.entry
  const tally=e?.party&&e.hits?e.hits+' / '+e.total+' echoes':''
  const label=[pick.name,memory?.earned?'+1 ♥':'',tally].filter(Boolean).join('   ·   ')
  host.append(photo,el('b',label,'nightHost'),note,group('nightActions',saveRoll,download,close),status)
  close.focus({preventScroll:true})
}
