import {neonShow} from './neon-shows.js'
// A miniature VJ set. The kick drives radial expansion, high frequencies
// brighten the star field, and section changes switch the projection.
export function orbit(c,seed,style={},colors=[]){
  const tau=Math.PI*2,cos=Math.cos,sin=Math.sin
  const bands=style.palette&&colors.length?Array.from({length:7},(_,i)=>'#'+colors[i%colors.length].toString(16).padStart(6,'0')):['#ff3779','#ff8330','#ffdf5d','#39edad','#36cfff','#7963ff','#e14bff']
  const stars=Array.from({length:176},()=>[seed()*tau,seed(),seed()**3])
  function sky(tint,x,y,r){
    const bg=c.createRadialGradient(x,y,0,x,y,r)
    bg.addColorStop(0,tint);bg.addColorStop(1,'#05031700');c.fillStyle=bg;c.fillRect(-336,-128,672,256)
  }
  function ribbon(b,e,high,tunnel){
    c.save()
    c.globalAlpha=.78+.21*high
    c.shadowBlur=5
    for(let i=0;i<7;i++){
      c.strokeStyle=bands[i];c.shadowColor=bands[i];c.lineWidth=7.5
      c.beginPath()
      for(let x=-350;x<=350;x+=5){
        const y=(i-3)*10+(26+52*e)*sin(.015*x+b*.21)+20*sin(.031*x+.13*i-b*.54)
        c.lineTo(x,y)
      }
      c.stroke()
    }
    c.restore()
  }
  function planet(radius,b,phase){
    c.save();c.rotate(-.32)
    const R=radius
    c.fillStyle='#160933';c.shadowColor='#ec68f7';c.shadowBlur=26
    c.beginPath();c.arc(0,0,R,0,tau);c.fill();c.shadowBlur=0
    c.save();c.clip()
    const paint=c.createLinearGradient(0,-R,0,R)
    const ramp=phase===1?['#ffe886','#fc8b53','#f1466a','#772098','#221642']:['#f9f1ca','#98fff5','#4b90fa','#b54cd9','#211449']
    ramp.forEach((v,i)=>paint.addColorStop(i*.25,v));c.fillStyle=paint;c.fillRect(-R,-R,2*R,2*R)
    for(let j=0;j<36;j++){
      const y=R*(j/18-1)
      c.beginPath()
      for(let x=-R;x<=R+3;x+=4)c.lineTo(x,y+5*sin(j*.3+x*.05+b*.09)+2*cos(j+x*.083-b*.18))
      c.strokeStyle=j%2?'#f8e4c435':'#2802444a';c.lineWidth=1+j%4;c.stroke()
    }
    const shade=c.createRadialGradient(-R*.57,-R*.61,R*.03,-R*.57,-R*.61,R*1.7)
    shade.addColorStop(0,'#fffdd1b5');shade.addColorStop(.37,'#6c49d900');shade.addColorStop(.84,'#0e032ae0');shade.addColorStop(1,'#eb3fc7')
    c.fillStyle=shade;c.fillRect(-R,-R,2*R,2*R);c.restore()
    for(let j=0;j<7;j++){
      c.strokeStyle=bands[j];c.lineWidth=3.6;c.beginPath()
      c.ellipse(0,0,R*1.44+j*6,R*.16+j*1.45,0,-.81,Math.PI+.81);c.stroke()
    }
    c.restore()
  }
  return (b,e,low,high,lift,accent=0,spectrum)=>{
    const pace=[1,.79,1.25,.62,1.18][style.vibe??0]
    const scene=style.mural?style.mural-1:Math.floor(b/16+accent)%5
    b=b*pace*[1,1.24,.64][style.motion??0]
    c.save();c.translate(336,128)
    c.fillStyle='#06041a';c.fillRect(-336,-128,672,256)
    sky('#6a1676',164+110*sin(b*.12),-80,235)
    sky('#153c8b',-204,-10+77*cos(b*.19),239)
    const spread=1+lift*.6+low*.08
    for(const [theta,dist,size] of stars){
      const r=(dist+b*.019)%1,x=cos(theta)*r*412*spread,y=sin(theta)*r*206*spread
      const w=.5+size*(1.2+high*2)
      c.fillStyle=size>.6?'#fff5d3':'#e5faff';c.fillRect(x,y,w,w)
      if(size>.9){c.fillRect(x-5,y,11,1);c.fillRect(x,y-5,1,11)}
    }
    if(scene===0||scene===2)ribbon(b,e,high,scene)
    if(scene===1||scene===2||lift>.1){
      c.save();c.rotate(sin(.13*b)*.21)
      for(let i=0;i<13;i++){
        const r=((i+b*.48)%13)*24*spread
        c.strokeStyle=bands[(i+2)%7];c.lineWidth=1.3+3*e;c.beginPath()
        for(let j=0;j<=84;j++){
          const a=j*tau/84,d=r*(1+.135*sin(5*a+.44*b+r*.013))
          c.lineTo(1.47*d*cos(a),d*sin(a))
        }
        c.stroke()
      }
      c.restore()
    }
    if(scene===2){
      for(let n=-8;n<=8;n++){
        const x=n*45,y=75+24*sin(n*.55+b*.44)
        c.strokeStyle=bands[(n+8)%7];c.lineWidth=3;c.beginPath()
        c.moveTo(x,128);c.lineTo(x*1.33,y-46*high);c.stroke()
      }
    }
    if(scene>=5)neonShow(scene-5,c,b,e,low,high,lift,bands,spectrum)
    else if(scene===3){
      const paint=c.createLinearGradient(0,-106,0,92)
      paint.addColorStop(0,bands[2]);paint.addColorStop(.6,bands[0]);paint.addColorStop(1,bands[5])
      c.fillStyle=paint;c.beginPath();c.arc(0,-12,91+low*12,0,tau);c.fill()
      for(let j=0;j<12;j++){
        c.fillStyle='#140c31';c.fillRect(-114,-12+j*8,228,2+j*.19)
      }
      for(let j=0;j<45;j++){
        const x=j*16-357,h=28+67*sin(j*6.8)**2+24*high*cos(j+b*.47)
        c.fillStyle='#110925';c.fillRect(x,97-h,18,h+3)
        for(let k=0;k<h/6;k++){c.fillStyle=bands[(j+k)%7];if((k+j)%3)c.fillRect(x+5,102-h+k*6,4,2)}
      }
      c.fillStyle='#160924';c.fillRect(-336,97,672,31)
    }else if(scene===4){
      c.save();c.rotate(b*.088)
      for(let j=0;j<16;j++){
        c.rotate(tau/16);c.strokeStyle=bands[j%7];c.lineWidth=3+high*4
        c.beginPath();c.ellipse(71+11*low,0,79+low*33+lift*52,21+17*cos(.33*b),0,0,tau);c.stroke()
      }
      c.restore();planet(33+low*8,b,scene)
    }else if(scene===1&&style.mural===2){
      c.fillStyle='#110a22';c.beginPath();c.arc(0,0,88+low*12,0,tau);c.fill()
      for(let j=0;j<19;j++){c.strokeStyle=j%3?'#49315d':bands[j%7];c.beginPath();c.arc(0,0,25+j*3.42+low*7,b*.55+j*.1,b*.55+j*.1+5.9);c.stroke()}
      c.fillStyle=bands[2];c.beginPath();c.arc(0,0,22,0,tau);c.fill()
    }else planet((scene===1?51:63)+low*12+lift*16,b,scene)
    c.globalAlpha=.76+high*.23
    for(let i=0;i<44;i++){
      const height=spectrum?2+spectrum[Math.floor(i*spectrum.length/44)]*37:(3+Math.sin(i*44+b*.92)**2*13)*(1+high+low)
      c.fillStyle=bands[Math.floor(i*7/44)];c.fillRect(i*15.5-336,128-height,11,height)
    }
    c.restore()
    c.fillStyle='rgba(4,2,21,.23)';for(let j=1;j<256;j+=3)c.fillRect(0,j,672,1)
  }
}
