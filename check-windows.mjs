// Packaged-build acceptance check. Run with --self-test. The switch only runs
// this fixed offline path, in an isolated profile with local playback muted.
export async function verifyDesktop(wc){
  const result=await wc.executeJavaScript('('+smoke.toString()+')()',true)
  if(!result?.ok)throw Error(result?.error||'No response from game')
  return result
}
async function smoke(){
  const $=s=>document.querySelector(s)
  const wait=async(fn,name,limit=20000)=>{
    const until=performance.now()+limit
    while(!fn()){
      if(performance.now()>until)throw Error('Waiting for '+name+'. '+($('#alert')?.textContent||'')+' '+($('.dbTips')?.textContent||''))
      await new Promise(resolve=>setTimeout(resolve,75))
    }
  }
  try{
    const deck=(k,i)=>$('[data-cmd="'+k+'"][data-deck="'+i+'"]')
    await wait(()=>typeof $('#decksLink')?.onclick==='function','game initialization')
    if(!$('#scene').getContext('webgl2'))throw Error('Missing WebGL 2')
    if(typeof AudioWorkletNode!=='function'||!isSecureContext)throw Error('Missing Web Audio worklets')
    if(typeof window.require!=='undefined'||typeof window.process!=='undefined')throw Error('Renderer isolation unavailable')
    const button=$('#decksLink')
    const r=button.getBoundingClientRect()
    if(!button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))throw Error('Desktop decks is covered by another element')
    button.click()
    if(!$('#clubSetup')?.open||$('#clubLesson')?.options.length!==6)throw Error('Desktop setup or practice drills unavailable')
    if($('#clubMix').getAttribute('aria-pressed')!=='true')throw Error('Mix must be the default on a fresh install')
    const sheet=new Image()
    sheet.src='/shop-previews.webp'
    await sheet.decode()
    if(sheet.naturalWidth<210)throw Error('Missing shop art')
    $('#clubPlayers').click()
    $('#clubTape').checked=true
    $('#clubStart').click()
    await wait(()=>deck('play',0)?.disabled===false&&deck('play',1)?.disabled===false,'both records',45000)
    deck('pad3',0).click()
    await wait(()=>$('.dbAir')&&$('#clock').textContent.includes('00:02'),'master audio')
    const cmd=k=>$('[data-cmd="'+k+'"]')
    const counter=i=>$('#clubBoard [data-counter="'+i+'"]')
    await wait(()=>Number(counter(1)?.dataset.beat)>1&&counter(2)?.dataset.beat==='1','separate deck clocks')
    if(counter(1).querySelectorAll('.beatQuad i').length!==16)throw Error('Incomplete beat meter')
    cmd('options').click()
    cmd('ear').click()
    if(!$('.dbEar')||$('.dbWave').clientWidth)throw Error('By ear switch did not hide the moving grid')
    await wait(()=>!counter(1).dataset.beat&&getComputedStyle(counter(1)).visibility==='hidden','beat counts hidden by ear')
    $('.dbReveal').click()
    if($('.dbEar')||!$('.dbWave').clientWidth)throw Error('Could not restore beat grid')
    cmd('split').click();deck('phone',1).click()
    await wait(()=>cmd('split').getAttribute('aria-pressed')==='true','split cue')
    deck('sync',1).click();deck('play',1).click()
    await wait(()=>deck('play',1).getAttribute('aria-pressed')==='true','partner')
    deck('phone',1).click();cmd('split').click()
    cmd('four').click()
    if(!$('.dbFour'))throw Error('Controller view unavailable')
    cmd('view').click()
    if(!$('.dbWide'))throw Error('Mix view unavailable')
    await wait(()=>Number(counter(1)?.dataset.beat)&&Number(counter(2)?.dataset.beat),'mix beat strips')
    cmd('tab-parts').click()
    if(!deck('stem3',1).clientWidth)throw Error('Stems tray unavailable')
    cmd('tab-parts').click()
    $('[data-cmd="B"]').click()
    await wait(()=>$('.dbCount').dataset.handoffs==='1','track change')
    $('#end').click()
    await wait(()=>$('#report').open&&$('#clubSave')&&$('#boothReport'),'promoter and recorded master')
    if(!$('#quickGraph canvas')||!$('#focusNote').textContent)throw Error('No summary')
    $('#tabMix').click()
    if(!$('.runResult')?.clientWidth)throw Error('Cannot review handoff')
    $('#tabTimeline').click()
    if(!$('#review canvas')?.clientWidth)throw Error('Cannot review timeline')
    return {ok:true,points:$('#points').textContent,session:$('#by').textContent,tracks:$('#tracks').textContent}
  }catch(e){return {ok:false,error:e.message}}
}
