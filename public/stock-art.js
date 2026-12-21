import {el} from './ui.js'
import {fields} from './look.js'
import {products} from './career.js'
import {basic} from './market.js'

// A single contact sheet of stock looks from the game. The fitting room
// renders the selected item on the player's actual artist or property.
export const width=210,height=112,columns=9
export const shots=products.map(p=>({part:p.type==='Stage'||['merch','flightcase','screenprint'].includes(p.id)?'stage':'home',id:p.id,gear:p,key:p.id}))
for(const part of ['artist','stage','home']){
  for(const id of Object.keys(basic[part])){
    const [,values,swatches]=fields[part][id]
    if(swatches)continue
    for(const i of values.keys())shots.push({part,id,i,key:part+'.'+id+'.'+i})
  }
}
export const rows=Math.ceil(shots.length/columns)
export function previewCard(key){
  const shot=shots.findIndex(v=>v.key===key)
  const art=el('div','','productShot')
  art.setAttribute('aria-hidden','true')
  art.style.backgroundSize=columns*100+'% '+rows*100+'%'
  art.style.backgroundPosition=(shot%columns)*100/(columns-1)+'% '+Math.floor(shot/columns)*100/(rows-1)+'%'
  return art
}
