# Security Summary

**Reviewed Files**: 26
**Issues Resolved**: 6

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Redirect Handling on Upstream Fetches | `server/security.ts` | 98 | Server-side scrapes and audio proxy fetches relied on automatic redirect following without validating intermediate `Location` targets. | High | Fixed | Switched to manual redirect handling (`fetchResponseSafe`) that validates every redirect hop against the HTTPS allowlist and private-IP blocker. |
| Unbounded Upstream Response Buffering | `server/security.ts` | 60 | Upstream text/audio responses were buffered in memory before verifying payload size when `Content-Length` was omitted or spoofed. | Medium | Fixed | Added streaming byte-limit enforcement (`readBodyWithLimit`) in both server scrapers and the browser pack importer (`readResponseBytesWithLimit`). |
| Shared Catalog Mutation via Pack Import | `server/routes.ts` | 199 | Custom sound-pack imports via `/api/scrape/import-pack` wrote user-submitted pack metadata into the shared server catalog. | Medium | Fixed | Isolated custom pack imports to the requesting viewer's response and local IndexedDB storage without mutating the shared catalog. |
| Unthrottled Scraping & Proxy Endpoints | `server/routes.ts` | 66 | Repeat calls to `/api/scrape` could trigger concurrent duplicate upstream scrapes and unthrottled proxy traffic under heavy viewer load. | Medium | Fixed | Added per-IP sliding-window rate limits, in-flight scrape deduplication, a 60-second source cooldown, and ETag/SWR catalog caching. |
| Unchecked Audio Fetch Allowlist in Browser | `src/audio/acousticEngine.ts` | 122 | Browser sample pre-fetching verified only `https://` after response rather than checking the CDN audio allowlist beforehand. | Low | Fixed | Added pre-fetch and post-redirect `isAllowedCdnAudioUrl` validation, an 8-second abort timeout, and `credentials: 'omit'`. |
| Unused API Key Placeholder in Config | `.env.example` | 1 | `.env.example` retained an unused `GEMINI_API_KEY=` entry even though the app runs 100% locally without AI API keys. | Low | Fixed | Removed `GEMINI_API_KEY=` from `.env.example`, leaving only `PORT=3000`. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Secrets & API Keys | `.env.example`, `src/`, `server/` | Zero API keys, OAuth secrets, or private tokens exist anywhere in client or server code or static JSON snapshots. |
| Edge Security Headers | `public/_headers`, `server.ts` | Configures `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and a strict Content Security Policy across Cloudflare Pages and Express. |
| External Link Rendering | `src/utils/cdnUrl.ts`, `src/components/CreditsLegalModal.tsx`, `src/components/advanced/AdvancedSourceDossierTab.tsx` | All dynamic external links pass through `safeExternalHttpUrl` (blocking `javascript:`, `data:`, and embedded credentials) with `rel="noopener noreferrer"`. |
| Audio Format Verification | `src/utils/cdnUrl.ts`, `server/routes.ts` | Proxied and browser-decoded audio files must match RIFF/WAV, ID3/MPEG, OggS, or fLaC magic bytes, stay under 5 MB, and decode within 12 seconds. |

## PoC Verification

### Redirect & Private-Address Bypass on Scraping / Audio Proxy

#### Summary
| Field | Value |
|---|---|
| Issue Type | Unsafe Redirect Handling in Outbound Fetch |
| Impact | High |
| Affected File | `server/security.ts:98` |
| Test Scenario | `GET /api/audio-proxy?url=https://github.com/redirect-to-http://169.254.169.254/latest/meta-data/clip.wav` |

#### How It Was Fixed
Outbound fetches in `server/security.ts` now use `redirect: 'manual'` inside `fetchResponseSafe` and pass every redirect `Location` URL through `validateExternalHttpsUrl` before issuing the next hop.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request arrives at `GET /api/audio-proxy` (`server/routes.ts:206`). | Initial URL validated against HTTPS + host allowlist |
| 2 | `fetchBytesSafe` calls `fetchResponseSafe` (`server/security.ts:98`) with `redirect: 'manual'`. | Redirect response is intercepted instead of auto-followed |
| 3 | `Location` target resolves to `http://169.254.169.254/...` and enters `validateExternalHttpsUrl` (`server/security.ts:28`). | **Handled Safely** — rejected immediately before any internal request is made |

---

### Cross-Viewer Catalog Poisoning via Custom Sound-Pack Import

#### Summary
| Field | Value |
|---|---|
| Issue Type | Shared State Mutation from User Input |
| Impact | Medium |
| Affected File | `server/routes.ts:199` |
| Test Scenario | `POST /api/scrape/import-pack` with `{ manifestUrl: "https://cdn.jsdelivr.net/gh/user/repo/config.json", switchName: "Custom Pack" }` followed by `GET /api/switches` from another viewer |

#### How It Was Fixed
Removed global `upsertScrapedSwitch` mutation from `/api/scrape/import-pack` (`server/routes.ts:199`) and rejected protocol-relative or backslash paths (`server/routes.ts:147`).

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Caller submits `manifestUrl` and `switchName` to `POST /api/scrape/import-pack` (`server/routes.ts:125`). | Rate-limited and schema-validated |
| 2 | Server validates manifest host, JSON shape, and resolved audio path (`server/routes.ts:130-156`). | Non-allowlisted hosts or invalid extensions rejected |
| 3 | Enriched profile is returned only in the caller's response (`server/routes.ts:200`) and stored in that browser's IndexedDB (`src/hooks/useCatalogSync.ts:157`). | **Handled Safely** — global `switchCatalog` remains untouched for all other viewers |
