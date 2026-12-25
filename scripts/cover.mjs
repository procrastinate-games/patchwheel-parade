import { chromium } from 'playwright-core'
import { writeFile } from 'node:fs/promises'
import { findChrome } from './cdp.mjs'

// Render the same game illustration without the controls for the portal card.
// Start "npm run dev" first. No remote assets or manual edits are involved.
const browser = await chromium.launch({executablePath: findChrome()})
try {
  const page = await browser.newPage({ viewport: {width:960,height:600}, reducedMotion:'reduce' })
  await page.goto(process.env.GAME_URL || 'http://127.0.0.1:3000/')
  await page.waitForFunction(()=>window.render_game_to_text !== undefined)
  await page.addStyleTag({content:`
    #tools, #version, #intro > :not(h1) {display:none!important}
    #intro {width:450px; transform:translate(5px,-20px)}
    #intro h1 {font-size:80px; transform:rotate(-7deg); margin:0}
    #sampler {width:412px; transform:rotate(8deg)}
    #title {gap:34px}
    #desk .notion {display:block; width:45px}
    #desk .notion:nth-of-type(3){top:12%!important;right:53%!important}
    #desk .notion:nth-of-type(4){top:70%!important;right:60%!important}
    #desk .notion:nth-of-type(5){top:17%!important;left:40%!important}
    #desk .snips{right:-2%;top:-2%}
    #desk .spool{width:430px;left:0;bottom:-4%}
  `})
  await page.evaluate(()=>document.fonts.ready)
  const cdp = await page.context().newCDPSession(page)
  const {data} = await cdp.send('Page.captureScreenshot',{format:'webp',quality:94})
  await writeFile('public/cover.webp',Buffer.from(data,'base64'))
} finally {
  await browser.close()
}
