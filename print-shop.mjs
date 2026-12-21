// Development utility. Render the stock previews from the original models in
// a sandboxed, offline desktop window. No media, saves or user settings used.
import {app,BrowserWindow} from 'electron'
import {mkdtempSync} from 'node:fs'
import {writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'

app.enableSandbox()
app.setPath('userData',mkdtempSync(join(tmpdir(),'nightshift-shop-')))
app.commandLine.appendSwitch('mute-audio')
app.whenReady().then(renderSheet).catch(e=>{
  console.error(e)
  app.exit(1)
})
async function renderSheet(){
  const server=await import('./server.mjs')
  try{
    const url=await server.ready
    const frame=new BrowserWindow({show:false,webPreferences:{
      contextIsolation:true,sandbox:true,nodeIntegration:false,backgroundThrottling:false
    }})
    const wc=frame.webContents
    wc.session.setPermissionRequestHandler((_wc,_p,done)=>done(false))
    wc.setWindowOpenHandler(()=>({action:'deny'}))
    wc.on('will-navigate',e=>e.preventDefault())
    await frame.loadURL(url)
    if(new URL(wc.getURL()).origin!==url)throw Error('Unexpected preview origin')
    const sheet=await wc.executeJavaScript('('+printShop.toString()+')()')
    if(!sheet.startsWith('data:image/webp;base64,'))throw Error('WebP encoding unavailable')
    const data=Buffer.from(sheet.split(',')[1],'base64')
    if(!process.argv.includes('--check'))await writeFile(new URL('./public/shop-previews.webp',import.meta.url),data)
    console.log('Shop previews · '+data.length+' bytes')
    frame.destroy()
  }finally{
    server.stopServer()
  }
  app.quit()
}

async function printShop(){
  const {stage}=await import('./stage.js')
  const {dancers}=await import('./dancers.js')
  const {scenery,consoleGear}=await import('./scenery.js')
  const {palettes}=await import('./look.js')
  const {groundLights}=await import('./lights.js')
  const T=await import('./vendor/three.module.min.js')
  const {defaults}=await import('./look.js')
  const {width,height,columns,rows,shots}=await import('./stock-art.js')
  const surface=document.createElement('canvas')
  const sheet=document.createElement('canvas')
  sheet.width=columns*width;sheet.height=rows*height
  const out=sheet.getContext('2d')
  out.fillStyle='#171529';out.fillRect(0,0,sheet.width,sheet.height)
  const view=stage(surface,{width,height})
  const portraits=new T.WebGLRenderer({alpha:true,antialias:true})
  portraits.setSize(width,height,false)
  const lens=new T.PerspectiveCamera(53,width/height,.01,20)
  function portrait(options,id,x,y,level){
    const alone=level==null
    const world=new T.Scene()
    const hemi=new T.HemisphereLight(0xfffaff,0xd2cffb,1.27)
    const main=new T.DirectionalLight(0xffead0,alone?1.93:2.33);main.position.set(1,4,2)
    const blue=new T.DirectionalLight(0x88deff,1.83);blue.position.set(-2,1,-1)
    const rim=new T.DirectionalLight(0xff70e6,2.61);rim.position.set(1,2,-6)
    world.add(hemi,main,rim,blue)
    if(id==='floor'){
      world.background=new T.Color(0x232233)
      groundLights(world,options.look.stage,palettes[0][1],14,14)(5,1,.88,.97,.91)
      lens.position.set(0,6,1);lens.lookAt(0,0,0)
    }else if(alone){
      dancers(world,8,options).update(4.2,.67,.62,.07,122,null,[],'artist')
      const [a,b,c,u,v,w]=cameras[id==='accessory'?'art':id==='fabric'?'logo':id]
      lens.position.set(a,b,c);lens.lookAt(u,v,w)
    }else{
      const rig=scenery(world)
      consoleGear(rig,0,0,palettes[options.look.stage.palette][1],level)({pulse:true,thump:.83},.1,.73)
      rig.finish()
      lens.position.set(.005,1.23+level*.04,-.612);lens.lookAt(0,0,0)
    }
    portraits.render(world,lens)
    const gr=out.createLinearGradient(x,y,x+width*.36,y+height)
    gr.addColorStop(0,alone?'#282136':'#29273c')
    gr.addColorStop(1,alone?'#775068':'#584776')
    out.fillStyle=gr;out.fillRect(x,y,width,height)
    out.drawImage(portraits.domElement,x,y)
    world.traverse(o=>{if(o.isInstancedMesh)o.dispose();o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()})
  }
  // Position, then target. Match the same meshes that appear in the studio.
  const cameras={
    agency:[-1.88,1.46,2.68,-1.99,1.032,1.27],
    monitor:[1.4,1.3,.52,1.08,1.06,-.32],crate:[2.6,1.12,.56,3.42,.4,-.73],
    stream:[-1.21,2.15,.82,-1.46,2.05,-.08],mirror:[1.73,2.94,.07,1.5,3.01,-.77],
    marbles:[-1.67,3.24,.24,-1.66,2.93,-.67],pads:[1.57,1.95,-.21,1.52,.98,-.37],
    rack:[-1.94,1.15,1.17,-1.51,.6,-.04],broadcast:[3.36,1.81,-1.52,3.53,1.68,-2.48],
    console:[.54,1.15,1.61,0,.67,-.36],wood:[-1.37,1.33,2.64,-1.95,0,1.91],
    seat:[-1.45,1.91,1.26,-2.95,.65,-1.24],lamp:[-1.5,1.34,-1.45,-1.97,1.11,-2.56],
    rug:[0,3.18,1.95,0,0,1.15],plant:[2.36,.93,.05,1.99,.64,-1.51],
    hanging:[-3,2.86,.06,-3,2.73,-1.43],sign:[-2.36,2.23,-.34,-4.06,2.27,-.52],
    overhead:[1.95,3,.36,2.3,3.07,-1.2],posters:[-2.91,2.28,-1.32,-2.94,2.39,-3.12],
    plush:[-3.29,1.18,-.15,-3.38,.92,-.94],sidecar:[-2,1.47,1.81,-2.36,.64,.77],
    corner:[2.8,1.33,1.19,3.42,.86,-.96],display:[3,2.45,-1.7,3,2.45,-3.1],
    shelf:[2.6,1.38,-.58,3,.86,-2.51],view:[0,2.19,-.62,0,2.04,-3.1],
    curtains:[0,2.43,-.53,0,2.13,-3.1],lights:[0,3.3,.05,0,3.05,-3.05],
    outfit:[.03,1.36,2.92,0,1.23,1.55],pants:[.17,.67,2.79,0,.59,1.55],
    shoeType:[.22,.25,2.12,0,.15,1.62],hat:[.04,1.66,2.4,0,1.62,1.55],
    ears:[-.25,1.57,2.34,0,1.47,1.55],phones:[-.35,1.7,2.28,0,1.53,1.55],
    art:[.05,1.62,2.12,0,1.54,1.53],piercing:[.07,1.59,2.04,0,1.54,1.53],
    logo:[.04,1.27,2.31,0,1.2,1.55],wrist:[.79,1.2,2.04,0,1.01,1.55]
  }
  function pass(id){
    out.fillStyle='#373047';out.fillRect(0,0,width,height)
    for(let x=1;x<10;x++){
      out.fillStyle='#474361';out.fillRect(x*24-16,x*101%44,14+x%4,104)
    }
    if(id==='passes'){
      out.translate(116,62);out.rotate(-.105)
      out.fillStyle='#ceff92';out.fillRect(-81,-43,162,86)
      out.fillStyle='#26233d';out.fillRect(-81,-27,162,16)
      out.font='bold 19px monospace';out.fillText('NIGHT BUS',-67,15)
      for(let i=0;i<21;i++)out.fillRect(-66+i*6,22,1+i%3,13)
    }else{
      out.fillStyle='#fd9fd2';out.fillRect(52,21,91,91)
      out.fillStyle='#5a326e';out.fillRect(59,30,75,74)
      for(const [r,c] of [[51,'#111422'],[48,'#342d56'],[47,'#111422'],[39,'#342d56'],[38,'#111422'],[21,'#efb774'],[4,'#111422']]){
        out.fillStyle=c;out.beginPath();out.arc(143,64,r,0,Math.PI*2);out.fill()
      }
    }
  }
  for(const [k,{id,part,i,gear,key}]of shots.entries()){
    const x=k%columns*width,y=Math.floor(k/columns)*height
    if(['passes','press'].includes(id)){out.save();out.translate(x,y);pass(id);out.restore();continue}
    const look=structuredClone(defaults)
    const artist=look.artist,band=k%7
    const options={look,name:'NIGHTSHIFT',section:part,gear:{},records:[0,1,2,3,4,5]}
    if(part==='artist'){
      artist.accessory=0;artist.phones=2;artist.beard=0
      artist.shirt=[13,7,9,2,8,6,10][band];artist.trim=[5,0,4,1,10,3,8][band]
      artist.trouser=id==='pants'?13:0
      artist.hair=id==='hat'?8:6
      if(['ears','piercing','art','accessory','phones'].includes(id))artist.hair=8
      if(['logo','fabric','wrist'].includes(id))artist.outfit=0
      if(id==='logo')artist.shirt=0
      if(['art','accessory','piercing'].includes(id))artist.shirt=13
      if(id==='shoeType')artist.shoe=2
      options.turn=id==='wrist'?-.45:.16
    }
    if(gear){
      if(gear.type==='Deck'){
        options.gear.deck=gear.deck
        look.stage.palette=[0,4,2,1][gear.deck]
      }else options.gear[id]=true
    }else look[part][id]=i
    if(part==='artist'||gear?.type==='Deck'||id==='floor'){
      portrait(options,id,x,y,gear?.deck)
      continue
    }
    if(id==='booth')look.stage.banner=3
    const room=part==='stage'?1:8
    view.options({still:true,compose(camera,{W,H}){
      const frame=id==='plant'&&i===4?'hanging':id
      const focus=part!=='stage'?cameras[frame]:id==='merch'?[-W*.902+.18,1.26,-2.95,-W*.902,1.18,-5.59]:
        id==='screenprint'?[W*.9-.16,1.66,-3.12,W*.9,1.33,-5.57]:
        id==='flightcase'?[W*.574-.4,1.43,-4.61,W*.574,.78,-6.63]:
        id==='mural'?[0,3.7,-4.15,0,H*.54,-9.9]:
        id==='booth'||id==='mark'||id==='font'?[0,1.72,-4.45,0,1.48,-6.95]:
        [0,3.3,2.85,0,2.8,-8]
      if(focus){
        const [a,b,c,x,y,z]=focus
        camera.position.set(a,b,c)
        camera.lookAt(x,y,z)
      }
    }})
    view.load(room,options)
    const events=['confetti','prism'].includes(id)?[{kind:'return'}]:[]
    const audio={pulse:true,bass:.79,thump:.73,melody:.58,shimmer:.43,level:.11}
    for(let t=0;t<(events.length?7:1);t++)view.draw(4.2+.16*t,4.2+.16*t,.67,.62,1.65+t*.066,.07,122,audio,t?[]:events)
    out.drawImage(surface,x,y)
    if(k%8===0)await new Promise(ok=>setTimeout(ok,0))
  }
  view.dispose();portraits.dispose();portraits.forceContextLoss()
  return sheet.toDataURL('image/webp',.73)
}
