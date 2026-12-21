# Website performance checks, 21 December 2026

Measured on a local production build against beta a816d12. These are lab observations. Validate real-user LCP, INP and CLS by route and browser after rollout.

## Reproduction

- Use the same published content, cold browser contexts, 390 × 844 viewport, 3× pixel ratio and touch input. On /blog, wait 2.3 seconds after the first card appears. Sum encodedBodySize for Next static JS and CSS resources. This excludes documents, RSC payloads, images and fonts.
- Chromium went from 351,075 to 298,560 bytes. WebKit went from 351,672 to 299,096 bytes. Tap the first card, wait for the visible article heading and navigate Back. The updated build took 129 and 126 ms in Chromium and 151 and 111 ms in WebKit. All four Back navigations succeeded. This small sample checks that the first link stays warm. It cannot establish an improvement in latency.
- On Home and Settings, count new ResizeObserver registrations on .main-content and MutationObserver registrations on body for class and style. After initial layout, scroll 200 px in 40 steps. Each engine previously registered 40 of each per route and now registers zero. The browser performance suite covers Settings.
- With Flex enabled on Contact, inspect document.fonts and network resources. Each engine used the Latin file (2,405,324 bytes) alongside the existing local fallback. Requesting Ω via document.fonts.load fetched the full 5,733,256-byte face. This verifies on-demand loading. Mixed-script pages can download both files.

## Rollout

- OneUISansFlex is public. The site checks the feature flag per request and revalidates the public main revision every minute. Font bytes come from commit-pinned jsDelivr URLs with a raw GitHub fallback. Allow both hosts in any external font-src policy. Remove the obsolete ONE_UI_SANS_FLEX_TOKEN from deployment settings once older deployments no longer need it.
- Keep the existing content revalidation window until CMS invalidation covers all related changes, including taxonomy edits. The bounded article cache stores only pure transformations keyed by exact source. Site edition, visibility and flag decisions remain request-specific.
- A separate Cache Components build exposed duplicate font preloads and retained hidden Settings content during navigation. Leave it disabled until route lifecycle, Back navigation and preload tests pass with it enabled.
- For the optional authoring tests set RICH_BLOG_ADMIN_ROOT to a matching TJG-Admin checkout with installed dependencies. The verification checkout used d2f03d4. Older editors with a flat toolbar lack the Insert menu used by these tests.

## Follow-up on beta

The Western and extended Latin files are generated from the public Latin WOFF2. Both retain the six axes, all applicable OpenType layout features and combining marks. The Western file is 1,404,776 bytes. The extended file adds 1,763,012 bytes when needed. A page using both therefore transfers 762,464 more font bytes than with the single Latin file. Other scripts can still load the full face.

The layout checks the feature flag before looking up a revision. It waits at most 50 ms for that lookup. On timeout it uses the bundled revision and lets the lookup finish in the background. A newly resolved revision uses the upstream Latin face until its corresponding subsets are committed. Hashed subset files are immutable. The old font endpoint is still available for older clients.

To refresh, use Python with FontTools and Brotli installed. Pass the full commit SHA from OneUISansFlex to the generator.

```sh
python3 scripts/subset-flex.py "$FLEX_COMMIT"
```

Review the manifest and generated files together. Check ordinary Latin, decomposed accents, extended Latin, Greek, keyboard shortcuts, all six axes and the playground. In Chromium, FontFaceSet.load can explicitly request every overlapping range. Inspect rendered text and the network log to measure actual demand.

The article image candidates include 1600, 2400 and 2880 px. Lazy images can use their rendered width via sizes=auto. Eager images retain responsive estimates and the viewer still uses the original. The colour editor loads when opened. Settings and Playground own their shared preference styles.

The post webhook also accepts category and tag changes. See [the revalidation contract](revalidation-contract.md). Keep the one-minute fallback and request-specific edition and flag logic. Global Cache Components remains disabled for the navigation and preload reasons above.
