# Security Summary

**Reviewed Files**: 54
**Issues Resolved**: 19

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Cross-Repo Audio URLs in Sound-Pack Manifests | `src/utils/cdnUrl.ts`, `server/routes.ts`, `src/utils/clientPackImporter.ts` | 84 | Sound-pack manifests resolved `sound`/`defines` paths with `new URL(sampleFileName, parsedUrl)`, allowing a manifest on one repository to point to external origins or traverse into another repo via `..`. | Medium | Fixed | Added `isSafeManifestAudioPath` to block `..` traversal, protocol-relative/absolute paths, queries, and cross-origin/cross-repo audio targets before fetching or decoding. |
| Unvalidated WAV Header Math on Scraped Audio | `server/wavAnalyzer.ts` | 28 | `decodeWavBuffer` derived `frameSize` without validating `sampleRate`, `channels`, or `bitsPerSample`, risking division-by-zero or oversized allocations on malformed scraped WAVs, and lacked pre-fetch URL validation. | Medium | Fixed | Added `validateExternalHttpsUrl` check before fetching and enforced strict WAV header bounds (`8000–192000 Hz`, `1–8` channels, `8/16/24/32-bit`, bounded `chunkSize`). |
| Unchecked Repo Tree Paths & Branches | `server/treeFetcher.ts`, `src/utils/cdnUrl.ts` | 47 | Scraped repository trees and HTML-parsed branch names lacked path-traversal/character filtering and entry caps before building CDN URLs. | Medium | Fixed | Validated `ownerRepo`, branch names, and file paths (blocking `..`, control chars, backslashes, and queries), capped trees at `15,000` entries, and stripped dot segments in `buildJsDelivrFileUrl`. |
| Prototype-Pollution Keys & Unbounded Scraped Inputs | `server/metadataHelpers.ts`, `server/scrapersKeyboardBuilder.ts`, `server/scrapersSwitchesDb.ts`, `server/scrapersThereminScores.ts`, `server/curveParser.ts` | 4 | Scraped JSON/EDN/CSV records lacked `__proto__`/`constructor`/`prototype` filtering, variant array caps, SwitchesDB filename path checks, and CSV row caps. | Medium | Fixed | Filtered unsafe object keys in `flattenRecordFields` and `mergeScrapedMetadata`, validated plain objects and capped variants at `60`, rejected unsafe SwitchesDB filenames, and capped CSV rows/lines (`25,000` / `10,000`). |
| Uncompressed Static Assets & Sync Gzip on `/api/scrape` | `server.ts`, `server/routes.ts`, `public/_headers`, `src/utils/catalogHydration.ts`, `src/hooks/useCatalogSync.ts` | 19 | Production Node static serving sent multi-megabyte JSON/JS/CSS uncompressed, `/api/scrape` ran synchronous `zlib.gzipSync` per request, and missing `/data/*` or `/assets/*` paths fell back to `index.html`. | Medium | Fixed | Added bounded pre-cached gzip static serving in `server.ts`, `/healthz`, explicit `404` guards for missing `/api`, `/assets`, and `/data` paths, keep-alive tuning, async gzip + snapshot reuse in `/api/scrape`, and `24h` CDN edge caching with manifest version query busting. |
| Untrusted Host Header in SEO Tags | `server/seo.ts` | 15 | `resolveSiteOrigin` accepted arbitrary `Host` / `X-Forwarded-Host` values when `APP_URL` was unset, allowing spoofed canonical, OpenGraph, and sitemap URLs. | Medium | Fixed | Restricted fallback host resolution to trusted deployment suffixes/localhost (`isTrustedOriginHost` + `ALLOWED_SITE_HOSTS`) and escaped XML/HTML attributes (`escapeXmlAttr`). |
| Missing Production CSP & HSTS on Node Server | `server.ts` | 17 | Edge `_headers` enforced strict CSP, whereas Node/Express production responses omitted `Content-Security-Policy`, `Strict-Transport-Security`, and `Cross-Origin-Resource-Policy`. | Medium | Fixed | Added production-mode `Content-Security-Policy` (`script-src 'self'`), HTTPS `Strict-Transport-Security`, and `Cross-Origin-Resource-Policy: same-origin` in `server.ts`. |
| Redirect Handling on Upstream Fetches | `server/security.ts` | 118 | Server-side scrapes and audio proxy fetches relied on automatic redirect following or left redirect/error response streams open. | High | Fixed | Enforced `redirect: 'manual'` (`fetchResponseSafe`), validated every redirect hop against the HTTPS allowlist and private-IP blocker, and cancelled unused 3xx/error response streams. |
| Inline Script in Content Security Policy | `public/_headers`, `index.html`, `public/theme-init.js` | 24 | Theme initialization ran as an inline `<script>` in `index.html`, requiring `'unsafe-inline'` in `script-src`. | Medium | Fixed | Externalized theme bootstrap into `/theme-init.js` and tightened edge CSP to `script-src 'self'` with `X-Permitted-Cross-Domain-Policies: none`. |
| Unbounded Upstream & Browser Response Buffering | `server/security.ts`, `src/utils/cdnUrl.ts`, `src/audio/acousticEngine.ts` | 68 | Upstream fetches and browser sample pre-fetches could buffer chunked responses without `Content-Length` or keep unbounded `AudioBuffer` caches in memory. | Medium | Fixed | Shared `readResponseBytesWithLimit` streaming caps across server and browser (`5 MB` audio / `2 MB` pack manifest / `8 MB` scrape) and bounded memory audio caches (`48` LRU entries). |
| Trailing-Dot Hostname Normalization & Body Validation | `server/security.ts`, `src/utils/cdnUrl.ts`, `src/utils/clientPackImporter.ts`, `server/routes.ts` | 49 | Host allowlists checked `hostname.toLowerCase()` without stripping trailing DNS dots, and `/api/scrape` accepted arbitrary strings or non-object bodies. | Medium | Fixed | Normalized trailing dots before private-IP and allowlist checks, rejected non-object request bodies, and validated `sourceId` against registered sources (`400` on unknown IDs). |
| Shared Catalog Mutation via Pack Import | `server/routes.ts` | 176 | Custom sound-pack imports via `/api/scrape/import-pack` wrote user-submitted pack metadata into the shared server catalog. | Medium | Fixed | Isolated custom pack imports to the requesting viewer's response and local IndexedDB storage without mutating the shared catalog. |
| Unbounded Proxy & Rate-Limiter Maps Under Heavy Load | `server/proxyCache.ts`, `server/routes.ts` | 37 | Proxy requests hit upstream CDNs without response coalescing, `/api/switches` served uncompressed JSON, and rate-limiter maps lacked an active-key cap. | Medium | Fixed | Added bounded LRU audio proxy caching (`48` entries, `1.5 MB` max/entry) with in-flight deduplication, pre-gzipped `/api/switches` payloads, ETag/304 support, and a `10,000`-key bounded rate limiter. |
| Unused API Key Placeholder in Config | `.env.example` | 1 | `.env.example` retained an unused `GEMINI_API_KEY=` entry even though the app runs locally without AI API keys. | Low | Fixed | Removed `GEMINI_API_KEY=` from `.env.example`, leaving only `PORT=3000`, `APP_URL=`, and `ALLOWED_SITE_HOSTS=`. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Secrets & Credentials | `.env.example`, `src/`, `server/`, `public/` | Zero API keys, OAuth secrets, private tokens, or unrequested personal data exist anywhere in client/server code or static JSON snapshots (only the owner-requested support contact in `CreditsLegalModal.tsx`). |
| Dependency Integrity | `package.json`, `bun.lock` | `bun audit` verified `0` known vulnerabilities across `262` installed packages. |
| Edge & Server Security Headers | `public/_headers`, `server.ts` | Configures `X-Content-Type-Options: nosniff`, `X-Permitted-Cross-Domain-Policies: none`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Resource-Policy`, production HSTS, immutable asset caching, 24h+7d SWR catalog headers, and strict CSP with Cloudflare Web Analytics (`https://static.cloudflareinsights.com` & `https://cloudflareinsights.com`). |
| External Link Rendering | `src/utils/cdnUrl.ts`, `src/components/CreditsLegalModal.tsx`, `src/components/advanced/AdvancedSourceDossierTab.tsx` | All dynamic external links pass through `safeExternalHttpUrl` (blocking `javascript:`, `data:`, control chars, and embedded credentials) with `rel="noopener noreferrer"`. |
| Audio Format Verification | `src/utils/cdnUrl.ts`, `server/proxyCache.ts`, `server/wavAnalyzer.ts` | Proxied and browser-decoded audio files must match RIFF/WAV, ID3/MPEG, OggS, or fLaC magic bytes, stay under 5 MB, pass header bounds (`8kHz–192kHz`, `1–8ch`, `8/16/24/32-bit`), and decode within 12 seconds. |

## PoC Verification

### Cross-Repository Audio Hijack via Sound-Pack Manifest
#### Summary
| Field | Value |
|---|---|
| Issue Type | Cross-Repo / Traversal URL Resolution in Scraped Manifest |
| Impact | Medium |
| Affected File | `server/routes.ts:132`, `src/utils/clientPackImporter.ts:112`, `src/utils/cdnUrl.ts:84` |
| Test Scenario | `POST /api/scrape/import-pack` with `manifestUrl: "https://cdn.jsdelivr.net/gh/user/pack@main/config.json"` containing `{"sound": "../../other/repo@main/clip.wav"}` or `"https://switchesdb.com/clip.wav"` |

#### How It Was Fixed
`isSafeManifestAudioPath` rejects any `sound` or `defines` entry containing `..` traversal segments, `://`, query/hash delimiters, backslashes, or leading slashes, and enforces same-origin plus matching `/gh/<owner>/<repo>@<ref>/` prefix on `cdn.jsdelivr.net`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Manifest JSON is fetched and parsed in `POST /api/scrape/import-pack` (`server/routes.ts:110`) or `importSoundPackClient` (`src/utils/clientPackImporter.ts:79`). | Entry path extracted safely |
| 2 | `resolvedAudioUrl` is constructed and validated via `validateExternalHttpsUrl` and `isSafeManifestAudioPath` (`src/utils/cdnUrl.ts:84`). | Traversal or cross-repo path detected |
| 3 | Guard returns `false` before any WAV fetch or audio decoding executes (`server/routes.ts:132`). | **Handled Safely** — request rejected with HTTP 400 |

---

### Malformed Scraped WAV Header Division-by-Zero / Memory Spike
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unbounded Binary Audio Header Parsing |
| Impact | Medium |
| Affected File | `server/wavAnalyzer.ts:31` |
| Test Scenario | Scraping a corrupted or crafted `.wav` file with `bitsPerSample = 0` or `sampleRate = 0xffffffff` in the `fmt ` chunk |

#### How It Was Fixed
`analyzeRemoteWavDetailed` validates the CDN URL via `validateExternalHttpsUrl` first, and `decodeWavBuffer` rejects any WAV buffer outside `8000–192000 Hz`, `1–8` channels, or `[8, 16, 24, 32]` bits per sample before computing `frameSize` or allocating `Float32Array`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Remote WAV bytes arrive in `decodeWavBuffer` (`server/wavAnalyzer.ts:6`). | `fmt ` chunk fields parsed |
| 2 | Header check at `server/wavAnalyzer.ts:31-41` tests `sampleRate`, `channels`, and `bitsPerSample`. | Out-of-range header fails guard |
| 3 | Function returns `null` prior to `frameSize` division and `Float32Array` allocation. | **Handled Safely** — zero crash or memory spike |

---

### Path Traversal / Prototype Key Injection in Scraped Repository Metadata
#### Summary
| Field | Value |
|---|---|
| Issue Type | Untrusted Tree Path & Object Key Injection |
| Impact | Medium |
| Affected File | `server/treeFetcher.ts:51`, `server/metadataHelpers.ts:4` |
| Test Scenario | Upstream repository tree listing containing `../../etc/secret.json` or JSON metadata with `"__proto__"` keys |

#### How It Was Fixed
`treeFetcher.ts` validates `ownerRepo`, branch names, and every file path with `isSafeRepoPath` (blocking `..`, backslashes, control chars, and queries) while capping tree entries at `15,000`, and `metadataHelpers.ts` skips `__proto__`, `constructor`, and `prototype` keys when flattening or merging metadata.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Tree paths enter `fetchJsDelivrFlatTree` / `fetchGithubHtmlTreeList` (`server/treeFetcher.ts:75`). | Filtered through `isSafeRepoPath` |
| 2 | Metadata records enter `flattenRecordFields` / `mergeScrapedMetadata` (`server/metadataHelpers.ts:6`). | `UNSAFE_KEYS` skipped |
| 3 | Unsafe paths and prototype keys are dropped before entering `switchCatalog` or CDN URL builders. | **Handled Safely** — catalog remains clean |

---

### Spoofed Host Header Injection on SEO Metadata & Sitemap
#### Summary
| Field | Value |
|---|---|
| Issue Type | Untrusted Host Header Reflection |
| Impact | Medium |
| Affected File | `server/seo.ts:33` |
| Test Scenario | `GET /sitemap.xml` or `GET /repository` with header `X-Forwarded-Host: attacker.example` when `APP_URL` is unset |

#### How It Was Fixed
`resolveSiteOrigin` validates `APP_URL` first and restricts fallback host headers to an explicit allowlist (`localhost`, `127.0.0.1`, trusted platform suffixes, or `ALLOWED_SITE_HOSTS`), returning an empty origin and escaping attribute values when an untrusted host is supplied.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request with `X-Forwarded-Host: attacker.example` reaches `/sitemap.xml` or `*` fallback (`server/seo.ts:67`, `server.ts:152`). | Enters `resolveSiteOrigin(req)` |
| 2 | `isTrustedOriginHost('attacker.example')` checks localhost, trusted suffixes, and `ALLOWED_SITE_HOSTS` (`server/seo.ts:15`). | Returns `false`; `resolveSiteOrigin` returns `''` |
| 3 | `injectAbsoluteSeoUrls` skips rewriting when `origin === ''`, and `/sitemap.xml` emits relative paths (`server/seo.ts:54,67`). | **Handled Safely** — spoofed domain is never reflected |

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
| 1 | Request arrives at `GET /api/audio-proxy` (`server/routes.ts:194`). | Initial URL validated against length cap, HTTPS, and host allowlist |
| 2 | `fetchAudioProxyCached` calls `fetchBytesSafe` -> `fetchResponseSafe` (`server/security.ts:106`) with `redirect: 'manual'`. | Redirect response is intercepted and its body stream cancelled |
| 3 | `Location` target resolves to `http://169.254.169.254/...` and enters `validateExternalHttpsUrl` (`server/security.ts:30`). | **Handled Safely** — rejected immediately before any internal request is made |
