# SESL9 / 9.5: buttons, chips, FABs and input controls

Research snapshot: 11 December 2026. Research only; no application files changed. The phone was not accessed or driven. Values below are static APK/library evidence, not a claim of live visual verification.

## Evidence conventions and scope

The following prefixes expand to **exact absolute paths**. References such as `R/values/dimens.xml:2244` mean that file and line; a resource name also identifies the exact XML item. Appendix A supplies clickable source links and resolved values, and Appendix B supplies the animation graphs.

- **R** = `/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res`
- **V** = `/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources`
- **G** = `/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources`
- **F** = `/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/fast95/sources`
- **W** = `/Users/tjg/Development/TJG-Website`

**High confidence** means directly specified XML or readable code. **Derived** means arithmetic from those values (e.g. vector path × group scale). **Adaptation** means a proposed web contract. **Unknown** means the inspected evidence does not establish it. Android resource colours are ARGB; this document uses CSS `#RRGGBB` or `#RRGGBBAA` unless explicitly marked ARGB. Alpha colours must be composited over their actual surface; there is no universal resulting opaque hex.

Important version boundary: this APK contains modern V29 recoil styles, older AppCompat/platform compatibility styles, Material Components styles, Material 3 styles, and app-specific Voice Recorder styles. Mere presence of a resource does not mean every screen uses it. Default style inheritance and explicit overrides matter. This document covers the reusable SESL/AppCompat controls and relevant bundled Material alternatives; app-specific recording/playback buttons are not universal SESL button variants.

Corroboration: `/Users/tjg/Development/XFollowerWidget/gradle/libs.versions.toml:30–44` pins appcompat `1.8.0+1.0.38-sesl9+rev7` and material `1.14.0+1.0.47-sesl9+rev13`. `/Users/tjg/Development/XFollowerWidget-SESL9/app/src/main/res/values/themes.xml:22–36` defines a **custom** 48dp, 14sp preset button: it must not be mistaken for the library default. `/Users/tjg/Desktop/webroot/style.css:501–610` and `script.js:239–295` corroborate shrinking thumbs and direct drag/flick interaction, but use different geometry and curves and are an imitation, not a numeric source of truth. `/Users/tjg/Development/One UI Web` was excluded.

## 1. Shared state, colour and motion contracts

### Recoil and focus

`V/androidx/appcompat/graphics/drawable/SeslRecoilDrawable.java:75–94,195–243` implements a state-overlay fade, separately from view scaling:

| State | Overlay multiplier | Timing |
|---|---:|---|
| Rest | 0 | — |
| Pressed | 1 | 100ms, linear |
| Hovered | 0.6 | 100ms, linear; takes priority over focus |
| Focused | 0.8 | 100ms, linear |
| Release/leave | 0 | 350ms, cubic-bezier(.17,.17,.67,1), from the drawable class static field B |

The base `sesl_ripple_color_light` is `basic_token_state_pressed_on_surface_light` = CSS `#0000001a`; dark is `#ffffff33`. Thus hover/focus are 60%/80% of those alpha values, not a separate opaque fill. Press has priority over hover and focus. Its mask clips the fill. With no layers, it draws a hotspot-centred circle using the explicit radius or half hotspot bounds. On release after a press it starts the fade at full press intensity, even for a short tap. This is distinct from the older framework `<ripple>` resource path.

`R/animator/sesl_recoil_button_selector.xml`: scale X/Y → .96; card → .98; list → .99. Press 100ms linear, release → 1 in 350ms with `.22,.25,0,1` (`R/values/integers.xml:117–119`, `R/anim/sesl_recoil_pressed.xml`, `sesl_recoil_released.xml`). Dialog selector adds enabled-state alpha → .4/1 in 100ms (`sesl_dialog_disabled_anim_duration`, line 108). The plain button scale selector itself has no disabled branch; activation must be suppressed by the control.

Focus is an additional **inner 3dp stroke**, not a replacement for the overlay: `sesl_focus_stroke_width=3dp` (`R/values/dimens.xml:2479`), `sesl_focus_stroke_inner_color_light` = primary_40 `#598fff`, dark = primary_50 `#387aff` (`R/values/colors.xml:1150–1151`). `sesl_focus_stroke_button_*` uses the matching 18dp/16dp radius. `SeslStrokeDrawable` is also used for decorative floating rims, but active-state focus strokes and decorative rims are separate layers.

**Web mapping:** retain `--sesl-duration-recoil-press`, `--sesl-duration-recoil-release`, `--sesl-ease-standard`, `--sesl-recoil-button`. Add `--sesl-focus-stroke-width:3px`, `--sesl-focus-stroke-color`, `--sesl-state-hover-multiplier:.6`, `--sesl-state-focus-multiplier:.8`. Apply through `.ui-recoil`, `.ui-button`, `.ui-dialog-button`, `.ui-chip`, `.top-app-bar-icon` and the gated `.blog-button` compatibility path. Add `--sesl-ease-recoil-overlay-release:cubic-bezier(.17,.17,.67,1)`; use an overlay layer whose opacity animates 100/350ms independently of scale. The existing standard ease is correct for scale release, not for this overlay fade. Preserve `:focus-visible`, native keyboard activation and `prefers-reduced-motion`; these are web accessibility adaptations.

**Current gaps:** `W/app/styles/ui.css:18–25,126–131` animates colours for the generic 150ms feedback duration, has no native focus-overlay multiplier, and uses a 2px outer focus outline. `.ui-button--high` always chooses the **light** pressed-on-colour token even in dark mode. `.blog-button:hover` in `sesl-skin.css:93` uses brightness(.96), which is not the recoil hover algorithm. Existing 100/350ms scale timing and .96 are correct.

### Theme roles

| Role / resource | Light | Dark |
|---|---|---|
| `sesl_btn_background_color_*` | gray_L6 `#e4e4e7` | gray_D5 `#3a3a3d` |
| `sesl_btn_default_text_color_*` | text 1 `#010102` | text 1 `#fcfcff` |
| `sesl_primary_color_*` | `#387aff` | `#387aff` |
| `sesl_ripple_color_*` | `#0000001a` | `#ffffff33` |
| `sesl_suggest_button_background*` | `#e4e4e7` | `#3a3a3d` |
| `sesl_divider_button_layout_background_color_*` | `#fcfcff` | `#252528` |

`color/sesl_btn_default_color_{light,dark}.xml` independently applies .4 alpha to disabled fill; `color/sesl_btn_text_color_{light,dark}.xml` applies .4 alpha to disabled ink. Normal/pressed/focused ink is unchanged; feedback is overlay plus focus stroke.

`W/app/styles/sesl-tokens.css:281–287` intentionally overrides primary roles with the website accent (`--accent`, `--accent-control`, `--accent-link`). Therefore original Samsung hex values and current site colours are not interchangeable. Keep raw Samsung roles for a faithful baseline; retain branding overrides only as an explicit product decision. In particular, primary and primary-high are not synonyms in the Android resources.

## 2. Buttons

### Native variants and geometry

| Variant | Exact evidence | Native geometry and typography | State / behavioural rule |
|---|---|---|---|
| Modern neutral contained | `R/values/styles.xml:1427–1431,1465–1468,2256–2264`; `drawable/sesl_default_button_recoil_background_{light,dark}.xml`; `sesl_btn_default_background.xml` | Minimum view height 36dp; **no inset** in modern background. Background padding 16dp horizontal, 8dp vertical. Corner `?buttonCornerRadius` → 18dp. 15sp, sec, weight 600, no forced capitals; max two lines, end ellipsis. Intrinsic font metrics can make measured height exceed the minimum. | Neutral fill/ink table above, .4 disabled selectors, .96 recoil and 3dp inner focus stroke. No generic elevation specified by this style. |
| Small neutral contained | `styles.xml:1436–1440,1473–1476,2284–2286`; `sesl_btn_small_default_background.xml` | Radius **16dp** (`dimens.xml:2249`). Small drawable specifies **no padding**; do not infer 16/8 from normal drawable. Inherits base 36dp minimum and button text appearance unless caller overrides. No evidence for a universal 32dp small touch target. | Same neutral states and .96 recoil; small focus drawable radius 16dp. |
| Coloured compatibility drawable | `drawable/sesl_btn_colored.xml`; `dimens.xml:2245–2248,2267–2269` | **Legacy path:** visual background inset 4dp each horizontal side, 6dp each vertical side; visual corner **2dp**; inner padding 8dp horizontal/4dp vertical. These are not modern normal-button padding values. | Enabled `?colorAccent`; disabled `?colorButtonNormal`; framework ripple `?colorControlHighlight`. Text/height depend on applied style. Do not replace modern rounded branded buttons with 2px corners just because this drawable exists. |
| Modern coloured/filled adaptation | Default modern button with app tint, or bundled Material Button | There is no separately proven universal SESL9 high-emphasis 40dp/24dp-padding contract in these resources. A tint of the modern 18dp button is the closest extension of the normal-button family. | Background/foreground tint and theme decide colours; `?colorAccent` and `?colorPrimary` are different attributes. Existing high emphasis may remain as an app variant, labelled as such. |
| Flat / borderless | `styles.xml:2265–2266,2365–2366,4753–4754` | `Base.Widget.AppCompat.Button.Borderless` has no overrides and inherits base; `.Borderless.Colored` inherits **platform** `Widget.Material.Button.Borderless.Colored`. Light `.Borderless.Small` also delegates to platform. | The style name alone does **not** establish transparent modern SESL geometry, tint or focus shape. Treat existing `emphasis="low"` as a deliberate web variant. Dialog and action-menu flat controls have concrete resources below. |
| Outlined | `styles.xml:5150–5155`; `color/mtrl_btn_stroke_color_selector.xml`; `dimens.xml:1483` | Bundled **Material Components** outlined button exists: 1dp stroke, 16dp left/right padding inherited override, other dimensions follow its Material parent. No distinct modern `Widget.AppCompat.Button.Outlined` found. | Stroke checked → `?colorPrimary`, unchecked → `?colorOnSurface` at .12. Material text-button fill/ripple/tint selectors apply. Do not invent a Samsung-wide outlined default. |
| Icon / ImageButton | `styles.xml:1453–1457,1418–1426`; `dimens.xml:2037–2041,2612` | Default V29 ImageButton uses normal recoil background and 18dp focus stroke. Action-menu glyph size 24dp; action min width 34dp; overflow min width 36dp; horizontal action padding 10dp, side padding 8dp; last text end padding 12dp. These dimensions are not a universal square 48dp icon-button size. | .96 button recoil. Appbar/floating circular icon buttons are separate hosts with their own mask/rim. Larger clickable area is a web adaptation if the original host bounds are unknown. |

`Widget.MaterialComponents.Button` (`styles.xml:5126–5149`) is another available filled family, with `mtrl_btn_bg_color_selector`: enabled primary, disabled onSurface .12; text enabled onPrimary, disabled onSurface .38. Resources define 6dp vertical inset, padding 16dp H/4dp V, max width 320dp, elevation 2dp, icon spacing 8dp; text-button padding 8dp and elevation 0. Its themed shape appearance is authoritative; the presence of `mtrl_btn_corner_radius=4dp` alone does not prove an active 4dp corner. Its elevation state animation is 100ms with a 100ms return delay (`mtrl_btn_anim_*`). Material colours remain **attribute-based**, so universal light/dark hex cannot be asserted without the actual host theme. Appendix A records selectors verbatim rather than substituting Samsung colours silently.

**Existing web mapping:** keep `Button` / `LinkButton` in `W/app/components/ui/Button.tsx:6–18`. Bind `medium` to native neutral (18dp, 16/8 padding, min 36); `compact` uses a **new** `--sesl-button-small-radius:16px`, not `--sesl-radius-sm:12px`. Suggested tokens: `--sesl-button-min-height:36px`, `--sesl-button-padding-inline:16px`, `--sesl-button-padding-block:8px`, `--sesl-button-fill`, `--sesl-button-ink`. For desired 44/48px pointer targets, use a transparent host or wrapper around the visual surface; do not claim the larger hit target is the drawable height. Normal button radius already maps to `--sesl-radius-md`.

**Gaps:** `.ui-button` and gated `.blog-button` have 40px min-height and 24px/10px padding rather than resource 36 minimum and 16/8 (`ui.css:114–125`, `sesl-skin.css:87–92`). Their 18px normal radius and 600/15px type are supported. Compact uses radius 12px rather than 16. Medium neutral uses the correct surface-container role; high/low emphasis are app abstractions, not three exact Android style names. No outlined API or icon-specific contract exists in `Button.tsx`.

### Appbar text / suggestion buttons

These are **small suggestion actions**, not the toolbar's normal 24dp action icons.

- `R/values/dimens.xml:2054–2058`: `sesl_appbar_button_max_width=120dp`, `_max_width_multi=280dp`, `_round=16dp`, `_side_margin=8dp`, `_text_size=12dp` (resource unit is dp, not sp).
- `R/values/styles.xml:2834–2859`, `Basic.CollapsingToolbar.Button{.Light}`: min 44dp wide ×28dp high, max 280dp, padding 12dp H/4dp V, one line, centred, end ellipsis. `TextAppearance.Button{.Light}` at lines 3809–3815 derives semibold/sec. Ink dark/light is `#fcfcff`/`#010102`.
- Suggest variants (2860–2875) use `sesl_suggest_button_recoil_background{,_dark}`, 16dp radius, neutral `#e4e4e7`/`#3a3a3d` fill, same text roles, .96 inherited button scale. Normal and suggest styles are separate.
- `V/com/google/android/material/appbar/model/view/SuggestAppBarView.java:61,218–223`: **multiple buttons get the 120dp resource, a single button gets 280dp**, despite the confusing `_multi` name. Adds an 8dp spacer between actions. Do not reverse this by reading resource names alone.

**Web:** add an explicit `appbar` size to existing `Button`, with `--sesl-appbar-button-min-height:28px`, `--sesl-appbar-button-radius:16px`, `--sesl-appbar-button-text-size:12px`, `--sesl-appbar-button-padding-inline:12px`, max widths 120/280 and gap 8. A larger transparent hit target is reasonable but is an adaptation. Existing `compact` 36px/15px is not this variant. `.top-app-bar-icon` should keep its own icon contract rather than receive 12px text typography.

### Dialog action buttons

`R/values/styles.xml:2271–2283,2367–2378`; `dimens.xml:2333–2349`; `drawable/sesl_dialog_btn_default_borderless_recoil_background_{light,dark}.xml`:

- Minimum view 42dp W ×36dp H. 17sp sec weight 600, single line, end ellipsis, no forced capitals. Three-button resource is 16sp with 15dp horizontal padding instead of 12dp; vertical padding 4dp. Normal ink `sesl_dialog_button_text_color_{light,dark}` = `#010102`/`#fcfcff`; destructive/positive colours may be app/theme overrides, not universal defaults.
- Modern recoil mask is inset **4dp horizontally**, radius **26dp**. Its focus stroke uses `sesl_rounded_corner_radius` (26dp). This is independent of compatibility shape resources with radius 4dp.
- Bar resources: 48dp alert button bar height; padding H24dp/bottom 20dp; bottom margin 16dp; divider width 1dp. Actual dialog layout chooses the combination; do not add every margin resource cumulatively without inspecting the host.
- Dialog selector: disabled alpha .4 over 100ms; enabled alpha 1; press .96 in 100ms, release 1 in 350ms. Foreground colour remains normal during press; overlay is the light/dark recoil colour.
- `G/androidx/appcompat/app/AlertController.java:557–600` reads `Settings.System.show_button_background` and calls `SeslTextViewReflector.semSetButtonShapeEnabled` for each action. It also expands touch targets (`seslExpandTouchTarget`); 36dp minimum is not a complete standalone hit-target spec.

**Web:** use existing `.ui-dialog-button` / `.ui-dialog-actions` (`ui.css:269–283`) with visual overlay inset 4px and radius 26px. Add `--sesl-dialog-button-radius:26px`, `--sesl-dialog-button-min-width:42px`, `--sesl-dialog-button-ink:var(--sesl-text1)`, and the 3px inner focus role. Keep 17px semibold existing type. Current 36px minimum, 12/4 padding are aligned; current 12px radius, accent-for-all-actions, absent min width, no disabled selector and 2px focus outline are gaps. Divider style must remain a divider layer while content scales, not scale the separator with the button.

### DividerButtonLayout floating capsule actions

Evidence: `R/values/dimens.xml:2371–2385,2418,2422,2426–2428`; `styles.xml:2128–2152,1521–1525,3864–3870`; `drawable/sesl_divider_button_layout_*`; `V/com/google/android/material/oneui/dividerbuttonlayout/DividerButtonLayout.java:80–95,121–145,249–260`; `V/pa/b.java:33–61,76–100,111–115`; `layout/sesl_divider_button_layout_divier_button.xml` (spelling is native).

- Outer capsule radius 999dp, padding 6dp on all sides, elevation 4dp. Neutral fill `#fcfcff`/`#252528` at .96 alpha in non-blur selectors; blur background is transparent with platform blur. Stroke-background application and blur are enabled by default in constructor. CSS shadows/blur remain approximations of Samsung compositing.
- `sesl_divider_button_layout_button_height=52dp`. **Measurement nuance:** on completely unspecified height, the layout sets **52+6+6=64dp total**; with AT_MOST it sets min height 52dp. Therefore “the whole capsule is always 52dp tall” is wrong. Match the actual intended host constraint before choosing web height.
- Button width clamps 90.5–173.5dp (rounding to Android pixel grid at runtime). Outer horizontal padding 10dp; internal text/button highlight padding H6dp/top 2dp/bottom 4dp. Text 17dp semibold. Children expose button semantics, take menu-item enabled/content-description state, hide text for custom action views.
- Divider 1dp ×16dp, centred, outline-high `#848487`/`#a3a3a7`, resource alpha .23. Its presence separates adjacent visible items, not each button's outline.
- Each button's recoil mask is a capsule; no resting coloured fill. Text `#010102`/`#fcfcff`, disabled .4. Animator `?seslSmallTouchAnimator` resolves to `@animator/sesl_recoil_button_selector` in this APK’s base light/dark themes (`styles.xml:1319,1339`): scale .96,100/350ms. App themes can override the attribute.

**Web:** compose existing `Button` with `emphasis="low"` inside an explicit `.ui-divider-button-layout.ui-surface-floating.ui-rim`; use new `--sesl-divider-button-min-width:90.5px`, max 173.5px, inner 52px, outer-padding 6px, divider 1×16 and .23 alpha. Existing `.top-app-bar-action-group` is an icon capsule and should not inherit text widths. No DividerButtonLayout component currently exists. Do not make every normal button glassy or give it a rim.

### Show-button-shapes accessibility mode

This is a **persistent affordance**, independent of hover, press and focus. Add an explicit website preference such as `html[data-sesl-button-shapes]`; there is no CSS media query that reports Samsung's system setting.

- General action text shape: `R/drawable/sesl_action_text_button_show_button_shapes_shape_mark.xml`: inset H5/V4dp, paddingH7dp, radius 2dp, stroke **2 physical px** (`dimens.xml:2043–2045`, plus 2738–2739). Icon action shape uses 11dp horizontal inset (`sesl_action_icon_button_show_button_shapes_shape_mark.xml`); more-button shape has asymmetric left 3/right 20dp inset.
- `color/sesl_show_button_background_color.xml`: enabled `sesl_show_button_shapes_color_default` = CSS `#ffffff47`, disabled `#ffffff66`. Stroke enabled `#0000004d`, disabled `#00000066` (`values/colors.xml:1337–1340`). These source resources are not automatically inverted for night mode.
- Dialog resources: `sesl_dialog_btn_show_button_shapes_borderless` insetH4/V2dp for ripple; shape mask radius 2dp, fill `#ffffff47`, stroke 1 physical px `#0000004d`. Modern AlertController also delegates to a Samsung framework reflector, so the exact rendered modern system shape can depend on firmware. Do not present compatibility mask alone as live One UI 9 proof.

**Gap:** no show-button-shapes state exists in `Button.tsx`, `ui.css` or the gated button skin. Add a persistent layer to flat/icon/dialog controls, with separate state-disabled colours; do not trigger it only on `:focus` or emulate it by permanently outlining all controls.

## 3. Chips and expanding chip groups

### Geometry and styles

Evidence: `R/values/styles.xml:2658–2696,3695–3698,5202–5222`; `dimens.xml:420–430`; `R/color/mtrl_*chip*.xml`; `V/com/google/android/material/chip/Chip.java` and `SeslChipGroup.java`.

| Contract | Exact values / rules |
|---|---|
| Base Material chip drawable | min visual height 32dp; shape overlay 50% corners → pill /16dp at 32dp high; min touch target 48dp, enforcement true. A 32dp visual pill is not a 32dp hit target. |
| Font | Base uses `?textAppearanceBody2`; `mtrl_chip_text_size=14sp` exists, but actual text appearance can override it. SESL people-chip resource `chip_text_size=14sp`. |
| Base padding | chip start 4/end 6dp; text start 8/end 6dp; icon start/end 0; leading icon 24dp. Without icons, accumulated inline content spacing is 12dp per side (4+8,6+6). |
| Close | Base close icon 18dp with 2dp each side, `ic_mtrl_chip_close_circle`; tint onSurface .87 enabled, .21 disabled, 1 on press/focus/hover. Separate `chip_close_icon_size=20dp` exists for SESL chip resources; do not conflate it with the base 18dp. |
| Stroke | Base `chipStrokeWidth=0dp`; no universal 1px outline. |
| Choice | checkable true; checked icon set but hidden; leading and close icons hidden. Single/multi selection belongs to group configuration. |
| Entry | checkable true, inherits base close-icon visibility. |
| Action | closeIconVisible=false; base is not checkable. |
| Group | horizontal gap 8dp, singleLine=false and singleSelection=false defaults. SESL people-picker group uses gapH8/V10dp, padding 6dp each edge; chip_height 32dp and start_width 32dp; expanded end reservation 44dp. |

### Colours and states

Two paths coexist and must be exposed deliberately:

1. **SESL neutral chip resources:** `sesl_chip_background` is `#e4e4e7` light / `#3a3a3d` night; `sesl_chip_text_color` is text 3 `#4d4d52` / `#ccccce` (`R/values/colors.xml`, `values-night/colors.xml:524–525`). These are colours, not a complete selected-state selector, and the inspected base Material style does not itself bind them. Selection colour for a custom SESL chip cannot be inferred from these aliases alone.
2. **Bundled Material Choice** selectors: enabled selected **or checked** fill `?colorPrimary` at .24, text primary; enabled unselected fill onSurface .10, text onSurface .87; disabled fill onSurface .12, text onSurface .33. Chip surface is `?colorSurface` beneath the translucent fill. Thus for an explicitly chosen Samsung palette, primary `#387aff` at .24 is CSS `#387aff3d`; choosing onSurface `#010102`/`#fcfcff` gives unselected overlays `#0101021a`/`#fcfcff1a`, but these substitutions are **adaptations conditional on host theme**, not universal Material light/dark hex.
3. **Material Entry/base** enabled selected/checked fill onSurface .18, enabled unselected .10, disabled .12; text .87/.33. Choice is not the same as Entry.
4. Ripple is `mtrl_on_surface_ripple_color` for base, `mtrl_choice_chip_ripple_color` for Choice, using theme attributes. Generic `mtrl_chip_state_list_anim` changes translationZ to 3dp while pressed and back 0 over 100ms; this is distinct from SESL view recoil or group expansion.

Close action has its own hit bounds and accessibility handling (`Chip.java` close-icon methods); a removable chip needs a separately labelled close action without nesting a button inside a button. Native selection/close/disabled states must not accidentally toggle each other. Preserve keyboard focus and accessible selected/checked semantics. Pointer hover is not selected state.

### 450ms group motion and expansion

`R/values/integers.xml:87` `sesl_chip_default_anim_duration=450`; `interpolator/sesl_chip_default_interpolator.xml` = cubic-bezier(.22,.25,0,1). `V/.../chip/SeslChipGroup.java:45–125` attaches it to appearing/disappearing and layout changes with zero start delay. Add fades 0→1; remove 1→0. Lines 143–161 animate group height over 450ms when the height difference reaches at least a 32dp chip. The first child does not receive the same addition transition as subsequent children. This is **not evidence of a 450ms selection-colour transition**.

`F/com/google/android/material/chip/SeslExpandableContainer.java:75–107,115–189,193–224,268–272`: collapsed mode contains a horizontal scroller, reserves 44dp at its end, and floats an expansion action when content overflows. Expanded mode moves child group content out of that scroller, preserves/restores scrollX, disables automatic disappearing of the expansion action, and accommodates RTL child order. The expansion button resources are 36dp size, elevation 5dp, top margin 4dp/end margin 8dp (`R/values/dimens.xml:747–750`). Group height and child layout animations are distinct from this reparenting behaviour. Overflow-only expansion is not equivalent to always wrapping a flex row.

**Web mapping:** keep `Chip` (`Button.tsx:20–24`), add variant contracts (`action`, `choice`, `entry`) rather than assuming every chip toggles. Suggested `--sesl-chip-height:32px`, `--sesl-chip-touch-target:48px`, `--sesl-chip-radius:16px`, `--sesl-chip-text-size:14px`, `--sesl-chip-close-size:18px` (separate SESL custom 20px), `--sesl-chip-gap-inline:8px`, `--sesl-chip-gap-block:10px`. Reuse existing `--sesl-duration-chip:450ms` and ease only for group insertion/removal/reflow/height. For a bounded expandable group use actual measured before/after heights and preserve focus and scroll position; reduced motion can commit immediately.

**Gaps:** `ui.css:134–142` draws 36px chips with a 1px outline, transparent unselected background, 15px (`--sesl-font-size-sm`) text, padding 8px V/16px H, selected solid primary-high with on-accent ink, and 450ms selection colour transitions. None matches the base 32dp no-stroke Material Choice contract; the neutral SESL aliases also are not used. `Chip` forwards native `disabled`, but has no close-specific/group behaviour or dedicated disabled visual selector. `.ui-chip.floating-search-filter-chip-label` at line 320 further overrides fill/padding/type; audit that call site separately instead of assuming global Chip CSS controls it.

## 4. FABs and go-to-top

### Search FAB

`R/values/dimens.xml:2689,2703`: `sesl_search_fab_radius_size=28dp`, `sesl_search_view_fab_size=56dp`. `V/androidx/appcompat/widget/SearchView.java:783–816` makes a 56×56dp end-aligned circular view, end margin 20dp, elevation `sesl_figma_elevation_md`=4dp. Fill `sesl_search_textfield_color{,_dark}`=`surface_brightest`=`#fcfcff`/`#3a3a3d`; icon `sesl_search_view_icon_color{,_dark}`=`#010102`/`#fcfcff`. Blur/stroke application occurs in `SearchView.java:1300–1320`. Search FAB is a mode of SearchView with expansion/morph behaviour; it is not a generic primary-coloured Material FAB. Detailed search transition choreography belongs with the companion search research.

**Web:** use the existing floating search feature and `ui-surface-floating`/`ui-rim` primitives; add `--sesl-search-fab-size:56px`, radius 28px, margin-end 20px and the correct surface-brightest fill. Include viewport safe-area insets as a web adaptation. Expanded `.floating-search-bar` is a 52dp/26dp plate, so do not apply 56/28 to the expanded field.

### Go-to-top

`R/values/dimens.xml:2484–2487`: size 40dp, radius 20dp, scrollable gap 24dp, elevation 4dp. `sesl_go_to_top_background_light` fills `#fcfcff`; dark background fills `#3a3a3d`. Current `sesl_go_to_top_{light,dark}` vectors use `_v35` arrow bottom/top roles: light `#010102` / `#848487`, dark `#fcfcff` / `#a3a3a7`; older non-v 35 aliases differ and should not overwrite these.

`G/androidx/core/widget/SeslGoToTopController.java:150–174` centres it in the usable padded scroll region and positions above configured bottom padding plus immersive padding; not intrinsically bottom-right. It hides when the host cannot scroll up. Auto-hide interval 1500ms (line 323). Press uses pressed state while within bounds; leaving/cancelling releases it. `SeslGoToTopAnimationHelper.java:24–26,99–117` uses target alpha 1 with blur or .9 without and scale spring .94→1, stiffness 361/damping 1. `SeslGoToTopAnimationConfig.java:12–29` uses a linear alpha fade 80ms without the graphics surface-transition feature, otherwise 150ms (`G/com/samsung/android/ocr/MOCRLang.java:34` resolves the decompiler constant). It is not a 350ms button show/hide animation.

**Web:** new `.ui-go-to-top` built from the existing floating surface, accessible button label,40px visual circle with optional enlarged transparent hit target; `--sesl-go-to-top-size:40px`, gap 24px and idle timeout 1500ms. Do not steal focus when appearing; hidden must also be noninteractive. Smooth scroll/reduced-motion and safe-area placement are adaptations. No shared go-to-top component exists in the inspected UI primitives.

### Generic and extended Material FABs

Present in bundled styles, not proof of a distinct Samsung extended-FAB default: `R/values/styles.xml:4925–4939,5249–5294`.

- Generic Material normal 56dp, mini 40dp; icon 24dp; elevation 6dp (different from SESL search 4dp), min touch 48dp; circle 50% shape overlay. Material hovered/focused translationZ2dp, pressed 6dp; disabled 0. Older Design style has hover/focus 6dp too, so keep styles distinguished.
- Extended: min width 120dp/min height 48dp; padding top/bottom 12dp, default start/end 20dp; icon variant start 12/end 20dp; icon 24dp/gap 12dp; shape overlay `cornerSize=@null` (runtime corner resolution not established here), collapsedSize 56dp; elevation 6dp + hover/focus 2 or press 6; no vertical inset. State animator 100ms, enabled-rest delay 100ms; disabled elevation/translation 0. `extendStrategy=wrap_content`; runtime extend/shrink can interpolate width/height/padding and label opacity via motion specs. No universal screen-edge placement is encoded in these styles. Extended size expand/collapse uses 200ms fast-out-slow-in for width/height/start/end padding; label opacity expands 83ms after 117ms, collapses 33ms after 16ms. Extended show opacity 0→1 and scale.8→1 take 150ms; hide opacity 1→0 takes 75ms. Generic Material FAB show uses opacity 15ms after 30ms, scale 330ms, iconScale 240ms after 90ms; hide opacity 15ms after 150ms, scale 135ms, iconScale 180ms. Full motion specs/easings are included in Appendix B; omitted endpoints in specs are supplied by runtime.
- `mtrl_fab_bg_color_selector`: enabled `?colorSecondary`, disabled onSurface .12; icon/text onSecondary vs disabled onSurface .38; ripple is theme based. A single fixed blue/white light/dark pair would be an invented global answer.

**Web:** add only when a real call site needs it; an extended option can reuse `Button` and a 56px collapsed icon variant with `--sesl-fab-*` tokens. Do not apply it to `.top-app-bar-action-group` or replace SESL SearchView geometry with Material defaults. Current UI library has no explicit FAB/extended-FAB component.

## 5. Switch

### Dimensions, vector bounds and states

`R/values/dimens.xml:2787–2788`: track width 32dp, focus gap 2dp. `drawable/sesl_switch_track_{on,off,dark_off,disabled_on,disabled_off,dark_disabled_off}.xml`: track 20dp high, radius 10dp. `drawable/sesl_switch_thumb_selector_{light,dark}.xml` is an animated selector with separate disabled, on/off pressed, on/off unpressed states and four transitions. It is not the same as the older `sesl_switch_thumb_*` layer-list resources or Material switch drawables.

**Critical derived geometry:** `sesl_switchthumb*.xml` has 20×20dp viewport and bounds. Rest fill path radius 32 × group scale.25 → **8dp radius /16dp visible white disk**, centred at 10,10. Press scale.2 →6.4dp radius /12.8dp disk. Travel 32−20=12dp (`V/.../SwitchCompat.java:309–322,814–849`, no extra width for the default 20/32 ratio). At rest the white disk is inset 2dp inside its 20dp bounds.

The outer path radius 40 × .25 would be 20dp diameter, but **its fillAlpha is 0** in the inspected on/off rest, press and dim vectors. `sesl_switchthumb_stroke_ellipsepath1custom1_fill1_s3pg1p2_{pressed,unpressed}.xml` even holds 0→0 over 200ms plus 16ms. Therefore `sesl_switch_thumb_off_stroke_color=#8c8c8c` is a real resource **but does not establish a permanently visible ring in this modern vector path**. Theme-specific/older layer-list variants can differ. Do not infer appearance from colour names alone.

| State | Light | Dark | Evidence |
|---|---|---|---|
| Track on | `?colorPrimary` (base `#387aff`) | same base primary | `color/sesl_switch_track_on_color_light.xml`; enabled track shared |
| Track off | `#a3a3a7` | `#636368` | `sesl_switch_track_off_color{,_dark}` |
| Track disabled on | primary at .4 | primary at .4 | `color/sesl_switch_track_on_disabled_color.xml` |
| Track disabled off | `#99999e66` | `#63636866` | explicit disabled resources |
| Thumb enabled on/off | `#fcfcff` | `#fcfcff` | modern shared enabled vectors |
| Thumb disabled on/off | `#fcfcff` | `#858585` | separate `_dark_*_dim` vectors |
| Off stroke resource | `#8c8c8c` | `#8f8f8f` | available but modern vector alpha 0 |
| Disabled off stroke resource | `#8c8c8c66` | `#8f8f8f66` | likewise path-dependent |

`sesl_switch_recoil_background_{light,dark}.xml` has a **13.5dp radius** hotspot overlay. `SwitchCompat.java:445–454` sets hotspot bounds to the thumb bounds, so it follows the thumb. Native overlay diameter 27dp, not a 13px shadow spread around an already 20px disk. Focus is a 3dp inner stroke with 13.5dp corner radius in its own foreground; reserved focus gap 2dp is distinct from the track radius.

### Interaction and animation

- `SwitchCompat.java:1027–1057`: actual change performs Samsung haptic index 27 (firmware-specific, not a portable waveform), animates position to 0/1 over **300ms** using `.22,.25,0,1`; a 150ms assignment immediately overwritten by 300ms is decompiler-visible dead setup, not a second duration.
- Thumb press/release shrink `.25↔.2` over **200ms** with cubic-bezier(.4,0,.6,1) from `anim/easing_custom_0_400_0_000_0_600_1_000.xml`. Overlay still follows its separate 100/350ms recoil fade. Appendix B preserves all vector targets.
- `SwitchCompat.java:879–1014`: touch-slop gates dragging; drag updates position continuously and clamps; release uses velocity and position; direction accounts for RTL; cancellation reverts instead of committing; `getTargetCheckedState` at 305–306 is `position > .5`. The obfuscated velocity branches at 899–906/974–983 are inconsistent decompiler output, so **a precise Samsung fling cutoff is unknown** from this source. Do not assert the website 250ms/8px heuristic is extracted native behaviour.
- No large “ON/OFF” text inside the track: `showText=false` (`styles.xml:2299–2307`). Preserve semantic switch checked/disabled state and external label.

**Web mapping:** keep `Switch.tsx` and drawing-only `SwitchIndicator.tsx`. The input remains the state owner. Keep 32×20 visual track and 12px travel; make a 20px positioning wrapper with a centred 16px fill, rather than drawing the wrapper as a 20px disk. New tokens `--sesl-switch-thumb-size:16px`, `--sesl-switch-thumb-bounds:20px`, `--sesl-switch-thumb-pressed-scale:.8`, `--sesl-switch-position-duration:300ms`, `--sesl-switch-press-duration:200ms`, `--sesl-switch-press-ease:cubic-bezier(.4,0,.6,1)`, `--sesl-switch-overlay-radius:13.5px`, explicit disabled track/thumb roles. Keep 44×44 current host as a **web hit-target policy**, not an Android resource measurement. Use actual pointer-velocity tracking if closer fling parity is required; preserve scrolling cancellation and keyboard space activation.

**Current gaps (`ui.css:163–191`, `Switch.tsx:7–11,51–65`):** 20px disk including 2px permanent ring instead of 16px visible fill; dark stroke hardcoded light 8c rather than 8f; checked track/ring uses primary-high rather than primary; 350ms (`duration-menu-enter`) thumb travel rather than 300; shrink shares 350ms standard curve rather than 200ms `.4,0,.6,1`;13px shadow spread gives a much larger halo than a 27dp diameter circle; whole-control .4 disabled opacity loses explicit dark 858585 and disabled-track values. Flick 250ms/8px, drag slop 4px and midpoint `>=` are web choices, not exact native contracts. `Rows.tsx` already uses real input/labels and prevents navigation from replacing switch semantics.

## 6. Checkbox and radio

### Shared visual bounds and focus

`R/drawable/sesl_btn_check.xml` and `sesl_btn_radio.xml` select disabled unchecked `_001`, disabled checked `_025`, normal unchecked `_000`, normal checked `_026`, forward animation `_024` and reverse `_002`. These are circular SESL controls, not square Material checkboxes. `styles.xml:1441–1448,1477–1483` supplies the 32dp compound-control hotspot and foreground focus without a generic button .96 scale animator.

`sesl_compound_button_icon_size=32dp`, ripple radius 16dp, focus stroke inset 2dp (`dimens.xml:2257–2259`). Vectors 32×32 with centre 16,16 contain a radius 36 path scaled.25: 18dp centreline diameter, stroke 6×.25=1.5dp → **19.5dp outside diameter** unchecked. Selected radio ring stroke 8×.25=2dp →20dp outside diameter. Radio dot radius 20×.25=5dp →10dp diameter. Selected checkbox circle radius 40×.25=10dp →20dp diameter; the check is knocked out of the blue fill by animated path morphs, not simply a font check character.

`?colorControlNormal` binds `sesl_control_normal_color_light`→the theme-following `basic_token_sys_surface_container_higher`, so base light `#a3a3a7`, night `#636368`. Selected paths use `?colorPrimary`, base `#387aff` both modes. Disabled vector stroke/fill alpha .4, enabled 1; hidden layers 0. Text remains the hosting row's own text appearance. Hover/press/focus overlay uses the shared recoil state rules, and the 32dp area has 3dp inner focus stroke/inset 2. A full preference row remains the click target rather than only the small circle.

### Exact animation structure

- Checkbox `anim/sesl_check_outcircle_scaley_0`: X/Y `.25→.2` over 133ms with `(.5,0,.82,1)`, then `.2→.25`150ms with `(.1,0,.12,1)`; together for X/Y, sequential within each axis. Reverse swaps timing/order as encoded. Total 283ms.
- The two checkbox inner layers fade and grow in stages and morph `pathData` to reveal the check. Their scale tracks end at 283ms, fill-alpha tracks at 298/299ms, and check-path morph tracks at 300ms. The full named paths and each animator are indexed in Appendix B; **a single opacity or scale transition cannot reproduce this**.
- Radio has the same outer 133+150ms recoil; normal/selected ring alpha crossfades and a separate inner dot animation `.0→.25`,233ms with 50ms startOffset and `(.365,.483,0,1.215)` overshoot. Reverse mirrors dot scale with its encoded offset. Outer/dot timelines reach 283ms, but the ring-alpha resources append a 16ms hold and end at 299ms; complete radio state transition therefore reaches 299ms. CSS cubic-bezier permits y>1; clipping it to 1 would remove the intended overshoot.
- The `_024` and `_002` animated-vector files identify exact target mappings. Older `sesl_radio_to_on_*` / `sesl_list_checkbox_*` resources also coexist; do not combine their unrelated timelines with this selected animated selector.

**Web mapping:** retain native radio input in `Rows.tsx:130–138`, draw a 32px icon viewport and SVG shapes with the above 19.5/20px ring and 10px dot, and give the row activation/focus semantics. Add a `Checkbox` primitive only for real uses, using native checkbox semantics plus matching SVG. Tokens `--sesl-compound-icon-size:32px`, `--sesl-compound-ring-unchecked-width:1.5px`, `--sesl-radio-ring-size:20px`, `--sesl-radio-dot-size:10px`, `--sesl-compound-recoil-duration:283ms`, `--sesl-checkbox-selection-duration:300ms`, `--sesl-radio-selection-duration:299ms`, `--sesl-radio-dot-duration:233ms`, `--sesl-radio-dot-delay:50ms`; state masks cancel cleanly when changed mid-animation. Disabled controls must not animate or activate.

**Gaps:** `.ui-radio` (`ui.css:147–160`) uses 22px outside diameter,2px unselected border, dot based on `inset:3px` rather than explicit 10dp, 350ms standard-only reveal and no outer recoil/crossfade. Its unselected outline-high is `#848487`/`#a3a3a7`, not native controlNormal `#a3a3a7`/`#636368`. It has no 32dp icon viewport or focus-inner-stroke layer. No circular checkbox primitive exists in the inspected UI layer.

## 7. Seekbar / range

Evidence: `R/values/dimens.xml:2714–2727`, `styles.xml:2560–2574`; `drawable/sesl_scrubber_progress_horizontal.xml`, `sesl_scrubber_control_anim_{light,dark}.xml`, `sesl_seekbar_*`, `sesl_level_seekbar_*`; `G/androidx/appcompat/widget/SeslAbsSeekBar.java`.

| Mode | Geometry | Behaviour / motion |
|---|---|---|
| Normal XML track/thumb | Track 3dp, horizontal padding 16dp, min/max style height 21dp; ripple radius 16dp; resource thumb radius 6.5dp/stroke 2dp. Track is not a touch-target height. XML vector has separate press/unpress selector. | Legacy/vector press scale 1.176→1.29 over 533ms, release 1.29→1.176 over 133ms, Android fast_out_slow_in `(.4,0,.2,1)` (`anim/sesl_seekbar_thumb_*_thumb_anim.xml`). This differs from programmatic expand-mode thumb animation. |
| Programmatic expandable normal | Track grows 3→13dp; thumb radius 6.5dp at rest. | Slider thickness 250ms each way, SINE_IN_OUT_80 `(.33,0,.2,1)`; programmatic thumb radius→0 on press 100ms linear,0→rest 300ms SINE_IN_OUT_90 `(.33,0,.1,1)`; track becomes prominent while thumb disappears. |
| Explicit MODE_EXPAND (5) | Track 14→22dp; thumb radius 10dp; level draw padding 7dp each end. | Uses same programmatic thickness and thumb animations with these sizes; mode switch code 1659–1663. Do not confuse 14→22 with 3→13 resources. |
| MODE_LEVEL (8) |14dp track/radius 7dp;8×8dp tick dots,7dp end draw padding;20dp white thumb with 2dp primary stroke. | Native draws tick marks across the value interval (`drawTickMarks`,1002–1020); mode 1665–1672 installs level track/ticks/thumb. Disabled ticks/thumb use explicit selectors. |

Track normal `sesl_seekbar_control_color_default`: light CSS `#17171a1a`, dark `#fcfcff26`; activated `#387aff`, secondary `#7ab9cb`. Disabled activated light `#dedee1`, dark `#5a5a5d`. Level tick normal light `#a3a3a7`, dark `#636368`; disabled light `#a6a6a9`, dark gray_D9 `#77777a`. Level thumb fill `#fcfcff` light / `#010102` night (`values-night/colors.xml:571`, gray_D1); stroke primary, disabled level stroke `#dedee1` light / `#5a5a5d` night. Disabled ticks are `#a6a6a9` light / `#77777a` night. Warning/dual-colour overlap uses orange `#e65b17` activated and `#c9c9cc73` background, and is a separate mode/threshold rule, not a default orange gradient.

The XML normal thumb has 18×18dp bounds /26-unit viewport. Its ±8.5 path scaled 1.176 gives a derived 13.84dp fill diameter; the 2.5-unit stroke adds about 2.04dp, for 15.88dp total outside bounds at rest. Press scale 1.29 gives about 17.42dp outside diameter. These XML-vector sizes are distinct from the programmatic 6.5dp-radius thumb resource. `sesl_seekbar_ripple_color` explicitly suppresses the expand background ripple while pressed, allows `?colorControlHighlight` when focused and is otherwise transparent; track/thumb morph provide press feedback.

`SeslAbsSeekBar.java:1470–1500,1730–1755` supports **seamless** internal 1000× progress: continuous drag followed by 300ms rounding to discrete value on release with SINE_IN_OUT_90. `onStartTrackingTouch` cancels ongoing value animation. Keyboard arrows and RTL/vertical handling are implemented separately; disabled touch/key mutation is suppressed. Thumb follows the pointer immediately during drag; do not debounce rendering or snap each pointermove. Samsung haptic indices are platform-specific; do not fabricate equivalent browser haptic patterns.

**Web mapping:** use native `<input type="range">` for accessibility and keyboard semantics, custom track/thumb drawing with `--sesl-seekbar-track-size:3px`, expand 13px, mode-expand 14/22px, thumb-radius 6.5px, mode-expand-radius 10px, focus-height 28px/padding 7px, hit-target policy 44/48px. The pointer value must remain continuous; if logical steps require it, snap only on release. Define explicit normal/expand/level variants instead of resizing one shared slider dynamically without intent.

**Gap:** no reusable seekbar component or these mode/state contracts appears in `app/components/ui`, `ui.css`, or `sesl-skin.css`. Existing generic input styling elsewhere is not evidence of an SESL range port. A future range implementation needs variant geometry, tick semantics, disabled palette, pointer cancellation and focus, not just an accent-coloured CSS thumb.

## 8. Spinner / dropdown and edit text

### Spinner and dropdown

`R/values/styles.xml:2581–2593,2440–2444`, `dimens.xml:2762–2773`; `drawable/sesl_spinner_background_{light,dark}.xml`:

- The spinner is start/centre aligned, zero dropdown H/V offset, overlapAnchor=true, menu popup surface/elevation 4dp and popup animation style. No generic state-list scaling animator is specified.
- Recoil mask 48dp high/radius 26dp. Normal arrow viewport 22×24dp; reserved arrow region 36dp =22+14dp end padding. Actual filled triangular glyph is smaller within that viewport (`sesl_spinner_mtrl_am_alpha_light.xml`), not a full 22px chevron. Narrow version reserves 24dp, end 2dp.
- Item padding start 20/end 6/top 4/bottom 4dp, text 17sp. Narrow item start 6/end 6dp. Selected display and dropdown row layouts are distinct; arrow reservation is additional to content placement.
- Arrow normal `sesl_spinner_icon_color_default_light`=`#010102`, dark=`#fcfcff`; disabled light CSS `#25252866`, dark `#eaeaeb66`. Text normal same text 1, disabled .4, checked `?colorPrimaryDark` (`color/sesl_spinner_dropdown_text_color_{light,dark}.xml`). Theme overrides determine selected accent exact hex.
- Popup selection moves checked state and updates display; focus belongs to the trigger and active menu item, not to a drawn arrow.

**Web:** preserve existing `ChoiceRow` and `Menu` (`Rows.tsx:98–115`) as the preference-style dropdown; it intentionally makes the **whole row** a trigger and shows the current value. Add a distinct spinner trigger variant to `Menu` only where a standalone spinner is wanted, with `--sesl-spinner-height:48px`, radius 26px, arrow-region 36px, icon 22×24px and 17px typography. Use established menu keyboard/focus return. Do not put the native arrow onto all choice rows or present `ChoiceRow` as a pixel-identical spinner.

**Gap:** no standalone SESL spinner drawing; legacy `ChoiceRow` uses 16px stroked chevron and SESL `ChoiceRow` has no arrow by design. These are component-type differences, not a reason to overwrite all row CSS.

### EditText

`R/values/styles.xml:2086–2096,2106–2109`; `dimens.xml:2393–2396`; `drawable/sesl_edit_text_background_{light,dark}.xml`:

- Text 17sp/sec/400; background drawable inset left/right 4dp, top 10dp, bottom 7dp. These are **background insets**, not a complete content padding, field height or CSS outer margin specification. Background is a tinted nine-patch underline, not a filled rounded rectangle.
- Selector priority disabled → focused → pressed → normal. Focus and press use activated nine-patch; normal/disabled use default nine-patch. Raster inspection of `drawable-xxhdpi/sesl_textfield_default_alpha.9.png` and `_activated_alpha.9.png` establishes centre underline thickness 3px/6px at 3× density: **1dp normal,2dp focused/pressed**. This is source-asset geometry; runtime scaling still depends on host bounds. See Appendix A6 for nine-patch padding/stretch details.

| Role (`sesl_edit_text_*`) | Light | Dark |
|---|---|---|
| Text `color_*` | `#010102` | `#fafaff` (sesl_white, not text 1 fcfcff) |
| Disabled text `color_disabled_*` | `#848487` at .4 | `#99999e` at .4 |
| Hint `hint_color_*` | `#8c8c91` | `#999999` |
| Activated underline `tint_color_*` | `#010102` | `#e9e9ec` |
| Normal underline `tint_color_unfocused_*` | `#8c8c91` | `#999999` |
| Disabled underline `tint_color_disabled_*` | `#bebebe` | `#454545` |

Resource qualifiers also matter: `values-land/dimens.xml:38–39` reduces dialog bar bottom margin/padding to 8dp; tall-land/wide-screen qualifiers can restore 16/20dp. `values-h441dp/dimens.xml:6` increases action show-button-shape vertical inset to 6dp. Appendix A lists relevant non-language dimension overrides.

Text cursor is `sesl_text_cursor`: width 2dp, inset 0 physical px (`dimens.xml:2848–2849`), tint `?colorPrimary` (base `#387aff` both modes); underline focus colour and cursor colour are separate roles. Standard editing, IME composition, selection and disabled/read-only semantics should stay native in the browser. Android `breakStrategy=simple`/hyphenation none are not new input interaction rules.

**Web:** a reusable `.ui-edit-text` can retain native input/textarea with an underline layer inset 4px H and top 10/bottom 7px, new `--sesl-edit-text-*` palette tokens and existing 17px font. SearchView has its own filled plate and must retain that contract. Avoid copying this underline to `.floating-search-bar input`.

**Gap:** no generic edit-text control exists in `app/components/ui`; current search input styling is the dedicated search contract. The source assets support 1px normal/2px active underline at 1 CSS px per dp; exact compositing, baseline alignment and host padding still require visual verification.

## 9. Badges: dot, number, N

Evidence: `R/values/dimens.xml:2196–2197,2201–2207,2523–2524,2538–2543,2561–2567,2596,2794–2798`; `drawable/sesl_preference_dot_badge.xml`, `sesl_dot_badge.xml`, `sesl_noti_badge.xml`, `sesl_tab_n_badge.xml`; `layout/sesl_action_menu_item_badge.xml`; `G/androidx/appcompat/view/menu/ListMenuItemView.java:135–171`.

| Variant | Contract |
|---|---|
| Preference dot |6×6dp circle; `color/sesl_preference_dot_color.xml` selects `sesl_preference_dot_badge_background_color=#e65b17`, disabled at .4; not a text bubble. Existing `.ui-row-dot`6px with orange role is the right kind of shape, but must use the resolved dot role and host-layout margins. |
| Menu / navigation dot |6dp; menu top 17/end 5dp, list-menu dot top 2/end 3dp; navbar dot 6dp. Offsets are host-specific, not universal superscript placement. |
| Menu numeric pill | `sesl_badge_default_width=13dp`, additional_width 4dp. ListMenuItemView formula **width 13+4×formatted-string-length**, height 17dp: one digit 17×17; two digits 21×17. Numeric value clamps to 99, localised with NumberFormat, no universal 99+ suffix. `sesl_noti_badge` corner 9dp, fill menu_badge_background `#e65b17`, text `sesl_menu_badge_text_color=#fafaff`,11sp. |
| Tab numeric | min width 17dp, height 17dp, text 11sp, y offset−5dp. Do not apply menu digit-width arithmetic to every tab automatically. |
| Navigation number | resource text 9sp; placement differs from tab 11sp/menu 11sp. |
| N badge | `sesl_tab_n_badge` wraps a tinted **nine-patch** asset; fill `sesl_badge_background_color=#e65b17` (both modes). Navbar N start 3/top 6dp; tab offsets depend on icon/label mode (e.g. icon+label−7/−4dp). The xxhdpi file is 53×53px including 1px nine-patch guides, leaving 51×51px = **17×17dp** content. It contains a circular background and **no N glyph**; content padding is 8px left/9px right (2.67/3dp at 3×), no vertical padding. `V/ia/l.java:912–928` uses it behind a measured TextView. Font weight is not specified by the background. Navbar layout uses 9sp text (the older bottom-navigation layout uses 9dp); text colour is `sesl_badge_text_color=#fafaff`. “N” content can also be localised (`values/strings.xml`, `sesl_action_menu_overflow_badge_text_n`, and locale variants); do not hardcode English N as a universal semantic label. |

A badge does not receive its own clickable/focusable state by default: action-menu layout says focusable/clickable=false and delegates accessibility to the host. Update the parent accessible name/description once; avoid duplicate live announcements for decorative text. Disabled host treatment is host-specific, not a universal badge .4 alpha.

**Web:** keep `.ui-row-dot` for preference dots; add a single reusable `Badge` primitive with `dot`, `number`, `new` variants only as needed. Tokens `--sesl-badge-dot-size:6px`, `--sesl-badge-number-height:17px`, `--sesl-badge-number-min-width:17px`, `--sesl-badge-number-extra-width:4px`, `--sesl-badge-radius:9px`, `--sesl-badge-fill:#e65b17`, `--sesl-badge-ink:#fafaff`, `--sesl-badge-text-size:11px`. Use a 17px-high circle/pill with the measured text and correct content padding for the N background; preserve localised glyph and host typography. A custom font/weight remains an adaptation. `.beta-chip` is a content/status label, not automatically a notification N/number badge.

**Gap:** current shared UI implements only `.ui-row-dot`; generic `.beta-chip` pill font/radius alone is not a notification-badge port. `/Users/tjg/Desktop/webroot/style.css:613–623` uses accent fill,2/8px padding,10px/800 text and radius 10px—useful imitation, not native numeric badge metrics.

## Confidence and remaining unknowns

- High: direct resource dimensions, neutral button colours, modern default inheritance, focus width, recoil timelines, switch visible-fill arithmetic, chip group 450ms, checkbox/radio selector mappings, spinner geometry, edit-text palette, menu badge formula.
- Derived: vector visible bounds,16→12.8dp switch fill,19.5dp checkbox/radio outer unchecked edge,64dp unconstrained DividerButtonLayout height, conditional CSS alpha hex. Preserve Android density/pixel-rounding differences when comparing screenshots.
- Unknown / conditional: platform-parent borderless styles and Samsung framework show-shapes rendering; per-app tint overrides; complete active theme values for generic Material chips/FABs; exact on-device N glyph/font rendering; final EditText baseline placement after native layout; fling threshold in inconsistent decompiler output; exact shadow/blur optics and perceived animation on device.
- Modern switch stroke warning: its named off-stroke colour exists, but the inspected vectors and alpha animators keep it transparent. Older layer-list/themed variants have separate colour contracts. Runtime confirmation is required before adding a visible ring.
- No live device, browser or screenshot verification was performed. No APK pull, install, UI navigation or phone unlock was attempted. This is a source specification and gap audit, not a visual acceptance report.


## Appendix A. Exact resource index and qualified values

These tables are extracted from the named local XML files. They complement the control-specific interpretation above. Raw source attributes are preserved when a value depends on a theme; no concrete theme hex is invented. Links are absolute local paths.

### A1. Dimensions and durations

| Resource | Raw value → resolved | Evidence |
|---|---|---|
| `chip_close_icon_size` | `20.0dp` | [R/values/dimens.xml:420](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:420>) |
| `chip_group_bottom_padding` | `6.0dp` | [R/values/dimens.xml:421](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:421>) |
| `chip_group_end_padding` | `6.0dp` | [R/values/dimens.xml:422](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:422>) |
| `chip_group_min_height` | `32.0dp` | [R/values/dimens.xml:423](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:423>) |
| `chip_group_start_padding` | `6.0dp` | [R/values/dimens.xml:424](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:424>) |
| `chip_group_top_padding` | `6.0dp` | [R/values/dimens.xml:425](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:425>) |
| `chip_height` | `32.0dp` | [R/values/dimens.xml:426](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:426>) |
| `chip_spacing_horizontal` | `8.0dp` | [R/values/dimens.xml:427](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:427>) |
| `chip_spacing_vertical` | `10.0dp` | [R/values/dimens.xml:428](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:428>) |
| `chip_start_width` | `32.0dp` | [R/values/dimens.xml:429](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:429>) |
| `chip_text_size` | `14.0sp` | [R/values/dimens.xml:430](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:430>) |
| `design_fab_border_width` | `0.5dp` | [R/values/dimens.xml:621](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:621>) |
| `design_fab_elevation` | `6.0dp` | [R/values/dimens.xml:622](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:622>) |
| `design_fab_image_size` | `24.0dp` | [R/values/dimens.xml:623](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:623>) |
| `design_fab_size_mini` | `40.0dp` | [R/values/dimens.xml:624](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:624>) |
| `design_fab_size_normal` | `56.0dp` | [R/values/dimens.xml:625](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:625>) |
| `design_fab_translation_z_hovered_focused` | `6.0dp` | [R/values/dimens.xml:626](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:626>) |
| `design_fab_translation_z_pressed` | `6.0dp` | [R/values/dimens.xml:627](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:627>) |
| `expansion_button_elevation` | `5.0dp` | [R/values/dimens.xml:747](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:747>) |
| `expansion_button_margin_right` | `8.0dp` | [R/values/dimens.xml:748](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:748>) |
| `expansion_button_margin_top` | `4.0dp` | [R/values/dimens.xml:749](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:749>) |
| `expansion_button_size` | `36.0dp` | [R/values/dimens.xml:750](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:750>) |
| `mtrl_extended_fab_bottom_padding` | `12.0dp` | [R/values/dimens.xml:1541](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:1541>) |
| `mtrl_extended_fab_disabled_elevation` | `0.0dp` | [R/values/dimens.xml:1542](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:1542>) |
| `mtrl_extended_fab_disabled_translation_z` | `0.0dp` | [R/values/dimens.xml:1543](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:1543>) |
| `mtrl_extended_fab_elevation` | `6.0dp` | [R/values/dimens.xml:1544](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:1544>) |
| `mtrl_extended_fab_end_padding` | `20.0dp` | [R/values/dimens.xml:1545](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:1545>) |
| `mtrl_extended_fab_end_padding_icon` | `20.0dp` | [R/values/dimens.xml:1546](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:1546>) |
| `mtrl_extended_fab_icon_size` | `24.0dp` | [R/values/dimens.xml:1547](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:1547>) |
| `mtrl_extended_fab_icon_text_spacing` | `12.0dp` | [R/values/dimens.xml:1548](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:1548>) |
| `mtrl_extended_fab_min_height` | `48.0dp` | [R/values/dimens.xml:1549](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:1549>) |
| `mtrl_extended_fab_min_width` | `120.0dp` | [R/values/dimens.xml:1550](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:1550>) |
| `mtrl_extended_fab_start_padding` | `20.0dp` | [R/values/dimens.xml:1551](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:1551>) |
| `mtrl_extended_fab_start_padding_icon` | `12.0dp` | [R/values/dimens.xml:1552](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:1552>) |
| `mtrl_extended_fab_top_padding` | `12.0dp` | [R/values/dimens.xml:1553](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:1553>) |
| `mtrl_extended_fab_translation_z_base` | `0.0dp` | [R/values/dimens.xml:1554](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:1554>) |
| `mtrl_extended_fab_translation_z_hovered_focused` | `2.0dp` | [R/values/dimens.xml:1555](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:1555>) |
| `mtrl_extended_fab_translation_z_pressed` | `6.0dp` | [R/values/dimens.xml:1556](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:1556>) |
| `mtrl_fab_elevation` | `6.0dp` | [R/values/dimens.xml:1557](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:1557>) |
| `mtrl_fab_min_touch_target` | `48.0dp` | [R/values/dimens.xml:1558](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:1558>) |
| `mtrl_fab_translation_z_hovered_focused` | `2.0dp` | [R/values/dimens.xml:1559](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:1559>) |
| `mtrl_fab_translation_z_pressed` | `6.0dp` | [R/values/dimens.xml:1560](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:1560>) |
| `padding_view_width` | `44.0dp` | [R/values/dimens.xml:1759](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:1759>) |
| `sesl_action_button_icon_size` | `24.0dp` | [R/values/dimens.xml:2037](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2037>) |
| `sesl_action_button_last_text_end_padding` | `12.0dp` | [R/values/dimens.xml:2038](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2038>) |
| `sesl_action_button_min_width` | `34.0dp` | [R/values/dimens.xml:2039](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2039>) |
| `sesl_action_button_padding_horizontal` | `10.0dp` | [R/values/dimens.xml:2040](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2040>) |
| `sesl_action_button_side_padding` | `8.0dp` | [R/values/dimens.xml:2041](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2041>) |
| `sesl_action_item_icon_show_button_background_padding_horizontal` | `11.0dp` | [R/values/dimens.xml:2042](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2042>) |
| `sesl_action_item_show_button_background_inset_horizontal` | `5.0dp` | [R/values/dimens.xml:2043](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2043>) |
| `sesl_action_item_show_button_background_inset_vertical` | `4.0dp` | [R/values/dimens.xml:2044](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2044>) |
| `sesl_action_item_show_button_background_padding_horizontal` | `7.0dp` | [R/values/dimens.xml:2045](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2045>) |
| `sesl_alert_dialog_button_bar_height` | `48.0dp` | [R/values/dimens.xml:2050](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2050>) |
| `sesl_appbar_button_max_width` | `120.0dp` | [R/values/dimens.xml:2054](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2054>) |
| `sesl_appbar_button_max_width_multi` | `280.0dp` | [R/values/dimens.xml:2055](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2055>) |
| `sesl_appbar_button_round` | `16.0dp` | [R/values/dimens.xml:2056](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2056>) |
| `sesl_appbar_button_side_margin` | `8.0dp` | [R/values/dimens.xml:2057](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2057>) |
| `sesl_appbar_button_text_size` | `12.0dp` | [R/values/dimens.xml:2058](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2058>) |
| `sesl_badge_additional_width` | `4.0dp` | [R/values/dimens.xml:2196](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2196>) |
| `sesl_badge_default_width` | `13.0dp` | [R/values/dimens.xml:2197](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2197>) |
| `sesl_button_corner_radius` | `18.0dp` | [R/values/dimens.xml:2244](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2244>) |
| `sesl_button_inset_horizontal` | `@dimen/sesl_control_inset → 4.0dp` | [R/values/dimens.xml:2245](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2245>) |
| `sesl_button_inset_vertical` | `6.0dp` | [R/values/dimens.xml:2246](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2246>) |
| `sesl_button_padding_horizontal` | `8.0dp` | [R/values/dimens.xml:2247](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2247>) |
| `sesl_button_padding_vertical` | `@dimen/sesl_control_padding → 4.0dp` | [R/values/dimens.xml:2248](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2248>) |
| `sesl_button_small_corner_radius` | `16.0dp` | [R/values/dimens.xml:2249](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2249>) |
| `sesl_button_text_size` | `15.0sp` | [R/values/dimens.xml:2250](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2250>) |
| `sesl_checked_spinner_padding_end` | `5.0dp` | [R/values/dimens.xml:2252](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2252>) |
| `sesl_compound_button_focus_stroke_inset` | `2.0dp` | [R/values/dimens.xml:2257](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2257>) |
| `sesl_compound_button_icon_size` | `32.0dp` | [R/values/dimens.xml:2258](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2258>) |
| `sesl_compound_button_ripple_radius` | `16.0dp` | [R/values/dimens.xml:2259](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2259>) |
| `sesl_control_corner` | `2.0dp` | [R/values/dimens.xml:2267](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2267>) |
| `sesl_control_inset` | `4.0dp` | [R/values/dimens.xml:2268](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2268>) |
| `sesl_control_padding` | `4.0dp` | [R/values/dimens.xml:2269](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2269>) |
| `sesl_dialog_button_bar_divider_width` | `1.0dp` | [R/values/dimens.xml:2333](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2333>) |
| `sesl_dialog_button_bar_margin_bottom` | `16.0dp` | [R/values/dimens.xml:2334](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2334>) |
| `sesl_dialog_button_bar_padding_bottom` | `20.0dp` | [R/values/dimens.xml:2335](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2335>) |
| `sesl_dialog_button_bar_padding_horizontal` | `24.0dp` | [R/values/dimens.xml:2336](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2336>) |
| `sesl_dialog_button_min_height` | `36.0dp` | [R/values/dimens.xml:2337](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2337>) |
| `sesl_dialog_button_min_width` | `42.0dp` | [R/values/dimens.xml:2338](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2338>) |
| `sesl_dialog_button_padding_horizontal` | `12.0dp` | [R/values/dimens.xml:2339](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2339>) |
| `sesl_dialog_button_padding_horizontal_with_three_button` | `15.0dp` | [R/values/dimens.xml:2340](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2340>) |
| `sesl_dialog_button_padding_vertical` | `4.0dp` | [R/values/dimens.xml:2341](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2341>) |
| `sesl_dialog_button_shape_corner` | `4.0dp` | [R/values/dimens.xml:2342](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2342>) |
| `sesl_dialog_button_shape_inset_horizontal` | `4.0dp` | [R/values/dimens.xml:2343](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2343>) |
| `sesl_dialog_button_shape_inset_vertical` | `0.0dp` | [R/values/dimens.xml:2344](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2344>) |
| `sesl_dialog_button_shape_padding_horizontal` | `4.0dp` | [R/values/dimens.xml:2345](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2345>) |
| `sesl_dialog_button_show_background_inset_horizontal` | `4.0dp` | [R/values/dimens.xml:2346](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2346>) |
| `sesl_dialog_button_show_background_inset_vertical` | `2.0dp` | [R/values/dimens.xml:2347](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2347>) |
| `sesl_dialog_button_text_size` | `17.0sp` | [R/values/dimens.xml:2348](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2348>) |
| `sesl_dialog_button_text_size_with_three_button` | `16.0sp` | [R/values/dimens.xml:2349](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2349>) |
| `sesl_disabled_color_alpha` | `0.4` | [R/values/dimens.xml:2370](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2370>) |
| `sesl_divider_button_layout_background_radius` | `@dimen/sesl_figma_floating_component_background_radius → 999.0dp` | [R/values/dimens.xml:2371](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2371>) |
| `sesl_divider_button_layout_button_background_radius` | `@dimen/sesl_figma_floating_component_background_radius → 999.0dp` | [R/values/dimens.xml:2372](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2372>) |
| `sesl_divider_button_layout_button_height` | `52.0dp` | [R/values/dimens.xml:2373](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2373>) |
| `sesl_divider_button_layout_button_highlight_padding_bottom` | `4.0dp` | [R/values/dimens.xml:2374](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2374>) |
| `sesl_divider_button_layout_button_highlight_padding_horizontal` | `6.0dp` | [R/values/dimens.xml:2375](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2375>) |
| `sesl_divider_button_layout_button_highlight_padding_top` | `2.0dp` | [R/values/dimens.xml:2376](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2376>) |
| `sesl_divider_button_layout_button_max_width` | `173.5dp` | [R/values/dimens.xml:2377](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2377>) |
| `sesl_divider_button_layout_button_min_width` | `90.5dp` | [R/values/dimens.xml:2378](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2378>) |
| `sesl_divider_button_layout_button_side_padding` | `10.0dp` | [R/values/dimens.xml:2379](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2379>) |
| `sesl_divider_button_layout_button_text_size` | `17.0dp` | [R/values/dimens.xml:2380](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2380>) |
| `sesl_divider_button_layout_divider_alpha` | `0.23` | [R/values/dimens.xml:2381](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2381>) |
| `sesl_divider_button_layout_divider_height` | `16.0dp` | [R/values/dimens.xml:2382](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2382>) |
| `sesl_divider_button_layout_divider_width` | `1.0dp` | [R/values/dimens.xml:2383](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2383>) |
| `sesl_divider_button_layout_elevation` | `@dimen/sesl_figma_elevation_md → 4.0dp` | [R/values/dimens.xml:2384](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2384>) |
| `sesl_divider_button_layout_padding` | `6.0dp` | [R/values/dimens.xml:2385](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2385>) |
| `sesl_edit_text_inset_bottom_material` | `7.0dp` | [R/values/dimens.xml:2393](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2393>) |
| `sesl_edit_text_inset_horizontal_material` | `4.0dp` | [R/values/dimens.xml:2394](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2394>) |
| `sesl_edit_text_inset_top_material` | `10.0dp` | [R/values/dimens.xml:2395](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2395>) |
| `sesl_edit_text_size` | `17.0sp` | [R/values/dimens.xml:2396](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2396>) |
| `sesl_focus_stroke_oval_radius` | `1000.0dp` | [R/values/dimens.xml:2478](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2478>) |
| `sesl_focus_stroke_width` | `3.0dp` | [R/values/dimens.xml:2479](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2479>) |
| `sesl_go_to_top_elevation` | `@dimen/basic_token_sys_elevation_md → 4.0dp` | [R/values/dimens.xml:2484](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2484>) |
| `sesl_go_to_top_scrollable_view_gap` | `24.0dp` | [R/values/dimens.xml:2485](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2485>) |
| `sesl_go_to_top_scrollable_view_size` | `40.0dp` | [R/values/dimens.xml:2486](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2486>) |
| `sesl_go_to_top_stroke_radius` | `20.0dp` | [R/values/dimens.xml:2487](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2487>) |
| `sesl_list_menu_item_dot_badge_end_margin` | `3.0dp` | [R/values/dimens.xml:2523](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2523>) |
| `sesl_list_menu_item_dot_badge_top_margin` | `2.0dp` | [R/values/dimens.xml:2524](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2524>) |
| `sesl_menu_item_badge_end_margin` | `5.0dp` | [R/values/dimens.xml:2538](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2538>) |
| `sesl_menu_item_badge_size` | `6.0dp` | [R/values/dimens.xml:2539](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2539>) |
| `sesl_menu_item_badge_text_size` | `11.0sp` | [R/values/dimens.xml:2540](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2540>) |
| `sesl_menu_item_badge_top_margin` | `17.0dp` | [R/values/dimens.xml:2541](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2541>) |
| `sesl_menu_item_number_badge_end_margin` | `16.0dp` | [R/values/dimens.xml:2542](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2542>) |
| `sesl_menu_item_number_badge_top_margin` | `10.0dp` | [R/values/dimens.xml:2543](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2543>) |
| `sesl_overflow_button_min_width` | `36.0dp` | [R/values/dimens.xml:2612](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2612>) |
| `sesl_search_fab_radius_size` | `28.0dp` | [R/values/dimens.xml:2689](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2689>) |
| `sesl_search_view_fab_size` | `56.0dp` | [R/values/dimens.xml:2703](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2703>) |
| `sesl_seekbar_focus_stroke_height` | `28.0dp` | [R/values/dimens.xml:2714](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2714>) |
| `sesl_seekbar_focus_stroke_horizontal_padding` | `7.0dp` | [R/values/dimens.xml:2715](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2715>) |
| `sesl_seekbar_level_progress_padding_start_end` | `7.0dp` | [R/values/dimens.xml:2716](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2716>) |
| `sesl_seekbar_level_progress_radius` | `7.0dp` | [R/values/dimens.xml:2717](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2717>) |
| `sesl_seekbar_level_tick_mark_height_width` | `8.0dp` | [R/values/dimens.xml:2718](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2718>) |
| `sesl_seekbar_mode_expand_thumb_radius` | `10.0dp` | [R/values/dimens.xml:2719](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2719>) |
| `sesl_seekbar_mode_expand_track_height` | `14.0dp` | [R/values/dimens.xml:2720](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2720>) |
| `sesl_seekbar_mode_expand_track_height_expand` | `22.0dp` | [R/values/dimens.xml:2721](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2721>) |
| `sesl_seekbar_padding_horizontal` | `16.0dp` | [R/values/dimens.xml:2722](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2722>) |
| `sesl_seekbar_ripple_radius` | `16.0dp` | [R/values/dimens.xml:2723](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2723>) |
| `sesl_seekbar_thumb_radius` | `6.5dp` | [R/values/dimens.xml:2724](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2724>) |
| `sesl_seekbar_thumb_stroke` | `2.0dp` | [R/values/dimens.xml:2725](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2725>) |
| `sesl_seekbar_track_height` | `3.0dp` | [R/values/dimens.xml:2726](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2726>) |
| `sesl_seekbar_track_height_expand` | `13.0dp` | [R/values/dimens.xml:2727](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2727>) |
| `sesl_spinner_arrow_icon_end_padding` | `14.0dp` | [R/values/dimens.xml:2762](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2762>) |
| `sesl_spinner_arrow_icon_entire_width` | `36.0dp` | [R/values/dimens.xml:2763](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2763>) |
| `sesl_spinner_arrow_icon_width` | `22.0dp` | [R/values/dimens.xml:2764](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2764>) |
| `sesl_spinner_item_bottom_padding` | `4.0dp` | [R/values/dimens.xml:2765](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2765>) |
| `sesl_spinner_item_end_padding` | `6.0dp` | [R/values/dimens.xml:2766](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2766>) |
| `sesl_spinner_item_start_padding` | `20.0dp` | [R/values/dimens.xml:2767](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2767>) |
| `sesl_spinner_item_text_size` | `17.0sp` | [R/values/dimens.xml:2768](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2768>) |
| `sesl_spinner_item_top_padding` | `4.0dp` | [R/values/dimens.xml:2769](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2769>) |
| `sesl_spinner_narrow_icon_end_padding` | `2.0dp` | [R/values/dimens.xml:2770](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2770>) |
| `sesl_spinner_narrow_icon_entire_width` | `24.0dp` | [R/values/dimens.xml:2771](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2771>) |
| `sesl_spinner_narrow_item_end_padding` | `6.0dp` | [R/values/dimens.xml:2772](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2772>) |
| `sesl_spinner_narrow_item_start_padding` | `6.0dp` | [R/values/dimens.xml:2773](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2773>) |
| `sesl_switch_focus_stroke_gap` | `2.0dp` | [R/values/dimens.xml:2787](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2787>) |
| `sesl_switch_width` | `32.0dp` | [R/values/dimens.xml:2788](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2788>) |
| `sesl_tab_badge_dot_size` | `6.0dp` | [R/values/dimens.xml:2794](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2794>) |
| `sesl_tab_badge_number_height` | `17.0dp` | [R/values/dimens.xml:2795](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2795>) |
| `sesl_tab_badge_number_min_width` | `17.0dp` | [R/values/dimens.xml:2796](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2796>) |
| `sesl_tab_badge_number_text_size` | `11.0sp` | [R/values/dimens.xml:2797](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2797>) |
| `sesl_tab_badge_offset_y` | `-5.0dp` | [R/values/dimens.xml:2798](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2798>) |
| `sesl_text_cursor_inset` | `0.0px` | [R/values/dimens.xml:2848](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2848>) |
| `sesl_text_cursor_width` | `2.0dp` | [R/values/dimens.xml:2849](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2849>) |
| `expansion_button_duration` | `1200` | [R/values/integers.xml:14](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/integers.xml:14>) |
| `expansion_button_fade_anim_duration` | `150` | [R/values/integers.xml:15](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/integers.xml:15>) |
| `expansion_button_rotate_anim_duration` | `300` | [R/values/integers.xml:16](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/integers.xml:16>) |
| `mtrl_btn_anim_delay_ms` | `100` | [R/values/integers.xml:65](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/integers.xml:65>) |
| `mtrl_btn_anim_duration_ms` | `100` | [R/values/integers.xml:66](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/integers.xml:66>) |
| `mtrl_chip_anim_duration` | `100` | [R/values/integers.xml:72](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/integers.xml:72>) |
| `sesl_chip_default_anim_duration` | `450` | [R/values/integers.xml:87](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/integers.xml:87>) |
| `sesl_dialog_disabled_anim_duration` | `100` | [R/values/integers.xml:108](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/integers.xml:108>) |
| `sesl_recoil_effect_disabled_duration` | `100` | [R/values/integers.xml:117](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/integers.xml:117>) |
| `sesl_recoil_effect_press_duration` | `100` | [R/values/integers.xml:118](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/integers.xml:118>) |
| `sesl_recoil_effect_release_duration` | `350` | [R/values/integers.xml:119](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/integers.xml:119>) |

### A2. Colours, including light/night resolution

The resource name column is exact. Night resolution applies `values-night` overrides through the alias chain. Explicit `_light` / `_dark` names do not automatically swap merely because night mode is active. Hex in these columns is converted to CSS RGBA.

| Resource | Light resolution | Night resolution | Definition |
|---|---|---|---|
| `basic_token_state_pressed_on_color` | `#0000001a` | `#ffffff29` | [R/values/colors.xml:225](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:225>): `@color/basic_token_state_pressed_on_color_light` |
| `basic_token_state_pressed_on_color_dark` | `#ffffff29` | `#ffffff29` | [R/values/colors.xml:226](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:226>): `#29ffffff` |
| `basic_token_state_pressed_on_color_light` | `#0000001a` | `#0000001a` | [R/values/colors.xml:227](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:227>): `#1a000000` |
| `sesl_badge_background_color` | `#e65b17` | `#e65b17` | [R/values/colors.xml:990](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:990>): `#e65b17` |
| `sesl_btn_background_color_dark` | `#3a3a3d` | `#3a3a3d` | [R/values/colors.xml:1020](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1020>): `@color/sesl_gray_D5` |
| `sesl_btn_background_color_light` | `#e4e4e7` | `#e4e4e7` | [R/values/colors.xml:1021](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1021>): `@color/sesl_gray_L6` |
| `sesl_btn_default_text_color_dark` | `#fcfcff` | `#fcfcff` | [R/values/colors.xml:1022](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1022>): `@color/sesl_text1_dark` |
| `sesl_btn_default_text_color_light` | `#010102` | `#010102` | [R/values/colors.xml:1023](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1023>): `@color/sesl_text1_light` |
| `sesl_chip_background` | `#e4e4e7` | `#3a3a3d` | [R/values/colors.xml:1029](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1029>): `@color/sesl_gray_L6` |
| `sesl_chip_text_color` | `#4d4d52` | `#ccccce` | [R/values/colors.xml:1030](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1030>): `@color/sesl_text3_light` |
| `sesl_control_normal_color_light` | `#a3a3a7` | `#636368` | [R/values/colors.xml:1048](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1048>): `@color/basic_token_sys_surface_container_higher` |
| `sesl_dialog_button_text_color_dark` | `#fcfcff` | `#fcfcff` | [R/values/colors.xml:1079](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1079>): `@color/sesl_text1_dark` |
| `sesl_dialog_button_text_color_light` | `#010102` | `#010102` | [R/values/colors.xml:1080](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1080>): `@color/sesl_text1_light` |
| `sesl_dialog_show_button_background_color` | `#ffffff47` | `#ffffff47` | [R/values/colors.xml:1090](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1090>): `#47ffffff` |
| `sesl_divider_button_layout_background_blur` | `@android:color/transparent` | `@android:color/transparent` | [R/values/colors.xml:1097](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1097>): `@android:color/transparent` |
| `sesl_divider_button_layout_background_color_dark` | `#252528` | `#252528` | [R/values/colors.xml:1098](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1098>): `@color/sesl_menu_popup_background_color_dark` |
| `sesl_divider_button_layout_background_color_light` | `#fcfcff` | `#fcfcff` | [R/values/colors.xml:1099](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1099>): `@color/sesl_menu_popup_background_color` |
| `sesl_divider_button_layout_button_background_color` | `#0000001a` | `#0000001a` | [R/values/colors.xml:1100](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1100>): `@color/basic_token_state_pressed_on_surface_light` |
| `sesl_divider_button_layout_button_background_color_dark` | `#ffffff33` | `#ffffff33` | [R/values/colors.xml:1101](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1101>): `@color/basic_token_state_pressed_on_surface_dark` |
| `sesl_divider_button_layout_button_text_color_dark` | `#fcfcff` | `#fcfcff` | [R/values/colors.xml:1102](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1102>): `@color/sesl_primary_text_color_dark` |
| `sesl_divider_button_layout_button_text_color_light` | `#010102` | `#010102` | [R/values/colors.xml:1103](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1103>): `@color/sesl_primary_text_color_light` |
| `sesl_divider_button_layout_divider_color_dark` | `#a3a3a7` | `#a3a3a7` | [R/values/colors.xml:1104](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1104>): `@color/basic_token_sys_outline_high_dark` |
| `sesl_divider_button_layout_divider_color_for_theme` | `#010102` | `#fcfcff` | [R/values/colors.xml:1105](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1105>): `@color/sesl_primary_text_color_light` |
| `sesl_divider_button_layout_divider_color_light` | `#848487` | `#848487` | [R/values/colors.xml:1106](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1106>): `@color/basic_token_sys_outline_high_light` |
| `sesl_edit_text_color_dark` | `#fafaff` | `#fafaff` | [R/values/colors.xml:1113](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1113>): `@color/sesl_white` |
| `sesl_edit_text_color_disabled_dark` | `#99999e` | `#99999e` | [R/values/colors.xml:1114](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1114>): `@color/sesl_text6_dark` |
| `sesl_edit_text_color_disabled_light` | `#848487` | `#848487` | [R/values/colors.xml:1115](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1115>): `@color/sesl_text5_light` |
| `sesl_edit_text_color_light` | `#010102` | `#010102` | [R/values/colors.xml:1116](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1116>): `@color/sesl_text1_light` |
| `sesl_edit_text_hint_color_dark` | `#999999` | `#999999` | [R/values/colors.xml:1117](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1117>): `#999999` |
| `sesl_edit_text_hint_color_light` | `#8c8c91` | `#8c8c91` | [R/values/colors.xml:1118](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1118>): `#8c8c91` |
| `sesl_edit_text_tint_color_dark` | `#e9e9ec` | `#e9e9ec` | [R/values/colors.xml:1119](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1119>): `@color/basic_token_sys_outline_highest_dark` |
| `sesl_edit_text_tint_color_disabled_dark` | `#454545` | `#454545` | [R/values/colors.xml:1120](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1120>): `#454545` |
| `sesl_edit_text_tint_color_disabled_light` | `#bebebe` | `#bebebe` | [R/values/colors.xml:1121](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1121>): `#bebebe` |
| `sesl_edit_text_tint_color_light` | `#010102` | `#010102` | [R/values/colors.xml:1122](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1122>): `@color/basic_token_sys_on_surface_container_highest_light` |
| `sesl_edit_text_tint_color_unfocused_dark` | `#999999` | `#999999` | [R/values/colors.xml:1123](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1123>): `#999999` |
| `sesl_edit_text_tint_color_unfocused_light` | `#8c8c91` | `#8c8c91` | [R/values/colors.xml:1124](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1124>): `#8c8c91` |
| `sesl_focus_stroke_inner_color_dark` | `#387aff` | `#387aff` | [R/values/colors.xml:1150](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1150>): `@color/basic_token_primary_50` |
| `sesl_focus_stroke_inner_color_light` | `#598fff` | `#598fff` | [R/values/colors.xml:1151](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1151>): `@color/basic_token_primary_40` |
| `sesl_list_go_to_top_arrow_bottom_dark` | `#fcfcff` | `#fcfcff` | [R/values/colors.xml:1194](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1194>): `@color/sesl_text1_dark` |
| `sesl_list_go_to_top_arrow_bottom_dark_v26` | `#ffffff` | `#ffffff` | [R/values/colors.xml:1195](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1195>): `#ffffff` |
| `sesl_list_go_to_top_arrow_bottom_dark_v35` | `#fcfcff` | `#fcfcff` | [R/values/colors.xml:1196](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1196>): `@color/basic_token_gray_01` |
| `sesl_list_go_to_top_arrow_bottom_light` | `#797979` | `#797979` | [R/values/colors.xml:1197](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1197>): `#797979` |
| `sesl_list_go_to_top_arrow_bottom_light_v26` | `#000000` | `#000000` | [R/values/colors.xml:1198](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1198>): `#000000` |
| `sesl_list_go_to_top_arrow_bottom_light_v35` | `#010102` | `#010102` | [R/values/colors.xml:1199](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1199>): `@color/basic_token_gray_100` |
| `sesl_list_go_to_top_arrow_top_dark` | `#aaaaaa` | `#aaaaaa` | [R/values/colors.xml:1200](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1200>): `#aaaaaa` |
| `sesl_list_go_to_top_arrow_top_dark_v35` | `#a3a3a7` | `#a3a3a7` | [R/values/colors.xml:1201](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1201>): `@color/basic_token_gray_40` |
| `sesl_list_go_to_top_arrow_top_light` | `#a9a9a9` | `#a9a9a9` | [R/values/colors.xml:1202](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1202>): `#a9a9a9` |
| `sesl_list_go_to_top_arrow_top_light_v26` | `#888888` | `#888888` | [R/values/colors.xml:1203](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1203>): `#888888` |
| `sesl_list_go_to_top_arrow_top_light_v35` | `#848487` | `#848487` | [R/values/colors.xml:1204](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1204>): `@color/basic_token_gray_50` |
| `sesl_list_go_to_top_inner_round_dark` | `#343434` | `#343434` | [R/values/colors.xml:1205](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1205>): `#343434` |
| `sesl_list_go_to_top_inner_round_dark_v26` | `#3a3a3d` | `#3a3a3d` | [R/values/colors.xml:1206](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1206>): `#3a3a3d` |
| `sesl_list_go_to_top_inner_round_light` | `#f2f2f2` | `#f2f2f2` | [R/values/colors.xml:1207](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1207>): `#f2f2f2` |
| `sesl_list_go_to_top_inner_round_light_v26` | `#fcfcff` | `#fcfcff` | [R/values/colors.xml:1208](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1208>): `@color/sesl_gray_L1` |
| `sesl_list_go_to_top_outer_round_dark` | `#5e5e5e` | `#5e5e5e` | [R/values/colors.xml:1209](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1209>): `#5e5e5e` |
| `sesl_list_go_to_top_outer_round_light` | `#25252833` | `#25252833` | [R/values/colors.xml:1210](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1210>): `#33252528` |
| `sesl_list_go_to_top_ripple_dark` | `#ffffff33` | `#ffffff33` | [R/values/colors.xml:1211](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1211>): `@color/sesl_ripple_color_dark` |
| `sesl_list_go_to_top_ripple_light` | `#0000001a` | `#0000001a` | [R/values/colors.xml:1212](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1212>): `@color/sesl_ripple_color_light` |
| `sesl_menu_badge_background_color` | `#e65b17` | `#e65b17` | [R/values/colors.xml:1219](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1219>): `@color/basic_token_orange_50` |
| `sesl_menu_badge_text_color` | `#fafaff` | `#fafaff` | [R/values/colors.xml:1220](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1220>): `@color/sesl_white` |
| `sesl_preference_dot_badge_background_color` | `#e65b17` | `#e65b17` | [R/values/colors.xml:1263](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1263>): `@color/basic_token_orange_50` |
| `sesl_primary_color_dark` | `#387aff` | `#387aff` | [R/values/colors.xml:1264](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1264>): `@color/sesl_blue_color_dark` |
| `sesl_primary_color_light` | `#387aff` | `#387aff` | [R/values/colors.xml:1265](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1265>): `@color/sesl_blue_color_light` |
| `sesl_primary_dark_color_dark` | `#598fff` | `#598fff` | [R/values/colors.xml:1266](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1266>): `@color/sesl_blue_dark_color_dark` |
| `sesl_primary_dark_color_light` | `#2e65d4` | `#2e65d4` | [R/values/colors.xml:1267](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1267>): `@color/sesl_blue_dark_color_light` |
| `sesl_ripple_color_dark` | `#ffffff33` | `#ffffff33` | [R/values/colors.xml:1280](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1280>): `@color/basic_token_state_pressed_on_surface_dark` |
| `sesl_ripple_color_light` | `#0000001a` | `#0000001a` | [R/values/colors.xml:1281](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1281>): `@color/basic_token_state_pressed_on_surface_light` |
| `sesl_search_textfield_color` | `#fcfcff` | `#fcfcff` | [R/values/colors.xml:1292](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1292>): `@color/basic_token_sys_surface_brightest_light` |
| `sesl_search_textfield_color_dark` | `#3a3a3d` | `#3a3a3d` | [R/values/colors.xml:1293](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1293>): `@color/basic_token_sys_surface_brightest_dark` |
| `sesl_search_view_icon_color` | `#010102` | `#010102` | [R/values/colors.xml:1318](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1318>): `@color/sesl_text1_light` |
| `sesl_search_view_icon_color_dark` | `#fcfcff` | `#fcfcff` | [R/values/colors.xml:1319](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1319>): `@color/sesl_text1_dark` |
| `sesl_seekbar_control_color_activated` | `#387aff` | `#387aff` | [R/values/colors.xml:1326](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1326>): `@color/sesl_blue_color_light` |
| `sesl_seekbar_control_color_default` | `#17171a1a` | `#17171a1a` | [R/values/colors.xml:1327](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1327>): `@color/basic_token_sys_tone_on_tone_high_light` |
| `sesl_seekbar_control_color_default_dark` | `#fcfcff26` | `#fcfcff26` | [R/values/colors.xml:1328](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1328>): `@color/basic_token_sys_tone_on_tone_high_dark` |
| `sesl_seekbar_control_color_secondary` | `#7ab9cb` | `#7ab9cb` | [R/values/colors.xml:1329](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1329>): `#7ab9cb` |
| `sesl_seekbar_disable_color_activated_dark` | `#5a5a5d` | `#5a5a5d` | [R/values/colors.xml:1330](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1330>): `@color/sesl_gray_D7` |
| `sesl_seekbar_disable_color_activated_light` | `#dedee1` | `#dedee1` | [R/values/colors.xml:1331](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1331>): `@color/sesl_gray_L7` |
| `sesl_seekbar_overlap_color_activated_dark` | `#e65b17` | `#e65b17` | [R/values/colors.xml:1333](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1333>): `@color/sesl_functional_orange_dark` |
| `sesl_seekbar_overlap_color_activated_light` | `#e65b17` | `#e65b17` | [R/values/colors.xml:1334](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1334>): `@color/sesl_functional_orange_light` |
| `sesl_seekbar_overlap_color_default_dark` | `#c9c9cc73` | `#c9c9cc73` | [R/values/colors.xml:1335](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1335>): `#73c9c9cc` |
| `sesl_seekbar_overlap_color_default_light` | `#c9c9cc73` | `#c9c9cc73` | [R/values/colors.xml:1336](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1336>): `#73c9c9cc` |
| `sesl_show_button_shapes_color_default` | `#ffffff47` | `#ffffff47` | [R/values/colors.xml:1337](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1337>): `#47ffffff` |
| `sesl_show_button_shapes_color_disabled` | `#ffffff66` | `#ffffff66` | [R/values/colors.xml:1338](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1338>): `#66ffffff` |
| `sesl_show_button_shapes_stroke_color_default` | `#0000004d` | `#0000004d` | [R/values/colors.xml:1339](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1339>): `#4d000000` |
| `sesl_show_button_shapes_stroke_color_disabled` | `#00000066` | `#00000066` | [R/values/colors.xml:1340](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1340>): `#66000000` |
| `sesl_spinner_dropdown_item_text_color_disabled_dark` | `#fafaff66` | `#fafaff66` | [R/values/colors.xml:1350](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1350>): `#66fafaff` |
| `sesl_spinner_dropdown_item_text_color_disabled_light` | `#00000066` | `#00000066` | [R/values/colors.xml:1351](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1351>): `#66000000` |
| `sesl_spinner_dropdown_item_text_color_normal_dark` | `#fcfcff` | `#fcfcff` | [R/values/colors.xml:1352](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1352>): `@color/sesl_text1_dark` |
| `sesl_spinner_dropdown_item_text_color_normal_light` | `#010102` | `#010102` | [R/values/colors.xml:1353](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1353>): `@color/sesl_text1_light` |
| `sesl_spinner_icon_color_default_dark` | `#fcfcff` | `#fcfcff` | [R/values/colors.xml:1354](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1354>): `@color/sesl_text1_dark` |
| `sesl_spinner_icon_color_default_light` | `#010102` | `#010102` | [R/values/colors.xml:1355](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1355>): `@color/sesl_text1_light` |
| `sesl_spinner_icon_color_disabled_dark` | `#eaeaeb66` | `#eaeaeb66` | [R/values/colors.xml:1356](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1356>): `#66eaeaeb` |
| `sesl_spinner_icon_color_disabled_light` | `#25252866` | `#25252866` | [R/values/colors.xml:1357](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1357>): `#66252528` |
| `sesl_suggest_button_background` | `#e4e4e7` | `#3a3a3d` | [R/values/colors.xml:1367](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1367>): `@color/basic_token_sys_surface_container` |
| `sesl_suggest_button_background_dark` | `#3a3a3d` | `#3a3a3d` | [R/values/colors.xml:1368](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1368>): `@color/basic_token_sys_surface_container_dark` |
| `sesl_switch_thumb_off_color` | `#fcfcff` | `#fcfcff` | [R/values/colors.xml:1385](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1385>): `@color/basic_token_sys_on_surface_container_fixed_light` |
| `sesl_switch_thumb_off_disabled_color` | `#fcfcff` | `#fcfcff` | [R/values/colors.xml:1386](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1386>): `@color/basic_token_sys_on_surface_container_fixed_light` |
| `sesl_switch_thumb_off_disabled_color_dark` | `#858585` | `#858585` | [R/values/colors.xml:1387](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1387>): `#858585` |
| `sesl_switch_thumb_off_disabled_stroke_color` | `#8c8c8c66` | `#8c8c8c66` | [R/values/colors.xml:1388](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1388>): `#668c8c8c` |
| `sesl_switch_thumb_off_disabled_stroke_color_dark` | `#8f8f8f66` | `#8f8f8f66` | [R/values/colors.xml:1389](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1389>): `#668f8f8f` |
| `sesl_switch_thumb_off_stroke_color` | `#8c8c8c` | `#8c8c8c` | [R/values/colors.xml:1390](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1390>): `#8c8c8c` |
| `sesl_switch_thumb_off_stroke_color_dark` | `#8f8f8f` | `#8f8f8f` | [R/values/colors.xml:1391](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1391>): `#8f8f8f` |
| `sesl_switch_thumb_on_color` | `#fcfcff` | `#fcfcff` | [R/values/colors.xml:1392](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1392>): `@color/basic_token_sys_on_surface_container_fixed_light` |
| `sesl_switch_thumb_on_disabled_color` | `#fcfcff` | `#fcfcff` | [R/values/colors.xml:1393](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1393>): `@color/basic_token_sys_on_surface_container_fixed_light` |
| `sesl_switch_thumb_on_disabled_color_dark` | `#858585` | `#858585` | [R/values/colors.xml:1394](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1394>): `#858585` |
| `sesl_switch_track_off_color` | `#a3a3a7` | `#a3a3a7` | [R/values/colors.xml:1395](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1395>): `@color/basic_token_sys_surface_container_higher_light` |
| `sesl_switch_track_off_color_dark` | `#636368` | `#636368` | [R/values/colors.xml:1396](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1396>): `@color/basic_token_sys_surface_container_higher_dark` |
| `sesl_switch_track_off_disabled_color` | `#99999e66` | `#99999e66` | [R/values/colors.xml:1397](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1397>): `#6699999e` |
| `sesl_switch_track_off_disabled_color_dark` | `#63636866` | `#63636866` | [R/values/colors.xml:1398](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1398>): `#66636368` |
| `sesl_thumb_control_color_activated` | `#387aff` | `#387aff` | [R/values/colors.xml:1461](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1461>): `@color/sesl_blue_color_light` |
| `sesl_thumb_control_fill_color_activated` | `#fcfcff` | `#010102` | [R/values/colors.xml:1462](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1462>): `@color/sesl_gray_L1` |
| `sesl_thumb_disable_seekbar_level` | `#dedee1` | `#5a5a5d` | [R/values/colors.xml:1463](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1463>): `@color/sesl_seekbar_disable_color_activated_light` |
| `sesl_thumb_tint_color_disabled` | `#e7e7e7` | `#e7e7e7` | [R/values/colors.xml:1464](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1464>): `#e7e7e7` |
| `sesl_tick_mark_disable_seekbar_level` | `#a6a6a9` | `#77777a` | [R/values/colors.xml:1465](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1465>): `@color/sesl_gray_L9` |
| `sesl_tick_mark_seekbar_level` | `#a3a3a7` | `#636368` | [R/values/colors.xml:1466](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1466>): `@color/basic_token_sys_surface_container_higher_light` |

### A3. State-selector colours

Each row preserves selector ordering: first matching item wins. Alpha multiplies the colour. Theme attributes remain unresolved unless the preceding sections identify the active base mapping.

| Exact file | Ordered selector items |
|---|---|
| [R/color/mtrl_btn_bg_color_selector.xml](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/color/mtrl_btn_bg_color_selector.xml:1>) | `{"state_enabled":"true","color":"?colorPrimary"}`<br>`{"color":"?colorOnSurface","alpha":"0.12"}` |
| [R/color/mtrl_btn_ripple_color.xml](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/color/mtrl_btn_ripple_color.xml:1>) | `{"state_pressed":"true","color":"?colorOnPrimary","alpha":"@dimen/mtrl_high_ripple_pressed_alpha"}`<br>`{"state_focused":"true","color":"?colorOnPrimary","alpha":"@dimen/mtrl_high_ripple_focused_alpha","state_hovered":"true"}`<br>`{"state_focused":"true","color":"?colorOnPrimary","alpha":"@dimen/mtrl_high_ripple_focused_alpha"}`<br>`{"color":"?colorOnPrimary","alpha":"@dimen/mtrl_high_ripple_hovered_alpha","state_hovered":"true"}`<br>`{"color":"?colorOnPrimary","alpha":"@dimen/mtrl_high_ripple_default_alpha"}` |
| [R/color/mtrl_btn_stroke_color_selector.xml](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/color/mtrl_btn_stroke_color_selector.xml:1>) | `{"state_checked":"true","color":"?colorPrimary"}`<br>`{"state_checked":"false","color":"?colorOnSurface","alpha":"0.12"}` |
| [R/color/mtrl_btn_text_btn_bg_color_selector.xml](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/color/mtrl_btn_text_btn_bg_color_selector.xml:1>) | `{"state_checked":"true","color":"?colorPrimary","alpha":"0.08"}`<br>`{"state_checked":"false","color":"@android:color/transparent"}` |
| [R/color/mtrl_btn_text_btn_ripple_color.xml](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/color/mtrl_btn_text_btn_ripple_color.xml:1>) | `{"state_pressed":"true","color":"?colorPrimary","alpha":"@dimen/mtrl_low_ripple_pressed_alpha"}`<br>`{"state_focused":"true","color":"?colorPrimary","alpha":"@dimen/mtrl_low_ripple_focused_alpha","state_hovered":"true"}`<br>`{"state_focused":"true","color":"?colorPrimary","alpha":"@dimen/mtrl_low_ripple_focused_alpha"}`<br>`{"color":"?colorPrimary","alpha":"@dimen/mtrl_low_ripple_hovered_alpha","state_hovered":"true"}`<br>`{"color":"?colorPrimary","alpha":"@dimen/mtrl_low_ripple_default_alpha"}` |
| [R/color/mtrl_btn_text_color_selector.xml](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/color/mtrl_btn_text_color_selector.xml:1>) | `{"state_enabled":"true","color":"?colorOnPrimary"}`<br>`{"color":"?colorOnSurface","alpha":"0.38"}` |
| [R/color/mtrl_chip_background_color.xml](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/color/mtrl_chip_background_color.xml:1>) | `{"state_enabled":"true","state_selected":"true","color":"?colorOnSurface","alpha":"0.18"}`<br>`{"state_enabled":"true","state_checked":"true","color":"?colorOnSurface","alpha":"0.18"}`<br>`{"state_enabled":"true","color":"?colorOnSurface","alpha":"0.1"}`<br>`{"color":"?colorOnSurface","alpha":"0.12"}` |
| [R/color/mtrl_chip_close_icon_tint.xml](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/color/mtrl_chip_close_icon_tint.xml:1>) | `{"state_pressed":"true","color":"?colorOnSurface","alpha":"1.0"}`<br>`{"state_focused":"true","color":"?colorOnSurface","alpha":"1.0","state_hovered":"true"}`<br>`{"state_focused":"true","color":"?colorOnSurface","alpha":"1.0"}`<br>`{"color":"?colorOnSurface","alpha":"1.0","state_hovered":"true"}`<br>`{"state_enabled":"true","color":"?colorOnSurface","alpha":"0.87"}`<br>`{"color":"?colorOnSurface","alpha":"0.21"}` |
| [R/color/mtrl_chip_surface_color.xml](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/color/mtrl_chip_surface_color.xml:1>) | `{"color":"?colorSurface"}` |
| [R/color/mtrl_chip_text_color.xml](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/color/mtrl_chip_text_color.xml:1>) | `{"state_enabled":"true","color":"?colorOnSurface","alpha":"0.87"}`<br>`{"color":"?colorOnSurface","alpha":"0.33"}` |
| [R/color/mtrl_choice_chip_background_color.xml](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/color/mtrl_choice_chip_background_color.xml:1>) | `{"state_enabled":"true","state_selected":"true","color":"?colorPrimary","alpha":"0.24"}`<br>`{"state_enabled":"true","state_checked":"true","color":"?colorPrimary","alpha":"0.24"}`<br>`{"state_enabled":"true","color":"?colorOnSurface","alpha":"0.1"}`<br>`{"color":"?colorOnSurface","alpha":"0.12"}` |
| [R/color/mtrl_choice_chip_ripple_color.xml](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/color/mtrl_choice_chip_ripple_color.xml:1>) | `{"state_pressed":"true","color":"?colorPrimary","alpha":"@dimen/mtrl_low_ripple_pressed_alpha"}`<br>`{"state_focused":"true","color":"?colorOnSurface","alpha":"@dimen/mtrl_low_ripple_focused_alpha","state_hovered":"true"}`<br>`{"state_focused":"true","color":"?colorOnSurface","alpha":"@dimen/mtrl_low_ripple_focused_alpha"}`<br>`{"color":"?colorOnSurface","alpha":"@dimen/mtrl_low_ripple_hovered_alpha","state_hovered":"true"}`<br>`{"color":"?colorOnSurface","alpha":"@dimen/mtrl_low_ripple_default_alpha"}` |
| [R/color/mtrl_choice_chip_text_color.xml](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/color/mtrl_choice_chip_text_color.xml:1>) | `{"state_enabled":"true","state_selected":"true","color":"?colorPrimary"}`<br>`{"state_enabled":"true","state_checked":"true","color":"?colorPrimary"}`<br>`{"state_enabled":"true","color":"?colorOnSurface","alpha":"0.87"}`<br>`{"color":"?colorOnSurface","alpha":"0.33"}` |
| [R/color/mtrl_fab_bg_color_selector.xml](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/color/mtrl_fab_bg_color_selector.xml:1>) | `{"state_enabled":"true","color":"?colorSecondary"}`<br>`{"color":"?colorOnSurface","alpha":"0.12"}` |
| [R/color/mtrl_fab_icon_text_color_selector.xml](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/color/mtrl_fab_icon_text_color_selector.xml:1>) | `{"state_enabled":"true","color":"?colorOnSecondary"}`<br>`{"color":"?colorOnSurface","alpha":"0.38"}` |
| [R/color/mtrl_fab_ripple_color.xml](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/color/mtrl_fab_ripple_color.xml:1>) | `{"state_pressed":"true","color":"?colorOnSecondary","alpha":"@dimen/mtrl_high_ripple_pressed_alpha"}`<br>`{"state_focused":"true","color":"?colorOnSecondary","alpha":"@dimen/mtrl_high_ripple_focused_alpha","state_hovered":"true"}`<br>`{"state_focused":"true","color":"?colorOnSecondary","alpha":"@dimen/mtrl_high_ripple_focused_alpha"}`<br>`{"color":"?colorOnSecondary","alpha":"@dimen/mtrl_high_ripple_hovered_alpha","state_hovered":"true"}`<br>`{"color":"?colorOnSecondary","alpha":"@dimen/mtrl_high_ripple_default_alpha"}` |
| [R/color/mtrl_on_surface_ripple_color.xml](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/color/mtrl_on_surface_ripple_color.xml:1>) | `{"state_pressed":"true","color":"?colorOnSurface","alpha":"@dimen/mtrl_low_ripple_pressed_alpha"}`<br>`{"state_focused":"true","color":"?colorOnSurface","alpha":"@dimen/mtrl_low_ripple_focused_alpha"}`<br>`{"color":"?colorOnSurface","alpha":"@dimen/mtrl_low_ripple_hovered_alpha","state_hovered":"true"}`<br>`{"color":"?colorOnSurface","alpha":"@dimen/mtrl_low_ripple_default_alpha"}` |
| [R/color/mtrl_text_btn_text_color_selector.xml](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/color/mtrl_text_btn_text_color_selector.xml:1>) | `{"state_enabled":"true","state_checkable":"true","state_checked":"true","color":"?colorPrimary","alpha":"1.0"}`<br>`{"state_enabled":"true","state_checkable":"true","state_checked":"false","color":"?colorOnSurface","alpha":"0.6"}`<br>`{"state_enabled":"true","color":"?colorPrimary","alpha":"1.0"}`<br>`{"color":"?colorOnSurface","alpha":"0.38"}` |
| [R/color/sesl_btn_default_color_dark.xml](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/color/sesl_btn_default_color_dark.xml:1>) | `{"state_enabled":"false","color":"@color/sesl_btn_background_color_dark","alpha":"@dimen/sesl_disabled_color_alpha"}`<br>`{"color":"@color/sesl_btn_background_color_dark"}` |
| [R/color/sesl_btn_default_color_light.xml](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/color/sesl_btn_default_color_light.xml:1>) | `{"state_enabled":"false","color":"@color/sesl_btn_background_color_light","alpha":"@dimen/sesl_disabled_color_alpha"}`<br>`{"color":"@color/sesl_btn_background_color_light"}` |
| [R/color/sesl_btn_text_color_dark.xml](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/color/sesl_btn_text_color_dark.xml:1>) | `{"state_enabled":"false","color":"@color/sesl_btn_default_text_color_dark","alpha":"0.4"}`<br>`{"color":"@color/sesl_btn_default_text_color_dark"}` |
| [R/color/sesl_btn_text_color_light.xml](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/color/sesl_btn_text_color_light.xml:1>) | `{"state_enabled":"false","color":"@color/sesl_btn_default_text_color_light","alpha":"0.4"}`<br>`{"color":"@color/sesl_btn_default_text_color_light"}` |
| [R/color/sesl_divider_button_layout_background_selector_dark.xml](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/color/sesl_divider_button_layout_background_selector_dark.xml:1>) | `{"color":"@color/sesl_divider_button_layout_background_color_dark","alpha":"@dimen/sesl_figma_non_blur_bg_alpha_md_dark"}` |
| [R/color/sesl_divider_button_layout_background_selector_light.xml](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/color/sesl_divider_button_layout_background_selector_light.xml:1>) | `{"color":"@color/sesl_divider_button_layout_background_color_light","alpha":"@dimen/sesl_figma_non_blur_bg_alpha_md_light"}` |
| [R/color/sesl_divider_button_layout_button_text_dark.xml](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/color/sesl_divider_button_layout_button_text_dark.xml:1>) | `{"state_enabled":"false","color":"@color/sesl_divider_button_layout_button_text_color_dark","alpha":"@dimen/sesl_disabled_color_alpha"}`<br>`{"color":"@color/sesl_divider_button_layout_button_text_color_dark"}` |
| [R/color/sesl_divider_button_layout_button_text_light.xml](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/color/sesl_divider_button_layout_button_text_light.xml:1>) | `{"state_enabled":"false","color":"@color/sesl_divider_button_layout_button_text_color_light","alpha":"@dimen/sesl_disabled_color_alpha"}`<br>`{"color":"@color/sesl_divider_button_layout_button_text_color_light"}` |
| [R/color/sesl_divider_button_layout_divider_dark.xml](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/color/sesl_divider_button_layout_divider_dark.xml:1>) | `{"color":"@color/sesl_divider_button_layout_divider_color_dark","alpha":"@dimen/sesl_divider_button_layout_divider_alpha"}` |
| [R/color/sesl_divider_button_layout_divider_for_theme.xml](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/color/sesl_divider_button_layout_divider_for_theme.xml:1>) | `{"color":"@color/sesl_divider_button_layout_divider_color_for_theme","alpha":"@dimen/sesl_divider_button_layout_divider_alpha"}` |
| [R/color/sesl_divider_button_layout_divider_light.xml](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/color/sesl_divider_button_layout_divider_light.xml:1>) | `{"color":"@color/sesl_divider_button_layout_divider_color_light","alpha":"@dimen/sesl_divider_button_layout_divider_alpha"}` |
| [R/color/sesl_edit_text_dark.xml](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/color/sesl_edit_text_dark.xml:1>) | `{"state_enabled":"false","color":"@color/sesl_edit_text_color_disabled_dark","alpha":"@dimen/sesl_disabled_color_alpha"}`<br>`{"color":"@color/sesl_edit_text_color_dark"}` |
| [R/color/sesl_edit_text_light.xml](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/color/sesl_edit_text_light.xml:1>) | `{"state_enabled":"false","color":"@color/sesl_edit_text_color_disabled_light","alpha":"@dimen/sesl_disabled_color_alpha"}`<br>`{"color":"@color/sesl_edit_text_color_light"}` |
| [R/color/sesl_preference_dot_color.xml](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/color/sesl_preference_dot_color.xml:1>) | `{"state_enabled":"false","color":"@color/sesl_preference_dot_badge_background_color","alpha":"@dimen/sesl_disabled_color_alpha"}`<br>`{"color":"@color/sesl_preference_dot_badge_background_color"}` |
| [R/color/sesl_seekbar_ripple_color.xml](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/color/sesl_seekbar_ripple_color.xml:1>) | `{"state_pressed":"true","color":"@android:color/transparent"}`<br>`{"state_focused":"true","color":"?colorControlHighlight"}`<br>`{"color":"@android:color/transparent"}` |
| [R/color/sesl_show_button_background_color.xml](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/color/sesl_show_button_background_color.xml:1>) | `{"state_enabled":"false","color":"@color/sesl_show_button_shapes_color_disabled"}`<br>`{"color":"@color/sesl_show_button_shapes_color_default"}` |
| [R/color/sesl_show_button_background_stroke_color.xml](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/color/sesl_show_button_background_stroke_color.xml:1>) | `{"state_enabled":"false","color":"@color/sesl_show_button_shapes_stroke_color_disabled"}`<br>`{"color":"@color/sesl_show_button_shapes_stroke_color_default"}` |
| [R/color/sesl_spinner_dropdown_text_color_dark.xml](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/color/sesl_spinner_dropdown_text_color_dark.xml:1>) | `{"state_enabled":"false","color":"@color/sesl_spinner_dropdown_item_text_color_normal_dark","alpha":"@dimen/sesl_disabled_color_alpha"}`<br>`{"state_checked":"true","color":"@color/sesl_popup_menu_item_text_color_checked_dark"}`<br>`{"color":"@color/sesl_spinner_dropdown_item_text_color_normal_dark"}` |
| [R/color/sesl_spinner_dropdown_text_color_light.xml](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/color/sesl_spinner_dropdown_text_color_light.xml:1>) | `{"state_enabled":"false","color":"@color/sesl_spinner_dropdown_item_text_color_normal_light","alpha":"@dimen/sesl_disabled_color_alpha"}`<br>`{"state_checked":"true","color":"@color/sesl_popup_menu_item_text_color_checked_light"}`<br>`{"color":"@color/sesl_spinner_dropdown_item_text_color_normal_light"}` |
| [R/color/sesl_switch_thumb_on_disabled_stroke_color.xml](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/color/sesl_switch_thumb_on_disabled_stroke_color.xml:1>) | `{"color":"?colorPrimary","alpha":"0.4"}` |
| [R/color/sesl_switch_thumb_on_disabled_stroke_color_dark.xml](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/color/sesl_switch_thumb_on_disabled_stroke_color_dark.xml:1>) | `{"color":"?colorPrimary","alpha":"0.4"}` |
| [R/color/sesl_switch_thumb_on_stroke_color_light.xml](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/color/sesl_switch_thumb_on_stroke_color_light.xml:1>) | `{"color":"?colorPrimary"}` |
| [R/color/sesl_switch_track_on_color_light.xml](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/color/sesl_switch_track_on_color_light.xml:1>) | `{"color":"?colorPrimary"}` |
| [R/color/sesl_switch_track_on_disabled_color.xml](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/color/sesl_switch_track_on_disabled_color.xml:1>) | `{"color":"?colorPrimary","alpha":"0.4"}` |

### A4. Relevant dimension qualifiers

Base values are not every Android configuration. The following overrides affect the controls in this document; locale string translations are intentionally excluded from this geometry table.

| Qualified source | Resource | Raw value |
|---|---|---|
| [R/values-h441dp/dimens.xml:6](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values-h441dp/dimens.xml:6>) | `sesl_action_item_show_button_background_inset_vertical` | `6.0dp` |
| [R/values-h441dp-land/dimens.xml:3](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values-h441dp-land/dimens.xml:3>) | `sesl_dialog_button_bar_margin_bottom` | `16.0dp` |
| [R/values-land/dimens.xml:38](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values-land/dimens.xml:38>) | `sesl_dialog_button_bar_margin_bottom` | `8.0dp` |
| [R/values-land/dimens.xml:39](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values-land/dimens.xml:39>) | `sesl_dialog_button_bar_padding_bottom` | `8.0dp` |
| [R/values-sw412dp-land/dimens.xml:4](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values-sw412dp-land/dimens.xml:4>) | `sesl_dialog_button_bar_margin_bottom` | `16.0dp` |
| [R/values-sw412dp-land/dimens.xml:5](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values-sw412dp-land/dimens.xml:5>) | `sesl_dialog_button_bar_padding_bottom` | `20.0dp` |
| [R/values-w1920dp-land/dimens.xml:4](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values-w1920dp-land/dimens.xml:4>) | `sesl_dialog_button_bar_margin_bottom` | `16.0dp` |
| [R/values-w1920dp-land/dimens.xml:5](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values-w1920dp-land/dimens.xml:5>) | `sesl_dialog_button_bar_padding_bottom` | `20.0dp` |
| [R/values-w352dp-h307dp-port/dimens.xml:5](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values-w352dp-h307dp-port/dimens.xml:5>) | `sesl_dialog_button_bar_padding_bottom` | `5.0dp` |
| [R/values-w352dp-h308dp-port/dimens.xml:5](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values-w352dp-h308dp-port/dimens.xml:5>) | `sesl_dialog_button_bar_padding_bottom` | `20.0dp` |
| [R/values-w353dp-h307dp-port/dimens.xml:5](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values-w353dp-h307dp-port/dimens.xml:5>) | `sesl_dialog_button_bar_padding_bottom` | `20.0dp` |
| [R/values-w361dp-h399dp-port/dimens.xml:4](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values-w361dp-h399dp-port/dimens.xml:4>) | `sesl_dialog_button_bar_padding_bottom` | `8.0dp` |
| [R/values-w361dp-h400dp-port/dimens.xml:4](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values-w361dp-h400dp-port/dimens.xml:4>) | `sesl_dialog_button_bar_padding_bottom` | `20.0dp` |
| [R/values-w362dp-h399dp-port/dimens.xml:4](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values-w362dp-h399dp-port/dimens.xml:4>) | `sesl_dialog_button_bar_padding_bottom` | `20.0dp` |
| [R/values-w399dp-h441dp-port/dimens.xml:4](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values-w399dp-h441dp-port/dimens.xml:4>) | `sesl_dialog_button_bar_padding_bottom` | `8.0dp` |
| [R/values-w399dp-h442dp-port/dimens.xml:4](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values-w399dp-h442dp-port/dimens.xml:4>) | `sesl_dialog_button_bar_padding_bottom` | `20.0dp` |
| [R/values-w400dp-h441dp-port/dimens.xml:4](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values-w400dp-h441dp-port/dimens.xml:4>) | `sesl_dialog_button_bar_padding_bottom` | `20.0dp` |

### A5. Behaviour source entry points

These link the non-resource behaviour discussed above.

- [voice95/androidx/appcompat/graphics/drawable/SeslRecoilDrawable.java:31](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/appcompat/graphics/drawable/SeslRecoilDrawable.java:31>)
- [voice95/androidx/appcompat/widget/SwitchCompat.java:1027](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/appcompat/widget/SwitchCompat.java:1027>)
- [voice95/androidx/appcompat/widget/SwitchCompat.java:879](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/appcompat/widget/SwitchCompat.java:879>)
- [voice95/androidx/appcompat/widget/SearchView.java:783](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/appcompat/widget/SearchView.java:783>)
- [voice95/com/google/android/material/appbar/model/view/SuggestAppBarView.java:213](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/google/android/material/appbar/model/view/SuggestAppBarView.java:213>)
- [voice95/com/google/android/material/oneui/dividerbuttonlayout/DividerButtonLayout.java:249](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/google/android/material/oneui/dividerbuttonlayout/DividerButtonLayout.java:249>)
- [voice95/pa/b.java:33](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/pa/b.java:33>)
- [voice95/com/google/android/material/chip/Chip.java:926](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/google/android/material/chip/Chip.java:926>)
- [voice95/com/google/android/material/chip/SeslChipGroup.java:45](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/google/android/material/chip/SeslChipGroup.java:45>)
- [fast95/com/google/android/material/chip/SeslExpandableContainer.java:75](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/fast95/sources/com/google/android/material/chip/SeslExpandableContainer.java:75>)
- [gallery95/androidx/appcompat/app/AlertController.java:557](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/appcompat/app/AlertController.java:557>)
- [gallery95/androidx/appcompat/view/menu/ListMenuItemView.java:135](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/appcompat/view/menu/ListMenuItemView.java:135>)
- [gallery95/androidx/appcompat/widget/SeslAbsSeekBar.java:232](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/appcompat/widget/SeslAbsSeekBar.java:232>)
- [gallery95/androidx/appcompat/widget/SeslAbsSeekBar.java:1640](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/appcompat/widget/SeslAbsSeekBar.java:1640>)
- [gallery95/androidx/appcompat/widget/SeslAbsSeekBar.java:1939](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/appcompat/widget/SeslAbsSeekBar.java:1939>)
- [gallery95/androidx/appcompat/animation/SeslAnimationUtils.java:10](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/appcompat/animation/SeslAnimationUtils.java:10>)
- [gallery95/androidx/core/widget/SeslGoToTopController.java:150](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/core/widget/SeslGoToTopController.java:150>)
- [gallery95/androidx/core/widget/SeslGoToTopAnimationHelper.java:99](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/core/widget/SeslGoToTopAnimationHelper.java:99>)
- [gallery95/androidx/core/widget/SeslGoToTopAnimationConfig.java:12](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/core/widget/SeslGoToTopAnimationConfig.java:12>)

### A6. Raster-backed nine-patch evidence

These assets were read directly (PNG IHDR, decompressed RGBA rows and nine-patch guide markers). No images were edited. Coordinates below include the outer 1px guide border, as stored by apktool.

| Asset | Exact observations | Interpretation |
|---|---|---|
| [sesl_tab_n_badge_mtrl.9.png](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable-xxhdpi/sesl_tab_n_badge_mtrl.9.png) |53×53px full;51×51px content. Stretch marker at top x 26, left y 26; content guides bottom x 9–42, right y 1–51. Visual inspection shows only a circular orange background, no letter. |17×17dp content at 3×. Single central stretch row/column supports a pill when widened. Left content padding 8px, right 9px; vertical 0. Glyph is separately drawn by the host TextView. |
| [sesl_textfield_default_alpha.9.png](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable-xxhdpi/sesl_textfield_default_alpha.9.png) |58×35px full;56×33px content. At centre x 29, alpha 255 at rows 31–33 and 0 above. Top/bottom marker x 19–56; left/right marker y 1–12. |Underline 3px =1dp. Nine-patch content padding 18px left/0 right/0 top/21px bottom =6/0/0/7dp. The outer EditText inset 4/4/10/7dp is an additional background layer, not this internal nine-patch padding. Exact final text padding still depends on View style and explicit caller padding. |
| [sesl_textfield_activated_alpha.9.png](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable-xxhdpi/sesl_textfield_activated_alpha.9.png) |Same 58×35px image/56×33 content and guide ranges; centre alpha 255 at rows 28–33. |Active underline 6px =2dp. XML applies this on focus or press. |

Corresponding xxxhdpi EditText files are 77×46px including guides; mirrored `drawable-ldrtl-xxhdpi` / `drawable-ldrtl-xxxhdpi` assets also exist. The 3× line measurements above are direct evidence, not an assertion that every qualifier is byte-identical. Background display and type still require visual acceptance. `R/layout/sesl_navigation_bar_badge_layout.xml` uses 9sp and `sesl_badge_text_color`; `R/layout/sesl_bottom_navigation_badge_layout.xml` uses 9dp. `R/values/colors.xml:991` resolves badge text to `sesl_white=#fafaff`.

## Appendix B. Exact motion graphs and vector-target mappings

Below is a compact lossless transcription of the XML animation element tree (namespace prefixes omitted, attributes preserved). `set ordering=sequentially` is sequential; `together` means concurrent. Timings are milliseconds. `startOffset` is retained exactly as encoded; no undocumented conversion to another API is assumed. Path morph strings are exact source endpoints. Animators without explicit endpoints get them from their target/runtime; they are not evidence for arbitrary 0/1 values.


### anim/sesl_check_incircle_0parentlink_check_incircle_0_path_9.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/sesl_check_incircle_0parentlink_check_incircle_0_path_9.xml:1>)

```text
set {"ordering":"together"}
  set {"ordering":"sequentially"}
    objectAnimator {"interpolator":"@android:anim/linear_interpolator","duration":"1","startOffset":"82","valueFrom":" M23.502,39.954 c-0.722,0.72 -1.667,1.08 -2.612,1.08 c-0.949,0 -1.898,-0.363 -2.62,-1.088 c 0,-0.041 0,-0.041 0,-0.041 c-1.443,-1.447 -1.44,-3.79 0.008,-5.232 c1.447,-1.444 3.79,-1.44 5.232,0.007 c 0,0.042 0,0.042 0,0.042 c1.443,1.447 1.439,3.79 -0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueTo":" M28.152,44.604 c-0.722,0.72 -1.667,1.08 -2.612,1.08 c-0.949,0 -1.898,-0.363 -2.62,-1.088 c -4.65, -4.691 -4.65, -4.691 -4.65, -4.691 c-1.443,-1.447 -1.44,-3.79 0.008,-5.232 c1.447,-1.444 3.79,-1.44 5.232,0.007 c 4.65, 4.692 4.65, 4.692 4.65, 4.692 c1.443,1.447 1.439,3.79 -0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueType":"pathType","propertyName":"pathData"}
    objectAnimator {"interpolator":"@android:anim/linear_interpolator","duration":"1","startOffset":"16","valueFrom":" M28.152,44.604 c-0.722,0.72 -1.667,1.08 -2.612,1.08 c-0.949,0 -1.898,-0.363 -2.62,-1.088 c -4.65, -4.691 -4.65, -4.691 -4.65, -4.691 c-1.443,-1.447 -1.44,-3.79 0.008,-5.232 c1.447,-1.444 3.79,-1.44 5.232,0.007 c 4.65, 4.692 4.65, 4.692 4.65, 4.692 c1.443,1.447 1.439,3.79 -0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueTo":" M32.801,49.254 c-0.722,0.72 -1.667,1.08 -2.612,1.08 c-0.949,0 -1.898,-0.363 -2.62,-1.088 c -9.299, -9.341 -9.299, -9.341 -9.299, -9.341 c-1.443,-1.447 -1.44,-3.79 0.008,-5.232 c1.447,-1.444 3.79,-1.44 5.232,0.007 c 9.299, 9.342 9.299, 9.342 9.299, 9.342 c1.443,1.447 1.439,3.79 -0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueType":"pathType","propertyName":"pathData"}
    objectAnimator {"interpolator":"@android:anim/linear_interpolator","duration":"1","startOffset":"15","valueFrom":" M32.801,49.254 c-0.722,0.72 -1.667,1.08 -2.612,1.08 c-0.949,0 -1.898,-0.363 -2.62,-1.088 c -9.299, -9.341 -9.299, -9.341 -9.299, -9.341 c-1.443,-1.447 -1.44,-3.79 0.008,-5.232 c1.447,-1.444 3.79,-1.44 5.232,0.007 c 9.299, 9.342 9.299, 9.342 9.299, 9.342 c1.443,1.447 1.439,3.79 -0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueTo":" M37.451,53.904 c-0.722,0.72 -1.667,1.08 -2.612,1.08 c-0.949,0 -1.898,-0.363 -2.62,-1.088 c -13.949, -13.991 -13.949, -13.991 -13.949, -13.991 c-1.443,-1.447 -1.44,-3.79 0.008,-5.232 c1.447,-1.444 3.79,-1.44 5.232,0.007 c 13.949, 13.992 13.949, 13.992 13.949, 13.992 c1.443,1.447 1.439,3.79 -0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueType":"pathType","propertyName":"pathData"}
    objectAnimator {"duration":"184","valueFrom":" M37.451,53.904 c-0.722,0.72 -1.667,1.08 -2.612,1.08 c-0.949,0 -1.898,-0.363 -2.62,-1.088 c -13.949, -13.991 -13.949, -13.991 -13.949, -13.991 c-1.443,-1.447 -1.44,-3.79 0.008,-5.232 c1.447,-1.444 3.79,-1.44 5.232,0.007 c 13.949, 13.992 13.949, 13.992 13.949, 13.992 c1.443,1.447 1.439,3.79 -0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueTo":" M37.451,53.904 c-0.722,0.72 -1.667,1.08 -2.612,1.08 c-0.949,0 -1.898,-0.363 -2.62,-1.088 c -13.949, -13.991 -13.949, -13.991 -13.949, -13.991 c-1.443,-1.447 -1.44,-3.79 0.008,-5.232 c1.447,-1.444 3.79,-1.44 5.232,0.007 c 13.949, 13.992 13.949, 13.992 13.949, 13.992 c1.443,1.447 1.439,3.79 -0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueType":"pathType","propertyName":"pathData"}
```

### anim/sesl_check_incircle_0parentlink_check_incircle_0_path_9_reverse.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/sesl_check_incircle_0parentlink_check_incircle_0_path_9_reverse.xml:1>)

```text
set {"ordering":"together"}
  set {"ordering":"sequentially"}
    objectAnimator {"duration":"184","valueFrom":" M37.451,53.904 c-0.722,0.72 -1.667,1.08 -2.612,1.08 c-0.949,0 -1.898,-0.363 -2.62,-1.088 c -13.949, -13.991 -13.949, -13.991 -13.949, -13.991 c-1.443,-1.447 -1.44,-3.79 0.008,-5.232 c1.447,-1.444 3.79,-1.44 5.232,0.007 c 13.949, 13.992 13.949, 13.992 13.949, 13.992 c1.443,1.447 1.439,3.79 -0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueTo":" M37.451,53.904 c-0.722,0.72 -1.667,1.08 -2.612,1.08 c-0.949,0 -1.898,-0.363 -2.62,-1.088 c -13.949, -13.991 -13.949, -13.991 -13.949, -13.991 c-1.443,-1.447 -1.44,-3.79 0.008,-5.232 c1.447,-1.444 3.79,-1.44 5.232,0.007 c 13.949, 13.992 13.949, 13.992 13.949, 13.992 c1.443,1.447 1.439,3.79 -0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueType":"pathType","propertyName":"pathData"}
    objectAnimator {"interpolator":"@android:anim/linear_interpolator","duration":"1","startOffset":"15","valueFrom":" M37.451,53.904 c-0.722,0.72 -1.667,1.08 -2.612,1.08 c-0.949,0 -1.898,-0.363 -2.62,-1.088 c -13.949, -13.991 -13.949, -13.991 -13.949, -13.991 c-1.443,-1.447 -1.44,-3.79 0.008,-5.232 c1.447,-1.444 3.79,-1.44 5.232,0.007 c 13.949, 13.992 13.949, 13.992 13.949, 13.992 c1.443,1.447 1.439,3.79 -0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueTo":" M32.801,49.254 c-0.722,0.72 -1.667,1.08 -2.612,1.08 c-0.949,0 -1.898,-0.363 -2.62,-1.088 c -9.299, -9.341 -9.299, -9.341 -9.299, -9.341 c-1.443,-1.447 -1.44,-3.79 0.008,-5.232 c1.447,-1.444 3.79,-1.44 5.232,0.007 c 9.299, 9.342 9.299, 9.342 9.299, 9.342 c1.443,1.447 1.439,3.79 -0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueType":"pathType","propertyName":"pathData"}
    objectAnimator {"interpolator":"@android:anim/linear_interpolator","duration":"1","startOffset":"16","valueFrom":" M32.801,49.254 c-0.722,0.72 -1.667,1.08 -2.612,1.08 c-0.949,0 -1.898,-0.363 -2.62,-1.088 c -9.299, -9.341 -9.299, -9.341 -9.299, -9.341 c-1.443,-1.447 -1.44,-3.79 0.008,-5.232 c1.447,-1.444 3.79,-1.44 5.232,0.007 c 9.299, 9.342 9.299, 9.342 9.299, 9.342 c1.443,1.447 1.439,3.79 -0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueTo":" M28.152,44.604 c-0.722,0.72 -1.667,1.08 -2.612,1.08 c-0.949,0 -1.898,-0.363 -2.62,-1.088 c -4.65, -4.691 -4.65, -4.691 -4.65, -4.691 c-1.443,-1.447 -1.44,-3.79 0.008,-5.232 c1.447,-1.444 3.79,-1.44 5.232,0.007 c 4.65, 4.692 4.65, 4.692 4.65, 4.692 c1.443,1.447 1.439,3.79 -0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueType":"pathType","propertyName":"pathData"}
    objectAnimator {"interpolator":"@android:anim/linear_interpolator","duration":"1","startOffset":"82","valueFrom":" M28.152,44.604 c-0.722,0.72 -1.667,1.08 -2.612,1.08 c-0.949,0 -1.898,-0.363 -2.62,-1.088 c -4.65, -4.691 -4.65, -4.691 -4.65, -4.691 c-1.443,-1.447 -1.44,-3.79 0.008,-5.232 c1.447,-1.444 3.79,-1.44 5.232,0.007 c 4.65, 4.692 4.65, 4.692 4.65, 4.692 c1.443,1.447 1.439,3.79 -0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueTo":" M23.502,39.954 c-0.722,0.72 -1.667,1.08 -2.612,1.08 c-0.949,0 -1.898,-0.363 -2.62,-1.088 c 0,-0.041 0,-0.041 0,-0.041 c-1.443,-1.447 -1.44,-3.79 0.008,-5.232 c1.447,-1.444 3.79,-1.44 5.232,0.007 c 0,0.042 0,0.042 0,0.042 c1.443,1.447 1.439,3.79 -0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueType":"pathType","propertyName":"pathData"}
```

### anim/sesl_check_incircle_0parentlink_mergepaths 1custom 8_check_incircle_0_bg_s 2p 4.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/sesl_check_incircle_0parentlink_mergepaths1custom8_check_incircle_0_bg_s2p4.xml:1>)

```text
set {"ordering":"together"}
  set {"ordering":"sequentially"}
    objectAnimator {"duration":"66","valueFrom":"0","valueTo":"0","propertyName":"fillAlpha"}
    objectAnimator {"interpolator":"@android:anim/linear_interpolator","duration":"66","valueFrom":"0","valueTo":"1","propertyName":"fillAlpha"}
    objectAnimator {"duration":"166","valueFrom":"0","valueTo":"0","propertyName":"fillAlpha"}
```

### anim/sesl_check_incircle_0parentlink_mergepaths 1custom 8_check_incircle_0_bg_s 2p 4_reverse.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/sesl_check_incircle_0parentlink_mergepaths1custom8_check_incircle_0_bg_s2p4_reverse.xml:1>)

```text
set {"ordering":"together"}
  set {"ordering":"sequentially"}
    objectAnimator {"duration":"166","valueFrom":"0","valueTo":"0","propertyName":"fillAlpha"}
    objectAnimator {"interpolator":"@android:anim/linear_interpolator","duration":"66","valueFrom":"1","valueTo":"0","propertyName":"fillAlpha"}
    objectAnimator {"duration":"66","valueFrom":"0","valueTo":"0","propertyName":"fillAlpha"}
```

### anim/sesl_check_incircle_0parentlink_scaley_4.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/sesl_check_incircle_0parentlink_scaley_4.xml:1>)

```text
set {"ordering":"together"}
  set {"ordering":"sequentially"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_500__0_000_0_820_1_000","duration":"133","valueFrom":"0.25","valueTo":"0.2","propertyName":"scaleX"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_100_0_000_0_120_1_000","duration":"150","valueFrom":"0.2","valueTo":"0.25","propertyName":"scaleX"}
  set {"ordering":"sequentially"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_500__0_000_0_820_1_000","duration":"133","valueFrom":"0.25","valueTo":"0.2","propertyName":"scaleY"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_100_0_000_0_120_1_000","duration":"150","valueFrom":"0.2","valueTo":"0.25","propertyName":"scaleY"}
```

### anim/sesl_check_incircle_0parentlink_scaley_4_reverse.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/sesl_check_incircle_0parentlink_scaley_4_reverse.xml:1>)

```text
set {"ordering":"together"}
  set {"ordering":"sequentially"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_100_0_000_0_120_1_000","duration":"150","valueFrom":"0.25","valueTo":"0.2","propertyName":"scaleX"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_500__0_000_0_820_1_000","duration":"133","valueFrom":"0.2","valueTo":"0.25","propertyName":"scaleX"}
  set {"ordering":"sequentially"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_100_0_000_0_120_1_000","duration":"150","valueFrom":"0.25","valueTo":"0.2","propertyName":"scaleY"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_500__0_000_0_820_1_000","duration":"133","valueFrom":"0.2","valueTo":"0.25","propertyName":"scaleY"}
```

### anim/sesl_check_incircle_1parentlink_check_incircle_1_path_16.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/sesl_check_incircle_1parentlink_check_incircle_1_path_16.xml:1>)

```text
set {"ordering":"together"}
  set {"ordering":"sequentially"}
    objectAnimator {"interpolator":"@android:anim/linear_interpolator","duration":"1","startOffset":"149","valueFrom":" M41.612,52.788 c -1.03, 1.108 -1.03, 1.108 -1.03, 1.108 c-1.12,1.12 -2.604,1.735 -4.182,1.735 c-1.581,0 -3.065,-0.616 -4.181,-1.734 c -13.949, -13.992 -13.949, -13.992 -13.949, -13.992 c-1.443,-1.447 -1.44,-3.79 0.007,-5.232 c1.448,-1.444 3.791,-1.44 5.233,0.007 c 12.89, 12.93 12.89, 12.93 12.89, 12.93 c -0.028, -0.047 -0.028, -0.047 -0.028, -0.047 c1.443,-1.448 3.785,-1.45 5.232,-0.007 c1.447,1.442 1.451,3.785 0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueTo":" M45.011,49.39 c -4.429, 4.506 -4.429, 4.506 -4.429, 4.506 c-1.12,1.12 -2.604,1.735 -4.182,1.735 c-1.581,0 -3.065,-0.616 -4.181,-1.734 c -13.949, -13.992 -13.949, -13.992 -13.949, -13.992 c-1.443,-1.447 -1.44,-3.79 0.007,-5.232 c1.448,-1.444 3.791,-1.44 5.233,0.007 c 12.89, 12.93 12.89, 12.93 12.89, 12.93 c 3.371, -3.445 3.371, -3.445 3.371, -3.445 c1.443,-1.448 3.785,-1.45 5.232,-0.007 c1.447,1.442 1.451,3.785 0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueType":"pathType","propertyName":"pathData"}
    objectAnimator {"interpolator":"@android:anim/linear_interpolator","duration":"1","startOffset":"15","valueFrom":" M45.011,49.39 c -4.429, 4.506 -4.429, 4.506 -4.429, 4.506 c-1.12,1.12 -2.604,1.735 -4.182,1.735 c-1.581,0 -3.065,-0.616 -4.181,-1.734 c -13.949, -13.992 -13.949, -13.992 -13.949, -13.992 c-1.443,-1.447 -1.44,-3.79 0.007,-5.232 c1.448,-1.444 3.791,-1.44 5.233,0.007 c 12.89, 12.93 12.89, 12.93 12.89, 12.93 c 3.371, -3.445 3.371, -3.445 3.371, -3.445 c1.443,-1.448 3.785,-1.45 5.232,-0.007 c1.447,1.442 1.451,3.785 0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueTo":" M49.085,45.319 c -8.503, 8.577 -8.503, 8.577 -8.503, 8.577 c-1.12,1.12 -2.604,1.735 -4.182,1.735 c-1.581,0 -3.065,-0.616 -4.181,-1.734 c -13.949, -13.992 -13.949, -13.992 -13.949, -13.992 c-1.443,-1.447 -1.44,-3.79 0.007,-5.232 c1.448,-1.444 3.791,-1.44 5.233,0.007 c 12.89, 12.93 12.89, 12.93 12.89, 12.93 c 7.445, -7.516 7.445, -7.516 7.445, -7.516 c1.443,-1.448 3.785,-1.45 5.232,-0.007 c1.447,1.442 1.451,3.785 0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueType":"pathType","propertyName":"pathData"}
    objectAnimator {"interpolator":"@android:anim/linear_interpolator","duration":"1","startOffset":"16","valueFrom":" M49.085,45.319 c -8.503, 8.577 -8.503, 8.577 -8.503, 8.577 c-1.12,1.12 -2.604,1.735 -4.182,1.735 c-1.581,0 -3.065,-0.616 -4.181,-1.734 c -13.949, -13.992 -13.949, -13.992 -13.949, -13.992 c-1.443,-1.447 -1.44,-3.79 0.007,-5.232 c1.448,-1.444 3.791,-1.44 5.233,0.007 c 12.89, 12.93 12.89, 12.93 12.89, 12.93 c 7.445, -7.516 7.445, -7.516 7.445, -7.516 c1.443,-1.448 3.785,-1.45 5.232,-0.007 c1.447,1.442 1.451,3.785 0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueTo":" M52.788,41.618 c -12.206, 12.278 -12.206, 12.278 -12.206, 12.278 c-1.12,1.12 -2.604,1.735 -4.182,1.735 c-1.581,0 -3.065,-0.616 -4.181,-1.734 c -13.949, -13.992 -13.949, -13.992 -13.949, -13.992 c-1.443,-1.447 -1.44,-3.79 0.007,-5.232 c1.448,-1.444 3.791,-1.44 5.233,0.007 c 12.89, 12.93 12.89, 12.93 12.89, 12.93 c 11.148, -11.217 11.148, -11.217 11.148, -11.217 c1.443,-1.448 3.785,-1.45 5.232,-0.007 c1.447,1.442 1.451,3.785 0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueType":"pathType","propertyName":"pathData"}
    objectAnimator {"interpolator":"@android:anim/linear_interpolator","duration":"1","startOffset":"16","valueFrom":" M52.788,41.618 c -12.206, 12.278 -12.206, 12.278 -12.206, 12.278 c-1.12,1.12 -2.604,1.735 -4.182,1.735 c-1.581,0 -3.065,-0.616 -4.181,-1.734 c -13.949, -13.992 -13.949, -13.992 -13.949, -13.992 c-1.443,-1.447 -1.44,-3.79 0.007,-5.232 c1.448,-1.444 3.791,-1.44 5.233,0.007 c 12.89, 12.93 12.89, 12.93 12.89, 12.93 c 11.148, -11.217 11.148, -11.217 11.148, -11.217 c1.443,-1.448 3.785,-1.45 5.232,-0.007 c1.447,1.442 1.451,3.785 0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueTo":" M55.854,38.554 c -15.272, 15.342 -15.272, 15.342 -15.272, 15.342 c-1.12,1.12 -2.604,1.735 -4.182,1.735 c-1.581,0 -3.065,-0.616 -4.181,-1.734 c -13.949, -13.992 -13.949, -13.992 -13.949, -13.992 c-1.443,-1.447 -1.44,-3.79 0.007,-5.232 c1.448,-1.444 3.791,-1.44 5.233,0.007 c 12.89, 12.93 12.89, 12.93 12.89, 12.93 c 14.214, -14.281 14.214, -14.281 14.214, -14.281 c1.443,-1.448 3.785,-1.45 5.232,-0.007 c1.447,1.442 1.451,3.785 0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueType":"pathType","propertyName":"pathData"}
    objectAnimator {"interpolator":"@android:anim/linear_interpolator","duration":"1","startOffset":"15","valueFrom":" M55.854,38.554 c -15.272, 15.342 -15.272, 15.342 -15.272, 15.342 c-1.12,1.12 -2.604,1.735 -4.182,1.735 c-1.581,0 -3.065,-0.616 -4.181,-1.734 c -13.949, -13.992 -13.949, -13.992 -13.949, -13.992 c-1.443,-1.447 -1.44,-3.79 0.007,-5.232 c1.448,-1.444 3.791,-1.44 5.233,0.007 c 12.89, 12.93 12.89, 12.93 12.89, 12.93 c 14.214, -14.281 14.214, -14.281 14.214, -14.281 c1.443,-1.448 3.785,-1.45 5.232,-0.007 c1.447,1.442 1.451,3.785 0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueTo":" M58.251,36.159 c -17.669, 17.737 -17.669, 17.737 -17.669, 17.737 c-1.12,1.12 -2.604,1.735 -4.182,1.735 c-1.581,0 -3.065,-0.616 -4.181,-1.734 c -13.949, -13.992 -13.949, -13.992 -13.949, -13.992 c-1.443,-1.447 -1.44,-3.79 0.007,-5.232 c1.448,-1.444 3.791,-1.44 5.233,0.007 c 12.89, 12.93 12.89, 12.93 12.89, 12.93 c 16.611, -16.676 16.611, -16.676 16.611, -16.676 c1.443,-1.448 3.785,-1.45 5.232,-0.007 c1.447,1.442 1.451,3.785 0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueType":"pathType","propertyName":"pathData"}
    objectAnimator {"interpolator":"@android:anim/linear_interpolator","duration":"1","startOffset":"16","valueFrom":" M58.251,36.159 c -17.669, 17.737 -17.669, 17.737 -17.669, 17.737 c-1.12,1.12 -2.604,1.735 -4.182,1.735 c-1.581,0 -3.065,-0.616 -4.181,-1.734 c -13.949, -13.992 -13.949, -13.992 -13.949, -13.992 c-1.443,-1.447 -1.44,-3.79 0.007,-5.232 c1.448,-1.444 3.791,-1.44 5.233,0.007 c 12.89, 12.93 12.89, 12.93 12.89, 12.93 c 16.611, -16.676 16.611, -16.676 16.611, -16.676 c1.443,-1.448 3.785,-1.45 5.232,-0.007 c1.447,1.442 1.451,3.785 0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueTo":" M60.018,34.392 c -19.436, 19.504 -19.436, 19.504 -19.436, 19.504 c-1.12,1.12 -2.604,1.735 -4.182,1.735 c-1.581,0 -3.065,-0.616 -4.181,-1.734 c -13.949, -13.992 -13.949, -13.992 -13.949, -13.992 c-1.443,-1.447 -1.44,-3.79 0.007,-5.232 c1.448,-1.444 3.791,-1.44 5.233,0.007 c 12.89, 12.93 12.89, 12.93 12.89, 12.93 c 18.378, -18.443 18.378, -18.443 18.378, -18.443 c1.443,-1.448 3.785,-1.45 5.232,-0.007 c1.447,1.442 1.451,3.785 0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueType":"pathType","propertyName":"pathData"}
    objectAnimator {"interpolator":"@android:anim/linear_interpolator","duration":"1","startOffset":"16","valueFrom":" M60.018,34.392 c -19.436, 19.504 -19.436, 19.504 -19.436, 19.504 c-1.12,1.12 -2.604,1.735 -4.182,1.735 c-1.581,0 -3.065,-0.616 -4.181,-1.734 c -13.949, -13.992 -13.949, -13.992 -13.949, -13.992 c-1.443,-1.447 -1.44,-3.79 0.007,-5.232 c1.448,-1.444 3.791,-1.44 5.233,0.007 c 12.89, 12.93 12.89, 12.93 12.89, 12.93 c 18.378, -18.443 18.378, -18.443 18.378, -18.443 c1.443,-1.448 3.785,-1.45 5.232,-0.007 c1.447,1.442 1.451,3.785 0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueTo":" M61.214,33.198 c -20.632, 20.698 -20.632, 20.698 -20.632, 20.698 c-1.12,1.12 -2.604,1.735 -4.182,1.735 c-1.581,0 -3.065,-0.616 -4.181,-1.734 c -13.949, -13.992 -13.949, -13.992 -13.949, -13.992 c-1.443,-1.447 -1.44,-3.79 0.007,-5.232 c1.448,-1.444 3.791,-1.44 5.233,0.007 c 12.89, 12.93 12.89, 12.93 12.89, 12.93 c 19.574, -19.637 19.574, -19.637 19.574, -19.637 c1.443,-1.448 3.785,-1.45 5.232,-0.007 c1.447,1.442 1.451,3.785 0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueType":"pathType","propertyName":"pathData"}
    objectAnimator {"interpolator":"@android:anim/linear_interpolator","duration":"1","startOffset":"15","valueFrom":" M61.214,33.198 c -20.632, 20.698 -20.632, 20.698 -20.632, 20.698 c-1.12,1.12 -2.604,1.735 -4.182,1.735 c-1.581,0 -3.065,-0.616 -4.181,-1.734 c -13.949, -13.992 -13.949, -13.992 -13.949, -13.992 c-1.443,-1.447 -1.44,-3.79 0.007,-5.232 c1.448,-1.444 3.791,-1.44 5.233,0.007 c 12.89, 12.93 12.89, 12.93 12.89, 12.93 c 19.574, -19.637 19.574, -19.637 19.574, -19.637 c1.443,-1.448 3.785,-1.45 5.232,-0.007 c1.447,1.442 1.451,3.785 0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueTo":" M61.894,32.518 c -21.312, 21.378 -21.312, 21.378 -21.312, 21.378 c-1.12,1.12 -2.604,1.735 -4.182,1.735 c-1.581,0 -3.065,-0.616 -4.181,-1.734 c -13.949, -13.992 -13.949, -13.992 -13.949, -13.992 c-1.443,-1.447 -1.44,-3.79 0.007,-5.232 c1.448,-1.444 3.791,-1.44 5.233,0.007 c 12.89, 12.93 12.89, 12.93 12.89, 12.93 c 20.254, -20.317 20.254, -20.317 20.254, -20.317 c1.443,-1.448 3.785,-1.45 5.232,-0.007 c1.447,1.442 1.451,3.785 0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueType":"pathType","propertyName":"pathData"}
    objectAnimator {"interpolator":"@android:anim/linear_interpolator","duration":"1","startOffset":"16","valueFrom":" M61.894,32.518 c -21.312, 21.378 -21.312, 21.378 -21.312, 21.378 c-1.12,1.12 -2.604,1.735 -4.182,1.735 c-1.581,0 -3.065,-0.616 -4.181,-1.734 c -13.949, -13.992 -13.949, -13.992 -13.949, -13.992 c-1.443,-1.447 -1.44,-3.79 0.007,-5.232 c1.448,-1.444 3.791,-1.44 5.233,0.007 c 12.89, 12.93 12.89, 12.93 12.89, 12.93 c 20.254, -20.317 20.254, -20.317 20.254, -20.317 c1.443,-1.448 3.785,-1.45 5.232,-0.007 c1.447,1.442 1.451,3.785 0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueTo":" M62.11,32.302 c -21.528, 21.594 -21.528, 21.594 -21.528, 21.594 c-1.12,1.12 -2.604,1.735 -4.182,1.735 c-1.581,0 -3.065,-0.616 -4.181,-1.734 c -13.949, -13.992 -13.949, -13.992 -13.949, -13.992 c-1.443,-1.447 -1.44,-3.79 0.007,-5.232 c1.448,-1.444 3.791,-1.44 5.233,0.007 c 12.89, 12.93 12.89, 12.93 12.89, 12.93 c 20.47, -20.533 20.47, -20.533 20.47, -20.533 c1.443,-1.448 3.785,-1.45 5.232,-0.007 c1.447,1.442 1.451,3.785 0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueType":"pathType","propertyName":"pathData"}
    objectAnimator {"duration":"1","startOffset":"16","valueFrom":" M62.11,32.302 c -21.528, 21.594 -21.528, 21.594 -21.528, 21.594 c-1.12,1.12 -2.604,1.735 -4.182,1.735 c-1.581,0 -3.065,-0.616 -4.181,-1.734 c -13.949, -13.992 -13.949, -13.992 -13.949, -13.992 c-1.443,-1.447 -1.44,-3.79 0.007,-5.232 c1.448,-1.444 3.791,-1.44 5.233,0.007 c 12.89, 12.93 12.89, 12.93 12.89, 12.93 c 20.47, -20.533 20.47, -20.533 20.47, -20.533 c1.443,-1.448 3.785,-1.45 5.232,-0.007 c1.447,1.442 1.451,3.785 0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueTo":" M62.11,32.302 c -21.528, 21.594 -21.528, 21.594 -21.528, 21.594 c-1.12,1.12 -2.604,1.735 -4.182,1.735 c-1.581,0 -3.065,-0.616 -4.181,-1.734 c -13.949, -13.992 -13.949, -13.992 -13.949, -13.992 c-1.443,-1.447 -1.44,-3.79 0.007,-5.232 c1.448,-1.444 3.791,-1.44 5.233,0.007 c 12.89, 12.93 12.89, 12.93 12.89, 12.93 c 20.47, -20.533 20.47, -20.533 20.47, -20.533 c1.443,-1.448 3.785,-1.45 5.232,-0.007 c1.447,1.442 1.451,3.785 0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueType":"pathType","propertyName":"pathData"}
```

### anim/sesl_check_incircle_1parentlink_check_incircle_1_path_16_reverse.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/sesl_check_incircle_1parentlink_check_incircle_1_path_16_reverse.xml:1>)

```text
set {"ordering":"together"}
  set {"ordering":"sequentially"}
    objectAnimator {"duration":"1","startOffset":"16","valueFrom":" M62.11,32.302 c -21.528, 21.594 -21.528, 21.594 -21.528, 21.594 c-1.12,1.12 -2.604,1.735 -4.182,1.735 c-1.581,0 -3.065,-0.616 -4.181,-1.734 c -13.949, -13.992 -13.949, -13.992 -13.949, -13.992 c-1.443,-1.447 -1.44,-3.79 0.007,-5.232 c1.448,-1.444 3.791,-1.44 5.233,0.007 c 12.89, 12.93 12.89, 12.93 12.89, 12.93 c 20.47, -20.533 20.47, -20.533 20.47, -20.533 c1.443,-1.448 3.785,-1.45 5.232,-0.007 c1.447,1.442 1.451,3.785 0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueTo":" M62.11,32.302 c -21.528, 21.594 -21.528, 21.594 -21.528, 21.594 c-1.12,1.12 -2.604,1.735 -4.182,1.735 c-1.581,0 -3.065,-0.616 -4.181,-1.734 c -13.949, -13.992 -13.949, -13.992 -13.949, -13.992 c-1.443,-1.447 -1.44,-3.79 0.007,-5.232 c1.448,-1.444 3.791,-1.44 5.233,0.007 c 12.89, 12.93 12.89, 12.93 12.89, 12.93 c 20.47, -20.533 20.47, -20.533 20.47, -20.533 c1.443,-1.448 3.785,-1.45 5.232,-0.007 c1.447,1.442 1.451,3.785 0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueType":"pathType","propertyName":"pathData"}
    objectAnimator {"interpolator":"@android:anim/linear_interpolator","duration":"1","startOffset":"16","valueFrom":" M62.11,32.302 c -21.528, 21.594 -21.528, 21.594 -21.528, 21.594 c-1.12,1.12 -2.604,1.735 -4.182,1.735 c-1.581,0 -3.065,-0.616 -4.181,-1.734 c -13.949, -13.992 -13.949, -13.992 -13.949, -13.992 c-1.443,-1.447 -1.44,-3.79 0.007,-5.232 c1.448,-1.444 3.791,-1.44 5.233,0.007 c 12.89, 12.93 12.89, 12.93 12.89, 12.93 c 20.47, -20.533 20.47, -20.533 20.47, -20.533 c1.443,-1.448 3.785,-1.45 5.232,-0.007 c1.447,1.442 1.451,3.785 0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueTo":" M61.894,32.518 c -21.312, 21.378 -21.312, 21.378 -21.312, 21.378 c-1.12,1.12 -2.604,1.735 -4.182,1.735 c-1.581,0 -3.065,-0.616 -4.181,-1.734 c -13.949, -13.992 -13.949, -13.992 -13.949, -13.992 c-1.443,-1.447 -1.44,-3.79 0.007,-5.232 c1.448,-1.444 3.791,-1.44 5.233,0.007 c 12.89, 12.93 12.89, 12.93 12.89, 12.93 c 20.254, -20.317 20.254, -20.317 20.254, -20.317 c1.443,-1.448 3.785,-1.45 5.232,-0.007 c1.447,1.442 1.451,3.785 0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueType":"pathType","propertyName":"pathData"}
    objectAnimator {"interpolator":"@android:anim/linear_interpolator","duration":"1","startOffset":"15","valueFrom":" M61.894,32.518 c -21.312, 21.378 -21.312, 21.378 -21.312, 21.378 c-1.12,1.12 -2.604,1.735 -4.182,1.735 c-1.581,0 -3.065,-0.616 -4.181,-1.734 c -13.949, -13.992 -13.949, -13.992 -13.949, -13.992 c-1.443,-1.447 -1.44,-3.79 0.007,-5.232 c1.448,-1.444 3.791,-1.44 5.233,0.007 c 12.89, 12.93 12.89, 12.93 12.89, 12.93 c 20.254, -20.317 20.254, -20.317 20.254, -20.317 c1.443,-1.448 3.785,-1.45 5.232,-0.007 c1.447,1.442 1.451,3.785 0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueTo":" M61.214,33.198 c -20.632, 20.698 -20.632, 20.698 -20.632, 20.698 c-1.12,1.12 -2.604,1.735 -4.182,1.735 c-1.581,0 -3.065,-0.616 -4.181,-1.734 c -13.949, -13.992 -13.949, -13.992 -13.949, -13.992 c-1.443,-1.447 -1.44,-3.79 0.007,-5.232 c1.448,-1.444 3.791,-1.44 5.233,0.007 c 12.89, 12.93 12.89, 12.93 12.89, 12.93 c 19.574, -19.637 19.574, -19.637 19.574, -19.637 c1.443,-1.448 3.785,-1.45 5.232,-0.007 c1.447,1.442 1.451,3.785 0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueType":"pathType","propertyName":"pathData"}
    objectAnimator {"interpolator":"@android:anim/linear_interpolator","duration":"1","startOffset":"16","valueFrom":" M61.214,33.198 c -20.632, 20.698 -20.632, 20.698 -20.632, 20.698 c-1.12,1.12 -2.604,1.735 -4.182,1.735 c-1.581,0 -3.065,-0.616 -4.181,-1.734 c -13.949, -13.992 -13.949, -13.992 -13.949, -13.992 c-1.443,-1.447 -1.44,-3.79 0.007,-5.232 c1.448,-1.444 3.791,-1.44 5.233,0.007 c 12.89, 12.93 12.89, 12.93 12.89, 12.93 c 19.574, -19.637 19.574, -19.637 19.574, -19.637 c1.443,-1.448 3.785,-1.45 5.232,-0.007 c1.447,1.442 1.451,3.785 0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueTo":" M60.018,34.392 c -19.436, 19.504 -19.436, 19.504 -19.436, 19.504 c-1.12,1.12 -2.604,1.735 -4.182,1.735 c-1.581,0 -3.065,-0.616 -4.181,-1.734 c -13.949, -13.992 -13.949, -13.992 -13.949, -13.992 c-1.443,-1.447 -1.44,-3.79 0.007,-5.232 c1.448,-1.444 3.791,-1.44 5.233,0.007 c 12.89, 12.93 12.89, 12.93 12.89, 12.93 c 18.378, -18.443 18.378, -18.443 18.378, -18.443 c1.443,-1.448 3.785,-1.45 5.232,-0.007 c1.447,1.442 1.451,3.785 0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueType":"pathType","propertyName":"pathData"}
    objectAnimator {"interpolator":"@android:anim/linear_interpolator","duration":"1","startOffset":"16","valueFrom":" M60.018,34.392 c -19.436, 19.504 -19.436, 19.504 -19.436, 19.504 c-1.12,1.12 -2.604,1.735 -4.182,1.735 c-1.581,0 -3.065,-0.616 -4.181,-1.734 c -13.949, -13.992 -13.949, -13.992 -13.949, -13.992 c-1.443,-1.447 -1.44,-3.79 0.007,-5.232 c1.448,-1.444 3.791,-1.44 5.233,0.007 c 12.89, 12.93 12.89, 12.93 12.89, 12.93 c 18.378, -18.443 18.378, -18.443 18.378, -18.443 c1.443,-1.448 3.785,-1.45 5.232,-0.007 c1.447,1.442 1.451,3.785 0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueTo":" M58.251,36.159 c -17.669, 17.737 -17.669, 17.737 -17.669, 17.737 c-1.12,1.12 -2.604,1.735 -4.182,1.735 c-1.581,0 -3.065,-0.616 -4.181,-1.734 c -13.949, -13.992 -13.949, -13.992 -13.949, -13.992 c-1.443,-1.447 -1.44,-3.79 0.007,-5.232 c1.448,-1.444 3.791,-1.44 5.233,0.007 c 12.89, 12.93 12.89, 12.93 12.89, 12.93 c 16.611, -16.676 16.611, -16.676 16.611, -16.676 c1.443,-1.448 3.785,-1.45 5.232,-0.007 c1.447,1.442 1.451,3.785 0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueType":"pathType","propertyName":"pathData"}
    objectAnimator {"interpolator":"@android:anim/linear_interpolator","duration":"1","startOffset":"15","valueFrom":" M58.251,36.159 c -17.669, 17.737 -17.669, 17.737 -17.669, 17.737 c-1.12,1.12 -2.604,1.735 -4.182,1.735 c-1.581,0 -3.065,-0.616 -4.181,-1.734 c -13.949, -13.992 -13.949, -13.992 -13.949, -13.992 c-1.443,-1.447 -1.44,-3.79 0.007,-5.232 c1.448,-1.444 3.791,-1.44 5.233,0.007 c 12.89, 12.93 12.89, 12.93 12.89, 12.93 c 16.611, -16.676 16.611, -16.676 16.611, -16.676 c1.443,-1.448 3.785,-1.45 5.232,-0.007 c1.447,1.442 1.451,3.785 0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueTo":" M55.854,38.554 c -15.272, 15.342 -15.272, 15.342 -15.272, 15.342 c-1.12,1.12 -2.604,1.735 -4.182,1.735 c-1.581,0 -3.065,-0.616 -4.181,-1.734 c -13.949, -13.992 -13.949, -13.992 -13.949, -13.992 c-1.443,-1.447 -1.44,-3.79 0.007,-5.232 c1.448,-1.444 3.791,-1.44 5.233,0.007 c 12.89, 12.93 12.89, 12.93 12.89, 12.93 c 14.214, -14.281 14.214, -14.281 14.214, -14.281 c1.443,-1.448 3.785,-1.45 5.232,-0.007 c1.447,1.442 1.451,3.785 0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueType":"pathType","propertyName":"pathData"}
    objectAnimator {"interpolator":"@android:anim/linear_interpolator","duration":"1","startOffset":"16","valueFrom":" M55.854,38.554 c -15.272, 15.342 -15.272, 15.342 -15.272, 15.342 c-1.12,1.12 -2.604,1.735 -4.182,1.735 c-1.581,0 -3.065,-0.616 -4.181,-1.734 c -13.949, -13.992 -13.949, -13.992 -13.949, -13.992 c-1.443,-1.447 -1.44,-3.79 0.007,-5.232 c1.448,-1.444 3.791,-1.44 5.233,0.007 c 12.89, 12.93 12.89, 12.93 12.89, 12.93 c 14.214, -14.281 14.214, -14.281 14.214, -14.281 c1.443,-1.448 3.785,-1.45 5.232,-0.007 c1.447,1.442 1.451,3.785 0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueTo":" M52.788,41.618 c -12.206, 12.278 -12.206, 12.278 -12.206, 12.278 c-1.12,1.12 -2.604,1.735 -4.182,1.735 c-1.581,0 -3.065,-0.616 -4.181,-1.734 c -13.949, -13.992 -13.949, -13.992 -13.949, -13.992 c-1.443,-1.447 -1.44,-3.79 0.007,-5.232 c1.448,-1.444 3.791,-1.44 5.233,0.007 c 12.89, 12.93 12.89, 12.93 12.89, 12.93 c 11.148, -11.217 11.148, -11.217 11.148, -11.217 c1.443,-1.448 3.785,-1.45 5.232,-0.007 c1.447,1.442 1.451,3.785 0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueType":"pathType","propertyName":"pathData"}
    objectAnimator {"interpolator":"@android:anim/linear_interpolator","duration":"1","startOffset":"16","valueFrom":" M52.788,41.618 c -12.206, 12.278 -12.206, 12.278 -12.206, 12.278 c-1.12,1.12 -2.604,1.735 -4.182,1.735 c-1.581,0 -3.065,-0.616 -4.181,-1.734 c -13.949, -13.992 -13.949, -13.992 -13.949, -13.992 c-1.443,-1.447 -1.44,-3.79 0.007,-5.232 c1.448,-1.444 3.791,-1.44 5.233,0.007 c 12.89, 12.93 12.89, 12.93 12.89, 12.93 c 11.148, -11.217 11.148, -11.217 11.148, -11.217 c1.443,-1.448 3.785,-1.45 5.232,-0.007 c1.447,1.442 1.451,3.785 0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueTo":" M49.085,45.319 c -8.503, 8.577 -8.503, 8.577 -8.503, 8.577 c-1.12,1.12 -2.604,1.735 -4.182,1.735 c-1.581,0 -3.065,-0.616 -4.181,-1.734 c -13.949, -13.992 -13.949, -13.992 -13.949, -13.992 c-1.443,-1.447 -1.44,-3.79 0.007,-5.232 c1.448,-1.444 3.791,-1.44 5.233,0.007 c 12.89, 12.93 12.89, 12.93 12.89, 12.93 c 7.445, -7.516 7.445, -7.516 7.445, -7.516 c1.443,-1.448 3.785,-1.45 5.232,-0.007 c1.447,1.442 1.451,3.785 0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueType":"pathType","propertyName":"pathData"}
    objectAnimator {"interpolator":"@android:anim/linear_interpolator","duration":"1","startOffset":"15","valueFrom":" M49.085,45.319 c -8.503, 8.577 -8.503, 8.577 -8.503, 8.577 c-1.12,1.12 -2.604,1.735 -4.182,1.735 c-1.581,0 -3.065,-0.616 -4.181,-1.734 c -13.949, -13.992 -13.949, -13.992 -13.949, -13.992 c-1.443,-1.447 -1.44,-3.79 0.007,-5.232 c1.448,-1.444 3.791,-1.44 5.233,0.007 c 12.89, 12.93 12.89, 12.93 12.89, 12.93 c 7.445, -7.516 7.445, -7.516 7.445, -7.516 c1.443,-1.448 3.785,-1.45 5.232,-0.007 c1.447,1.442 1.451,3.785 0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueTo":" M45.011,49.39 c -4.429, 4.506 -4.429, 4.506 -4.429, 4.506 c-1.12,1.12 -2.604,1.735 -4.182,1.735 c-1.581,0 -3.065,-0.616 -4.181,-1.734 c -13.949, -13.992 -13.949, -13.992 -13.949, -13.992 c-1.443,-1.447 -1.44,-3.79 0.007,-5.232 c1.448,-1.444 3.791,-1.44 5.233,0.007 c 12.89, 12.93 12.89, 12.93 12.89, 12.93 c 3.371, -3.445 3.371, -3.445 3.371, -3.445 c1.443,-1.448 3.785,-1.45 5.232,-0.007 c1.447,1.442 1.451,3.785 0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueType":"pathType","propertyName":"pathData"}
    objectAnimator {"interpolator":"@android:anim/linear_interpolator","duration":"1","startOffset":"149","valueFrom":" M45.011,49.39 c -4.429, 4.506 -4.429, 4.506 -4.429, 4.506 c-1.12,1.12 -2.604,1.735 -4.182,1.735 c-1.581,0 -3.065,-0.616 -4.181,-1.734 c -13.949, -13.992 -13.949, -13.992 -13.949, -13.992 c-1.443,-1.447 -1.44,-3.79 0.007,-5.232 c1.448,-1.444 3.791,-1.44 5.233,0.007 c 12.89, 12.93 12.89, 12.93 12.89, 12.93 c 3.371, -3.445 3.371, -3.445 3.371, -3.445 c1.443,-1.448 3.785,-1.45 5.232,-0.007 c1.447,1.442 1.451,3.785 0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueTo":" M41.612,52.788 c -1.03, 1.108 -1.03, 1.108 -1.03, 1.108 c-1.12,1.12 -2.604,1.735 -4.182,1.735 c-1.581,0 -3.065,-0.616 -4.181,-1.734 c -13.949, -13.992 -13.949, -13.992 -13.949, -13.992 c-1.443,-1.447 -1.44,-3.79 0.007,-5.232 c1.448,-1.444 3.791,-1.44 5.233,0.007 c 12.89, 12.93 12.89, 12.93 12.89, 12.93 c -0.028, -0.047 -0.028, -0.047 -0.028, -0.047 c1.443,-1.448 3.785,-1.45 5.232,-0.007 c1.447,1.442 1.451,3.785 0.008,5.232 z M40.25,0.25 c-22.065,0 -40,17.935 -40,40 c0,22.064 17.935,40 40,40 c22.063,0 40,-17.936 40,-40 c0,-22.065 -17.937,-40 -40,-40 z","valueType":"pathType","propertyName":"pathData"}
```

### anim/sesl_check_incircle_1parentlink_mergepaths 1custom 15_check_incircle_1_bg_s 1p 4.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/sesl_check_incircle_1parentlink_mergepaths1custom15_check_incircle_1_bg_s1p4.xml:1>)

```text
set {"ordering":"together"}
  set {"ordering":"sequentially"}
    objectAnimator {"duration":"116","valueFrom":"0","valueTo":"0","propertyName":"fillAlpha"}
    objectAnimator {"duration":"183","valueFrom":"1","valueTo":"1","propertyName":"fillAlpha"}
```

### anim/sesl_check_incircle_1parentlink_mergepaths 1custom 15_check_incircle_1_bg_s 1p 4_reverse.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/sesl_check_incircle_1parentlink_mergepaths1custom15_check_incircle_1_bg_s1p4_reverse.xml:1>)

```text
set {"ordering":"together"}
  set {"ordering":"sequentially"}
    objectAnimator {"duration":"183","valueFrom":"1","valueTo":"1","propertyName":"fillAlpha"}
    objectAnimator {"duration":"116","valueFrom":"0","valueTo":"0","propertyName":"fillAlpha"}
```

### anim/sesl_check_incircle_1parentlink_scaley_11.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/sesl_check_incircle_1parentlink_scaley_11.xml:1>)

```text
set {"ordering":"together"}
  set {"ordering":"sequentially"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_500__0_000_0_820_1_000","duration":"133","valueFrom":"0.25","valueTo":"0.2","propertyName":"scaleX"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_100_0_000_0_120_1_000","duration":"150","valueFrom":"0.2","valueTo":"0.25","propertyName":"scaleX"}
  set {"ordering":"sequentially"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_500__0_000_0_820_1_000","duration":"133","valueFrom":"0.25","valueTo":"0.2","propertyName":"scaleY"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_100_0_000_0_120_1_000","duration":"150","valueFrom":"0.2","valueTo":"0.25","propertyName":"scaleY"}
```

### anim/sesl_check_incircle_1parentlink_scaley_11_reverse.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/sesl_check_incircle_1parentlink_scaley_11_reverse.xml:1>)

```text
set {"ordering":"together"}
  set {"ordering":"sequentially"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_100_0_000_0_120_1_000","duration":"150","valueFrom":"0.25","valueTo":"0.2","propertyName":"scaleX"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_500__0_000_0_820_1_000","duration":"133","valueFrom":"0.2","valueTo":"0.25","propertyName":"scaleX"}
  set {"ordering":"sequentially"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_100_0_000_0_120_1_000","duration":"150","valueFrom":"0.25","valueTo":"0.2","propertyName":"scaleY"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_500__0_000_0_820_1_000","duration":"133","valueFrom":"0.2","valueTo":"0.25","propertyName":"scaleY"}
```

### anim/sesl_check_outcircle_scaley_0.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/sesl_check_outcircle_scaley_0.xml:1>)

```text
set {"ordering":"together"}
  set {"ordering":"sequentially"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_500__0_000_0_820_1_000","duration":"133","valueFrom":"0.25","valueTo":"0.2","propertyName":"scaleX"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_100_0_000_0_120_1_000","duration":"150","valueFrom":"0.2","valueTo":"0.25","propertyName":"scaleX"}
  set {"ordering":"sequentially"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_500__0_000_0_820_1_000","duration":"133","valueFrom":"0.25","valueTo":"0.2","propertyName":"scaleY"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_100_0_000_0_120_1_000","duration":"150","valueFrom":"0.2","valueTo":"0.25","propertyName":"scaleY"}
```

### anim/sesl_check_outcircle_scaley_0_reverse.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/sesl_check_outcircle_scaley_0_reverse.xml:1>)

```text
set {"ordering":"together"}
  set {"ordering":"sequentially"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_100_0_000_0_120_1_000","duration":"150","valueFrom":"0.25","valueTo":"0.2","propertyName":"scaleX"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_500__0_000_0_820_1_000","duration":"133","valueFrom":"0.2","valueTo":"0.25","propertyName":"scaleX"}
  set {"ordering":"sequentially"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_100_0_000_0_120_1_000","duration":"150","valueFrom":"0.25","valueTo":"0.2","propertyName":"scaleY"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_500__0_000_0_820_1_000","duration":"133","valueFrom":"0.2","valueTo":"0.25","propertyName":"scaleY"}
```

### anim/sesl_radio_incircle_scaley_8.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/sesl_radio_incircle_scaley_8.xml:1>)

```text
set {"ordering":"together"}
  set {"ordering":"sequentially"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_365_0_483_0_000_1_215","duration":"233","startOffset":"50","valueFrom":"0","valueTo":"0.25","propertyName":"scaleX"}
  set {"ordering":"sequentially"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_365_0_483_0_000_1_215","duration":"233","startOffset":"50","valueFrom":"0","valueTo":"0.25","propertyName":"scaleY"}
```

### anim/sesl_radio_incircle_scaley_8_reverse.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/sesl_radio_incircle_scaley_8_reverse.xml:1>)

```text
set {"ordering":"together"}
  set {"ordering":"sequentially"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_365_0_483_0_000_1_215","duration":"233","startOffset":"50","valueFrom":"0.25","valueTo":"0","propertyName":"scaleX"}
  set {"ordering":"sequentially"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_365_0_483_0_000_1_215","duration":"233","startOffset":"50","valueFrom":"0.25","valueTo":"0","propertyName":"scaleY"}
```

### anim/sesl_radio_outcircle_0_ellipsepath 1custom 1_stroke 1_s 3pg 1p 2.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/sesl_radio_outcircle_0_ellipsepath1custom1_stroke1_s3pg1p2.xml:1>)

```text
set {"ordering":"together"}
  set {"ordering":"sequentially"}
    objectAnimator {"duration":"116","valueFrom":"1","valueTo":"1","propertyName":"strokeAlpha"}
    objectAnimator {"duration":"183","valueFrom":"0","valueTo":"0","propertyName":"strokeAlpha"}
```

### anim/sesl_radio_outcircle_0_ellipsepath 1custom 1_stroke 1_s 3pg 1p 2_reverse.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/sesl_radio_outcircle_0_ellipsepath1custom1_stroke1_s3pg1p2_reverse.xml:1>)

```text
set {"ordering":"together"}
  set {"ordering":"sequentially"}
    objectAnimator {"duration":"116","valueFrom":"0","valueTo":"0","propertyName":"strokeAlpha"}
    objectAnimator {"duration":"183","valueFrom":"1","valueTo":"1","propertyName":"strokeAlpha"}
```

### anim/sesl_radio_outcircle_0_scaley_0.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/sesl_radio_outcircle_0_scaley_0.xml:1>)

```text
set {"ordering":"together"}
  set {"ordering":"sequentially"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_500__0_000_0_820_1_000","duration":"133","valueFrom":"0.25","valueTo":"0.2","propertyName":"scaleX"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_100_0_000_0_120_1_000","duration":"150","valueFrom":"0.2","valueTo":"0.25","propertyName":"scaleX"}
  set {"ordering":"sequentially"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_500__0_000_0_820_1_000","duration":"133","valueFrom":"0.25","valueTo":"0.2","propertyName":"scaleY"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_100_0_000_0_120_1_000","duration":"150","valueFrom":"0.2","valueTo":"0.25","propertyName":"scaleY"}
```

### anim/sesl_radio_outcircle_0_scaley_0_reverse.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/sesl_radio_outcircle_0_scaley_0_reverse.xml:1>)

```text
set {"ordering":"together"}
  set {"ordering":"sequentially"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_100_0_000_0_120_1_000","duration":"150","valueFrom":"0.25","valueTo":"0.2","propertyName":"scaleX"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_500__0_000_0_820_1_000","duration":"133","valueFrom":"0.2","valueTo":"0.25","propertyName":"scaleX"}
  set {"ordering":"sequentially"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_100_0_000_0_120_1_000","duration":"150","valueFrom":"0.25","valueTo":"0.2","propertyName":"scaleY"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_500__0_000_0_820_1_000","duration":"133","valueFrom":"0.2","valueTo":"0.25","propertyName":"scaleY"}
```

### anim/sesl_radio_outcircle_1_ellipsepath 1custom 5_stroke 1_s 2pg 1p 2.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/sesl_radio_outcircle_1_ellipsepath1custom5_stroke1_s2pg1p2.xml:1>)

```text
set {"ordering":"together"}
  set {"ordering":"sequentially"}
    objectAnimator {"duration":"116","valueFrom":"0","valueTo":"0","propertyName":"strokeAlpha"}
    objectAnimator {"duration":"183","valueFrom":"1","valueTo":"1","propertyName":"strokeAlpha"}
```

### anim/sesl_radio_outcircle_1_ellipsepath 1custom 5_stroke 1_s 2pg 1p 2_reverse.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/sesl_radio_outcircle_1_ellipsepath1custom5_stroke1_s2pg1p2_reverse.xml:1>)

```text
set {"ordering":"together"}
  set {"ordering":"sequentially"}
    objectAnimator {"duration":"116","valueFrom":"1","valueTo":"1","propertyName":"strokeAlpha"}
    objectAnimator {"duration":"183","valueFrom":"0","valueTo":"0","propertyName":"strokeAlpha"}
```

### anim/sesl_radio_outcircle_1_scaley_4.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/sesl_radio_outcircle_1_scaley_4.xml:1>)

```text
set {"ordering":"together"}
  set {"ordering":"sequentially"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_100_0_000_0_120_1_000","duration":"150","valueFrom":"0.25","valueTo":"0.2","propertyName":"scaleX"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_500__0_000_0_820_1_000","duration":"133","valueFrom":"0.2","valueTo":"0.25","propertyName":"scaleX"}
  set {"ordering":"sequentially"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_100_0_000_0_120_1_000","duration":"150","valueFrom":"0.25","valueTo":"0.2","propertyName":"scaleY"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_500__0_000_0_820_1_000","duration":"133","valueFrom":"0.2","valueTo":"0.25","propertyName":"scaleY"}
```

### anim/sesl_radio_outcircle_1_scaley_4_reverse.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/sesl_radio_outcircle_1_scaley_4_reverse.xml:1>)

```text
set {"ordering":"together"}
  set {"ordering":"sequentially"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_500__0_000_0_820_1_000","duration":"133","valueFrom":"0.25","valueTo":"0.2","propertyName":"scaleX"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_100_0_000_0_120_1_000","duration":"150","valueFrom":"0.2","valueTo":"0.25","propertyName":"scaleX"}
  set {"ordering":"sequentially"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_500__0_000_0_820_1_000","duration":"133","valueFrom":"0.25","valueTo":"0.2","propertyName":"scaleY"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_100_0_000_0_120_1_000","duration":"150","valueFrom":"0.2","valueTo":"0.25","propertyName":"scaleY"}
```

### anim/sesl_radio_to_off_circle_inner_anim.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/sesl_radio_to_off_circle_inner_anim.xml:1>)

```text
set {"ordering":"sequentially"}
  objectAnimator {"duration":"200","valueFrom":"1.0","valueTo":"0.0","valueType":"floatType","propertyName":"fillAlpha"}
  objectAnimator {"duration":"2","valueFrom":"1.0","valueTo":"0","valueType":"floatType","propertyName":"fillAlpha"}
```

### anim/sesl_radio_to_off_circle_inner_group_anim.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/sesl_radio_to_off_circle_inner_group_anim.xml:1>)

```text
set {"ordering":"together"}
  objectAnimator {"interpolator":"@interpolator/interpolator_sine_out_70","duration":"200","valueFrom":"1.0","valueTo":"0","valueType":"floatType","propertyName":"scaleX"}
  objectAnimator {"interpolator":"@interpolator/interpolator_sine_out_70","duration":"200","valueFrom":"1.0","valueTo":"0","valueType":"floatType","propertyName":"scaleY"}
```

### anim/sesl_radio_to_off_circle_outline_anim.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/sesl_radio_to_off_circle_outline_anim.xml:1>)

```text
set {"ordering":"sequentially"}
  objectAnimator {"duration":"200","valueFrom":"1.0","valueTo":"1.0","propertyName":"strokeAlpha"}
  objectAnimator {"duration":"2","valueFrom":"1.0","valueTo":"0","propertyName":"strokeAlpha"}
```

### anim/sesl_radio_to_off_circle_outline_group_anim.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/sesl_radio_to_off_circle_outline_group_anim.xml:1>)

```text
set {"ordering":"together"}
  set {"ordering":"sequentially"}
    objectAnimator {"interpolator":"@interpolator/interpolator_sine_out_70","duration":"133","valueFrom":"1.0","valueTo":"0.85","valueType":"floatType","propertyName":"scaleX"}
    objectAnimator {"interpolator":"@interpolator/interpolator_sine_out_70","duration":"200","valueFrom":"0.85","valueTo":"1.0","valueType":"floatType","propertyName":"scaleX"}
  set {"ordering":"sequentially"}
    objectAnimator {"interpolator":"@interpolator/interpolator_sine_out_70","duration":"133","valueFrom":"1.0","valueTo":"0.85","valueType":"floatType","propertyName":"scaleY"}
    objectAnimator {"interpolator":"@interpolator/interpolator_sine_out_70","duration":"200","valueFrom":"0.85","valueTo":"1.0","valueType":"floatType","propertyName":"scaleY"}
```

### anim/sesl_radio_to_on_circle_inner_anim.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/sesl_radio_to_on_circle_inner_anim.xml:1>)

```text
set {"ordering":"sequentially"}
  objectAnimator {"duration":"133","valueFrom":"0","valueTo":"0","valueType":"floatType","propertyName":"fillAlpha"}
  objectAnimator {"duration":"2","valueFrom":"0","valueTo":"1.0","valueType":"floatType","propertyName":"fillAlpha"}
```

### anim/sesl_radio_to_on_circle_inner_group_anim.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/sesl_radio_to_on_circle_inner_group_anim.xml:1>)

```text
set {"ordering":"together"}
  set {"ordering":"sequentially"}
    objectAnimator {"duration":"133","valueFrom":"0","valueTo":"0","valueType":"floatType","propertyName":"scaleX"}
    objectAnimator {"interpolator":"@interpolator/interpolator_sine_out_70","duration":"133","valueFrom":"0","valueTo":"1.1","valueType":"floatType","propertyName":"scaleX"}
    objectAnimator {"interpolator":"@interpolator/interpolator_sine_out_70","duration":"66","valueFrom":"1.1","valueTo":"1.0","valueType":"floatType","propertyName":"scaleX"}
  set {"ordering":"sequentially"}
    objectAnimator {"duration":"133","valueFrom":"0","valueTo":"0","valueType":"floatType","propertyName":"scaleY"}
    objectAnimator {"interpolator":"@interpolator/interpolator_sine_out_70","duration":"133","valueFrom":"0","valueTo":"1.1","valueType":"floatType","propertyName":"scaleY"}
    objectAnimator {"interpolator":"@interpolator/interpolator_sine_out_70","duration":"66","valueFrom":"1.1","valueTo":"1.0","valueType":"floatType","propertyName":"scaleY"}
```

### anim/sesl_radio_to_on_circle_outline_anim.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/sesl_radio_to_on_circle_outline_anim.xml:1>)

```text
set {"ordering":"sequentially"}
  objectAnimator {"duration":"133","valueFrom":"0","valueTo":"0","propertyName":"strokeAlpha"}
  objectAnimator {"duration":"2","valueFrom":"0","valueTo":"1.0","propertyName":"strokeAlpha"}
```

### anim/sesl_radio_to_on_circle_outline_group_anim.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/sesl_radio_to_on_circle_outline_group_anim.xml:1>)

```text
set {"ordering":"together"}
  set {"ordering":"sequentially"}
    objectAnimator {"interpolator":"@interpolator/interpolator_sine_out_70","duration":"133","valueFrom":"1.0","valueTo":"0.85","valueType":"floatType","propertyName":"scaleX"}
    objectAnimator {"interpolator":"@interpolator/interpolator_sine_out_70","duration":"200","valueFrom":"0.85","valueTo":"1.0","valueType":"floatType","propertyName":"scaleX"}
  set {"ordering":"sequentially"}
    objectAnimator {"interpolator":"@interpolator/interpolator_sine_out_70","duration":"133","valueFrom":"1.0","valueTo":"0.85","valueType":"floatType","propertyName":"scaleY"}
    objectAnimator {"interpolator":"@interpolator/interpolator_sine_out_70","duration":"200","valueFrom":"0.85","valueTo":"1.0","valueType":"floatType","propertyName":"scaleY"}
```

### anim/sesl_recoil_pressed.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/sesl_recoil_pressed.xml:1>)

```text
pathInterpolator {"controlX1":"0.0","controlY1":"0.0","controlX2":"1.0","controlY2":"1.0"}
```

### anim/sesl_recoil_released.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/sesl_recoil_released.xml:1>)

```text
pathInterpolator {"controlX1":"0.22","controlY1":"0.25","controlX2":"0.0","controlY2":"1.0"}
```

### anim/sesl_seekbar_thumb_pressed_to_unpressed_thumb_anim.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/sesl_seekbar_thumb_pressed_to_unpressed_thumb_anim.xml:1>)

```text
set
  objectAnimator {"interpolator":"@android:interpolator/fast_out_slow_in","duration":"133","valueFrom":"1.29","valueTo":"1.176","valueType":"floatType","propertyName":"scaleX"}
  objectAnimator {"interpolator":"@android:interpolator/fast_out_slow_in","duration":"133","valueFrom":"1.29","valueTo":"1.176","valueType":"floatType","propertyName":"scaleY"}
```

### anim/sesl_seekbar_thumb_unpressed_to_pressed_thumb_anim.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/sesl_seekbar_thumb_unpressed_to_pressed_thumb_anim.xml:1>)

```text
set
  objectAnimator {"interpolator":"@android:interpolator/fast_out_slow_in","duration":"533","valueFrom":"1.176","valueTo":"1.29","valueType":"floatType","propertyName":"scaleX"}
  objectAnimator {"interpolator":"@android:interpolator/fast_out_slow_in","duration":"533","valueFrom":"1.176","valueTo":"1.29","valueType":"floatType","propertyName":"scaleY"}
```

### anim/sesl_switchthumb_fillparentlink_scaley_4.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/sesl_switchthumb_fillparentlink_scaley_4.xml:1>)

```text
set {"ordering":"together"}
  set {"ordering":"sequentially"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_400_0_000_0_600_1_000","duration":"200","valueFrom":"0.25","valueTo":"0.2","propertyName":"scaleX"}
  set {"ordering":"sequentially"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_400_0_000_0_600_1_000","duration":"200","valueFrom":"0.25","valueTo":"0.2","propertyName":"scaleY"}
```

### anim/sesl_switchthumb_fillparentlink_scaley_4_reverse.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/sesl_switchthumb_fillparentlink_scaley_4_reverse.xml:1>)

```text
set {"ordering":"together"}
  set {"ordering":"sequentially"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_400_0_000_0_600_1_000","duration":"200","valueFrom":"0.2","valueTo":"0.25","propertyName":"scaleX"}
  set {"ordering":"sequentially"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_400_0_000_0_600_1_000","duration":"200","valueFrom":"0.2","valueTo":"0.25","propertyName":"scaleY"}
```

### anim/sesl_switchthumb_parent_scaley_8.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/sesl_switchthumb_parent_scaley_8.xml:1>)

```text
set {"ordering":"together"}
  set {"ordering":"sequentially"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_400_0_000_0_600_1_000","duration":"200","valueFrom":"0.25","valueTo":"0.2","propertyName":"scaleX"}
  set {"ordering":"sequentially"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_400_0_000_0_600_1_000","duration":"200","valueFrom":"0.25","valueTo":"0.2","propertyName":"scaleY"}
```

### anim/sesl_switchthumb_parent_scaley_8_reverse.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/sesl_switchthumb_parent_scaley_8_reverse.xml:1>)

```text
set {"ordering":"together"}
  set {"ordering":"sequentially"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_400_0_000_0_600_1_000","duration":"200","valueFrom":"0.2","valueTo":"0.25","propertyName":"scaleX"}
  set {"ordering":"sequentially"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_400_0_000_0_600_1_000","duration":"200","valueFrom":"0.2","valueTo":"0.25","propertyName":"scaleY"}
```

### anim/sesl_switchthumb_stroke_ellipsepath 1custom 1_fill 1_s 3pg 1p 2_pressed.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/sesl_switchthumb_stroke_ellipsepath1custom1_fill1_s3pg1p2_pressed.xml:1>)

```text
set {"ordering":"together"}
  set {"ordering":"sequentially"}
    objectAnimator {"interpolator":"@android:anim/linear_interpolator","duration":"200","valueFrom":"0","valueTo":"0","propertyName":"fillAlpha"}
    objectAnimator {"duration":"16","valueFrom":"0","valueTo":"0","propertyName":"fillAlpha"}
```

### anim/sesl_switchthumb_stroke_ellipsepath 1custom 1_fill 1_s 3pg 1p 2_unpressed.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/sesl_switchthumb_stroke_ellipsepath1custom1_fill1_s3pg1p2_unpressed.xml:1>)

```text
set {"ordering":"together"}
  set {"ordering":"sequentially"}
    objectAnimator {"interpolator":"@android:anim/linear_interpolator","duration":"200","valueFrom":"0","valueTo":"0","propertyName":"fillAlpha"}
    objectAnimator {"duration":"16","valueFrom":"0","valueTo":"0","propertyName":"fillAlpha"}
```

### anim/sesl_switchthumb_strokeparentlink_scaley_0.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/sesl_switchthumb_strokeparentlink_scaley_0.xml:1>)

```text
set {"ordering":"together"}
  set {"ordering":"sequentially"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_400_0_000_0_600_1_000","duration":"200","valueFrom":"0.25","valueTo":"0.2","propertyName":"scaleX"}
  set {"ordering":"sequentially"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_400_0_000_0_600_1_000","duration":"200","valueFrom":"0.25","valueTo":"0.2","propertyName":"scaleY"}
```

### anim/sesl_switchthumb_strokeparentlink_scaley_0_reverse.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/sesl_switchthumb_strokeparentlink_scaley_0_reverse.xml:1>)

```text
set {"ordering":"together"}
  set {"ordering":"sequentially"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_400_0_000_0_600_1_000","duration":"200","valueFrom":"0.2","valueTo":"0.25","propertyName":"scaleX"}
  set {"ordering":"sequentially"}
    objectAnimator {"interpolator":"@anim/easing_custom_0_400_0_000_0_600_1_000","duration":"200","valueFrom":"0.2","valueTo":"0.25","propertyName":"scaleY"}
```

### animator/mtrl_btn_state_list_anim.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/animator/mtrl_btn_state_list_anim.xml:1>)

```text
selector
  item {"state_enabled":"true","state_pressed":"true"}
    set
      objectAnimator {"duration":"@integer/mtrl_btn_anim_duration_ms","valueTo":"@dimen/mtrl_btn_pressed_z","valueType":"floatType","propertyName":"translationZ"}
      objectAnimator {"duration":"0","valueTo":"@dimen/mtrl_btn_elevation","valueType":"floatType","propertyName":"elevation"}
  item {"state_enabled":"true","state_hovered":"true"}
    set
      objectAnimator {"duration":"@integer/mtrl_btn_anim_duration_ms","valueTo":"@dimen/mtrl_btn_hovered_z","valueType":"floatType","propertyName":"translationZ"}
      objectAnimator {"duration":"0","valueTo":"@dimen/mtrl_btn_elevation","valueType":"floatType","propertyName":"elevation"}
  item {"state_focused":"true","state_enabled":"true"}
    set
      objectAnimator {"duration":"@integer/mtrl_btn_anim_duration_ms","valueTo":"@dimen/mtrl_btn_focused_z","valueType":"floatType","propertyName":"translationZ"}
      objectAnimator {"duration":"0","valueTo":"@dimen/mtrl_btn_elevation","valueType":"floatType","propertyName":"elevation"}
  item {"state_enabled":"true"}
    set
      objectAnimator {"duration":"@integer/mtrl_btn_anim_duration_ms","valueTo":"@dimen/mtrl_btn_z","valueType":"floatType","propertyName":"translationZ","startDelay":"@integer/mtrl_btn_anim_delay_ms"}
      objectAnimator {"duration":"0","valueTo":"@dimen/mtrl_btn_elevation","valueType":"floatType","propertyName":"elevation"}
  item
    set
      objectAnimator {"duration":"0","valueTo":"@dimen/mtrl_btn_disabled_z","valueType":"floatType","propertyName":"translationZ"}
      objectAnimator {"duration":"0","valueTo":"@dimen/mtrl_btn_disabled_elevation","valueType":"floatType","propertyName":"elevation"}
```

### animator/mtrl_btn_unelevated_state_list_anim.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/animator/mtrl_btn_unelevated_state_list_anim.xml:1>)

```text
selector
```

### animator/mtrl_chip_state_list_anim.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/animator/mtrl_chip_state_list_anim.xml:1>)

```text
selector
  item {"state_enabled":"true","state_pressed":"true"}
    objectAnimator {"duration":"@integer/mtrl_chip_anim_duration","valueTo":"@dimen/mtrl_chip_pressed_translation_z","valueType":"floatType","propertyName":"translationZ"}
  item {"state_enabled":"true"}
    objectAnimator {"duration":"@integer/mtrl_chip_anim_duration","valueTo":"0","valueType":"floatType","propertyName":"translationZ"}
  item
    objectAnimator {"duration":"0","valueTo":"0","valueType":"floatType","propertyName":"translationZ"}
```

### animator/mtrl_extended_fab_change_size_collapse_motion_spec.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/animator/mtrl_extended_fab_change_size_collapse_motion_spec.xml:1>)

```text
set
  objectAnimator {"interpolator":"@interpolator/mtrl_fast_out_slow_in","duration":"200","startOffset":"0","propertyName":"width"}
  objectAnimator {"interpolator":"@interpolator/mtrl_fast_out_slow_in","duration":"200","startOffset":"0","propertyName":"height"}
  objectAnimator {"interpolator":"@interpolator/mtrl_fast_out_slow_in","duration":"200","startOffset":"0","propertyName":"paddingStart"}
  objectAnimator {"interpolator":"@interpolator/mtrl_fast_out_slow_in","duration":"200","startOffset":"0","propertyName":"paddingEnd"}
  objectAnimator {"interpolator":"@interpolator/mtrl_fast_out_slow_in","duration":"33","startOffset":"16","propertyName":"labelOpacity"}
```

### animator/mtrl_extended_fab_change_size_expand_motion_spec.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/animator/mtrl_extended_fab_change_size_expand_motion_spec.xml:1>)

```text
set
  objectAnimator {"interpolator":"@interpolator/mtrl_fast_out_slow_in","duration":"200","startOffset":"0","propertyName":"width"}
  objectAnimator {"interpolator":"@interpolator/mtrl_fast_out_slow_in","duration":"200","startOffset":"0","propertyName":"height"}
  objectAnimator {"interpolator":"@interpolator/mtrl_fast_out_slow_in","duration":"200","startOffset":"0","propertyName":"paddingStart"}
  objectAnimator {"interpolator":"@interpolator/mtrl_fast_out_slow_in","duration":"200","startOffset":"0","propertyName":"paddingEnd"}
  objectAnimator {"interpolator":"@interpolator/mtrl_fast_out_slow_in","duration":"83","startOffset":"117","propertyName":"labelOpacity"}
```

### animator/mtrl_extended_fab_hide_motion_spec.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/animator/mtrl_extended_fab_hide_motion_spec.xml:1>)

```text
set
  objectAnimator {"interpolator":"@interpolator/mtrl_linear","duration":"75","startOffset":"0","valueFrom":"1.0","valueTo":"0.0","valueType":"floatType","propertyName":"opacity"}
```

### animator/mtrl_extended_fab_show_motion_spec.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/animator/mtrl_extended_fab_show_motion_spec.xml:1>)

```text
set
  objectAnimator {"interpolator":"@interpolator/mtrl_fast_out_slow_in","duration":"150","startOffset":"0","valueFrom":"0.0","valueTo":"1.0","valueType":"floatType","propertyName":"opacity"}
  objectAnimator {"interpolator":"@interpolator/mtrl_linear_out_slow_in","duration":"150","startOffset":"0","valueFrom":"0.8","valueTo":"1.0","valueType":"floatType","propertyName":"scale"}
```

### animator/mtrl_extended_fab_state_list_animator.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/animator/mtrl_extended_fab_state_list_animator.xml:1>)

```text
set
  selector
    item {"state_enabled":"true","state_pressed":"true"}
      set
        objectAnimator {"duration":"@integer/mtrl_btn_anim_duration_ms","valueTo":"@dimen/mtrl_extended_fab_translation_z_pressed","valueType":"floatType","propertyName":"translationZ"}
        objectAnimator {"duration":"0","valueTo":"@dimen/mtrl_extended_fab_elevation","valueType":"floatType","propertyName":"elevation"}
    item {"state_enabled":"true","state_hovered":"true"}
      set
        objectAnimator {"duration":"@integer/mtrl_btn_anim_duration_ms","valueTo":"@dimen/mtrl_extended_fab_translation_z_hovered_focused","valueType":"floatType","propertyName":"translationZ"}
        objectAnimator {"duration":"0","valueTo":"@dimen/mtrl_extended_fab_elevation","valueType":"floatType","propertyName":"elevation"}
    item {"state_focused":"true","state_enabled":"true"}
      set
        objectAnimator {"duration":"@integer/mtrl_btn_anim_duration_ms","valueTo":"@dimen/mtrl_extended_fab_translation_z_hovered_focused","valueType":"floatType","propertyName":"translationZ"}
        objectAnimator {"duration":"0","valueTo":"@dimen/mtrl_extended_fab_elevation","valueType":"floatType","propertyName":"elevation"}
    item {"state_enabled":"true"}
      set
        objectAnimator {"duration":"@integer/mtrl_btn_anim_duration_ms","valueTo":"@dimen/mtrl_extended_fab_translation_z_base","valueType":"floatType","propertyName":"translationZ","startDelay":"@integer/mtrl_btn_anim_delay_ms"}
        objectAnimator {"duration":"0","valueTo":"@dimen/mtrl_extended_fab_elevation","valueType":"floatType","propertyName":"elevation"}
    item
      set
        objectAnimator {"duration":"0","valueTo":"@dimen/mtrl_extended_fab_disabled_translation_z","valueType":"floatType","propertyName":"translationZ"}
        objectAnimator {"duration":"0","valueTo":"@dimen/mtrl_extended_fab_disabled_elevation","valueType":"floatType","propertyName":"elevation"}
```

### animator/mtrl_fab_hide_motion_spec.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/animator/mtrl_fab_hide_motion_spec.xml:1>)

```text
set
  objectAnimator {"interpolator":"@interpolator/mtrl_linear","duration":"15","startOffset":"150","propertyName":"opacity"}
  objectAnimator {"interpolator":"@interpolator/mtrl_fast_out_linear_in","duration":"135","startOffset":"0","propertyName":"scale"}
  objectAnimator {"interpolator":"@interpolator/mtrl_fast_out_linear_in","duration":"180","startOffset":"0","propertyName":"iconScale"}
```

### animator/mtrl_fab_show_motion_spec.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/animator/mtrl_fab_show_motion_spec.xml:1>)

```text
set
  objectAnimator {"interpolator":"@interpolator/mtrl_linear","duration":"15","startOffset":"30","propertyName":"opacity"}
  objectAnimator {"interpolator":"@interpolator/mtrl_linear_out_slow_in","duration":"330","startOffset":"0","propertyName":"scale"}
  objectAnimator {"interpolator":"@interpolator/mtrl_linear_out_slow_in","duration":"240","startOffset":"90","propertyName":"iconScale"}
```

### animator/sesl_recoil_button_selector.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/animator/sesl_recoil_button_selector.xml:1>)

```text
selector
  item {"state_pressed":"true"}
    set
      objectAnimator {"interpolator":"@anim/sesl_recoil_pressed","duration":"@integer/sesl_recoil_effect_press_duration","valueTo":"0.96","valueType":"floatType","propertyName":"scaleX"}
      objectAnimator {"interpolator":"@anim/sesl_recoil_pressed","duration":"@integer/sesl_recoil_effect_press_duration","valueTo":"0.96","valueType":"floatType","propertyName":"scaleY"}
  item {"state_pressed":"false"}
    set
      objectAnimator {"interpolator":"@anim/sesl_recoil_released","duration":"@integer/sesl_recoil_effect_release_duration","valueTo":"1","valueType":"floatType","propertyName":"scaleX"}
      objectAnimator {"interpolator":"@anim/sesl_recoil_released","duration":"@integer/sesl_recoil_effect_release_duration","valueTo":"1","valueType":"floatType","propertyName":"scaleY"}
```

### animator/sesl_recoil_card_selector.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/animator/sesl_recoil_card_selector.xml:1>)

```text
selector
  item {"state_pressed":"true"}
    set
      objectAnimator {"interpolator":"@anim/sesl_recoil_pressed","duration":"@integer/sesl_recoil_effect_press_duration","valueTo":"0.98","valueType":"floatType","propertyName":"scaleX"}
      objectAnimator {"interpolator":"@anim/sesl_recoil_pressed","duration":"@integer/sesl_recoil_effect_press_duration","valueTo":"0.98","valueType":"floatType","propertyName":"scaleY"}
  item {"state_pressed":"false"}
    set
      objectAnimator {"interpolator":"@anim/sesl_recoil_released","duration":"@integer/sesl_recoil_effect_release_duration","valueTo":"1","valueType":"floatType","propertyName":"scaleX"}
      objectAnimator {"interpolator":"@anim/sesl_recoil_released","duration":"@integer/sesl_recoil_effect_release_duration","valueTo":"1","valueType":"floatType","propertyName":"scaleY"}
```

### animator/sesl_recoil_dialog_button_selector.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/animator/sesl_recoil_dialog_button_selector.xml:1>)

```text
selector
  item {"state_enabled":"false"}
    set
      objectAnimator {"duration":"@integer/sesl_dialog_disabled_anim_duration","valueTo":"@dimen/sesl_disabled_color_alpha","valueType":"floatType","propertyName":"alpha"}
  item {"state_enabled":"true","state_pressed":"true"}
    set
      objectAnimator {"interpolator":"@anim/sesl_recoil_pressed","duration":"@integer/sesl_recoil_effect_press_duration","valueTo":"0.96","valueType":"floatType","propertyName":"scaleX"}
      objectAnimator {"interpolator":"@anim/sesl_recoil_pressed","duration":"@integer/sesl_recoil_effect_press_duration","valueTo":"0.96","valueType":"floatType","propertyName":"scaleY"}
      objectAnimator {"duration":"@integer/sesl_dialog_disabled_anim_duration","valueTo":"1","valueType":"floatType","propertyName":"alpha"}
  item {"state_enabled":"true","state_pressed":"false"}
    set
      objectAnimator {"interpolator":"@anim/sesl_recoil_released","duration":"@integer/sesl_recoil_effect_release_duration","valueTo":"1","valueType":"floatType","propertyName":"scaleX"}
      objectAnimator {"interpolator":"@anim/sesl_recoil_released","duration":"@integer/sesl_recoil_effect_release_duration","valueTo":"1","valueType":"floatType","propertyName":"scaleY"}
      objectAnimator {"duration":"@integer/sesl_dialog_disabled_anim_duration","valueTo":"1","valueType":"floatType","propertyName":"alpha"}
```

### animator/sesl_recoil_list_selector.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/animator/sesl_recoil_list_selector.xml:1>)

```text
selector
  item {"state_pressed":"true"}
    set
      objectAnimator {"interpolator":"@anim/sesl_recoil_pressed","duration":"@integer/sesl_recoil_effect_press_duration","valueTo":"0.99","valueType":"floatType","propertyName":"scaleX"}
      objectAnimator {"interpolator":"@anim/sesl_recoil_pressed","duration":"@integer/sesl_recoil_effect_press_duration","valueTo":"0.99","valueType":"floatType","propertyName":"scaleY"}
  item {"state_pressed":"false"}
    set
      objectAnimator {"interpolator":"@anim/sesl_recoil_released","duration":"@integer/sesl_recoil_effect_release_duration","valueTo":"1","valueType":"floatType","propertyName":"scaleX"}
      objectAnimator {"interpolator":"@anim/sesl_recoil_released","duration":"@integer/sesl_recoil_effect_release_duration","valueTo":"1","valueType":"floatType","propertyName":"scaleY"}
```

### drawable/sesl_btn_check.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable/sesl_btn_check.xml:1>)

```text
animated-selector
  item {"state_enabled":"false","state_checked":"true","drawable":"@drawable/sesl_btn_check_to_on_025"}
  item {"state_enabled":"false","drawable":"@drawable/sesl_btn_check_to_on_001"}
  item {"state_checked":"true","id":"@id/checked","drawable":"@drawable/sesl_btn_check_to_on_026"}
  item {"state_checked":"false","id":"@id/unchecked","drawable":"@drawable/sesl_btn_check_to_on_000"}
  transition {"drawable":"@drawable/sesl_btn_check_to_on_024","toId":"@id/checked","fromId":"@id/unchecked"}
  transition {"drawable":"@drawable/sesl_btn_check_to_on_002","toId":"@id/unchecked","fromId":"@id/checked"}
```

### drawable/sesl_btn_check_to_on_002.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable/sesl_btn_check_to_on_002.xml:1>)

```text
animated-vector {"drawable":"@drawable/sesl_btn_check_to_on_000"}
  target {"name":"s3","animation":"@anim/sesl_check_outcircle_scaley_0_reverse"}
  target {"name":"s3s2","animation":"@anim/sesl_check_incircle_0parentlink_scaley_4_reverse"}
  target {"name":"s2p300","animation":"@anim/sesl_check_incircle_0parentlink_mergepaths1custom8_check_incircle_0_bg_s2p4_reverse"}
  target {"name":"s2p300","animation":"@anim/sesl_check_incircle_0parentlink_check_incircle_0_path_9_reverse"}
  target {"name":"s3s1","animation":"@anim/sesl_check_incircle_1parentlink_scaley_11_reverse"}
  target {"name":"s1p300","animation":"@anim/sesl_check_incircle_1parentlink_mergepaths1custom15_check_incircle_1_bg_s1p4_reverse"}
  target {"name":"s1p300","animation":"@anim/sesl_check_incircle_1parentlink_check_incircle_1_path_16_reverse"}
```

### drawable/sesl_btn_check_to_on_024.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable/sesl_btn_check_to_on_024.xml:1>)

```text
animated-vector {"drawable":"@drawable/sesl_btn_check_to_on_026"}
  target {"name":"s3","animation":"@anim/sesl_check_outcircle_scaley_0"}
  target {"name":"s3s2","animation":"@anim/sesl_check_incircle_0parentlink_scaley_4"}
  target {"name":"s2p300","animation":"@anim/sesl_check_incircle_0parentlink_mergepaths1custom8_check_incircle_0_bg_s2p4"}
  target {"name":"s2p300","animation":"@anim/sesl_check_incircle_0parentlink_check_incircle_0_path_9"}
  target {"name":"s3s1","animation":"@anim/sesl_check_incircle_1parentlink_scaley_11"}
  target {"name":"s1p300","animation":"@anim/sesl_check_incircle_1parentlink_mergepaths1custom15_check_incircle_1_bg_s1p4"}
  target {"name":"s1p300","animation":"@anim/sesl_check_incircle_1parentlink_check_incircle_1_path_16"}
```

### drawable/sesl_btn_radio.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable/sesl_btn_radio.xml:1>)

```text
animated-selector
  item {"state_enabled":"false","state_checked":"true","drawable":"@drawable/sesl_btn_radio_to_on_025"}
  item {"state_enabled":"false","drawable":"@drawable/sesl_btn_radio_to_on_001"}
  item {"state_checked":"true","id":"@id/on","drawable":"@drawable/sesl_btn_radio_to_on_026"}
  item {"state_checked":"false","id":"@id/off","drawable":"@drawable/sesl_btn_radio_to_on_000"}
  transition {"drawable":"@drawable/sesl_btn_radio_to_on_024","toId":"@id/on","fromId":"@id/off"}
  transition {"drawable":"@drawable/sesl_btn_radio_to_on_002","toId":"@id/off","fromId":"@id/on"}
```

### drawable/sesl_btn_radio_to_on_002.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable/sesl_btn_radio_to_on_002.xml:1>)

```text
animated-vector {"drawable":"@drawable/sesl_btn_radio_to_on_000"}
  target {"name":"s3","animation":"@anim/sesl_radio_outcircle_0_scaley_0_reverse"}
  target {"name":"s3pg1p10","animation":"@anim/sesl_radio_outcircle_0_ellipsepath1custom1_stroke1_s3pg1p2_reverse"}
  target {"name":"s2","animation":"@anim/sesl_radio_outcircle_1_scaley_4_reverse"}
  target {"name":"s2pg1p10","animation":"@anim/sesl_radio_outcircle_1_ellipsepath1custom5_stroke1_s2pg1p2_reverse"}
  target {"name":"s1","animation":"@anim/sesl_radio_incircle_scaley_8_reverse"}
```

### drawable/sesl_btn_radio_to_on_024.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable/sesl_btn_radio_to_on_024.xml:1>)

```text
animated-vector {"drawable":"@drawable/sesl_btn_radio_to_on_026"}
  target {"name":"s3","animation":"@anim/sesl_radio_outcircle_0_scaley_0"}
  target {"name":"s3pg1p10","animation":"@anim/sesl_radio_outcircle_0_ellipsepath1custom1_stroke1_s3pg1p2"}
  target {"name":"s2","animation":"@anim/sesl_radio_outcircle_1_scaley_4"}
  target {"name":"s2pg1p10","animation":"@anim/sesl_radio_outcircle_1_ellipsepath1custom5_stroke1_s2pg1p2"}
  target {"name":"s1","animation":"@anim/sesl_radio_incircle_scaley_8"}
```

### drawable/sesl_scrubber_control_anim_light.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable/sesl_scrubber_control_anim_light.xml:1>)

```text
animated-selector
  item {"state_enabled":"false","drawable":"@drawable/sesl_scrubber_control_off_disabled_alpha_light"}
  item {"state_pressed":"true","id":"@id/pressed","drawable":"@drawable/sesl_seekbar_thumb_pressed_to_unpressed"}
  item {"id":"@id/unpressed","drawable":"@drawable/sesl_seekbar_thumb_unpressed_to_pressed"}
  transition {"drawable":"@drawable/sesl_seekbar_thumb_unpressed_to_pressed_anim","toId":"@id/pressed","fromId":"@id/unpressed"}
  transition {"drawable":"@drawable/sesl_seekbar_thumb_pressed_to_unpressed_anim","toId":"@id/unpressed","fromId":"@id/pressed"}
```

### drawable/sesl_seekbar_thumb_pressed_to_unpressed_anim.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable/sesl_seekbar_thumb_pressed_to_unpressed_anim.xml:1>)

```text
animated-vector {"drawable":"@drawable/sesl_seekbar_thumb_pressed_to_unpressed"}
  target {"name":"thumb","animation":"@anim/sesl_seekbar_thumb_pressed_to_unpressed_thumb_anim"}
```

### drawable/sesl_seekbar_thumb_unpressed_to_pressed_anim.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable/sesl_seekbar_thumb_unpressed_to_pressed_anim.xml:1>)

```text
animated-vector {"drawable":"@drawable/sesl_seekbar_thumb_unpressed_to_pressed"}
  target {"name":"thumb_0","animation":"@anim/sesl_seekbar_thumb_unpressed_to_pressed_thumb_anim"}
```

### drawable/sesl_switch_thumb_selector_dark.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable/sesl_switch_thumb_selector_dark.xml:1>)

```text
animated-selector
  item {"state_enabled":"false","state_checked":"true","drawable":"@drawable/sesl_switchthumb_dark_on_dim"}
  item {"state_enabled":"false","drawable":"@drawable/sesl_switchthumb_dark_off_dim"}
  item {"state_checked":"true","state_pressed":"true","id":"@id/pressedOn","drawable":"@drawable/sesl_switchthumb_pressed"}
  item {"state_checked":"true","state_pressed":"false","id":"@id/unpressedOn","drawable":"@drawable/sesl_switchthumb"}
  item {"state_checked":"false","state_pressed":"true","id":"@id/pressedOff","drawable":"@drawable/sesl_switchthumb_off_pressed"}
  item {"state_checked":"false","state_pressed":"false","id":"@id/unpressedOff","drawable":"@drawable/sesl_switchthumb_off"}
  transition {"drawable":"@drawable/sesl_switchthumb_transition","toId":"@id/pressedOn","fromId":"@id/unpressedOn"}
  transition {"drawable":"@drawable/sesl_switchthumb_transition_reverse","toId":"@id/unpressedOn","fromId":"@id/pressedOn"}
  transition {"drawable":"@drawable/sesl_switchthumb_off_transition","toId":"@id/pressedOff","fromId":"@id/unpressedOff"}
  transition {"drawable":"@drawable/sesl_switchthumb_off_transition_reverse","toId":"@id/unpressedOff","fromId":"@id/pressedOff"}
```

### drawable/sesl_switch_thumb_selector_light.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable/sesl_switch_thumb_selector_light.xml:1>)

```text
animated-selector
  item {"state_enabled":"false","state_checked":"true","drawable":"@drawable/sesl_switchthumb_on_dim"}
  item {"state_enabled":"false","drawable":"@drawable/sesl_switchthumb_off_dim"}
  item {"state_checked":"true","state_pressed":"true","id":"@id/pressedOn","drawable":"@drawable/sesl_switchthumb_pressed"}
  item {"state_checked":"true","state_pressed":"false","id":"@id/unpressedOn","drawable":"@drawable/sesl_switchthumb"}
  item {"state_checked":"false","state_pressed":"true","id":"@id/pressedOff","drawable":"@drawable/sesl_switchthumb_off_pressed"}
  item {"state_checked":"false","state_pressed":"false","id":"@id/unpressedOff","drawable":"@drawable/sesl_switchthumb_off"}
  transition {"drawable":"@drawable/sesl_switchthumb_transition","toId":"@id/pressedOn","fromId":"@id/unpressedOn"}
  transition {"drawable":"@drawable/sesl_switchthumb_transition_reverse","toId":"@id/unpressedOn","fromId":"@id/pressedOn"}
  transition {"drawable":"@drawable/sesl_switchthumb_off_transition","toId":"@id/pressedOff","fromId":"@id/unpressedOff"}
  transition {"drawable":"@drawable/sesl_switchthumb_off_transition_reverse","toId":"@id/unpressedOff","fromId":"@id/pressedOff"}
```

### drawable/sesl_switchthumb_off_transition.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable/sesl_switchthumb_off_transition.xml:1>)

```text
animated-vector {"drawable":"@drawable/sesl_switchthumb_off_pressed"}
  target {"name":"c1s3","animation":"@anim/sesl_switchthumb_strokeparentlink_scaley_0"}
  target {"name":"s3pg1p10","animation":"@anim/sesl_switchthumb_stroke_ellipsepath1custom1_fill1_s3pg1p2_pressed"}
  target {"name":"c1s2","animation":"@anim/sesl_switchthumb_fillparentlink_scaley_4"}
  target {"name":"c1","animation":"@anim/sesl_switchthumb_parent_scaley_8"}
```

### drawable/sesl_switchthumb_off_transition_reverse.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable/sesl_switchthumb_off_transition_reverse.xml:1>)

```text
animated-vector {"drawable":"@drawable/sesl_switchthumb_off"}
  target {"name":"c1s3","animation":"@anim/sesl_switchthumb_strokeparentlink_scaley_0_reverse"}
  target {"name":"s3pg1p10","animation":"@anim/sesl_switchthumb_stroke_ellipsepath1custom1_fill1_s3pg1p2_unpressed"}
  target {"name":"c1s2","animation":"@anim/sesl_switchthumb_fillparentlink_scaley_4_reverse"}
  target {"name":"c1","animation":"@anim/sesl_switchthumb_parent_scaley_8_reverse"}
```

### drawable/sesl_switchthumb_transition.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable/sesl_switchthumb_transition.xml:1>)

```text
animated-vector {"drawable":"@drawable/sesl_switchthumb_pressed"}
  target {"name":"c1s3","animation":"@anim/sesl_switchthumb_strokeparentlink_scaley_0"}
  target {"name":"s3pg1p10","animation":"@anim/sesl_switchthumb_stroke_ellipsepath1custom1_fill1_s3pg1p2_pressed"}
  target {"name":"c1s2","animation":"@anim/sesl_switchthumb_fillparentlink_scaley_4"}
  target {"name":"c1","animation":"@anim/sesl_switchthumb_parent_scaley_8"}
```

### drawable/sesl_switchthumb_transition_reverse.xml

[Open exact resource](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable/sesl_switchthumb_transition_reverse.xml:1>)

```text
animated-vector {"drawable":"@drawable/sesl_switchthumb"}
  target {"name":"c1s3","animation":"@anim/sesl_switchthumb_strokeparentlink_scaley_0_reverse"}
  target {"name":"s3pg1p10","animation":"@anim/sesl_switchthumb_stroke_ellipsepath1custom1_fill1_s3pg1p2_unpressed"}
  target {"name":"c1s2","animation":"@anim/sesl_switchthumb_fillparentlink_scaley_4_reverse"}
  target {"name":"c1","animation":"@anim/sesl_switchthumb_parent_scaley_8_reverse"}
```

### Referenced easing definitions

References to framework Android interpolators are external to this APK. The usual Android fast_out_slow_in curve is(.4,0,.2,1); the local Material equivalent is included below. The programmatic SESL recoil overlay release(.17,.17,.67,1) is in the Java source, not `sesl_recoil_released.xml`.

- [@anim/easing_custom_0_100_0_000_0_120_1_000](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/easing_custom_0_100_0_000_0_120_1_000.xml:1>) — `{"controlX1":"0.1","controlY1":"0.0","controlX2":"0.12","controlY2":"1.0"}`
- [@anim/easing_custom_0_365_0_483_0_000_1_215](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/easing_custom_0_365_0_483_0_000_1_215.xml:1>) — `{"controlX1":"0.365","controlY1":"0.483","controlX2":"0.0","controlY2":"1.215"}`
- [@anim/easing_custom_0_400_0_000_0_600_1_000](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/easing_custom_0_400_0_000_0_600_1_000.xml:1>) — `{"controlX1":"0.4","controlY1":"0.0","controlX2":"0.6","controlY2":"1.0"}`
- [@anim/easing_custom_0_500__0_000_0_820_1_000](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/easing_custom_0_500__0_000_0_820_1_000.xml:1>) — `{"controlX1":"0.5","controlY1":"0.0","controlX2":"0.82","controlY2":"1.0"}`
- [@anim/sesl_recoil_pressed](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/sesl_recoil_pressed.xml:1>) — `{"controlX1":"0.0","controlY1":"0.0","controlX2":"1.0","controlY2":"1.0"}`
- [@anim/sesl_recoil_released](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/anim/sesl_recoil_released.xml:1>) — `{"controlX1":"0.22","controlY1":"0.25","controlX2":"0.0","controlY2":"1.0"}`
- [@interpolator/interpolator_sine_out_70](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/interpolator/interpolator_sine_out_70.xml:1>) — `{"controlX1":"0.17","controlY1":"0.17","controlX2":"0.3","controlY2":"1.0"}`
- [@interpolator/mtrl_fast_out_linear_in](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/interpolator/mtrl_fast_out_linear_in.xml:1>) — `{"controlX1":"0.4","controlY1":"0.0","controlX2":"1.0","controlY2":"1.0"}`
- [@interpolator/mtrl_fast_out_slow_in](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/interpolator/mtrl_fast_out_slow_in.xml:1>) — `{"controlX1":"0.4","controlY1":"0.0","controlX2":"0.2","controlY2":"1.0"}`
- [@interpolator/mtrl_linear](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/interpolator/mtrl_linear.xml:1>) — `{}`
- [@interpolator/mtrl_linear_out_slow_in](</Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/interpolator/mtrl_linear_out_slow_in.xml:1>) — `{"controlX1":"0.0","controlY1":"0.0","controlX2":"0.2","controlY2":"1.0"}`

## Prioritised implementation checklist

1. **Correct existing controls first:** normal button 16/8px padding and 36px minimum; compact 16px radius; dialog 26px inset mask and 42px min width. Preserve larger hit areas as separate host policy. Keep the `html[data-sesl-redesign]` / `useSesl()` gating and unrelated legacy behaviour.
2. **Fix switch drawing and disabled states:**20px positioning viewport with 16px centred fill;12px travel; no permanent ring for this modern vector path;27px hotspot halo;300ms position,200ms shrink with separate easing; explicit disabled tracks and dark 858585 thumb. Keep semantic input and cancellation/RTL.
3. **Separate recoil overlay from view scale:**100ms linear press and 350ms `.17,.17,.67,1` overlay release; .96 scale release retains `.22,.25,0,1`; add hover.6/focus.8 and 3px inner focus stroke. Audit both `.ui-*` and `.blog-button` compatibility selectors.
4. **Replace radio drawing with the 32px vector viewport:**19.5/20px rings,1.5/2px strokes,10px dot, correct normal palette and 283ms outer recoil /299ms full radio transition. Add circular checkbox only for concrete uses.
5. **Choose chip families explicitly:**32px visual/48px touch,14px type, no unconditional 1px outline; distinguish Choice/Entry/Action and close action. Move 450ms animation to insertion/removal/reflow/expansion. Preserve labels, focus and selected semantics.
6. **Add show-button-shapes preference:**persistent affordance for flat/icon/dialog actions with separate disabled colours. Treat firmware reflector output as a runtime-validation item.
7. **Add specific appbar/capsule contracts:**12px text/28px appbar action,16px radius,120px multi vs 280px single; DividerButtonLayout 6px padding,52px inner button and constraint-aware outer height,90.5–173.5px widths. Reuse floating surface/rim tokens with their own masks.
8. **Add missing primitives only where required:** Search FAB56px/4dp elevation; go-to-top 40px/24px gap/1500ms idle; range normal/expand/level; standalone spinner; underlined edit-text; badge dot/number/N. Keep Material FAB defaults distinct from SESL search.
9. **Resolve conditional assets before declaring parity:** verify the measured N background and 1dp/2dp EditText underline at runtime; follow actual host theme for Material colours, active platform borderless and show-shapes paths; validate landscape/large-text/RTL/reduced-motion layouts.
10. **Perform visual/runtime acceptance later:** compare fresh native and website states in light/dark, idle/pressed/focus/disabled, switch drag/cancel/flick and chip expansion; verify keyboard/pointer behaviour. Source extraction and a passing build are not visual proof. No application tests were run for this research-only document.

