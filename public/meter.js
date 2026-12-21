import {Spectrum} from './spectrum.js'
import {MasterAnalyzer} from './master-analyzer.js'
import {demo} from './engine.js'

// Analysis taps a bus upstream of the user's monitor volume, including
// during headphone checks in the practice room.
export function measure(ac,source){
  const master=new MasterAnalyzer()
  const analyser=ac.createAnalyser();analyser.fftSize=2048;analyser.smoothingTimeConstant=.22
  const wave=new Float32Array(analyser.fftSize),spectrum=new Float32Array(analyser.frequencyBinCount)
  const levels=new Spectrum(ac.sampleRate,analyser.frequencyBinCount)
  source.connect(analyser)
  const heard=()=>{analyser.getFloatTimeDomainData(wave);return wave.some(v=>Math.abs(v)>.005)}
  function read(t,dt,kind,game=null){
    analyser.getFloatTimeDomainData(wave);analyser.getFloatFrequencyData(spectrum)
    let rms=0,low=0,high=0,mid=0,peak=0,body=0,air=0
    for(let i=0;i<wave.length;i++){rms+=wave[i]*wave[i];peak=Math.max(peak,Math.abs(wave[i]))}
    const step=ac.sampleRate/analyser.fftSize
    for(let i=1;i<spectrum.length&&i*step<11000;i++){
      const hz=i*step,power=10**(spectrum[i]/10)
      if(hz<155)low+=power
      else if(hz>1900){high+=power;if(hz>5100)air+=power}
      else{mid+=power;if(hz<560)body+=power}
    }
    const script=game?game.sample(t):kind==='demo'?demo(t):null
    const result=master.sample(t,dt,Math.sqrt(rms/wave.length),low,body,mid-body,high-air,air,script)
    result.peak=peak;result.bands=levels.read(spectrum,dt)
    return result
  }
  function reset(){master.reset()}
  return {heard,read,reset}
}
