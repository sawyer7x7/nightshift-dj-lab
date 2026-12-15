import {pcmChannels,waveHeader} from './compare-model.js'

// Stream only the audio file explicitly supplied by the player. No album art,
// cue-sheet paths, URLs, sidecar names or embedded content are opened.
export const maxSeconds=4*3600
const high=[0,32,40,48,56,64,80,96,112,128,160,192,224,256,320]
const low=[0,8,16,24,32,40,48,56,64,80,96,112,128,144,160]
const rates=[44100,48000,32000]
export function mpFrame(a,p=0){
  if(p<0||p+4>a.length||a[p]!==255||(a[p+1]&224)!==224)return null
  const version=(a[p+1]>>3)&3,layer=(a[p+1]>>1)&3,rateSlot=(a[p+2]>>2)&3
  if(layer!==1||version===1||rateSlot===3)return null
  const speed=(version===3?high:low)[a[p+2]>>4]
  if(!speed)return null // Free-format streams have no explicit frame length.
  const rate=rates[rateSlot]/(version===3?1:version===2?2:4)
  const n=version===3?1152:576
  const bytes=Math.floor(n*125*speed/rate)+((a[p+2]>>1)&1)
  return {rate,n,bytes,channels:a[p+3]>>6===3?1:2}
}
export function tagSize(a){
  if(a.length<10||a[0]!==73||a[1]!==68||a[2]!==51)return 0
  if(a.subarray(6,10).some(v=>v&128))throw Error('Malformed MP3 tag. Try a PCM WAV export.')
  return 10+((a[3]===4&&(a[5]&16))?10:0)+a[6]*2097152+a[7]*16384+a[8]*128+a[9]
}
const read=async(file,i,n)=>new Uint8Array(await file.slice(i,i+n).arrayBuffer())
const longError=()=>Error('Use a recording up to four hours long, or split it into shorter practice sessions.')
export async function scanFile(file,source,progress){
  const head=await read(file,0,262144)
  const pcm=waveHeader(head.buffer,file.size)
  if(pcm){
    if(pcm.duration>maxSeconds)throw longError()
    const stride=pcm.stride,step=163840
    for(let i=0;i<pcm.frames;i+=step){
      const n=Math.min(step,pcm.frames-i),start=pcm.start+i*stride
      const bytes=await file.slice(start,start+n*stride).arrayBuffer()
      if(bytes.byteLength!==n*stride)throw Error('Lost access to the recording. Choose the local file again.')
      source(pcm.rate,...pcmChannels(bytes,pcm))
      progress((i+n)/pcm.frames)
    }
    return 'PCM WAV'
  }
  const message='Choose a mono or stereo PCM WAV or MP3. Other formats can play in Free play.'
  let at=tagSize(head)
  if(at>=file.size-4)throw Error(message)
  const initial=at?await read(file,at,131072):head
  let format
  for(let i=0;i+4<initial.length;i++){
    const m=mpFrame(initial,i)
    if(!m)continue
    const next=mpFrame(initial,i+m.bytes)
    if(next&&next.rate===m.rate&&next.channels===m.channels){format=m;at+=i;break}
  }
  if(!format)throw Error(message)
  const config={codec:'mp3',sampleRate:format.rate,numberOfChannels:format.channels}
  if(!globalThis.AudioDecoder||!(await AudioDecoder.isConfigSupported(config)).supported)
    throw Error('MP3 scanning needs WebCodecs. Use a PCM WAV, switch to Chrome or Edge, or play the file in Free play.')
  let failed,samples=0,drained=null
  const decoder=new AudioDecoder({
    output(audio){
      try{
        if(failed)return
        const list=[]
        for(let c=0;c<audio.numberOfChannels;c++){
          const a=new Float32Array(audio.numberOfFrames)
          audio.copyTo(a,{planeIndex:c,format:'f32-planar'})
          list.push(a)
        }
        source(audio.sampleRate,...list)
      }catch(e){failed=e;drained?.()}finally{audio.close()}
    },
    error(){failed=Error('The MP3 decoder could not read this mix. Try a PCM WAV export.');drained?.()}
  })
  decoder.ondequeue=()=>{if(decoder.decodeQueueSize<64)drained?.()}
  try{
    decoder.configure(config)
    outer:while(at<file.size){
      const data=await read(file,at,262144)
      let i=0
      while(i+4<=data.length){
        const f=mpFrame(data,i)
        if(!f||f.rate!==format.rate||f.channels!==format.channels){
          if(at+i>=file.size-4096)break outer // usual APE/ID3 tail
          throw Error('Discontinuous or unsupported MP3 frames. Export this mix as PCM WAV to scan it.')
        }
        if(i+f.bytes>data.length)break
        if(failed)throw failed
        if(decoder.decodeQueueSize>=128){
          await new Promise(resolve=>{drained=resolve});drained=null
          if(failed)throw failed
        }
        if(samples/format.rate>maxSeconds)throw longError()
        decoder.decode(new EncodedAudioChunk({type:'key',timestamp:Math.round(1e6*samples/f.rate),data:data.subarray(i,i+f.bytes)}))
        samples+=f.n;i+=f.bytes
      }
      if(!i)break
      at+=i;progress(Math.min(1,at/file.size))
    }
    await decoder.flush()
    if(failed)throw failed
  }finally{if(decoder.state!=='closed')decoder.close()}
  return 'MP3'
}
