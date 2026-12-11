# SESL9 / One UI 9.5: app bars, toolbars and headings

Research date: 2026-12-11. Research only; no application implementation changed.

## Executive findings

1. SESL's default extended title is a separate, centered **34sp / 600** TextView, not a title continuously shrinking into the toolbar. It fades and moves with parallax. A separate **19sp / 700** toolbar title fades in; **`values-h441dp` overrides that to 20sp**, and the toolbar from 56dp to 60dp, with a 64dp padded height.
2. With a subtitle, the extended title becomes **30sp**, subtitle **15sp / 600**; collapsed title becomes **18dp**, subtitle **13dp / 600**, with a −3dp subtitle top margin. The site's expanded-subtitle token currently says 400.
3. The inspected 9.5 code calculates expanded height from a piecewise **full-window-height** function, then multiplies by window height excluding system bars. It does not simply use the packaged `sesl_appbar_height_proportion` XML values, `39vh`, or the site's `max(25vh, 180/280px)`.
4. `sesl_appbar_extended_title_text_view_height = 105dp` exists, but the inspected 9.5 title layout is `wrap_content`, and searches of the inspected Java sources found no consumer beyond resource declarations. **Do not force a 105px text box based on the resource name alone.**
5. 9.5 supports a further state after collapse: the app-bar spacer scrolls away, the compact title disappears, and the controls survive on floating 48dp-high capsules. Native backgrounds are state-dependent, not permanently blurred circles.
6. `SeslBlurHeaderBehavior` / `SeslBlurScrollingBehavior` are named in resources, but their executable implementations were not found in the inspected app sources or pinned material JAR. Their exact policies are **unverified**. The newer `FloatingToolbarLayout`, projection backgrounds and blur-elevation policy are directly inspectable and should not be conflated with those class names.
7. Default app-bar elevation and its animation duration are **both zero**. A universal shadow/divider appearing whenever `scrollY > 0` is not established by this reference.

## 1. Evidence, notation and scope

### Source register

Short source IDs below always refer to these exact files. Line references refer to the local decompiled files, not original Samsung source. Resource names are stable evidence even when Java identifiers are obfuscated.

| ID | Exact source |
|---|---|
| D | [Voice Recorder 9.5 dimensions](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml) |
| S | [Voice Recorder 9.5 styles](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/styles.xml) |
| C | [Voice Recorder 9.5 colors](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml) |
| H441 | [Height ≥441dp dimension overrides](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values-h441dp/dimens.xml) |
| AL | [Voice Recorder AppBarLayout.java](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/google/android/material/appbar/AppBarLayout.java) |
| CT | [Voice Recorder CollapsingToolbarLayout.java](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/google/android/material/appbar/CollapsingToolbarLayout.java) |
| OL | [Voice Recorder offset listener q9/q.java](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/q9/q.java) |
| HF | [9.5 app-bar height helper uf/b.java](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/uf/b.java) |
| TB | [Voice Recorder Toolbar.java](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/appcompat/widget/Toolbar.java) |
| FT | [Voice Recorder FloatingToolbarLayout.java](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/google/android/material/oneui/floatingactioncontainer/FloatingToolbarLayout.java) |
| SP | [9.5 floating-toolbar slot provider qa/a1.java](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/qa/a1.java) |
| BG | [9.5 capsule background qa/f1.java](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/qa/f1.java) |
| PR | [9.5 projection background qa/t.java](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/qa/t.java) |
| BE | [Floating blur elevation policy na/b.java](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/na/b.java) |
| BC | [Blur curve constants l/c.java](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/l/c.java) |
| AC | [Floating animation config qa/a.java](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/qa/a.java) |
| FC | [Toolbar-specific animation config qa/b1.java](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/qa/b1.java) |
| UP | [Local upstream AppBarLayout source](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/upstream/AppBarLayout.java) |
| JAR | [Pinned material JAR, supporting comparison only](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/upstream/material-pinned.jar) |
| WEB | [Current website TopAppBar.tsx](/Users/tjg/Development/TJG-Website/app/components/TopAppBar.tsx) |
| TOK | [Current SESL tokens](/Users/tjg/Development/TJG-Website/app/styles/sesl-tokens.css) |
| TYPE | [Current typography](/Users/tjg/Development/TJG-Website/app/styles/sesl-typography.css) |
| SKIN | [Current legacy-class SESL skin](/Users/tjg/Development/TJG-Website/app/styles/sesl-skin.css) |
| SH | [Current shared styles](/Users/tjg/Development/TJG-Website/app/styles/shared.css) |
| UIC | [Current top-app-bar hero styles](/Users/tjg/Development/TJG-Website/app/styles/ui-components.css) |
| UI | [Current reusable UI styles](/Users/tjg/Development/TJG-Website/app/styles/ui.css) |

Primary evidence is the Voice Recorder 21.5.95.41 fork: AppCompat reports 2.0.25-sesl9 and material reports 2.0.27-sesl9. Gallery 9.5 independently has equivalent extended-title formulas in [defpackage/qz.java](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/defpackage/qz.java), lines 40–143, but it contains the same decompiler control-flow damage. Pinned/upstream material is corroboration, **not proof that every newer APK branch is identical**.

No phone UI interaction, APK installation, browser work or live visual measurement was performed. The failed One UI Web project was not consulted. The desktop `webroot` imitation is explicitly secondary behavioral inspiration.

### Units and confidence

- Preserve original `dp`, `sp`, and `px` in evidence. For baseline CSS, 1dp ≈ 1 CSS px and 1sp ≈ 1 CSS px at normal text scale is a porting convention, not a physical-pixel identity.
- Samsung occasionally declares text dimensions in **dp**, not sp; those are marked explicitly below.
- Android colors are `#AARRGGBB`; CSS hex in this document is `#RRGGBB` / `#RRGGBBAA`.
- High = resource or direct code, with coherent control flow. Medium = corroborated formula, inherited appearance, or an Android→web adaptation. Unknown = not verified; do not silently turn it into a requirement.
- CSS line-height values currently in TYPE are **web choices**. Android uses font metrics/includeFontPadding and line-spacing extras; no universal matching CSS line-height was verified.

## 2. Geometry and expanded/collapsed heading typography

### Exact values

| Element | Value / state | Evidence |
|---|---|---|
| Extended screen title | 34sp, `sec`, normal style, weight 600 | D `sesl_appbar_extended_title_text_size`; S 3832–3842 `TextAppearance.Design.CollapsingToolbar.Expanded[.Inverse]` |
| Extended title with subtitle | 30sp, same title appearance/weight | D `sesl_appbar_extended_title_text_size_with_subtitle`; CT 445–466, 924–945 |
| Extended subtitle | 15sp, weight **600 inherited** from ActionBar.Subtitle, `sec` | S 491–497 and 3844–3850; D `sesl_appbar_extended_subtitle_text_size` |
| Title/subtitle gap | 4dp | D `sesl_appbar_extended_title_and_subtitle_padding` |
| Extended title horizontal padding | 24dp per side | D `sesl_appbar_extended_title_padding`; title layout |
| Extended multi-line extra spacing | −3dp, multiplier 1.0 | D `sesl_appbar_extended_title_extra_line_space`; title layout |
| Extended text max lines | Normally 2 title lines; subtitle 1 line; title end-ellipsized | CT 933–939; title layout |
| Special one-line title | Title with subtitle when height proportion ≈0.3 | CT 933–945; branch exists, but no 0.3 result in the inspected current default HF table |
| Named extended title view height | 105dp resource, **no verified active consumer** | D `sesl_appbar_extended_title_text_view_height`; title layout uses `wrap_content`; source-wide search found only resource declarations |
| Compact title | 19sp / 700 base; **20sp at available-height qualifier h441dp** | D `sesl_toolbar_title_text_size`; H441; S 501–509 |
| Compact title with subtitle | 18dp; weight 700 | D `sesl_toolbar_title_text_size_with_subtitle`; TB 1563–1595 |
| Compact subtitle | 13dp; weight 600 | D `sesl_toolbar_subtitle_text_size`; S 491–499 |
| Compact subtitle top margin | −3dp | D `sesl_toolbar_subtitle_margin_top`; compact title layout |
| Compact toolbar default height | 56dp base; **60dp at h441dp** | D `sesl_action_bar_default_height`; H441 |
| Toolbar including top padding | 56dp / 0dp top base; **64dp / 4dp top at h441dp** | D `sesl_action_bar_height_with_padding`, `sesl_action_bar_top_padding`; H441 |
| Desktop toolbar top padding | 8dp resource | D `sesl_action_bar_top_padding_desktop`; separate from tablet classification |
| Toolbar title inset, no nav | 28dp start | D `sesl_action_bar_content_inset`, `sesl_toolbar_content_inset`; S 2110–2127 |
| Toolbar title inset, with nav | 60dp start | D `sesl_action_bar_content_inset_with_nav`; S 2121–2122 |
| End inset / title margins | 0dp contentInsetEnd; 0dp titleMargin in base Toolbar | S 2120–2126 |

Layout evidence: [sesl_app_bar.xml](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/layout/sesl_app_bar.xml), and [sesl_action_bar_title_item.xml](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/layout/sesl_action_bar_title_item.xml).

The extended title layout parent fills the available header and centers its vertical title/subtitle stack. Each child is its own TextView. The large title is horizontally centered; the compact title is start-aligned in the toolbar, leaving actual navigation/action widths. Two separate elements are intentional.

### Exact color roles

All aliases below resolve in C; base gray hex values are at C 153–164. Do not equate every subtitle with the site's generic secondary-text role.

| Element / resource chain | Light | Dark | Existing web token |
|---|---|---|---|
| Title/menu: `sesl_action_bar_text_color_title_*`, `...menu_*` → `basic_token_sys_on_surface_container_highest_*` | `#010102` | `#fcfcff` | `--sesl-sys-on-surface-container-highest` / `--sesl-text1` |
| Toolbar subtitle: `sesl_action_bar_text_color_subtitle_*` → `basic_token_sys_on_surface_container_low_*` | `#636368` | `#b7b7bb` | `--sesl-sys-on-surface-container-low` / `--sesl-text4` |
| Extended subtitle: `sesl_extended_appbar_subtitle_*` → same low role | `#636368` | `#b7b7bb` | same as toolbar subtitle |
| Standard toolbar background: `sesl_action_bar_background_color_*` → `basic_token_sys_background_*` | `#f3f3f5` | `#010102` | `--sesl-sys-background`; `--sesl-page-background` deliberately follows website theme |
| Category text: `sesl_list_subheader_text_color[_dark]` → on-surface-container-lowest | `#848487` | `#a3a3a7` | `--sesl-sys-on-surface-container-lowest` |

Color evidence: C 958–966, 1128–1129, 1215–1216. Expanded title inherits the ActionBar.Title text color through S 3832–3842.

### Text scale and overflow

CT 920–939 clamps the no-subtitle extended title's fontScale to at most **1.0**. TB 1585–1595 clamps toolbar fontScale to **1.2**. These are native policies, not instructions to defeat browser zoom. Subtitle-enabled resource sizing follows a different dimension-pixel path, so do not claim all large-title variants use the exact same scale cap.

Recommended web adaptation:

- Keep `--sesl-type-expanded-title = 600 34px/...` and `--sesl-font-family`.
- Correct `--sesl-type-expanded-subtitle` to weight **600**, using existing `--sesl-font-size-sm = 15px`.
- Make `--sesl-type-toolbar-title` responsive: retain 19px compact-height default and use 20px when viewport content height is ≥441 CSS px. Add a dedicated 20px size token, e.g. `--sesl-font-size-toolbar-title-tall`, rather than calling 21px “close enough.”
- New variants: `--sesl-type-expanded-title-with-subtitle: 600 30px/...`; `--sesl-type-toolbar-title-with-subtitle: 700 18px/...`; `--sesl-type-toolbar-subtitle: 600 13px/...`. Reuse existing size tokens 5xl/lg/2xs and color roles.
- Add `subtitle?: ReactNode` to TopAppBar only when implementing this feature; use `.top-app-bar-hero-subtitle` and `.top-app-bar-subtitle` with the above roles.
- Set extended heading padding-inline to `--sesl-space-md-200` (24px), not the existing 48px.
- Use two-line clamping only where it preserves the full accessible name. For browser zoom / long localization, permit the layout to grow rather than clipping controls or capping user zoom.
- Prefer compact-title end ellipsis to an always-running marquee unless that page explicitly needs a marquee. Native compact title layout is maxLines=1 / ellipsize=end; the site's animation is not evidence of SESL behavior.

Confidence: high on resource values and inheritance; medium on CSS equivalents and exact line-box matching.

## 3. Expanded height: the 9.5 helper is authoritative for this APK

### Runtime formula

HF `G(Context)`, lines 253–310:

1. Desktop mode check returns proportion 0.
2. Read current `WindowMetrics.bounds.height`, convert to dp. Call this **F**, full window height.
3. Select `p(F)` from the following table. **Orientation is logged, but not used to select this table.**
4. HF `O(ViewGroup)`, lines 387–404, subtracts status/navigation insets from current metrics height. Call this usable height **U**.
5. AL `getHeightPercent()` and `b()`, lines 417–425 and 471–509, use:
   - default `expandedHeight = trunc(U × p(F) + proportionExtraHeight)` when p ≠ 0;
   - p = 0 falls back to `collapsedHeight`;
   - explicit custom height / custom proportion / layout height take their own branches.

| Full-window height F (dp), lower bound inclusive | p(F) |
|---|---:|
| F < 441 | 0 |
| 441 ≤ F < 545 | .63 |
| 545 ≤ F < 580 | .51 |
| 580 ≤ F < 616 | .48 |
| 616 ≤ F < 655 | .44 |
| 655 ≤ F < 700 | .42 |
| 700 ≤ F < 750 | .395 |
| 750 ≤ F < 780 | .365 |
| 780 ≤ F < 830 | .35 |
| 830 ≤ F < 960 | .33 |
| 960 ≤ F < 1200 | .29 |
| 1200 ≤ F < 1400 | .25 |
| 1400 ≤ F < 1690 | .22 |
| F ≥ 1690 | .20 |

Example (calculation, not measurement): F=900dp, U=852dp gives p=.33 and about 281dp total expanded app bar, before any extra-height customization. The collapse range is derived from this geometry, not an unrelated 530px constant.

AL 356–360 also has a custom-proportion fallback of **.39**, but that is not the normal HF-selected proportion. Do not confuse them.

### Packaged XML proportion table: real resources, different evidence

D `sesl_appbar_height_proportion = 0.0`. Additional packaged qualifiers:

| Resource directory | Value |
|---|---:|
| [values-h639dp-port](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values-h639dp-port/dimens.xml) | .48 |
| [values-h696dp-port](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values-h696dp-port/dimens.xml) | .43 |
| [values-h780dp-port](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values-h780dp-port/dimens.xml) | .36 |
| [values-h960dp-port](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values-h960dp-port/dimens.xml) | .25 |
| [values-h580dp-land](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values-h580dp-land/dimens.xml) | .51 |
| [values-h640dp-land](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values-h640dp-land/dimens.xml) | .475 |
| [values-h670dp-land](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values-h670dp-land/dimens.xml) | .45 |
| [values-h710dp-land](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values-h710dp-land/dimens.xml) | .425 |
| [values-h750dp-land](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values-h750dp-land/dimens.xml) | .40 |
| [values-h800dp-land](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values-h800dp-land/dimens.xml) | .37 |
| [values-h1080dp-land](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values-h1080dp-land/dimens.xml) | .27 |

These are Android minimum-available-height qualifiers, not exact-match device heights. They remain useful for older forks, but **AL directly calls HF G**, so copying this table is not a faithful explanation of the inspected 9.5 default path.

### Responsive distinctions

- [values-sw600dp/dimens.xml](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values-sw600dp/dimens.xml) has **no standard toolbar-title, toolbar-height or expanded-title override**. It does change app-specific list side margin to 40dp and various pane layouts. Tablet does not mean “make every title bigger.”
- HF `X/Y`, 546–559, has an initial-collapse decision: `smallestScreenWidthDp ≥ 600 OR display heightDp ≤ 751` (with another Boolean mode using ≤562). AL constructor 340–344 invokes X when no explicit expanded attribute exists. This supports initially-collapsed large/short windows, not deletion of the expandable geometry.
- Voice Recorder adds its own launch state rules for unfolded foldables/cover windows: [MainAppBarStateController.java](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/sec/android/app/voicenote/ui/actionbar/MainAppBarStateController.java), 94–103 and 131–158. Those are app policy, not universal SESL rules.
- Samsung desktop mode returns p=0; a browser wider than 600px is not evidence it is in Samsung desktop mode.

Web adaptation:

- Add `--sesl-appbar-height-proportion`, `--sesl-appbar-expanded-height`, `--sesl-toolbar-height`, `--sesl-toolbar-padding-top`, `--sesl-toolbar-total-height`, `--sesl-appbar-collapse-range`.
- Use `visualViewport`/layout resize observation and safe-area insets consistently. A browser cannot reliably recover the phone's full native window F; choose a documented approximation (stable layout viewport / `svh` for thresholds, usable content height for U). Do not continually resize the hero as the browser's URL bar animates if that creates scroll feedback.
- Set the common 60/64/4 geometry using the h441 adaptation; retain 56/56/0 below it.
- Use a measured content-pane/container width ≥600px for a **web tablet layout policy**, explicitly an adaptation of sw600dp, not an exact Android smallest-width identity.
- Preserve the site's existing 700px navigation breakpoint unless consciously changing that separate site layout. Do not assume it is a SESL resource.
- Derive app-bar scroll range `R = max(0, H − C)` from expanded height H and collapsed height C. No need for the current 530px range or separate 130px pull gesture.
- Initial-collapse rules should be route/presentation policy, with restored scroll state taking priority. Add an explicit compact/desktop presentation instead of guessing desktop from width alone.

Confidence: high on the 9.5 helper table, resource qualifiers and branches; medium on browser-height equivalence and initial state across all host apps.

## 4. Scroll-driven title fading and parallax

### SESL extended-title path

CT constructor 189–195 distinguishes its traditional collapsing-text-helper option from the default separate extended-title mode; when both are requested, the helper path is disabled. OL 85–150 implements the separate-title path.

Let:

- `H` = measured CollapsingToolbarLayout height;
- `x = abs(appBar.top)` = positive app-bar offset, not total document scroll;
- `C` = collapsed/default toolbar height;
- `clamp01(v) = min(1,max(0,v))`;
- `t = .143 × H`.

The directly visible arithmetic is:

```text
extendedAlpha = clamp01((255 − x × 100/t) / 255)
              = clamp01(1 − x/(.36465H))

compactAlpha  = clamp01(((x − .35H) × 150/t) / 255)
              = clamp01((x − .35H)/(.24310H))

extendedStackTranslationY = x/3
```

Consequences:

- Extended title starts fading immediately and is fully transparent at about **36.465% of H**.
- Compact title begins appearing at **35% of H**, reaching full opacity at about **59.31% of H**, unless the collapsed override is reached earlier.
- These are fractions of **full collapsing-layout height**, not fractions of `H − C`.
- There is only a small overlap (.35H–.36465H), not a 0→1 complementary crossfade.
- When appBar.bottom ≤ C or `seslIsCollapsed()` is true, the large stack is forced to 0 and the compact title to 1.
- The entire stack sits inside the moving app bar. Positive `x/3` child translation counteracts part of parent movement; net title movement for a parent translated by −x is **−2x/3**. Do not apply a second −x through both page flow and a transform.
- No scaleX/scaleY operation occurs on the extended title in OL. A title shrinking from 34px to 20px would be an invented default.
- Generic pinned children compensate by `clamp(x,0,maxPinOffset)`; generic parallax children use `round(multiplier × x)`, default multiplier .5 (OL 63–80; CT LayoutParams at 1520ff). The title stack's x/3 is distinct from that generic .5 parallax default.
- These changes are scroll-linked: there is **no time-based easing or 180ms opacity transition** during direct dragging.

### Decompiled control-flow ambiguity and cross-check

OL and Gallery qz contain impossible-looking fall-through assignments setting toolbar alpha back to 1 after the fade branch; they also mishandle the >255 clamp and empty-subtitle branch. Do not mechanically port that damaged Java.

Read-only `javap -p -c` inspection of JAR's `CollapsingToolbarLayout$OffsetUpdateListener.onOffsetChanged` confirms the coherent intended control flow:

- bytecode 405–485: .143, 100, 255 extended-alpha formula;
- 487–529: bottom/default-height and collapsed-state override;
- 586–642: branch to `MathUtils.clamp(value,0,255)/255`, **or** alpha=1, not both;
- 642–700: apply title/background and nonempty subtitle alpha.

The JAR is an older pinned comparison, so the exact repaired 9.5 bytecode remains a limitation. Matching arithmetic and branch shapes in two 9.5 APKs plus the coherent pinned method give **high confidence in the formulas, medium-high in reconstructed branch structure**.

### Accessibility

OL toggles title accessibility when the extended alpha reaches exactly 1 or 0, and action mode can suppress the normal toolbar accessibility subtree. Preserve one stable semantic screen heading on the web; make the duplicate compact visual title `aria-hidden` instead of allowing two independently announced page titles. Do not hide Back/actions just because compact title alpha is zero.

### Web adaptation and existing gap

WEB 147–190 currently:

- maps `window.scrollY/530` to progress;
- separately reveals title by the actual heading entering `.progressive-blur-overlay--top`;
- uses a binary target-bottom crossing for `collapseTarget`;
- falls back to hero fade `1−progress/.7` and title fade `(progress−.4)/.4`;
- uses CSS 180ms opacity smoothing (SH 1091–1105).

None of these is the verified SESL formula. For the SESL branch:

1. Create a single measured header model with H, C, x, and phase; update CSS custom properties in one rAF.
2. Drive `.top-app-bar-hero` / `.top-app-bar-hero-title` and `.top-app-bar-title` with formulas above. Remove time easing from direct scroll-driven opacity and geometry.
3. Put x/3 compensation on the extended **stack**, not only text glyphs, so subtitle and any custom expanded content move together.
4. Use new `--sesl-appbar-expanded-alpha`, `--sesl-appbar-title-alpha`, `--sesl-appbar-parallax-offset`; these are runtime state properties, not additional hard-coded design colors.
5. Keep article-hero mode (`collapseTarget=".post-hero-card"`) separate. Its arbitrary content hero is not a native screen-title app bar; replacing it with standard SESL sizing would change that page's design. Offer a measured hero-to-toolbar policy without claiming its threshold is native SESL.
6. Retain one h1. Respect reduced motion: suppress optional parallax/snap animation and marquee; retain readable state changes.

Confidence: high on arithmetic and absence of title scaling; medium on precise browser geometry integration.

## 5. Collapse, snap, fling and floating states

### State model verified in 9.5

AL `f(offset)`, 590–650:

| Offset o (negative upward), app-bar height H, collapsed height C | Numeric state | Meaning |
|---|---:|---|
| o=0 | 1 | Expanded |
| −(H−C) < o < 0 | 3 | Between expanded and collapsed |
| o=−(H−C) | 2 | Collapsed |
| −H < o < −(H−C) | 6 | Moving between collapsed and hidden |
| o=−H | 4 | Hidden app-bar spacer / floating controls phase |

State bit names can be corroborated in UP; numeric mapping above comes directly from AL. Positive out-of-normal-range offsets map separately; do not interpret every offset as 0…1 collapse progress.

The “hidden” state does **not** mean Back and actions are gone. FT keeps the sibling floating controls and synchronizes their interaction/alpha. FT 160–229 disables hide-state eligibility when the content cannot meaningfully scroll; short pages should not lose their title just to create empty movement.

AL `getTotalScrollRange`, 840–879, respects child flags, margins, system inset and collapsed minimum. With exit-until-collapsed it normally yields H−C. Floating/hide behavior can move beyond that ordinary collapse stop through its own drag/state paths.

### Snap thresholds

AL 1871–1938 and UP `snapToChildIfNeeded`, 2388–2515:

- Custom `SESL_SCROLL_FLAG_NO_SNAP = 1<<12` (4096) disables snap.
- `SCROLL_FLAG_SNAP_MARGINS = 1<<5` (32) adds top/bottom margins to snap anchors.
- `SCROLL_FLAG_SCROLL = 1`, `EXIT_UNTIL_COLLAPSED = 2`, `ENTER_ALWAYS = 4`; other flag combinations can introduce child-minimum-height anchors.
- Use adjusted negative offset `o = scrollingOffset − (topInset+paddingTop)`.
- Expanded anchor E is normally 0 (or −topInset); collapsed anchor K is C−H.
- Pick expanded if `o >= (K+E) × q`, otherwise collapsed.
- `q=.43` when not lifted; **q=.52 when lifted**. With E=0 this means expand when positive collapse distance is ≤43% or ≤52% of H−C respectively.
- This is a lifted-state-dependent threshold, not a universal 50% threshold and not necessarily “previous snap was expanded.”
- Up/down fling direction can override positional choice. AL 2083–2091 identifies velocities below −300 / above +300 and high velocity >4500 in its prefling path; signs are Android nested-scroll conventions.
- The newer upstream source also has explicit post-collapse hidden/collapsed snapping around half the collapsed strip. The decompiled 9.5 AL returns early in that area; **do not claim that upstream branch was verified in this APK**.

### Snap timing

AL `BaseBehavior.z`, 2519–2557, with interpolator in [g/a.java](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/g/a.java):

```text
v = abs(storedVelocity)
baseDuration = v>0 && v<=3000 ? int((3000−v) × .4) : 250
baseDuration = max(baseDuration,250)
duration = abs(target−current)<10 ? 0 : min(baseDuration,450)
curve = cubic-bezier(.17,.17,.2,1)  // SINE_OUT_80
```

A static-duration flag selects 250ms. The inspected APK skips this animator when |v|≥2000, leaving the fling path in charge. The upstream implementation has an additional force-expanded exception, not established in the inspected APK. Do not run a second custom smooth-scroll concurrently with browser momentum.

Web adaptation:

- Reuse `--sesl-ease-sine-out-80`; add `--sesl-duration-appbar-snap-min:250ms` and `--sesl-duration-appbar-snap-max:450ms` only if implementing a matching animator.
- Use native `scrollend` with a debounced fallback, only when x is within the app-bar transition range, not on every page scroll stop.
- Use a cancelable rAF scroll animator for exact duration/easing; CSS `scroll-behavior:smooth` does not expose Samsung's curve/duration. New user input cancels it immediately.
- A lighter alternative is two proximity scroll-snap stops, scoped to the header. Label it an approximation: CSS proximity snapping cannot reproduce lifted .43/.52 thresholds or velocity overrides.
- Do not use global mandatory snap, intercept arbitrary touchmove, or force-snap when keyboard focus/anchor navigation/restored scroll is resolving.
- Existing `defaultCollapsed` pull logic (WEB 195–240) intercepts touchmove, uses 130px and a .55 release threshold, and animates 260ms with `(0.2,.9,.3,1)`. These constants are not supported by this evidence and should not be retained as “SESL snap.”

Confidence: high on 9.5 constants/timing; medium on repaired snap target flow; unknown on hardware-specific fling feel.

## 6. Floating toolbar, immersive content and blur

### Architecture and state-dependent surfaces

FT is a CoordinatorLayout sibling linked to an AppBarLayout and scrollable content, not merely a background on every toolbar child. Its measurement sets the collapsing minimum to the actual toolbar height (FT 639–680), synchronizes available scroll bounds/top fading edges (FT 739–784), and preserves control interaction separately from title alpha.

FT's default slot provider SP creates:

- `start_first`: navigation button, or custom leading view when no navigation;
- `start_second`: custom leading content when navigation is also present;
- `end_first`: the **whole ActionMenuView**, not one separately blurred circle per action;
- action-mode variants from the same semantic slots.

SP 44–56, 117–163 and D 2667–2680:

| Geometry | Exact resource / value |
|---|---|
| Floating background height | `sesl_projection_bg_toolbar_component_height = 48dp` |
| Radius | `sesl_projection_bg_radius` → `sesl_figma_floating_component_background_radius = 999dp` |
| Navigation surface start inset | `sesl_projection_bg_navup_start_padding = 12dp`; end 0dp |
| Icon menu start inset | 8dp |
| Text menu start inset | 4dp |
| Menu end inset | 12dp |
| Overflow-only start/end inset | 4dp / 12dp |
| Text menu end inset resource | 8dp |
| Single custom non-ActionMenuItemView delta | +4dp on both insets in the qualifying single-item case |
| Vertical inset within toolbar | `(actual item/menu height − 48dp)/2` |
| Background elevation | `sesl_floating_toolbar_projection_background_elevation` → `sesl_toolbar_projection_background_elevation` → `sesl_figma_elevation_md` → **4dp** |

These are **projection insets cropping a background relative to a larger touch/layout host**, not necessarily padding to add inside every button.

FT 114–141 distinguishes collapsed (2), hidden (4) and transition (6) phases. At hidden spacer state, the title fades away; at collapsed state it fades back in. FC supplies **150ms title show / 100ms title hide**. FT 379–410 constructs an ObjectAnimator with those durations but does not explicitly set its interpolator there; do not automatically label that animation linear. AC config uses separate linear background alpha timings: **80ms**, or **150ms when 3D surface feature enabled**, with a separate **50ms** hide duration for configured view groups in [qa/d1.java](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/qa/d1.java), 55–81.

AC 53–68 also defines physical surface motion: damping .65 / stiffness 650; another spring .88 / 1200 after a 55ms delay; another 1.0 / 420. The full capsule-merging choreography is complex and partly decompiler-damaged. These are not CSS durations; do not assign all toolbar transitions the site's generic 350ms menu timing.

### Surface fill, fallback and decorative rim

Evidence: BG 49–60, 120–141; PR 79–89, 153–164; D; C; these drawable/selector files:

- [sesl_floating_appbar_round_background_light.xml](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable/sesl_floating_appbar_round_background_light.xml)
- [light selector](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/color/sesl_floating_toolbar_background_selector_light.xml)
- [dark selector](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/color/sesl_floating_toolbar_background_selector_dark.xml)

Nonblur floating fill is **96%** `basic_token_sys_surface_brightest`: light `#fcfcff`, dark **`#3a3a3d`**, not generic dark `#252528`. Blur-specific toolbar color resources are transparent light and white/10% dark (`sesl_floating_toolbar_background_blur_*`, C 1144–1149), but not all declared resources have an established active call site.

The shared 9.5 decorative rim is separately documented and backported in [Twidget's surface research](/Users/tjg/Development/XFollowerWidget/docs/sesl95-surface-backport.md): 1dp white stroke, 70% light / 10% dark, stops 0 and .75, angle 270°, suppressed for active Samsung themes. BG/PR call the shared stroke helper on the actual projection fill. The website already approximates it with `--sesl-rim-color` and masked gradient.

### Verified floating blur policy

BE 35–79 selects blur by native elevation and interpolates parameters between elevation stops. At the toolbar's 4dp/md elevation, BC 21–25 supplies:

| Parameter | Light | Dark |
|---|---:|---:|
| Samsung blur radius | 240 | 240 |
| Saturation coefficient | .4 | .4 |
| Curve parameter | 20 | −15 |
| Input luminance endpoints | 15…235 | 0…235 |
| Output luminance endpoints | 173.1…249.6 | 31.2…112.8 |

Samsung radius units do not have a verified exact CSS-pixel conversion. Reuse existing `--sesl-blur-popup` as the project's approximation; its radius/contrast/brightness conversion is not a claim of pixel equivalence. Native curved color mapping also is not exactly equivalent to one CSS contrast/brightness filter.

### Named blur-header behaviors: verified limit

[strings.xml](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/strings.xml), 1402–1403:

- `sesl_blur_header_behavior = com.google.android.material.appbar.SeslBlurHeaderBehavior`
- `sesl_blur_scroll1ing_behavior = com.google.android.material.appbar.SeslBlurScrollingBehavior` (**digit 1 in resource name**).

Searches found no class definitions under those names in Voice/Gallery/Fast 9.5 Java. Read-only javap against JAR returned class-not-found for both. They may be absent/stripped or represented differently, but **the strings alone cannot establish radius, title threshold, system-bar immersion, snap or header fade rules**.

The inspected floating-toolbar system provides proven content-under-controls behavior through bounds/fading synchronization. Do not invent a full-width 48px backdrop blur and attribute it to SeslBlurHeaderBehavior. Likewise Samsung hiding system bars is not portable browser behavior; use `env(safe-area-inset-top)` without pretending to control the browser chrome.

### Web mapping and gaps

- `.top-app-bar` remains the semantic/control host; `.top-app-bar-icon` and `.top-app-bar-action-group` are suitable projection hosts.
- Add `data-appbar-phase="expanded|collapsing|collapsed|floating"` and `data-floating-background`; separate glyph visibility, surface alpha and title alpha.
- Keep Back usable throughout. Crossfade a positioned `::before` background rather than fading the link or changing its touch size.
- Group trailing actions on one capsule. The existing nested-background suppression in SKIN 119–124 is correct in principle.
- Use `--sesl-radius-full`, `--sesl-elevation-md`, `--sesl-rim-color`, and `--sesl-blur-popup`; add `--sesl-toolbar-floating-fill:var(--sesl-sys-surface-brightest)` and use it at `--sesl-non-blur-alpha` for nonblur fallback.
- Existing SKIN uses `--sesl-sys-surface-bright`, so **dark toolbar fallback is #252528 instead of native #3a3a3d**. This can be corrected specifically for toolbar capsules without changing all other floating surfaces.
- Treat the current shared popup tint as a known approximation for toolbar blur, not a fully verified toolbar-specific tint.
- Disable blur when the existing blur preference is off; retain readable 96%-opaque fallback and state transitions.
- Keep progressive content-edge fading distinct from capsule backdrop blur. The website currently has a viewport-level `.progressive-blur-overlay--top`; native content fading is linked to scrollable bounds and floating geometry, not necessarily a universal viewport overlay.
- Do not remove the compact title merely because a document scrolls a few pixels. Only enter the extra floating phase after the collapsed header region moves away, if that presentation is enabled.

Confidence: high on slots, 48dp capsule geometry, 4dp policy, fallback colors and state mapping; medium on precise title transition reconstruction; unknown on the named blur behavior implementations and pixel-equivalent blur.

## 7. Toolbar actions, Back, button shapes and overflow

### Native action and navigation contracts

Evidence: S 2110–2127, 2213–2238, 2639–2645; D 2024–2049, 2612; [ActionMenuItemView.java](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/appcompat/view/menu/ActionMenuItemView.java), 56–67, 152–195.

| Item | Exact value / behavior |
|---|---|
| Action icon | `sesl_action_button_icon_size = 24dp`; view has a 32dp maximum drawable-bound scaling cap, not a direction to render standard icons at 32dp |
| Ordinary action minimum width | 34dp (`sesl_action_button_min_width`) |
| Ordinary action min height | `?actionBarSize` = base 56dp / tall-height 60dp in this theme |
| Action horizontal padding | 10dp start/end; side-padding resource 8dp; last text end-padding resource 12dp |
| Action menu host padding | 12dp start / 16dp end |
| Action menu text | 17sp / 600, sec, not all caps |
| Native action with icon+text | Depends on show-as-action flags and configuration; ActionMenuItemView allows text with icon when width≥480dp or landscape, subject to item flags |
| Overflow | Minimum width 36dp; padding start 4dp/end 8dp; vertical overflow icon resource |
| Navigation Back host | Minimum 60dp width × actionBarSize; center scaleType; 12dp start padding |
| Toolbar default nav behavior | Uses homeAsUpIndicator/collapseIcon and content-description attributes; separate from application navigation policy |

The native 60dp Back host projects to a 48dp surface after its 12dp start inset. This is compatible with a 48px circular visual surface plus a larger layout/touch host; **not** “make the Back icon itself 48px.”

Current `.top-app-bar-icon` is width40+padding8 = **48px** with border-box content accounting as written (SKIN removes border). Without SESL skin, the 1px border makes 50px. Its glyph size is not uniformly specified by TopAppBar: Settings passes 24, Back relies on icon default. Use explicit 24px for both. Current mobile toolbar top16px and desktop clamp padding are site choices, not these native dimensions.

### Show button shapes

Confirmed evidence:

- `sesl_action_item_show_button_background_inset_vertical = 4dp`, overridden to **6dp at h441dp**.
- Horizontal shape inset 5dp; text shape padding 7dp; icon shape horizontal padding 11dp.
- Shape radius resource 2dp, stroke width **2px**.
- Colors C 1337–1340: default fill Android `#47ffffff` = CSS `#ffffff47`, disabled `#ffffff66`; default stroke CSS `#0000004d`, disabled `#00000066`.
- Text-action recoil mask radius `sesl_action_menu_item_text_ripple_radius = 24dp`. This recoil mask is distinct from the 2dp accessibility button-shape radius.
- [sesl_action_bar_item_text_background_light.xml](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable/sesl_action_bar_item_text_background_light.xml) is an inset SeslRecoilDrawable with the 24dp rounded mask.
- ActionMenuItemView switches between text-action and icon backgrounds; resource presence alone does not prove which of the older show-shape resources is used in each 9.5 configuration.
- Samsung's system setting key is `show_button_background`; direct setting-to-`semSetButtonShapeEnabled` behavior is visible elsewhere in [Gallery's Snackbar implementation](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/defpackage/uo3.java), 156–163, and button-shape observers exist. A complete toolbar-specific rendering path for every item was not verified.

Web recommendation: expose an explicit setting only if requested by product policy, e.g. `html[data-sesl-button-shapes]`. CSS cannot read Samsung's Android system preference. Do not assume `prefers-contrast` means the same setting. Separate always-visible accessibility shapes, focus ring, pressed recoil and decorative 9.5 rim. New narrowly-scoped tokens could be `--sesl-button-shape-radius:2px`, `--sesl-button-shape-stroke-width:2px`, `--sesl-toolbar-shape-inset-block:4px/6px`. This is a documented optional adaptation, not a current app requirement.

### Overflow positioning

[ActionMenuPresenter helper g.java](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/appcompat/widget/g.java), 21–37 sets gravity **8388613 = END** on the overflow popup. The submenu constructor 65–100 supports a +4dp vertical offset when screenHeightDp≤441 and uses the visible action/overflow anchor. D supplies `sesl_menu_popup_left_margin = 10dp` / right=10dp. Actual placement also depends on popup/background bounds and available window space, not a fixed screen-right x coordinate.

The existing [Menu.tsx](/Users/tjg/Development/TJG-Website/app/components/ui/Menu.tsx) already defaults `bottom-end`, handles focus/Escape and anchors its portal. [useAnchoredPosition.ts](/Users/tjg/Development/TJG-Website/app/components/ui/useAnchoredPosition.ts), 9–37, has 10px edge clearance, 4px gap and upward fallback. Reuse these; the unconditional web 4px gap is an approximation, not the exact same branch as the native small-height submenu offset. Use logical end alignment in RTL; the current helper uses physical right/left arithmetic and needs review if claiming RTL parity.

### Navigation behavior adaptation

Keep the existing Back link contract and `CLOSE_TRANSITION` integration. A previous-screen navigation link and browser `history.back()` are not interchangeable; do not change destination behavior merely for a visual port. Retain an accessible name, focus outline and keyboard activation. Ensure portal placement follows the actual content pane, safe area and browser zoom. Reuse current PressFeedback/recoil tokens; remove legacy hover `scale(1.05)` in the SESL branch if seeking native-style feedback rather than a hover enlargement.

Confidence: high on dimensions/style/state roles; medium on icon+text availability; limited on complete show-button-shapes toolbar rendering.

## 8. Action mode: All checkbox, count and floating selection capsule

Do not treat Voice Recorder's custom selection layout as a universal hard-coded SESL library component. AppCompat supplies ActionBarContextView/title styles; the “All + count” arrangement below is app-specific 9.5 evidence.

Primary resources:

- [main_selection_actionbar.xml](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/layout/main_selection_actionbar.xml)
- [manage_category_selection_actionbar.xml](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/layout/manage_category_selection_actionbar.xml)
- [CheckboxStateDelegate.java](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/sec/android/app/voicenote/ui/actionbar/CheckboxStateDelegate.java), 204–255, 330–355, 472–567, 625–675.
- [selection OffsetUpdateListener.java](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/sec/android/app/voicenote/ui/actionbar/OffsetUpdateListener.java), 34–49.

| Normal selection state | Floating selection state |
|---|---|
| Group height 64dp (`actionbar_normal_height`) | Group height 48dp (`actionbar_selection_floating_height`) |
| Padding-inline 16dp | Padding-inline 16dp |
| Checkbox slot width 32dp | Same 32dp |
| Checkbox group end gap 18dp | Gap 6dp |
| “All” beneath checkbox, 11dp, padding1dp, top margin−6dp | No visible “All” text in floating layout |
| Count 21sp, actionbar title appearance (700), end padding8dp | Same 21sp count, plain numeric formatting |
| Optional normal subtitle 11dp / storage-size summary | Omitted in floating group |
| Counter uses `fontFeatureSettings="tnum"` | Same tabular numeric feature |

Category selection adds checkbox top margin3dp. D 41–51, 1757, 1925 provide dimensions. Floating selection count color `color_palette_floating_actionbar_text_color` is **#252528 light / #e9e9ec dark**; dark override is in [values-night/colors.xml](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values-night/colors.xml), 198–209. This maps to `--sesl-sys-on-surface-container-high` / `--sesl-text2`, not the highest title color.

Behavior:

- Both visual checkboxes mirror the same selection state. All is checked only when selectedCount==itemCount **and itemCount!=0** (delegate 550–560).
- Floating and normal groups swap, preserving selection/count; the delegate prevents checkbox re-animation on each swap (`jumpDrawablesToCurrentState`, 307–344).
- Normal count can fade as `abs(offset)/totalScrollRange` (selection offset listener 43–49), distinct from ordinary compact title fade. With collapsed-only geometry it is fully opaque.
- Floating count is localized integer formatting; normal count can be a pluralized selection description.
- FT 354–376 hides normal toolbar visibility during action mode and resynchronizes background slots.
- S ActionMode title/subtitle inherit ordinary ActionBar title/subtitle; app custom 21sp count overrides that default.

Web adaptation:

- No selection workflow currently exists in TopAppBar, so do not add a dummy All checkbox. If a bulk-selection feature is later built, a `selection` render mode can reuse TopAppBar's slot model, Menu, existing button/recoil components and `--sesl-space-sm-80`, `--sesl-space-xs-30`, `--sesl-font-size-2xl`.
- Use one real checkbox with label “Select all”; render responsive presentation from one model. Expose mixed state when appropriate as a web usability adaptation (native indeterminate behavior was not verified).
- Use `font-variant-numeric:tabular-nums`, a polite status announcement for count changes, and hide inactive duplicate layouts from accessibility and keyboard focus.
- Add `--sesl-type-selection-count` (700/21px), and `--sesl-type-selection-all` (11px) only when needed.
- Restore focus and normal controls on cancel; Back/Escape exits selection before leaving the page if that workflow is introduced.

Confidence: high on Voice Recorder layout and state synchronization; medium on generalization to other Samsung apps.

## 9. Suggest app bar and suggestion cards

There are at least two patterns: an inline suggestion replacing/customizing the expanded-title stack, and a rounded pager/card suggestion surface. Do not style either as a giant 34sp screen title.

Evidence:

- [SuggestAppBarView.java](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/google/android/material/appbar/model/view/SuggestAppBarView.java), 59–100, 164–184.
- [sesl_app_bar_suggest.xml](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/layout/sesl_app_bar_suggest.xml)
- [sesl_app_bar_suggest_center_layout.xml](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/layout/sesl_app_bar_suggest_center_layout.xml)
- S 2834–2873, 3809–3858; D 2054–2094.

Exact inline suggestion values:

- Outer horizontal margin24dp; vertical content has top12dp / bottom8dp and horizontal margins32dp.
- Title **15dp / 600 inherited**, max4 lines, centered, extra line spacing−2dp.
- Subtitle **13dp / 600 inherited**, max2 lines, centered. The Suggest.SubTitle appearance inherits Expanded title, not Expanded.Subtitle.
- Suggest title light/dark `#010102` / `#fcfcff`; subtitle uses `sesl_secondary_text_color_*` → **#848487 / #a3a3a7** (different from extended subtitle #636368/#b7b7bb).
- Optional top image32dp high; close icon20dp; close vertical positioning dimension32dp.
- Action group margin-top12dp; between-button spacer8dp.
- Small action button min44dp wide ×28dp high, padding12dp horizontal /4dp vertical, max280dp; 12dp /600 text; corner16dp; border resource2dp. Buttons are not necessarily full-width normal 40dp buttons.
- Resource image options: 248×50dp one-column with2dp vertical margin; 110×136dp two-column; image radius12dp; title max-width resource208dp.
- `[sesl_suggestion_appbar_height.xml]` below specifies **400ms cubic-bezier(.22,.25,0,1)** for the suggestion height transition. This is not the snap timing.

Pager/card resources:

- `sesl_appbar_viewpager_width=324dp`, height164dp, horizontal margin10dp, radius26dp, elevation `basic_token_sys_elevation_sm`.
- Close icon top/end margin12dp; indicator layout min-height11dp with6dp top padding.
- D's **app-specific** `appbar_suggest_card_*` variants include phone324×164, cover312×160, small360×142, normal408×172, big420×188, and large-width468dp. Do not call these universal sw600 rules.
- [ViewPagerAppBarView.java](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/google/android/material/appbar/model/view/ViewPagerAppBarView.java), 50–85, additionally adjusts a max-width to312dp or `widthDp−20` for extremely narrow widths≤291dp. This differs from the declared324dp resource; runtime sizing matters.

Animator evidence: [sesl_suggestion_appbar_height.xml](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/animator/sesl_suggestion_appbar_height.xml). No verified exact dismissal lifecycle, auto-rotation cadence or every card-size breakpoint was reconstructed.

Web recommendation: a future `expandedContent`/suggestion slot in TopAppBar can share the scroll stack and x/3 parallax policy; don't make promotional cards into h1. Reuse `--sesl-radius-xl`, `--sesl-radius-sm`, `--sesl-elevation-sm`, existing spacing/font-size tokens and `--sesl-ease-standard`; add `--sesl-duration-appbar-suggestion:400ms`. Existing Button defaults need a small suggestion variant (28px min visual height), with a larger accessible touch host. No such site component is currently present, so this is lower priority than correcting the shared toolbar.

Confidence: high on declarations/layout; medium on inherited weights and active resource-vs-runtime sizing; unknown on all dynamic suggestion breakpoints.

## 10. Elevation, divider and “scrolled” appearance

Evidence:

- D `sesl_action_bar_elevation = 0dp`, `sesl_appbar_elevation = 0dp`.
- [sesl_appbar_state_list_animator.xml](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/animator/sesl_appbar_state_list_animator.xml) sets elevation0 for unlifted and the sesl_appbar_elevation resource for enabled; disabled is immediate0.
- [integers.xml](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/integers.xml) `app_bar_elevation_anim_duration = 0`.
- `design_appbar_elevation=4dp` exists and AL has generic lift/surface-color infrastructure, but the default SESL state animator above does **not** establish a 4dp shadow on scroll.
- D `sesl_action_bar_background_divider_height = 2px`; [sesl_action_bar_stacked_divider.xml](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable/sesl_action_bar_stacked_divider.xml) tints the nine-patch `#e8e8e8`. This is a stacked-action-bar resource, not proof it appears beneath every collapsing toolbar.
- [sesl_action_bar_background_light.xml](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable/sesl_action_bar_background_light.xml) is simply the standard toolbar background fill.

State-driven **floating** background elevation4dp is verified (section6). Ordinary title background alpha can also follow compact title alpha (OL 125–145). These are different mechanisms.

Web recommendation: no universal `.top-app-bar[data-scrolled] {box-shadow:...;border-bottom:...}` as a fidelity fix. Use capsule elevation only when that surface is shown. If an opaque compact-header presentation deliberately needs a divider, treat it as an explicit variant, and document its color/geometry as a site adaptation. Keep native default header elevation zero.

Current SKIN gives all `.top-app-bar-icon` and `.top-app-bar-action-group` a permanent elevation-md, tint, blur and rim, regardless of app-bar phase. Its values approximate a floating surface, but the state rule is missing.

Confidence: high on zero defaults and floating elevation; unknown on app-specific divider activation not inspected here.

## 11. Headings, category titles and subheaders

### Native heading roles

| Role | Exact style/value | Evidence |
|---|---|---|
| Screen identity, expanded | 34sp/600, or30sp with subtitle | Section2 |
| Screen identity, compact | 19sp/700 base,20sp h441;18dp with subtitle | Section2 |
| TextAppearance Headline | 24sp; primary text color; base weight not explicitly reset in this appearance | D `sesl_text_size_headline`; S 364–367 |
| TextAppearance Title | 20sp; primary text color; inherited/default regular is a reasonable interpretation, not a local explicit weight item | D `sesl_text_size_title`; S 471–477 |
| TextAppearance Subhead | 17sp, weight400, sec, primary text | D `sesl_text_size_subhead`→list primary; S 461–469 |
| List separator / preference category | **13sp /600**, sec; on-surface-container-lowest text | S 2598–2614; D `sesl_list_subheader_text_size` |
| Category block spacing | top16dp, bottom8dp; min-height resource20dp | D `sesl_list_subheader_padding_top/bottom`, `sesl_list_subheader_min_height` |
| Category text behavior | end ellipsis, max1 line, locale direction, vertically centered | S 2598–2614 |
| Default category inline padding | `listPreferredItemPaddingStart/End`→`sesl_list_item_padding_horizontal` = **12dp** | S 1586–1587,1669–1672; D2522 |

[sesl_preference_category.xml](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/layout/sesl_preference_category.xml) is a TextView using `?android:listSeparatorTextViewStyle`. S `ListSeparatorTheme`3040–3042 changes background but not the above typography.

Important padding distinction: the inspected generic ListSeparator resolves to12dp inline padding; the website's `.ui-subheader` uses `--ui-row-padding-inline=24px`. Preference row grouping/container insets may contribute additional alignment, so do not change to12px without checking the full content boundary. The **24px currently used is not directly proven by this particular separator resource chain**.

The min-height20dp resource is declared but the base ListSeparator style does not set minHeight in the inspected XML. The current CSS min-height20px is therefore a reasonable explicit web layout choice, not a demonstrated exact Android measured block height. Padding + line box determines the visible category block.

### Existing implementation and recommendations

- TYPE already has `--sesl-type-headline`, `--sesl-type-title`, `--sesl-type-list-label`, `--sesl-type-subheader`; reuse them.
- [Rows.tsx](/Users/tjg/Development/TJG-Website/app/components/ui/Rows.tsx), 45–50 supplies `CategoryHeader` as h2/h3 and empty spacer. `.ui-subheader` in UI31–36 already matches13px/600, lowest-emphasis text and16/8 spacing.
- SKIN66–70 maps settings/contact legacy `.section-header > .title` to the same subheader role. Broader `.section-header` only gets family; that is preferable to blindly making every editorial heading13px.
- Add a separate inline-padding token `--sesl-subheader-padding-inline` if distinguishing native list separator12px from the website's24px preference-group alignment.
- Keep document h1/h2/h3 semantics independent of visual native naming. A settings category h2 can be13px; an article h2 should not inherit list separator styling.
- Do not uppercase category labels; no all-caps rule is present.
- Current `--sesl-type-headline` and title line-height/weight400 are website choices consistent with regular body inheritance, not uniquely measured Android metrics.
- Do not globally resize Home's identity hero, article titles, product titles or card headings as if all were CollapsingToolbarLayout titles.

Confidence: high on category typography, colors and16/8 spacing; medium on full container-relative horizontal alignment and generic headline/title default font weight.

## 12. Secondary references: Twidget and desktop web imitation

### Twidget: bridge to native ownership, not a custom overlay

[SeslToolbarCompatibility.kt](/Users/tjg/Development/XFollowerWidget-SESL9/app/src/main/java/com/tjg/twidget/ui/SeslToolbarCompatibility.kt), 65–175:

- moves the existing Toolbar and its existing menu presenters into a sibling FloatingToolbarLayout;
- anchors the floating host to AppBarLayout;
- preserves status-bar inset and collapsed height;
- binds the actual visible RecyclerView/NestedScrollView;
- synchronizes lazy action-mode bars and floating background;
- enables native content fading edges, without replacing navigation/actions.

This is useful architectural corroboration: preserve semantic controls/state and put projection styling behind them. Twidget contains app-specific fixes and pinned older-library behavior; do not import all its constants as Samsung specifications.

[Top Followers experiment notes](/Users/tjg/Development/XFollowerWidget/docs/top-followers-sesl95-experiment.md) explicitly say a custom toolbar-capsule overlay was rejected and removed; native toolbar ownership was restored. [Floating tools notes](/Users/tjg/Development/XFollowerWidget/docs/floating-tools-experiment.md) reinforce preserving query/focus/Back state. The [surface backport notes](/Users/tjg/Development/XFollowerWidget/docs/sesl95-surface-backport.md) distinguish decorative rim parity from complete newer capsule-slot-engine parity.

### Desktop webroot: behavior reference only

[script.js](/Users/tjg/Desktop/webroot/script.js), 211–230, and [style.css](/Users/tjg/Desktop/webroot/style.css), 162–174,181–265:

- `headerExpanded=.38×innerHeight`, collapsed61px, top padding12px;
- transition distance expanded−collapsed−padding;
- big title alpha `max(1−3.2×progress,0)`;
- small title alpha `max((progress−.3)/.7,0)`;
- after the collapse range, small title fades away over30px;
- Back background activates after about9px into that extra30px segment;
- CSS uses proximity snap stops, turned off after transitionDist+30;
- background is a separate blurred layer; Back stays clickable.

This is a helpful illustration of the third “floating controls/no title” phase and background/glyph separation. Its 38vh,61/12px,3.2,.3 and30px constants,54px back surface and48px CSS blur are **not SESL9 measurements**. Do not use it to resolve differences against primary APK evidence.

## 13. Consolidated gap analysis for the existing site

| Priority | Current state | Evidence-based gap / recommendation |
|---|---|---|
| P0 | Expanded title34px/600 already applied through TYPE | Keep; fix padding48→24 for SESL title and support measured two-line/subtitle stack |
| P0 | Toolbar title19px/700 on every viewport | Add h441-equivalent20px variant; keep19 only for compact-height base |
| P0 | Expanded subtitle token15px/400 | Weight should inherit600; add actual subtitle render variants if needed |
| P0 | Hero max(25vh,180px mobile/280px desktop) | Does not match 9.5 HF height function; derive H/C and range from measured presentation |
| P0 | Fixed530px scroll range plus heading/blur intersection | Three unrelated policies; replace in standard SESL mode with one header offset model |
| P0 | Hero and toolbar title complementary-ish crossfade | Use independent .36465H fade-out / .35H… .5931H fade-in and x/3 stack compensation |
| P0 | 180ms opacity transitions during scroll | Remove temporal lag for directly scroll-linked properties |
| P1 | Permanently blurred/shadowed icon/capsule surfaces | Native floating backgrounds are phase-dependent; model floating phase separately |
| P1 | Nonblur toolbar uses surface-bright | Native fallback uses surface-brightest: especially dark#3a3a3d, not#252528 |
| P1 | No extra collapsed→floating phase; compact title persists | Add only for presentations intended to reproduce 9.5 floating chrome; disable on short/non-scrollable pages |
| P1 | Pull-to-expand130px/.55/260ms | Not SESL snapping; replace with normal nested/page scroll plus eligible end snapping |
| P1 | Current .top-app-bar.container min-height50 | Native hosts56/60 with48dp background projection; separate host from surface |
| P1 | Physical/inferred offsets, hover1.05 scale | Use logical insets, explicit24px icons and native-style recoil/focus; remove SESL hover enlargement |
| P1 | Categories mostly correctly ported | Audit12px native separator vs24px existing group alignment; don't globally shrink article headings |
| P2 | `collapseTarget` binary article hero reveal | Keep separate measured article policy; not every content hero is a screen-title appbar |
| P2 | Always-running compact-title marquee | Native default inspected layout uses end ellipsis; make marquee intentional/optional |
| P2 | Overflow Menu already reusable and accessible | Preserve it; verify RTL end alignment and document placement-gap approximation |
| P2 | No selection/suggestion app-bar API | Document reusable slot architecture; implement only alongside real product workflows |
| P2 | 700px site layout breakpoints | Do not relabel as sw600dp; make native-style responsive policy explicit |

Affected current usages include Settings, About, Contact, Shop, Playground, feature-flags settings, BlogDynamicHeader, article and article-section pages, and loading fallbacks. Home intentionally omits title because its own hero supplies identity. Standard toolbar changes must preserve that omission, `backHref`, mobile Settings entry, article actions, loading geometry and `hideBarTitleOnMobile` contracts unless the product explicitly changes them.

## 14. Unknowns and safeguards against false precision

1. No unlocked-device observation. Exact visual baselines, font padding and OEM font substitutions remain unmeasured.
2. Named blur-header/scroller class implementations were not recovered. Resource strings are not behavioral proof.
3. The 105dp title-height resource has no verified live consumer; it must not become a mandatory web height.
4. Decompiled title-alpha and snap control flow is damaged. Pinned bytecode/upstream repairs are explicitly supporting evidence, not silently substituted 9.5 source.
5. No universal tablet title-size change or phone/tablet breakpoint for every suggestion card was found.
6. Exact CSS reproduction of SemBlurInfo tone mapping, radius, native shadow and smooth-corner contour is not established.
7. The generic default header does not prove an on-scroll divider or shadow. Custom app/theme variants can differ.
8. Complete toolbar show-button-shapes rendering, theme-package overrides and disabled item combinations were not traced end-to-end.
9. Browser URL bars, safe areas, zoom, nested content panes, scroll restoration and IME resizing need platform-specific web tests; Android full-window dp is not directly available to JavaScript.
10. Current website code was inspected amid existing uncommitted changes. This document describes the files as read, not a clean historical baseline.

## 15. Prioritized implementation checklist

### P0 — standard heading fidelity

- [ ] Keep changes behind the existing `useSesl()` / `html[data-sesl-redesign]` contract.
- [ ] Correct extended-subtitle weight600 and add title/subtitle variants without changing unrelated headings.
- [ ] Add responsive compact-toolbar typography19/20px and host56/60dp + top0/4dp equivalents.
- [ ] Implement/document browser approximation of HF's window-height table; measure H/C instead of fixed530px.
- [ ] Use independent verified alpha formulas and one-third title-stack parallax; no default title-scale morph.
- [ ] Remove scroll-driven opacity transitions and duplicate accessible page-title announcements.
- [ ] Do not enforce the unconsumed105dp title-height resource.

### P1 — floating chrome, snapping and accessibility

- [ ] Separate control touch/layout hosts,24px glyphs and48px projected visual backgrounds.
- [ ] Model expanded/collapsing/collapsed/floating phases; backgrounds and title must not share one opacity.
- [ ] Use state-dependent capsule elevation/blur/rim, correct dark fallback to surface-brightest, preserve blur-off fallback.
- [ ] Group trailing actions; do not stack per-icon blur inside a shared capsule.
- [ ] Add eligible, cancelable end snapping using .43/.52 lifted rules or explicitly document CSS proximity approximation.
- [ ] Use existing SINE_OUT_80 curve and250–450ms duration rules; avoid fighting browser momentum/restoration.
- [ ] Preserve Back destinations, mobile Settings, focus, reduced motion and semantic h1.
- [ ] Verify non-scrollable/short pages never enter an unusable title-hidden state.
- [ ] Audit subheader horizontal alignment; retain13/600, lowest color and16/8 spacing.

### P2 — optional variants and verification

- [ ] Keep article `collapseTarget` mode separate from standard large-title geometry.
- [ ] Review marquee policy, RTL logical-end placement and tall/compact-height overflow behavior.
- [ ] Add selection/suggestion slots only with real workflows, using the documented app-specific vs library distinctions.
- [ ] If button-shapes preference is added, implement it independently of focus/pressed/rim effects.
- [ ] Do not introduce a universal scrolled divider/shadow without evidence for that presentation.
- [ ] Test light/dark, blur on/off, reduced motion, narrow/tall/landscape/tablet panes, keyboard input,200% zoom, long two-line titles, optional subtitles, short/long content, restored scroll and resize.
- [ ] Verify Settings/About/Contact/Shop/Playground/Blog/article/loading paths and Home's title-less bar; ensure feature-off appearance and navigation are unchanged.
- [ ] Compare against an unlocked reference device when available before claiming pixel- or motion-identical SESL9.5 parity.
