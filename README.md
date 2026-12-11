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
Added to a phone's home screen, the launcher opens games full screen inside itself (in a frame) instead of handing off to the browser, so there are no browser toolbars. A game's "Return to MikeroSoft Games" link closes the frame. Games without that link get a small home button in the bottom-left corner: set `exitLink: true` in `games.js` once a game has its own link.

## Tilt games
iPhone Safari only lets the top-level page ask for motion-sensor permission, so a game running in the launcher's frame can't ask for it. Set `tilt: true` on a game in `games.js`, and the launcher asks when Play is tapped. It then forwards each reading to the game frame as a message: `{ type: "mikerosoft:orientation", beta, gamma }`. The game should listen for `message` events from `https://mikerosoftgames.pages.dev` and treat that data like a `deviceorientation` event. The frame also allows `accelerometer` and `gyroscope`, so on Android a game can read the sensors directly.

## Coming back from a game
Link a game's exit button to `https://mikerosoftgames.pages.dev/#<id>` (for example `#arrowjong`) and the carousel opens on that game. Without a hash it opens on the last game played.

## Deploy
Static site in `public/`, no build step. Cloudflare Pages deploys every push to `main`.
- Framework preset: None
- Build command: (empty)
- Build output directory: `public`
