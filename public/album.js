import {regulars} from './regulars.js'
// A small roll of hand-picked WebGL frames. It is entirely local, including
// the copies used in Pulse and on the home console. One copy per frame.
export const rollLimit=8,frameLimit=55000
export function validFrame(url){
  if(typeof url!=='string'||url.length>frameLimit||!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(url))return false
  // Only baseline JPEGs in the same size as the app's miniature. Discard
  // invalid/oversized headers in imported career files before image decode.
  try{
    const bytes=atob(url.slice(23))
    const u8=i=>bytes.charCodeAt(i),u16=i=>256*u8(i)+u8(i+1)
    if(u16(bytes.length-2)!==0xffd9)return false
    let size=false
    for(let i=2;i<bytes.length-4;){
      const marker=u16(i),len=u16(i+2)
      if((marker>>8)!==255||len<2||i+2+len>bytes.length)return false
      if(marker===0xffda)return size
      if(marker===0xffc0){
        if(size||len!==17||u8(i+4)!==8||u16(i+5)!==288||u16(i+7)!==512||u8(i+9)!==3)return false
        size=true
      }else if((marker&0xfff0)!==0xffe0&&![0xffdb,0xffc4,0xffdd].includes(marker))return false
      i+=2+len
    }
  }catch{return false}
  return false
}
export function readRoll(raw){
  if(!Array.isArray(raw))return []
  const roll=[],keys=new Set()
  for(const frame of raw.slice(0,rollLimit)){
    if(!frame||typeof frame.id!=='string'||!/^shot-\d{1,12}$/.test(frame.id)||keys.has(frame.id)||!validFrame(frame.image))continue
    if(!Number.isInteger(frame.room)||frame.room<0||frame.room>8)continue
    const safe=(n,limit)=>Number.isInteger(n)&&n>0&&n<=limit?n:0
    keys.add(frame.id)
    const street=frame.room===8&&Number.isInteger(frame.area)&&frame.area>=0&&frame.area<4&&
      typeof frame.friend==='string'&&Object.hasOwn(regulars,frame.friend)
    roll.push({id:frame.id,room:frame.room,at:safe(frame.at,1e8),seconds:safe(frame.seconds,86400),
      ...(street?{area:frame.area,friend:frame.friend,party:frame.party===true}:{}),
      camera:safe(frame.camera,8),artist:typeof frame.artist==='string'?frame.artist.slice(0,22):'',image:frame.image})
  }
  return roll
}
export function addFrame(s,info){
  if(s.roll.length>=rollLimit)return
  const photo=readRoll([{...info,artist:s.name,at:s.night,id:'shot-'+(s.serial+1)}])[0]
  if(!photo)return
  while(s.roll.some(f=>f.id===photo.id))photo.id='shot-'+(++s.serial+1)
  s.serial++;s.roll.unshift(photo)
  return photo
}
export function removeFrame(s,id){
  const i=s.roll.findIndex(f=>f.id===id)
  if(i===-1)return false
  s.roll.splice(i,1)
  for(const entry of s.feed)if(entry.photo===id)delete entry.photo
  for(const key of Object.keys(s.projectors))if(s.projectors[key]===id)delete s.projectors[key]
  return true
}
export function atGig(s,draft){
  return s.roll.filter(frame=>frame.room===draft.room&&frame.at===draft.at)
}
