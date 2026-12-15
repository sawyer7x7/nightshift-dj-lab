import {createFeed,createDeckFeed} from './master.mjs'
import http from 'node:http'
import net from 'node:net'
import dgram from 'node:dgram'
import {readFile} from 'node:fs/promises'
import {execFile} from 'node:child_process'
import {fields,parts,query,decode,parser} from './protocol.mjs'
// The desktop profile has a stable origin separate from the browser game.
// The hardware ports stay the same so VirtualDJ keeps its existing settings.
const desktop=!!process.versions.electron
const host='127.0.0.1', port=48273, webPort=desktop?48283:port
export const url='http://'+host+':'+webPort
const feed=createFeed(),deckFeed=createDeckFeed()
const clients=new Set()
const liveThrough=new Float64Array(5)
const partQueries=Object.keys(parts)
const onAir=v=>v===1||v===true||typeof v==='string'&&['on','yes','true','1'].includes(v.toLowerCase().trim())
let beatPort=false, oscReady=false, counter=0
function send(o,onlyOSC=false){
  for(const c of clients) if(!onlyOSC||c.osc&&(!Object.hasOwn(parts,o.field)||c.parts))c.write('data: '+JSON.stringify(o)+'\n\n')
}
const osc=dgram.createSocket('udp4')
osc.on('message',(b,info)=>{
  if(info.address!==host||info.port!==port+2)return
  const v=decode(b)
  if(v?.field==='is_audible')liveThrough[v.deck]=onAir(v.value)?Date.now()+650:0
  if(v)send(v,true)
})
osc.on('error',()=>{oscReady=false;send({oscReady})})
const tcp=net.createServer(socket=>{
  const parse=parser(v=>send(v))
  socket.setEncoding('utf8').on('data',s=>{try{parse(s)}catch{socket.destroy()}}).on('error',()=>{})
})
tcp.maxConnections=4
tcp.on('error',()=>{beatPort=false;send({beatPort})})
const mime={html:'text/html',css:'text/css',js:'text/javascript',txt:'text/plain'}
const server=http.createServer(async (req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Content-Security-Policy',"default-src 'self'; media-src 'self' blob:; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'")
  res.setHeader('Cache-Control','no-store')
  const fail=code=>{res.writeHead(code);res.end()}
  if(req.headers.host!==host+':'+webPort||req.method!=='GET'||(req.headers.origin&&req.headers.origin!==url)||['cross-site','same-site'].includes(req.headers['sec-fetch-site']))return fail(403)
  if(req.url==='/master')return feed(req,res)
  if(req.url==='/deck-link'||req.url==='/deck-link?parts=1')return deckFeed(req,res)
  const wantParts=req.url==='/events?pro=1&parts=1'
  if(req.url==='/events'||req.url==='/events?pro=1'||wantParts){
    if(req.headers.accept!=='text/event-stream'||req.headers['sec-fetch-site']!=='same-origin')return fail(403)
    res.osc=req.url!=='/events';res.parts=wantParts
    res.writeHead(200,{'Content-Type':'text/event-stream'})
    res.write('data: '+JSON.stringify({beatPort,oscReady})+'\n\n')
    clients.add(res);res.on('close',()=>clients.delete(res));return
  }
  const file=req.url==='/'?'index.html':req.url.slice(1)
  if(file!=='shop-previews.webp'&&!/^(?:vendor\/)?[a-zA-Z0-9_.-]+\.(?:js|html|css|txt)$/.test(file))return fail(404)
  try{
    const data=await readFile(new URL('public/'+file,import.meta.url))
    res.writeHead(200,{'Content-Type':file==='shop-previews.webp'?'image/webp':mime[file.split('.').pop()]+'; charset=utf-8'});res.end(data)
  }catch{fail(404)}
})
let started,failed,poll
export const ready=new Promise((resolve,reject)=>{started=resolve;failed=reject})
export function stopServer(){
  clearInterval(poll)
  for(const client of clients)client.end()
  server.close();server.closeAllConnections()
  if(tcp.listening)tcp.close()
  if(oscReady)osc.close()
}
const launch=()=>execFile('explorer.exe',[url],{windowsHide:true},()=>{})
server.on('error',async e=>{
  if(desktop){failed(e);return}
  if(e.code==='EADDRINUSE'&&process.argv.includes('--open')){
    try{const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(1500)});if((await r.text()).includes('<title>Nightshift · DJ career</title>'))return launch()}catch{}
  }
  console.error('Nightshift could not start. Is port 48273 already in use?',e.message);process.exitCode=1
})
server.listen(webPort,host,()=>{
  started(url)
  console.log('Nightshift   '+url+'   |   Ctrl+C to stop')
  tcp.listen(port+1,host,()=>{beatPort=true;send({beatPort})})
  osc.bind(port+3,host,()=>{oscReady=true;send({oscReady})})
  poll=setInterval(()=>{
    if(!oscReady||![...clients].some(c=>c.osc))return
    // Only explicitly connected clients request local deck readings.
    for(let d=1;d<=4;d++)for(const f of fields){
      if(counter%10&&['get_title','get_artist'].includes(f))continue
      osc.send(query(d,f),port+2,host,()=>{})
    }
    // Poll the optional readouts only by request and on a fresh on-air deck.
    if([...clients].some(c=>c.parts)){
      for(let d=1;d<=4;d++)if(liveThrough[d]>Date.now()){
        for(const key of partQueries)osc.send(query(d,key),port+2,host,()=>{})
      }
    }
    counter++
  },150)
  if(!desktop&&process.argv.includes('--open'))launch()
})
