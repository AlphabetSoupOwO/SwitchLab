# Security Summary

**Reviewed Files**: 42
**Issues Resolved**: 11

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Redirect Handling on Upstream Fetches | `server/security.ts` | 115 | Server-side scrapes and audio proxy fetches relied on automatic redirect following or left redirect/error response streams open. | High | Fixed | Enforced `redirect: 'manual'` (`fetchResponseSafe`), validated every redirect hop against the HTTPS allowlist and private-IP blocker, and cancelled unused 3xx/error response streams. |
| Inline Script in Content Security Policy | `public/_headers`, `index.html`, `public/theme-init.js` | 24 | Theme initialization ran as an inline `<script>` in `index.html`, requiring `'unsafe-inline'` in `script-src`. | Medium | Fixed | Externalized theme bootstrap into `/theme-init.js` and tightened edge CSP to `script-src 'self'` with `X-Permitted-Cross-Domain-Policies: none`. |
| Unbounded Upstream & Browser Response Buffering | `server/security.ts`, `src/utils/cdnUrl.ts`, `src/audio/acousticEngine.ts` | 65 | Upstream fetches and browser sample pre-fetches could buffer chunked responses without `Content-Length` or keep unbounded `AudioBuffer` caches in memory. | Medium | Fixed | Shared `readResponseBytesWithLimit` streaming caps across server and browser (`5 MB` audio / `2 MB` pack manifest / `8 MB` scrape) and bounded memory audio caches (`48` LRU entries). |
| Trailing-Dot Hostname Normalization & Body Validation | `server/security.ts`, `src/utils/cdnUrl.ts`, `src/utils/clientPackImporter.ts`, `server/routes.ts` | 46 | Host allowlists checked `hostname.toLowerCase()` without stripping trailing DNS dots, and `/api/scrape` accepted arbitrary strings or non-object bodies. | Medium | Fixed | Normalized trailing dots before private-IP and allowlist checks, rejected non-object request bodies, and validated `sourceId` against registered sources (`400` on unknown IDs). |
| Shared Catalog Mutation via Pack Import | `server/routes.ts` | 199 | Custom sound-pack imports via `/api/scrape/import-pack` wrote user-submitted pack metadata into the shared server catalog. | Medium | Fixed | Isolated custom pack imports to the requesting viewer's response and local IndexedDB storage without mutating the shared catalog. |
| Unbounded Proxy & Rate-Limiter Maps Under Heavy Load | `server/proxyCache.ts`, `server/routes.ts` | 30 | Proxy requests hit upstream CDNs without response coalescing, `/api/switches` served uncompressed JSON, and rate-limiter maps lacked an active-key cap. | Medium | Fixed | Added bounded LRU audio proxy caching (`48` entries, `1.5 MB` max/entry) with in-flight deduplication, pre-gzipped `/api/switches` payloads, ETag/304 support, and a `10,000`-key bounded rate limiter. |
| Personal Contact Exposure in Public Bundle | `src/components/CreditsLegalModal.tsx` | 124 | The Credits & Legal modal rendered a personal email `mailto:` address in client-side source code. | Low | Fixed | Removed personal contact details and replaced with neutral upstream source attribution and removal instructions. |
| Unchecked Audio Fetch Allowlist in Browser | `src/audio/acousticEngine.ts` | 122 | Browser sample pre-fetching verified URL safety inconsistently across local and remote paths. | Low | Fixed | Enforced pre-fetch and post-redirect `isAllowedCdnAudioUrl` checks, an 8-second abort timeout, and `credentials: 'omit'`. |
| Unused API Key Placeholder in Config | `.env.example` | 1 | `.env.example` retained an unused `GEMINI_API_KEY=` entry even though the app runs locally without AI API keys. | Low | Fixed | Removed `GEMINI_API_KEY=` from `.env.example`, leaving only `PORT=3000`. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Secrets & PII | `.env.example`, `src/`, `server/` | Zero API keys, OAuth secrets, private tokens, or personal emails/hostnames exist anywhere in client/server code or static JSON snapshots. |
| Dependency Integrity | `package.json`, `bun.lock` | `bun audit` verified `0` known vulnerabilities across `261` installed packages. |
| Edge & Server Security Headers | `public/_headers`, `server.ts` | Configures `X-Content-Type-Options: nosniff`, `X-Permitted-Cross-Domain-Policies: none`, `Referrer-Policy`, `Permissions-Policy`, immutable asset caching, SWR catalog headers, and strict `script-src 'self'` CSP. |
| External Link Rendering | `src/utils/cdnUrl.ts`, `src/components/CreditsLegalModal.tsx`, `src/components/advanced/AdvancedSourceDossierTab.tsx` | All dynamic external links pass through `safeExternalHttpUrl` (blocking `javascript:`, `data:`, and embedded credentials) with `rel="noopener noreferrer"`. |
| Audio Format Verification | `src/utils/cdnUrl.ts`, `server/proxyCache.ts` | Proxied and browser-decoded audio files must match RIFF/WAV, ID3/MPEG, OggS, or fLaC magic bytes, stay under 5 MB, and decode within 12 seconds. |

## PoC Verification

### Redirect & Private-Address Bypass on Scraping / Audio Proxy

#### Summary
| Field | Value |
|---|---|
| Issue Type | Unsafe Redirect Handling in Outbound Fetch |
| Impact | High |
| Affected File | `server/security.ts:103` |
| Test Scenario | `GET /api/audio-proxy?url=https://github.com/redirect-to-http://169.254.169.254/latest/meta-data/clip.wav` |

#### How It Was Fixed
Outbound fetches in `server/security.ts` use `redirect: 'manual'` inside `fetchResponseSafe`, cancel unused 3xx/error response bodies immediately, and pass every redirect `Location` URL through `validateExternalHttpsUrl` (with trailing-dot normalization) before issuing the next hop.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request arrives at `GET /api/audio-proxy` (`server/routes.ts:154`). | Initial URL validated against HTTPS + host allowlist |
| 2 | `fetchAudioProxyCached` calls `fetchBytesSafe` -> `fetchResponseSafe` (`server/security.ts:103`) with `redirect: 'manual'`. | Redirect response is intercepted and its body stream cancelled |
| 3 | `Location` target resolves to `http://169.254.169.254/...` and enters `validateExternalHttpsUrl` (`server/security.ts:30`). | **Handled Safely** — rejected immediately before any internal request is made |

---

### Cross-Viewer Catalog Poisoning via Custom Sound-Pack Import

#### Summary
| Field | Value |
|---|---|
| Issue Type | Shared State Mutation from User Input |
| Impact | Medium |
| Affected File | `server/routes.ts:76` |
| Test Scenario | `POST /api/scrape/import-pack` with `{ manifestUrl: "https://cdn.jsdelivr.net/gh/user/repo/config.json", switchName: "Custom Pack" }` followed by `GET /api/switches` from another viewer |

#### How It Was Fixed
Custom sound-pack imports validate a plain JSON object body and 2 MB manifest cap (`server/routes.ts:76-88`), reject protocol-relative or backslash audio paths, and return the enriched profile exclusively to the requesting browser (`IndexedDB`) without mutating shared `switchCatalog`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Caller submits `manifestUrl` and `switchName` to `POST /api/scrape/import-pack` (`server/routes.ts:76`). | Rate-limited (`10/min`), plain-body validated, and host-allowlisted |
| 2 | Server validates manifest host, 2 MB JSON cap, JSON object structure, and resolved audio path (`server/routes.ts:81-106`). | Non-allowlisted hosts, oversized manifests, or invalid extensions rejected |
| 3 | Enriched profile is returned only in the caller's response (`server/routes.ts:147`) and stored in that browser's IndexedDB (`src/hooks/useCatalogSync.ts`). | **Handled Safely** — global `switchCatalog` remains untouched for all other viewers |
