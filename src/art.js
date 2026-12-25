// Fabric swatches are drawn in a 100 × 100 local coordinate system.
// The same art supplies Phaser textures, the pattern card and banner.
export const fabrics = [
  ['#ef6258','#aa3443','Daisy'], ['#ffbd37','#c67520','Star'],
  ['#1fa794','#096968','Leaf'], ['#4874b5','#294677','Moon'], ['#a874bf','#70448a','Heart']
]
const cream = '#fff6db', tau = 2 * Math.PI
function disc(c,x,y,r,color) {
  c.fillStyle=color
  c.beginPath()
  c.arc(x,y,r,0,tau)
  c.fill()
}
function rect(c,inset,radius) {
  c.beginPath()
  c.roundRect(inset,inset,100-2*inset,100-2*inset,radius)
}
function print(c,id) {
  c.fillStyle='#fffbda44'
  c.strokeStyle='#fffbda44'
  c.lineWidth=2
  if (id===0) {
    for(let n=0;n<10;n++) for(let j=0;j<7;j++) disc(c,j*16+(n%2)*8,n*11+4,2.1,c.fillStyle)
  } else if (id===1) {
    for(let i=0;i<100;i+=17) {
      c.fillRect(i+4,0,6,100)
      c.fillRect(0,i+4,100,6)
    }
  } else if (id===2) {
    for(let i=-100;i<100;i+=13) {
      c.beginPath(); c.moveTo(i,0); c.lineTo(i+100,100); c.stroke()
    }
  } else if(id===3) {
    for(let i=0;i<7;i++) for(let j=0;j<7;j++) {
      const x=i*15+4, y=j*16+(i%2)*8
      if((i+j)%3) disc(c,x,y,1.3,c.fillStyle)
      else { c.fillRect(x-3.5,y-1,7,2); c.fillRect(x-1,y-3.5,2,7) }
    }
  } else {
    for(let i=-1;i<8;i++) for(let j=0;j<7;j++) {
      c.beginPath(); c.arc(i*18+(j%2)*9,j*16,9,0,Math.PI); c.stroke()
    }
  }
}
function motif(c,id,ink) {
  c.save()
  c.translate(50,50)
  c.lineJoin='round'
  c.lineCap='round'
  c.shadowColor=ink+'8c'
  c.shadowOffsetY=3*c.getTransform().a
  c.fillStyle=cream
  c.strokeStyle=cream
  c.lineWidth=3
  if(id===0) {
    c.beginPath()
    for(let i=0;i<8;i++) {
      c.rotate(tau/8)
      c.moveTo(8,-16)
      c.ellipse(0,-16,8,13,0,0,tau)
    }
    c.fill()
    c.shadowColor='transparent'
    disc(c,0,0,10,'#ffc237')
    disc(c,-3,-3,3,'#ffde84')
  } else if(id===1) {
    c.beginPath()
    for(let i=0;i<10;i++) {
      const r=i%2 ? 14 : 29
      c.lineTo(r*Math.sin(tau*i/10),1-r*Math.cos(tau*i/10))
    }
    c.closePath()
    c.stroke(); c.fill()
  } else if(id===2) {
    c.fill(new Path2D('M-16 17 Q-36 -14 24 -26 Q32 33 -13 21 L-24 30 L-26 27 Z'))
    c.shadowColor='transparent'
    c.lineWidth=3
    c.strokeStyle='#199885'
    c.stroke(new Path2D('M-16 17 Q1 2 14 -14 M-4 5 L-5 -7 M-9 10 L6 11'))
  } else if(id===3) {
    c.fill(new Path2D('M5 -26 A27 27 0 1 0 26 10 A22 22 0 0 1 5 -26 M17 -23 Q17 -13 26 -13 Q17 -12 17 -3 Q16 -12 7 -13 Q16 -13 17 -23'))
  } else c.fill(new Path2D('M0 26 C-9 17 -29 5 -29 -9 C-29 -27 -10 -30 0 -18 C10 -30 29 -27 29 -9 C29 5 9 17 0 26'))
  c.restore()
}
export function drawPatch(c,id,size) {
  const [base,ink]=fabrics[id]
  c.save()
  c.scale(size/100,size/100)
  rect(c,.7,6)
  c.clip()
  c.fillStyle=base
  c.fill()
  print(c,id)
  const glaze=c.createLinearGradient(0,0,22,100)
  glaze.addColorStop(0,'#fffada35')
  glaze.addColorStop(.4,'#fffada00')
  glaze.addColorStop(1,ink+'42')
  c.fillStyle=glaze
  c.fillRect(0,0,100,100)
  motif(c,id,ink)
  // Micro weave and seam relief.
  for(let i=0;i<100;i+=1.75) {
    c.fillStyle='#36152e0a'
    c.fillRect(i,0,.5,100)
    c.fillStyle='#ffffff12'
    c.fillRect(0,i,100,.65)
  }
  rect(c,1.25,5.5)
  c.strokeStyle=ink+'ac'; c.lineWidth=2.2
  c.stroke()
  rect(c,3,5)
  c.strokeStyle='#fff9de4d'; c.lineWidth=1.5
  c.stroke()
  c.setLineDash([4.2,3.8]); c.lineCap='round'
  rect(c,6.6,4)
  c.strokeStyle=ink+'55'; c.lineWidth=2
  c.stroke()
  rect(c,6,4)
  c.strokeStyle='#fffadae5'; c.lineWidth=1.35
  c.stroke()
  c.restore()
}
export function drawPin(c,size) {
  c.save()
  c.scale(size/100,size/100)
  disc(c,50,53,47,'#4e302955')
  disc(c,50,50,46,'#624435')
  disc(c,50,47,45,'#fbebc9')
  disc(c,50,47,39,'#143b47')
  disc(c,50,49,36,'#215161')
  c.lineWidth=9
  c.lineCap='round'
  c.strokeStyle=cream
  c.beginPath()
  c.arc(50,48,21,.58,5.55)
  c.stroke()
  c.fillStyle=cream
  c.lineJoin='round'
  const head=new Path2D('M68 20 L70 41 L50 39 Z')
  c.lineWidth=4
  c.fill(head)
  c.stroke(head)
  c.restore()
}
