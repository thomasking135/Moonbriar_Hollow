# Moonbriar Hollow — Final Visual and Creative Review
29 December 2026 | Portfolio edition

## Creative direction and attribution

The intended identity is a moonlit woodland adventure illuminated by small pools of lantern gold. The three creative contributions work within one shared low-poly visual language, rather than presenting three unrelated styles.

- Google Gemini: protagonist reference supplied by Thomas King. The supplied raster concept, not a usable rigged GLB, informed the Three.js reconstruction: large angular head, dark cap, square dark eyes, warm skin, teal tunic, rust scarf, golden belt buckle, dark boots, lantern and sword. Its proportions and faceted silhouette remain recognisable.
- Microsoft Copilot: supplied enchanted-forest concept. The raster references informed the reconstructed 3D terrain and winding paths, tall angular trunks and green canopies, stones, mushrooms and vegetation. Existing exploration, clearing, boundary and obstacle layout is retained.
- ChatGPT: Three.js reconstruction, articulated character rigs, animations, level integration, lighting, game systems, responsive interface, camera systems, gameplay/audio integration, performance work, creative art direction and testing. This is a web game built from the supplied concepts, not a claim that either image generator supplied a working 3D model.

## Visual consistency and refinements

| Area | Review finding | Final treatment |
|---|---|---|
| Protagonist | Character identity was strong but the menu framed the hero mostly from the side. | Three-quarter portrait, clear square eyes, cap, teal tunic, orange scarf, golden buckle, sword and lantern. Retained low-poly proportions. |
| Forest | The low-poly tree forms and varied terrain fit the hero, but fallback lighting was visually flat. | Cool green-blue haze, warm directional highlights, darker woodland depth and coherent matte faceted shading. Kept tree, rock, path and clearing arrangements and collision layout. |
| Palette | Earthy green and rust tones were established; the title and feedback needed a more deliberate shared identity. | Twilight sky #253f46, fog #304d50, hero teal #327b75, rust scarf #cd7956, cap #202d39, skin #b98161, gold #e4bd79, sword #c6e9df. Directional light #ffd9a4. Gold suggests discovery and the lantern; mint guides; ember signals danger. |
| Typography | Headings and action labels needed consistent hierarchy without compromising readability. | Ivory/gold fantasy serif display headings and legible supporting interface text. Use locally available Triforce only where legally available; the bundled open-font Cormorant Garamond fallback is the reliable default. |
| Brand | No single repeated motif tied the game states together. | Original crescent, angular briar leaf and star emblem on the menu, cinematic title, victory screen, studio and favicon. |
| Animation | Existing idle, locomotion, sword and damage poses were strong, but clothing was static. | Hinged scarf tail follows the interpolated pose, preserving rig and combat timings. Same model in the intro, level and studio. |
| Visual feedback | Feedback panels were not clearly differentiated by event. | Text plus distinct guide, discovery, reward and danger colours and short damage vignette; feedback remains informative without colour alone. |
| Transitions | Intro, menu, gameplay and pause needed visual continuity. | Matched intro/menu camera key pose, coherent panels and short fades with reduced-motion support. |
| Rendering | Closer framing exposed face-order artifacts in the Canvas2D fallback. | Bounded local depth compositing for articulated actors, including foreground occlusion; no full-world second raster pass or added WebGL draw pass. |
| Mobile | The desktop title composition hid too much of the hero behind the portrait menu. | Portrait-specific composition showcases the model above the primary actions; responsive controls and safe-area offsets retained. |

## Functional and visual verification

Executed:
- 29 automated Node.js test suites passed on the creative build (including gameplay systems, collision, camera, animation, health, respawn, treasure, AI, level completion, audio, performance and the new creative-review suite). The last quartet of creative-review, intro, menu and studio tests passed again after final portrait and studio changes.
- Intro timeline checks: 15 seconds, 54 sampled shot positions across three aspect ratios, minimum camera clearance 1.0 world unit.
- Creative regression checks include original model tags and scarf rest/reset, matching title pose, five portrait aspect ratios, local depth-patch pixel budget, opaque foreground occlusion, crest and feedback tones.
- Managed browser preview: observed menu, third-person world, first-person sword and HUD, pause screen, embedded and independent character studio; exercised studio attack and wireframe selection.
- Responsive stress fixture: 20 viewport/safe-area cases, zero detected overlaps, clipped or covered controls or undersized targets. A live 390 × 844 first-person viewport was exercised using attack and pause and the final portrait main menu visually inspected.
- The locally supplied forest-soundtrack.mp3 remains unchanged as the theme and intro track. Audio-state regression tests passed.

Retained performance design: the performance review measures 102,044 scene triangles, 4,600 terrain triangles and 627 collision proxies; the hero's visual model uses 36 mesh parts and 1,680 triangles. Terrain and scenery remain batched/instanced. Fallback actor depth work is bounded to approximately 150,000 locally rasterised pixels per frame, and reuses buffers. These are geometry/work-budget measures, not measured hardware GPU or handset FPS guarantees.

## Remaining manual verification

The browser preview used the software fallback because hardware-accelerated WebGL was unavailable in that session. Check the WebGL rendering and lighting on a real desktop GPU; check actual multitouch, browser orientation changes, audio playback levels, and sustained frame rates on iOS/Android. A complete playthrough and final audio listening on target devices are recommended before a public exhibition. The first-person simulation is not genuine WebXR VR. The soundtrack is supplied by the user; confirm public exhibition and redistribution permissions before making the game public. The heading fallback is intentionally used without bundling an unverified Triforce license.

## Final assessment

The game presents a recognisable and cohesive creative identity: block-shaped adventurer, faceted enchanted woodland, lantern-gold rewards and shared moon-and-briar visual motif. This edition is suitable as a portfolio demonstration, with the above hardware, touch and public-distribution checks still outstanding. The underlying game mechanics and the user's prior performance improvements are preserved.

## Portfolio case-study wording

Moonbriar Hollow is an AI-assisted browser-based fantasy adventure. Gemini contributed the protagonist concept and Copilot contributed the enchanted-forest concept. ChatGPT helped reconstruct those references into articulated low-poly 3D geometry, integrate the interactive gameplay with Three.js, and refine the visual language, accessibility, mobile controls and camera systems. The unified twilight-and-lantern palette and original moon-and-briar emblem bring the creative contributions together in a consistent, playable experience.

## Deployment

The static build is in dist/. Deploy that folder to Netlify (or connect this source tree with netlify.toml). All main gameplay resources are served from the build, without installing additional player software. See ../README.md, MOBILE_UX_REVIEW.md and PERFORMANCE_REVIEW.md for implementation history and prior verification.
