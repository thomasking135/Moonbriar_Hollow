# Moonbriar Hollow — mobile user experience review
29 December 2026 | baseline version 26 (2af4423) | revised mobile layout

## Confirmed findings and corrections

| ID | Severity | Finding / cause | Correction / verification |
|---|---|---|---|
| MU-01 | Medium | HUD health and open map collided on 320×568, 360×640 and 375×667. Fixed independent widths allowed a few pixels of overlap. | Reserve distinct map and status lanes, scale the map, and compact the status panel. Browser layout measurements now show no overlap. |
| MU-02 | Medium | Short viewports (360×400, 320×360, 280×360, 740×280) allowed the map, enemy readout, floating alert, duplicated Open prompt or actions to overlap. | Reserve the action row, use one dedicated Open control and compact feedback; scale the map to the available vertical area. Measured no overlap, clipping, obscured control centre or undersized interactive target in the revised fixture. |
| MU-03 | Medium | Source review: any height-only resize cancelled held touches, including minor changes from browser chrome; old coordinates could also shift when the joystick moved with the viewport. | Anchor each captured gesture to its original rect, retain held input through minor height changes, cancel on actual orientation/layout/width or substantial height changes. Simulated resize and orientation tests pass. |
| MU-04 | Medium | Source review: if pointer capture failed, releasing outside a control might not deliver a local event and leave a channel held. | Window pointerup/cancel fallback releases that pointer only; tests show other thumb channels stay active. |
| MU-05 | Medium | Source review: older or embedded browsers may still issue a cancellable native touchmove despite CSS gesture suppression, and safe-area padding was not always additive. | Explicit play-only touchmove prevention, additive safe insets, dynamic viewport height and scrollable menu/dialog sheets. Simulated event and inset checks pass; hardware verification still required. |
| MU-06 | Low | The compact map heading split the compass across two lines in the actual 320px preview. | Smaller, unbroken map heading; revised browser matrix passed. |

## Executed browser layout tests
Cloud Chrome, actual production game HTML/CSS in a sized same-origin iframe. The stress fixture deliberately displays the protected-life label, three hearts, treasure status, coin/location, full map, troll health, alert, enabled Open and first-person reticle simultaneously. For tablet scenarios the touch layout was explicitly forced. These are CSS viewport or inset simulations, not claims of physical devices or real mobile UA. A measured control centre must hit itself/its descendants; measured buttons must be 44×44 CSS px or larger. Bounding boxes of displayed key elements must be inside viewport and not intersect. No actual hardware cutouts were used.

| CSS viewport | Baseline overlap | Revised overlap / clipping / too small / covered |
|---|---|---|
| 320×568 | Map / enemy health | None |
| 360×640 | Map / enemy health | None |
| 375×667 | Map / enemy health | None |
| 390×844 | None | None |
| 430×932 | None | None |
| 412×915 | None | None |
| 568×320 | None | None |
| 640×360 | None | None |
| 667×375 | None | None |
| 844×390 | None | None |
| 932×430 | None | None |
| 768×1024 | None (desktop pointer) | None (forced touch) |
| 1024×768 | None (desktop pointer) | None (forced touch) |
| 360×400 | Map/health/alert/prompt | None |
| 320×360 | Map/health/alert/prompt | None |
| 280×360 | Map/health/alert/prompt | None |
| 740×280 | Map / attack and Open | None |
| 390×844, simulated 47px top + 34px bottom | Not run | None |
| 844×390, simulated 44px left/right + 21px bottom | Not run | None |
| 568×320, simulated 44px left/right + 21px bottom | Not run | None |

The initial matrix found overlap in 7 of 17 viewports. The revised matrix passed all 20 scenarios (17 dimensions plus 3 safe inset cases); measured control centres were not covered, no measured elements were clipped, and no visible measured action was smaller than 44×44. The stress fixture is not a live combat session.

## Live game browser smoke test
- 320×568: skipped intro, started third-person game, held virtual joystick via mouse pointer (Lantern Glade → Moonbriar Woods), tapped Attack (visible sword arc), opened map, toggled Run, pressed Pause, saw all five pause options including sound, returned to menu.
- 320×568: entered first-person simulation, confirmed visible sword and same controls, dragged scene to turn, activated Attack and saw foreground swing.
- 844×390: viewport resized while first-person session was active; changing outer harness focus paused the game as designed. Resumed adventure and verified landscape layout, sword, map, joystick, Run, Open and Attack. Did not claim native orientation API behaviour from this browser test.
- The browser smoke did not perform actual multi-finger touch, a live troll fight, a human collection of the chest, physical rotation or mobile audio/performance measurement.

## Automated functional regression
All 27 existing suites passed after changes. Updated tests/input-controls.mjs tests real game handlers through mocked pointer events: simultaneous move/attack, interaction while moving, independent camera look, run, pause, disabled/enabled Open, lost/cancelled capture, recovery on resize and orientation, minor browser-chrome resizing, window-release fallback, coarse layout, key aliases, damage/respawn cleanup and play-only touchmove suppression. Tests/functional-review.mjs again verified instant contact chest opening and 2.5-second arrow hold in both views, including simulated touch collection and a continuous automated level traversal. No gameplay balance changes.

## Reproduction
After extracting, serve the project root (e.g. python -m http.server 8080). Open http://localhost:8080/tests/browser/mobile-review-qa.html; use Stress fixture and Run layout matrix. Use the Live game button for actual play and choose sizes. The standalone HTML stress fixture is a snapshot of the revised HUD markup, not production code; keep it synchronized if the production UI changes. For gameplay, deploy only dist/ to Netlify. Run automated suites using npm ci and then for f in tests/*.mjs; do node "$f" || exit 1; done.

## Still pending
Test with physical iOS Safari and Android Chrome phones/tablets, actual simultaneous two-thumb timing, rotate with fingers held, browser bar collapse/expansion, system gestures and notch/home indicator, pinch and native accessibility settings, actual combat and treasure collection in both views, audio and GPU performance. Sound remains reachable in Pause on narrow phones. The map legend is suppressed on very short screens to preserve playing space. The optional floating Open prompt is removed only on touch layouts; the dedicated Open button remains and highlights when valid, and collision-driven collection remains immediate.
