// FFT magnitudes come from the source before the playback volume control.
// Keep short peaks legible on the low-resolution LED panels.
export class Spectrum {
  constructor(hz,binCount,bars=24){
    const step=hz*.5/binCount
    this.levels=new Float32Array(bars)
    this.edges=Array.from({length:bars+1},(_,i)=>Math.max(1,Math.min(binCount,Math.round(45*Math.pow(235,i/bars)/step))))
  }
  read(bins,dt){
    const fade=Math.exp(-Math.max(0,dt)*6)
    for(let i=0;i<this.levels.length;i++){
      let peak=-86
      const start=this.edges[i],end=Math.max(this.edges[i+1],start+1)
      for(let j=start;j<end&&j<bins.length;j++)if(bins[j]>peak)peak=bins[j]
      const level=Math.min(1,Math.max(0,(peak+78)/62))
      this.levels[i]=Math.max(this.levels[i]*fade,level)
    }
    return this.levels
  }
}
