# Changelog

## v0.1.0 — 2027-01-01

- First standalone Inventor AI prototype.
- Four deterministic, strictly validated desktop-object templates.
- Parametric views, selectable component inspector and exploded separation.
- Individual closed mesh STL, separate component OBJ, SVG, DXF, CSV and JSON exports.
- Local-only HTTP API with optional schema-constrained Ollama provider.
- Zero runtime dependencies; offline static demo and reproducible production build.
- Automated geometry, API, provider and packaging checks plus documented manual QA.

### Known limitations

The isometric renderer is a 2.5-D SVG projection, not orbitable CAD. No Boolean unions, arbitrary custom geometry, construction details, or fabrication tolerances. Local model needs independent live testing.

## 0.2.0 — Detailed concept dossiers

- Geometry-derived plan, front, side and hatched mid-depth section; cut plane shown in plan.
- Per-component orthographic drawings, nominal XYZ dimensions, datum offsets, quantity and volume.
- Assembly sequence, cavity and clear compartment dimensions, aggregate solid volume, and explicit tolerance-review notes.
- Downloads as SVG, with detail data in the JSON project export. Dossiers are concept documentation; the example ±0.5 mm allowance is not a validated or assigned tolerance.

## 0.3.0 — 2027-01-01

- Opt-in image-to-concept analysis through a server-only Gemini vision adapter, with exact result validation and no automatic paid requests.
- Responsive photographic blueprint studio with illustrative offline sample, gridded drafting sheet, separated symbolic component views and evidence register.
- Relative image geometry (not measurements), optional user-entered reference note, observed/inferred visual labels and separate SVG/JSON exports.
- Bounded payloads and response streams, fixed HTTPS endpoint, explicit consent, request throttling, no credential or image persistence; additional mocked API and security tests.

## 0.4.0 — 2027-01-01

- Refined canvas-first editor based on reviewed Mobbin references; separate Photo/Model workspaces, calm design tokens, compact actions, contextual drawers.
- Portrait mobile drawing from the same validated regions; accessible focus and gated details/export controls.
- Retains all existing parametric features, exports and Gemini safety boundaries.
