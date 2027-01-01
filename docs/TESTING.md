# Verification

## Automated

```bash
npm run check
npm test
npm run build
```

The native test runner covers all four geometry templates; extreme-but-valid dimensional combinations; positive component geometry and no volumetric overlap; outward-oriented component STL volume; every undirected mesh edge incident on two faces; malformed dimensions and extra fields; export signatures; prompt guard; deterministic parsing; model schema checks; disallowed endpoint; no silent fallback; cross-origin HTTP requests; deployment manifest contents.

The local provider tests use an injected mock fetcher rather than a live model and never perform a paid call. A live Ollama integration test is an explicit follow-up when a safe local model is installed.

## Manual browser acceptance

1. Run the local server and load `http://127.0.0.1:4177`.
2. Confirm original organiser has 7 parts and nonzero exploded drawing.
3. Set brief `220 x 130 x 55 mm with 3 dividers`; Generate in offline mode. Verify 8 components and matching overall size, and the explicit no-AI message.
4. Switch to top/front/side, confirm projections and dimension labels.
5. Select a component in the parts list, confirm highlight and STL filename.
6. Set width to zero; confirm error and disabled exports, restore valid width.
7. Reload; verify valid dimensions persisted. Change template; verify allowed fields reset and divider disabled for non-organiser.
8. Export SVG, DXF, STL, OBJ, CSV and JSON; inspect filenames and open them in appropriate independent tools. Ensure mm convention and selected STL body.
9. Test at desktop 1512×1050 and mobile 390×844; verify no horizontal document overflow, no clipped key controls and keyboard navigation.
10. Test `npm run build && npm run preview` to confirm the same offline flow works on the static version.

## Verification status

The initial release's geometry, unit, HTTP and static production build checks pass. Local cloud browser testing may be unavailable if the browser does not share the execution host's loopback networking; the software test host may also lack a usable Chromium binary. Do not claim end-to-end visual validation until the checklist succeeds in a real browser or hosted preview. Check CI and repeat manually after publishing.

## Release gate

No public inference service. Do not claim manufacturing certification, arbitrary CAD geometry, comprehensive accessibility or live AI inference from mock tests. Keep source and static demonstration credentials-free.

## Detailed drawing verification

`tests/drawings.test.mjs` verifies all four templates, dimension/offset consistency, volume accounting, section selection, cavity geometry, invalid inputs and extreme dimensions. The dossier and one divider drawing were exported and rendered with Inkscape for inspection. Browser end-to-end and real local model inference remain unverified.
