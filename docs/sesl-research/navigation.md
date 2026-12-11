# SESL9 / One UI 9.5 navigation research

This is a research-only snapshot from 2026-12-11; no application code was changed. It covers bottom navigation in every mode, the `sesl_navigation_bar_*` family, main and sub tabs, the phone `DrawerLayout`, the responsive pane drawer (rail ⇄ drawer), how selection moves, and the surface, blur, rim, colour, state and breakpoint rules for each. Each item is mapped onto the website's existing `--sesl-*` tokens and navigation selectors.

## 0. Top findings (read first)

1. **The floating capsule bottom bar is not a destination switcher in this SESL release.** `sesl_bottom_navigation_floating_*` / `Widget.Design.*.BottomNavigationView.Floating.IconText` supplies only a press recoil and a single text/icon colour with no checked state ([colour selectors][bn-colors-sel]; [floating styles][styles-bn-floating]). Twidget reached the same conclusion independently: “this SESL release supplies only a press ripple for floating navigation items” ([Twidget prototype notes, lines 162–168][tw-proto-nav]). Voice Recorder uses it as a floating **action** bar ([layout line 23][vr-layout-main]).
2. **The native equivalent of the site's mobile `.mobile-nav-tabs` is the floating *main* `TabLayout`** (`seslTabStyle=Main`, `tabMode=sesl_main`). It is a 56dp capsule (max 430dp) with a 4dp inner inset, a full-radius per-tab **selected pill** (`basic_token_state_selected_on_surface`, 10% black / 10% white), a 600-vs-400 weight switch, popup-preset blur and the 9.5 rim ([TabLayout ctor, lines 256–313][tl-ctor]; [main-tab drawables][tl-main-drawables]; [measure, lib/f lines 76–138][tl-measure]).
3. **Selection does not glide.** `TabLayout.onDraw` is empty ([line 1859][tl-ondraw]), so the SESL9 fork draws no sliding underline or indicator. The selected background is a `state_selected` colour inside each tab's own recoil drawable, so it switches instantly. Press feedback is the recoil overlay: 100ms linear in, 350ms `PathInterpolator(.17,.17,.67,1)` out ([SeslRecoilDrawable, lines 30–31, 76–92, 199–239][recoil]). Sub-tab pills appear in place: press scales them 1→.95 over 250ms and release returns .95→1 over 350ms, both `(.22,.25,0,1)` ([SeslTabRoundRectIndicator, lines 32–92][rri]). The site's 520–560ms “glide-stretch” indicator is a site invention.
4. **The responsive drawer interpolates between two elevation “concepts”.** Open is 300dp wide at LG elevation (8dp, 98% fill, r270 blur, rim visible). Closed is a 72dp rail with zero elevation, a transparent fill, no blur and no rim. Elevation follows `PathInterpolator(.03,.86,0,1)`; blur, fill alpha and the rim foreground follow `(.22,.25,0,1)`. Width is driven by a spring (stiffness 361, damping ratio 1.0) ([ya/e lines 50–61][ya-e]; [ab/d lines 23–128][ab-d]; [za/c lines 91–104][zac-anim]). The site's desktop sidebar already has this shape (72px transparent rail ⇄ blurred panel). It differs in width (360 vs 300), inset (16 vs 10), radius (24 vs 22), blur preset, rim, motion and breakpoints.
5. **Breakpoints:** below 600dp is PHONE (modal `DrawerLayout`, 60% black scrim); 600–959dp is FOLD (responsive pane, rail closed by default); 960dp and up is TABLET (drawer open by default) ([DisplayManager lines 346–351][vr-breakpoints]; [bools w960dp][bool-w960]). Bottom-nav width becomes 75% at 590dp and up ([v9/c lines 130–135][bn-menu-measure]). “Small screen” means a cover display (w<401 **and** h<442) ([jn/a lines 103–106][small-screen]); it is **not** a general phone breakpoint.

## Scope, sources and conventions

Primary authority is the Voice Recorder **21.5.95.41** decompile (AppCompat 2.0.25-sesl9 and Material 2.0.27-sesl9; `ResponsiveDrawerLayout.getVersion()` returns `[sesl9-material:2.0.27]`, [line 117][rdl]). Resources come from `voice-res95/res`, the Java from `src/voice95/sources`. Gallery 9.5 and the “fast” APK carry the same `SeslTabRoundRectIndicator` interpolator ([gallery line 29][gallery-rri], [fast line 35][fast-rri]). Twidget is used as a field-tested consumer, not as an authority. The Desktop `webroot` imitation is **not evidence**: its sub-page slide is `0.35s cubic-bezier(.19,1,.22,1)` ([style.css line 89][webroot]), which matches no SESL curve found here. I did not use the locked phone, a browser, or `Development/One UI Web`. No Java runtime was available, so the pinned `material-pinned.jar` classes (`ResponsivePanePresetConfigs`, `ResponsivePanePolicy`) were only listed, not disassembled.

Notation: dp maps to CSS px, sp maps to CSS px while still respecting zoom and user text size, and Android `#AARRGGBB` is converted to CSS `#RRGGBBAA`. **Inference** marks anything not read directly from code or resources.

Shared resolved tokens ([colors.xml lines 153–166, 204–206, 228–251, 273–377][tokens]):

| Token | Light | Dark |
| --- | --- | --- |
| `sys_surface` | `#FCFCFF` (gray_01) | `#17171A` (gray_95) |
| `sys_surface_bright` (= `sesl_menu_popup_background_color`) | `#FCFCFF` | `#252528` |
| `sys_surface_brightest` | `#FCFCFF` | `#3A3A3D` |
| `sys_background` | `#F3F3F5` | `#010102` |
| `on_surface_container_highest` (= primary text) | `#010102` | `#FCFCFF` |
| `on_surface_container_high` | `#252528` | `#E9E9EC` |
| `on_surface_container` | `#4D4D52` | `#CCCCCE` |
| `on_surface_container_low` | `#636368` | `#B7B7BB` |
| `on_surface_container_lowest` | `#848487` | `#A3A3A7` |
| `state_selected_on_surface` | `#0000001A` | `#FFFFFF1A` |
| `state_pressed_on_surface` (= `sesl_ripple_color_*`) | `#0000001A` | `#FFFFFF33` |
| `sys_primary_high` (= `sesl_blue_dark_color`) | `#2E65D4` | `#598FFF` |
| `sesl_badge_background_color` / text | `#E65B17` / white | same |

All of these already exist in [sesl-tokens.css][site-tokens] (`--sesl-sys-*`, `--sesl-state-*`, `--sesl-text*`).

---

## 1. Bottom navigation (`BottomNavigationView`, SESL fork)

### 1.1 Mode matrix

The `seslViewType` enum is IconLabel=1, IconOnly=2, labelOnly=3 ([attrs lines 2126–2130][attrs-viewtype]). `BottomNavigationView.j()` picks a layout strategy from the view type and whether `seslMenuViewWrapContent` (floating) is set ([BottomNavigationView lines 182–201][bnv]):

| View type | Docked strategy | Floating strategy | Height | Bar side padding | Item layout |
| --- | --- | --- | --- | --- | --- |
| Icon+label | `ja.c(0)` | `ja.a` | docked **60dp** (`icon_mode_height`); floating **56dp** | docked 5dp, or 2dp when 5 items; floating 8dp (`navigation_bar_floating_icon_text_mode_inner_padding_horizontal`), 10dp at 5 items | [`sesl_bottom_navigation_item.xml`][bn-item]: 24dp icon over a single-line label, label bottom padding 1dp |
| Icon only | `ja.c(1)` | `ja.b` | **56dp** (`icon_only_mode_height`) | floating inner padding 8dp | [`…_icon_only.xml`][bn-item-icon]: **48×48dp** icon cell (`item_icon_only_size`), label gone |
| Label only (text) | `ja.c(2)` | n/a | **72dp** (`text_mode_height`) | **24dp** (`text_mode_padding_horizontal`) | [`…_text.xml`][bn-item-text]: label with 4dp top/bottom padding, icon gone |

Sources: [ja/a.java][ja-a], [ja/b.java][ja-b], [ja/c.java][ja-c], [ja/d.java][ja-d]; [dimens lines 2201–2243][dimens-bn].

### 1.2 Exact dimensions ([dimens.xml lines 2201–2243][dimens-bn])

| Resource | Value | Meaning / use |
| --- | --- | --- |
| `sesl_bottom_navigation_floating_height` | 56dp | floating capsule height (both floating strategies) |
| `sesl_bottom_navigation_floating_max_width` | **430dp** | capsule clamps to `min(430dp, available) − padding` ([v9/c line 270][bn-menu-maxw]) |
| `sesl_bottom_navigation_floating_padding_horizontal` | 4dp | per-item horizontal padding inside the capsule; also the inset on the press mask |
| `…_floating_padding_horizontal_icon_text_count_5` | 2dp | per-item padding when 5 icon+label items |
| `…_floating_icon_text_selected_side_padding` / `…_icon_only_selected_side_padding` | 8dp / 8dp | press-background overhang beyond the item (`setSelectedSidePadding`, [ia/d lines 655–664, 1183–1188][bn-item-view]) |
| `…_floating_icon_text_mode_text_size` | **10sp** | floating label size |
| `…_icon_mode_text_size` | 12sp | docked icon+label |
| `…_text_mode_text_size` | 18sp, weight 600 | label-only mode ([styles 3957–3962][styles-bn-ta]) |
| `…_icon_size` | 24dp | all icons |
| `…_icon_only_mode_background_radius` | `@sesl_figma_floating_component_background_radius` = **999dp** | capsule and press-mask radius |
| `…_icon_only_mode_background_vertical_inset` | 4dp | press mask inset top and bottom (so a 48dp-tall pill in a 56dp capsule) |
| `sesl_navigation_bar_floating_icon_text_min_width_count_{1,2,over_3}` | 120 / 86 / **64dp** | icon+label item minimum width by visible item count |
| `sesl_navigation_bar_floating_icon_only_min_width_count_{1,2,over_3}` | 104 / 62 / **48dp** | icon-only item minimum width |
| `sesl_navigation_bar_floating_small_screen_min_width` | 48dp | cover-screen item minimum |
| `sesl_bottom_navigation_small_screen_outer_padding_single` / `_multi` | **12dp** (one item) / **4dp** (2+) | bar padding in cover-screen mode ([ja/a line 56][ja-a]) |
| `sesl_bottom_navigation_item_min_width` / `_max_width` | 56 / 96dp | docked item clamp |
| `…_active_item_min_width` / `_max_width` | 96 / 810dp | shifting-label mode (selected item widened) |
| `…_width_proportion` | 1.0; **0.75** in `values-w589dp-h411dp` ([file][bn-w589]) | menu width fraction; also recomputed live as `<590dp ? 1 : .75` ([v9/c lines 130–135][bn-menu-measure]) |
| `…_disabled_color_alpha` | **0.4** | disabled icon/label |
| `…_dot_badge_size` / `N_badge_top_margin` / `N_badge_start_margin` | 6dp / 6dp / 3dp | badge placement |
| `sesl_navigation_bar_num_badge_size` | 9sp | numeric badge text in the bar (font scale clamped at 1.2, [ia/l lines 902–906][bn-badge]) |
| `…_floating_overflow_menu_top_margin` | 5dp | overflow popup vertical offset ([appcompat/widget/i lines 94–108][bn-overflow-popup]) |
| `…_floating_elevation` | `@sesl_figma_elevation_md` = **4dp** | capsule elevation |
| `…_elevation` / `…_shadow_height` | 0 / 0 | docked bar is flat |
| `…_show_button_shapes_*` | inset 2dp vertical, 11dp horizontal, radius 3dp | accessibility “button shapes” label backgrounds ([ia/l lines 238–270][bn-show-shapes]) |

**Floating measure algorithm** ([v9/c lines 196–302][bn-menu-measure]). Each item gets `padding = strategy.g()` and `minWidth = 2·padding + countMin`. Once measured, if `largestItem × count ≤ min(430dp, width) − padding`, **all items take the widest item's width** (equal-width capsule that wraps its content). Otherwise the available width is divided evenly. The bar is laid out with `clipChildren=false` so press backgrounds can overhang ([lines 337–360][bn-menu-measure]).

### 1.3 Colours ([colors.xml lines 1000–1019][colors-bn]; selectors [bn-colors-sel])

| Role | Resource | Light | Dark |
| --- | --- | --- | --- |
| Docked background | `sesl_bottom_navigation_background_*` → `sys_background` | `#F3F3F5` | `#010102` |
| Docked icon | `…_icon_*` → `on_surface_container` | `#4D4D52` | `#CCCCCE` |
| Docked label | `…_text_*` → `on_surface_container_low` | `#636368` | `#B7B7BB` |
| Label-only text | `…_text_text_*` → `sesl_text1` | `#010102` | `#FCFCFF` |
| Disabled text (literal) | `…_text_disable_*` | `#01010266` | `#FAFAFF66` |
| **Floating capsule fill** | `…_floating_background_*` → `sesl_menu_popup_background_color` = **surface_bright** at alpha **.96** (`sesl_figma_non_blur_bg_alpha_md`) | `#FCFCFF` ×.96 | **`#252528`** ×.96 |
| **Floating icon and label** | `…_floating_icon_text_*` → primary text, **disabled at .4**, **no checked state** | `#010102` | `#FCFCFF` |
| Blur tint | `…_background_blur_*` | transparent | `#FFFFFF1A` |
| Shadow colour | `…_shadow_color` | `#00000014` | same |
| Press (recoil) | `sesl_ripple_color_*` | `#0000001A` | `#FFFFFF33` |

The floating capsule (`sesl_bottom_navigation_floating_background_*`) is a `SeslShapeDrawable` with 999dp corners and the `.96` selector fill ([drawables][bn-floating-bg]). The floating style itself sets a transparent background, elevation 0 and `seslBottomBarApplyBlur=false` ([styles lines 4888–4900, 4941–4952][styles-bn-floating]); apps opt into the capsule fill and blur. Twidget, for example, sets the drawable, `seslBottomBarApplyBlur=true` and a 6dp elevation, with app tints `#F6F6F6` / `#222222` ([floating_navigation.xml][tw-floating-nav]). Those are Twidget choices, not library defaults.

### 1.4 States and behaviour

- **Press (floating):** the item background is `SeslRecoilDrawable` over `sesl_bottom_navigation_ripple_mask_icon`: a 999dp-radius pill inset 4dp horizontally and 4dp vertically ([mask][bn-mask]). The recoil overlay alpha is 1.0 when pressed, **0.6 when hovered**, **0.8 when focused**; it fades in over 100ms linear and fades out over 350ms with `PathInterpolator(.17,.17,.67,1)` ([SeslRecoilDrawable lines 76–92, 199–239][recoil]). Items also carry `itemStateListAnimator = sesl_recoil_button_selector` (inherited from `Widget.V29.Design.BottomNavigationView`, [styles 5686–5688][styles-v29]): **scale .96** over 100ms (linear `sesl_recoil_pressed`), back to 1 over 350ms `(.22,.25,0,1)` ([animator][recoil-anim]; integers 117–119).
- **Press (docked):** a recoil mask with 12dp radius and 4dp vertical inset ([`sesl_bottom_navigation_ripple_mask`][bn-mask-docked]). Text mode uses a 26dp-radius mask, also inset 4dp.
- **Selection:** the item gets `state_checked` ([ia/d lines 645–653][bn-item-view]). In docked labelled/auto modes the label scales and swaps per Material, and the active indicator is `@null` ([styles 5692–5713][styles-v7]). With `itemHorizontalTranslationEnabled` and unlabeled mode, the selected item is widened up to 96–810dp. The docked label selector has no checked colour, so docked selection is mostly the label size change plus app-chosen icon variants (**inference**). The floating style has no checked visual at all.
- **Material active-indicator animation** (`motionDurationLong2` / `motionEasingEmphasizedInterpolator`, [ia/d lines 884–893][bn-item-anim]) only runs when an active-indicator drawable exists; SESL styles null it. **Do not port** this as SESL motion.
- **Overflow:** maximum **5** visible items ([BottomNavigationView lines 146–147][bnv]). Hidden or extra items collapse into a synthetic `bottom_overflow` item using `sesl_ic_menu_overflow_dark` with tooltip “More” (no tooltip in icon+label mode) and an overflow content description ([ia/l lines 530–600][bn-overflow]). Its popup sits 5dp from the bar and is offset 10dp horizontally when floating (`sesl_menu_popup_offset_horizontal`).
- **Badges** ([ia/l lines 893–960][bn-badge]; [badge layouts][bn-badge-layout]): the dot is 6dp `#E65B17`; the numeric “N” badge uses the `sesl_tab_n_badge` nine-patch. In icon modes the dot centre sits at icon-size/2 from the start of the label column, at the top. In text mode it sits to the right of the label and is vertically centred, with the N badge offset 6dp up and 3dp in, clamped inside the item.
- **Font scale:** labels clamp at fontScale **1.3** ([ia/d line 455][bn-item-view]); badges at 1.2.
- **Cover screen** (w<401 and h<442): labels are forced hidden (`labelVisibilityMode=2`), outer padding becomes 12 or 4dp, the press mask loses its horizontal inset, and the selected side padding becomes 0 ([BottomNavigationView lines 84–111, 218–285][bnv]).
- **Blur:** when `seslBottomBarApplyBlur` is set, blur modes are canvas (0) or window (2), default 2, using **preset `l.c.e/f` = radius 240**. Light is `(240,.4,20,15,235,173.1,249.6)`, dark `(240,.4,−15,0,235,31.2,112.8)` ([lines 156–180][bnv]; [l/c lines 21–25][blur-presets]). This is the same preset as the existing `--sesl-blur-popup`.
- **Rim:** `seslBottomBarApplyStrokeBackground` attaches the 9.5 decorative inner stroke, `r1.a.b(view, ctx, radius=999dp, isLight)` ([ctor lines 61–63][bnv]; [r1/a lines 874–906][rim]). It is 1dp white, `#FFFFFFB3` light / `#FFFFFF1A` dark, fading to transparent at stop .75, angle 270°, and suppressed under Samsung theme packages.

### 1.5 Web adaptation

The site has no floating action bar that should use this component. Keep these values for **future floating action bars** only (for example a selection-mode bar on blog/settings pages), via a new `.ui-floating-bar` in [ui.css][site-ui]:

```css
:root {
  --sesl-floating-bar-height: 56px;          /* sesl_bottom_navigation_floating_height */
  --sesl-floating-bar-max-width: 430px;      /* …_floating_max_width */
  --sesl-floating-bar-item-padding: 4px;     /* …_floating_padding_horizontal */
  --sesl-floating-bar-inner-padding: 8px;    /* navigation_bar_floating_*_inner_padding_horizontal */
  --sesl-floating-bar-item-min: 64px;        /* icon+text, ≥3 items (86 / 120 for 2 / 1) */
  --sesl-floating-bar-icon-only-min: 48px;   /* (62 / 104 for 2 / 1) */
  --sesl-floating-bar-label: 400 var(--sesl-font-size-5xs)/1.2 var(--sesl-font-family);
  --sesl-floating-bar-fill: var(--sesl-sys-surface-bright);  /* NOT brightest */
}
```

Reuse `--sesl-elevation-md`, `--sesl-blur-popup`, `--sesl-rim-color`, `--sesl-disabled-alpha`, `--sesl-recoil-button`, `--sesl-duration-recoil-press/release` and `--sesl-ease-standard`. Add `--sesl-ease-recoil-fade: cubic-bezier(.17,.17,.67,1)` for the overlay fade-out, because `SeslRecoilDrawable` uses that curve rather than `--sesl-ease-standard`.

---

## 2. `sesl_navigation_bar_*` (NavigationBarView / rail family)

This family is mostly a parallel copy of the bottom dimensions, consumed by the floating strategies (minimum widths, inner padding) and by `TextAppearance.Design.Widget.NavigationRailView` ([styles 3965–3984][styles-rail-ta]). Values from [dimens lines 2561–2603][dimens-nb] and [colors lines 1237–1247][colors-nb]:

- Height 48dp (also in pinned appcompat); icon mode 60dp with 4dp inner vertical padding; text mode **56dp** with **18dp** padding and 18sp **bold** labels; icon mode 12sp regular.
- Icon 24dp with a **5dp inset** (bottom nav uses 0); item 56–96dp; label padding 6dp horizontal, 4dp vertical, 1dp bottom; margin 8dp; disabled .4; elevation 0.
- Colours: background `sesl_gray_L2` **`#F6F6F8`** / `sesl_gray_D1` **`#010102`**; icon `text3` `#4D4D52` / `#CCCCCE`; label `text4` light `#636368` / `text5` dark `#A3A3A7`; text-mode label `primary_high` `#2E65D4` / `#598FFF`; disabled `#376FDE66` / `#598FFF66`; ripple light `#00000008`.

**Assessment:** this is the legacy rail/bar palette (blue text-mode selection, grey bar). Voice Recorder's actual rail is app-built (see §5.4), not `NavigationRailView`. Do not adopt the blue selected label for the site; One UI 9 floating navigation uses neutral selected pills. Confidence that `NavigationRailView` is unused in 9.5 first-party UI is **medium** (it was absent from the inspected layouts).

---

## 3. Tabs (`TabLayout`, SESL fork)

### 3.1 Styles and modes

`seslTabStyle` is Main=1, Sub=2, Custom=3 ([attrs 2108–2112][attrs-tabstyle]). `tabMode` adds `sesl_fixed_auto=11`, `sesl_weight_auto=12` and `sesl_main=13`; code also handles **14** (scrollable floating main, not in the XML enum) ([attrs 2385–2392][attrs-tabmode]; [TabLayout `v()` lines 1714–1717][tl-v]). The defaults are `tabMode=fixed`, `tabGravity=fill`, `seslTabApplyBlur=false` ([styles 4988–4996][styles-tl]); the base text appearance is `TextAppearance.Design.Tab` (**15sp, weight 600**, colour `sesl_tablayout_text_color`), and the indicator animation duration is **300ms, linear mode** ([Base.V7 styles 2153–2183][styles-tl-base]; integers line 13).

### 3.2 Main tabs (floating capsule): the mobile bar's native counterpart

| Aspect | Native value | Evidence |
| --- | --- | --- |
| Container background | `sesl_tablayout_maintab_background_*`: 999dp corners, `surface_brightest` × **.96** → light `#FCFCFF`, dark **`#3A3A3D`** | [drawables/colours][tl-main-drawables]; colors 1406–1410 |
| Blur | Only when Main **and** mode 13/14 **and** `seslTabApplyBlur`: preset **240** (= popup) with radius `sesl_tablayout_item_radius` = 999dp. Blur tint `sesl_tablayout_main_background_blur` is transparent | [TabLayout lines 999–1023][tl-blur]; colors 1406 |
| Rim | `seslTabApplyStrokeBackground` → shared 9.5 rim at 999dp | [ctor lines 273–275][tl-ctor] |
| Elevation | `sesl_tablayout_floating_navigation_elevation` = md **4dp** | dimens 2807 |
| Default height | **56** (`getDefaultHeight()`) | [lines 434–440][tl-height] |
| Inner padding | `sesl_tablayout_maintab_inner_padding` **4dp** on all sides (cover screen: 4dp ends via `small_screen_edge_padding`) | [lines 1110–1125][tl-padding] |
| ⇒ selected pill | 56 − 2×4 = **48dp tall**, full radius (**inference** from padding plus height) | n/a |
| Max container width | `sesl_tablayout_maintab_container_max_width` **430dp** | [lib/f line 121][tl-measure] |
| Tab widths (mode 13) | Minimum by count: 1 → **104dp**, 2 → **62dp**, ≥3 → **48dp** (cover: 48dp). Every tab is measured **in the bold (600) face**, then all take the **widest** width. If that overflows `min(430dp, width)`, it switches to fill (`Q=0`) | [lib/f lines 76–138][tl-measure] |
| Icon+text label | `TextAppearance.Design.Tab.IconText` **10sp** (600 base); icon 24dp; 1dp icon→label gap; title bottom padding 2dp | [styles 3917–3922][styles-tab-ta]; [main tab layout][tl-main-layout] |
| Text-only label | 15sp; **selected 600 / unselected 400** (`Typeface.create("sec", 600 / 400)`) | [ctor lines 308–310][tl-ctor]; [lib/k lines 712–742, 855–862][tl-tabview] |
| Text colour | Selected `on_surface_container_highest` `#010102` / `#FCFCFF`; unselected `on_surface_container_high` `#252528` / `#E9E9EC`; disabled `#8C8C9166` / `#99999E66` | colors 1438–1447; [styles 5726–5730][styles-tl-light] |
| Selected pill | `sesl_tablayout_maintab_item_background_*`: 999dp corners, `state_selected` → `state_selected_on_surface` **`#0000001A`** / **`#FFFFFF1A`**, otherwise transparent | [tl-main-drawables] |
| Pill overhang | Background bounds extend by `seslTabSelectedSideMargin` beyond the tab (8dp resources exist for icon-only and icon-text) | [lib/k lines 344–355][tl-tabview]; dimens 2825–2828 |
| Press | `sesl_tabview_maintab_ripple_background_*`: `SeslRecoilDrawable` (`#0000001A` / `#FFFFFF33`) layered with the selected pill, 999dp mask; plus a `main_tab_touch_background` at 26dp radius and initial alpha 0 | [drawables][tl-main-drawables]; [lib/k lines 805–822][tl-tabview] |
| Badges | Dot 6dp at (−1.5, +1.5)dp from the icon; N badge 17dp high, min width 17dp, 11sp, at (−7, −4)dp | dimens 2794–2798, 2814–2824 |
| Font scale | Clamp 1.3 when sizes are in sp | [lines 417–423][tl-ctor] |
| Theme packages | Override background and pill (`*_for_theme`; selected alpha .1, unselected text .7) | dimens 2811–2812 |
| Scrollable (14) | Edge fade masks of `seslTabCustomHorizontalFadingEdgeLength` (resource `sesl_tablayout_floating_toolbar_fading_edge_length` = **52dp**) drawn with DST_OUT gradients only on scrollable sides | [lines 815–846][tl-fade] |

**Selection movement:** none. The indicator drawable path is unused (`onDraw` is empty, [line 1859][tl-ondraw]). The pill is part of each tab's background and changes with `setSelected`. Selection still smooth-scrolls a scrollable strip to centre the tab over `tabIndicatorAnimationDuration` **300ms** with `motionEasingEmphasizedInterpolator` ([lines 1084–1100, 1696–1705][tl-scroll]). That curve was not resolved from the theme (**unknown**; Material's emphasized fallback `p9.a.b`).

### 3.3 Sub tabs (rounded-rect “chip” indicator)

| Aspect | Value |
| --- | --- |
| Indicator | `SeslTabRoundRectIndicator` filling the tab, background `sesl_tablayout_subtab_indicator_shape_*`: radius **20dp**, fill `sesl_gray_L6` = **`#E4E4E7`** / `sesl_gray_D4` = **`#2D2D30`** ([drawables][tl-sub-drawables]; colors 1425–1426) |
| Heights | Indicator **40dp** (`subtab_indicator_height`); 50dp with sub-text (radius **25dp**) (dimens 2838–2843) |
| Side space | **12dp** each side of the label (`subtab_side_space`, [lib/k line 524][tl-tabview]); label padding 3dp |
| Text | 15sp; selected 600 / unselected 400; selected `on_surface_container_highest`, default **`on_surface_container_lowest`** `#848487` / `#A3A3A7`, disabled `#8C8C9166` / `#99999E66` ([selectors][tl-sub-colors]) |
| Sub-text | 10sp regular; selected `primary_high` `#2E65D4` / `#598FFF` |
| Two-line | 12sp (`sesl_tab_text_size_2line`); the tab TextView allows 2 lines ([layout][tl-text-layout]) |
| Keyboard focus | Focus ring drawn only when focused and not in touch mode ([lib/k line 358][tl-tabview]); the ripple for focus is 0.8 × ripple alpha ([line 375–376][tl-tabview]) |
| Press | Scale **1→.95, 250ms, `(.22,.25,0,1)`**, plus alpha 0→1 over 100ms linear if unselected; release **.95→1, 350ms, `(.22,.25,0,1)`** ([rri lines 53–84][rri]) |
| Select / deselect | Selected: alpha 1 immediately (`e()`); deselected: alpha 0 immediately (`a()`) ([lines 41–51, 86–92][rri]) |

### 3.4 Fixed vs scrollable and the over-screen rule

- `sesl_fixed_auto` (11) and `sesl_weight_auto` (12): each tab measures unbounded, plus `sesl_tab_min_side_space` **10dp × 2**. If the sum exceeds the width, tabs keep their natural widths (scroll); otherwise they share the width ([lib/f lines 202–230][tl-measure]).
- **Over-screen:** if the TabLayout is wider than **`sesl_tablayout_over_screen_width_dp` = 480dp**, the content width is capped at **75%** of it (`over_screen_max_width_rate`) ([lines 1442–1450][tl-over]).
- Scrollable minimum tab width resource is 72dp (`sesl_tab_scrollable_min_width`, read but unused in `ctor` line 382); `sesl_tab_max_width` is 0 (unbounded).

### 3.5 Web adaptation (tabs)

New tokens (in [sesl-tokens.css][site-tokens], under the existing dimension block):

```css
:root {
  --sesl-main-tab-height: 56px;            /* TabLayout.getDefaultHeight */
  --sesl-main-tab-inset: 4px;              /* sesl_tablayout_maintab_inner_padding */
  --sesl-main-tab-max-width: 430px;        /* sesl_tablayout_maintab_container_max_width */
  --sesl-main-tab-min-1: 104px;            /* …_floating_icon_only_min_width_count_1 */
  --sesl-main-tab-min-2: 62px;             /* …_count_2 */
  --sesl-main-tab-min-n: 48px;             /* …_count_over_3 */
  --sesl-main-tab-fill: var(--sesl-sys-surface-brightest);
  --sesl-main-tab-selected: var(--sesl-state-selected-on-surface);
  --sesl-main-tab-label: var(--sesl-font-size-5xs);   /* 10sp icon+text */
  --sesl-tab-weight-selected: 600;
  --sesl-tab-weight-unselected: 400;
  --sesl-sub-tab-indicator-height: 40px;
  --sesl-sub-tab-indicator-radius: 20px;
  --sesl-sub-tab-indicator: #e4e4e7;       /* sesl_gray_L6; dark #2d2d30 (sesl_gray_D4) */
  --sesl-sub-tab-side-space: 12px;
  --sesl-tab-over-screen: 480px;           /* sesl_tablayout_over_screen_width_dp */
  --sesl-tab-fade-edge: 52px;
  --sesl-ease-recoil-fade: cubic-bezier(.17, .17, .67, 1);
}
```

Site use: **`.mobile-nav-tabs`** should follow §3.2 (see §6). There is no existing sub-tab UI on the site; the theme selector or settings segmented controls are candidates (`ThemeChoices.tsx`, `app/components/ui/`), but that choice is out of scope. Keep links as `<nav>` with `<a aria-current="page">`, not `role="tablist"`: these are route destinations, and native `Button` class semantics do not transfer to the web.

---

## 4. Phone navigation drawer (`androidx.drawerlayout`, SESL fork, below 600dp)

| Aspect | Native value | Evidence |
| --- | --- | --- |
| Scrim | `0x99000000` (**60% black**) × slide offset, drawn over content outside the drawer | [DrawerLayout lines 114, 438–449][dl] |
| Elevation | `sesl_drawer_elevation` **6dp** | [line 167][dl]; dimens 2388 |
| Minimum edge gap | 56dp (drawer max width = parent − 56dp) | [line 127][dl] |
| Fling threshold | 400dp/s | [line 128][dl] |
| Predictive back | Translate **90dp** (`sesl_drawer_predictive_back_translation_x`) | [line 170][dl]; dimens 2389 |
| Panel (Voice Recorder app) | Inset start **10dp**, radius **22dp**, fill `navigation_drawer_background` **`#FCFCFFF5`** / **`#252528F5`** (96% surface_bright) | [phone bg][vr-drawer-phone] |
| Library floating-panel resources (no consumer found) | `sesl_drawer_view_floating_corner_radius` **22dp**, `…_start_inset` **10dp**, `…_background_color` → `sys_surface` `#FCFCFF` / `#17171A` | dimens 2390–2391; colors 1108 |
| Twidget field note | 8dp start offset (DrawerLayout ignores start margins), 8dp top/bottom gap outside system bars, rim stays on for the full slide, canvas blur needs the drawer as a direct child | [backport doc lines 28–39][tw-backport] |

Settle duration and curve come from `ViewDragHelper` (stock behaviour: duration scales with distance, up to 600ms, using its quintic interpolator; **not re-verified in this fork**). The scrim colour can be overridden with `setScrimColor` ([line 1167][dl]); Voice Recorder's own override was **not traced**.

Web adaptation: **only if** the site ever replaces the mobile bottom bar with a drawer, which is not recommended (§6). Use `--sesl-state-scrim-drawer: #00000099` (new; this is not the existing `--sesl-state-scrim-default`, which is `#0000002E` light / `#000000B2` dark), a panel `inset-inline-start: 10px`, radius `--sesl-radius-lg` (22px), fill `color-mix(in srgb, var(--sesl-sys-surface-bright) 96%, transparent)`, the rim, and elevation 6px between `--sesl-elevation-md` and `-lg`.

---

## 5. Responsive pane drawer (rail ⇄ drawer, 600dp and up)

### 5.1 Structure

[`activity_main_responsive.xml`][vr-layout-main] lines 5–38: a `ResponsivePaneLayout` (ConstraintLayout) holds the full-width content (`start→parent`, `end→parent`) and a `ResponsiveDrawerLayout` with **`layout_marginStart=10dp`**, `paddingEnd=14dp`, `elevation=20dp` (XML; overwritten at runtime by the concept), and background `navigation_drawer_responsive_layout_bg`: radius **22dp**, solid `navigation_drawer_tablet_background` **`#FCFCFF`** / **`#010102`** ([drawable][vr-drawer-tablet]). The drawer **overlays** content: it is constrained start/top/bottom to the parent, and its width alone animates ([za/c lines 535–565][zac-constraints]). How the app keeps content clear of the 72dp rail is app code (`NavigationDrawerResponsive.updateSlideableViewWidth`; **not traced**, inference).

When the drawer is open and not animating, **keyboard focus is confined to it** (`addFocusables`) and a back callback closes it ([ResponsivePaneLayout lines 55–68, 124–126, 158–176][rpl]).

### 5.2 Widths, states and breakpoints

| | Value | Evidence |
| --- | --- | --- |
| Open width | `sesl_responsive_pane_navigation_drawer_width` **300dp** | dimens 2684; [ya/e line 57][ya-e] |
| Closed (rail) width | `…_width_closed` **72dp** | dimens 2685; [ya/e line 59][ya-e] |
| Default state | Closed; **open at w≥960dp** | [bools line 16][bool-default]; [values-w960dp][bool-w960]; [za/c lines 529–533][zac-default] |
| App breakpoints | PHONE <600 → modal DrawerLayout; FOLD 600–959; TABLET ≥960 (Fold devices are always FOLD) | [DisplayManager 346–351][vr-breakpoints]; [NavigationController 82][vr-navcontroller] |
| Voice Recorder landscape drawer width | 310dp (`navigation_drawer_width_landscape`, app) | dimens 1712 |

### 5.3 Elevation concept (what changes between rail and drawer)

The `ResponsivePaneElevationConcept` ([ab/d lines 23–128][ab-d]) uses an open fraction `f ∈ [0,1]`:

| Property | Closed (f=0) | Open (f=1) | Curve over f |
| --- | --- | --- | --- |
| Elevation | 0 (`sesl_figma_elevation_zero`) | **8dp** (`elevation_lg`) | **`PathInterpolator(.03,.86,0,1)`** |
| Blur preset | ELEVATION_ZERO `(0,…)`, i.e. off | ELEVATION_LG **r270**: light `(270,.35,25,15,235,204.9,250.8)`, dark `(270,.35,−15,0,235,35.8,91.9)` | `(.22,.25,0,1)`, curve-parameter interpolation ([n.a][ab-d]) |
| Non-blur fill alpha | **0** (transparent rail) | **.98** (`non_blur_bg_alpha_lg`) | `(.22,.25,0,1)` |
| Rim (foreground `SeslStrokeDrawable`) alpha | 0 | 1 | `(.22,.25,0,1)` |

Sources: [ka/a lines 31–33][ka-a]; [ka/b][ka-b]; [l/c lines 27–29][blur-presets]; [ResponsiveDrawerLayout lines 126–162, 186–221][rdl]. When blur is active the fill alpha is reset to 255 and the blur tint carries the surface. The drawer's own fallback radius is `sesl_divider_button_layout_background_radius` = 999dp, but a GradientDrawable radius such as Voice Recorder's 22dp wins.

Twidget reproduces exactly this (“foreground fade with `PathInterpolator(.22, .25, 0, 1)` … leaving the collapsed rail transparent. Only the decorative rim fades”) ([backport doc lines 28–35][tw-backport]).

### 5.4 Motion and drag

- **Open/close:** width springs to the target with a `p4.k` spring of **damping ratio 1.0 and stiffness 361** (an initial `b(1500)` is replaced on the same object) ([za/c lines 91–104][zac-anim]; spring parameter meaning per [search research §5][search-doc]). For a critically damped spring ω₀ = √361 = 19 rad/s, so it reaches 95% in ≈250ms and 99% in ≈350ms (**derived**). The open fraction drives §5.3 every frame.
- **Drag resize:** the drawer follows the finger between 72 and 300dp; past 300dp it rubber-bands at **×0.02** ([za/c lines 385–413][zac-drag]). On release, a width below the midpoint (72 + 114 = **186dp**) closes and anything else opens. If released wider than 300dp, it springs back with **damping .8, stiffness 255** (≈1.5% overshoot, ≈310ms settle; **derived**) ([lines 443–509][zac-drag]).
- **Rail items (app):** a 72dp-wide column with a **44×40dp** item container, 6dp vertical margins, a 24dp icon with 10dp side margins, and optional 24×1.5dp dividers at 10dp start ([rail item layout][vr-rail-item]).
- **Drawer rows (app):** **40dp** high, 6dp vertical margin, `SeslRecoilDrawable` with **8dp** corners, activated fill `navigation_drawer_listrow_selection_state_bg_color` **`#0000001A`** / **`#FFFFFF1A`**, title **17sp regular**, count 13sp, a 44dp icon slot, and a 17dp badge at the top-end 4dp ([row layout][vr-drawer-item]; [row background][vr-drawer-item-bg]). Activation is a state swap (instant), not a moving indicator.

### 5.5 Web adaptation (desktop sidebar)

New tokens:

```css
:root {
  --sesl-drawer-width: 300px;              /* sesl_responsive_pane_navigation_drawer_width */
  --sesl-rail-width: 72px;                 /* …_width_closed */
  --sesl-drawer-inset: 10px;               /* sesl_drawer_view_floating_start_inset / layout_marginStart */
  --sesl-drawer-radius: var(--sesl-radius-lg); /* 22dp: floating corner radius */
  --sesl-drawer-fill: var(--sesl-sys-surface-bright);  /* app uses #fcfcff light; see unknowns for dark */
  --sesl-drawer-fill-alpha: 98%;           /* sesl_figma_non_blur_bg_alpha_lg */
  --sesl-ease-elevation: cubic-bezier(.03, .86, 0, 1);
  /* critically damped spring ω=19 rad/s sampled over 350ms (derived) */
  --sesl-spring-drawer: linear(0, .143 10%, .383 20%, .592 30%, .743 40%, .844 50%, .907 60%, .946 70%, .969 80%, .982 90%, 1);
  --sesl-duration-drawer: 350ms;
  --sesl-drawer-item-height: 40px;
  --sesl-drawer-item-radius: var(--sesl-radius-xs); /* 8dp */
  --sesl-drawer-item-selected: var(--sesl-state-selected-on-surface);
  --sesl-rail-item-width: 44px;
}
```

Reuse `--sesl-blur-dialog` / `--sesl-blur-dialog-tint` for the open drawer: the existing r270 mapping is the same preset as ELEVATION_LG. Reuse `--sesl-elevation-lg` for the 8dp open shadow and `--sesl-rim-color` for the rim. Apply all of these to **`.tab-container.desktop-nav`**, `body.nav-collapsed .tab-container.desktop-nav` and **`.desktop-nav-shadow`** in [shared.css][site-shared-desktop], overriding under `:root[data-sesl-redesign]` in [sesl-skin.css][site-skin].

---

## 6. Gap analysis against the current site

### 6.1 Mobile bar (`.mobile-nav-bar` / `.mobile-nav-tabs`, viewport ≤699px)

Current: [shared.css lines 1762–1990][site-shared-mobile]; SESL override in [sesl-skin.css lines 111–141, 228–241][site-skin]; markup in [NavigationClient.tsx lines 1134–1173][site-navclient-mobile].

| # | Current (SESL on) | Native target (§3.2) | Action |
| --- | --- | --- | --- |
| M1 | Height ≥56px; `--mobile-nav-rail-padding: 4px`; full radius; max 430px | 56 / 4 / 999 / 430 | ✓ matches. Keep |
| M2 | Width `calc(100% − 32px)` (16px gutters); items `grid-auto-columns: 1fr`, so the capsule always spans the gutter-to-gutter width | **Wraps content**: all tabs equal to the widest bold tab, min 48px for 4 items, centred, ≤430px; fill only when overflowing | Change to `display:inline-grid` / `width:auto` centred with `grid-auto-columns: minmax(var(--sesl-main-tab-min-n), max-content)` equalised (an `1fr` track inside a shrink-wrapped grid also works). Measure labels at 600 (wide fallback) to avoid width jumps |
| M3 | Fill `surface-bright` ×96% (dark **`#252528`**) | Main tabs use **surface-brightest** (dark **`#3A3A3D`**) | Use `--sesl-main-tab-fill`. (surface-bright is correct for the bottom *action* bar, but this is a tab bar) |
| M4 | Blur: `--sesl-blur-popup` plus tint in the skin; but **inline `style={{backdropFilter:'blur(24px)'}}`** on `.mobile-nav-tabs` ([line 1141][site-navclient-mobile]) survives when `data-progressive-blur="false"` | Blur off ⇒ 96% opaque fallback with no blur | **Bug:** remove the inline style (or make it conditional); let CSS own the blur. Popup preset r240 is correct |
| M5 | Rim ✓ (`::after` gradient), elevation md ✓ | Same | Keep |
| M6 | Selected pill `--sesl-sys-tone-on-tone-high` (light `#17171A1A`, dark **`#FCFCFF26`**) | `state_selected_on_surface` `#0000001A` / **`#FFFFFF1A`** | Swap to `--sesl-main-tab-selected` (dark currently 50% too strong) |
| M7 | Indicator **glides 560ms `(.4,0,.2,1)` with a stretch keyframe** and direction-aware origin | No glide: instant state switch, recoil press only | Under SESL, disable `.mobile-nav-indicator` motion (`transition:none`, no `--animate` keyframe) **or** retire the moving indicator and paint the pill on `.mobile-nav-tab--active` (already the pre-ready fallback at lines 1905–1910). Recommended: per-tab pill with `transition: background-color 0ms`; keep the legacy glide when SESL is off. This removes the JS route-replay work for SESL (`MOBILE_NAV_TRANSITION_KEY` path, lines 680–760) |
| M8 | Label `600 10px` for **all** tabs | 10sp; **600 selected / 400 unselected** | `.mobile-nav-label {font-weight:400}` plus `.mobile-nav-tab--active .mobile-nav-label {font-weight:600}`. Reserve bold width (M2) |
| M9 | Colours: unselected `--sesl-text3` (`#4D4D52` / `#CCCCCE`), selected `--sesl-text1` | Unselected `on_surface_container_high` (`#252528` / `#E9E9EC`), selected `…_highest` | Unselected → `--sesl-sys-on-surface-container-high` (closer to text2). Hierarchy comes from weight plus pill, not grey |
| M10 | Icon 25px | 24dp; 1dp gap to label; label bottom padding 2dp | `.mobile-nav-tab svg {24px}`, gap 1px (currently 4px) under SESL |
| M11 | Press: none under SESL (hover lift is cancelled; no `:active`) | Recoil overlay on the pill shape, 100ms in / 350ms `(.17,.17,.67,1)` out; hover .6, focus .8 of `#0000001A` / `#FFFFFF33` | Add a `.mobile-nav-tab::before` pill overlay with `opacity` states; `@media (hover:hover)` for hover |
| M12 | Focus ring 2px primary 32% at −6px | Platform focus highlight; recoil focus .8 | Keep a visible ring using `--sesl-sys-primary-high` (existing global rule) inset to the pill radius; acceptable web adaptation |
| M13 | `aria-current` absent on mobile and desktop links | n/a (web) | Add `aria-current="page"` to the selected `MobileNavTab` / `DesktopNavButton` |
| M14 | Show/hide motion `520ms cubic-bezier(.22,1.35,.36,1)` translate (overshoot) | `FloatingBottomLayout` scroll transition (see [app-bar research][appbar-doc]); no overshoot curve found | Out of scope here; flag the overshoot as non-native |
| M15 | Breakpoint 699/700px | Native PHONE <600dp | Optional: move to 600px to match the rail threshold (§6.3); product decision |
| M16 | Badges: none | Dot 6dp `#E65B17` at (−1.5, +1.5) from the icon | Only if the site adds unread markers. New token `--sesl-badge: #e65b17` (`sesl_badge_background_color`); this is orange, distinct from `--sesl-sys-red`, so keep it separate |

### 6.2 Desktop sidebar (`.desktop-nav`, ≥700px)

Current: [shared.css lines 1731–1757, 2083–2235, 2502–2683][site-shared-desktop]; [NavigationClient.tsx lines 1024–1132][site-navclient-desktop]. Collapsed by default (`storedPreference === null ? true`, [line 279][site-navclient-collapse]).

| # | Current | Native target (§5) | Action |
| --- | --- | --- | --- |
| D1 | Collapsed 72px, transparent, no blur, no shadow | Rail 72dp, alpha 0, elevation 0 | ✓ conceptually identical. Keep |
| D2 | Expanded width user-resizable 160–360px, default 360px | 300dp fixed (drag 72↔300, rubber-band past 300) | Under SESL: default `--sesl-drawer-width` 300px. Keeping the resize handle is a site feature (label it); clamp the max to 300 or keep 360 as a deliberate deviation |
| D3 | Inset 16px top/left/bottom; radius `--br-2lg` 24px | Start inset 10dp; radius 22dp | `--sesl-drawer-inset`, `--sesl-drawer-radius` |
| D4 | Fill `rgba(252,252,255,.68)` / `rgba(37,39,43,.68)` + `blur(24px)` | Blur r270 (= `--sesl-blur-dialog`, tint 5% black) or a 98% opaque fallback | Use `--sesl-blur-dialog(-tint)` with fallback `color-mix(… var(--sesl-drawer-fill) 98% …)`. Respect `data-progressive-blur="false"` |
| D5 | Separate `.desktop-nav-shadow` element, opacity fade 180ms | Elevation 0→8dp over f with `(.03,.86,0,1)` | Drive `.desktop-nav-shadow` opacity with the elevation ease (`--sesl-ease-elevation`) and use `--sesl-elevation-lg` |
| D6 | No rim | Rim fades 0→1 with `(.22,.25,0,1)` | Add the rim `::after` to `.tab-container.desktop-nav` (same recipe as the skin) with `opacity` 0 collapsed and 1 expanded |
| D7 | Width transition `0.3s cubic-bezier(.4,0,.2,1)`; labels with staggered delays | Spring ≈350ms (critically damped); fill/blur/rim on `(.22,.25,0,1)` | `transition: width var(--sesl-duration-drawer) var(--sesl-spring-drawer)`; background, filter and rim opacity on `var(--sesl-ease-standard)` over the same duration |
| D8 | Selected indicator pill glides 520ms with scaleY stretch; pill `rgba(255,255,255,.6)` + 1px border, dark `#2E2E30` | Activated row: instant `#0000001A` / `#FFFFFF1A`, 8dp radius, no border; recoil press | Under SESL: no glide, `--sesl-drawer-item-selected` fill, radius 8px, border 0. Retain the legacy look when SESL is off |
| D9 | Items 48px square collapsed; label 16px 600 for all | Rows 40dp; rail cell 44×40; title 17sp regular | Row height 40px, rail cell 44×40 centred in the 72px rail; label `400 17px` (`--sesl-font-size-md`). Selected-row weight is not specified natively (app uses regular), so a 600 selected weight is a site choice |
| D10 | Hover `--navigation-hover` background | Recoil hover .6 × `#0000001A` | Map hover to `color-mix(in srgb, var(--sesl-state-pressed-on-surface) 60%, transparent)` |
| D11 | Content `margin-left: max(8%, 88px)` regardless of state (sidebar overlays content when expanded) | Drawer overlays content | ✓ matches; ensure the 72 + 10 = 82px rail clearance (currently ≥88px ✓) |
| D12 | Expanded drawer is non-modal; focus free; Escape/back not wired | Open drawer confines focus and back closes it (on tablet/fold) | Optional: when expanded below 960px, treat it as overlay (Escape collapses, focus loops); at ≥960 native is open by default and non-blocking (**inference**: focus confinement applies whenever open; on the web, prefer not trapping on wide desktop) |
| D13 | Default collapsed at every width | Closed <960, open ≥960 | Optional: default expanded at ≥960px when no stored preference |
| D14 | Breakpoint 700px | Rail from 600dp | Optional: 600px |

### 6.3 Responsive summary (proposed)

| Viewport | Native | Proposed site behaviour |
| --- | --- | --- |
| <600 | Modal drawer (Voice Recorder) / floating main tabs (tab-based apps) | Keep the **floating main-tab capsule** (bottom); the site has 4 flat destinations, which suits main tabs better than a hamburger drawer |
| 600–959 | Responsive rail closed by default | `.desktop-nav` rail (72px), expandable overlay |
| ≥960 | Drawer open by default (300dp) | `.desktop-nav` defaults open if no stored preference |
| Cover (w<401 and h<442) | Icon-only, 4dp edge padding | Not relevant for web (watch faces aside) |

---

## 7. Confidence and unknowns

- **High:** every dimension, colour, alpha, duration and interpolator in the tables (read from resources or literal code); the mode strategies; the main-tab measure and bold-measure rule; no sliding indicator in this SESL `TabLayout`; the responsive concept curves and spring constants; breakpoints.
- **Medium:**
  - The main tab's 48px pill height (derived from height 56 and inset 4).
  - That `seslTabSelectedSideMargin` is 8dp at runtime (resources exist; the style binding was not traced).
  - The main-tab icon tint: `tabIconTint=@null` in the base style, so icons likely use their own drawables, with One UI swapping filled/outline variants.
  - That the floating `BottomNavigationView` is never used for destinations in 9.5 first-party apps (absence in two APKs plus the Twidget finding).
- **Unknown / not verified:**
  - The emphasized-interpolator curve for strip scroll.
  - The `ViewDragHelper` settle duration in this fork.
  - Voice Recorder's scrim override.
  - How the content gets rail clearance (app code).
  - `ResponsivePanePresetConfigs` (jar not disassembled; no JRE).
  - The coordinated alpha/translation hooks (`o3.a.e/f/g/k`) on both BottomNavigationView and TabLayout, which fade the whole bar and spread items by `(i − mid) × Δ`. Their trigger is unidentified (likely pane/size transitions), so do not port them.
  - Device-pixel blur parity and Samsung smooth-corner parity, as in earlier research.
- **Dark drawer fill conflict:** the library resource `sesl_drawer_view_floating_background_color` → `sys_surface` (`#17171A` dark), Voice Recorder's tablet drawer uses `#010102`, and its phone drawer `#252528` at 96%. The site's dark page background decides legibility; prefer `surface-bright` (matching floating surfaces) and flag it as an adaptation.
- **Assumption:** routes stay as links. Native tab and selection semantics are mapped onto `aria-current`, not ARIA tabs.

---

## 8. Prioritised implementation checklist

**P0: correctness and parity of what already ships**
1. Remove the inline `backdropFilter: blur(24px)` from `.mobile-nav-tabs` in `NavigationClient.tsx` (line 1141) so the blur preference and the SESL preset work (M4).
2. Add the §3.5 and §5.5 tokens to `app/styles/sesl-tokens.css` (main-tab, sub-tab, drawer, `--sesl-ease-recoil-fade`, `--sesl-ease-elevation`, `--sesl-spring-drawer`).
3. In `sesl-skin.css` (mobile block, lines 228–241): fill → `--sesl-main-tab-fill`; selected pill → `--sesl-main-tab-selected`; label weights 400/600; unselected colour → `--sesl-sys-on-surface-container-high`; icon 24px; icon–label gap 1px (M3, M6, M8–M10).
4. Under `:root[data-sesl-redesign]`, stop the gliding indicator: show the pill on `.mobile-nav-tab--active` and hide `.mobile-nav-indicator`, or set `transition:none` and drop the `--animate` keyframe (M7). Mirror this for `.desktop-nav-indicator` (D8).
5. Add `aria-current="page"` to selected mobile and desktop links (M13).

**P1: native geometry and motion**
6. Make the mobile capsule wrap its content: equal-width tabs from the widest bold label, min 48px, centred, ≤430px (M2).
7. Add a recoil press/hover/focus overlay to `.mobile-nav-tab` and the desktop rows: 100ms linear in, 350ms `--sesl-ease-recoil-fade` out, alphas 1 / .6 / .8 of `--sesl-state-pressed-on-surface` (M11, D10).
8. Desktop surface: inset 10px, radius 22px, `--sesl-blur-dialog` / 98% fallback, rim fading with `--sesl-ease-standard`, shadow opacity on `--sesl-ease-elevation`, width on `--sesl-spring-drawer` over 350ms (D3–D7).
9. Desktop rows: 40px high, 8px radius, `--sesl-drawer-item-selected`, no border, 17px regular labels, 44×40 rail cells (D8–D9).

**P2: responsive policy (product decisions)**
10. Expanded default width 300px (D2); keep the resize handle as a documented site extension or clamp it.
11. Optional breakpoint changes: rail from 600px (M15/D14); default open at ≥960px with no stored preference (D13); Escape collapses an expanded overlay below 960px (D12).
12. Future floating action bars: build `.ui-floating-bar` from §1.5 (surface-bright fill, popup blur, rim, 56px, 430px max, single-colour items, press recoil only, 5-item overflow into “More”).

**Verification before claiming parity:** light/dark/custom accent; SESL on/off; blur on/off/unsupported; 320/375/599/600/959/960/1440px widths; RTL; 200% zoom and large text (labels should clamp gracefully: native clamps font scale at 1.3); reduced motion; keyboard focus order with the drawer expanded; side-by-side device screenshots once the phone is unlocked.

<!-- Evidence links -->
[bnv]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/google/android/material/bottomnavigation/BottomNavigationView.java:49
[ja-a]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/ja/a.java:9
[ja-b]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/ja/b.java:9
[ja-c]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/ja/c.java:12
[ja-d]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/ja/d.java:11
[bn-menu-measure]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/v9/c.java:119
[bn-menu-maxw]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/v9/c.java:268
[bn-item-view]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/ia/d.java:645
[bn-item-anim]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/ia/d.java:873
[bn-show-shapes]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/ia/l.java:238
[bn-overflow]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/ia/l.java:530
[bn-badge]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/ia/l.java:893
[bn-overflow-popup]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/appcompat/widget/i.java:94
[small-screen]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/jn/a.java:103
[recoil]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/appcompat/graphics/drawable/SeslRecoilDrawable.java:30
[blur-presets]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/l/c.java:21
[rim]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/r1/a.java:874
[tl-ctor]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/google/android/material/tabs/TabLayout.java:256
[tl-height]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/google/android/material/tabs/TabLayout.java:434
[tl-fade]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/google/android/material/tabs/TabLayout.java:815
[tl-blur]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/google/android/material/tabs/TabLayout.java:999
[tl-scroll]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/google/android/material/tabs/TabLayout.java:1084
[tl-padding]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/google/android/material/tabs/TabLayout.java:1110
[tl-over]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/google/android/material/tabs/TabLayout.java:1442
[tl-v]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/google/android/material/tabs/TabLayout.java:1714
[tl-ondraw]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/google/android/material/tabs/TabLayout.java:1859
[tl-measure]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/lb/f.java:76
[tl-tabview]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/lb/k.java:344
[rri]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/google/android/material/tabs/SeslTabRoundRectIndicator.java:32
[gallery-rri]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/com/google/android/material/tabs/SeslTabRoundRectIndicator.java:29
[fast-rri]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/fast95/sources/com/google/android/material/tabs/SeslTabRoundRectIndicator.java:35
[dl]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/drawerlayout/widget/DrawerLayout.java:111
[rdl]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/google/android/material/oneui/responsivepane/ResponsiveDrawerLayout.java:64
[rpl]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/google/android/material/oneui/responsivepane/ResponsivePaneLayout.java:55
[ya-e]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/ya/e.java:50
[zac-anim]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/za/c.java:74
[zac-drag]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/za/c.java:370
[zac-default]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/za/c.java:529
[zac-constraints]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/za/c.java:535
[ab-d]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/ab/d.java:23
[ka-a]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/ka/a.java:31
[ka-b]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/ka/b.java:1
[vr-breakpoints]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/sec/android/app/voicenote/common/util/DisplayManager.java:346
[vr-navcontroller]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/sec/android/app/voicenote/main/NavigationController.java:82
[dimens-bn]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2201
[dimens-nb]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2561
[bn-w589]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values-w589dp-h411dp/dimens.xml:3
[bool-default]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/bools.xml:16
[bool-w960]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values-w960dp/bools.xml:3
[tokens]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:153
[colors-bn]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1000
[colors-nb]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1237
[bn-colors-sel]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/color/sesl_bottom_nav_floating_icon_text_color_light.xml
[bn-floating-bg]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable/sesl_bottom_navigation_floating_background_light.xml
[bn-mask]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable/sesl_bottom_navigation_ripple_mask_icon.xml
[bn-mask-docked]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable/sesl_bottom_navigation_ripple_mask.xml
[recoil-anim]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/animator/sesl_recoil_button_selector.xml
[bn-item]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/layout/sesl_bottom_navigation_item.xml
[bn-item-icon]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/layout/sesl_bottom_navigation_item_icon_only.xml
[bn-item-text]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/layout/sesl_bottom_navigation_item_text.xml
[bn-badge-layout]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/layout/sesl_navigation_bar_badge_layout.xml
[styles-bn-floating]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/styles.xml:4888
[styles-bn-ta]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/styles.xml:3935
[styles-rail-ta]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/styles.xml:3965
[styles-tab-ta]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/styles.xml:3893
[styles-v29]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/styles.xml:5686
[styles-v7]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/styles.xml:5692
[styles-tl]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/styles.xml:4988
[styles-tl-base]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/styles.xml:2153
[styles-tl-light]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/styles.xml:5726
[attrs-viewtype]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/attrs.xml:2126
[attrs-tabstyle]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/attrs.xml:2108
[attrs-tabmode]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/attrs.xml:2385
[tl-main-drawables]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable/sesl_tablayout_maintab_item_background_light.xml
[tl-main-layout]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/layout/sesl_tabs_main_tab_layout.xml
[tl-sub-drawables]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable/sesl_tablayout_subtab_indicator_shape_light.xml
[tl-sub-colors]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/color/sesl_tablayout_subtab_text_color_light.xml
[tl-text-layout]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/layout/sesl_layout_tab_text.xml
[vr-layout-main]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/layout/activity_main_responsive.xml:5
[vr-drawer-phone]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable/navigation_drawer_phone_shape_base.xml
[vr-drawer-tablet]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable/navigation_drawer_responsive_layout_bg.xml
[vr-drawer-item]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/layout/navigation_drawer_item_layout.xml
[vr-drawer-item-bg]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable/navigation_drawer_item_background.xml
[vr-rail-item]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/layout/navigaition_rail_item_layout.xml
[tw-proto-nav]: /Users/tjg/Development/XFollowerWidget-SESL9/docs/SESL9_PROTOTYPE.md:160
[tw-floating-nav]: /Users/tjg/Development/XFollowerWidget-SESL9/app/src/main/res/values/floating_navigation.xml:3
[tw-backport]: /Users/tjg/Development/XFollowerWidget/docs/sesl95-surface-backport.md:28
[webroot]: /Users/tjg/Desktop/webroot/style.css:89
[search-doc]: /Users/tjg/Development/TJG-Website/docs/sesl-research/search.md:150
[appbar-doc]: /Users/tjg/Development/TJG-Website/docs/sesl-research/app-bar-and-headings.md:334
[site-tokens]: /Users/tjg/Development/TJG-Website/app/styles/sesl-tokens.css:289
[site-skin]: /Users/tjg/Development/TJG-Website/app/styles/sesl-skin.css:111
[site-ui]: /Users/tjg/Development/TJG-Website/app/styles/ui.css
[site-shared-mobile]: /Users/tjg/Development/TJG-Website/app/styles/shared.css:1762
[site-shared-desktop]: /Users/tjg/Development/TJG-Website/app/styles/shared.css:2570
[site-navclient-mobile]: /Users/tjg/Development/TJG-Website/app/components/NavigationClient.tsx:1134
[site-navclient-desktop]: /Users/tjg/Development/TJG-Website/app/components/NavigationClient.tsx:1024
[site-navclient-collapse]: /Users/tjg/Development/TJG-Website/app/components/NavigationClient.tsx:279
