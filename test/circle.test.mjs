import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Audience} from '../public/audience.js'
import {Director} from '../public/director.js'
import {layout} from '../public/dancers.js'
import {pose,bodyParts} from '../public/motion.js'
import {soloMood,spotlight,stepAround,supporter} from '../public/circle.js'
import {castFloor} from '../public/regulars.js'

function openFloor(id,n=0){
  const seed=7821+n*109,places=layout(id,seed)
  castFloor(places,id)
  const room=new Audience(places,id,seed+48)
  for(const p of room.people){
    p.a=p.tracking=p.stamina=.83
    p.lastHit={a:.97,kind:p.taste.favorites[0],at:0,t:0}
  }
  return room
}
test('dance circles require actual favorite reactions and leave walks and scoring alone',()=>{
  const a=openFloor(1),b=openFloor(1)
  for(const p of a.people)p.lastHit.kind='texture'
  assert.equal(a.circle.update(a.people,0,1,true,.65),null)
  for(const p of a.people)p.lastHit=null
  const c=new Audience(a.layout,1,a.seed)
  c.circle.update=()=>null
  b.reset()
  let watched=0
  for(let frame=0;frame<990;frame++){
    const cue=frame%110===20?[{kind:frame<390?'swap':'vocal',t:frame/20,strength:1}]:[]
    for(const room of [b,c])room.update(frame/10,.78,.05,120,{pulse:true,shimmer:.77,bass:.82},cue)
    if(b.stats.circle)watched++
  }
  assert(watched>55)
  assert.deepEqual(b.report(),c.report())
  b.beginSlot()
  assert.equal(b.circle.active,null)
  assert.equal(b.circle.count,0)
})
test('ring clearance in crowded venues even at staggered start times',()=>{
  for(let room=0;room<8;room++)for(let n=0;n<17;n++){
    const {layout,people,circle}=openFloor(room,n)
    const c=circle.update(people,0,1,true,.71)
    assert(c&&c.members.length>=4)
    assert(people[c.j].taste.favorites.includes(c.kind))
    for(let k=0;k<=20;k++){
      circle.update(people,.217*k,1+.109*k,true,.71)
      for(const m of c.members){
        assert(!people[m.j].route)
        const p=layout[m.j]
        for(let j=0;j<layout.length;j++){
          const q=layout[j]
          if(j===m.j||Math.abs(p.x-q.x)>1.55||Math.abs(p.z-q.z)>1.55)continue
          const other=c.members.find(o=>o.j===j)
          const dist=Math.hypot(p.x+m.x-q.x-(other?.x||0),p.z+m.z-q.z-(other?.z||0))
          assert(dist>=Math.min(.815,Math.hypot(p.x-q.x,p.z-q.z))-1e-6)
        }
      }
    }
  }
})
test('turning guests keep a foot planted in world space through 5-step turns and 8-step spins',()=>{
  const {cos,sin,PI}=Math
  const body={s:1.08,stance:.183,angle:-.374},out=bodyParts()
  for(const spin of [true,false])for(const side of [-1,1]){
    const dx=spin?0:.22,dz=spin?0:.11,prev=[]
    const pivot=side*(spin?2*PI:2.34)
    for(let i=0;i<=800;i++){
      const u=i/800,r=spin?u:u*u*(3-2*u),x=r*dx,z=r*dz,angle=pivot*r,yaw=angle+body.angle
      for(const key of ['x','y','z','waistTwist','hipRoll'])out[key]=0
      stepAround(out,body,{dx,dz,angle,x,z,pivot,side,blend:1,cheer:0,foot:u},spin)
      let planted=0
      for(let f=0;f<2;f++){
        const foot=out.ankles[f]
        const world=[x+body.s*(foot.x*cos(yaw)+foot.z*sin(yaw)),z+body.s*(foot.z*cos(yaw)-foot.x*sin(yaw))]
        if(foot.y<.08101){
          if(prev[f])assert(Math.hypot(world[0]-prev[f][0],world[1]-prev[f][1])<1e-6)
          prev[f]=world;planted++
        }else prev[f]=null
        assert(foot.y>=.081-1e-6)
        if(i===0||i===800)assert(Math.abs(foot.z)<1e-6)
      }
      assert(planted>=1)
    }
  }
})
test('both solo routines per audience type settle back to the crowd, even with a stopped beat',()=>{
  const body={s:.92,shoulder:.22,hip:.19,stance:.19,angle:.123}
  const out=bodyParts(),solo=bodyParts(),seen=new Set()
  for(const alternate of [0,1])for(let id=0;id<8;id++){
    const {people,circle}=openFloor(1)
    circle.count=alternate
    for(const p of people)p.id=id
    const c=circle.update(people,0,1,true,.71),lead=people[c.j]
    seen.add(id+'/'+c.first+'/'+c.second)
    for(let j=0;j<165;j++){
      const b=j/15,now=1+b/2
      circle.update(people,b,now,true,.71)
      pose(out,lead,body,b,now)
      pose(solo,soloMood(lead,c),body,b,now)
      const angle=spotlight(out,solo,body,c)
      assert(Number.isFinite(angle+out.y+out.wrist[0].z+out.ankles[0].x))
      for(const m of c.members){
        const p=people[m.j]
        pose(out,p,body,b,now)
        supporter(out,body,p,m)
        assert(Number.isFinite(out.headYaw+out.y+out.wrist[1].x+out.ankles[1].z))
      }
    }
    for(let j=0;j<130;j++)circle.update(people,11,6.5+j*.05,false,0)
    assert.equal(circle.active,null)
  }
  assert.equal(seen.size,16)
})
test('auto camera goes to the circle on a normal cut and respects a manual view',()=>{
  const d=new Director()
  d.auto=true
  assert.equal(d.cue(0,.72),0)
  assert.equal(d.cue(4,.72,[],true,{age:1}),null)
  assert.equal(d.cue(16,.72,[],true,{age:6}),4)
  d.auto=false
  assert.equal(d.cue(32,.72,[],true,{age:4}),null)
})
