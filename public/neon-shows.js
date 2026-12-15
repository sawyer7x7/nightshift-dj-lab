// Extra stage programs. Each element is redrawn procedurally from the beat,
// low end, treble and the same spectrum the room sees.
const {sin,cos,PI}=Math,tau=2*PI
function road(c,b,e,lo,hi,lift,colors){
  const horizon=-29+6*cos(b*.22)
  const vanish=93*sin(b*.152)
  const x=(lane,d)=>vanish+lane*(9+d*70)+d*54*sin(b*.29+d*2)
  const y=d=>horizon+d*d*185
  const r=58+13*lo+7*lift
  const disk=c.createLinearGradient(0,horizon-r*1.5,0,horizon)
  disk.addColorStop(0,colors[2]);disk.addColorStop(.5,colors[1]);disk.addColorStop(1,colors[6])
  c.fillStyle=disk;c.beginPath();c.arc(vanish,horizon-r*.31,r,0,tau);c.fill()
  for(let i=1;i<8;i++){c.fillStyle='#270f40';c.fillRect(vanish-r,horizon-r+i*8,2*r,1+i*.4)}
  for(let scene=0;scene<2;scene++){
    c.fillStyle=scene?'#120934':'#49165f'
    c.beginPath();c.moveTo(-337,110)
    for(let j=-16;j<=16;j++){
      const edge=Math.min(1,Math.abs(j*23-vanish)/183)
      const h=(14+scene*7+edge*(28+18*sin(j*4.67+scene)+9*cos(j+b*.23)))*(1+hi*.26)
      c.lineTo(j*23,horizon-h+scene*13)
    }
    c.lineTo(337,110);c.fill()
  }
  c.fillStyle='#150a33';c.fillRect(-336,horizon,672,220)
  for(let lane=-10;lane<=10;lane++){
    c.lineWidth=1+e*1.8;c.strokeStyle=colors[(lane+14)%7]
    c.beginPath()
    for(let j=0;j<=25;j++){const d=j/25;c.lineTo(x(lane,d),y(d))}
    c.stroke()
  }
  for(let j=0;j<16;j++){
    const d=((j+b*.97)%16)/16
    c.strokeStyle=colors[j%7];c.globalAlpha=.42+d*.49
    c.lineWidth=1+d*(4+lo*3);c.beginPath();c.moveTo(-336,y(d));c.lineTo(336,y(d));c.stroke()
  }
  c.globalAlpha=1
  for(let j=0;j<13;j++){
    const d=((j+b*.43)%13)/13,side=j%2===0?1:-1
    c.fillStyle=colors[j%7]
    const h=(48+hi*39+32*lift)*d
    c.fillRect(x(side*3.45,d),y(d)-h,3+d*6,h)
    c.fillRect(x(side*3.45,d)-d*5,y(d)-h,3+d*16,3+d*5)
  }
}
function jelly(c,b,e,lo,hi,lift,colors){
  c.save();c.globalCompositeOperation='lighter'
  for(let j=0;j<5;j++){
    const phase=b*.37+j*2.1
    const pos=[-145,270,140,-268,0][j]
    const size=[.67,.62,.77,.68,1.29][j]
    c.save();c.translate(pos+22*sin(phase*.52),-36+30*sin(phase)+26*(j%2));c.rotate(.13*cos(phase))
    c.scale(size,size)
    for(let k=-4;k<=4;k++){
      c.beginPath()
      for(let n=0;n<=30;n++){
        const a=n/30,wave=sin(3*a+phase)*a*26+sin(12*a-phase+k*.715)*a*14
        const length=111+19*sin(k*2)+12*e
        c.lineTo(k*9*(1-a*.37)+wave,a*length)
      }
      c.globalAlpha=.56+.21*sin(k+b*.31);c.strokeStyle=colors[(j+k+7)%7]
      c.lineWidth=2+.7*hi;c.stroke()
    }
    const r=62+lo*11+lift*6
    const glow=c.createRadialGradient(-11,-24,1,0,-10,r)
    glow.addColorStop(0,colors[(j+2)%7]);glow.addColorStop(.83,colors[(j+4)%7]);glow.addColorStop(1,'#25143a')
    c.globalAlpha=.62;c.fillStyle=glow;c.beginPath()
    c.moveTo(-r,7);c.bezierCurveTo(-r,-76-13*lo,r,-76-13*lo,r,7)
    for(let a=1;a<=14;a++)c.lineTo(r-2*r*a/14,7+(a%2)*8)
    c.closePath();c.fill()
    c.globalAlpha=.95;c.lineWidth=2.5;c.strokeStyle=colors[(j+3)%7];c.stroke()
    for(let n=-3;n<=3;n++){
      c.beginPath();c.moveTo(0,-55-11*lo);c.quadraticCurveTo(n*22,-49,n*r/3.25,6);c.stroke()
    }
    c.restore()
  }
  c.restore()
}
function facets(c,b,e,lo,hi,lift,colors,spectrum){
  c.save()
  const cx=28*cos(b*.17)
  c.translate(cx,0);c.rotate(.14*sin(b*.094))
  for(let n=10;n>=0;n--){
    const depth=((n-b*.37)%11+11)%11
    const r=22+depth*depth*3.5+lo*10
    const phase=b*.17+n*.57
    const k=n%7
    c.globalAlpha=.33+.59*e
    c.beginPath()
    for(let j=0;j<=6;j++){
      const a=phase+j*tau/6
      c.lineTo(r*1.3*sin(a),r*cos(a))
    }
    c.lineWidth=1.2+n*.45+highBand(spectrum,n,hi)*4
    c.strokeStyle=colors[k];c.stroke()
  }
  c.globalAlpha=1
  const r=38+lo*10+lift*13
  for(let j=0;j<12;j++){
    const a=b*.32+tau*j/12
    const d=j%2?r:r*1.45,next=j%2?r*1.45:r
    c.fillStyle=colors[j%7]
    c.beginPath();c.moveTo(9*cos(a),9*sin(a))
    c.lineTo(d*cos(a),d*sin(a));c.lineTo(next*cos(a+tau/12),next*sin(a+tau/12));c.closePath();c.fill()
  }
  c.restore()
}
const highBand=(spectrum,index,hi)=>spectrum?.[index*2]??hi
export function neonShow(index,c,b,e,lo,hi,lift,colors,spectrum){
  ;[road,jelly,facets][index]?.(c,b,e,lo,hi,lift,colors,spectrum)
}
