![AceLap — Own the Track](logo.svg)

# AceLap Legacy

A browser racing game with 12 cars, AI opponents and a garage for paint, liveries, parts and performance upgrades. Choose a short circuit or an expanded route, compete in The Apex List or take a car to the Proving Ground.

**0.1.0-alpha** · [Private repository](https://github.com/mayankyenugwar1/AceLap) · [Local game](http://localhost:5175/)

[Play on Netlify](https://acelap.netlify.app/) · Access requires an authorized account while the site is private.

## From the game

| Garage · Bugatti Divo | Marina Link · Heavy rain |
| --- | --- |
| ![Bugatti Divo on the workshop turntable with paint and performance controls](garage-divo.jpg) | ![Cockpit view with the wiper sweeping across the windshield on Marina Link](MarinaRain-drive.jpg) |

| Alpine Rush | Desert Velocity |
| --- | --- |
| ![BMW in the Alpine forest](LakeOpt-drive.jpg) | ![BMW in the desert](CanyonOpt-drive.jpg) |

![A test grid on the Alpine lake crossing](BridgeOpt-grid.jpg)

Local gameplay captures. The bridge capture uses a test start near the gallery.

### Track previews

| Neon District · Night | Marina Link · Sunset |
| --- | --- |
| ![Night Series gantry and illuminated storefronts in Neon District](assets/textures/venue0.jpg) | ![Palm-lined waterfront and Ferris wheel at Marina Link](assets/textures/venue4.jpg) |

## Racing

Quick Race, Time Trial, Free Drive, Championship, Sprint, Drift Challenge, Drag Strip and The Apex List. Dynamic weather and time, tire grip, nitrous, cockpit view, finish highlights and local records run in the browser.

**Garage** — Ace R1, Phantom GT, Vortex X, Nightblade, Apex RS, Vector 36, Ironvale V8, Solace GT, Vortex SVX, BMW M3 GTR E46, Falcon 992 RS and Bugatti Divo. Ownership and upgrades follow your profile.

**Circuits** — Neon District, Desert Velocity, Alpine Rush, Foundry Mile, Marina Link, Crown Raceway and Glass Quarter. The drag strip and garage Proving Ground are separate layouts.

## Controls

| Default input | Action |
| --- | --- |
| WASD or arrows | Accelerate, brake, reverse and steer |
| Space / Shift | Drift / nitrous |
| V / H | Camera / headlight mode |
| R / P | Recover / photo mode |
| M / Shift+M | Map / sound |
| F3 / Esc | Telemetry / pause |
| Enter or Space during a finish | Skip the cinematic |

Settings also supports IJKL, alternate camera, drift and boost keys. Gamepad controls use the left stick, triggers, A and B.

## Technology stack

TypeScript and Three.js power the WebGL 2 renderer. Vite packages GLB models, textures and WAV files for static hosting. Web Audio mixes vehicle and environmental sounds. Blender is optional for editing the original meshes.

## Run locally

Use Node 24 or 26, npm and a WebGL 2 browser. In the existing checkout run

```sh
npm ci
npm run build
npm run test:release
npm start
```

On Windows use **Launch-AceLap.bat** with a current build to open Chrome at http://localhost:5175/. The launcher checks the existing server first. For Vite live editing run `npm run dev` only when 5175 is free. Keep the same host, port and browser profile. Avoid file URLs.

## Saves

Settings → Export save downloads an AceLap JSON file. Import it on the destination site under Settings → Import save and review the totals before confirming. Undo import restores the previous profile on that origin. Keep an exported copy before clearing browser storage. Data stays on your device. Localhost, deploy previews and the live site have separate storage.

## Development and publishing

| Command | Purpose |
| --- | --- |
| `npm run check` | TypeScript check |
| `npm test` | Race and handling checks |
| `node finish-check.mjs` and `node weather-test.mjs` | Results and forecast regression tests |
| `npm run build` | Type-check and package dist with Vite |
| `npm run test:release` | Check file case, references, GLBs, WAVs and notices |
| `node release-check.mjs http://localhost:5175/` | Compare served bytes with dist |
| `node deploy-smoke.cjs` | Isolated Chrome smoke test. Set ACE_CHROME for another executable. |

Link the existing private repository to the free Netlify project. Limit repository access to AceLap. Select **main** as production, root as base, **npm run build** as command and **dist** as publish directory. Keep development branch publishing off. No secrets, external editors, functions or history fallback are required. Menus use in-memory state. Browser assets have hashed names. HTML revalidates. The Windows launcher and its offline service worker stay local.

After a deploy, compare the published commit with main, inspect failed requests, hard-refresh Chrome and run the checklist in [CONTRIBUTING.md](CONTRIBUTING.md). Publish the last verified deploy to roll back and revert the regression in Git. Keep release tags immutable.

## Development roadmap

1. Verify the first hosted build in Chrome and test save transfer across origins.
2. Profile initial loading and frame times on lower-end hardware.
3. Evaluate a connected city with garages and event entrances after the static release is stable.

## Structure and limitations

- `src/` contains the TypeScript simulation, Three.js rendering, Web Audio, UI and save transfer.
- `assets/` holds GLBs, texture maps, audio and notices. `blender/source/` and `blender/scripts/` contain editable authoring files.
- `serve.mjs`, `windows-launch.mjs` and the batch launcher handle Windows startup. `netlify.toml` configures the static build.
- WebGL 2 and substantial initial asset downloads are required. Performance varies with resolution and weather. Audio may wait for input. Records are local and cannot authenticate competitive results.

See [changes](CHANGELOG.md), [roadmap](ROADMAP.md), [security](SECURITY.md) and [asset rights](ASSET_CREDITS.md). No project-wide open-source license is granted.
