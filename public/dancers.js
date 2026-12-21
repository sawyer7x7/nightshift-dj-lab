import {pleatPanels} from './pleats.js'
import {audition,signatures} from './runway.js'
import {stageCalls,CrowdCalls,leadFloor,callExpression} from './show-calls.js'
import {chestRig,solveChest,kneeGuide,clothPoint,flexWeight} from './spine.js'
import {printedCloth,writePrint,finishCloth} from './textiles.js'
import {paintFace,uploadFaces} from './face-paint.js'
import {plantFeet,armPole} from './contact.js'
import {visibleCast} from './visible-cast.js'
import {supporter,soloMood,spotlight} from './circle.js'
import {anatomy,expression,faceGeometry} from './features.js'
import {poseFingers,fingerPoints,gripFor,easeWrist,touchControl} from './hands.js'
import {followHead,hang} from './secondary.js'
import {handProps} from './glowsticks.js'
import {raiseHand} from './crowd-props.js'
import {followControl,playDesk} from './console.js'
import {partnerDance,turnTogether,meetPartner} from './duos.js'
import {wardrobe} from './wardrobe.js'
import {walking} from './floor.js'
import {regulars,castFloor,describe} from './regulars.js'
import * as T from './vendor/three.module.min.js'
import {Audience,random} from './audience.js'
import {bodyParts,pose,hinge} from './motion.js'
import {skins,dyes,color,defaults} from './look.js'
export {random}
const {sin,cos,PI,min,max}=Math
const TAU=2*PI
const pick=(r,a)=>a[Math.floor(r()*a.length)]
// Cross sections run from the floor to the top of the form. The forward axis is -Z.
// Wide faces on the front leave room for expressions even at low resolution.
function carve(rings,n=10){
  const pos=[],tint=[],idx=[]
  rings.forEach(([y,w,d,z=0,shade=1],j)=>{
    for(let i=0;i<n;i++){
      const t=TAU*(i+.5)/n
      pos.push(w*sin(t),y,z-d*cos(t));tint.push(shade,shade,shade)
      if(j){
        const a=(j-1)*n+i,b=(j-1)*n+(i+1)%n
        idx.push(a,a+n,b,b,a+n,b+n)
      }
    }
  })
  for(let i=1;i<n-1;i++){
    const f=(rings.length-1)*n
    idx.push(0,i,i+1,f,f+i+1,f+i)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(tint,3));g.setIndex(idx)
  const flat=g.toNonIndexed();flat.computeVertexNormals()
  return flat
}
// Keep clothing choices on a separate seed. A cosmetic edit must never change
// anyone's taste, timing, or response to the music.
function localLook(l,r,room){
  const bright=room===4||room===2||room===3
  const picks=a=>pick(r,a)
  const neutral=[0,13,16,16,17,17,18,19,20,21,22,23]
  if(r()<(bright?.49:.86)){
    l.shirt=picks(neutral)
    l.trim=r()<.22?l.trim:picks([16,16,17,18,19,21,21,22,23])
    l.trouser=picks([13,13,16,16,16,17,17,18,18,19,14,21])
    l.shoe=picks([16,16,17,21,1,0,14])
    if(!bright)l.pants=picks([0,0,0,1,1,3,4,5,5,7,8,9,10])
    l.outfit=picks([0,0,1,2,3,4,4,5,5,6,7,10,10,11,13,14])
    l.fabric=picks([0,0,0,0,0,1,9,10,10,11])
  }
  if(!bright){
    if(l.accessory)l.accessory=picks([0,0,1,2,2,4,6,9])
    if(l.hat)l.hat=picks([1,1,2,3,3,5,7,10,11])
    if(l.dye>=3&&r()<.73)l.dye=picks([0,0,0,1,1,2,9])
    if(l.art&&r()<.76)l.art=0
    if(l.ears&&r()<.41)l.ears=picks([0,1,2])
  }
}
function castLook(r,room){
  const n=a=>Math.floor(r()*a)
  const skin=n(8),hair=n(25),dye=r()<.83?n(5):5+n(5)
  const shirt=pick(r,[0,0,1,1,2,3,4,6,7,8,9,10,11,12,13]),trim=(shirt+1+n(15))%16
  return {build:n(8),height:n(6),face:n(5),skin,hair,dye,beard:r()<.72?0:1+n(4),
    hat:r()<.27?1+n(12):0,accessory:r()<.72?0:1+n(10),ears:r()<.47?0:1+n(7),phones:2,
    outfit:room===2&&r()<.5?pick(r,[2,6,7,9,10,12,14,15]):n(17),shirt,trim,shoe:pick(r,[1,1,0,15,2,trim]),
    pants:r()<(room===2?.62:.2)?2:pick(r,[0,0,1,1,3,4,5,6,7,8,9,10,11]),shoeType:n(7),wrist:r()<.57?1+n(4):0,logo:r()<.62?0:1+n(5),trouser:pick(r,[0,0,13,13,15,8,12,14,11])}
}
const builds=[
  [.178,.145,.114,.446,.89],[.245,.175,.158,.435,1.22],[.197,.212,.14,.395,1.03],[.241,.236,.21,.415,1.32],
  [.187,.163,.133,.383,.96],[.223,.169,.137,.425,1.05],[.195,.176,.126,.465,.94],[.238,.194,.184,.393,1.27]
]
function person(info,look,dj=false){
  const [shoulder,hip,waist,torso,size]=builds[look.build]
  const h=[.89,.935,.978,1.025,1.067,1.109][look.height]
  const head=[1,.99,1.066,.956,.962][look.face]
  const height=[1,.99,.96,.96,1.07][look.face]
  const headWidth=head*(1+(size-1)*.29)
  return anatomy({...info,dj,look,shoulder,hip,waist,torso,size,headWidth,height,
    skin:skins[look.skin][1],hair:dyes[look.dye][1],shirt:color(look.shirt),accent:color(look.trim),leg:color(look.trouser),shoes:color(look.shoe),
    stance:hip*.73+.048,s:h,thick:.916*Math.pow(size,.68),near:dj||info.row<4,close:dj||info.row<2})
}
export {layout} from './floor-layout.js'
import {layout} from './floor-layout.js'
export function dancers(scene,room,options={}){
  const seed=options.seed??7821,home=room===8
  const visitor=home&&options.visitor&&regulars[options.visitor]
  const street=options.street
  const locations=street?street.map(p=>({...p,tasteId:regulars[p.key]?.taste})):home?(visitor?[{x:.882,z:options.playerZ-.05,row:0,angle:PI-.36}]:[]):layout(room,seed)
  const row=street?[]:castFloor(locations,room,visitor?[options.visitor]:options.guests||[],options.performer||options.cohost,options.locals)
  let watching=Math.max(0,row.findIndex(i=>locations[i].key===options.guests?.[0]))
  if(!options.guests?.[0])watching=Math.max(0,row.findIndex(i=>locations[i].key==='nate'))
  const audience=new Audience(locations,room,seed+48),r=random(seed*3+room*70)
  const detail=random(seed*53+room*29),featuresRng=random(5407+seed*79+room*71)
  const fabrics=random(seed*17+room*3+752),locals=random(seed*239+room*107+483)
  const people=locations.map(v=>{
    const outfit=castLook(r,room)
    const pattern=fabrics()<(room===4?.64:room===0?.31:.42)?1+Math.floor(fabrics()*8):0
    const lips=fabrics()>.62?1+Math.floor(fabrics()*7):0,liner=fabrics()>.74?1+Math.floor(fabrics()*7):0
    Object.assign(outfit,{fabric:pattern,liner,lip:lips})
    Object.assign(outfit,{iris:Math.floor(detail()*6),detail:detail()<.46?Math.floor(1+detail()*4):0,art:detail()<(room===4?.45:.19)?Math.floor(1+detail()*6):0,piercing:detail()<.29?Math.floor(1+detail()*5):0})
    if(v.key)Object.assign(outfit,regulars[v.key],{face:regulars[v.key].taste%5,height:(regulars[v.key].taste+1)%5,iris:regulars[v.key].taste%6,detail:regulars[v.key].taste%5,art:({ara:4,zig:3,ellis:1,mila:5})[v.key]||0,piercing:({nate:4,solis:2,vinyl:1})[v.key]||0,trouser:13,shoe:1})
    if(v.key)Object.assign(outfit,{logo:regulars[v.key].logo||0,fabric:({zig:3,mila:5,ara:8,solis:4,vinyl:6})[v.key]||0,
      liner:({mila:5,vinyl:6,ara:4})[v.key]||0,lip:({mila:4,solis:3,ara:2,vinyl:1})[v.key]||0})
    Object.assign(outfit,{eyes:v.key?(outfit.taste+2)%6:Math.floor(featuresRng()*6),brows:v.key?outfit.taste%5:Math.floor(featuresRng()*5),nose:v.key?(outfit.taste+1)%5:Math.floor(featuresRng()*5)})
    if(!v.key)localLook(outfit,locals,room)
    return person(v,outfit)
  })
  function followGuest(delta=0){
    if(!row.length)return null
    if(typeof delta==='string'){
      const at=row.findIndex(i=>locations[i].key===delta)
      if(at>=0)watching=at
    }else watching=(watching+delta+row.length)%row.length
    const i=row[watching]
    const snap=describe(locations[i],audience.people[i],audience.t,people[i].s)
    if(people[i].hello>.3)snap.activity='Waving hello'
    const u=people[i].cue
    if(u?.amount>.35)snap.activity=stageCalls[u.id].activity
    const member=people[i].circle
    if(member){
      snap.x+=member.x;snap.z+=member.z;snap.cheer=member.amount
      if(member.cheer>.3)snap.activity=member.clap?'Clapping for the soloist':'Cheering on the circle'
    }
    const pair=people[i].duo
    if(pair?.amount>.24){
      const mate=locations[audience.people[i].friend]
      snap.activity=(pair.kind==='five'?'High five':'Fist bump')+' with '+(mate.name||'a friend')
      snap.pair={x:mate.x,z:mate.z,height:people[audience.people[i].friend].s,amount:pair.amount}
    }
    return snap
  }
  const dj=person({x:0,z:home?-.8:-7.96,angle:PI,row:0},options.look?.artist||defaults.artist,true)
  people.push(dj)
  let opening=false,lead=0
  const djFriend=regulars[options.cohost]||regulars.ren
  const cohost=options.cohost&&!home?person({x:1.34,z:-8.03,angle:Math.PI-.27,row:0},
    {...defaults.artist,...djFriend,phones:1,height:(djFriend.taste+1)%5,face:djFriend.taste%5,shoe:1,trouser:13,performance:1},true):null
  if(cohost)people.push(cohost)
  const calls=new CrowdCalls(people,dj)
  const djStyle=signatures[dj.look.performance]
  const player={a:.46,tracking:1,side:1,gesture:'wave',reaction:0,style:djStyle,old:djStyle,weight:1,hand:1,phase:.84,
    stride:.85,flair:1.12,turn:0,smile:.7,timing:.03,elastic:.78,sway:1,rate:.84}
  const partner={...player,hand:-1,side:-1,phase:2.4,timing:-.041,style:'jack',old:'jack'}
  const mat=new T.MeshLambertMaterial(),shine=new T.MeshBasicMaterial({fog:true})
  const sculpt=new T.MeshLambertMaterial({vertexColors:true})
  // Roll off bright moving spots before writing the low-resolution color
  // buffer. Keep skin hues and clothing gradients even near a beam.
  for(const m of [mat,sculpt])m.onBeforeCompile=program=>{
    program.fragmentShader=program.fragmentShader.replace('#include <opaque_fragment>',`
      // Preserve faces under colored washes while grounding the shaded facets.
      float meanLight = dot(outgoingLight, vec3(.30,.58,.12));
      outgoingLight = mix(outgoingLight,vec3(meanLight),.097) * .832;
      float peakChannel = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b));
      float excess = max(peakChannel - 0.44, 0.0);
      outgoingLight *= 1.0 - (excess * excess) / ((0.61 + excess) * max(peakChannel, 0.0001));
      #include <opaque_fragment>
    `)
  }
  const batches=[]
  const front=people.filter(p=>p.near).length
  function batch(geo,n,material=mat){
    const m=new T.InstancedMesh(geo,material,n)
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.frustumCulled=false;m.count=0
    scene.add(m);batches.push(m);return m
  }
  const count=people.length,detailHands=2*people.filter(p=>p.close).length
  const pleated=people.filter(p=>p.look.pants===8).length
  const box=batch(new T.BoxGeometry(),count*27+front*59+pleated*16)
  const stripe=batch(new T.BoxGeometry(),count*8+front*44,shine)
  const globe=batch(new T.IcosahedronGeometry(1,0),count*35+front*55+detailHands*5)
  const ball=batch(new T.SphereGeometry(1,9,6),count*8+front*16)
  const tube=batch(new T.CylinderGeometry(.79,1,1,7),count*29+front*26+detailHands*14+pleated*17)
  const band=batch(new T.CylinderGeometry(1,1,1,12),count*8)
  const glowTube=batch(new T.CylinderGeometry(.88,1,1,8),count*2,shine)
  const hoop=batch(new T.TorusGeometry(1,.128,4,12),front*22+count*4,shine)
  const shadow=batch(new T.CircleGeometry(1,12).rotateX(-PI/2),count*3,new T.MeshBasicMaterial({transparent:true,opacity:.43,depthWrite:false}))
  const heads=batch(...faceGeometry(carve([[-.146,.42,.49,-.36,.72],[-.11,.78,.79,-.15,.93],[-.044,.98,.99,-.045],
    [.033,1.02,1],[.096,.95,.93,.025],[.137,.74,.71,.048],[.154,.25,.28,.04]],12),sculpt,people))
  const vest=batch(...printedCloth(carve([[-.035,.95,.88,0,.7],[.17,.9,.92,0,.87],[.47,.909,.97],[.76,1,1.09,-.056],[.905,1.025,.987],[.972,.902,.89],[1.033,.51,.72]],10),sculpt,count))
  const hips=batch(carve([[-.134,.885,.99,0,.65],[-.039,1.04,1.06],[.034,.94,.97]],10),count,sculpt)
  const shoe=batch(carve([[-.056,.88,1,0,.74],[-.036,1,1],[.012,.93,.93,.05],[.054,.86,.56,.36]],8),count*2,sculpt)
  const boot=batch(carve([[-.069,.98,1,0,.7],[-.044,1,1.015]],8),count*4,sculpt)
  const joint=batch(carve([[-.5,.89,.9,0,.78],[-.31,1,1],[.07,.953,.985],[.39,.758,.785],[.5,.733,.76,0,.91]],8),count*8,sculpt)
  const fingers=fingerPoints()
  const extras=handProps(scene,locations.length)
  const cast=visibleCast(batches,people.length)
  let first=true
  const temp=new T.Object3D(),local=new T.Matrix4(),origin=new T.Matrix4(),chest=new T.Matrix4(),face=new T.Matrix4(),feet=new T.Matrix4()
  const vec=new T.Vector3(),up=new T.Vector3(0,1,0),tone=new T.Color()
  const nearBlack=0x171224,cream=0xfff1d5,gold=0xffc560
  const rib=chestRig(),piece=new T.Vector3(),facing=new T.Quaternion()
  let parent=origin,hem=0,cutHeight=1
  function attach(frame,x,y,z,pitch,yaw,roll,w=1,h=1,d=1){
    temp.position.set(x,y,z);temp.scale.set(w,h,d);temp.rotation.set(pitch,yaw,roll,'YXZ');temp.updateMatrix()
    frame.multiplyMatrices(parent,temp.matrix)
    parent=frame
  }
  function part(m,c,x,y,z,w,h,d,roll=0,pitch=0,yaw=0,axis=null){
    const deform=parent===spine&&m!==vest&&y<hem+cutHeight*.77
    const bend=deform?flexWeight((y-hem)/cutHeight):0
    if(deform){
      clothPoint(piece,rib,x,y,z,(y-hem)/cutHeight)
      x=piece.x;y=piece.y;z=piece.z
    }
    if(!first&&!axis&&!pitch&&!yaw&&!roll&&!bend){
      // Direct affine transform for the unrotated parts of a face, outfit or prop.
      const a=parent.elements,b=m.instanceMatrix.array,i=(m.count++)*16
      for(let r=0;r<3;r++){
        b[i+r]=a[r]*w;b[i+4+r]=a[4+r]*h;b[i+8+r]=a[8+r]*d
        b[i+12+r]=a[r]*x+a[4+r]*y+a[8+r]*z+a[12+r]
      }
      b[i+3]=b[i+7]=b[i+11]=0;b[i+15]=1
      return
    }
    temp.position.set(x,y,z);temp.scale.set(w,h,d)
    if(axis)temp.quaternion.setFromUnitVectors(up,axis)
    else temp.rotation.set(pitch,yaw,roll,'YXZ')
    if(bend)temp.quaternion.premultiply(facing.identity().slerp(rib.between,bend))
    temp.updateMatrix();local.multiplyMatrices(parent,temp.matrix)
    if(first){
      if(m.count>=m.instanceMatrix.count)throw Error('Exceeded character mesh budget '+m.instanceMatrix.count)
      m.setColorAt(m.count,tone.setHex(c))
    }
    m.setMatrixAt(m.count++,local)
  }
  function line(m,c,a,b,rad,frac=1,end=1,pad=.019){
    vec.subVectors(b,a)
    const length=vec.length(),q=end-.5*frac
    part(m,c,a.x+vec.x*q,a.y+vec.y*q,a.z+vec.z*q,rad,length*frac+pad,rad,0,0,0,vec.normalize())
  }
  const skinTint=(c,x)=>first?tone.setHex(c).multiplyScalar(x).getHex():c
  const clothes=wardrobe({part,line,box,stripe,globe,tube,glowTube,band,ball,hoop,tint:skinTint})
  const skirt=pleatPanels({part,tube,box,tint:skinTint})
  const tip=new T.Vector3()
  function hair(p,out){
    const {hair:h,shirt,accent:t,look:l,near}=p,style=l.hair,hat=l.hat
    const capped=hat>0&&hat<4||hat===5||hat===7||hat===9||hat===10||hat===11
    if(style!==10){
      const cropped=style===8||capped
      part(ball,h,0,cropped?.088:.103,.017,cropped?.123:.136,cropped?.078:.095,cropped?.134:.152)
      if(style!==8)part(ball,h,0,.026,.067,.129,.135,.093)
      if(!capped){
        if(style===1||style===11){
          part(globe,t,0,.162,.074,.074,.066,.078)
          part(ball,h,0,.204,.089,.1,.099,.101)
          if(style===11){
            const r=.9*out.hairSide+.068*sin(out.headYaw),pitch=-.312+.77*out.hairDepth
            hang(tip,0,.21,.133,.312,r,pitch)
            part(ball,h,tip.x/2,(tip.y+.21)/2,(tip.z+.133)/2,.078,.198,.087,r,pitch)
            if(near)part(globe,h,tip.x,tip.y,tip.z,.053,.091,.067,r*.83,pitch*1.2)
          }
        }
        if(style===3){
          part(ball,h,0,.111,.052,.19,.173,.171)
          for(let j=0;j<9;j++){
            const a=j*TAU/9
            part(globe,h,.138*sin(a),.117+.025*cos(3*a),.032+.114*cos(a),.094,.115,.097)
          }
        }
        if(style===6)for(let j=0;j<4;j++)part(globe,h,-.087+j*.05,.146+.016*sin(j),-.053,.072,.087-.008*j,.104,-.58,-.28)
        if(style===7)for(const k of [-1,1]){
          part(globe,t,k*.106,.169,.021,.039,.038,.042)
          part(ball,h,k*.137,.186,.038,.079,.083,.078)
        }
        if(style===0)part(globe,h,.004,.124,-.029,.129,.064,.132)
      }
      clothes.hairstyle(p,out,capped)
      if([2,4,5,9].includes(style)){
        const locks=style===5||style===9,len=style===2?.142:.23
        for(const k of [-1,1]){
          if(locks){
            const n=near?5:3
            for(let j=0;j<n;j++){
              const length=.24+.11*sin(j*4.8+k*.61)+(style===9?.073:.014)
              const x=k*(.105+.024*sin(1.8*j)),z=.014+j*.031
              const angle=k*.104+out.hairSide*(.45+.063*j),pitch=-.12+out.hairDepth*(.48+.082*j)
              hang(tip,x,.063,z,length,angle,pitch)
              part(tube,h,(x+tip.x)/2,(.063+tip.y)/2,(z+tip.z)/2,.035,length,.035,angle,pitch)
              if(near&&j%2===0)part(globe,t,tip.x,tip.y,tip.z,.024,.029,.023)
            }
          }else{
            part(ball,h,k*.103,.017-len*.39,.062,.06,len,.111,k*.08,.027)
            if(style===4)part(ball,h,k*.135+.067*out.hairSide,-.116,.012-.077*out.hairDepth,.046,.182,.061,k*.05+.54*out.hairSide,-.14+.49*out.hairDepth)
          }
        }
        if(!locks)part(ball,h,0,-.056,.114,.123,len,.074)
        if(!capped&&style===2)part(globe,h,0,.107,-.088,.143,.056,.071,-.08)
      }
    }
    if(hat===1||hat===2){
      part(tube,shirt,0,.129,.008,.163,.12,.169)
      if(hat===1)part(box,t,0,.082,-.128,.249,.019,.174,0,.087)
      else part(tube,t,0,.075,.003,.204,.03,.208)
      part(stripe,t,0,.134,-.135,.056,.042,.01)
    }else if(hat===3){
      part(ball,t,0,.134,.034,.142,.124,.153)
      part(tube,shirt,0,.093,.014,.16,.065,.172)
    }else if(hat===4)part(tube,t,0,.073,.002,.147,.036,.148)
    clothes.millinery(p,out)
    if(l.phones!==2){
      for(const k of [-1,1]){
        const y=l.phones===1&&k===1?.076:0
        part(ball,nearBlack,k*.149,y,.002,.046,.084,.078)
        part(globe,t,k*.183,y,.002,.021,.057,.051)
        part(box,nearBlack,k*.134,.12,.004,.028,.155,.047,k*.275)
      }
      part(box,t,0,.191,.005,.254,.027,.046)
    }
  }
  function features(p,out,mood){
    const {look:l,skin,near,close}=p
    if(close)clothes.faceArt(p)
    const z=-.124,eyes=l.accessory,beard=l.beard
    if(beard===4)part(globe,skinTint(skin,.12),0,-.131,-.084,.033,.03,.029)
    const [width,nHeight,depth,bridge]=p.nose,tipZ=z-depth*.76,tipY=bridge-nHeight*.37
    part(globe,skin,0,bridge,z+.002,width*.88,nHeight*.957,depth*.84)
    if(close){
      part(globe,skinTint(skin,1.02),0,tipY,tipZ,width*.74,.01,.007)
      for(const k of [-1,1])part(globe,skinTint(skin,.79),width*.6*k,tipY-.005,tipZ+.006,width*.398,.004,.005)
    }
    for(const k of [-1,1]){
      if(near){
        part(globe,skin,k*.118,-.012,0,.023,.044,.028)
        if(l.ears===1||l.ears===4)part(hoop,gold,k*.137,-.073,-.013,.022,.031,.018,0,0,k*.64)
        clothes.earrings(p,k,out)
        if(l.ears===2)part(globe,cream,k*.133,-.037,-.014,.013,.013,.013)
      }
      const side=-k*.24
      clothes.eyewear(p,k,z,side)
      if(eyes===1||eyes===4){
        if(eyes===1)part(box,nearBlack,k*.059,.008,z-.01,.105,.054,.034,-k*.063,0,side)
        else part(ball,0x421449,k*.057,.008,z-.01,.044,.044,.021,0,0,side)
        if(near)part(stripe,eyes===1?0x8bb9ce:p.accent,k*.062,.022,z-.029,.053,.005,.005,k*.034,0,side)
      }
      if(eyes===2)part(hoop,gold,k*.056,.004,z-.014,.048,.038,.024,0,0,side)
      if(eyes>0&&eyes!==7&&near)part(box,nearBlack,k*.113,.015,-.061,.01,.012,.139,0,0,k*.093)
    }
    if(eyes>0&&eyes!==7)part(box,nearBlack,0,.017,z-.017,.049,.009,.012)
    if(eyes===3){
      part(box,nearBlack,0,.01,z-.006,.245,.075,.044)
      part(stripe,p.accent,0,.021,z-.032,.231,.027,.007)
    }
  }
  function clothing(p){
    const {look:l,shirt:c,accent:t,skin,near,torso:y,size,shoulder:w}=p
    const type=l.outfit
    const radius=w*.91+(type===5?.017:type===13?.044:0),depth=.124*size+(type===5?.016:type===13?.029:0),z=-depth
    const low=type===14?.093:type===6?.105:type===12?.07:.036
    hem=low;cutHeight=y-low
    if(low>.04)part(tube,skin,0,.074,0,p.waist*.99,.155,.115*size)
    writePrint(vest,p,rib,low)
    part(vest,c,0,low,0,radius,y-low,depth)
    part(tube,skinTint(skin,.79),0,y+.057,0,.055,.136,.054)
    part(tube,type===2?skin:t,0,y+.004,-.012,.087,.031,.089)
    if(type===5)part(ball,t,0,y+.018,.088,.167,.084,.105)
    clothes.torso(p,y,w,z)
    if(near){
      if(l.ears===3||l.ears===4){
        for(const k of [-1,1])part(box,gold,k*.047,y-.049,z-.022,.011,.145,.011,-k*.737)
        part(globe,gold,0,y-.118,z-.029,.023,.03,.012)
      }
    }
  }
  const palmTurn=new T.Quaternion(),palmRot=new T.Euler(),palm=new T.Matrix4(),axis=new T.Vector3(),upward=new T.Vector3()
  function hand(p,mood,k,elbow,wrist,atDeck,t,beat){
    const {x,y,z}=wrist
    if(!p.close){
      part(globe,p.skin,x,y,z,.048*p.thick,.058,.047*p.thick,.24*k)
      if(p.near)part(globe,p.skin,x-.029*k,y+.005,z-.018,.023,.029,.024)
      return
    }
    const touch=p.duo?.side===k?p.duo.amount:0,high=touch&&p.duo.kind==='five'
    const cue=p.cue?.amount&&p.cue.pose?p.cue:null
    const gesture=cue?(cue.point===k?'point':cue.clap?'clap':'wave'):mood.gesture,amount=cue?cue.pose:mood.reaction
    const open=gesture==='wheel'||gesture==='salute'||gesture==='wave'||gesture==='float'||gesture==='trace'||gesture==='jump'||gesture==='clap'
    const pointing=(gesture==='point'||mood.style==='disco'&&amount<.3)&&(cue?cue.point:mood.hand)===k
    axis.subVectors(wrist,elbow).normalize()
    if(open||gesture==='heart')axis.lerp(upward.set(gesture==='heart'?-k*.6:k*.12,1,0),amount*.66)
    const table=(home?1.017:1.1)+(p.look.height-3)*.037
    const contact=atDeck*max(0,min(1,(table+.34-y*p.s)/.17))*max(0,min(1,(-z*p.s-.14)/.155))
    const grip=contact?gripFor(mood,k,t,beat,contact):null
    if(contact)axis.lerp(upward.set(-k*.054,-.094,-1),.96*contact)
    if(axis.lengthSq()<.01)axis.set(0,1,0)
    temp.position.copy(wrist);temp.quaternion.setFromUnitVectors(up,axis.normalize())
    if(grip)temp.quaternion.multiply(palmTurn.setFromEuler(palmRot.set(0,-grip.turning*.34,grip.turning,'YXZ')))
    if(cue?.clap){
      palmTurn.setFromEuler(palmRot.set(-.136,k*1.57,0,'YXZ'))
      temp.quaternion.slerp(palmTurn,cue.clap)
    }
    if(!cue&&mood.tut>0&&mood.reaction<.48){
      palmTurn.setFromEuler(palmRot.set(0,0,mood.frameTilt*k,'YXZ'))
      temp.quaternion.slerp(palmTurn,mood.tut*(1-2*mood.reaction))
    }
    const prop=mood.prop?.side===k&&mood.prop
    if(prop){
      palmTurn.setFromEuler(palmRot.set(prop.tilt,0,prop.turn,'YXZ'))
      temp.quaternion.slerp(palmTurn,prop.amount)
    }
    if(touch){
      const angle=high?p.duo.turn:p.duo.turn*.86
      palmTurn.setFromEuler(palmRot.set(0,angle,high?0:-k*1.206,'YXZ'))
      temp.quaternion.slerp(palmTurn,touch)
    }
    const handWidth=.76+.22*(p.thick-.92)
    temp.scale.set(handWidth,.857,handWidth);temp.updateMatrix();palm.multiplyMatrices(parent,temp.matrix)
    parent=palm
    const loose=mood.openPalm||0,flick=mood.hand===k?mood.snapHand||0:0
    const curl=max(prop?prop.amount*.96:0,.225*contact+(1-contact)*Math.min(1,max(.06,.54+(open?-.50:.44)*amount-.45*loose+.26*flick)))
    const spread=cue?.clap?.17:max(loose*.68,open?amount*.92:.085)*(1-touch)+(high?touch:0)
    const bend=curl*(1-touch)+(high?.05:.94)*touch
    part(globe,p.skin,0,.011,0,.053,.059,.032)
    part(globe,p.skin,-k*.032,.004,-.012,.026,.044,.02,-k*.33)
    const joints=poseFingers(fingers,k,bend,spread,pointing?max(.44,amount):.7*flick,grip?.type,grip?.amount,grip?.pulse)
    for(let j=0;j<5;j++){
      const base=4*j,n=j===4?2:3,radius=j===4?.0142:j===3?.0098:.0114
      for(let f=0;f<n;f++)line(tube,p.skin,joints[base+f],joints[base+f+1],radius*(1-f*.08),1,1,.009)
      const end=joints[base+n],rad=radius*.8
      part(globe,p.skin,end.x,end.y,end.z,rad,rad,rad)
    }
    parent=origin
  }
  const shoulders=new T.Vector3(),elbow=new T.Vector3(),wrist=new T.Vector3(),knee=new T.Vector3(),hip=new T.Vector3()
  const pole=new T.Vector3(),spine=new T.Matrix4(),hipFrame=new T.Matrix4(),out=bodyParts()
  const solo=bodyParts()
  function drawPerson(p,mood,beat,t,booth,view){
    const l=p.look,kick=p.dj&&booth?(cohost?(p===cohost?lead:1-lead):1):0
    pose(out,mood,p,beat,t,p.dj,kick)
    if(kick>.9){
      const v=touchControl(mood,-1,t)+touchControl(mood,1,t)
      if(v){
        const control=mood.control.control
        const far=control==='top'||control==='hi'?1:control==='lo'||control==='mid'?.62:.12
        out.pitch-=v*.245*far
        out.headPitch-=.108*v
        out.twist*=1-v*.67
      }
    }
    const member=p.circle
    let spin=0
    if(member)supporter(out,p,mood,member)
    if(p.solo?.solo){
      const dancer=soloMood(mood,p.solo)
      pose(solo,dancer,p,beat,t)
      spin=spotlight(out,solo,p,p.solo)
      if(p.solo.solo>.59)mood=dancer
    }
    raiseHand(out,mood,p,beat)
    turnTogether(out,p)
    if(p.cue)leadFloor(out,p,mood,t)
    const route=mood.route
    if(route?.away)walking(out,route,p)
    plantFeet(out,p,mood,beat)
    followHead(p,out,t)
    expression(out,mood,t,kick)
    if(p.cue)callExpression(out,p)
    const {x,y,z}=out
    const rootY=street?0:p.dj?(home?0:.83):0
    const portrait=p.dj&&view==='artist'
    const center=p.dj&&home
    temp.position.set(center?(portrait?0:options.playerX||0):p.x+(member?.x||0),rootY,center?(portrait?1.55:options.playerZ??-.8):p.z+(route?.offset||0)+(member?.z||0))
    temp.rotation.set(0,portrait?PI+(options.turn||0):route?.heading??p.angle+(member?.angle||spin),0)
    temp.scale.setScalar(p.s);temp.updateMatrix()
    origin.copy(temp.matrix);parent=origin
    part(shadow,0x090617,.41*x,.005,.36*z,.44,1,.264)
    attach(hipFrame,x,y,z,0,out.waistTwist,out.hipRoll)
    part(hips,p.leg,0,0,0,p.hip,.99,.119*p.size)
    if(l.pants===3)part(tube,p.leg,0,-.119,.005,p.hip*1.24,.308,.181*p.size)
    part(band,l.pants===4?p.accent:nearBlack,0,.021,0,p.hip*1.023,.043,.131*p.size)
    if(p.near)part(box,l.pants===4?p.shirt:gold,0,.018,-.132*p.size,.056,.032,.022)
    parent=origin
    solveChest(rib,out,p,mood,beat)
    const root=rib.base
    attach(spine,root.x,root.y,root.z,out.pitch,out.twist,out.roll)
    clothing(p)
    // The whole face, fringe and jewelry follow the neck. Counter-rotation keeps
    // a dancer looking at the artist or their neighbor as the shoulders turn.
    attach(face,0,p.torso+.183+out.neck,-.019,out.headPitch,out.headYaw,out.headRoll,.787*p.headWidth,.838*p.height,.839)
    paintFace(heads,p,out,mood)
    part(heads,p.skin,0,0,0,.122,1,.128)
    hair(p,out);features(p,out,mood)
    parent=origin
    // Locate wrists in chest space, then solve arms and legs in the local root
    // so a torso twist never drags either foot across the dance floor.
    temp.position.copy(root);temp.quaternion.copy(rib.high);temp.scale.setScalar(1);temp.updateMatrix()
    chest.copy(temp.matrix)
    for(let i=0;i<2;i++){
      const k=i*2-1,ankle=out.ankles[i],spread=k*p.hip*.49,thick=p.thick
      hip.set(x+spread*cos(out.waistTwist),y+spread*sin(out.hipRoll),z-spread*sin(out.waistTwist))
      hinge(hip,ankle,kneeGuide(pole,out,i,k),knee,.431,.433)
      if(l.pants===8)skirt.foldKnee(p,out,i,knee)
      const shorts=[2,3,8,11].includes(l.pants),baggy=[1,5,9].includes(l.pants)
      if(l.pants===5&&p.near){
        const px=hip.x*.45+knee.x*.55+k*.086*thick,py=hip.y*.45+knee.y*.55,pz=hip.z*.45+knee.z*.55
        part(box,skinTint(p.leg,1.26),px,py,pz,.05,.14,.126,-k*.041)
        part(box,p.accent,px+k*.028,py+.05,pz,.02,.028,.136)
      }
      if(l.pants===9){
        line(tube,p.leg,knee,ankle,.118*thick,.848,.814,.018)
        if(p.near){
          line(tube,p.accent,ankle,knee,.097*thick,.079,.146,.003)
          line(tube,p.leg,hip,knee,.134*thick,.49,.877,.019)
        }
      }
      if(l.pants===10){
        line(tube,p.accent,knee,hip,.106*thick,.29,.48,.003)
        if(p.near)for(let j=0;j<3;j++)line(tube,j===1?p.accent:nearBlack,knee,ankle,.086*thick,.062,.124+.087*j,.004)
      }
      if(l.pants===11){
        line(tube,p.leg,hip,knee,.134*thick,.8,.83,.01)
        line(tube,p.accent,hip,knee,.114*thick,.09,.88,.004)
        if(p.near)line(tube,cream,hip,knee,.113*thick,.059,.798,.003)
      }
      if(l.pants===6){
        line(tube,p.leg,ankle,knee,.128*thick,.718,.774,.013)
        if(p.near)line(tube,p.accent,ankle,knee,.131*thick,.061,.116,.003)
      }else if(l.pants===7)line(tube,skinTint(p.leg,1.5),ankle,knee,.089*thick,.167,.274,.006)
      const cuffed=shorts&&!baggy
      line(joint,cuffed?p.skin:p.leg,hip,knee,(baggy?.116:cuffed?.086:.097)*thick)
      if(cuffed&&l.pants!==11){
        const len=l.pants===8?.63:l.pants===3?.65:.795
        line(tube,p.leg,hip,knee,.119*thick,len,len,.018)
      }
      line(joint,shorts?p.skin:p.leg,knee,ankle,(shorts?.062:baggy?.095:.078)*thick)
      const jointRadius=(shorts?.058:baggy?.087:.072)*thick
      part(globe,shorts?p.skin:p.leg,knee.x,knee.y,knee.z,jointRadius,.074,jointRadius*1.04)
      if(shorts&&p.near)line(tube,p.shoes,knee,ankle,.059*thick,.3,1,.003)
      const grounding=1/(1+2.8*max(0,ankle.y-.074))
      part(shadow,0x090617,ankle.x,.008,ankle.z-.049,.115*grounding,1,.172*grounding,0,0,out.footYaw[i])
      attach(feet,ankle.x,ankle.y,ankle.z,out.footPitch[i],out.footYaw[i],0)
      const sneaker=l.shoeType||0,sole=sneaker===2?.029:0
      part(shoe,p.shoes,0,sole,-.038,.083,1,.157)
      part(boot,sneaker===4?nearBlack:cream,0,0,-.038,.083,1,.157)
      if(sneaker===2)part(boot,p.accent,0,sole,-.038,.083,1.34,.157)
      if(sneaker===1||sneaker===4){
        part(tube,p.shoes,0,.065,.011,.081,sneaker===1?.128:.198,.087)
        part(tube,p.accent,0,sneaker===1?.113:.146,.011,.084,.032,.086)
      }
      if(sneaker===5){
        part(tube,p.shoes,0,.083,.011,.081,.154,.086)
        for(let j=0;j<3;j++)part(globe,j===2?p.accent:cream,k*.088,.062+.03*j,.036+.022*j,.022,.018,.084-.014*j,0,-.32-.164*j)
      }
      if(sneaker===6)for(let j=0;j<3;j++)part(box,j===1?cream:p.accent,k*.076,.008,-.014-.027*j,.011,.061,.018,0,.36)
      if(p.near&&sneaker===3)part(box,p.accent,.071*k,.005,-.074,.016,.027,.151,0,-.221)
      if(p.close)for(let j=0;j<3;j++)part(box,cream,0,.044+sole-.009*j,-.064-.027*j,.085,.008,.009,0,-.271)
      if(p.near)part(box,p.accent,0,.019,-.108,.112,.024,.055,0,-.31)
      parent=origin
      const height=p.torso-.052+rib.rise[i]
      shoulders.set(k*(p.shoulder*.91+rib.width[i]),height,rib.forward[i]).applyMatrix4(chest)
      wrist.copy(out.wrist[i]);wrist.y+=height;wrist.applyMatrix4(chest)
      if(kick&&wrist.y<y+height+.015&&wrist.z<-.21){
        const controlHeight=((home?1.065:1.16)+(p.look.height-3)*.037)/p.s
        const contact=kick*min(1,(-wrist.z-.21)/.136)*min(1,(y+height+.015-wrist.y)/.09)
        wrist.y+=((controlHeight+.015*sin(beat*PI+k))-wrist.y)*contact
        wrist.z+=((-.43/p.s+.059*sin(beat*.72+k))-wrist.z)*contact
      }
      if(kick>.92)playDesk(wrist,p,mood,t,k,home?.779:.94,home)
      if(p.dj)easeWrist(p,i,wrist,t)
      const reach=meetPartner(wrist,p,k)
      armPole(pole,k,chest,shoulders,wrist,reach,p.dj)
      hinge(shoulders,wrist,pole,elbow,.318,.298)
      const long=[1,3,4,5,8,9,12,13,16].includes(l.outfit)||l.outfit===14&&k===1
      const bare=[2,11,15].includes(l.outfit)||l.outfit===14&&k===-1
      const c=bare?p.skin:[3,12,16].includes(l.outfit)?p.accent:p.shirt
      const ar=(l.outfit===13?.094:long?.081:.068)*thick
      part(globe,c,shoulders.x,shoulders.y,shoulders.z,ar*.98,ar*.964,ar*1.02)
      line(joint,c,shoulders,elbow,ar)
      if(!long&&!bare)line(tube,p.skin,shoulders,elbow,.065*thick,.39,1,.012)
      part(globe,long?c:p.skin,elbow.x,elbow.y,elbow.z,ar*.763,ar*.789,ar*.777)
      line(joint,long?c:p.skin,elbow,wrist,(long?.063:.052)*thick)
      line(tube,p.accent,elbow,wrist,(long?.059:.046)*thick,.131,.92,.002)
      if(l.outfit===10)line(tube,p.accent,shoulders,elbow,.074*thick,.092,.584,.014)
      if(l.outfit===8||l.outfit===9)line(tube,p.accent,elbow,wrist,.069*thick,.13,.367,.006)
      if(l.outfit===13){
        line(tube,c,elbow,wrist,.083*thick,.767,.75,.012)
        line(tube,p.accent,elbow,wrist,.079*thick,.152,.922,.003)
        if(p.near)for(let j=0;j<3;j++)line(tube,j===1?p.accent:skinTint(c,1.22),shoulders,elbow,.099*thick,.151,.25+.284*j,.009)
      }
      if(l.outfit===16&&p.near)for(let j=0;j<2;j++)line(tube,cream,elbow,wrist,.064*thick,.055,.69+.094*j,.003)
      clothes.wristwear(p,k,elbow,wrist,(long?.065:.056)*thick)
      hand(p,mood,k,elbow,wrist,kick,t,beat)
      if(mood.prop?.side===k)extras.add(origin,wrist,mood.prop)
      if(p.near&&long)line(tube,p.accent,shoulders,elbow,.081*thick,.077,.42,.003)
    }
    if(l.pants===8){parent=hipFrame;skirt.draw(p,out,t);parent=origin}
  }
  function update(beat,e,lift,dt,bpm,audio,events=[],view='gig',lens=null,heard=events,sample=dt){
    const stats=audience.update(beat,e,sample,bpm,audio,heard),t=audience.t
    const greeting=audio?.arrival
    for(const i of row){
      const order=greeting?greeting.friends.indexOf(locations[i].key):-1
      people[i].hello=order<0?0:max(0,min(1,(greeting.elapsed-order*.71)*2.5,(5.5-greeting.elapsed)*2))
    }
    const leadDJ=opening?partner:player
    const action=events.find(e=>['vocal','drums','melody','mashup','swap','transition','blend','return','peak'].includes(e.kind))
    followControl(leadDJ,audio?.board?.hand,t)
    if(action){leadDJ.move=action.kind;leadDJ.playedAt=t}
    const personal=dj.look.performance
    const trying=view==='artist'&&options.runway
    if(trying)beat=audition(dj,player,trying,t)??beat
    const target=(view==='artist'?trying?.97:.23:home&&!audio?.pulse?.12:.24+e*.66+lift*.16)*[1,1.2,.67,1.13,1.13,1.06,1.21,1.16][personal]
    player.a+=(min(1,target)-player.a)*(1-Math.exp(-4*dt))
    player.tracking=view==='artist'?trying?.97:.15:home?.52:1;player.smile=.48+.32*player.a
    if(visitor){
      const friend=audience.people[0],talking=!audio?.pulse
      const glance=talking?.56+.23*sin(t*1.2):.24+.24*sin(t*.93)
      player.turn=-glance;friend.turn=glance
      if(talking){friend.smile=.79;friend.tracking=.21;friend.a=.107}
    }
    if(cohost){
      lead+=Math.sign(+opening-lead)*min(Math.abs(+opening-lead),dt*.61)
      const mix=lead*lead*(3-2*lead)
      dj.x=-1.20*mix;cohost.x=1.20*(1-mix)
      dj.z=-7.96-.17*mix;cohost.z=-7.96-.15*(1-mix)
      dj.angle=PI+.23*mix;cohost.angle=PI-.23*(1-mix)
      const turn=sin(t*1.84)*.12+mix*(1-mix)*1.2
      player.turn=(.16+turn)*mix;partner.turn=-(.16+turn)*(1-mix)
      partner.a=min(1,.13+player.a*.83)
      partner.reaction=(1-mix)*(.37*e+.57*lift)
      partner.gesture='point';player.reaction=mix*(.42*e+.63*lift)
    }
    for(const p of people){p.circle=null;p.solo=null}
    if(stats.circle){
      people[stats.circle.j].solo=stats.circle
      for(const m of stats.circle.members)people[m.j].circle=m
    }
    stats.duets=partnerDance(people,audience.people,beat)
    stats.call=calls.advance(beat,e,audio,events,t,audience.people)
    const camera=typeof lens==='function'?lens(stats):lens
    drawCast(beat,t,view,camera,true)
    return stats
  }
  // Use the same skeleton, wardrobe, face atlas, joint constraints and
  // planted footsteps for the promenade. There is no simulated gig here.
  function stroll(hero,beat,t,camera,guests=null,booth=false){
    const place=(p,m,w)=>{
      p.x=w.x;p.z=w.z;p.angle=w.angle
      m.route=w;m.route.away=true
      m.streetStyle??=m.style
      const next=w.move||m.streetStyle
      if(next!==m.style){m.old=m.style;m.style=next;m.weight=0;m.changedAt=t}
      if(m.changedAt!=null)m.weight=Math.min(1,(t-m.changedAt)*2.7)
      m.tracking=.39
      m.a=w.a??.089
      m.smile=w.host?.87:.48
      m.reaction=w.reaction||0
      if(w.gesture)m.gesture=w.gesture
    }
    for(let i=0;i<street.length;i++)place(people[i],audience.people[i],(guests||street)[i])
    place(dj,player,hero)
    drawCast(beat,t,'street',camera,booth)
  }
  function drawCast(beat,t,view,camera,atBooth){
    if(!first&&!home)cast.cull(camera,people,audience.people)
    extras.begin()
    for(const m of batches)m.count=0
    for(let i=0;i<people.length;i++)if(cast.visible[i]){
      const p=people[i],m=p===cohost?partner:p.dj?player:audience.people[i]
      // Leave the listener's real reaction, timing and statistics intact.
      const pose=p.hello>0&&m.reaction<.23&&!m.prop?{...m,gesture:'wave',smile:.98,reaction:.92*p.hello}:m
      drawPerson(p,pose,beat,t,atBooth&&view!=='artist',view)
      if(first)cast.mark(i)
    }
    for(const m of batches){
      const attr=m.instanceMatrix
      attr.clearUpdateRanges()
      if(m.count){attr.addUpdateRange(0,m.count*16);attr.needsUpdate=true}
      if(first){
        // Casting is fixed for one scene. Allocate headroom once, then upload
        // only the matrices of parts that are actually worn each frame.
        m.fixed=m.count
        if(m.count<m.instanceMatrix.count){
          const n=Math.max(1,m.count)
          m.instanceMatrix=new T.InstancedBufferAttribute(m.instanceMatrix.array.slice(0,n*16),16).setUsage(T.DynamicDrawUsage)
          if(m.instanceColor)m.instanceColor=new T.InstancedBufferAttribute(m.instanceColor.array.slice(0,n*3),3)
        }
        if(m.instanceColor)m.instanceColor.needsUpdate=true
        cast.remember(m)
      }
      else if(m.count!==m.fixed)throw Error('Character batch changed size during animation.')
    }
    finishCloth(vest)
    uploadFaces(heads)
    extras.finish()
    first=false
  }
  return {update,stroll,followGuest,calls,opener:v=>{opening=v;if(v)lead=1},count:locations.length,reset:()=>{calls.reset();audience.reset();for(const p of [player,partner]){p.controlKey=null;p.control=null;p.playedAt=-20}},beginSlot:()=>{calls.reset();audience.beginSlot()},report:()=>({...audience.report(),calls:calls.report()}),audience}
}
