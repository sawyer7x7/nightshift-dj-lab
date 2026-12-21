import {readFileSync} from 'node:fs'

// Put a new arrangement in its own crate. A second run resumes the same
// edition, and never replaces a WAV already imported into a DJ library.
const {version}=JSON.parse(readFileSync(new URL('./package.json',import.meta.url),'utf8'))
const fresh=process.argv.includes('--fresh')
export const printArgs=process.argv.slice(2).filter(s=>s!=='--fresh')
export function musicFolder(name){
  const root=fresh?'./release/Nightshift Music '+version+'/':'./'
  return new URL(root+name+'/',import.meta.url)
}
