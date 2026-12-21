import {app,BrowserWindow,dialog,ipcMain,Menu,session} from 'electron'
import {join} from 'node:path'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {devicePermissions} from './desktop-permissions.mjs'

// The sandboxed preload exposes one permission request. No Node access,
// global keyboard hooks, process monitor or capture on startup.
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
  const allowed=(contents,origin)=>main&&!main.isDestroyed()&&contents===main.webContents&&trusted(origin)
  const allowInput=devicePermissions(ses,allowed,async device=>{
    if(device==='flx'){
      const result=await dialog.showMessageBox(main,{type:'question',buttons:['Cancel','Allow audio'],defaultId:0,cancelId:0,
        message:'Allow audio input for this session?',
        detail:'Nightshift will look for the DDJ-FLX10 recording input. The controller mix may include its mic and line inputs. Other devices are used only if you select them in Inputs.'})
      return result.response===1
    }
    const input=device==='audio'
    const message=input?'Allow a local audio input for this session?':'Allow Nightshift to use MIDI?'
    const detail=input?'Nightshift may briefly open your default microphone to list devices. Choose a clean master feed before playing.':'The desktop MIDI permission includes SysEx. Nightshift requests standard FLX10 controls only. It sends nothing to the controller.'
    const result=await dialog.showMessageBox(main,{type:'question',buttons:['Cancel',input?'Allow':'Allow MIDI'],message,detail,defaultId:0,cancelId:0})
    return result.response===1
  })
  ipcMain.handle('nightshift:flx-audio',allowInput)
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
    backgroundColor:'#0c0c16',show:false,autoHideMenuBar:true,webPreferences:{...prefs,preload:join(app.getAppPath(),'audio-permission.cjs')}})
  const wc=win.webContents
  wc.setWindowOpenHandler(({url,frameName})=>{
    // Both the projector and Mini build a blank surface locally. Neither
    // gets the main window's device permissions or any Node APIs.
    if(url!=='about:blank'||!trusted(wc.getURL()))return {action:'deny'}
    if(frameName==='nightshift-mini')return {action:'allow',overrideBrowserWindowOptions:{
      title:'Nightshift · Mini booth',backgroundColor:'#0e0c1b',show:!check,alwaysOnTop:true,
      minWidth:335,minHeight:255,useContentSize:true,webPreferences:prefs}}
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
