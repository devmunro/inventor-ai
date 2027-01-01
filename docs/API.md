# API reference

The local server binds to `127.0.0.1` on `PORT` (default 4177). Every JSON response uses UTF-8, no-store and restrictive security headers. Not a public multi-user API.

## GET /api/status

```json
{"localAI":false}
```

`localAI` indicates that a model name has been configured; it is **not** a live service-health probe. A subsequent generation can still fail if Ollama/model is unavailable.

## POST /api/propose

Use `Content-Type: application/json`. Request body maximum is 8,192 characters; brief maximum is 500 characters. Cross-origin browser requests are rejected if an Origin header differs from the server host.

```json
{
  "template": "organiser",
  "mode": "demo",
  "idea": "220 x 130 x 55 mm with 3 dividers"
}
```

Success `200`:

```json
{
  "spec": {
    "template": "organiser",
    "width": 220,
    "depth": 130,
    "height": 55,
    "thickness": 4,
    "dividers": 3
  },
  "source": "demo"
}
```

Template enum: `organiser`, `tray`, `display`, `enclosure`. Mode enum: `demo`, `local-ai`.

### Spec constraints

| Parameter | Integer inclusive range | Meaning |
|---|---:|---|
| width | 60–280 | X overall nominal size, mm |
| depth | 50–220 | Y overall nominal size, mm |
| height | 18–100 | Nominal body height, mm; keepsake lid adds thickness |
| thickness | 3–8 | Wall/base nominal thickness, mm |
| dividers | 0–4 | Count on organiser only; zero for every other template |

Interior gap between dividers must be at least 12 mm; height must be at least 2×thickness+8. Objects must contain exactly the allowed fields. Model may not change the template.

### Errors

- `400`: invalid request, prohibited input, invalid dimensions, unknown keys/template/mode or local model not configured.
- `403`: cross-origin request rejected.
- `404`: unknown route.
- `503`: local model unreachable, time-out, malformed provider output or server processing failure.

Errors use `{"error":"Readable message"}`, without raw provider secrets or stack traces.

### Example

```bash
curl -X POST http://127.0.0.1:4177/api/propose \
  -H 'Content-Type: application/json' \
  -d '{"template":"tray","mode":"demo","idea":"180 x 100 x 35 mm"}'
```

The hosted static demo does not call these API routes.
