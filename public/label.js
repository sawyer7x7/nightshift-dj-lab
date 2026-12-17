import {dollars} from './money.js'
import {planVideo} from './video-plan.js'
import {savedCheckpoints} from './crate-grade.js'
import {mysteryBook} from './listening-call.js'
import {makeTrack,cutId,demoError,labelText,has,stepValue,bandmates} from './composition.js'
import {rooms} from './engine.js'

export const recordLimit=12
export const routes={
  diy:{name:'Self-release',release:20,fans:9,second:36,extra:9,from:'zig',pitch:'Let’s press it ourselves. A small crowd on day one, more cash if you take it on the road.'},
  orbit:{name:'Lunar Radio',release:55,fans:28,second:10,extra:16,from:'vinyl',pitch:'I can get it on the late show. They’ll cover the party and introduce you to a bigger audience.'}
}
export const recordById=(s,id)=>s.label?.items.find(r=>r.id===id)
export const loadedSong=s=>recordById(s,s.label?.selected)
export const framedRecord=(s,home=s.address)=>recordById(s,s.label?.walls[home])
export const canInvite=(s,id)=>!id||has(bandmates,id)&&(s.hearts[id]||0)>=2
export const recordStage=r=>r.spins.length===3?'Gold sleeve':r.issue?'Released':r.route?'Release party':r.first?'Label meeting':'Demo'
export function recordBrief(r){
  if(!r.first)return 'Play a full career gig with this record to meet Bea.'
  if(!r.route)return 'Bea heard the demo. Choose a release and a party venue.'
  if(!r.issue)return 'Earn a rebooking at '+rooms[r.venue].name+' with this record to release it.'
  if(r.spins.length<3)return 'Earn a rebooking with this record in '+(3-r.spins.length===1?'one more room.':'two more rooms.')
  return 'Released in three rooms. The framed sleeve has a gold stamp.'
}
export function catalogState(s,raw={}){
  const draft=makeTrack(raw?.draft),items=[],walls={}
  if(!canInvite(s,draft.guest))draft.guest=''
  const out={draft,items,selected:'',walls,videos:{}}
  if(raw?.videos?.draft)out.videos.draft=planVideo(raw.videos.draft)
  for(const v of (Array.isArray(raw?.items)?raw.items:[]).slice(0,recordLimit)){
    if(!v||typeof v!=='object'||!v.title)continue
    const track=makeTrack(v),id=cutId(track)
    if(v.id!==id||items.some(r=>r.id===id)||!canInvite(s,track.guest)||demoError(track))continue
    const night=stepValue(v.night,1,s.night,1)
    const first=stepValue(v.first,night,s.night,0)
    const venue=stepValue(v.venue,0,Math.min(7,s.unlocked),-1)
    const route=first&&venue>=0&&has(routes,v.route)?v.route:''
    const issue=route?stepValue(v.issue,first,s.night,0):0
    const spins=issue?[venue]:[]
    if(issue&&Array.isArray(v.spins)){
      for(const n of v.spins.slice(0,3)){
        if(Number.isInteger(n)&&n>=0&&n<=s.unlocked&&rooms[n]&&!spins.includes(n)&&spins.length<3)spins.push(n)
      }
    }
    const artist=labelText(v.artist,22)||s.name
    const drills={trained:!!v.trained,checkpoints:savedCheckpoints(v.checkpoints).slice(0,6),mystery:mysteryBook(v.mystery)}
    if(raw?.videos?.[id])out.videos[id]=planVideo(raw.videos[id])
    items.push({...track,...drills,led:v.led!==false,artist,id,night,first,route,venue:route?venue:-1,issue,spins,missed:!!route&&!issue&&!!v.missed})
  }
  if(items.some(r=>r.id===raw?.selected))out.selected=raw.selected
  for(const key of Object.keys(s.homes||{})){
    if(items.some(r=>r.id===raw?.walls?.[key]))walls[key]=raw.walls[key]
  }
  return out
}
export function cutDemo(s){
  const song=makeTrack(s.label.draft),id=cutId(song)
  const issue=demoError(song)
  if(issue)return {error:issue}
  if(!canInvite(s,song.guest))return {error:'Build two hearts with this artist before cutting a duet.'}
  if(recordById(s,id))return {error:'This arrangement is already on your shelf. Change the music to make another version.'}
  if(s.label.items.length>=recordLimit)return {error:'Your twelve slots are full. Save the WAV of an old record before removing it from the shelf.'}
  const r={...song,led:true,trained:false,checkpoints:[],mystery:mysteryBook(),id,artist:s.name,night:s.night,first:0,venue:-1,route:'',issue:0,spins:[],missed:false}
  if(s.label.videos?.draft)s.label.videos[id]=planVideo(s.label.videos.draft)
  s.label.items.unshift(r);s.label.selected=id
  if(!s.label.walls[s.address])s.label.walls[s.address]=id
  return {record:r}
}
export function updateArtwork(s){
  const d=s.label.draft,r=recordById(s,cutId(d))
  if(!r||r.issue||demoError(d))return false
  r.title=labelText(d.title);r.palette=d.palette;r.shape=d.shape
  return true
}
// Edit a saved demo directly without loading its music into a different
// draft. Only a still-identical draft should follow a sleeve revision.
export function replaceSleeve(s,id,design){
  const record=recordById(s,id),title=labelText(design?.title)
  if(!record||record.issue||!title)return false
  const {palette,shape}=makeTrack(design)
  if(palette!==design.palette||shape!==design.shape)return false
  const draft=s.label.draft
  const linked=cutId(draft)===id&&['title','palette','shape'].every(k=>draft[k]===record[k])
  const artwork={title,palette,shape}
  Object.assign(record,artwork)
  if(linked)Object.assign(draft,artwork)
  return true
}
export function removeRecord(s,id){
  const i=s.label.items.findIndex(r=>r.id===id)
  if(i<0)return false
  if(s.label.selected===id)s.label.selected=''
  for(const [key,code] of Object.entries(s.label.walls))if(id===code)delete s.label.walls[key]
  if(s.label.videos)delete s.label.videos[id]
  s.label.items.splice(i,1)
  return true
}
export function bookRelease(s,id,route,venue){
  const r=recordById(s,id)
  if(!r?.first||r.issue||!has(routes,route)||!Number.isInteger(venue)||venue<0||venue>s.unlocked||!rooms[venue])return false
  if(r.route===route&&r.venue===venue)return false
  r.route=route;r.venue=venue;r.missed=false
  s.label.selected=r.id
  return true
}
// Use only a completed booking. This function is called after the score is
// final. A single show can earn one bonus, irrespective of how many titles
// were present. No label, accessory, room decoration or purchase enters REP.
export function artistShow(s,token,venue,passed){
  const r=recordById(s,token)
  if(!r||!rooms[venue])return null
  const effect={cash:0,fans:0,perks:[],messages:[],id:r.id}
  const {title,artist}=r
  const room=rooms[venue],route=routes[r.route]
  if(!r.first){
    r.first=s.night
    effect.perks.push('First spin · '+title+' · meet Bea in Records')
    effect.messages.push(['vinyl','Heard “'+title+'” at '+room.name+'. I have a slot on Lunar Radio. Or take it independent with Zig. Find me in Records → Shelf.'])
    if(r.guest){
      s.hearts[r.guest]=Math.min(5,(s.hearts[r.guest]||0)+1)
      effect.messages.push([r.guest,'I heard our part in “'+title+'” over the big speakers. Tell me when we’re doing the release.'])
    }
    return effect
  }
  if(!route||r.spins.length>=3||r.spins.includes(venue))return null
  if(!r.issue&&r.venue!==venue)return null
  if(!passed){
    if(r.issue)return null
    if(!r.missed){
      effect.messages.push(['host'+venue,'The record is still yours. Work on the room first. I’ll hold the release for another night at '+room.name+'.'])
      r.missed=true
    }
    effect.perks.push('Release held · another chance at '+room.name)
    return effect
  }
  r.spins.push(venue)
  if(!r.issue){
    r.issue=s.night;r.missed=false
    effect.cash=route.release;effect.fans=route.fans
    effect.post=[route.from,artist+' just dropped “'+title+'” at '+room.name+'. Who heard it first?',41+venue*6]
    effect.messages.push([route.from,'“'+title+'” is out. Take it to two different rooms for the last two spins. We’ll stamp the cover in gold.'])
  }else{
    effect.cash=route.second;effect.fans=route.extra
    if(r.spins.length===3){
      effect.messages.push(['ara','Three rooms, three different crowds. I stamped the sleeve of “'+title+'” in gold. Put it on your wall.'])
      effect.post=['ara','From a bedroom loop to three dance floors. The gold sleeve for '+artist+' is ready.',65+venue*5]
    }
  }
  const kind=r.spins.length===1?'Release':r.spins.length===3?'Gold sleeve':'Second spin'
  effect.perks.push(kind+' · '+title+' · +'+dollars(effect.cash)+', +'+effect.fans+' fans')
  return effect
}

// Track only local catalog codes that were audible for at least eight bars.
// A missing title is unknown. Cue decks, still frames and outages do not count.
export function titleCode(title){
  return String(title||'').toUpperCase().match(/\bNSLP[A-F\d]{8}\b/)?.[0]||''
}
export class OnAirRecords{
  constructor(s){
    this.items=new Map(s.label.items.map(r=>[r.id,r.bpm]))
    this.beats=new Map();this.played=[];this.last=null;this.selected=s.label.selected
  }
  hear(t,signal,decks){
    const dt=this.last==null?0:t-this.last
    this.last=t
    if(!signal||dt<=0||dt>.5)return
    const speeds=new Map()
    for(const d of decks){
      if(!d.is_audible||d.volume<=.015)continue
      const id=d.recordId??titleCode(d.get_title)
      if(!this.items.has(id)||this.played.includes(id)||speeds.has(id))continue
      const bpm=d.get_bpm
      speeds.set(id,Number.isFinite(bpm)&&bpm>=40&&bpm<=320?bpm:this.items.get(id))
    }
    for(const [id,bpm] of speeds){
      const beats=(this.beats.get(id)||0)+dt*bpm/60
      this.beats.set(id,beats)
      if(beats>=32-1e-8)this.played.push(id)
    }
  }
  get chosen(){return this.played.includes(this.selected)?this.selected:this.played[0]||''}
}
