# SESL9 design system audit

12 December 2026 · TJG Website · beta baseline `a1267fd` · local production build on port 3000

## Implementation follow-up

The three passes below describe the original findings. The following changes are in the local production build. The rich-blog renderer, schema and editorial content were outside this work.

| Pass | Changes and evidence |
| --- | --- |
| Interaction | The [compact header](fixed-webkitsettings844.png) reserves space, quick taps release independently, and [keyboard search](fixed-chromiumfind.png) scrolls the active option inside the popup. Search controls use 44px targets. Blur follows the site preference and the browser's reduced-transparency setting where supported. |
| Motion and components | Overlays follow actual exits and handle reduced motion. The toolbar uses its own press and release springs and switches between 19px and 20px titles. [All five swatches fit at 320px](latestwebkit.png). Home uses shared row types. Shop and errors use the shared empty state. [The Blog index](fixed-chromiumblog.png) places live copy below the artwork. Search and menu glyphs are shared. |
| Performance | The two code-font preloads were absent from the new Settings waterfall. Both engines fetched the 67,656-byte One UI subset. Offscreen marquees and loading dots paused and resumed. Six press-state changes on a Playground button produced zero corner geometry reads in each engine, down from six. SESL skips the legacy mobile indicator and hidden blur layers. Playground now has two edge overlays. The retired Twidget image URL resolves to the existing project cover. Both engines decoded the image. |

The production build, typecheck, scoped lint, 197 unit tests and 64 browser checks passed across runs, including a rerun with the current admin menu label. [Interaction tests](../../../tests/browser/sesl-interactions.spec.ts) run in both browser projects. Headless mobile WebKit is the available approximation for iPhone Safari. Physical Safari and Samsung Internet still need a hardware check, especially the system status-bar seam and sustained frame times.

## Colour changes made during the audit

Dark Coral, Mint and Lilac now sit close to black. Their panels retain a little colour at roughly the brightness of the standard SESL surface. Blue and Mono keep the original black canvas and neutral panels. Light surfaces and all five decorative accent swatches are unchanged. The tints are site-specific choices.

| Dark palette | Canvas before → now | Panel before → now |
| --- | --- | --- |
| Blue and Mono | `#000000` unchanged | `#17171a` unchanged |
| Coral | `#1a0f0f` → `#080304` | `#251a1a` → `#1b1416` |
| Mint | `#0a1414` → `#020706` | `#1a2525` → `#111b1a` |
| Lilac | `#120f1a` → `#060309` | `#1f1a25` → `#18141e` |

With the site forced to Dark and Mint, **only changing the OS** used to turn the switch blue. The dark media selector outranked the accent aliases. White text on the article action dropped to 3.09∶1. The shared fill now stays `#21817a` at 4.68∶1, while small values use a brighter Mint. Small descriptions and category labels use the SESL text4 role. The colour picker uses the shared One UI Selected glyph with dark ink on the swatches.

| Before, light OS | Before, dark OS | After, dark OS |
| --- | --- | --- |
| ![Mint on a light OS](mint-light.png) | ![Blue switch on a dark OS](mint-dark.png) | ![Mint on a dark OS](mint-fixed-dark.png) |

[Palette data](../../../lib/themeColors.ts) feeds the first paint, Settings previews and Playground. [Active SESL roles](../../../app/styles/sesl-tokens.css) resolve once, separately from the raw Android swatches. The browser toolbar follows the canvas via a single theme-colour tag. [Regression coverage](../../../tests/browser/theme-colors.spec.ts) exercises both OS preferences, explicit Light and Dark, Auto changes, all five accents, previews, contrast and a saved selection with hydration blocked. The text checks cover the page, panel and white-on-fill pairs. They do not guarantee contrast over every image or translucent surface.

## What to keep

The useful distinction in SESL is what happens when a person touches an item. A navigation row opens a destination. A choice opens a set of values and shows the current one. A switch row toggles once, with its indicator drawing the state. A row with an independently actionable switch needs two focus targets. Group boundaries, dividers, typography and feedback then follow the role.

The site's [row components](../../../app/components/ui/Rows.tsx), menu, shared cards and radio controls already support this approach. The 34px expanded title, 17/12px list hierarchy, 52px minimum row, 32×20 switch, 24px action artwork, 52px search plate and resource-derived loading dots are useful anchors. Keep the separate expanded and compact title fades, intent prefetch, mobile width cap and WebKit-safe home mesh. Preserve the fallback skin while migrating consumers.

## First pass · visible and reproducible

| Priority and evidence | Cause and recommended acceptance check |
| --- | --- |
| **1. Landscape overlap** · At 844×390 the compact controls occupy y=27–75 while the first category occupies y=16–60. [Settings in WebKit](webkitsettings-land.png) · [Contact in Chrome](chromiumcontact-land.png) · [Blog in WebKit](webkitblog-land.png) | [useSeslAppBar](../../../app/components/useSeslAppBar.ts) returns zero expanded height below 441px. [TopAppBar](../../../app/components/TopAppBar.tsx) removes the space while keeping the floating controls. Reserve the compact host and safe area on ordinary pages. Keep intentional full-bleed artwork separate. Test 440/441px, rotate both ways and ensure the first action is reachable before scrolling. |
| **2. Stuck press** · Tap Blur effects then Corner smoothing inside 150ms. [The first row stays shaded](chromium-switches.png) and scaled to .99 after 750ms. Primary then Secondary in Playground leaves the same pressed class after 650ms. Both engines reproduced it. | [PressFeedback](../../../app/components/ui/PressFeedback.tsx) clears the previous release timer after losing its element. Track release per element. A second press on the same item should restart its hold. Release on cancellation, blur and unmount. Test different and repeated taps and assert that no pressed class survives release. Keep the short recoil. |
| **3. Effects preferences leak** · With Blur effects off, WebKit tabs and both engines' article search and popup retained a 24px filter. With reduced transparency emulated in Chrome, tabs, the search button and search bar retained a 40px filter. | [Base styles](../../../app/styles/shared.css), [search](../../../app/blog/FloatingSearchBar.css), [article search](../../../app/blog/PostSearchBar.tsx) and the [skin](../../../app/styles/sesl-skin.css) have competing rules. Default every plate to an opaque fill with a static rim. Opt into filtering in one place only when both preferences allow it. Check computed standard and prefixed filters in open and closed states. Preserve the upper fade. |
| **4. Search loses the selected result** · At 320×640 search the One UI Design Kit post for “design” and press Down three times. “Turn it into code” was selected at y=607–686 while the [popup ended at 560](chromium-results.png), with scrollTop still zero in both engines. | [PostSearchBar](../../../app/blog/PostSearchBar.tsx) updates the active ID. Scroll the nearest result container just enough to expose the option, without moving the article. Verify Up, Down, wrap and Enter. The input had about 80px of room. Keep the glyphs small but enlarge the 24px clear and 32px step targets and compact the count. |

## Second pass · motion and shared components

- **Overlays.** With reduced motion, the dialog remained open for about 306ms in Chrome and 329ms in WebKit after dismissal. At 900px wide it faded in and slid out. [ConfirmDialog](../../../app/components/ui/ConfirmDialog.tsx), [Menu](../../../app/components/ui/Menu.tsx) and [Toast](../../../app/components/Toast.tsx) use separate close timers. The toast releases after 150ms while the scale exit lasts 220ms. Use completion events with cancellation and a fallback, restore focus immediately for reduced motion and pair tablet fade with fade. Verify dismissal during entry and immediate reopen.
- **Navigation and typography.** The tall 20px title override precedes the equal-specificity 19px base in [typography](../../../app/styles/sesl-typography.css). Tall screens still measured 19px. Put the override after the base. In [global styles](../../../app/globals.css) replace broad transitions with the intended properties. Check child entrance animations in [shared styles](../../../app/styles/shared.css) as well as the page wrapper. Each navigation should have one owner for the entrance, with persistent glass and interruptible title changes.
- **Fit by available space.** At 699→700px viewport width Settings went from one 560px column to two roughly 284px columns. The accent strip needed about 420px and hid Mono even at 390px. Base the split on available content width and let swatches wrap or provide a clear scroll cue. Test a 320px viewport and enlarged text.
- **Artwork.** The magnifier is repeated in [the mobile button](../../../app/components/MobileSearchFab.tsx), [site search](../../../app/blog/FloatingSearchBar.tsx) and [article search](../../../app/blog/PostSearchBar.tsx). The clear glyphs also differ. Use one vector per role and compare the filled cross and disk to the SESL bottom-search clear drawable at 1×, 2× and 3×. Keep intentional brand marks. The [Blog cover](chrome-390-light-true-_blog.png) repeats the title embedded in the artwork behind live text. Prefer a text-free crop with a local scrim or place the title underneath. Check contrast on the actual crop.
- **Shared use.** Migrate remaining Home facts to information rows and destinations to navigation rows. Reuse the empty state for the Shop fallback and error pages where appropriate. Playground should render the production component with the same props. Give demo-only chip and button variants a real consumer before adding more. Keep editorial content independent.

## Performance evidence

Vercel Web Analytics and Observability for the website project, 5 Dec 00:00 to 12 Dec 00:00 UTC, seven complete days. Hostnames were filtered separately. College editions were excluded. Traffic includes deployments from before this audit.

| Host | Page views | Desktop | Mobile | Unclassified |
| --- | ---: | ---: | ---: | ---: |
| tjg.gg | 185 | 100 | 68 | 17 |
| beta.tjg.gg | 50 | 35 | 15 | 0 |

Home (86), article pages (41) and Blog (21) account for **148 of 185 production views**. Start performance work there. Production included 49 Chrome Mobile, 8 Samsung Browser and 1 Mobile Safari view. Beta had 8 Mobile Safari and 7 Chrome Mobile views. These are small samples. Keep testing both engines.

| Route | Production function p75 TTFB · invocations | Beta function p75 TTFB · invocations |
| --- | ---: | ---: |
| Home | 90ms · 8,652 | 1,587ms · 10 |
| Article | 178ms · 219 | 336ms · 42 |
| Blog | 107ms · 107 | 62ms · 54 |
| Settings | 41ms · 123 | 41ms · 40 |

The query used `vercel.function_invocation.ttfb_ms`. Beta Home had three cold invocations at 1,666ms p75 and seven hot at 241ms p75. Production Home had 65 cold at 1,294ms p75 and 8,556 hot at 89ms p75, plus 31 prewarmed invocations. This warrants checking cold starts as more samples arrive. Invocation counts can include automated traffic and prefetches. They cannot be compared one-for-one with views or used to infer animation smoothness. Vercel required Speed Insights Plus for the field vitals query. No visitor LCP, INP or CLS figures were available through it.

In local Chrome at 390×844, DPR 3, with 4× CPU throttling, twelve 1.35-second scripted scrolls covered Home, Settings and the article. Each page ran twice normally and twice with filters disabled. The 95th percentile animation-frame interval stayed near 17ms, with zero or one interval over 32ms per run. There was no clear benefit to stripping out glass in this test. Home recorded five startup long tasks of 60–146ms and the article one at 218ms. Attribution needs a trace. A desktop CPU slowdown cannot reproduce phone GPU, memory or thermal constraints.

## Third pass · reduce work without changing the look

1. **Defer code fonts.** Two Google Sans Code preloads from [the root layout](../../../app/layout.tsx) accounted for 38,508 + 34,948 = **73,456 encoded bytes** even on Home and Settings. Scope them to code or disable preloading. Keep the 67,656-byte One UI subset eager. Verify the cold waterfall and check an article with code.
2. **Stop invisible work.** The skin hides the sliding indicator but [NavigationClient](../../../app/components/NavigationClient.tsx) still measures it and observes layout. Skip just that machinery in SESL mode. Four Home marquees continued offscreen and [LoadingAnim](../../../app/components/LoadingAnim.tsx) only checks document visibility. Pause by viewport visibility. Verify resume without a jump and preserve intent prefetch.
3. **Remove duplicates.** Playground rendered four progressive overlays because the layout already supplies the pair. Avoid constructing hidden blur layers in the SESL path. Profile [corner smoothing](../../../app/components/CornerSmoothingManager.tsx) before changing it. The broad class and style observer can revisit geometry on presses. Invalidate on size, radius and shape changes only if the trace confirms a cost.
4. **Measure on real hardware.** Repeat route switching, scroll, rapid taps, search and rotation on a modest Android phone, Samsung Internet and iPhone Safari. Check the system status-bar seam on device. Capture frame times and paint work separately from server latency. Add the first-pass interactions to both browser projects.

## Scope and references

Compared the [local SESL research](../../sesl-research/) with Samsung Voice Recorder 21.5.95.41 resources and cached SESL libraries. Android sizes are reference values. Browser zoom, safe areas, keyboard focus and interruptible navigation need their own tests. The earlier checklists include work already shipped.

Baseline checks used headless Chrome and Playwright WebKit with the redesign enabled, including high-density mobile, short landscape and desktop layouts. Routes included Home, Settings, About, Blog, an article, Contact, Playground and the unavailable-catalogue Shop fallback. Live product cards, physical Safari and Samsung Internet were not verified. The baseline server also reported an invalid response for `/images/projects/twidget-nologo.png`. See the follow-up above for the local fix and updated captures.
