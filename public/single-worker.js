import {printFile,printOptions} from './single-print.js'
import {cueText,trackFile,demoError} from './composition.js'
import {versions,kitGuide,songFileName,saveSong} from './record-files.js'
import {Archive} from './zip-store.js'
import {studioPair,practiceWave} from './pair-music.js'

function studioPack(song,cover,shots){
  const issue=demoError(song)
  if(issue)throw Error(issue)
  const zip=new Archive(),pair=studioPair(song)
  const parts=versions(song)
  let index=0
  const report=title=>self.postMessage({progress:++index+' / '+(parts.length+3)+' · '+title})
  zip.add('Read me.txt',kitGuide(song,pair))
  zip.add(songFileName(song),saveSong(song,shots))
  zip.add('Release/Cue sheet.txt',cueText(song))
  zip.add('Release/Sleeve.png',cover)
  function add(folder,{file,data}){zip.add(folder+'/'+file,data)}
  for(const i of parts){
    report(printOptions[i]);add(i===0||i===5?'Release':'Stems',printFile(song,i))
  }
  for(const side of [0,1]){
    report('Exercise '+(side?'B':'A'))
    add('Exercise',practiceWave(pair,side))
  }
  report('Packing WAVs')
  self.postMessage({blob:zip.finish(),file:trackFile(song,'Studio')+'.zip'})
}

self.onmessage=({data})=>{
  try{
    if(data.pack){studioPack(data.song,data.cover,data.shots);return}
    const result=printFile(data.song,data.option)
    self.postMessage(result,[result.data])
  }catch(e){self.postMessage({error:e.message||'Could not render this record.'})}
}
