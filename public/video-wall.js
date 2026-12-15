import * as T from './vendor/three.module.min.js'

// Keep the full projection in its native aspect ratio. The spare LED strips
// reflect the edge of the same feed. All strips share the screen's single
// draw call, canvas, and texture. Turn the festival wings towards the stage.
export function panelShape(width,height,aspect=672/256,turn=0){
  const w=turn?height:width,h=turn?width:height
  const halfX=w/2,halfY=h/2
  const x=Math.min(halfX,halfY*aspect),y=Math.min(halfY,halfX/aspect)
  const pos=[],uv=[],light=[],faces=[]
  function point(X,Y,u,v,c){
    pos.push(...(turn?[-turn*Y,turn*X,0]:[X,Y,0]))
    uv.push(u,v)
    light.push(c,c,c)
  }
  function quad(left,bottom,right,top,u,v,endU,endV,a=1,b=a,c=a,d=a){
    const n=pos.length/3
    point(left,bottom,u,v,a);point(right,bottom,endU,v,b)
    point(right,top,endU,endV,c);point(left,top,u,endV,d)
    faces.push(n,n+1,n+2,n,n+2,n+3)
  }
  quad(-x,-y,x,y,0,0,1,1)
  for(let i=0;i<3;i++){
    const start=i/3,end=(i+.94)/3
    const a=.53-i*.13,b=a*.58
    if(y<halfY-.0001){
      const j=y+start*(halfY-y),k=y+end*(halfY-y)
      quad(-x,j,x,k,0,1-start*.16,1,1-end*.16,a,a,b,b)
      quad(-x,-k,x,-j,0,end*.16,1,start*.16,b,b,a,a)
    }
    if(x<halfX-.0001){
      const j=x+start*(halfX-x),k=x+end*(halfX-x)
      quad(j,-y,k,y,1-start*.145,0,1-end*.145,1,a,b,b,a)
      quad(-k,-y,-j,y,end*.145,0,start*.145,1,b,a,a,b)
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(light,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setIndex(faces)
  return geometry
}
