import {button,el,group} from './ui.js'
import {makeTrack,bandmates,genres,keyText} from './composition.js'
import {readProject,saveSong,songFileName,songFileMax} from './record-files.js'
import {canInvite} from './label.js'
import {recordCover} from './record-art.js'
import {deliver} from './record-shelf.js'

export function songFiles({dialog,s,read,apply,mark}){
  const file=el('input')
  file.type='file';file.accept='.nightshift.json,.json';file.hidden=true;file.id='rdSongFile'
  const open=button('Open song',()=>file.click())
  open.id='rdOpenSong'
  const send=r=>deliver(new Blob([saveSong(r,s.label.videos?.[r.id||'draft'])],{type:'application/json'}),songFileName(r))
  const save=button('Save song ↓',()=>{send(read());mark('Saved the arrangement, sleeve and any video edits in one song file.')})
  save.id='rdSaveSong';save.title='Editable .nightshift.json without career data'
  open.title='Import a .nightshift.json song into your draft'
  file.onchange=async()=>{
    const pick=file.files?.[0]
    file.value=''
    if(!pick)return
    try{
      if(pick.size>songFileMax)throw Error('Choose the small .nightshift.json song file. Unzip a Studio ZIP first.')
      const {song,shots}=readProject(await pick.text())
      if(!dialog.open||!file.isConnected)return
      const preview=el('dialog','','rdIncoming')
      preview.setAttribute('aria-label','Open song')
      const cover=recordCover({...song,artist:s.name},470)
      cover.setAttribute('role','img');cover.setAttribute('aria-label','Imported cover preview under your DJ name')
      const guest=bandmates[song.guest]?.label
      const unlocked=canInvite(s,song.guest)
      const accept=button('Replace draft',()=>{
        preview.close();apply(makeTrack(song),shots)
      },'primary')
      accept.id='rdUseSong';accept.disabled=!unlocked
      const text=unlocked?'This will replace your current draft “'+(s.label.draft.title||'Untitled')+'” and its shots. '+(shots?'This file includes video edits. ':'')+'Your shelf and career stay the same.':'Earn two hearts with '+guest+' before bringing in their part. Your draft will stay as it is.'
      const buttons=group('rdShelfActions',button('Cancel',()=>preview.close()),button('Save current draft',()=>send({...s.label.draft,artist:s.name})),accept)
      preview.append(group('rdSongInfo',cover,group('rdSongBrief',el('div','Open song','rdCaption'),el('h3',song.title||'Untitled'),
        el('div',genres[song.genre].name+' · '+song.bpm+' BPM · '+keyText(song.key)+(guest?' · feat. '+guest:''),'rdNote'),el('p',text))),buttons)
      preview.addEventListener('close',()=>preview.remove(),{once:true})
      dialog.append(preview);preview.showModal()
    }catch(e){mark(e.message||'Could not open the song file.')}
  }
  return group('rdFiles',open,save,file)
}
