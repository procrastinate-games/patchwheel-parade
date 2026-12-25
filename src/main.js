import '@fontsource/fraunces/latin-900.css'
import '@fontsource/nunito/latin-800.css'
import '@fontsource/nunito/cyrillic-800.css'
import '@fontsource/nunito/latin-900.css'
import '@fontsource/nunito/cyrillic-900.css'
import './style.css'
import { boot } from './core/start.js'
import { eventBus, Events } from './core/EventBus.js'
import { initAudio, toggleSound, isMuted } from './audio/AudioBridge.js'
import { drawPatch, drawPin } from './art.js'
import { icon, desk } from './ui/illustration.js'

const $ = id => document.getElementById(id)
const all = selector => [...document.querySelectorAll(selector)]
const write = (id, value) => {
  if ($(id).textContent !== String(value)) $(id).textContent = value
}
const preference = 'pg:patchwheel-parade:locale'
let lang = 'en'
try { if (localStorage.getItem(preference) === 'ru') lang = 'ru' } catch {}
const copy = {
  en: {
    format:'2 minutes  ·  12 panels', instruction:'Tap a pin to turn four patches clockwise. Match the pattern in as few turns as you can.',
    start:'Start stitching', best:'Best', language:'Language', mute:'Mute sound', unmute:'Enable sound',
    score:'Score', restart:'Restart', pause:'Pause', target:'Pattern', panel:'Panel', turns:'Turns', par:'Par',
    undo:'Undo', hint:'Hint', resume:'Resume', again:'Play again', paused:'Paused', win:'Banner complete!', timeout:'Time’s up!',
    scoring:'Earn 100 points per panel and up to 50 extra. Each hint or turn above par costs 10 bonus points.',
    keys:'Arrow keys to select · Space to turn · Z to undo · H for a hint · M for sound · R to restart',
    stitched:'Panels stitched', pin:'Tap the glowing pin', back:'Undo a turn', clear:'Stitched!', help:'Tap a pin to turn four patches.', match:'Match the pattern.', board:'Quilt. Use the arrow keys to select a pin and Space to turn.',
  },
  ru: {
    format:'2 минуты  ·  12 узоров', instruction:'Нажмите на кнопку, чтобы повернуть четыре лоскута по часовой стрелке. Повторите узор за минимум ходов.',
    start:'Начать шить', best:'Рекорд', language:'Язык', mute:'Выключить звук', unmute:'Включить звук',
    score:'Очки', restart:'Заново', pause:'Пауза', target:'Образец', panel:'Узор', turns:'Ходы', par:'Цель',
    undo:'Отмена', hint:'Подсказка', resume:'Продолжить', again:'Ещё раз', paused:'Пауза', win:'Гирлянда готова!', timeout:'Время вышло!',
    scoring:'За узор вы получите 100 очков и до 50 бонусных. Каждая подсказка и лишний ход снимают 10 бонусных очков.',
    keys:'Стрелки — выбор · Пробел — поворот · Z — отмена · H — подсказка · M — звук · R — заново',
    stitched:'Узоров сшито', pin:'Нажмите на сияющую кнопку', back:'Отмените ход', clear:'Готово!', help:'Кнопка вращает четыре лоскута.', match:'Повторите узор.', board:'Полотно. Выберите кнопку стрелками и нажмите пробел для поворота.',
  }
}
const t = key => copy[lang][key]
function label(element, text) {
  element.setAttribute('aria-label', text)
  element.title = text
}
function updateSound(){
  const m = isMuted()
  $('sound').innerHTML = icon(m ? 'mute' : 'sound')
  $('sound').setAttribute('aria-pressed', String(m))
  label($('sound'),t(m ? 'unmute' : 'mute'))
}
function translate(){
  document.documentElement.lang = lang
  all('[data-t]').forEach(node => { node.textContent=t(node.dataset.t) })
  all('[data-label]').forEach(node => label(node,t(node.dataset.label)))
  all('[data-lang]').forEach(node => node.setAttribute('aria-pressed', String(node.dataset.lang===lang)))
  $('board').setAttribute('aria-label',t('board'))
  updateSound()
}

const textures = Array.from({length:6},(_,i)=>{
  const canvas = document.createElement('canvas')
  canvas.width=canvas.height=300
  const ctx=canvas.getContext('2d')
  if(i===5) drawPin(ctx,300)
  else drawPatch(ctx,i,300)
  return canvas
})
function drawGrid(c, data, x, y, width){
  const cell=width/Math.sqrt(data.length)
  data.forEach((fabric,i)=>c.drawImage(textures[fabric],x+(i%Math.sqrt(data.length))*cell,y+Math.floor(i/Math.sqrt(data.length))*cell,cell,cell))
}
function banner(canvas,s){
  const c=canvas.getContext('2d')
  c.clearRect(0,0,canvas.width,canvas.height)
  c.strokeStyle='#694735'; c.lineWidth=7
  c.beginPath(); c.moveTo(5,9); c.lineTo(canvas.width-5,9); c.stroke()
  const step = canvas.width/s.total
  for(let i=0;i<s.total;i++){
    const x=i*step+9
    if(i<s.completed.length){
      drawGrid(c,s.completed[i].target,x,12,step-18)
    }else{
      c.strokeStyle='#96643880'; c.lineWidth=4
      c.fillStyle='#fffbec96'
      c.beginPath(); c.roundRect(x,15,step-18,step-18,7)
      c.fill(); c.setLineDash([12,7]); c.stroke(); c.setLineDash([])
    }
    c.fillStyle='#ae7040'
    c.fillRect(x+step/2-16,0,14,25)
  }
}
function sampler(){
  const c=$('sample').getContext('2d')
  const data=[0,1,2,3,4,0,2,1,3]
  const pivots=[[1,1],[2,1],[2,2],[1,2]]
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  let next=performance.now()+1650, i=0
  function frame(now){
    if(document.body.dataset.mode!=='title') return
    const [x,y]=pivots[i]
    const spin=Math.min(1,Math.max(0,(now-next)/550))
    const indices=[(y-1)*3+x-1,(y-1)*3+x,y*3+x,y*3+x-1]
    c.clearRect(0,0,900,900)
    data.forEach((v,j)=>{
      if(indices.includes(j)) return
      c.drawImage(textures[v],j%3*300,Math.floor(j/3)*300)
    })
    c.save()
    c.translate(x*300,y*300)
    // Orbit the pin while keeping the symbols upright, just like the live board.
    const angle=spin*spin*(3-2*spin)*Math.PI/2
    const lift=Math.sin(spin*Math.PI)
    const step=300*(1-lift*.1)
    const side=300*(1-lift*.31)
    c.rotate(angle)
    indices.forEach(j=>{
      c.save()
      c.translate((j%3-x+.5)*step,(Math.floor(j/3)-y+.5)*step)
      c.rotate(-angle)
      c.drawImage(textures[data[j]],-side/2,-side/2,side,side)
      c.restore()
    })
    c.restore()
    pivots.forEach(([px,py],j)=>{
      const r=j===i ? 63+8*Math.sin(spin*Math.PI) : 63
      c.drawImage(textures[5],px*300-r,py*300-r,r*2,r*2)
    })
    if(spin===1){
      const values=indices.map(k=>data[k])
      indices.forEach((k,j)=>{data[k]=values[(j+3)%4]})
      i=(i+1)%4; next=now+1550
    }
    if(!reduced){
      if(now<next) setTimeout(()=>requestAnimationFrame(frame),next-now)
      else requestAnimationFrame(frame)
    }
  }
  frame(0)
}

let prev={}
function render(s){
  const live=s.mode==='play'
  const ending=['win','timeout'].includes(s.mode)
  if(s.mode!==prev.mode){
    document.body.dataset.mode=s.mode
    $('title').hidden=s.mode!=='title'
    $('run').hidden=!live
    $('result').hidden=!ending && s.mode!=='paused'
    $('language').hidden=live
    if(live) document.querySelector('header').append($('sound'))
    else $('tools').append($('sound'))
    $('summary').hidden=!ending
    $('pauseInfo').hidden=s.mode!=='paused'
    languageMenu(false)
  }
  if(s.best!==prev.best) all('.best').forEach(node=>{node.textContent=s.best})
  if(live){
    const sec=Math.ceil(s.ms/1000)
    write('time',Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0'))
    $('clock').classList.toggle('urgent',sec<=15)
    for(const key of ['score','total','turns','par']) write(key,s[key])
    write('number',s.panel)
    $('undo').disabled=!s.canUndo
    $('undo').classList.toggle('glow',s.hint==='Undo a turn')
    $('hint').disabled=s.busy || !!s.hint
    const solved=s.completed.length===s.panel
    write('message',t(solved?'clear':s.hint==='Undo a turn'?'back':s.hint?'pin':s.panel===1?'help':'match'))
    $('reward').hidden=!solved
    if(s.score>prev.score) write('reward','+'+(s.score-prev.score))
    if(prev.panel!==s.panel || s.mode!==prev.mode){
      const c=$('target').getContext('2d')
      c.clearRect(0,0,480,480)
      drawGrid(c,s.target,0,0,480)
    }
    if(s.completed.length!==prev.completed?.length || s.mode!==prev.mode) banner($('banner'),s)
  }else if(s.mode!=='title'){
    write('headline',t(s.mode))
    if(ending){
      write('count',t('stitched')+' · '+s.completed.length+' / '+s.total)
      write('finalScore',t('score')+' '+s.score)
      banner($('finished'),s)
    }
  }
  prev=s
}
function languageMenu(open){
  $('lang-list').hidden=!open
  $('locale').setAttribute('aria-expanded',String(open))
}
$('desk').innerHTML=desk()
all('[data-icon]').forEach(node=>{node.innerHTML=icon(node.dataset.icon)})
write('version','v'+__GAME_VERSION__)
initAudio()
translate()
const controller=boot()
eventBus.on(Events.UI_CHANGE,render)
render(controller.state())
sampler()
window.render_game_to_text=()=>JSON.stringify(controller.state())
window.advanceTime=ms=>controller.advance(ms)

const restart=()=>controller.start()
const mute=()=>{ toggleSound(); updateSound() }
const actions={
  start:restart, restart, again:restart, undo:()=>controller.undo(), hint:()=>controller.hint(),
  pause:()=>controller.pause(),resume:()=>controller.pause(),sound:mute,
  locale:()=>languageMenu($('lang-list').hidden)
}
for(const [id,action] of Object.entries(actions)) $(id).onclick=()=>{ $(id).blur(); action() }
all('[data-lang]').forEach(node=>{
  node.onclick=()=>{
    lang=node.dataset.lang
    try { localStorage.setItem(preference,lang) } catch {}
    languageMenu(false)
    translate()
    render(controller.state())
  }
})
document.addEventListener('pointerdown',e=>{ if(!e.target.closest('#language')) languageMenu(false) })
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.repeat) return
  const key=e.key.toLowerCase(), mode=controller.state().mode
  if(!$('lang-list').hidden && key==='escape'){
    languageMenu(false)
    $('locale').focus()
    e.preventDefault()
  } else if(key==='r' || key==='к'){
    e.preventDefault(); restart()
  } else if(key==='m' || key==='ь'){
    e.preventDefault(); mute()
  } else if(['enter',' '].includes(key) && mode!=='play' && !e.target.closest?.('button')){
    e.preventDefault()
    if(mode==='paused') controller.pause()
    else restart()
  }
},true)
