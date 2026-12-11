# Beta responsiveness check — 5 September 2026

**Verdict: responsive overall in the tested deployment. The main opportunity is the homepage entrance animation, which delays the largest visible paint on slower mobile devices.** No functional blocker was found in the tested navigation, search, settings or lightbox flows.

## Environment and method

Tested the live https://beta.thatjoshguy.me deployment, with its real CMS, feature flags, CDN and shop catalogue. No application code, deployment settings or shared data was changed. Preferences were changed only in isolated test-browser sessions, which were closed afterwards.

- Chrome, desktop viewport 1440×1000 and mobile emulation 390×844 at 3× pixel density with touch enabled.
- Mobile performance: 1.6 Mbps download, 0.75 Mbps upload, 150 ms configured network latency, 4× CPU slowdown. Chrome throttling was checked independently with a deliberately slow request.
- New isolated browser context and disabled browser cache for each performance sample. Server/CDN caches and server cold starts were not controlled; the HTML responses reported `x-vercel-cache: MISS`.
- Three mobile runs per measured route; one desktop run per route. Paint observations lasted eight seconds after DOMContentLoaded on mobile and four seconds on desktop. Transfer totals cover this initial window, not a complete scroll through every lazy-loaded asset.
- Six pages checked at 320, 390, 768 and 1440 pixel widths. Axe WCAG 2 A/AA and WCAG 2.1 AA checks run on the mobile layouts.
- PerformanceObserver measured LCP, layout-shift session windows, long tasks and selected Event Timing interactions. These are small lab samples, **not field Core Web Vitals, a field INP score, real iOS/Safari testing, or concurrent-user capacity testing**.

## Loading results

| Page | Desktop LCP (one run) | Mobile LCP median (range) | Mobile first content median | Mobile maximum CLS | Initial mobile transfer |
| --- | ---: | ---: | ---: | ---: | ---: |
| Home | 1.32 s | **3.56 s** (3.56–3.56) | 0.90 s | 0.0031 | 393 KiB |
| Blog index | 0.56 s | **1.94 s** (1.88–2.00) | 0.96 s | 0.0023 | 372 KiB |
| Unit 3 Careers article | Unavailable | **1.89 s** (1.74–1.96) | 1.40 s | 0.0314 | 471 KiB |

The desktop article produced no LCP entry in this collector; its first contentful paint was 0.33 s. Missing LCP is not treated as zero. Navigation response-start times across the twelve samples were 74–158 ms from this test location; do not extrapolate these to worldwide or cold-start performance.

For comparison, the standard good thresholds are LCP ≤2.5 s and CLS ≤0.1 at the 75th percentile of real visits. The blog and article lab samples are comfortably within those thresholds; the homepage LCP is in the improvement range. Source: [web.dev thresholds](https://web.dev/articles/defining-core-web-vitals-thresholds).

### Homepage animation investigation

The LCP element was a character in the animated “Josh Skinner” heading. Repeating the same throttled mobile test with the browser's reduced-motion preference produced **0.92 s and 1.10 s LCP**, with approximately the same 393 KiB initial transfer. This strongly suggests the entrance animation/hydration-dependent reveal is the main reason the heading registers late, rather than a slow server response.

The local stylesheet corroborates this: hero text begins transparent until `hero-launch-ready`, followed by entrance animations and a staggered font-weight sweep. A useful next change would keep the main heading readable from the first paint and animate it without holding back its initial visibility. This diagnosis is supported by the comparison, but a single CSS change has not been isolated or deployed.

## Layout and functional checks

All six routes returned HTTP 200: Home, Blog, Unit 3 Careers, Settings, Shop and Contact.

- **24 viewport checks passed:** no page-level horizontal overflow at 320, 390, 768 or 1440 pixels.
- **No uncaught page JavaScript errors** in the final performance or layout samples; no HTTP 4xx/5xx responses in the measured initial-load resource sets.
- **No automated accessibility violations** in the six sampled mobile pages. This does not replace a full manual accessibility review.
- Background request logs include `ERR_ABORTED` RSC prefetch and telemetry requests around navigation/context teardown. There were no HTTP error responses in the measured resource sets; the corresponding page navigations were tested separately.
- Mobile Home → Blog navigation worked (0.88 s from scripted click to visible listing).
- Live blog search returned HTTP 200 and matching results (1.11 s end-to-end, including debounce/network/rendering). Clearing it restored the listing.
- Dark theme and the Compact reading-layout menu worked and survived reload.
- Article images opened the lightbox; Escape closed it and restored focus. The dialog fit the mobile viewport.
- The shop rendered the real product catalogue rather than its unavailable fallback. Checkout and external contact actions were not submitted.

## Interaction responsiveness

With 4× CPU slowdown and the same mobile network setting, repeated touch Event Timing samples were:

| Action | Measured event duration range |
| --- | ---: |
| Theme toggle | 56–112 ms |
| Open/close image lightbox | 48–120 ms |

These touch samples are below the 200 ms good interaction threshold. One initial keyboard lightbox interaction in the broader functional run recorded 256 ms; the repeated touch measurements were faster. This small scripted set cannot establish production INP. End-to-end automation timings include scrolling, debounce and network waits, and should not be confused with input-to-paint latency.

## Evidence

- [Performance samples](performance.json)
- [Reduced-motion comparison](reduced-motion.json)
- [Layout, accessibility and functional checks](functional.json)
- [Touch interaction timings](interaction-timing.json)
- [Mobile home](layout-home.png), [mobile blog](layout-blog.png), [mobile article](layout-blog-unit-3-careers.png), [mobile settings](layout-settings.png), [mobile shop](layout-shop.png)

An initial metrics-collector run was discarded after fixing an observer's handling of text nodes. The retained performance JSON and screenshots come from the corrected repeat run.
