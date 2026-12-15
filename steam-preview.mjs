// Make an offline SteamPipe preview script. Never log in, run SteamCMD, upload
// a depot, set a branch live, or accept credentials as arguments.
import {readdir,readFile,writeFile,mkdir} from 'node:fs/promises'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {join,dirname} from 'node:path'
import {createHash} from 'node:crypto'

const root=dirname(fileURLToPath(import.meta.url))
const safeTag=/^Nightshift-\d+\.\d+\.\d+-win-x64-[a-f0-9]{10}$/
function numericId(id){
  return typeof id==='string'&&/^[1-9][0-9]{0,9}$/.test(id)&&Number(id)<=4294967295
}
export function previewScript(app,depot,folder){
  if(!numericId(app)||!numericId(depot)||app===depot)throw Error('Supply your distinct numeric Steam App ID and Windows depot ID.')
  if(!safeTag.test(folder))throw Error('Choose a Windows folder made by npm run windows.')
  return [
    '"AppBuild"','{','  "AppID" "'+app+'"','  "Desc" "'+folder+' preview"',
    '  "Preview" "1"','  "ContentRoot" "..\\'+folder+'"','  "BuildOutput" "cache"',
    '  "Depots"','  {','    "'+depot+'"','    {','      "FileMapping"','      {',
    '        "LocalPath" "*"','        "DepotPath" "."','        "Recursive" "1"',
    '      }','    }','  }','}',''
  ].join('\r\n')
}
export async function inventory(dir){
  const files=(await readdir(dir,{recursive:true,withFileTypes:true}))
  if(files.some(e=>e.isSymbolicLink()))throw Error('Packaged folders must not include links.')
  const list=files.filter(f=>f.isFile()).map(f=>join(f.parentPath,f.name).slice(dir.length+1).replaceAll('\\','/')).sort()
  for(const name of ['Nightshift.exe','Build.txt','resources/app/public/index.html','resources/app/nightshift-desktop.mjs','LICENSE','LICENSES.chromium.html']){
    if(!list.includes(name))throw Error('Incomplete package. Missing '+name)
  }
  const hashes=[]
  for(const name of list){
    if(/(^|\/)(\.env|\.git|\.qa|node_modules|steam_appid\.txt)|\.(wav|mp3|webm|flac|m4a|pem|pfx|pdb|log|nightshift\.json)$/i.test(name))throw Error('Unexpected file in Windows folder. Check '+name)
    const digest=createHash('sha256').update(await readFile(join(dir,name))).digest('hex')
    hashes.push(digest+'  '+name)
  }
  return hashes.join('\n')+'\n'
}
async function run(){
  const [appid,depotid,folder]=process.argv.slice(2)
  if(process.argv.length!==5)throw Error('Usage: npm run steam:preview -- APP_ID DEPOT_ID WINDOWS_FOLDER_NAME')
  const vdf=previewScript(appid,depotid,folder)
  const release=join(root,'release'),dir=join(release,folder)
  const manifest=await inventory(dir)
  const out=join(release,'Steam-preview-'+folder.split('-').at(-1)+'-'+appid+'-'+depotid)
  await mkdir(out)
  await mkdir(join(out,'cache'))
  await writeFile(join(out,'check_app.vdf'),vdf,{flag:'wx'})
  await writeFile(join(out,'files.sha256'),manifest,{flag:'wx'})
  console.log('Preview script and local checksums',out)
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await run()
