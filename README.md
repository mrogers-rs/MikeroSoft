# MikeroSoft Games

The home page for all MikeroSoft games: a 3D carousel you can swipe, drag, scroll, or step through with the arrow keys. Pick a game and press Play.

Live: https://mikerosoftgames.pages.dev/

## Adding a game
Edit `public/games.js`. Each entry has an `id`, `title`, `tagline`, `genre` chips, `url`, `image` (a portrait screenshot in `public/img/`, about 480x800), an `accent` colour, and `status` (`live` or `soon`).

## Coming back from a game
Link a game's exit button to `https://mikerosoftgames.pages.dev/#<id>` (for example `#arrowjong`) and the carousel opens on that game. Without a hash it opens on the last game played.

## Deploy
Static site in `public/`, no build step. Cloudflare Pages deploys every push to `main`.
- Framework preset: None
- Build command: (empty)
- Build output directory: `public`
