# Editor UX: design review and v0.4

## Reference study

We inspected Mobbin's publicly accessible screenshot preview cards on 1 January 2027 (actual visuals, not copied interfaces or assets):

| Reference | What the screenshot demonstrates | Application in Inventor |
| --- | --- | --- |
| [Canva iOS canvas](https://mobbin.com/explore/screens/e84f88d0-8ba7-4f37-a60e-2f97994ee6b4) | A single centered canvas, compact top controls, bottom tool bar, neutral surrounding space | Full-height drawing stage with four task-specific controls: Photo, Parts, Inspect, Export |
| [GoDaddy iOS editor](https://mobbin.com/explore/screens/3dffea7a-c549-4319-94bb-b51e8abe1034) | Quiet dark editor, selected artwork on a grid, action icons anchored below | Grid texture belongs to the work surface; artwork is the primary focus rather than stacked cards |
| [Play iOS file import](https://mobbin.com/explore/screens/4389c0f5-9646-4622-95e2-bfff08fdaa37) | Focused input sheet with one direct action and minimal explanatory text | The source drawer separates upload and analysis from the canvas; optional reference is disclosed only when requested |
| [Canva Web image editing panel](https://mobbin.com/explore/screens/851a6ada-f0b6-4ebb-8c97-c32a0c1f1e86) | Narrow contextual editing panel with a large canvas beside it | Desktop source panel opens alongside the drawing; component details use their own contextual panel |

We used the visual hierarchy and interaction patterns, not any copyrighted screenshots, graphics, logos or proprietary code. The resulting layout and drafting assets are original. No Mobbin images are shipped in the app.

## Design critique

The former page exposed upload controls, an illustrative output, component cards, a separate parametric canvas, dimensions, and exports in one long scroll. This competed for attention and looked like a marketing dashboard instead of an engineering tool. The result was especially poor on narrow screens: the draft was far below the upload section and the dominant landscape sheet was too small to read.

The new experience is deliberately simpler:

1. Photo is the default mode; Model is a distinct secondary workspace (state remains intact when switching).
2. The drawing fills the available stage, with a quiet document title, status and bottom tool controls.
3. On desktop, the source panel is narrow and collapsible. On mobile it becomes an on-demand sheet; Parts opens another contextual sheet rather than pushing the drawing down the page.
4. Optional known length lives under one disclosure. Analysis has one explicit consent checkbox and primary action; no automatic calls.
5. A mobile portrait sheet renders exactly the same validated part data, with component map and separated study arranged vertically. The downloadable SVG continues to use the complete landscape sheet. The inspect dialog zooms the current drawing for detail.
6. The component register is a compact list with observed/inferred badges, evidence and relationships in disclosures. Export is a short modal choice (SVG or JSON). Model mode retains dimensions, parts and all original exports, with a consistent neutral design.
7. Offline and configured statuses reflect actual server capability; an illustrative example is always labelled honestly. Upload previews stay local when Gemini is unavailable.

## UI architecture

`public/index.html` defines separate Photo and Model workspaces, shared top bar, photo stage, source and evidence drawers, export and inspect dialogs. `public/styles.css` centralises the neutral colour system, typography, spacing, contrast, focus, responsive layouts and reduced-motion handling. `public/photo.mjs` controls the UI session, accessible expanded states, selection, preview, status, result gating and dialogs; its network boundary is unchanged. `src/photo-drawing.mjs` contains shared render helpers and two layout modes. No screenshot or third-party style dependencies. Existing model geometry and exports are unchanged.

## Validation

- Automated tests include both sheet layouts, semantic shell/mode IDs, stable component IDs, every pre-existing API/security/model test, and static asset checks.
- Local headless Chromium: mobile 390 × 844 and desktop 1360 × 1000; verified the drawing renders, no horizontal body overflow, mode switching, source drawer, parts disclosure, export dialog, zoom, synthetic photo re-encoding, consent and one mocked response, clear.
- No paid model calls, real images or new large assets. Live Gemini still requires a local server configured with the user's API key.
