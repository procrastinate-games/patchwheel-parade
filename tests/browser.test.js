import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { mkdir, readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { findChrome } from '../scripts/cdp.mjs'
import { levels, rotate } from '../src/core/patterns.js'

const build = new URL('../dist/index.html', import.meta.url)
const artifacts = new URL('../output/', import.meta.url)

// Two ephemeral loopback ports exercise the cross-origin iframe boundary.
async function serve(t, content) {
  const server = createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
    res.end(content)
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  return 'http://127.0.0.1:' + server.address().port + '/'
}

async function setup(t, touch, locale = 'en-US') {
  await mkdir(artifacts, { recursive: true })
  const src = await serve(t, await readFile(build))
  const url = touch ? src : await serve(t, `<!doctype html>
    <body style="margin:0;display:grid;place-items:center;height:100vh">
    <iframe name="game" src="${src}" style="width:960px;height:540px;border:0"></iframe>`)
  const browser = await chromium.launch({
    executablePath: findChrome(),
  })
  t.after(() => browser.close())
  const page = await browser.newPage({
    locale,
    viewport: touch ? { width: 360, height: 640 } : { width: 1100, height: 680 },
    isMobile: touch, hasTouch: touch, deviceScaleFactor: touch ? 2 : 1,
  })
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', err => errors.push(err.stack))
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
  page.on('request', req => {
    if (!/^(data:|blob:)/.test(req.url()) && ![src, url].includes(req.url()))
      errors.push('Unexpected request: ' + req.url().slice(0, 100))
  })
  // Observe actual Web Audio playback, including muted/restarted sessions.
  await page.addInitScript(() => {
    window.audioQA = { loops: 0, taps: 0 }
    const play = AudioBufferSourceNode.prototype.start
    const stop = AudioBufferSourceNode.prototype.stop
    const tone = OscillatorNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      play.apply(this, args)
      if (this.loop) window.audioQA.loops++
    }
    AudioBufferSourceNode.prototype.stop = function (...args) {
      stop.apply(this, args)
      if (this.loop) window.audioQA.loops--
    }
    OscillatorNode.prototype.start = function (...args) {
      tone.apply(this, args)
      window.audioQA.taps++
    }
  })
  await page.goto(url)
  const frame = () => touch ? page.mainFrame() : page.frame('game')
  const state = () => frame().evaluate(() => JSON.parse(window.render_game_to_text()))
  const press = key => page.keyboard.press(key)
  const act = selector => touch ? frame().tap(selector) : frame().click(selector)
  const shot = async name => {
    const path = new URL((touch ? 'mobile-' : 'desktop-') + name + '.png', artifacts).pathname
    await page.waitForTimeout(330)
    await (touch ? page : page.locator('iframe')).screenshot({ path, scale: 'css' })
  }
  async function waitFor(expected) {
    try {
      await frame().waitForFunction(wanted => {
        if (!window.render_game_to_text) return false
        const current = JSON.parse(window.render_game_to_text())
        return Object.keys(wanted).every(k => current[k] === wanted[k])
      }, expected)
    } catch (e) {
      await shot('failure')
      const actual = await state().catch(() => null)
      throw new Error(JSON.stringify({ expected, actual, errors }), { cause: e })
    }
    return state()
  }
  async function boot() {
    const title = await waitFor({ mode: 'title', score: 0 })
    assert.equal(title.ms, 120000)
    assert.equal(title.total, levels.length)
    await frame().evaluate(() => document.fonts.ready.then(() => true))
    return title
  }
  async function pin(index, size) {
    // Playwright provides the canvas position in parent-frame coordinates.
    const { x, y, width, height } = await frame().locator('#board canvas').boundingBox()
    // Keep distinct seam centers at least a touch target apart, even in landscape.
    assert.ok(width / size >= 44 && Math.abs(width - height) < 2)
    if (page.viewportSize().height >= 540) assert.ok(width >= 240)
    const px = x + (index % (size - 1) + 1) * width / size
    const py = y + (Math.floor(index / (size - 1)) + 1) * height / size
    if (touch) await page.touchscreen.tap(px, py)
    else await page.mouse.click(px, py)
  }
  async function layout(selectors) {
    const clipped = await frame().evaluate(list => list.filter(selector => {
      const element = document.querySelector(selector)
      const rect = element?.getBoundingClientRect()
      return !rect || !rect.width || !rect.height || rect.left < -1 || rect.top < -1
        || rect.right > innerWidth + 1 || rect.bottom > innerHeight + 1
    }), selectors)
    assert.deepEqual(clipped, [], 'Missing or clipped controls: ' + clipped.join(', '))
  }
  return { page, frame, state, press, act, shot, waitFor, boot, pin, layout, errors }
}

async function verify(t, touch) {
  const { page, frame, state, press, act, shot, waitFor, boot, pin, layout, errors } = await setup(t, touch)
  const audio = count => frame().waitForFunction(n => window.audioQA.loops === n, count)
  const locale = lang => frame().waitForFunction(l => document.documentElement.lang === l, lang)
  const muted = () => frame().getAttribute('#sound', 'aria-pressed')
  const board = ['#board canvas', '#target', '#banner', '#undo', '#hint', '#pause', '#sound', '#restart']
  await boot()
  await globe(frame())
  await layout(['#start', '#locale', '#sound'])
  await shot('title')
  await act('#locale')
  await act('[data-lang=ru]')
  await locale('ru')
  assert.match(await frame().innerText('#start'), /[а-яё]/iu)
  await act('#sound')
  assert.equal(await muted(), 'true')
  await page.reload()
  await boot()
  await locale('ru')
  assert.equal(await muted(), 'true')
  await act('#locale')
  await act('[data-lang=en]')
  await locale('en')
  await act('#start')
  const first = await waitFor({ mode: 'play', panel: 1, busy: false })
  assert.ok(first.ms > 117000)
  assert.deepEqual(first.grid, levels[0].start)
  await layout(board)
  await shot('play')
  await audio(0)
  if (touch) await act('#sound')
  else await press('m')
  await audio(1)
  assert.equal(await muted(), 'false')
  if (touch) await act('#pause')
  else await press('Escape')
  const paused = await waitFor({ mode: 'paused' })
  await audio(0)
  await frame().evaluate(() => window.advanceTime(10000))
  assert.equal((await state()).ms, paused.ms)
  if (touch) await act('#resume')
  else await press('Escape')
  await waitFor({ mode: 'play', busy: false })
  await audio(1)
  if (touch) await pin(1, 3)
  else {
    await press('ArrowRight')
    await waitFor({ cursor: 1 })
    await press('Space')
  }
  const moved = await waitFor({ turns: 1, canUndo: true, busy: false })
  assert.deepEqual(moved.grid, rotate(first.grid, 1))
  assert.equal(moved.score, 0)
  if (touch) await act('#undo')
  else await press('z')
  const undone = await waitFor({ turns: 0, canUndo: false, busy: false })
  assert.deepEqual(undone.grid, first.grid)
  if (touch) await act('#hint')
  else await press('h')
  const hint = await waitFor({ cursor: 0 })
  assert.ok(hint.hint)
  if (touch) await pin(0, 3)
  else await press('Enter')
  const stitched = await waitFor({ panel: 2, busy: false })
  assert.deepEqual(stitched.completed, [{ size: 3, target: levels[0].target }])
  assert.equal(stitched.score, 140)
  assert.ok(await frame().evaluate(() => window.audioQA.taps >= 8))
  await frame().evaluate(() => window.advanceTime(120000))
  await waitFor({ mode: 'timeout', ms: 0, score: 140 })
  await audio(0)
  await layout(['#again'])
  await shot('timeout')
  await act('#again')
  const fresh = await waitFor({ mode: 'play', score: 0, panel: 1, turns: 0, busy: false })
  assert.deepEqual(fresh.completed, [])
  assert.equal(fresh.best, 140)
  await audio(1)
  // Play a full round solely through native mouse/touch events on the canvas.
  for (const [i, level] of levels.entries()) {
    const current = await waitFor({ panel: i + 1, busy: false, score: i * 150 })
    assert.deepEqual(current.grid, level.start)
    assert.deepEqual(current.target, level.target)
    assert.equal(current.par, level.solution.length)
    if (level.size !== levels[i-1]?.size) await layout(board)
    if (level.size === 4 && levels[i-1]?.size === 3) await shot('large')
    for (const [turn, seam] of level.solution.entries()) {
      await pin(seam, level.size)
      if (turn + 1 < level.solution.length)
        await waitFor({ panel: i + 1, turns: turn + 1, busy: false })
    }
  }
  const score = levels.length * 150
  const won = await waitFor({ mode: 'win', score, best: score })
  assert.deepEqual(won.completed, levels.map(({ size, target }) => ({ size, target })))
  assert.ok(won.ms > 0)
  await audio(0)
  await layout(['#again'])
  await shot('win')
  t.diagnostic(`${levels.length} panels • ${levels.reduce((n, l) => n + l.par, 0)} moves • ${score} points • ${won.ms} ms left`)
  if (touch) await act('#again')
  else await press('r')
  await waitFor({ mode: 'play', score: 0, panel: 1, turns: 0 })
  await pin(1, 3)
  await waitFor({ turns: 1, busy: false })
  await act('#restart')
  await waitFor({ mode: 'play', score: 0, panel: 1, turns: 0 })
  await audio(1)
  await page.reload()
  assert.equal((await boot()).best, score)
  assert.deepEqual(errors, [])
}

test('standalone HTML • 360×640 touch • all panels', t => verify(t, true))
test('cross-origin iframe • 960×540 mouse and keyboard • all panels', t => verify(t, false))

async function globe(frame) {
  const button = frame.locator('#locale')
  const box = await button.boundingBox()
  assert.ok(box?.width >= 44 && box?.height >= 44, 'Language picker needs a 44px hit area')
  assert.ok(await button.getAttribute('aria-label'))
}

test('manual locale, keyboard start, resume, rotation and restart', async t => {
  const { page, frame, boot, act, press, shot, waitFor, layout, pin, errors } = await setup(t, true, 'ru-RU')
  await boot()
  assert.equal(await frame().getAttribute('html', 'lang'), 'en')
  await press('Enter')
  await waitFor({ mode: 'play', panel: 1, turns: 0 })
  await press('Escape')
  await waitFor({ mode: 'paused' })
  await globe(frame())
  await act('#locale')
  await act('[data-lang=ru]')
  await layout(['#headline', '#resume', '#locale', '#sound'])
  await shot('pause-ru')
  await press('Enter')
  await waitFor({ mode: 'play' })
  await page.setViewportSize({ width: 640, height: 360 })
  await shot('landscape-ru')
  await layout(['#target','#board canvas','#hint','#undo','#sound','#pause','#restart'])
  await pin(0, 3)
  await waitFor({ mode: 'play', panel: 2, score: 150, busy: false })
  await page.setViewportSize({ width: 360, height: 640 })
  await press('r')
  await waitFor({ mode: 'play', panel: 1, score: 0 })
  assert.equal(await frame().getAttribute('html', 'lang'), 'ru')
  assert.match(await frame().innerText('#hint'), /[а-яё]/iu)
  await shot('play-ru')
  await page.reload()
  await boot()
  assert.equal(await frame().getAttribute('html', 'lang'), 'ru')
  assert.deepEqual(errors, [])
})

test('short landscape iframe keeps header controls and banner inside the frame', async t => {
  const { page, frame, boot, act, waitFor, shot, errors } = await setup(t, false)
  await boot()
  const iframe = page.locator('iframe')
  await iframe.evaluate(node => Object.assign(node.style, {width:'640px',height:'300px'}))
  for (const lang of ['ru', 'en']) {
    await act('#locale')
    await act('[data-lang=' + lang + ']')
    await act(lang === 'ru' ? '#start' : '#resume')
    await waitFor({mode:'play'})
    await page.mouse.move(0, 0)
    await shot('short-' + lang)
    for (const height of [300, 320, 360]) {
      await iframe.evaluate((node,h) => {node.style.height = h + 'px'}, height)
      await frame().waitForFunction(h => innerWidth === 640 && innerHeight === h, height)
      const bounds = await frame().evaluate(() => {
        const controls = [...document.querySelectorAll('header button')]
        return {
          top: Math.min(...controls.map(node => node.getBoundingClientRect().top)),
          buttonHeight: Math.min(...controls.map(node => node.getBoundingClientRect().height)),
          bottom: innerHeight - document.querySelector('#banner').getBoundingClientRect().bottom,
        }
      })
      t.diagnostic(lang + ' 640×' + height + ' ' + JSON.stringify(bounds))
      assert.ok(bounds.top >= 2, 'Header needs space for button hover')
      assert.ok(bounds.bottom >= 0, 'Banner should be fully visible')
      assert.ok(bounds.buttonHeight >= 44, 'Keep full touch targets')
    }
    await iframe.evaluate(node => {node.style.height = '300px'})
    await act('#pause')
    await waitFor({mode:'paused'})
  }
  assert.deepEqual(errors, [])
})
