import {keyCode,safeLeaf,makeCut,fullTitle,leafOf,maxCuts} from './set-model.js'
import {labelText} from './composition.js'
const limit=2000
const decimal=raw=>Number(String(raw??'').trim().replace(/,/g,'.').replace(/\s*bpm$/i,''))
export function seconds(raw){
  const text=String(raw??'').trim().replace(/,/g,'.')
  if(!/^\d{1,5}(:\d{1,2}){0,2}(\.\d{1,10})?$/.test(text))return 0
  const parts=text.split(':').map(Number)
  if(parts.slice(1).some(n=>n>=60))return 0
  const v=parts.reduce((n,p)=>n*60+p,0)
  return v<=14400?v:0
}
const audioMeta=raw=>raw.replace(/(?:^|[ _-])(?:\d{2,3}(?:\.\d+)?\s*BPM)(?:\s+\d{1,2}[AB])?(?:\s*-\s*[AB])?\s*$/i,'').replace(/\s*-\s*$/,'')
export function fileTags(raw){
  const base=safeLeaf(raw).replace(/\.[^.]+$/,'')
  const m=/\b(\d{2,3}(?:\.\d+)?)\s*bpm\b(?:\s+(\d{1,2}[ab])\b)?/i.exec(base)
  const parts=audioMeta(base.replace(/^NSLP[0-9A-F]{8}\s*-\s*/i,'')).split(/\s+[–—-]\s+/)
  const artist=parts.length>1?parts.shift():''
  return {title:parts.join(' - '),artist,bpm:m?+m[1]:0,key:keyCode(m?.[2])}
}
function localReference(raw){
  if(typeof raw!=='string')return ''
  const text=raw.trim()
  if(text.length>1024||!safeLeaf(text)||/^(?:#|[\\/]{2}|[a-z]{2,}:)/i.test(text)||/[\x00-\x1f<>|*?"\x7f-\x9f\u202a-\u202e\u2066-\u2069]/.test(text))return ''
  if(/:/.test(text.replace(/^[a-z]:[\\/]/i,'')))return ''
  return text
}
function append(list,path,info,strict){
  path=localReference(path)
  if(!path&&strict){list.skipped++;return}
  const leaf=safeLeaf(path),guess=fileTags(leaf)
  const title=labelText(info.title,140)||guess.title
  if(!title&&!leaf){list.skipped++;return}
  const cut=makeCut({leaf,title,artist:info.artist||guess.artist,key:keyCode(info.key)||guess.key,
    length:seconds(info.length),bpm:decimal(info.bpm)||guess.bpm,energy:decimal(info.energy),note:info.note})
  if(path&&path!==leaf)cut.path=path
  if(list.tracks.length===limit)throw Error('Choose a smaller playlist of up to '+limit+' records.')
  list.tracks.push(cut)
}
// Only pull known text fields. No DOM, scripts, document references or
// network access. The library cannot open the local files named by a playlist.
const xmlText=s=>s.replace(/&(amp|lt|gt|quot|apos|#39);/g,(_,name)=>({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",'#39':"'"})[name])
function playlist(text,list){
  let meta={}
  for(let line of text.split(/\r\n?|\n/)){
    line=line.trim()
    if(!line)continue
    if(/^#EXTINF:/i.test(line)){
      const m=/^#EXTINF:\s*(-?\d+(?:\.\d+)?)\s*,(.*)$/i.exec(line)
      if(m){
        const parts=m[2].trim().split(/\s+[–—-]\s+/)
        if(+m[1]>0)meta.length=m[1]
        if(parts.length>1)meta.artist=parts.shift()
        if(parts[0])meta.title=parts.join(' - ')
      }
    }else if(/^#EXTVDJ:/i.test(line)){
      for(const m of line.matchAll(/<(title|artist|bpm|songlength|key|harmonickey)>([^<]*)<\/\1>/gi)){
        const k=m[1].toLowerCase()
        meta[k==='songlength'?'length':k==='harmonickey'?'key':k]=xmlText(m[2])
      }
    }else if(!line.startsWith('#')){
      append(list,line,meta,true);meta={}
    }
  }
}
const headers={
  title:['title','tracktitle','songtitle','trackname','song','name'],
  artist:['artist','artists','author','artistname'],
  length:['length','songlength','tracklength','duration','time','durationseconds','durationsec','lengths'],
  path:['filepath','fullpath','filelocation','location','filename','file','path'],
  bpm:['bpm','tempo','avgbpm'],key:['harmonickey','key','musicalkey','initialkey','camelot'],
  energy:['energy','energylevel','energy110'],note:['note','notes','comment','comments']
}
function* rows(text,sep){
  let current='',quoted=false,row=[]
  for(let i=0;i<=text.length;i++){
    const c=text[i]
    if(c==='"'&&(!current||quoted)){
      if(quoted&&text[i+1]==='"'){i++;current+='"'}
      else quoted=!quoted
    }else if(!quoted&&(c===sep||c==='\r'||c==='\n'||c==null)){
      row.push(current.trim());current=''
      if(row.length>200)throw Error('Choose a playlist with fewer columns.')
      if(c!==sep){if(row.some(Boolean))yield row;row=[]}
    }else if(c!=null)current+=c
  }
  if(quoted)throw Error('An unmatched quote interrupted this list. Export it as CSV again.')
}
function table(text,list){
  const mark=/^sep=([,;\t])\r?\n/i.exec(text)
  if(mark)text=text.slice(mark[0].length)
  const choices=(mark?[mark[1]]:[',',';','\t']).map(sep=>{
    const data=rows(text,sep)
    const headings=(data.next().value||[]).map(x=>x.toLowerCase().replace(/[^a-z0-9]/g,''))
    const columns={}
    for(const [field,aliases] of Object.entries(headers)){
      const i=aliases.map(key=>headings.indexOf(key)).find(n=>n>=0)
      if(i!=null)columns[field]=i
    }
    return {data,columns,score:Object.keys(columns).length}
  }).sort((a,b)=>b.score-a.score)
  const {data,columns}=choices[0]
  if(columns.title==null&&columns.path==null)throw Error('Include a Title or File Path column. Optional fields include Artist, BPM, Key, Length and Energy.')
  for(const row of data){
    const info=Object.fromEntries(Object.entries(columns).map(([k,i])=>[k,row[i]]))
    append(list,info.path,info,false)
  }
}
export function parseList(raw,name){
  const list={tracks:[],skipped:0}
  const text=String(raw).replace(/^\uFEFF/,'').trim()
  if(text.length>2097152||text.includes('\x00'))throw Error('Use a text playlist under 2 MB.')
  if(/\.m3u8?$/i.test(name)||/^#EXTM3U/i.test(text))playlist(text,list)
  else table(text,list)
  if(!list.tracks.length)throw Error('No usable tracks. Pick a CSV with titles or an M3U with local music files.')
  return list
}
export async function playlistText(file){
  if(!file||file.size>2097152)throw Error('Use a playlist or project under 2 MB.')
  const bytes=new Uint8Array(await file.arrayBuffer())
  if(bytes[0]===255&&bytes[1]===254)return new TextDecoder('utf-16le').decode(bytes)
  if(bytes[0]===254&&bytes[1]===255)return new TextDecoder('utf-16be').decode(bytes)
  try{return new TextDecoder('utf-8',{fatal:true}).decode(bytes)}
  catch{return new TextDecoder('windows-1252').decode(bytes)}
}
export function playlistString(plan,paths=false){
  if(!plan.tracks.length||plan.tracks.length>maxCuts)throw Error('Choose records first.')
  const rows=['#EXTM3U']
  const seen=new Map()
  for(const t of plan.tracks){
    const leaf=safeLeaf(leafOf(t))
    const path=paths&&localReference(t.path)
    const ref=path&&safeLeaf(path)===leaf?path:leaf
    if(!ref)throw Error('Add a local file for '+t.title+' before exporting a playlist.')
    const match=ref.toLowerCase()
    const origin=t.path||t.file||ref
    if(seen.has(match)&&seen.get(match)!==origin)throw Error('Two different records have the same filename. Rename them or include original paths.')
    seen.set(match,origin)
    rows.push('#EXTINF:'+(t.length?Math.round(t.length):-1)+','+labelText(fullTitle(t),270),ref)
  }
  return rows.join('\r\n')+'\r\n'
}
