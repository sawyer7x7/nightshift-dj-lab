import {stageWings} from './rigging.js'
import {summerSky,palmTree} from './horizon.js'
import {district} from './districts.js'
import {stageChoice} from './side-stages.js'
import {cityStage} from './city-stages.js'
import {boothDisplay,setPieces} from './decor.js'
import {touring} from './tourfx.js'
import {studio} from './studio.js'
import {scenery,consoleGear} from './scenery.js'
import {defaults,palettes,identity,hex} from './look.js'
import {groundLights,circleLight,artistLights,prismShow} from './lights.js'
import {panelShape} from './video-wall.js'
import {stageScreen} from './projector.js'
import * as T from './vendor/three.module.min.js'
import {dancers,random} from './dancers.js'
const colors=[[0xff843c,0xff4574],[0x35eaff,0xfe388c],[0x41fcdf,0xff7051],[0xffcc50,0x49f8a6],[0xa576ff,0x00fadd],[0xffaa38,0xb083ff],[0xff4f12,0x51eeff],[0x69acff,0xff6ba3]]
const tau=2*Math.PI
export function stage(canvas,filmFrame=null){
  const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',alpha:false})
  const camera=new T.PerspectiveCamera(54,1,.06,120)
  let scene,draw,cam=0,wide=false,scale=1,crowd,editing=false,current
  const settings={still:false,soft:false}
  function resize(){
    const w=filmFrame?.width||canvas.clientWidth,h=filmFrame?.height||canvas.clientHeight
    renderer.setSize(Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale)),false)
    camera.clearViewOffset()
    camera.aspect=w/h;camera.fov=cam===6&&wide?82:w/h<1?71:53;camera.updateProjectionMatrix()
    if(editing&&w>740)camera.setViewOffset(w,h,Math.min(209,w*.19),0,w,h)
  }
  const observer=filmFrame?null:new ResizeObserver(()=>{
    resize()
    // A canvas resize discards the last frame. Preserve the current pose
    // during a suspended deck session without advancing the audience.
    if(scene)renderer.render(scene,camera)
  })
  observer?.observe(canvas);resize()
  function clear(){
    if(scene)scene.traverse(o=>{if(o.isInstancedMesh)o.dispose();o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()})
    scene=null
  }
  function dispose(){
    observer?.disconnect()
    clear();renderer.dispose()
    if(filmFrame)renderer.forceContextLoss()
  }
  function load(id,options={}){
    clear()
    scene=new T.Scene()
    current=options={...options,look:options.look||defaults,name:identity(options.name)}
    const style=options.look.stage,gear=options.gear||{},rig=scenery(scene)
    const palette=palettes[style.palette][1],{box,neon,shape,surface,sign}=rig
    editing=!!options.editing;resize()
    if(id===8){
      const home=studio(scene,camera,rig,options,settings)
      crowd=home.crowd
      draw=(b,body,e,lift,t,dt,bpm,audio,events=[])=>{
        const stats=home.draw(b,body,e,lift,t,dt,bpm,audio,events,cam)
        settings.compose?.(camera,{room:8,cam,Z:options.playerZ})
        renderer.render(scene,camera)
        return stats
      }
      return 0
    }
    const sideKey=stageChoice(id,options.sideStage),basement=sideKey==='cellar',pier=sideKey==='pier'
    const house=basement?[0xf0392c,0xf4a456]:pier?[0xffb14e,0x6996f2]:colors[id]
    const r=random(1998+id),[one,two]=style.palette?palette:house,bar=id===0,club=id===1,beach=id===2,park=id===3,fest=id===4
    const roof=id===5,shed=id===6,bowl=id===7
    const outdoor=id>1&&!shed,wall=basement?6.91:pier?9.69:bar?5:club?8:13
    const H=basement?4.37:pier?8.53:bar?4.3:fest?9:shed?8:6.45,W=bar?4.5:fest?10:shed?8.4:6.7
    scene.background=new T.Color(0x0b0920)
    scene.fog=new T.FogExp2(basement?0x241318:pier?0x202032:[0x311420,0x190f3a,0xbf6675,0x484374,0x171237,0x662671,0x291426,0x211443][id],outdoor?.021:.036)
    const twilight=roof||park||beach
    const ambient=new T.HemisphereLight(twilight?0xffeee0:0xc9ceff,0x6b4a80,twilight?1.17:bar?.82:.643)
    const key=new T.DirectionalLight(twilight?0xffb68d:bar?0xffdfc9:0xe2d1ff,twilight?1.56:bar?.812:.62)
    const artistKey=new T.PointLight(0xffdcca,4.25,4.1,1.65)
    artistKey.position.set(.111,3.764,-6.981);scene.add(artistKey)
    key.position.set(-6,9,3)
    const fill=new T.DirectionalLight(0xffdfca,outdoor?.63:.46);fill.position.set(-2,2,-5);scene.add(fill)
    const rim=new T.DirectionalLight(one,1.9);rim.position.set(4,2,-7)
    const light=new T.PointLight(two,80,22,1.45);light.position.set(-2,4,-4)
    const light2=new T.PointLight(one,65,21,1.6);light2.position.set(3,4,1)
    scene.add(key,ambient,rim,light,light2)
    const metal=0x242136,dark=0x101021
    box(basement?0x312427:pier?0x292c36:beach?0x986957:park?0x304632:0x191729,0,-.14,0,roof?16:outdoor?70:28,.28,roof?24:55)
    const sky=outdoor?summerSky(scene,rig,id,random(6133+id)):null
    if(outdoor){
      for(let i=0;i<42;i++){
        const x=(i%2?1:-1)*(7.8+r()*21),z=r()*37-21,h=3+r()*6
        if(beach){
          if(i%3===2)continue
          if(z>-12.48)palmTree(rig,x,h,z,i)
        }else if(park){
          shape('cyl',0x51263a,x,h/2,z,.24,h,.24)
          shape('rock',i%2?0x196449:0x37724b,x,h,z,1.9+r(),2+r(),2)
        }else if(bowl){
          shape('rock',i%2?0x973f46:0x663742,x*1.4,h*.34,z,3.3,h,3.6)
        }else if(roof){
          const xx=x*1.38,zz=z-8
          box(0x2c2541,xx,h*.74-5,zz,3.2,h*1.48+10,3.2)
          for(let l=-2;l<h*1.48;l++)for(let k=-2;k<=2;k++)if(r()>.36)neon(k%2?0xffb672:0xb4b3ef,xx+k*.56,l,zz+1.61,.29,.36,.03)
        }else{
          box(0x1c172d,x*1.85,h*.55,z-19,2,h*1.1,2)
          for(let k=0;k<h;k++)neon(k%2?two:one,x*1.85,k+1,z-17.95,1.5,.05,.1)
        }
      }
      if(roof)for(const s of [-1,1]){
        for(let z=-11;z<12;z++)box(dark,7*s,.69,z,.08,1.38,.08)
        neon(one,s*7,1.4,0,.08,.07,24)
        for(let i=0;i<10;i++)shape('cyl',dark,s*5.6,.66,-6+i*1.55,.28,1.26,.28)
      }
      if(bowl)for(let i=0;i<36;i++){
        const th=i*tau/36,x=13*Math.cos(th),z=13*Math.sin(th),h=4+Math.cos(th*6)*.64
        shape('cyl',0x915248,x,h/2,z,.35,h,.35)
        shape('cyl',one,x,h,z,.41,.15,.41,0,0,0,true)
        box(0xa76d66,x,1.05,z,1.46,2.1,2.6,-th)
      }
      if(park||beach)for(let side of [-1,1])for(let i=0;i<44;i++){
        const x=side*6.4,z=-10+i*.52,y=5-.84*Math.abs(Math.sin(i/7))
        box(dark,x,y,z,.04,.04,.6,0,.2*Math.cos(i/7))
        if(i%2===0)neon(0xffd387,x,y-.12,z,.12,.17,.13)
        if(i%22===0)box(dark,x,2.5,z,.14,5,.14)
      }
    }else if(sideKey){
      cityStage(rig,sideKey,W,H,wall,random(9114+id))
    }else{
      const rear=bar?-3.58:0
      box(metal,0,H+.55,0,wall*2+1,.3,32);box(0x271737,0,H/2,11+rear,wall*2,H+1,.4)
      // Reverse angles have a setting too, with an upper rail and a back bar.
      box(dark,0,2.49,9.96+rear,wall*1.67,.18,1.78)
      neon(two,0,2.43,9.037+rear,wall*1.63,.052,.065)
      for(let j=-5;j<=5;j++){
        const x=j*wall*.132
        box(metal,x,2.94,9.2+rear,.05,.97,.048)
        if(j%2===0){
          box(0x382a47,x,1.03,10+rear,wall*.222,2,.18)
          neon(j%4?one:two,x,2.02,9.86+rear,wall*.23,.041,.082)
        }
      }
      neon(one,0,3.42,9.22+rear,wall*1.57,.038,.052)
      for(let j=0;j<64;j++)shape('cyl',j%3===0?0x34877f:j%2?0xc77436:0x575296,wall*(r()*1.48-.74),1.32,9.73+rear,.037,.23+r()*.24,.041)
      box(dark,0,.54,9.36+rear,wall*1.51,1.11,.93)
      neon(two,0,1.14,8.91+rear,wall*1.51,.022,.07)
      sign(0,bar?3.43:4.53,8.99+rear,bar?4:6.6,bar?.71:1.1,options,one,Math.PI)
      for(let i=0;i<14;i++){
        box(dark,0,H+.27,-13+2*i,wall*2,.25,.17)
        if(i%2===0)neon(i%4?one:two,0,H+.11,-13+2*i,wall*1.78,.044,.061)
      }
      for(const k of [-1,1]){
        box(0x311d30,k*wall,H/2,0,.5,H+1,26)
        for(let i=0;i<11;i++){
          const z=-10+i*2
          box(dark,k*(wall-.3),H/2,z,.43,H,.29)
          if(club||shed){
            neon(i%2?one:two,k*(wall-.56),H*.42,z,.06,H*.74,.092)
            box(metal,k*(wall-1.1),3.7,z,2,.28,2.1)
            box(dark,k*(wall-2),4.25,z,.069,1,.07)
          }else{
            box(0x662b23,k*4,1,z,.8,2,2)
            box(0xb56940,k*4,2,z,1,.09,2)
            neon(one,k*3.55,1.89,z,.07,.045,2)
            for(let l=0;l<8;l++)shape('cyl',l%3?0x286761:0xc56729,k*4,2.21,z+l*.19-.7,.053,.28+r()*.19,.06)
            shape('cyl',0xffbc63,k*3.2,3.35,z,.2,.28,.2,0,0,0,true)
            box(dark,k*3.2,4,z,.025,1.1,.025)
          }
        }
        if(club)neon(one,k*(wall-2),4.69,0,.06,.05,21)
      }
      for(let j=0;j<12;j++)for(let i=-6;i<6;i++)if((i+j)%2===0)box(0x302541,i+.5,.001,j-5.5,.988,.01,.988)
      if(shed)for(let j=0;j<7;j++)for(const sign of [-1,1]){
        const z=-10+j*3.6
        box(0x70504b,sign*8.9,4,z,.56,8,.53)
        box(0x60403d,sign*4.4,6.75,z,10,.44,.36,0,0,-sign*.265)
        neon(one,sign*4.4,6.45,z+.2,8,.068,.08,0,0,-sign*.265)
        shape('cyl',0x7f7a89,sign*7.39,5.8,z,.33,3.65,.33,0,Math.PI/2)
      }
    }
    // Raised booth, front fascia, jog platters, channel strips and monitor stacks.
    box(dark,0,.39,-9,2*W,.86,5.1)
    neon(one,0,.76,-6.42,2*W,.052,.05)
    const table=1.93+(options.look.artist.height-3)*.037
    const ledColor=style.booth===1?0x2b2034:metal
    box(ledColor,0,(table+.73)*.5,-7.3,3.42,table-.93,.84)
    neon(two,0,table-.139,-6.863,3.42,.032,.045)
    box(dark,0,table-.123,-7.3,3.48,.064,.882)
    const meters=consoleGear(rig,-7.378,table,[one,two],gear.deck||0,.94,options.mat)
    const fascia=boothDisplay(rig,style,palette)
    if(gear.monitor)for(const k of [-1,1]){
      box(dark,k*1.36,table+.119,-7.2,.32,.451,.28)
      shape('cyl',one,k*1.36,table+.037,-7.051,.101,.025,.101,0,Math.PI/2)
      shape('cyl',metal,k*1.36,table+.037,-7.032,.068,.026,.068,0,Math.PI/2)
      shape('cyl',two,k*1.36,table+.247,-7.051,.051,.025,.051,0,Math.PI/2)
    }
    for(let s of [-1,1]){
      for(let j=0;j<3;j++){
        box(dark,s*(W-.75),1.49+j*1.13,-7.86,1.04,1.11,.98)
        shape('cyl',0x313147,s*(W-.75),1.49+j*1.13,-7.34,.394,.105,.394,0,Math.PI*.5)
        shape('cyl',dark,s*(W-.75),1.49+j*1.13,-7.27,.199,.092,.199,0,Math.PI*.5)
      }
      for(let j=0;j<7;j++)neon(j%2?two:one,s*(W-1.62),1+j*(H-1)/7,-9.1,.45,.083,.06)
      for(let j=0;j<4;j++)box(metal,s*(W-.33+j%2*.27),H*.5,-8.55+Math.floor(j/2)*.29,.087,H,.087)
      for(let j=0;j<H*2;j++)box(0x746c84,s*(W-.2),.3+j*.5,-8.25,.055,.59,.07,0,0,j%2?.53:-.53)
      neon(s===1?one:two,s*(W-.33),H*.5,-8.15,.063,H,.061)
    }
    box(metal,0,H,-8.6,W*2,.25,.7)
    if(park||fest)for(const s of [-1,1])box(park?0xb0924a:0x372649,s*W/2,H+.84,-9,W+1,.21,4.6,0,0,-s*.17)
    const screen=document.createElement('canvas');screen.width=672;screen.height=256
    const ctx=screen.getContext('2d'),tex=new T.CanvasTexture(screen)
    tex.colorSpace=T.SRGBColorSpace;tex.magFilter=T.NearestFilter;tex.minFilter=T.LinearFilter;tex.generateMipmaps=false
    const led=new T.MeshBasicMaterial({map:tex,fog:false,vertexColors:true})
    function panel(x,y,z,w,h,angle=0){
      const m=new T.Mesh(panelShape(w,h,screen.width/screen.height,h>w?Math.sign(x):0),led);m.position.set(x,y,z);m.rotation.y=angle;scene.add(m)
    }
    const sw=basement?6.48:bar?5.5:fest?12:9.4
    box(dark,0,H*.54,-10.13,sw+.34,H*.77,.38)
    panel(0,H*.54,-9.91,sw,H*.73)
    if(style.booth===0)panel(0,1.322,-6.828,3.15,.806)
    if(style.booth===1){
      for(const side of [-1,1])for(let j=-10;j<=10;j++)shape('bulb',0xffdc85,j*.148,1.32+side*.32,-6.837,.034,.034,.026,0,0,0,true)
    }
    if(style.banner===0||style.banner===2||options.tour)sign(0,1.32,-6.784,2.845,.494,options,two)
    if(style.banner===1||style.banner===2||options.tour)sign(0,shed?H-1.39:H-.62,-8.174,W*1.08,H*(shed?.11:.138),options.tour?{...options,name:options.tour.name}:options,one)
    if(fest)for(const s of [-1,1])panel(11.48*s,4.55,-8,3.6,7.7,-s*.24)
    const projection=stageScreen(ctx,style,r,options.rack)
    const accents=setPieces(scene,rig,style,palette,W,H,sw)
    let lastPanel=-1
    const beams=[]
    for(let i=0;i<(bar?4:fest?14:8);i++){
      const x=(i/(bar?3:fest?13:7)*2-1)*(W-.56),color=i%2?one:two
      box(dark,x,H-.21,-8.49,.38,.4,.35)
      neon(color,x,H-.38,-8.23,.234,.103,.108)
      const geo=new T.CylinderGeometry(.045,bar?.48:1.15,1,12,1,true).translate(0,-.5,0)
      const m=new T.Mesh(geo,new T.ShaderMaterial({
        transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false,
        uniforms:{tint:{value:new T.Color(color)},amount:{value:.4}},
        vertexShader:'varying float p;void main(){p=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:'varying float p;uniform vec3 tint;uniform float amount;void main(){gl_FragColor=vec4(tint,amount*p*p);}'
      }));m.material.forceSinglePass=true;m.position.set(x,H-.38,-8.23);scene.add(m);beams.push(m)
    }
    const haze=stageWings(scene,rig,W,H,sw,id,beams,one,two,random(9656+id))
    const floor=groundLights(scene,style,palette,bar?6.65:fest?21:13,bar?10:fest?17:14)
    const lights=artistLights(projection.style,palette,light,light2,rim,beams,H)
    const prism=gear.prism?prismShow(scene,rig,palette,W,H,r,style.motion):null
    const tour=touring(scene,rig,{...options,gear},palette,W,H,random(94422+id))
    const backdrop=sideKey?null:district(scene,rig,id,one,two,random(457+id),style.motion)
    rig.finish()
    const glow=circleLight(scene,style,palette)
    crowd=dancers(scene,id,options)
    let change=0,softTime=0
    draw=(b,body,e,lift,t,sample,bpm,audio,heard=[],events=heard,dt=sample)=>{
      softTime+=dt*1.29
      const pulse=settings.soft?.24:Math.exp(-5*(b%1))
      const showTime=settings.soft?softTime:b,accent=settings.soft?0:lift
      const showEnergy=settings.soft?.31+e*.24:e
      if(!settings.soft&&events.some(v=>['return','blend','swap','mashup','transition','vocal','melody'].includes(v.kind)))change=(change+1)%5
      const lo=settings.soft?.22:audio?audio.thump||0:pulse,hi=settings.soft?.15:audio?audio.shimmer||0:Math.sin(b*3.14)**2
      projection.step(b,e,dt,events,settings.soft)
      if(t-lastPanel>.041||t<lastPanel){
        projection.paint(showTime,showEnergy,lo,hi,accent,change,settings.soft?null:audio?.bands,settings.soft);lastPanel=t;tex.needsUpdate=true
        fascia?.(showTime,settings.soft?null:audio?.bands,lo,hi,showEnergy)
      }
      lights(showTime,showEnergy,lo,hi,accent,id,change,settings.soft)
      haze(showTime,lo,showEnergy,accent,light.color,light2.color)
      accents?.(showTime,showEnergy,lo,hi,accent)
      prism?.(dt,showTime,showEnergy,lo,hi,accent,settings.soft?[]:events)
      sky?.(settings.soft?softTime*.31:t,showEnergy)
      backdrop?.(dt,showEnergy,lo)
      tour(showTime,showEnergy,lo,hi,t,settings.soft?[]:events,change)
      floor(showTime,showEnergy,lo,hi,accent)
      meters(audio,dt,e,settings.soft)
      const stats=crowd.update(body,e,lift,dt,bpm,audio,events,'gig',stats=>{
        stats.focus=null
        glow(stats.circle,settings.soft)
        const angleTime=settings.still?4.1:t,drift=settings.still?0:Math.sin(t*.19)
        if(cam===0){camera.position.set(drift*1.1,basement?2.23:pier?3.18:bar?2.66:fest?4.45:3.68,basement?5.33:pier?7.18:bar?2:fest?11.1:bowl||shed?9.28:6.8);camera.lookAt(0,basement?1.95:pier?2.41:H*(outdoor?.31:.22),-8)}
        if(cam===1){camera.position.set(.08,2.72,-7.80);camera.lookAt(-.17,.91,-1.4)}
        if(cam===2){camera.position.set((wall-1)*.75,2.2+drift*.25,bar?-.36:3);camera.lookAt(-1.2,1.95,-6)}
        if(cam===3){camera.position.set(Math.sin(angleTime*.14)*W*.88,pier?5.18:bar?3.47:H-.9,-3.2+Math.cos(angleTime*.14)*3.9);camera.lookAt(0,1.4,-4.9)}
        if(cam===4){
          const focus=stats.circle
          if(focus&&(!settings.still||focus.age>1.2&&focus.age<14.8)){
            const slide=settings.still?0:Math.sin(focus.age*.294-.7)*.57
            const s=focus.x>0?1:-1
            camera.position.set(focus.x-s*(1.19+slide),basement?3.36:bar?3.69:4.05,focus.z-2.24+slide*.49)
            camera.lookAt(focus.x,.84,focus.z)
          }else{
            camera.position.set(.69+drift*1.13,1.35,-6.33);camera.lookAt(-.39+drift*1.13,1.43,-3.12)
          }
        }
        if(cam===7){
          const side=[2.8,5.79,5.9,5.9,9.7,5.07,6.68,7.65][id]
          const back=[.54,3.62,4.38,5.14,9.16,2.78,5.09,6.13][id]
          camera.position.set(-side,bar?2.74:club?2.89:shed?3.42:4.1,bar?-4.15:back-side*(roof?1.43:fest?1.21:1.04))
          camera.lookAt(.51+drift*.74,1.13,back)
        }
        if(cam===6){
          const g=crowd.followGuest()
          const range=wide?1.46:1.33
          const x=g.x-Math.sin(g.angle*.72)*range
          const group=stats.circle
          const w=group&&g.cheer&&!settings.still?g.cheer:0
          const side=group&&g.x>group.x?1:-1
          const reach=(wide?1.047:1.334)*g.height
          const depth=g.z-range-.037
          // Pan over the chosen guest's shoulder when they turn to face a solo.
          // Give the lens a clear view over other guests in a packed front row.
          camera.position.set(x+.038*drift+w*(g.x-side*.95-x),reach+w*((wide?2.13:2.32)-reach),depth+w*.25)
          camera.lookAt(g.x+w*.44*((group?.x??g.x)-g.x),(wide?.959:1.315)*g.height-.091*w,g.z+w*.41*((group?.z??g.z)-g.z))
          stats.focus=g
        }
        if(cam===8){
          const aspect=Math.max(.56,camera.aspect)
          camera.position.set(0,table+Math.max(1.34,2.16/aspect),-7.408)
          camera.lookAt(0,table+.044,-7.35)
        }
        if(cam===5){
          const pair=!!options.cohost
          camera.position.set((pair?.496:.97)+drift*.39,table+.735,pair?-5.343:-6.18)
          camera.lookAt(0,table+.336,-7.89)
        }
        settings.compose?.(camera,{room:id,cam,table,W,H,wall,stats})
        return camera
      },heard,sample)
      renderer.render(scene,camera)
      return stats
    }
    return crowd.count
  }
  return {load,dispose,resize,callMode:(enabled,auto)=>crowd.calls.mode(enabled,auto),requestCall:id=>crowd.calls.ask(id),options:o=>Object.assign(settings,o),followGuest:i=>crowd.followGuest(i),turn:r=>{current.turn=r},zoom:z=>{current.closeup=z},reset:()=>crowd.reset(),beginSlot:()=>crowd.beginSlot(),opener:v=>crowd.opener(v),report:()=>crowd.report(),draw:(...a)=>draw(...a),listen:(...a)=>crowd.audience.update(...a),view:i=>{const reframe=wide&&cam!==i&&(i===6||cam===6);cam=i;if(reframe)resize()},fanFrame:v=>{wide=v;resize()},resolution:v=>{scale=v;resize()}}
}
