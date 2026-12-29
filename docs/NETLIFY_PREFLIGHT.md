# Moonbriar Hollow — Netlify preflight verification report
29 December 2026 | Release candidate 1.1.1

Status: ready for approved manual upload or a Git-connected build. No Netlify account, project, deploy preview or production deployment was created or modified. Existing private game site is unchanged.

## Actually executed

| Check | Result | Evidence |
|---|---|---|
| Clean standalone static build | PASS | `npm run build` ran from a fresh copied project with no node_modules. Output: 55 files, 5,633,843 bytes in dist. |
| Netlify configuration | PASS locally | TOML parsed, expected keys/value types and dist/index.html verified against documented build settings. The official remote JSON schema could not be retrieved in this environment, so remote schema validation was not executed. |
| JS syntax and dependency identity | PASS | All 41 local JavaScript modules parsed. Three.js REVISION=183, package and lock specify 0.183.2; vendor core, module, GLTFLoader, SkeletonUtils and BufferGeometryUtils exactly matched the installed version. |
| Referenced resources | PASS | 49 unique HTML/CSS/module/config references resolve under nested HTTP hosting path; both page import maps, local fonts, optional loader and exact soundtrack verified. |
| HTTP static payloads | PASS | 108 GETs (54 public files × two root locations) returned 200, proper expected content types and identical content bytes; missing JS returned 404. Netlify-specific _headers excluded from public-payload probes. |
| Pretty URL route | PASS | Build generated character/index.html from character.html; local HTTP and live browser verified /character/. Existing character.html route still included. |
| 3D geometry and texture | PASS | Original procedural character and forest models retained, with shared 32×32 procedural texture. Regression checks covered geometry, material style, animations, collision and traversal. Configured optional GLB/glTF URLs empty; no unprovided binary models claimed. |
| Fonts | PASS | Both font files are valid WOFF2 by their signature; OFL file included; studio and title typography rendered in preview. No unlicensed Triforce binary bundled. |
| Audio | PASS | Exact user-provided MP3 checksum preserved; ffprobe confirms MP3, 48 kHz stereo, 262.008 s. Browser UI reported soundtrack and effects on after gesture. Automated audio tests cover playback-state, loop and effect generation. Actual acoustic listening/device balance not measured. |
| Automated gameplay | PASS | All 30 suites passed, including collision, 2.5-second run threshold, first/third-person, sword, troll, instant chest collections, respawn, level completion, game over and studio. |
| Developer dependency install | LIMITED | Clean static build needed no npm install. An offline npm ci attempt failed because the registry tarball was not cached; copied the previously installed exact Three.js package for regression tests. A fresh online Netlify CI install remains unverified. Manual upload avoids npm installation. |
| Browser smoke test | PASS (Canvas) | Local Chromium preview rendered cinematic/menu; enabled sound state, first-person movement, sword input and pause; independent /character/ studio rendered 36 mesh parts/1,680 tris and previewed sword animation. No broken asset load was observed. |
| Hardware rendering | NOT VERIFIED | Browser environment could not create a WebGL context, known fallback activated. Real GPU shadows, WebGL performance, and device-dependent behaviour were not verified. |
| Actual Netlify CDN/build | NOT EXECUTED | No publication, even draft, without approval. Local HTTP and build verified, not remote CDN configuration. |
| Other browsers/physical mobile | NOT EXECUTED | Cross-browser (Firefox/Edge/Safari) and physical iOS/Android testing and audio listening remain recommended. |

## Release changes

1. `npm run build` runs a dependency-free static preflight, creates the folder-style character viewer route, parses every JS file, verifies asset references and local payloads and confirms original audio integrity.
2. `netlify.toml` uses documented build command and publish directory, plus Node 22. `dist/_headers` supplies revalidation, nosniff and referrer-policy rules for manual and Git upload.
3. The path test now resolves each page's own import map and uses a portable file URL for Windows compatibility.
4. Clear publishing instructions, source provenance, credits and post-deploy checklist included.
5. No changes were made to existing game simulations, visual art, music or original live site.

The preferred path for the creator is to manually upload the verified prebuilt dist folder only after explicit approval and confirmation of public music rights. No Netlify service was contacted by this preflight.

## Reproduce
`npm run build` — validates static output without installation.
`npm ci && npm test` — needs access to the npm package or cache.
`npm start` — local server only; not a publish command.
