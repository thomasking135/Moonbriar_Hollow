# Moonbriar Hollow

An original AI-assisted, low-poly fantasy adventure for desktop and mobile browsers. Explore an enchanted woodland, find three hidden treasure chests, and defend yourself against the troll guardian. Play in third-person or first-person simulation, watch a 15-second cinematic introduction, or inspect the articulated protagonist in a separate 3D studio.

Created by Thomas King, with concept-art contributions from Google Gemini and Microsoft Copilot, and Three.js development and integration assisted by ChatGPT.

## Quick start

No bundler or backend is required. The entire playable game is in `dist/`, with locally bundled JavaScript, fonts and audio. The included static build command validates all files and generates the folder-style character route. Players need only a compatible web browser.

### Deploy to Netlify

1. Extract the ZIP. The prebuilt `dist/` folder is ready for manual deployment.
2. Only after approval, use Netlify manual deployment and upload the **dist folder**, not the entire development project.
3. Alternatively, after approval, import the project from a Git repository. The included `netlify.toml` sets the command to `npm run build`, publish directory to `dist`, and build Node version to 22.
4. Open the hosted URL. The character studio is available from View Character in the menu or at either `character.html` or `character/`.

See [NETLIFY_DEPLOYMENT.md](NETLIFY_DEPLOYMENT.md) for the complete publishing instructions and [docs/NETLIFY_PREFLIGHT.md](docs/NETLIFY_PREFLIGHT.md) for the validation evidence. This release has not been uploaded or published.

All runtime imports and asset references are relative to their HTML, CSS or module location. Both a site root and a nested hosting folder are supported. No CDN, key or externally hosted dependency is required. Before public distribution, confirm that the supplied music is licensed for that use.

### Develop locally

Requirements: a recent browser (WebGL 2 recommended), and either Node.js 18+ or Python 3 for a local static server. From the project directory:

```sh
npm start
```

Open http://127.0.0.1:8080/ in the browser. The local server uses only built-in Node modules, so no npm installation is needed to play locally. For an alternative:

```sh
python -m http.server 8080 --directory dist
```

Open http://localhost:8080/. Do not open the HTML with `file://`; native ES module loading requires HTTP.

To run the developer test suite, install the pinned Three.js dependency and then execute:

```sh
npm run build
npm ci
npm test
npm run test:paths
```

The npm dependency is needed for Node-based tests, not for the deployed game. The browser import map uses the identical, vendored Three.js version.

## Controls

| Action | Desktop | Mobile / tablet |
|---|---|---|
| Move | WASD or arrow keys | Left virtual joystick |
| Run | Hold an arrow key for 2.5 seconds; Shift runs immediately | Run toggle |
| Sword | Space, or click in locked first-person view | Attack button |
| Treasure | Walk into chest to instantly collect; F for optional nearby interaction | Walk into chest with joystick; contextual Open button |
| Look | Q/E or drag in third-person; mouse look in first-person; I/K optional pitch | Drag on the scene with a separate finger |
| Recenter / zoom | R to recenter; wheel in third-person | View controls / pinch in character studio |
| Pause | Escape, pause button | Pause button |

Select First-Person Simulation from the main menu to play from the hero's eyes. The same gameplay rules apply in both modes. Camera sensitivity is adjustable in Camera settings. Sound can be enabled or disabled from the menu or pause screen; audio starts only after a user gesture.

Find the chests in Western Ruins, Moonstone Grove and Ancient Shrine; explore ten clearings, two bridges and hidden side locations. Each chest awards 25 coins. Three valid sword hits defeat the troll and grant 15 extra coins. A valid troll attack removes one of three lives; the player returns to a safe position approximately 30 seconds earlier, or the start. Reward state is preserved. All three chests complete the level; losing all three lives returns to the menu after a short game-over display.

## Project structure

```text
Moonbriar_Hollow/
├── README.md
├── package.json
├── package-lock.json
├── netlify.toml
├── scripts/                         local server and test runner
├── docs/
│   ├── DEVELOPMENT_HISTORY.md       full iterative development record
│   ├── CREATIVE_REVIEW.md
│   ├── MOBILE_UX_REVIEW.md
│   └── PERFORMANCE_REVIEW.md
├── tests/                           automated and browser QA fixtures
└── dist/                            canonical editable static site
    ├── index.html                   title, menus, HUD, mobile controls
    ├── character.html               independent character studio
    ├── css/                         game and studio presentation
    ├── js/
    │   ├── core/                    entry point, asset paths, game states
    │   ├── gameplay/                movement, collision, AI, combat,
    │   │                            lives, respawn, treasure logic
    │   ├── camera/                  first/third-person presentation
    │   ├── animation/               articulated hero and troll poses
    │   ├── world/                   level layout and routes
    │   ├── rendering/               visual style, renderer, atmosphere, VFX
    │   ├── ui/                      controls, cinematic, character viewer
    │   └── audio/                   soundtrack playback
    ├── assets/
    │   ├── config.json              optional GLB/glTF settings
    │   ├── models/
    │   │   ├── characters/          protagonist and troll geometry factories
    │   │   ├── environment/         seeded forest geometry factory
    │   │   └── props/               treasure chest geometry factory
    │   ├── textures/                original procedural matte grain
    │   ├── audio/
    │   │   ├── music/               supplied forest-soundtrack.mp3
    │   │   ├── sfx/                 procedural effects and legacy reward helper
    │   │   └── CREDITS.txt
    │   ├── fonts/                   Cormorant Garamond + SIL OFL
    │   └── moonbriar-crest.svg      original identity artwork
    └── vendor/three/                Three.js r183 (0.183.2), addons, MIT licence
```

The dist directory intentionally is both the editable browser source and deployment output. The generated `dist/character/index.html` is a small route alias derived from `dist/character.html` by the build; edit the latter and rerun the build. No duplicate asset tree or bundler is used. Keep docs, tests, and scripts outside the published folder.

## Architecture and maintenance

| Responsibility | File(s) |
|---|---|
| Game bootstrap and state coordination | `dist/js/core/game.js`, `game-over.js`, `level-completion.js` |
| Layout, spawn, paths and treasure locations | `dist/js/world/level-layout.js` |
| Forest geometry, materials and scenery registration | `dist/assets/models/environment/forest-world.js` |
| Player and troll models | `dist/assets/models/characters/hero-model.js`, `troll-model.js` |
| Chest shape, lid, geometry and collision registration | `dist/assets/models/props/treasure-model.js` |
| Surface grain and palette | `dist/assets/textures/grain.js`, `dist/js/rendering/visual-style.js` |
| Movement, collision and AI | `dist/js/gameplay/movement.js`, `collision.js`, `troll-ai.js` |
| Combat, treasure rewards, health and history | `dist/js/gameplay/` |
| Camera and first-person sword | `dist/js/camera/` |
| Hero and troll animation | `dist/js/animation/` |
| Fog, shadows, particles and visual effects | `dist/js/rendering/` |
| Input, intro and character studio | `dist/js/ui/` |
| Music playback and audio synthesis | `dist/js/audio/`, `dist/assets/audio/sfx/` |
| Interface layout, font and responsive rules | `dist/index.html`, `dist/character.html`, `dist/css/` |

The scene builder receives shared physics and camera blocker registries. Its local deterministic seed preserves the same forest and chest rotations. A fixed-step gameplay update controls collision, enemy behaviour, damage, scoring and history; render interpolation, camera modes and animation are presentation concerns. The game controller orchestrates these modules and owns shared state and DOM updates. First-person and third-person use the same simulation. The character studio shares the same hero factory and animator, without loading the forest or soundtrack.

## Asset provenance

| Asset | Source and use |
|---|---|
| Protagonist | Gemini-generated raster reference supplied by the creator. Hand-built procedural voxel geometry preserves the large angular head, navy cap, square eyes, teal tunic, orange scarf, gold belt, dark boots, sword and lantern. |
| Enchanted forest | Copilot-generated raster reference supplied by the creator. Reconstructed using original low-poly Three.js geometry: paths, trees, rocks, plants, mushrooms, clearings and the added game-specific environment. |
| Troll, chests, effects, crest and game UI | Original work developed with ChatGPT assistance. The supplied images were reference concepts, not imported 3D files. |
| Texture | Original deterministic 32×32 RGBA DataTexture generated at runtime. No large raster textures or network requests. |
| Music | `forest-soundtrack.mp3`, supplied by the creator and preserved byte-for-byte, played with a runtime loop crossfade. Artist and redistribution licence unverified. See audio credits. |
| Sound effects | Original procedural Web Audio effects; 14 event types and 23 variations, not sampled external recordings. |
| Fonts | Bundled Cormorant Garamond WOFF2 with its SIL Open Font License. A legally installed local Triforce font is used if available; no unverified Triforce file is bundled. |
| Three.js | Version 0.183.2, MIT licensed. Local vendor distribution and GLTFLoader/SkeletonUtils/BufferGeometryUtils are included. |

The supplied reference images are not duplicated as runtime assets; their visual identities are embodied in the reconstructed geometry. No GLB/glTF file was supplied for the current version.

### Add actual 3D models later

Place a hero model under `dist/assets/models/characters/` and a forest model under `dist/assets/models/environment/`. Keep any associated external .bin and texture files beside the glTF in its authored relative layout. Set `hero.url` or `forest.url` in `dist/assets/config.json` to **paths relative to the assets folder**, for example:

```json
{
  "hero": { "url": "models/characters/hero.glb", "height": 2.6, "yawDegrees": 0 },
  "forest": { "url": "models/environment/forest.glb", "scale": 1, "position": [0, 0, 0], "yawDegrees": 0, "replaceDecorations": false },
  "extraColliders": []
}
```

The optional loader normalises hero size and facing and requires named idle, walk, run, attack, damage and victory clips (aliases supported); otherwise the reconstructed hero remains. Environmental collision proxies must be authored as `COLLIDER_...` mesh names or via `userData.collider` or configured extra circular/box colliders. `replaceDecorations` hides procedural foliage and matching colliders but preserves base terrain, bridges and landmarks. Compressed formats and arbitrary custom rig/terrain workflows may require additional integration. Leave URLs empty to retain the current original reconstruction.

## Development process and verification

1. Analyse the concept references and reconstruct the articulated protagonist and woodland.
2. Establish level layout, collision, terrain grounding and consistent artistic direction.
3. Implement movement, two cameras, animation, battle, treasure and health/respawn systems.
4. Build responsive controls, game menus, HUD, studio, music and cinematic introduction.
5. Conduct functional, mobile UX, rendering/performance and final creative reviews.
6. Reorganise the source tree, extract reusable model and texture factories and centralise relative asset resolution.

The original iterative evidence is retained in `docs/DEVELOPMENT_HISTORY.md` alongside the three review reports. For browser QA fixture testing, serve the project root (not dist) on a temporary local server and navigate to `tests/browser/mobile-review-qa.html`. Do not deploy the fixture.

All 30 automated test suites passed following the reorganisation. The additional hosting-path test resolved 49 referenced files at a nested HTTP mount, checked asset responses and verified the exact soundtrack checksum. In a live managed browser preview, the title screen and soundtrack status loaded, third-person play and pause/return worked, and the independent studio loaded and previewed the sword animation. The preview used the Canvas fallback. Geometry and the collision layout remain unchanged (102,044 scene triangles and 627 collision proxies). Software-renderer fallback is available if WebGL is unavailable; target-device GPU frame rates, real mobile multitouch and audio levels still need physical-device verification. The first-person option is a simulation, not genuine WebXR VR.

## Release notes

Version 1.1.0 — structured project edition. Public entry pages and all existing game actions are retained. Relative native ES modules and CSS asset references make deployment independent of a fixed site-origin path. This release introduces no new gameplay content, new third-party media or backend services.

Version 1.1.1 — Netlify release candidate. Adds a dependency-free static build/preflight, portable path test, dual studio URL, host headers, and deployment documentation. Gameplay and original assets are unchanged.
