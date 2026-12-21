import test from 'node:test'
import assert from 'node:assert/strict'
import {query,decode,parts} from '../protocol.mjs'
import {DeckState} from '../public/deckstate.js'
import {SetLog} from '../public/engine.js'
import {StemWatch,partsSummary} from '../public/stem-watch.js'

test('only the five known stem sliders and ready flag form optional OSC queries',()=>{
  assert.equal(Object.keys(parts).length,6)
  for(const key of Object.keys(parts)){
    const packet=query(3,key)
    assert.equal(packet.toString().split('\0')[0],'/vdj/query/deck/3/'+parts[key])
    assert.equal(packet.length%4,0)
  }
  assert.throws(()=>query(1,'stem/Vocal'))
  assert.throws(()=>query(2,'play'))
  const str=x=>{const b=Buffer.alloc((x.length+4)&~3);b.write(x);return b}
  const pack=(addr,...v)=>Buffer.concat([str('/vdj/'+addr),...v])
  const num=Buffer.alloc(4);num.writeFloatBE(.25)
  assert.deepEqual(decode(pack('deck/2/stem/Vocal',str(',f'),num)),{deck:2,field:'stemVoice',value:.25})
  assert.deepEqual(decode(pack('deck/2/has_stems/ready',str(',T'))),{deck:2,field:'stemReady',value:1})
  assert.equal(decode(pack('deck/1/stem/All',str(',f'),num)),undefined)
})

test('jazz solo changes count as melody on desktop and leave the VirtualDJ vocal channel intact',()=>{
  for(const instrumental of [true,false]){
    const watch=new StemWatch()
    const deck={id:1,stemReady:true,instrumental,parts:{}}
    const read=(at,value)=>{
      deck.parts.stemVoice={at,value}
      return watch.sample(at,[deck])
    }
    assert.deepEqual(read(.1,1),[])
    assert.match(partsSummary(deck),instrumental?/Solo 100%/:/Vocal 100%/)
    assert.deepEqual(read(.2,0),[])
    const [event]=read(.3,0)
    assert.equal(event.kind,instrumental?'melody':'vocal')
    assert.equal(event.label,instrumental?'Solo stem':'Vocal stem')
  }
})

test('a fresh audible deck, ready status and repeat readings gate a control reaction',()=>{
  const bus=new DeckState(),watch=new StemWatch()
  function read(t,voice,on=true,ready=true,title='example'){
    for(const [field,value] of Object.entries({get_title:title,is_audible:on,stemReady:ready,stemVoice:voice}))bus.read({deck:1,field,value},t)
    const ds=bus.active(t)
    return watch.sample(t,ds)
  }
  assert.deepEqual(read(0,.5,false),[])
  assert.deepEqual(read(.1,.5),[])
  assert.match(partsSummary(bus.active(.1)[0]),/Vocal 50%/)
  assert.deepEqual(read(.2,0),[])
  assert.deepEqual(read(.24,.49),[])
  assert.deepEqual(read(.35,.02),[])
  assert.deepEqual(watch.sample(.5,bus.active(.5)),[])
  assert.equal(read(.54,0)[0].kind,'vocal')
  assert.deepEqual(read(.7,.5,true,false),[])
  assert.deepEqual(read(1.1,1),[])
  assert.deepEqual(read(1.25,.5),[])
  assert.deepEqual(read(1.41,.5,true,true,'next'),[])
  assert.deepEqual(read(2.4,.0),[])
  assert.equal(bus.active(3.1)[0].parts,undefined)
  assert.deepEqual(read(3.5,.5),[])
  assert.deepEqual(read(3.7,.5,false),[])
})

test('OSC and FLX10 evidence for the same action generates one crowd prompt without altering the score',()=>{
  const a=new SetLog(2,12,'mix'),b=new SetLog(2,12,'mix')
  const music={energy:.62,pulse:true,bpm:124,bass:.63,rhythm:.59,melody:.42,level:.22}
  let moves=[]
  for(let i=0;i<100;i++){
    const t=i*.12
    if(i===10)a.control(t,{deck:1,type:'button',label:'Vocal stem'},true)
    const ds=[{id:1,stemReady:true,parts:{stemVoice:{value:i>=10?0:.5,at:t}}},{id:2,stemReady:true,parts:{stemKick:{value:i>=31?0:.5,at:t}}}]
    a.update(t,.12,music,ds)
    b.update(t,.12,music,[])
    moves.push(...a.drain())
  }
  assert.deepEqual(moves.filter(x=>['vocal','drums','mashup'].includes(x.kind)).map(x=>x.kind),['vocal','mashup'])
  assert.equal(a.report().score,b.report().score)
  assert.deepEqual(a.report().metrics,b.report().metrics)
})
