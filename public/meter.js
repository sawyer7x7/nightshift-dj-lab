import {Density} from './density.js'
import {PulseTrack,recentKick} from './pulse-track.js'
import {Spectrum} from './spectrum.js'
import {Analysis,demo} from './engine.js'

// Analysis taps a bus upstream of the user's monitor volume, including
// during headphone checks in the practice room.
export function measure(ac,source){
  let detector=new Analysis()
  const clock=new PulseTrack()
  let density=new Density()
  const analyser=ac.createAnalyser();analyser.fftSize=2048;analyser.smoothingTimeConstant=.22
  const wave=new Float32Array(analyser.fftSize),spectrum=new Float32Array(analyser.frequencyBinCount)
  const levels=new Spectrum(ac.sampleRate,analyser.frequencyBinCount)
  source.connect(analyser)
  const heard=()=>{analyser.getFloatTimeDomainData(wave);return wave.some(v=>Math.abs(v)>.005)}
  function read(t,dt,kind,game=null){
    analyser.getFloatTimeDomainData(wave);analyser.getFloatFrequencyData(spectrum)
    let rms=0,low=0,high=0,mid=0,peak=0
    for(let i=0;i<wave.length;i++){rms+=wave[i]*wave[i];peak=Math.max(peak,Math.abs(wave[i]))}
    const step=ac.sampleRate/analyser.fftSize
    for(let i=1;i<spectrum.length&&i*step<11000;i++){
      if(i*step<155)low+=10**(spectrum[i]/10)
      else if(i*step>1900)high+=10**(spectrum[i]/10)
      else mid+=10**(spectrum[i]/10)
    }
    const sensed=detector.sample(t,dt,Math.sqrt(rms/wave.length),Math.sqrt(low),Math.sqrt(high),Math.sqrt(mid))
    const result=game?game.sample(t):kind==='demo'?demo(t):sensed
    if(result===sensed){
      const bpm=clock.add(t,Math.sqrt(low),Math.sqrt(mid),Math.sqrt(high))
      const fast=recentKick(t,detector.beats)
      // A new run of very regular kicks can establish a fresh tempo before
      // the older music has left the eight-second correlation window.
      result.bpm=fast&&(!bpm||Math.abs(fast-bpm)>5&&clock.value<.25)?fast:bpm
      result.kind=result.bpm?'Estimated':'Listening'
      result.energy=density.adjust(result,dt,Math.sqrt(mid),Math.sqrt(high))
    }
    const total=Math.sqrt(low)+Math.sqrt(mid)+Math.sqrt(high)
    if(total>.0002){
      result.lowShare=Math.sqrt(low)/total
      result.highShare=Math.sqrt(high)/total
    }
    result.lowPower=low
    result.bands=levels.read(spectrum,dt)
    result.melody=sensed.melody
    result.meter=sensed.level;result.peak=peak
    result.thump=Math.min(1,Math.sqrt(low)/Math.max(.025,detector.bottom*2.2))
    result.shimmer=Math.min(1,Math.sqrt(high)/Math.max(.004,detector.high*1.7))
    if(kind==='demo'||game)result.energy=.62*result.energy+.38*sensed.energy
    return result
  }
  return {heard,read,reset:()=>{detector=new Analysis();clock.clear();density=new Density()}}
}
