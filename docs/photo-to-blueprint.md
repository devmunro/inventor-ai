# Photo-to-blueprint studio — v0.3

## Try it

The static GitHub Pages/standalone build is an **offline illustrative sample**, not a live AI service. Open the studio and choose **Open sample** to generate an example drawing plus evidence register. Selecting a photograph locally only previews it; nothing is transmitted.

For genuine image analysis run the local Node server on your own computer. Install Node 20+ and obtain a Gemini API key from Google's AI Studio, following Google account rules and your project's budget controls. Never paste the key into browser JavaScript, commit it, or share it in chat.

```powershell
$env:GEMINI_API_KEY = '<your key in your private shell>'
$env:GEMINI_MODEL = 'gemini-helium'
npm start
```

Open http://127.0.0.1:4177 and select the category, upload one photo, and optionally enter a known reference length. Enable the explicit Google Gemini consent checkbox, then select **Analyse photograph**. The API status only reveals whether a provider is configured, never a credential or an available quota. A model can be selected through GEMINI_MODEL; use a Gemini vision-capable model that supports GenerateContent structured output. Availability and pricing vary by account/model/region; no live calls were made while testing.

## Flow and boundaries

```text
Select image -> locally decode -> resize to <=1280 px -> canvas JPEG (strips metadata)
  -> preview and consent -> same-origin POST /api/photo
  -> request schema + size/magic-byte validation
  -> one fixed HTTPS Gemini request
  -> bounded response stream -> JSON parse -> exact local schema validation
  -> validated component register -> deterministic concept SVG + JSON export
```

Supported categories: desk organiser, stationery holder, phone stand, bookend, storage tray, passive household decor. Unsupported, risky, ambiguous and mismatched objects must be refused rather than approximated. Photograph a simple item against a plain background; avoid faces, text containing personal details, hazardous apparatus or copyrighted reference material that you cannot lawfully share.

The renderer never claims to reconstruct the actual hidden structure. The image-relative map uses 0–1000 units, not millimetres. A user-entered reference length is retained only as a note because a single uncalibrated perspective image cannot justify physical dimensions. An observed region is the model's interpretation of visible surfaces, not proof of a separable physical part. Inferred regions and guessed materials are labelled accordingly. The separated component study is symbolic, not verified orthographic projection or manufacturing CAD. The existing parametric template studio still provides true model-derived orthographic projections and selected-component mesh exports.

## Engineering drawing

The original SVG uses white linework on a navy drawing sheet, two-grid spacing, frame, revision/sheet title block, NTS (not to scale), component ids, solid versus dashed outlines, a relative coordinate map and separated symbolic sketches. The browser displays the evidence register with each part's role, likely material, evidence and relative box. Record relationship and manual verification notes. Export the standalone conceptual drawing as SVG and structured analysis as JSON; neither contains the uploaded photograph.

The drawing convention is informed by general orthographic/sectional drawing education, not copied from a protected technical drawing:
- https://www.open.edu/openlearn/science-maths-technology/introducing-engineering/content-section-1.2.2

## Security, privacy and spend

- Local server is bound to 127.0.0.1. No remote/public credentialed service is deployed.
- One 2 MB re-encoded JPEG/PNG/WebP only; client caps original file at 10 MB and dimensions at 40 MP. Server checks content type, explicit consent, exact input keys, decoded length, signature, category, and reference range. Magic-byte checking is not a complete malicious-file parser; Gemini is a separate external service.
- No local file/analysis persistence or telemetry. Clear removes the current photo and analysis from page memory; it does not delete anything the user previously downloaded or anything already sent to Google. The user should review Google's processing and retention policies and current pricing: https://ai.google.dev/gemini-api/terms and https://ai.google.dev/gemini-api/docs/pricing.
- The server holds the API key in memory and uses x-goog-api-key header, not a URL parameter. Fixed HTTPS host with restricted model-name syntax avoids arbitrary endpoints and redirect forwarding. Status and errors never return the API key.
- The provider is single-flight; 15 s between dispatches; 45 s deadline; bounded 180 KB streamed response; max 4600 output tokens. No automatic retries, no implicit invocation. Each click requires a fresh checkbox consent. Rate-limiting reduces accidental use, not a substitute for account quotas or billing limits.
- Prompt deliberately forbids unsafe/unsupported objects, exact measurements, hidden geometry, fabricated precision, instructions embedded in images and dangerous fabrication. Local validation refuses unsupported or mismatched categories and rejects malformed, excessive or unsafe results. This is not a general-purpose engineering assistant; never expose it as one.
- Text inserted through DOM textContent or XML escaping. SVG is an inert image; no inline scripts, external resources, or provider-supplied SVG are accepted.
- Gemini API docs: https://ai.google.dev/gemini-api/docs/generate-content/image-understanding, https://ai.google.dev/gemini-api/docs/generate-content/structured-output, https://ai.google.dev/gemini-api/docs/models.

## Verification

```bash
npm run check
npm test
npm run build
npm run standalone
```

Tests cover image size/type/consent, strict analysis schema, coordinate bounds, unsupported object handling, Gemini request serialization and fixed HTTPS endpoint, rate limiting, model mismatch/blocked response handling, same-origin endpoint, non-exposure of credentials, static build and escaped drawing labels. Gemini is mocked; no paid requests or real model inference are made in tests. The static output contains only the public application modules; it intentionally excludes the server-side Gemini adapter.
