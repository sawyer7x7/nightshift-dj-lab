const {contextBridge,ipcRenderer}=require('electron')

// No IPC object, arguments or device information cross this boundary.
if(process.isMainFrame)contextBridge.exposeInMainWorld('requestFLX10Input',()=>{
  if(!navigator.userActivation.isActive)return Promise.resolve(false)
  return ipcRenderer.invoke('nightshift:flx-audio')
})
