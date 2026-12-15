import {app,BrowserWindow,dialog,Menu,session} from 'electron'
import {join} from 'node:path'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'

// The renderer runs the same game as the browser. No Node preload, remote
// bridge, global keyboard hooks, process monitor or capture on startup.
app.setName('Nightshift DJ Lab')
app.setAppUserModelId('Nightshift.DJLab')
app.enableSandbox()
const check=process.argv.includes('--self-test')
if(check){
  app.setPath('userData',mkdtempSync(join(tmpdir(),'nightshift-test-')))
  app.commandLine.appendSwitch('mute-audio')
  app.commandLine.appendSwitch('autoplay-policy','no-user-gesture-required')
}
let main=null,local=null
const trusted=address=>{
  try{return !!local&&new URL(address).origin===local.url}catch{return false}
}
const prefs={contextIsolation:true,sandbox:true,nodeIntegration:false,nodeIntegrationInWorker:false,
  webSecurity:true,allowRunningInsecureContent:false,webviewTag:false,backgroundThrottling:false}
function permissions(ses){
  const accepted=new Set()
  const allowed=(contents,origin)=>main&&!main.isDestroyed()&&contents===main.webContents&&trusted(origin)
  ses.setPermissionCheckHandler((contents,kind,origin)=>{
    if(!allowed(contents,origin))return false
    return kind==='fullscreen'||kind==='clipboard-sanitized-write'||accepted.has(kind)
  })
  ses.setPermissionRequestHandler(async(contents,kind,reply,details)=>{
    if(!allowed(contents,details.requestingUrl||contents?.getURL())||details.isMainFrame===false)return reply(false)
    if(kind==='fullscreen'||kind==='clipboard-sanitized-write')return reply(true)
    const input=kind==='media'&&details.mediaTypes?.length===1&&details.mediaTypes.includes('audio')
    if(!input&&kind!=='midi')return reply(false)
    if(accepted.has(kind))return reply(true)
    const message=input?'Allow a local audio input for this session?':'Allow MIDI input for this session?'
    const detail=input?'Nightshift may briefly open your default microphone to list devices. Choose a clean master feed before playing.':'Nightshift can read controls from a connected FLX10. The virtual decks work without MIDI.'
    const result=await dialog.showMessageBox(main,{type:'question',buttons:['Cancel','Allow'],message,detail,defaultId:0,cancelId:0}).catch(()=>null)
    if(result?.response!==1||!allowed(contents,contents?.isDestroyed()?'':contents?.getURL()))return reply(false)
    accepted.add(kind);reply(true)
  })
  // Electron's Windows loopback source mixes unrelated applications. Never
  // substitute that for an isolated VirtualDJ window.
  ses.setDisplayMediaRequestHandler((_request,respond)=>respond({}))
  ses.on('will-download',(event,item,contents)=>{
    if(!allowed(contents,contents?.getURL())||!item.getURL().startsWith('blob:'+local.url+'/')){event.preventDefault();return}
    const name=item.getFilename().replace(/[\\/:*?"<>|]/g,'_')
    item.setSaveDialogOptions({title:'Save from Nightshift',defaultPath:join(app.getPath('downloads'),name)})
  })
}
function blockOtherContents(wc){
  wc.on('will-attach-webview',e=>e.preventDefault())
  wc.on('will-navigate',(event,url)=>{if(!trusted(url))event.preventDefault()})
  wc.on('will-redirect',(event,url)=>{if(!trusted(url))event.preventDefault()})
  wc.setWindowOpenHandler(()=>({action:'deny'}))
}
async function open(){
  Menu.setApplicationMenu(null)
  local=await import('./server.mjs')
  await local.ready
  permissions(session.defaultSession)
  app.on('web-contents-created',(_,wc)=>blockOtherContents(wc))
  const win=main=new BrowserWindow({title:'Nightshift · DJ Lab',width:1512,height:940,minWidth:865,minHeight:645,
    backgroundColor:'#0c0c16',show:false,autoHideMenuBar:true,webPreferences:prefs})
  const wc=win.webContents
  wc.setWindowOpenHandler(({url})=>{
    // The silent projector opens a blank surface and paints its own canvas.
    if(url!=='about:blank'||!trusted(wc.getURL()))return {action:'deny'}
    return {action:'allow',overrideBrowserWindowOptions:{title:'Nightshift · Stage output',backgroundColor:'#080812',webPreferences:prefs}}
  })
  wc.on('will-prevent-unload',event=>{
    const answer=dialog.showMessageBoxSync(win,{type:'question',buttons:['Stay in the booth','Leave set'],defaultId:0,cancelId:0,
      message:'Leave your set early?',detail:'End the set in the game to get promoter notes and save your recording.'})
    if(answer===1)event.preventDefault()
  })
  wc.on('before-input-event',(e,key)=>{
    if(key.type==='keyDown'&&key.key==='F11'){e.preventDefault();win.setFullScreen(!win.isFullScreen())}
  })
  win.on('page-title-updated',e=>e.preventDefault())
  win.on('closed',()=>{main=null;app.quit()})
  await win.loadURL(local.url+'/')
  if(check){
    const {verifyDesktop}=await import('./check-windows.mjs')
    const timer=setTimeout(()=>{console.error('Self-test timed out');app.exit(2)},95000)
    wc.on('render-process-gone',(_,details)=>{console.error(details.reason);app.exit(3)})
    const result=await verifyDesktop(wc)
    clearTimeout(timer)
    console.log('Self-test passed',JSON.stringify(result))
    app.exit(0)
  }else win.show()
}
if(!app.requestSingleInstanceLock())app.quit()
else{
  app.on('second-instance',()=>{if(main){if(main.isMinimized())main.restore();main.focus()}})
  app.on('will-quit',()=>local?.stopServer())
  app.whenReady().then(open).catch(e=>{
    if(check){console.error(e);app.exit(1);return}
    dialog.showErrorBox('Nightshift could not start',e.code==='EADDRINUSE'?'The desktop game needs local port 48283. Close other copies and retry.':e.message)
    app.quit()
  })
}
