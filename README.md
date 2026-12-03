# Rush Hour

An endless BMX ride through London, from Camden through The City and the South Bank to Soho: weave between buses, cabs and vans, hop the
roadworks, flip off ramps, soak the bus queue, and stay ahead of the rush hour.
A playable prototype (version 0.15.0) built with Three.js, TypeScript and Vite.

**Play:** https://phil526.github.io/rush-hour/

**Install on an iPad or iPhone:** open the link in Safari, tap Share, then
"Add to Home Screen". On Android, open it in Chrome and choose "Add to Home
screen" from the menu. It then starts full screen from its own icon and works
without a connection.

**On an Xbox:** open the link in Microsoft Edge, then hold the Menu button and
choose "Use game controls" so the controller plays the game, and hold the View
button for full screen. (Not yet tried on a real console.)

## What is in this repository

| Path | What |
| --- | --- |
| `index.html`, `manifest.webmanifest`, `sw.js`, `icons/` | The built game, served by GitHub Pages from the top of the `main` branch |
| `source/` | The whole project: code (`src/`), tests, build scripts, Blender scripts and models, art sheets, and the design documents. Start with `source/README.md` and `source/HANDOFF.md` |

## Updating the game

```
cd source
npm install
npm run build
node scripts/pages.mjs ..        # writes the built files to the top of the repository
```

Bump the version in `source/package.json` and `source/src/core/config.ts` for
every release: the offline cache is named after it.

Much of the art and all of the sound effects are temporary placeholders; see
`source/ASSET_MANIFEST.md`.
