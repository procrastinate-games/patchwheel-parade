# Implementation

Game Creator Phaser 2D scaffold, JavaScript ES modules, Vite and Phaser 3.90. Node 24 installs from package-lock.json. The production build inlines fonts, music, styles and game logic so a single downloaded HTML file also works from file URLs. The publisher separately receives the cover and game metadata in dist/.

GameState is the sole authority for timing, score, history and panel transitions. The Phaser scene draws the board, while semantic HTML controls and status text support responsive typography and localization. UI and sound subscribe to EventBus. No parent-window navigation, network calls to backends, analytics, monetization or remote asset servers are needed. Storage keys begin with pg:patchwheel-parade:. The best, muted and locale values are independent. If the browser denies storage access the current game remains playable.

Targets are strings of fabric IDs. The level loader scrambles each using the inverse of its stored solution. The solver searches from both ends, using clockwise moves forward and counterclockwise moves back. The tests replay each stored path and verify that no path shorter than par reaches the target. During a run the hint search has a seven-turn horizon. A player farther from the target is prompted to undo.

Browser QA uses Playwright Core with installed Chrome or Chromium and the browser automation hooks window.render_game_to_text() and window.advanceTime(ms). See README.md for commands. Keep programmatic state independent of locale.
