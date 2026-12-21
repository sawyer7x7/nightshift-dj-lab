import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {dirname,basename,join} from 'node:path'
import {mkdir,readFile,readdir,writeFile,cp,stat} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {flipFuses,FuseVersion,FuseV1Options} from '@electron/fuses'
import {NtExecutable,NtExecutableResource,Data,Resource} from 'resedit'

if(process.platform!=='win32'||process.arch!=='x64')throw Error('Prepare the Windows build on Windows x64.')
const root=dirname(fileURLToPath(import.meta.url))
const pkg=JSON.parse(await readFile(join(root,'package.json'),'utf8'))
const runtime=createRequire(import.meta.url)('electron')
const runtimeDir=dirname(runtime)
const version=(await readFile(join(runtimeDir,'version'),'utf8')).trim()
if(version!==pkg.devDependencies.electron)throw Error('Install the versions in package-lock.json first.')

// Copy only the runtime and shipped sources. Leave all recordings, generated
// practice files, user data, diagnostics and developer dependencies outside.
const program=['check-windows.mjs','nightshift-desktop.mjs','desktop-permissions.mjs','audio-permission.cjs','server.mjs','master.mjs','protocol.mjs']
const staticFiles=(await readdir(join(root,'public'),{recursive:true,withFileTypes:true}))
  .filter(e=>e.isFile()&&(/^[a-zA-Z0-9_.-]+\.(js|html|css|txt)$/.test(e.name)||e.name==='shop-previews.webp'||e.name==='LICENSE'))
  .map(e=>'public/'+(basename(e.parentPath)==='vendor'?'vendor/':'')+e.name)
const source=[...program,...staticFiles.sort()]
const guides=['Desktop.md','Soundcheck.md','Practice.md']
const sha=createHash('sha256')
for(const file of [...source,'package.json','build-windows.mjs',...guides])sha.update(file).update(await readFile(join(root,file)))
const stamp=sha.digest('hex').slice(0,10)
const release=join(root,'release'),dir=join(release,'Nightshift-'+pkg.version+'-win-x64-'+stamp)
const app=join(dir,'resources','app')
const exe=join(dir,'Nightshift.exe')
const complete=join(dir,'Build.txt')
const existing=await stat(complete).catch(e=>{if(e.code!=='ENOENT')throw e})
if(existing){console.log('Already packaged',dir);process.exit(0)}
await mkdir(release,{recursive:true})
await mkdir(dir)
for(const item of await readdir(runtimeDir)){
  if(item==='electron.exe')continue
  await cp(join(runtimeDir,item),join(dir,item),{recursive:true,force:false,errorOnExist:true,
    filter:file=>basename(file)!=='default_app.asar'})
}
await mkdir(join(app,'public','vendor'),{recursive:true})
for(const file of source)await cp(join(root,file),join(app,file),{force:false,errorOnExist:true})
const {name,productName,type,main}=pkg
await writeFile(join(app,'package.json'),JSON.stringify({name,productName,type,main,version:pkg.version,private:true}))

// Customize a fresh copy of the runtime. The output is a development build.
// Apply the publisher's own code signature separately before distribution.
const pe=NtExecutable.from(await readFile(runtime),{ignoreCert:true})
const res=NtExecutableResource.from(pe)
const icons=Data.IconFile.from(brandIcon()).icons.map(item=>item.data)
const groups=Resource.IconGroupEntry.fromEntries(res.entries)
if(!groups.length)throw Error('The runtime has no icon group.')
Resource.IconGroupEntry.replaceIconsForResource(res.entries,groups[0].id,groups[0].lang,icons)
const vi=Resource.VersionInfo.fromEntries(res.entries)[0]
const numbers=pkg.version.split('.').map(Number)
vi.setFileVersion(...numbers,0,1033)
vi.setProductVersion(...numbers,0,1033)
vi.setStringValues({lang:1033,codepage:1200},{FileDescription:productName,ProductName:productName,InternalName:'Nightshift',
  OriginalFilename:'Nightshift.exe',CompanyName:'Nightshift DJ Lab',LegalCopyright:'Nightshift DJ Lab · Runtime credits in LICENSE and LICENSES.chromium.html'})
vi.outputToResourceEntries(res.entries)
res.outputResource(pe)
await writeFile(exe,new Uint8Array(pe.generate()),{flag:'wx'})
await flipFuses(exe,{version:FuseVersion.V1,[FuseV1Options.RunAsNode]:false,
  [FuseV1Options.EnableCookieEncryption]:true,[FuseV1Options.EnableNodeOptionsEnvironmentVariable]:false,
  [FuseV1Options.EnableNodeCliInspectArguments]:false,[FuseV1Options.GrantFileProtocolExtraPrivileges]:false})
// Keep setup, audio isolation and practice instructions usable offline.
// The complete source guide and sample record stay in the public repository.
const repo='https://github.com/sawyer7x7/nightshift-dj-lab/blob/desktop/decks/'
for(const name of guides){
  const text=(await readFile(join(root,name),'utf8'))
    .replaceAll('[Play locally](http://127.0.0.1:48273/)','[Windows controls](Read%20me.md)')
    .replaceAll('](README.md',']('+repo+'README.md')
    .replaceAll('](Examples/',']('+repo+'Examples/')
  await writeFile(join(dir,name==='Desktop.md'?'Read me.md':name),text,{flag:'wx'})
}
await writeFile(complete,[productName+' '+pkg.version,'Windows x64  /  Electron '+version,'Game source '+stamp,
  'Development build · unsigned','Runtime libraries and licenses are included in this folder.'].join('\r\n')+'\r\n')
console.log('Packaged',dir)
// Generate native ICO bitmaps from the five bars of the in-game wordmark.
function brandIcon(){
  const sizes=[16,24,32,48,64,128,256]
  const header=Buffer.alloc(6+16*sizes.length),images=[]
  header.writeUInt16LE(1,2);header.writeUInt16LE(sizes.length,4)
  let offset=header.length
  for(const [j,w] of sizes.entries()){
    const stride=Math.ceil(w/32)*4
    const dib=Buffer.alloc(40+4*w*w+stride*w)
    dib.writeUInt32LE(40,0);dib.writeUInt32LE(w,4);dib.writeUInt32LE(2*w,8)
    dib.writeUInt16LE(1,12);dib.writeUInt16LE(32,14);dib.writeUInt32LE(w*w*4,20)
    for(let i=0;i<w*w;i++){
      const x=(i%w+.5)/w,y=(Math.floor(i/w)+.5)/w
      const radius=Math.hypot(Math.max(0,Math.abs(x-.5)-.28),Math.max(0,Math.abs(y-.5)-.28))
      const u=(x+(y-.5)*.21-.141)/.151,bar=Math.floor(u)
      const mark=bar>=0&&bar<5&&u-bar<.78&&y>.235&&y<[.595,.759,.79,.617,.473][bar]
      const color=mark?[212,254,86]:[24+Math.round(16*x),15+Math.round(12*y),47+Math.round(19*x)]
      const at=40+4*((w-1-Math.floor(i/w))*w+i%w)
      dib[at]=color[2];dib[at+1]=color[1];dib[at+2]=color[0];dib[at+3]=Math.round(Math.min(1,Math.max(0,(.217-radius)*w))*255)
      if(!dib[at+3])dib[40+4*w*w+(w-1-Math.floor(i/w))*stride+Math.floor((i%w)/8)]|=128>>(i%8)
    }
    const a=6+j*16
    header[a]=header[a+1]=w%256;header.writeUInt16LE(1,a+4);header.writeUInt16LE(32,a+6)
    header.writeUInt32LE(dib.length,a+8);header.writeUInt32LE(offset,a+12)
    images.push(dib);offset+=dib.length
  }
  return Buffer.concat([header,...images])
}
