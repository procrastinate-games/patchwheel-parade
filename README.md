# Patchwheel Parade

A two-minute quilting puzzle for [Games to Procrastinate To](https://procrastinate.games/).

## Play

Open dist/index.html after building or open the packaged HTML directly in a modern browser. Press Start and match the miniature pattern. Each pin rotates the four surrounding squares clockwise. A finished panel stitches itself onto your banner. Finish all twelve before time runs out.

Use touch or mouse, or select a pin with the arrow keys and press Space or Enter. Z undoes the last turn, H requests a hint, Escape pauses, M toggles audio and R restarts. The globe switches between English and Russian. Language, mute preference and personal best are stored on this device when browser storage is available.

A panel earns 100 points plus up to 50 more. Each extra turn beyond the minimum and each hint costs 10 bonus points. Undo removes a turn from the count. The highest possible score is 1,800.

## Build and test

Use Node.js 24 and npm with an installed Chrome or Chromium browser. On systems without /usr/bin/chromium, set BOOP_CHROME to the browser executable.

```sh
npm ci
npm test
npm run build
npm run dev
```

Run `npm run verify:levels` for an independent exhaustive check of every minimum turn count. The test command runs the unit suite, builds the single-page game and exercises it in Chromium. To run one stage, use npm run test:unit or, after building, npm run test:browser. Browser captures go to output/. The build has no runtime dependency on the development server. To test hosting, serve dist/ as static files, for example with npm run preview. No build step publishes the game.

## Project

VITE_GAME_VERSION overrides the local package version. Local builds use the version in package.json.

All patchwork, interface illustrations and effects were made for this game. The instrumental loop was generated for Patchwheel Parade using Sound. The engine is Phaser and the bundled fonts are Fraunces and Nunito. See public/NOTICE.txt for license details.

[Play Patchwheel Parade](https://patchwheel-parade.procrastinate.games/)
