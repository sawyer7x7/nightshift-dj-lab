import net from 'node:net'

// Read-only bridge. Nothing listens for audio on startup. A same-origin,
// explicitly requested stream is the sole reason to open the local pipe.
const path='\\\\.\\pipe\\Nightshift-Master-v1'
export function createFeed(connect=()=>net.createConnection(path)){
  return createPipe(connect,'x-nightshift-audio',()=> 'NSLIVE1\n')
}
const decks='\\\\.\\pipe\\Nightshift-Decks-v1'
export function createDeckFeed(connect=()=>net.createConnection(decks)){
  return createPipe(connect,'x-nightshift-decks',req=>req.url==='/deck-link?parts=1'?'NSPART1\n':'NSDECK1\n')
}
function createPipe(connect,header,greeting){
  let busy=false
  return function feed(req,res){
    const status=code=>{if(!res.headersSent)res.writeHead(code);res.end()}
    if(req.headers['sec-fetch-site']!=='same-origin'||req.headers[header]!=='1')return status(403)
    if(busy)return status(409)
    busy=true
    let peer,closed=false,timeout
    const finish=(code=503)=>{
      if(closed)return
      closed=true;busy=false
      clearTimeout(timeout);peer?.destroy()
      if(!res.destroyed)status(code===503&&header==='x-nightshift-audio'&&req.headers['x-nightshift-auto']==='1'?204:code)
    }
    res.on('close',()=>finish()).on('error',()=>finish())
    try{peer=connect()}catch{return finish()}
    timeout=setTimeout(()=>finish(),1600)
    peer.once('connect',()=>{
      if(closed)return
      clearTimeout(timeout)
      peer.write(greeting(req))
      res.writeHead(200,{'Content-Type':'application/octet-stream','Cross-Origin-Resource-Policy':'same-origin','Cache-Control':'no-store, no-transform'})
      res.flushHeaders()
    })
    peer.on('error',e=>finish(e.code==='EACCES'||e.code==='EPERM'?403:e.code==='EBUSY'?409:503)).on('end',()=>finish()).on('close',()=>finish())
    peer.on('data',data=>{
      if(closed)return
      if(!res.write(data)){
        peer.pause()
        timeout=setTimeout(()=>finish(),650)
        res.once('drain',()=>{clearTimeout(timeout);if(!closed)peer.resume()})
      }
    })
  }
}
