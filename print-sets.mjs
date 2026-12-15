import {access,writeFile,mkdir} from 'node:fs/promises'
import {setExamples,saveSet} from './public/set-model.js'
import {practiceDemo} from './public/run-plan.js'
import {cueSheet} from './public/set-route.js'
import {packSet,setWave} from './public/set-render.js'

const options=[...setExamples(),practiceDemo()]
const index=Number(process.argv[2]||1)-1
const plan=options[index]
if(!Number.isInteger(index)||!plan)throw Error('Choose 1, 2, 3 or 4.')
const folder='Practice sets/'+plan.name
await mkdir(folder,{recursive:true})
async function keep(name,run){
  const path=folder+'/'+name
  try{await access(path);console.log('Kept',path);return}
  catch(e){if(e.code!=='ENOENT')throw e}
  const data=await run()
  await writeFile(path,typeof data==='string'?data:new Uint8Array(data),{flag:'wx'})
  console.log('Wrote',path)
}
await keep('Nightshift - '+plan.name+'.nightshift-set.json',()=>saveSet(plan))
await keep('Nightshift - '+plan.name+' - Cues.txt',()=>cueSheet(plan))
await keep('Nightshift - '+plan.name+' - Reference.wav',()=>setWave(plan,console.log,44100).data)
await keep('Nightshift - '+plan.name+' - VirtualDJ practice.zip',()=>packSet(plan,console.log).arrayBuffer())
