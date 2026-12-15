import {loadCareer,storeKey} from './career.js'
const priorKey=storeKey+'.beforeImport'
export const maxSaveBytes=1024*1024
export function exportSave(career){
  return JSON.stringify({format:'nightshift-career',version:1,career:loadCareer(career)},null,2)
}
export function parseSave(raw){
  if(typeof raw!=='string'||!raw.length||raw.length>maxSaveBytes)throw Error('Choose a Nightshift career file under 1 MB.')
  let doc
  try{doc=JSON.parse(raw)}catch{throw Error('Could not read the file. Choose a saved Nightshift JSON file.')}
  const c=doc?.career
  if(doc?.format!=='nightshift-career'||doc.version!==1||![2,3].includes(c?.version)||
     !Number.isInteger(c.night)||typeof c.name!=='string'||!c.look||
     !['credits','rep','fans','unlocked','serial'].every(k=>Number.isSafeInteger(c[k])&&c[k]>=0)||
     !['shows','best'].every(k=>Array.isArray(c[k])&&c[k].length===8)||
     !['messages','owned','history','feed','drafts'].every(k=>Array.isArray(c[k]))){
    throw Error('This file is not a compatible Nightshift career.')
  }
  return loadCareer(c)
}
export function previousSave(){
  try{
    const backup=localStorage.getItem(priorKey)
    return backup?parseSave(backup):null
  }catch{return null}
}
// The active career remains untouched unless both storage operations succeed.
export function installSave(storage,current,incoming){
  const checked=parseSave(exportSave(incoming))
  const oldBackup=storage.getItem(priorKey)
  storage.setItem(priorKey,exportSave(current))
  try{storage.setItem(storeKey,JSON.stringify(checked))}
  catch(e){
    if(oldBackup)storage.setItem(priorKey,oldBackup)
    else storage.removeItem(priorKey)
    throw e
  }
  Object.assign(current,checked)
}
