[![LICENSE](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

English | [简体中文](./README.zh-CN.md)

<h1 align="center">Tower Building Game</h1>
<p align="center"><img src="https://o2qq673j2.qnssl.com/tower-loading.gif"/></p>

> a tower building game based on ES6 and Canvas (Tower Bloxx Deluxe Skyscraper)

## Open Web Arcade edition

This branch (`openwebarcade`) is a restoration of [iamkun/tower_game](https://github.com/iamkun/tower_game), the HTML5 canvas tower building game first published by iamkun in March 2018 (MIT License, Copyright (c) 2018 BMQB, Inc). It is prepared for self-hosting on [Open Web Arcade](https://openwebarcade.com), where games run in a sandboxed iframe with no access to outside servers.

Restored 2026-12-08 by Marat Arguinbaev ([marginsystems](https://github.com/marginsystems)). What changed:

- **Everything is self-hosted.** The Google Analytics tag, the WeChat bridge and the share/invite screen are gone, and so is Zepto. The page makes no external requests.
- **Licence clean-up.** The `wenxue` web font was a subset of a commercial WenYue (wytype.com) typeface, so it was removed and replaced with [Fredoka](https://github.com/hafontia/Fredoka-One) Bold (SIL Open Font License 1.1, see `assets/fonts/OFL.txt`). The background music and sound effects had no clear licence (the music is tagged as a third-party track), so all audio is now synthesised in code with the Web Audio API (`src/sound.js`).
- **English UI.** The Chinese title art is replaced by an English "Tower Building" title in the game's own gold-and-white style.
- **Controls.** Click, tap, Space, Enter or Down arrow drops a block. P or Esc pauses, M mutes (remembered between visits), R restarts. Space and the arrow keys no longer scroll the page. Pointer events replace cooljs's touch-or-mouse input, so mouse clicks also work on touch-capable laptops.
- **Restart in place.** Replay used to reload the page with a query string; now it resets the game state directly.
- **Full-viewport widescreen on desktop, native portrait on mobile.** On portrait/mobile screens the game keeps its original portrait playfield edge to edge; on desktop/landscape screens the canvas expands seamlessly to full widescreen with procedurally extended city skyline, park horizon, ground plaza, clouds, and high-altitude stars while anchoring block size, crane swing, and tower sway to the exact 2:3 central play column so physics stay identical across devices.
- **Landing juice & local best score.** Added floating `+25` / `PERFECT ×N!` callouts, dust puffs, golden sparkle bursts, streak HUD indicator, gentle tip-off micro-shake, and a local `Best` / `New Best!` badge on the Game Over panel.
- **Frame-rate fixes.** Gravity no longer depends on the frame rate measured at the moment of the drop, and the tower's sway is scaled to 60 fps, so high-refresh screens no longer slow the drop or speed up the sway. Resuming from pause no longer produces a frame with a timestamp in the past.
- **Scores.** When a run ends with a score above zero, the game reports it to Open Web Arcade through `window.OWA?.score?.(score, { unit: "pts" })`. The call does nothing elsewhere.
- **Build.** The webpack 4 + Babel build no longer runs on current Node, so it was replaced with esbuild. `npm run build` writes the complete static site to `dist/`, and `npm start` serves it at `http://localhost:8082`.

Game options (`hookSpeed`, `successScore` and so on) now live in the `option` object in `src/shell.js`. Original artwork and code: iamkun / BMQB, Inc. See `CREDITS.txt`.

## Demo
<p align="center"><img src="https://user-images.githubusercontent.com/17680888/47480922-93a20c00-d864-11e8-8f7c-6d1d60184730.gif"/></p>
<h2 align="center"><a href="https://iamkun.github.io/tower_game">Link to online Demo (Demo Link)</a></h2>
<h4 align="center">Mobile Devices can scan following QR code:</h4>
<p align="center">
  <img src="https://user-images.githubusercontent.com/17680888/47480646-abc55b80-d863-11e8-9337-4ea768ebe55d.png" />
</p>

## Game Rule

The following are the default game rules:

- The player starts with 3 hp, indicated by the hearts in the top right corner of the screen. Every time a Tower block falls the player loses 1 hp, and the game ends when hp is depleted.

- The player earns 25 points for every succesful stacked block (Success). If a block is stacked pefectly (Perfect) on top of the previous one, then the player is
rewarded with 50 points instead. Consecutive Perfects awards additional 25 points.

**Note: Each Success or Perfect constitutes a floor**

  For example, the first Perfect awards 50 points. The second consecutive Perfect awards 75 points.
 The third consecutive Perfect awards 100 points.  etc.

<p align="center">
  <img width="550" src="https://user-images.githubusercontent.com/17680888/47473105-d9021180-d843-11e8-8c19-b6b78d86cbdf.png" />
</p>

## Customizing the game rules

```
git clone https://github.com/iamkun/tower_game.git
cd tower_game
npm install
npm start
```
Open `http://localhost:8082` in a web browser.

- To customize images, replace the corresponding file under the `assets` directory. Sounds and music are generated in `src/sound.js`.
- To customize game rules modify the `option` object in `src/shell.js`.

## Option

Use the following table of `option` constants to complete customization of game rules.

**Note: all constants are optionally included**

| Option | Type | Description |
|---------|--------|-------------|
| width          | number | Width of game interface |
| height         | number | Height of game interface |
| canvasId       | string | DOM ID in Canvas |
| soundOn        | boolean | If sound is on |
| successScore   | number | Points awarded for success |
| perfectScore   | number | Additional points awarded for perfect |
| <a href="#hookspeed">hookSpeed</a> | function | Speed of hook's movement |
| <a href="#hookangle">hookAngle</a> | function | Angle of hook |
| <a href="#landblockspeed">landBlockSpeed</a> | function | Speed of block sway |
| <a href="#setgamescore">setGameScore</a> | function | hook for current score |
| <a href="#setgamesuccess">setGameSuccess</a> | function | hook for number of current succesful game |
| <a href="#setgamefailed">setGameFailed</a> | function | hook for number of current failed game |

#### hookSpeed

This function takes in two parameters, currentFloor and currentScore, and returns a speed value.
```
function(currentFloor, currentScore) {
  return number
}
```

#### hookAngle

This function takes in two parameters, currentFloor and currentScore, and returns a angle value.
```
function(currentFloor, currentScore) {
  return number
}
```

#### landBlockSpeed

This function takes in two parameters, currentFloor and currentScore, and returns a speed value.
```
function(currentFloor, currentScore) {
  return number
}
```

#### setGameScore

This function takes in one parameter, score, and sets currentScore to score.
```
function(score) {
  // your logic
}
```

#### setGameSuccess

This function takes in one parameter, score, and sets GameSuccess to successCount.
```
function(successCount) {
  // your logic
}
```

#### setGameFailed

This function takes in one parameter, score, and sets GameFailed to failedCount.
```
function(failedCount) {
  // your logic
}
```

## License

MIT license.
