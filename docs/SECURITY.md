# Threat model and release boundaries

## Assets and actors

Assets: user's brief, validated dimensions, component files, server configuration and local model resources. Actors: the local owner, untrusted brief text, potentially fallible model output, third-party websites, and a future public-web visitor (not currently supported on the inference service).

| Threat | Mitigation | Remaining limitation |
|---|---|---|
| Prompt injection / model code execution | JSON schema, exact field allowlist, selected template locked, domain validation; no eval, dynamic code or arbitrary geometry | Local model may misunderstand valid requests; explicit user review still required |
| Harmful or unsupported intent | Restricted families of safe desktop objects plus prohibited-intent guardrails; no custom CAD shape, weapon or safety-critical workflow | Keyword screening is not general safety moderation; do not expose to arbitrary remote clients |
| Invalid/overlapping geometry | Finite integer bounded inputs, clearance checks, independent component geometry overlap check; exports regenerated from last valid spec only | No structural analysis, tolerances, material/fabrication validation |
| Stale or misleading exports | Invalid UI fields pause export; component-selected STL and separate OBJ explicitly labelled; concept disclaimer | External applications may assume other units; user must choose mm |
| Script / DOM injection | Immutable template labels, DOM text content, validated numeric SVG attributes, strict local CSP, no HTML from brief/model | Future free-form text must use safe sinks and dedicated security tests |
| Server file disclosure | Exact static-file allowlist; no filesystem lookup using request-controlled paths; no upload endpoint | Local owner can access own project separately |
| SSRF | Fixed loopback-only model origin configured by operator; URL credentials, query/hash/path and redirects rejected | Local model process is trusted by the operator; malicious local service can return bad data (revalidated) |
| Model resource exhaustion | Short brief, bounded request, finite token output, 60s model timeout and no public listener | No concurrency queue, authenticated quotas or rate limiting; single-user local-only |
| Cross-origin requests | Origin validation for JSON POST; no permissive CORS headers; restrictive CSP | Loopback local processes remain trusted; no authentication |
| Secrets and private data | No credentials required, model configuration on server only, no API key in repo, no telemetry, no brief persistence | Ollama's own logs and privacy depend on local installation |
| Supply chain | Zero runtime dependencies; reproducible static assembly; native Node tests | Node/browser vulnerabilities require regular operator updates |

## Deployment policy

Local service binds to loopback. Do not expose the inference API to the internet, reverse proxy by default or add user-configured external endpoints. Static demo is safe to publish as it has no private data, backend calls or model-provider credentials.

Before a real multi-user deployment: authentication and authorization, quotas and request budgets, throttling, CSRF and DNS-rebinding review, model policy controls, signed build artifacts, independent penetration and security testing, and a documented data-retention/privacy agreement. Do not claim certified production readiness based on unit tests.

## Safety and use

No technical instructions for hazardous products. Outputs are simple, dimensioned concept geometry for safe desktop objects only. They are not certified for fabrication, structural loads, medical, food-contact, electrical or safety-related use. Design decisions and material fit must be independently verified by qualified people before physical use.
