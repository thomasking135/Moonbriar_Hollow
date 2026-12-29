# Moonbriar Hollow — performance optimisation review
29 December 2026 | Build 28 compared with build 27

## Scope and methodology
The Gemini and Copilot references are raster concept images, not GLB/glTF models. The current game reconstructs them with low-poly Three.js geometry. Both model URLs are empty in `dist/assets/config.json`. Optional GLTFLoader support remains available if a usable model is provided later. The same seeded forest, player and troll meshes, palette, paths, physics, gameplay and supplied forest-soundtrack.mp3 remain intact. No texture or audio mastering changes were made.

The Node profiler (`node tests/performance-review.mjs`, also `--mobile`) imports the real game with a stub Canvas 2D context. It computes camera-visible mesh workload via Three.js frustum bounds, and median CPU projection/draw-submission wall time from seven runs after three warmups. The 390×844 simulated portrait viewport is not physical mobile hardware. The triangle counts include all triangles in visible instanced batches, not just final rasterised faces; draw estimates exclude shadow pass and point effects. Timings exclude real Canvas rasterisation, GPU execution, page networking and input latency; they vary with the host workload. Do not interpret them as real FPS or guaranteed load times.

## Changes
- Replaced 2,300 grass boxes with upward-facing textured planes at precisely the original top height above the solid terrain slab. The original nine tile colours, scale, UV direction and collision geometry are preserved.
- Shared the matte material and original per-instance linear RGB colours; separated world instances into 34-unit spatial regions, with conservative bounds for leaf wind animation. The camera/shadow frustums skip out-of-view batches.
- Instanced repeated bridge decking, rail/post architecture, waymarkers, stone structures and animated river highlights where geometry and material match. Physics/camera blockers are registered before rendering batches are assembled.
- The fallback renderer understands instanced colours, culls entire invisible regions and lazily builds a screen-space grid to accelerate halo occlusion while preserving the exact triangle test.
- Cached unique model position vertices for collision footprint generation and avoided calculating the same convex hull twice. Preserved the existing 5-unit spatial collision grid, swept tests and 60Hz fixed-step independent simulation; renderer rate does not set actor speed.
- Frozen pause/game-over views stop repainting the scene when unchanged; resume and resize trigger a fresh rendering.
- Converted complete original Cormorant heading fonts to WOFF2, retaining glyph order, Unicode cmap, advance metrics and OFL licence. Local Triforce fallback rules remain unchanged.
- Deferred the optional GLTFLoader and its BufferGeometryUtils dependency until a model URL is actually configured. Both modules still ship locally (150,115 raw bytes no longer in the default initial module graph). The local Three.js core and module now preload in parallel with the initial page.
- Preserved already-small shared procedural grain (32×32) and gradient maps (64×64). The user-supplied MP3 remains byte-identical, and loads only after eligible user input; no unnecessary resampling or compression.

## Measured structural results
| Metric | Previous | Optimised | Change |
|---|---:|---:|---:|
| Terrain mosaic triangles | 27,600 | 4,600 | 83.3% fewer |
| All scene mesh triangles | 125,044 | 102,044 | 18.4% fewer |
| Non-instanced mesh objects (including hidden effects) | 849 | 675 | 20.5% fewer |
| Main hero actor triangles incl. contact shadows/gear | 1,848 | 1,848 | unchanged |
| Main hero actor meshes | 54 | 54 | unchanged |
| Collision volumes | 627 | 627 | unchanged |
| Tile count / distinct colours | 2,300 / 9 | 2,300 / 9 | unchanged |
| Combined full heading font payload | 1,073,440 B | 191,216 B | 82.2% smaller |

The shader-visible geometry reductions vary with view (no hardware frame-rate measurements):
| Viewport and view | Estimated submitted triangles, before → after | Reduction | Estimated draws, before → after | CPU proxy ms, before → after |
|---|---:|---:|---:|---:|
| Desktop / third | 101,862 → 79,550 | 21.9% | 230 → 233 | 68.06 → 52.06 |
| Desktop / first | 108,146 → 78,266 | 27.6% | 434 → 361 | 47.20 → 49.05 |
| Desktop / forest | 105,000 → 61,748 | 41.2% | 329 → 267 | 50.21 → 21.08 |
| Desktop / far glade | 97,470 → 28,552 | 70.7% | 78 → 61 | 26.47 → 13.42 |
| Desktop / four-view total | 412,478 → 248,116 | 39.8% | 1071 → 922 | 191.94 → 135.61 |
| Phone portrait / third | 100,420 → 45,432 | 54.8% | 165 → 159 | 10.74 → 11.08 |
| Phone portrait / first | 100,608 → 48,312 | 52.0% | 184 → 157 | 15.15 → 12.83 |
| Phone portrait / forest | 102,328 → 44,130 | 56.9% | 228 → 197 | 14.16 → 15.00 |
| Phone portrait / far glade | 97,350 → 17,844 | 81.7% | 75 → 43 | 5.07 → 5.36 |
| Phone portrait / four-view total | 400,706 → 155,718 | 61.1% | 652 → 556 | 45.12 → 44.27 |

The prototype's raw dist folder shrank by approximately 0.88 MB, mostly WOFF2. Actual over-the-wire savings depend on server compression and cache hits. The desktop summed CPU projection proxy improved in this run; the phone proxy was nearly flat and some individual views were slightly slower, despite large structural geometry savings. More regional batches mean slightly more submissions in one desktop view (+3), balanced by markedly lower triangle counts and fewer submissions overall. Real GPU hardware determines actual benefit. No FPS promise is made.

## Verification
- All 28 automated suites passed, including movement (arrow hold to run), collisions, obstacle reachability, camera, both viewing modes, treasure contact/open/coins, combat, troll AI, animation, respawn, life/health, game over, victory, soundtrack, sound effects and mobile controls. In the existing smoke suite all 4,000 swept movements and 19,393 reachable grid cells pass.
- Performance regression suite checks exact total tile count and triangle budget, hero triangle count, collider count, nonempty rendering and culling, at desktop and phone-shaped viewports. Full baseline and revised data in `tests/performance-results.json`.
- Live browser visual check: played intro and skipped it, navigated menu, rendered the actual third-person avatar and original forest at spawn, paused, returned to menu, switched into first-person with visible sword and HUD, paused again and returned to menu. The review browser uses the Canvas fallback instead of hardware WebGL. A separate live mobile-size preview could not be opened; simulated mobile benchmark and existing mobile input tests executed.
- Soundtrack SHA-256 still b70367b22716594f0577ec1181dca0f8a7fac74e7438b3d1119d98f9506993bd.

## Outstanding validation on production hardware
Use Chrome/Edge and Safari on actual desktops and Android/iOS, in landscape and portrait: measure cold and warm start, WebGL frame times (median and p95), memory impact, dynamic shadows, touch and mouse response, uninterrupted music, and battery/thermal behaviour across a full level playthrough. Use browser devtools to inspect GPU draw and texture budgets. No device-specific performance guarantee is asserted. If actual GLB/glTF assets arrive, review textures, mesh count and compression separately because those assets are not present today.

## Hosting
Netlify: extract the ZIP and publish `dist`, no build command. All runtime assets are local. Preserve the existing private Site audience. 
