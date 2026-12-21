import {playedRoom} from './side-stages.js'
import {rooms} from './engine.js'
import {blocks,walker,advance,pavement,distance} from './city-map.js'
import {neighbors} from './street-stories.js'
import {gigReaction} from './night-out.js'

// A sidewalk exchange fits in one speech bubble. No quests, unread texts
// or friendship awards for a hello. The regular chat is always optional.
const voices={
  zig:{
    venue:r=>'Hey, I caught your set at '+r+'!',
    again:r=>'Every time you play, I run out of film. Did it again at '+r+'.',
    ask:'Get any photos?',answer:'A couple. My favorite’s just a blur of hands.',
    question:'Favorite part?',fallback:'That grin you get when a mix lands.',
    pace:1.46,
    small:[
      ['Hey, quick question. Flash or no flash?','No flash.','Same. I like keeping the colors in the room.','Flash!','Good. My little camera’s terrible in the dark.'],
      ['Mind if I get a shot of your shoes?','Go for it.','Thanks. I’m doing a whole roll of dance shoes.','Maybe next time.','Of course. See you around.']
    ]
  },
  vinyl:{
    venue:r=>'I saw you play '+r+'! I meant to say hi.',
    again:r=>'I brought a friend to hear you at '+r+' this time.',
    ask:'Were you dancing?',answer:'Till my feet hurt. I wore the wrong shoes.',
    question:'How was it?',fallback:'I kept wanting to ask what you were playing.',
    pace:1.24,
    small:[
      ['Hey, do you listen to both sides before you buy?','Always.','Same. Half my best finds are B-sides.','Just the single.','You’d get out of the shop faster than I do.'],
      ['I just bought a record for the cover. Bad idea?','What’s on the cover?','A cat in a spacesuit. I had to.','I do that too.','Good. I’ll stop feeling guilty.']
    ]
  },
  nate:{
    venue:r=>'Hey, I heard your set at '+r+'.',
    again:r=>'Caught you again at '+r+'. That room has some bass.',
    ask:'Where were you?',answer:'By the sound desk. I’m predictable.',
    question:'How’d it sound?',fallback:'Good from where I was. Could feel the kick in my chest.',
    pace:1.31,
    small:[
      ['You carry earplugs? I’ve got a spare pair.','Got mine.','Nice. Mine live on my keys now.','Thanks!','Anytime. I keep a few pairs in my bag.'],
      ['You ever leave a show and just sit in silence?','Every time.','Best part of my ride home.','I put on a mix.','Even after a long night? You’ve got stamina.']
    ]
  },
  ren:{
    venue:r=>'I caught you at '+r+'. Nice set.',
    again:r=>'You got me out of the house again. Saw you at '+r+'.',
    ask:'Taking notes?',answer:'Maybe one or two. Don’t tell anyone.',
    question:'What stood out?',fallback:'You looked so relaxed up there. I’m jealous.',
    pace:1.65,
    small:[
      ['Quick one. Headphones on one ear or both?','One ear.','Same. I like hearing the room.','Both.','I do that when the booth monitors are rough.'],
      ['Hey, do you ever play the same song twice?','If they ask.','Right? I’m not saying no to a whole dance floor.','Never.','I try not to. Somebody always asks.']
    ]
  },
  mila:{
    venue:r=>'Oh hey! I saw you DJ at '+r+'.',
    again:r=>'Hey, I was up front again when you played '+r+'.',
    ask:'Drawing that night?',answer:'On a receipt. I ran out of paper again.',
    question:'Any highlights?',fallback:'Just watching you pick the next track. You get so focused.',
    pace:1.38,
    small:[
      ['Help me pick a flyer color?','Hot pink.','I’ve got a marker that bright. It squeaks.','Deep blue.','I like that. Silver letters on top.'],
      ['Is it weird to frame a ticket stub?','I’d frame it.','Good. I’ve had it on my fridge for years.','What’s it from?','The first show I ever made a poster for.']
    ]
  },
  ellis:{
    venue:r=>'Hey, I made it to your set at '+r+'!',
    again:r=>'I got another night off and caught you at '+r+'.',
    ask:'Night off?',answer:'Finally. Felt strange going in through the front.',
    question:'How was it?',fallback:'I was about to head home. Ended up staying.',
    pace:1.22,
    small:[
      ['Food after a gig. Sweet or salty?','Sweet.','There’s a place here that does hot doughnuts till two.','Salty.','Chips with extra vinegar. Every time.'],
      ['Is it just me or is it busy tonight?','Feels busy.','Glad I wore the comfy shoes.','Pretty normal.','Maybe I’m just overdue for a night in.']
    ]
  },
  ara:{
    venue:r=>'I was at '+r+' when you played!',
    again:r=>'I saw you at '+r+' this time. Love the lights there.',
    ask:'Working the lights?',answer:'Off duty. Still spent half the set looking up.',
    question:'Favorite moment?',fallback:'I liked trying to guess when you’d bring the next track in.',
    pace:1.39,
    small:[
      ['Which looks better in the fog?','Blue.','Yeah. Makes the whole room feel underwater.','Pink.','Good pick. Looks like a sunset.'],
      ['Do you notice the lights when you’re mixing?','All the time.','Oh good. I always wonder if the DJ can see them.','Hardly ever.','Fair. You’ve got enough going on.']
    ]
  },
  solis:{
    venue:r=>'Hey, I saw your set at '+r+'!',
    again:r=>'Nearly missed my train again after your set at '+r+'.',
    ask:'Catch the train?',answer:'Just. I had to run the last block.',
    question:'What’d you like?',fallback:'I spent the whole ride home looking up new music.',
    pace:1.57,
    small:[
      ['There’s a tiny room past the station. Been in?','Not yet.','Go early. It’s full by ten.','I know it.','Right? Looks like a coffee shop from outside.'],
      ['You walking home or taking the train?','Walking.','Take the long way. The food carts are still out.','Train.','Good call. I’ve been on my feet all day.']
    ]
  }
}

export function sawSet(s,key){
  if(!Object.hasOwn(voices,key))return null
  const fan=s.crowdBook?.[key]
  const night=fan?.visits>0&&Number.isInteger(fan.last)&&fan.last>0&&fan.last<s.night?fan.last:0
  let seen=night?{night,kind:fan.lastMoment}:null
  for(const gig of s.history||[]){
    if(!Number.isInteger(gig?.night)||gig.night<=0||gig.night>=s.night||!Number.isInteger(gig.id)||!rooms[gig.id])continue
    const guest=Array.isArray(gig.friends)&&gig.friends.find(f=>f?.key===key)
    if(!guest&&gig.night!==night)continue
    if(seen&&gig.night<seen.night)continue
    seen={night:gig.night,room:playedRoom(rooms,gig).name,kind:guest?.kind??(gig.night===night?fan?.lastMoment:null)}
  }
  return seen
}

export function helloLines(s,key){
  const who=voices[key],seen=sawSet(s,key)
  const variant=(s.night+Object.keys(voices).indexOf(key))%2
  if(seen){
    const intro=s.crowdBook?.[key]?.visits>1&&!variant?who.again:who.venue
    const line=seen.room?intro(seen.room):'Hey, I’ve seen you play before!'
    const memory=gigReaction(seen.kind)
    return {line,replies:[[who.ask,who.answer],[who.question,memory||who.fallback]]}
  }
  const [line,a,x,b,y]=who.small[variant]
  return {line,replies:[[a,x],[b,y]]}
}

// Choose someone who really lives on this block. The draw is stable for
// the night, so going home or opening the map doesn't reroll a greeting.
export function pickVisitor(s,area,spoken=new Set()){
  const choices=[]
  for(const [i,key] of blocks[area].people.entries()){
    if(spoken.has(key)||s.bonds?.[key]?.at(-1)?.night===s.night||
       s.neighborhood?.entries?.some(e=>e.key===key&&e.night===s.night))continue
    const seen=sawSet(s,key),age=seen?s.night-seen.night:Infinity
    const known=!!(s.hearts?.[key]||s.bonds?.[key]?.length||s.together?.[key])
    const roll=((s.night-1)*37+area*29+i*53)%101
    const chance=age<=4?65:seen?42:known?34:17
    if(age>1&&roll>=chance)continue
    const priority=(seen?200+Math.max(0,60-age*12):0)+(known?12:0)+(roll%11)
    choices.push({key,priority,wait:4.8+roll%29/10})
  }
  return choices.sort((a,b)=>b.priority-a.priority)[0]||null
}

// Only active street time counts. A visitor walks to the spot where
// they saw the player and never chases them or takes the controls.
export function streetVisits(s){
  let night=-1,area=-1,spots=[],pending=null,guest=null,idle=0,cooldown=0
  const spoken=new Set(),visited=new Set()
  function reset(){
    if(guest){guest.point.x=guest.origin.x;guest.point.z=guest.origin.z}
    guest=null;idle=0
  }
  function enter(id,points){
    reset()
    if(s.night!==night){
      spoken.clear();visited.clear();cooldown=0;night=s.night
    }
    area=id;spots=points
    pending=visited.size<2&&!visited.has(id)?pickVisitor(s,id,spoken):null
  }
  function interrupt(key){
    if(key)spoken.add(key)
    enter(area,spots)
  }
  function dismiss(){
    if(guest&&guest.phase!=='return'){guest.phase='return';guest.elapsed=0}
  }
  function respond(i){
    if(guest?.phase!=='hello'||![0,1].includes(i))return
    guest.phase='answer';guest.elapsed=guest.idle=0
    guest.line=guest.replies[i][1]
  }
  function step(dt,hero,busy,still=false,hold=false){
    cooldown=Math.max(0,cooldown-dt)
    if(!guest){
      if(!pending||cooldown||busy){idle=0;return null}
      const point=spots.find(p=>p.key===pending.key)
      if(!point)return null
      const dist=distance(hero,point)
      if(dist<1.87||dist>7.4){idle=0;return null}
      idle+=dt
      if(idle<pending.wait)return null
      const {x,z,key}=point,actor=neighbors[key]
      const side=Math.sign(x-hero.x)||point.side
      const origin={x,z,angle:Math.PI-point.side*.38}
      const dest=pavement(hero.x+side*1.39,hero.z-.45)
      dest.angle=Math.atan2(dest.x-hero.x,dest.z-hero.z)
      const body={...walker(x,z,origin.angle),key,host:true,side,gesture:actor.gesture}
      guest={point,origin,dest,body,phase:'approach',elapsed:0,idle:0,key,pace:voices[key].pace,
        ...helloLines(s,key)}
      if(still)Object.assign(body,dest)
    }
    const {body,point,origin,dest,key}=guest
    if((busy||distance(hero,dest)>2.65)&&guest.phase!=='return')dismiss()
    const returning=guest.phase==='return'
    // Advance integrates gait from distance travelled. A different pace
    // changes each person's footwork without stretching their stride.
    const arrived=advance(body,dt*guest.pace/2.64,{},returning?origin:dest)
    point.x=body.x;point.z=body.z
    if(returning&&(arrived||still)){reset();return null}
    if(arrived&&guest.phase==='approach'){
      guest.phase='hello';guest.elapsed=guest.idle=0
      visited.add(area);spoken.add(key);pending=null;cooldown=75
    }
    guest.elapsed+=dt
    if(!hold)guest.idle+=dt
    body.a=.13
    body.reaction=still||returning?0:guest.phase==='approach'?.16:
      .21+.73*Math.max(0,1-guest.elapsed/1.7)
    if(!returning&&guest.idle>(guest.phase==='answer'?8:14))dismiss()
    return guest
  }
  return {enter,interrupt,reset,step,dismiss,respond,current:()=>guest}
}
