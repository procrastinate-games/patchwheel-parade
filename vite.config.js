import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { readFileSync } from 'node:fs'

const version = JSON.parse(readFileSync(new URL('./package.json', import.meta.url))).version
const notice = readFileSync(new URL('./public/NOTICE.txt', import.meta.url), 'utf8')
const metadata = {
  version: process.env.VITE_GAME_VERSION || version,
  commit: process.env.VITE_GAME_COMMIT || '',
  date: process.env.VITE_BUILD_DATE || ''
}
const offlineCredits = {
  name: 'offline-credits',
  transformIndexHtml(html) {
    // Keep attributions with the playable file, even when copied without dist/.
    return {
      html,
      tags: [
        {tag: 'meta', attrs: {name: 'game-build', content: JSON.stringify(metadata)}, injectTo: 'head'},
        {tag: 'script', attrs: {type: 'text/plain', id: 'licenses'}, children: notice, injectTo: 'body'}
      ]
    }
  }
}

export default defineConfig({
  base: './',
  server: { port: 3000 },
  plugins: [viteSingleFile(), offlineCredits],
  define: { __GAME_VERSION__: JSON.stringify(metadata.version) },
  build: { target: 'es2020' }
})
