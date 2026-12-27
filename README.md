# MikeroSoft Games

The home page for all MikeroSoft games: a 3D carousel you can swipe, drag, scroll, or step through with the arrow keys. Pick a game and press Play.

Live: https://mikerosoftgames.pages.dev/

## Adding a game
Edit `public/games.js`. Each entry has an `id`, `title`, `tagline`, `genre` chips, `url`, `video` (a short muted gameplay loop in `public/video/`, 480x800 H.264 MP4, about 10 seconds), `image` (the clip's first frame in `public/img/`, shown before it plays), an `accent` colour, and `status` (`live` or `soon`).

Only the centre card plays its clip; the others show their still. Clips stay paused for visitors who ask for reduced motion.

To make a clip from a screen recording:

```sh
ffmpeg -ss START -to END -i recording.webm -an -vf "fps=30,scale=480:800,format=yuv420p" -c:v libx264 -crf 27 -movflags +faststart public/video/<id>.mp4
ffmpeg -i public/video/<id>.mp4 -frames:v 1 public/img/<id>.webp
```

## Home-screen app
Added to a phone's home screen, the launcher opens games full screen inside itself (in a frame) instead of handing off to the browser, so there are no browser toolbars. A game's return icon closes the frame. Games without one get a small home button in the bottom-left corner: set `exitLink: true` in `games.js` once a game has its own icon.

A game without `exitLink: true` (a guest game on someone else's site, such as Last Chair or Ramp to Ramp) opens in that frame in ordinary browsers too, so it always has the home button. The browser's Back button also closes it. The game's site must allow framing. If the button gets in the way at the bottom left, set `homeTop` to a number of pixels to put it at the top left instead. If it then covers something when the phone is sideways, set `homeLeftWide` to move it that many pixels from the left in landscape only.

Sound on iPhone: the silent switch mutes web audio unless the page plays as media, and a game in the frame can't change that itself. When Play is tapped, the launcher sets `navigator.audioSession.type = "playback"` and loops a silent clip while the game is open, so games are heard. Games should still start their own audio from a tap.

## Saves inside the launcher
iPhones don't keep a framed game's storage between launches of the home-screen app, so a game played there would forget its progress. The launcher keeps a copy for it. The game posts `{ type: "mikerosoft:save", game: "<id>", data: "<string>" }` to `https://mikerosoftgames.pages.dev` after each change, and `{ type: "mikerosoft:load", game: "<id>" }` at start-up; the launcher answers with `{ type: "mikerosoft:data", game, data }` (`data` is null if there is no save). Only the open game, from its own origin, is answered. The game should keep using whichever copy is newer.

The easy way: copy `mikerosoft-save.js` from any MikeroSoft game into the new game and load it first in `<head>`, as a plain script: `<script src="mikerosoft-save.js" data-game="<id>"></script>`. It mirrors the game's whole localStorage to the launcher and, when the launcher's copy is newer, restores it and reloads the page once. ArrowJong, BikeSanity, DiceMarvel, Tower Catch, SuperWordCrush, SwipeBall, RetroMania, Backroad Bandits, ATV Racer, Sasquatch Simulator and Golf Cart Racing use it; Fifteen-Two Fever has its own copy too. Lady Elaine's 7s has the same protocol built in.

## Tilt games
iPhone Safari only lets the top-level page ask for motion-sensor permission, so a game running in the launcher's frame can't ask for it. Set `tilt: true` on a game in `games.js`, and the launcher asks when Play is tapped. It then forwards each reading to the game frame as a message: `{ type: "mikerosoft:orientation", beta, gamma }`. The game should listen for `message` events from `https://mikerosoftgames.pages.dev` and treat that data like a `deviceorientation` event. The frame also allows `accelerometer` and `gyroscope`, so on Android a game can read the sensors directly.

## Coming back from a game
Every game shows the same return icon in its bottom-left corner on every screen, including during play: `public/mikerosoft-home.svg`, the MikeroSoft icon with a back-arrow badge. Copy that file into a new game, add this once at the end of `<body>`, and leave room for it beside any bottom-left controls:

```html
<a class="ms-home" href="https://mikerosoftgames.pages.dev/#<id>" aria-label="Return to MikeroSoft Games" title="Return to MikeroSoft Games"><img src="mikerosoft-home.svg" alt=""></a>
```

```css
.ms-home { position: fixed; left: calc(12px + env(safe-area-inset-left, 0px)); bottom: calc(12px + env(safe-area-inset-bottom, 0px)); z-index: 20; display: block; width: 52px; height: 52px; filter: drop-shadow(0 4px 10px rgba(0,0,0,.45)); }
.ms-home img { display: block; width: 100%; height: 100%; }
```

Link a game's return icon to `https://mikerosoftgames.pages.dev/#<id>` (for example `#arrowjong`) and the carousel opens on that game. Without a hash it opens on the last game played.

## Deploy
Static site in `public/`, no build step. Cloudflare Pages deploys every push to `main`.
- Framework preset: None
- Build command: (empty)
- Build output directory: `public`
