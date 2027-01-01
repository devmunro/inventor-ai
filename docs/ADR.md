# Architectural decision records

## ADR-001 — Dependency-free vertical slice

**Status:** Accepted.  
**Decision:** ES modules and the Node standard library, plus semantic HTML and SVG.  
**Context:** Need a reliable self-contained prototype with no spending, online dependencies or external accounts.  
**Alternatives:** React/Three.js/JSCAD, Python CadQuery service.  
**Consequences:** Readable, reproducible, small runtime; no general CAD operations, complex geometry, SSR framework, or interactive WebGL orbit. Revisit when more object types justify a dedicated CAD kernel.

## ADR-002 — AI proposes parameters, never code

**Status:** Accepted.  
**Decision:** A selected template and bounded dimension schema is the only model output accepted. Real model integration is a local-only Ollama adapter; offline demo is explicitly deterministic.  
**Alternatives:** LLM-generated OpenSCAD/CAD scripts, opaque hosted generation, direct arbitrary meshes.  
**Consequences:** Fail-closed schema validation and a fixed geometry kernel. Narrow creative scope is deliberate. No paid service, cloud sharing or model secrets.

## ADR-003 — One source of truth

**Status:** Accepted.  
**Decision:** All UI, projections, component dimensions and exports come from a shared validated spec.  
**Alternative:** Store separate drawings, arrays of editable polygons and mesh states.  
**Consequences:** Easier reproducibility; rendering is not freely editable; export never uses exploded rendering coordinates.

## ADR-004 — Per-component mesh, no unverified Boolean union

**Status:** Accepted.  
**Decision:** STL exports only a single selected component, independently closed and volume-tested. OBJ contains separate component shells.  
**Alternatives:** Export touching cuboids as one mesh; implement custom Boolean operations.  
**Consequences:** Clear, testable mesh guarantees at a geometric level; not an assembly STL or fabrication-ready model. A verified CAD kernel is required for any future assembled solid.

## ADR-005 — Static preview with no remote inference

**Status:** Accepted.  
**Decision:** Generate a static build from the same trusted front-end modules. No server code or model secrets are included; hosted demo mode performs deterministic parsing locally.  
**Consequences:** Free GitHub Pages eligible, consistent UI and no remote model endpoint. The local server is a separate launch mode for optional LLM integration.
