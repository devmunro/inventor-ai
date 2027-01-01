<div align="center">

# Inventor AI

**From a modest idea to a parametric concept in minutes.**

A browser-based studio for exploring safe, lightweight everyday desktop objects.  
Dimensions, component lists, isometric views and exportable CAD-friendly concept drawings share one validated geometry model.

**v0.1.0** · **ES modules** · **Node.js 20+** · **Zero runtime dependencies**

</div>

> **Scope and safety:** Inventor AI is a concept-planning tool, not a general-purpose CAD solver, structural engineer, slicer or certified manufacturing system. It intentionally models only four families of simple, non-load-bearing desktop objects using closed rectangular components. Do not use its outputs for weapons, safety-critical equipment, structural loads, medical devices, electrical housings, hazardous environments or regulated fabrication. Independently review dimensions, tolerances, material, joining and manufacturing methods; no fitness or printability guarantee is made.

![Generated concept sheet, rendered directly from the drawing engine](examples/organiser-concept-sheet.svg)

*Example concept sheet; this is a generated blueprint rather than a screenshot of the browser UI.*

## Contents

- [Quickstart](#quickstart)
- [What works](#what-works)
- [Workflow](#workflow)
- [Architecture](#architecture)
- [Local AI](#local-ai)
- [Exports](#exports)
- [Testing and release](#testing-and-release)
- [Deployment](#deployment)
- [Design and references](#design-and-references)
- [Roadmap](#roadmap)

## Quickstart

Requires Git and Node.js **20 or later**. No package installation or API key is required for the default demo.

```bash
git clone https://github.com/devmunro/inventor-ai.git
cd inventor-ai
npm test
npm start
```

Visit **http://127.0.0.1:4177**. If the repository has not yet been published, unpack the supplied source archive instead of cloning.

For a single-file offline demo, run `npm run standalone` and open `artifacts/Inventor-AI-Offline-Studio.html` in a modern browser. The local AI provider is not available in that single file. To regenerate the example drawing, run `npm run example`.

For a completely static demo:

```bash
npm run build
npm run preview
# http://127.0.0.1:4178
```

The generated `dist/` directory can be served by any static web server or Pages host. The static demo uses rule-based dimension extraction, not an LLM.

## What works

| Capability | Implementation |
|---|---|
| Concept templates | Desk organiser, storage tray, mini display plinth, keepsake box |
| Brief input | Explicit safe template selection; optional short brief |
| Offline demo | Deterministic size and divider extraction, clearly labelled |
| Local AI | Optional Ollama structured JSON proposal; server-side adapter and strict validation |
| Parametric editing | Width, depth, height, wall thickness and organiser divider count |
| Isometric drawing | Exploded components with stable IDs; separation slider and labels |
| Orthographic drawings | Top, front and side projections; component outlines and overall dimensions |
| Components | Select a component, inspect its size, highlight it in the drawing |
| Geometry validation | Positive finite volume, no volumetric overlap, bounded input and clearance |
| Files | SVG, DXF, individual STL, assembly OBJ, CSV BOM and JSON source data |
| Storage | Current validated parameters in browser local storage |
| Accessibility | Semantic forms/buttons, keyboard navigation, focus styling, named views and status updates |

## Workflow

1. Choose one of the safe templates. Start with **Desk organiser**.
2. Enter: `A compact desk organiser, 220 x 130 x 55 mm with 3 dividers.`
3. Select **Offline demo**, then **Generate concept**. You should see eight components: base, four walls and three dividers. The application will explicitly state that no AI model was called.
4. Adjust dimensions in the inspector. The app keeps the last valid geometry visible if entry is invalid, and temporarily disables file exports to avoid stale output.
5. Change between isometric and orthographic views. The explosion slider separates parts visually without changing nominal assembly geometry.
6. Select a component and export an STL for that component, or export the SVG, DXF, OBJ, CSV or JSON.

## Architecture

```mermaid
flowchart LR
    B[Browser: template and dimensions] --> V[Strict request / dimension schema]
    V --> D[Offline demo parser]
    V --> A[Optional localhost HTTP API]
    A --> O[Ollama local model / JSON schema]
    O --> S[Validate response again]
    D --> S
    S --> P[Trusted parametric model]
    P --> G[Geometry checks]
    G --> R[Isometric + orthographic SVG]
    G --> C[Component list and exports]
    P --> L[Local browser draft]
```

The geometry module is shared by the browser and API. All derived views and files are generated from validated parameters, not generated scripts or model-provided geometry. The browser never receives secrets or model-provider configuration.

```text
inventor-ai/
├── src/
│   ├── domain.mjs      # Canonical specs, dimension constraints, parts, overlap verification
│   ├── brief.mjs       # Request validation and deterministic offline proposal
│   ├── exports.mjs     # Closed component mesh, projections and file serialisation
│   ├── provider.mjs    # Optional loopback-only Ollama adapter
│   └── server.mjs      # Allowlisted static routes and guarded JSON API
├── public/
│   ├── index.html      # Semantic workspace shell
│   ├── app.mjs         # UI state, editing, generation and download orchestration
│   ├── views.mjs       # Isometric and orthographic SVG rendering
│   └── styles.css      # Design tokens, component styles and responsive layouts
├── scripts/
│   ├── build.mjs       # Reproducible static deployment output
│   └── preview.mjs     # Local static preview server
├── tests/              # Native Node test runner: geometry, HTTP, provider and build
├── docs/               # Design system, architecture, threat model, ADRs, API
└── .github/workflows/  # Continuous verification and optional Pages deployment
```

Read [Architecture](docs/ARCHITECTURE.md), [ADRs](docs/ADR.md), [API contract](docs/API.md), [Threat model](docs/SECURITY.md), and [Design system](docs/DESIGN.md).

## Local AI

Install Ollama separately and download a supported local model of your choice, following the [official installation documentation](https://ollama.com/download). This repository does not download models, include credentials or call paid providers.

Run Ollama, then set the environment variables for an **already installed local model**:

```bash
# macOS / Linux
INVENTOR_OLLAMA_MODEL='your-installed-model' npm start
```

```powershell
# Windows PowerShell
$env:INVENTOR_OLLAMA_MODEL = 'your-installed-model'
npm start
```

The adapter targets `http://127.0.0.1:11434/api/chat` by default; a different loopback HTTP origin can be configured via `INVENTOR_OLLAMA_URL`. It rejects non-local origins, credential-bearing URLs and redirects. The configured model option becomes selectable in the locally served browser. Provider failures are surfaced, not silently replaced with fake AI.

The model is restricted to six JSON properties for the selected object type. Every output is checked by the same canonical constraints as the deterministic engine. **Live inference requires a locally installed model and is not verified by the automated mock-provider tests.**

## Exports

| File | Contents and limits |
|---|---|
| SVG | One orthographic drawing; millimetre-labelled extents; vector outlines; not a manufacturing drawing |
| DXF | R2000-style line entities, per-component layers and millimetre unit metadata; projection, not a 3D CAD solid |
| STL | ASCII, one selected closed cuboid at the origin; 12 oriented triangular faces; STL has no embedded units, use mm |
| OBJ | Nominal assembly of separate component objects in millimetres; touching shells are not Boolean-unioned |
| CSV | Component ID, name, nominal bounding dimensions and count |
| JSON | Versioned canonical specification plus derived components; useful for developer handoff |

No output supplies joinery, fasteners, shrinkage compensation, support structures, tolerances or certified fabrication instructions. The display plinth is a lightweight desktop concept and has no load rating.

## Testing and release

```bash
npm run check
npm test
npm run build
```

Unit and integration tests include geometry boundedness, component overlap, positive signed mesh volume, manifold edge incidence, export structure, request validation, local provider output validation, cross-origin rejection and static build contents. Tests do not call a live AI service. See [verification guide](docs/TESTING.md) for manual visual QA and a reproducible acceptance checklist.

This project is currently a **v0.1 prototype** and is not a certified product. See [CHANGELOG.md](CHANGELOG.md) for implemented changes.

## Deployment

- **Local server:** run `npm start`, optionally setting `PORT`. It binds to loopback only by design. Do not expose it directly to the public internet.
- **Static web hosting:** run `npm run build`; publish `dist/`. All static resources use relative paths and the demo works without a server.
- **GitHub Pages:** in the repository, select Settings → Pages → Source: GitHub Actions. Run the **Publish static demo** workflow manually after enabling Pages. That site is the offline demonstration, not a live AI model or remote inference API.
- **Public AI deployment:** deliberately not offered in this prototype. It would require separate service isolation, authenticated requests, quotas, abuse monitoring, model policy enforcement and privacy review. See [SECURITY.md](docs/SECURITY.md).

## Design and references

Visual direction: compact professional workbench, contextual navigation, a large main drawing canvas, persistent parameter inspector, then explicit file handoff. Visual hierarchy and predictable panel interaction are inspired by [Mobbin's workflow dashboard examples](https://mobbin.com/explore/web/screens/workflow-dashboard), not copied screens.

Engineering research:
- [JSCAD](https://github.com/jscad/OpenJSCAD.org) modular parametric design and independently composable export architecture.
- [CadQuery](https://github.com/CadQuery/cadquery) deterministic parametric geometry and export format separation.
- [Ollama structured outputs](https://docs.ollama.com/capabilities/structured-outputs) schema-constrained local chat responses.
- [Vercel AI SDK](https://github.com/vercel/ai) provider boundaries and structured output validation conventions.

The implementation uses original code and geometry, not copied source or proprietary visual assets.

## Roadmap

**Next:** richer safe template library; rectangle/polygon modelling with explicit constraints; import and version history; CAD-grade preview renderer; stronger visual regression coverage; independently validated model evaluations.  
**Not planned:** arbitrary model-generated code execution, weapon tooling, unreviewed production instructions or public AI access without security controls.

---

Built for iterative product concept exploration. Every component remains bounded and editable.

### Detailed blueprint dossier (v0.2)

The live **Blueprint dossier** panel reports dimensions, datum offsets, solid volume, assembly cavity and a conceptual assembly sequence. Export the four-view SVG dossier with plan, front, right and hatched section A–A; the plan shows the mid-depth cutting plane. The component detail export contains three orthographic views at an auto-fitted scale and its location in the assembly. All measurements derive from the validated box geometry and update with the model. Each component has quantity one; volume is theoretical solid volume, not manufacturing material usage. The illustrated ±0.5 mm allowance is a planning example only, not an assigned tolerance or guaranteed fit. Joining, clearances, fasteners, materials and production suitability require independent engineering review. See [detailed dossier example](examples/organiser-dossier.svg) and [divider detail](examples/organiser-divider-detail.svg).

## New in v0.3: photo intelligence

Upload a photo of an everyday passive object to produce a conceptual component map, separated component study and evidence register via Gemini. The new blueprint has a dark navy drafting grid, white original linework, numbered regions, and a revision title block. Material/assembly hypotheses and image-relative geometry are explicitly labelled; one photo cannot establish exact sizes or hidden structures.

The online preview runs the offline sample without calling an AI or uploading a photo. For real analysis, configure your server-only Gemini API key and a supported vision model in a private shell; run the local server and explicitly approve each image request. See [photo workflow, architecture, limitations and security](docs/photo-to-blueprint.md). Existing parametric templates, measured orthographic drawings and CAD-friendly exports are retained.

### v0.4 editor refresh

Canvas-first Photo and Model workspaces, responsive portrait/landscape drawing views, contextual source/parts panels, zoom inspector and compact export controls. [Mobbin reference review, design critique and UX architecture](docs/editor-ux.md). No external UI asset dependencies.
