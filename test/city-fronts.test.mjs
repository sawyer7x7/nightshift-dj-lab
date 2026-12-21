import test from 'node:test'
import assert from 'node:assert/strict'
import {addresses,advance,blocks,cityWidth,landingFor,nearest,walker} from '../public/city-map.js'
import {fronts} from '../public/frontages.js'
import {shopSign} from '../public/city-paint.js'
import {stores} from '../public/store-list.js'

test('All twenty fronts have a walkable entrance and room for their sign',()=>{
  const city=blocks.flatMap(b=>b.places)
  assert.deepEqual(Object.keys(fronts).sort(),city.map(p=>p.id).sort())
  assert.equal(city.length,20)
  const shops=city.filter(p=>p.kind==='shop')
  assert.deepEqual(shops.map(p=>p.key).sort(),Object.keys(stores).filter(k=>k!=='book').sort())
  for(const i of blocks.keys()){
    const points=addresses(i)
    for(const p of points.filter(x=>Number.isFinite(x.center))){
      const {door,light}=fronts[p.id]
      assert.ok(Math.abs(door)+1<cityWidth/2,p.id)
      assert.match(light,/^#[a-f0-9]{6}$/i)
      const to=landingFor(p)
      assert.equal(to.x,p.center+door)
      // On either end of a row the adjacent train must not take priority.
      for(const x of [-18,18]){
        const player=walker(x)
        for(let n=0;n<600&&!advance(player,1/60,{quick:true},to);n++){}
        assert.equal(nearest(player,points)?.id,p.id)
        assert.ok(Math.abs(player.x-to.x)<.01)
      }
    }
  }
})

test('Map plaques and facade lettering use the current place name',()=>{
  for(const p of blocks.flatMap(b=>b.places)){
    const words=[]
    const g={fillText:s=>words.push(s),save(){},restore(){},scale(){},fillRect(){},strokeRect(){},
      beginPath(){},arc(){},fill(){},lineTo(){},stroke(){},translate(){},rotate(){}}
    shopSign(g,720,108,p)
    const normalized=s=>s.toUpperCase().replaceAll(' ','')
    assert.ok(normalized(words.join('')).includes(normalized(p.name)),p.name)
  }
})
