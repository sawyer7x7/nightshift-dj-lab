// Electron 45 can ask for "midiSysex" even when requestMIDIAccess was
// called with sysex:false. Handle that prompt without marking SysEx as
// pre-authorized. A new combined request always needs an explicit answer.
const basic=new Set(['fullscreen','clipboard-sanitized-write'])
export function devicePermissions(ses,allowed,ask){
  const accepted=new Set()
  function eligible(contents,origin,details){
    if(!contents||contents.isDestroyed()||details.isMainFrame===false)return false
    return !!origin&&allowed(contents,origin)&&allowed(contents,contents.getURL())&&
      (!details.requestingUrl||allowed(contents,details.requestingUrl))&&
      (!details.embeddingOrigin||allowed(contents,details.embeddingOrigin))
  }
  async function permit(contents,origin,details,kind,device){
    if(!eligible(contents,origin,details))return false
    if(accepted.has(kind))return true
    try{
      if(await ask(device)!==true||!eligible(contents,origin,details))return false
      accepted.add(kind==='media'?'media':'midi')
      return true
    }catch{return false}
  }
  ses.setPermissionCheckHandler((contents,kind,origin,details={})=>{
    if(!eligible(contents,origin,details))return false
    if(kind==='media'&&details.mediaType==='video')return false
    return basic.has(kind)||accepted.has(kind)
  })
  ses.setPermissionRequestHandler(async(contents,kind,reply,details={})=>{
    const origin=details.requestingUrl||(!contents?.isDestroyed()&&contents?.getURL())
    if(!eligible(contents,origin,details))return reply(false)
    if(basic.has(kind))return reply(true)
    const input=kind==='media'&&details.mediaTypes?.length===1&&details.mediaTypes[0]==='audio'
    if(!input&&kind!=='midi'&&kind!=='midiSysex')return reply(false)
    reply(await permit(contents,origin,details,kind,input?'audio':'midi'))
  })
  // A permission check can reveal input names to enumerateDevices without
  // opening a microphone. Only the main game frame may request this prompt.
  return async ({sender,senderFrame})=>{
    if(!sender||sender.isDestroyed()||!senderFrame||senderFrame!==sender.mainFrame)return false
    return permit(sender,senderFrame.url,{isMainFrame:true},'media','flx')
  }
}
