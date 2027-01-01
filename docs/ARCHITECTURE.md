# Architecture

## Goal and non-goals

Inventor AI assists early product ideation: bounded everyday objects, deterministic dimensions, geometry-derived drawings and explicit handoff files. No arbitrary CAD code, complex geometry, structural engineering or medical/weapon/safety-critical design. v0.1 favours a small, auditable implementation over a dependency-heavy CAD stack.

## Boundaries

| Layer | Responsibility | Invariants |
|---|---|---|
| Domain | Template registry, dimensional schema, parts and overlap | Integer dimensions in bounded ranges; selected template cannot change through model; positive component dimensions; no volumetric overlap |
| Application | Brief validation; demo/local provider orchestration | Brief <500 chars; only known keys and modes; provider output revalidated |
| Infrastructure | HTTP, local Ollama call, static packaging | Explicit route allowlist; loopback binding, timeout, no redirects, no arbitrary URL; no secrets in browser |
| Presentation | Browser editing, drawing, selection | One canonical valid spec and stable part IDs; invalid inputs pause exports; derived projections; no generated HTML/code |
| Export | Serialise trusted data only | STL per validated single body; OBJ separate shells; 2D DXF outlines in mm; SVG labelled concept; JSON schema version |

## Data flow

1. The template registry defines four curated patterns and baseline dimensions.
2. Request validator allows only the selected template, mode and short text brief.
3. Offline parser reads explicit dimensions, uses only the registry defaults and validates the result. The optionally configured local LLM returns a constrained JSON object.
4. The response is validated again; unknown properties, invalid numbers and template changes fail closed.
5. The geometry engine positions rectangular solid components in a shared positive XYZ coordinate system. Each component includes nominal size, location, color, stable ID and visual explosion direction.
6. The geometry verifier detects volumetric intersections. Face-to-face contact is permitted and not claimed to be a welded or manufactured assembly.
7. Isometric projection is calculated from trusted vertices; top/front/side are orthogonal projection rectangles. Explosion changes only rendering coordinates, not export geometry.
8. Browser local storage stores the last valid spec, no model prompts or private data. Export generates files on demand from that spec.

## Geometry

Coordinates in mm; X=width, Y=depth, Z=height. Body axes align with the global axes. Base and walls use non-overlapping solid extents, with adjoining faces allowed to touch. Divider positions follow equal-gap spacing inside the interior. Keepsake-box loose lid is a separate top plate, and the total assembly height includes its thickness. Display plinth height is nominal to the top surface; supports on either side are only a visual concept for very light objects.

The minimum interior compartment clearance and height rule are design guardrails, not material or manufacturing recommendations. Verification checks finite positive dimensions and pairwise intersection; it does not check stability, material strength, thermal/environmental properties or manufacturing tolerances.

Each individual mesh uses eight local-coordinate cuboid vertices and twelve consistently outward-oriented triangles. Automated tests verify every undirected edge occurs exactly twice and signed volume matches the analytic cuboid volume. This is purely geometric verification, not a printer or slicer certification.

## State

The browser holds a single authoritative validated spec plus ephemeral selected part, view, explosion and label states. Invalid edits do not mutate the validated state; exports are disabled until all fields are valid. Template change and successful generation reset editable fields. Only specs are persisted under a versioned local-storage key. Clear browser data or select Reset to return to defaults.

## Extension points

- New safe template: add fixed definition, explicitly bounded schema, implementation, overlap and mesh tests.
- Model provider: implement `propose(request)` returning the same schema; must remain server-side, avoid sending user data without explicit consent and add adversarial validation tests.
- Renderers: consume parts produced by the domain. Never use untrusted model output as executable drawing primitives.
- Exporter: validate mathematical geometry and perform independent parser tests before exposing new formats.

No runtime dependency is required. This reduces supply-chain burden, improves offline use, and makes limitations explicit.
