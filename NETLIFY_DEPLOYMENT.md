# Moonbriar Hollow — Netlify publishing guide
Release candidate 1.1.1 | 29 December 2026

**Prepared locally; NOT uploaded or published to Netlify.** Publishing requires Thomas King's approval. Even a draft or preview URL may be externally accessible; no such deployment has been created.

## Contents and prerequisites

- The complete project is this extracted folder.
- `dist/` is the prepared, standalone deployable site. It contains index.html, both character-studio routes, locally bundled Three.js, styles, geometry factories, textures, fonts, music, sound effects and Netlify response headers.
- `README.md`, `docs/`, `tests/`, `scripts/`, package manifests and `netlify.toml` stay outside the published folder. No node_modules, Git metadata, account tokens, environment secrets or existing Site credentials are shipped.
- Every player needs only a current browser. No Node.js, downloads or installation are required for playing the hosted game.
- Before public hosting, confirm permission to redistribute the user-supplied music. The asset is unchanged; artist and redistribution permission have not been independently verified.

## Option A: manual upload (recommended)

This is the simplest way to publish the prebuilt release. No terminal or Node.js setup is needed.

1. Extract the ZIP to a new folder on your computer. Open it and locate `dist`. Inside that folder you should see `index.html`, `character.html`, `character/`, `assets/`, `css/`, `js/`, `vendor/` and `_headers`.
2. Only when publication is approved, sign in to Netlify and open https://app.netlify.com/drop. Choose the appropriate Netlify team.
3. Drop the extracted **dist folder** onto Netlify Drop. Do not drop the complete source folder or forward the ZIP without extracting it.
4. Wait for the deployment to finish successfully; Netlify will provide a hosted URL. Review the deploy status and open the game.
5. Verify the menu, both camera modes, soundtrack toggle, both studio routes and the completion flow. Use the checklist below. Keep the site private/protected or unpublished if the intent is an internal assessment rather than a public game.
6. For future updates, regenerate/check dist using the build command below, then upload the updated dist folder to the project's Deploys page. Do not publish over an existing site without approval.

Netlify Drop is an actual publishing action. Stop before step 3 if you have not approved publication.

## Option B: Git-connected deployment

This approach is appropriate for ongoing development. Connecting a production branch can trigger automatic publishing on subsequent pushes.

1. Once you have authorised publication, place the **complete project contents** (not just dist) in a Git repository; exclude generated/private files specified in .gitignore.
2. In Netlify, choose Add new project → Import an existing project, select your repository and production branch.
3. Use the following settings, already defined in netlify.toml:

| Setting | Value |
|---|---|
| Base directory | repository root (leave blank) |
| Framework preset | Other / static |
| Build command | `npm run build` |
| Publish directory | `dist` |
| Build Node.js version | 22 (via netlify.toml) |
| Environment variables | none required |
| Functions directory | none |

4. Select Deploy only after approval. Check the build log for `STATIC BUILD READY` and inspect the site's deployment status.
5. Remember that future Git pushes to the connected production branch can publish automatically.

The supplied build does not use Vite, Webpack or a framework bundler. It creates the folder-style studio route and validates the existing static output; it does not publish anything. Netlify can install the pinned Three.js npm dependency for developer tests, but the deployed site itself uses the local vendor files.

## Local preview and build

On a computer with Node.js 22+ (version 24 was used for release QA), run from the project directory:

```sh
npm run build
npm start
```

Open http://127.0.0.1:8080/ in a modern browser. Use Ctrl+C to stop the server. This command needs no installed npm packages. Alternatively use Python 3:

```sh
python -m http.server 8080 --directory dist
```

Do not double-click index.html because native browser modules require HTTP. To run all automated gameplay tests, install the locked dependency and run:

```sh
npm ci
npm test
```

## Architecture and hosting protections

- Case-correct, relative import maps and asset URLs, including the soundtrack and optional model settings.
- Both `/character.html` and `/character/` have valid relative references; Netlify Pretty URLs cannot strand the studio's asset paths at the folder route.
- No broad SPA fallback is added: missing JavaScript/assets must return an actual 404 instead of HTML.
- `dist/_headers` configures revalidation for unchanged filenames, MIME sniffing protection and the referrer policy. It is included for manual uploads as well as Git builds.
- The source track, original geometric factories and procedural grain texture are local. Optional GLB/glTF URLs are empty because the current game uses reconstructed procedural models; the loader is included for later supplied models.
- Current Chrome, Edge, Firefox and Safari with ES modules, import maps, Pointer Events, Web Audio, and WebGL 2 are recommended. Canvas fallback is available when WebGL cannot initialize (visual quality and speed may differ). Actual compatibility of each browser/version is not asserted by a single Chromium preview.
- Sound requires a deliberate user gesture. This complies with typical browser autoplay restrictions.

## Post-deployment checklist (not yet executed)

- [ ] Approve public distribution and soundtrack rights.
- [ ] Build and deploy on Netlify; confirm successful deploy log.
- [ ] Open the real HTTPS URL; check DevTools Network for 404s, failed JavaScript modules, bad MIME or CORS.
- [ ] Open `/character.html` and `/character/`; inspect the hero, rotate and preview attack.
- [ ] Test first-person and third-person movement, sword combat, instant chest collection, health/respawn, victory, game over and replay.
- [ ] Enable/mute sound and verify levels and loop on the host.
- [ ] Test current Chrome, Edge, Firefox and Safari on real devices; check iOS/Android portrait and landscape with simultaneous joystick and attack.
- [ ] Verify actual hardware WebGL frame rates and lighting; confirm Canvas fallback.
- [ ] Confirm privacy/access configuration before sharing any URL.

## Official Netlify references

- Manual drag-and-drop publishing and project import: https://docs.netlify.com/manage/projects/add-new-project/
- Build and publish settings: https://docs.netlify.com/build/configure-builds/overview/
- File-based configuration: https://docs.netlify.com/build/configure-builds/file-based-configuration/
- Response headers: https://docs.netlify.com/manage/routing/headers/
- Pretty URLs and post processing: https://docs.netlify.com/build/post-processing/overview/
