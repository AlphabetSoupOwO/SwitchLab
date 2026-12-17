# Security Summary

**Reviewed Files**: 48
**Issues Resolved**: 13

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Untrusted Host Header in SEO Tags | `server/seo.ts` | 15 | `resolveSiteOrigin` accepted arbitrary `Host` / `X-Forwarded-Host` values when `APP_URL` was unset, allowing spoofed canonical, OpenGraph, and sitemap URLs. | Medium | Fixed | Restricted fallback host resolution to trusted deployment suffixes/localhost (`isTrustedOriginHost` + `ALLOWED_SITE_HOSTS`) and escaped XML/HTML attributes (`escapeXmlAttr`). |
| Missing Production CSP & HSTS on Node Server | `server.ts` | 17 | Edge `_headers` enforced strict CSP, whereas Node/Express production responses omitted `Content-Security-Policy`, `Strict-Transport-Security`, and `Cross-Origin-Resource-Policy`. | Medium | Fixed | Added production-mode `Content-Security-Policy` (`script-src 'self'`), HTTPS `Strict-Transport-Security`, and `Cross-Origin-Resource-Policy: same-origin` in `server.ts`. |
| Uncompressed Scrape Payloads & Short Cooldown | `server/routes.ts` | 13 | `POST /api/scrape` re-serialized uncompressed catalog JSON on every call with a 60s source cooldown. | Medium | Fixed | Increased per-source scrape cooldown to 5 minutes (`SCRAPE_COOLDOWN_MS`), retained in-flight deduplication, and gzip-compressed `/api/scrape` payloads (`Accept-Encoding: gzip`). |
| Oversized Proxy URLs & Generic Audio MIME | `server/security.ts`, `server/proxyCache.ts` | 30 | `validateExternalHttpsUrl` had no URL character cap and `fetchAudioProxyCached` passed through `application/octet-stream`. | Low | Fixed | Enforced a `2048`-character URL length cap and mapped proxied audio to magic-byte-verified MIME types (`audio/wav`, `audio/ogg`, `audio/flac`, `audio/mpeg`). |
| Redirect Handling on Upstream Fetches | `server/security.ts` | 118 | Server-side scrapes and audio proxy fetches relied on automatic redirect following or left redirect/error response streams open. | High | Fixed | Enforced `redirect: 'manual'` (`fetchResponseSafe`), validated every redirect hop against the HTTPS allowlist and private-IP blocker, and cancelled unused 3xx/error response streams. |
| Inline Script in Content Security Policy | `public/_headers`, `index.html`, `public/theme-init.js` | 24 | Theme initialization ran as an inline `<script>` in `index.html`, requiring `'unsafe-inline'` in `script-src`. | Medium | Fixed | Externalized theme bootstrap into `/theme-init.js` and tightened edge CSP to `script-src 'self'` with `X-Permitted-Cross-Domain-Policies: none`. |
| Unbounded Upstream & Browser Response Buffering | `server/security.ts`, `src/utils/cdnUrl.ts`, `src/audio/acousticEngine.ts` | 68 | Upstream fetches and browser sample pre-fetches could buffer chunked responses without `Content-Length` or keep unbounded `AudioBuffer` caches in memory. | Medium | Fixed | Shared `readResponseBytesWithLimit` streaming caps across server and browser (`5 MB` audio / `2 MB` pack manifest / `8 MB` scrape) and bounded memory audio caches (`48` LRU entries). |
| Trailing-Dot Hostname Normalization & Body Validation | `server/security.ts`, `src/utils/cdnUrl.ts`, `src/utils/clientPackImporter.ts`, `server/routes.ts` | 49 | Host allowlists checked `hostname.toLowerCase()` without stripping trailing DNS dots, and `/api/scrape` accepted arbitrary strings or non-object bodies. | Medium | Fixed | Normalized trailing dots before private-IP and allowlist checks, rejected non-object request bodies, and validated `sourceId` against registered sources (`400` on unknown IDs). |
| Shared Catalog Mutation via Pack Import | `server/routes.ts` | 176 | Custom sound-pack imports via `/api/scrape/import-pack` wrote user-submitted pack metadata into the shared server catalog. | Medium | Fixed | Isolated custom pack imports to the requesting viewer's response and local IndexedDB storage without mutating the shared catalog. |
| Unbounded Proxy & Rate-Limiter Maps Under Heavy Load | `server/proxyCache.ts`, `server/routes.ts` | 37 | Proxy requests hit upstream CDNs without response coalescing, `/api/switches` served uncompressed JSON, and rate-limiter maps lacked an active-key cap. | Medium | Fixed | Added bounded LRU audio proxy caching (`48` entries, `1.5 MB` max/entry) with in-flight deduplication, pre-gzipped `/api/switches` payloads, ETag/304 support, and a `10,000`-key bounded rate limiter. |
| Unchecked Audio Fetch Allowlist in Browser | `src/audio/acousticEngine.ts` | 122 | Browser sample pre-fetching verified URL safety inconsistently across local and remote paths. | Low | Fixed | Enforced pre-fetch and post-redirect `isAllowedCdnAudioUrl` checks, an 8-second abort timeout, and `credentials: 'omit'`. |
| Unused API Key Placeholder in Config | `.env.example` | 1 | `.env.example` retained an unused `GEMINI_API_KEY=` entry even though the app runs locally without AI API keys. | Low | Fixed | Removed `GEMINI_API_KEY=` from `.env.example`, leaving only `PORT=3000`. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Secrets & Credentials | `.env.example`, `src/`, `server/`, `public/` | Zero API keys, OAuth secrets, private tokens, or unrequested personal data exist anywhere in client/server code or static JSON snapshots (only the owner-requested support contact in `CreditsLegalModal.tsx`). |
| Dependency Integrity | `package.json`, `bun.lock` | `bun audit` verified `0` known vulnerabilities across `261` installed packages. |
| Edge & Server Security Headers | `public/_headers`, `server.ts` | Configures `X-Content-Type-Options: nosniff`, `X-Permitted-Cross-Domain-Policies: none`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Resource-Policy`, production HSTS, immutable asset caching, SWR catalog headers, and strict `script-src 'self'` CSP. |
| External Link Rendering | `src/utils/cdnUrl.ts`, `src/components/CreditsLegalModal.tsx`, `src/components/advanced/AdvancedSourceDossierTab.tsx` | All dynamic external links pass through `safeExternalHttpUrl` (blocking `javascript:`, `data:`, and embedded credentials) with `rel="noopener noreferrer"`. |
| Audio Format Verification | `src/utils/cdnUrl.ts`, `server/proxyCache.ts` | Proxied and browser-decoded audio files must match RIFF/WAV, ID3/MPEG, OggS, or fLaC magic bytes, stay under 5 MB, and decode within 12 seconds. |

## PoC Verification

### Spoofed Host / X-Forwarded-Host Header Injection on SEO Metadata & Sitemap

#### Summary
| Field | Value |
|---|---|
| Issue Type | Untrusted Host Header Reflection |
| Impact | Medium |
| Affected File | `server/seo.ts:32` |
| Test Scenario | `GET /sitemap.xml` or `GET /repository` with header `X-Forwarded-Host: attacker.example` when `APP_URL` is unset |

#### How It Was Fixed
`resolveSiteOrigin` validates `APP_URL` first and restricts fallback host headers to an explicit allowlist (`localhost`, `127.0.0.1`, trusted platform suffixes, or `ALLOWED_SITE_HOSTS`), returning an empty origin and escaping attribute values when an untrusted host is supplied.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request with `X-Forwarded-Host: attacker.example` reaches `/sitemap.xml` or `*` fallback (`server/seo.ts:59`, `server.ts:74`). | Enters `resolveSiteOrigin(req)` |
| 2 | `isTrustedOriginHost('attacker.example')` checks localhost, trusted suffixes, and `ALLOWED_SITE_HOSTS` (`server/seo.ts:13`). | Returns `false`; `resolveSiteOrigin` returns `''` |
| 3 | `injectAbsoluteSeoUrls` skips rewriting when `origin === ''`, and `/sitemap.xml` emits relative paths (`server/seo.ts:47,62`). | **Handled Safely** — spoofed domain is never reflected |

---

### Redirect & Private-Address Bypass on Scraping / Audio Proxy

#### Summary
| Field | Value |
|---|---|
| Issue Type | Unsafe Redirect Handling in Outbound Fetch |
| Impact | High |
| Affected File | `server/security.ts:106` |
| Test Scenario | `GET /api/audio-proxy?url=https://github.com/redirect-to-http://169.254.169.254/latest/meta-data/clip.wav` |

#### How It Was Fixed
Outbound fetches in `server/security.ts` use `redirect: 'manual'` inside `fetchResponseSafe`, cancel unused 3xx/error response bodies immediately, enforce a 2048-char URL cap, and pass every redirect `Location` URL through `validateExternalHttpsUrl` (with trailing-dot normalization) before issuing the next hop.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request arrives at `GET /api/audio-proxy` (`server/routes.ts:190`). | Initial URL validated against length cap, HTTPS, and host allowlist |
| 2 | `fetchAudioProxyCached` calls `fetchBytesSafe` -> `fetchResponseSafe` (`server/security.ts:106`) with `redirect: 'manual'`. | Redirect response is intercepted and its body stream cancelled |
| 3 | `Location` target resolves to `http://169.254.169.254/...` and enters `validateExternalHttpsUrl` (`server/security.ts:30`). | **Handled Safely** — rejected immediately before any internal request is made |

---

### Cross-Viewer Catalog Poisoning via Custom Sound-Pack Import

#### Summary
| Field | Value |
|---|---|
| Issue Type | Shared State Mutation from User Input |
| Impact | Medium |
| Affected File | `server/routes.ts:98` |
| Test Scenario | `POST /api/scrape/import-pack` with `{ manifestUrl: "https://cdn.jsdelivr.net/gh/user/repo/config.json", switchName: "Custom Pack" }` followed by `GET /api/switches` from another viewer |

#### How It Was Fixed
Custom sound-pack imports validate a plain JSON object body and 2 MB manifest cap (`server/routes.ts:98-115`), reject protocol-relative or backslash audio paths, and return the enriched profile exclusively to the requesting browser (`IndexedDB`) without mutating shared `switchCatalog`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Caller submits `manifestUrl` and `switchName` to `POST /api/scrape/import-pack` (`server/routes.ts:98`). | Rate-limited (`10/min`), plain-body validated, and host-allowlisted |
| 2 | Server validates manifest host, 2 MB JSON cap, JSON object structure, and resolved audio path (`server/routes.ts:105-133`). | Non-allowlisted hosts, oversized manifests, or invalid extensions rejected |
| 3 | Enriched profile is returned only in the caller's response (`server/routes.ts:184`) and stored in that browser's IndexedDB (`src/hooks/useCatalogSync.ts`). | **Handled Safely** — global `switchCatalog` remains untouched for all other viewers |
