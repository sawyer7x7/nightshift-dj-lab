import {faceProgram,paintedHeads} from './face-paint.js'
import * as T from './vendor/three.module.min.js'
const {sin,cos,min,max,pow}=Math
const clip=x=>max(0,min(1,x))

// Chin taper, width of jaw, cheek and length below the mouth. Leave the
// eye sockets and scalp in place so every pair of glasses and hat still fits.
const profiles=[
  [-.04,-.045,.004,-.002],[.2,.107,-.008,-.005],[.254,.091,.042,.012],
  [-.188,-.117,.045,-.002],[.08,-.055,-.036,-.013]
]
export function faceGeometry(geometry,material,people){
  const shape=new Float32Array(people.length*4)
  people.forEach(({look},i)=>shape.set(profiles[look.face]||profiles[0],i*4))
  geometry.setAttribute('profile',new T.InstancedBufferAttribute(shape,4))
  paintedHeads(geometry,people.length)
  const skin=material.clone()
  skin.customProgramCacheKey=()=> 'nightshift-painted-profiles-2'
  skin.onBeforeCompile=shader=>{
    material.onBeforeCompile(shader)
    shader.vertexShader='attribute vec4 profile;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float chin = 1.0-smoothstep(-0.146,-0.111,position.y);
      float lower = (1.0-chin)*(1.0-smoothstep(-0.11,-0.044,position.y));
      float cheek = 1.0-smoothstep(0.0,0.065,abs(position.y+0.044));
      transformed.x *= 1.0+dot(profile.xyz,vec3(chin,lower,cheek));
      transformed.y += (chin+lower*0.32)*profile.w;
    `)
    faceProgram(shader)
  }
  return [geometry,people.length,skin]
}

// Eye distance, width, vertical scale, angle. Each brow has a separate
// leading segment and a tapered tail that follows the orbital ridge.
const sockets=[
  [.048,.029,.91,.041],[.049,.027,1.14,.01],[.047,.031,.67,.018],
  [.049,.03,.84,.204],[.047,.03,.9,-.142],[.056,.028,.94,.087]
]
const eyebrows=[
  [.009,.14,-.28,.0],[.009,.018,-.055,.002],[.014,.071,-.24,.001],
  [.008,.26,-.49,.005],[.006,.095,-.34,.001]
]
const profilesNose=[
  [.019,.034,.029,-.024],[.022,.026,.028,-.027],[.015,.04,.026,-.023],
  [.026,.031,.028,-.025],[.018,.024,.021,-.022]
]
export function anatomy(p){
  p.socket=sockets[p.look.eyes]||sockets[0]
  p.brow=eyebrows[p.look.brows]||eyebrows[0]
  p.nose=profilesNose[p.look.nose]||profilesNose[0]
  return p
}

export function expression(out,m,t,handling){
  const phase=m.phase,rate=m.rate
  const age=t-(m.started??-30),charge=m.reaction
  const turning=m.turn,hit=charge*clip(1-age*.51)
  const joy=m.smile,rest=1-clip(m.a*2.3),sing=m.gesture==='sing'?charge:0
  const glance=sin(phase+t*.69*rate),focus=pow(.5+.5*cos(t*1.19*rate+phase),5)
  const narrow=joy*.105+rest*.158+focus*.08
  out.aperture=max(.02,1-out.blink)*(1-narrow+.26*hit+.114*sing)
  // Brief eye contact leads the head when a neighbor joins in.
  const interested=clip((m.attention||0)-.3)*(m.friendSide||0)
  const direction=.56*turning+.44*interested
  out.lookX=.0071*direction+(1-Math.abs(turning))*(.002*sin(3*out.headYaw)+(.0017+.0035*rest)*glance*focus)
  out.lookY=(.0026*m.tracking-.0023*rest-.0048*handling+.0016*sin(phase+t*.87))*out.aperture
  out.browLift=.003*joy+.011*hit+.005*sing-.004*focus*rest
  out.browTilt=.117*direction+.091*glance*focus*m.tracking
  out.grin=.005*joy+.003*hit
  out.vowel=sing*(.4+.6*cos(t*13.6+phase)**2)
  return out
}
