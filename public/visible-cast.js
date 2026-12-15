import * as T from './vendor/three.module.min.js'

// Build fixed slices once. Only when the visible set changes do we repack the
// colors and face profiles. Every guest still hears and responds to the music.
export function visibleCast(batches,count){
  const visible=new Uint8Array(count).fill(1)
  const cut=new T.Frustum(),projection=new T.Matrix4(),bounds=new T.Box3()
  for(const m of batches)m.span=new Uint32Array(count+1)
  function mark(i){
    for(const m of batches)m.span[i+1]=m.count
  }
  function remember(m){
    m.sourceColors=m.instanceColor?.array.slice()
    m.sourceProfile=m.geometry.attributes.profile?.array.slice()
  }
  function refresh(m,attr,source){
    if(!source)return
    const stride=attr.itemSize,target=attr.array,spans=m.span
    let offset=0
    for(let i=0;i<count;){
      if(!visible[i]){i++;continue}
      const start=stride*spans[i++]
      while(i<count&&visible[i])i++
      const end=stride*spans[i]
      if(end!==start)target.set(source.subarray(start,end),offset)
      offset+=end-start
    }
    m.fixed=offset/stride
    if(offset){
      attr.clearUpdateRanges();attr.addUpdateRange(0,offset);attr.needsUpdate=true
    }
  }
  function cull(camera,people,moods){
    if(camera){
      camera.updateMatrixWorld()
      cut.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    }
    let changed=false
    for(let i=0;i<count;i++){
      const p=people[i]
      let show=1
      if(camera&&!p.dj){
        const x=p.x+(p.circle?.x||0),z=p.z+(p.circle?.z||0)+(moods[i].route?.offset||0)
        // A generous reach includes lifted props, hands, jumps and hair.
        const w=1.14*p.s
        bounds.min.set(x-w,-.06,z-w)
        bounds.max.set(x+w,2.69*p.s,z+w)
        if(!cut.intersectsBox(bounds))show=0
      }
      if(visible[i]!==show){visible[i]=show;changed=true}
    }
    if(changed)for(const m of batches){
      refresh(m,m.instanceColor,m.sourceColors)
      refresh(m,m.geometry.attributes.profile,m.sourceProfile)
    }
  }
  return {visible,mark,remember,cull}
}
