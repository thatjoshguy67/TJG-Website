# SESL9 / One UI 9.5: motion and animation system

Research date: 2026-12-11. Research only; no application code changed.

## Executive findings

1. **SESL motion uses one main curve.** `cubic-bezier(.22,.25,0,1)` is shared by `sesl_interpolator_22_25_0_1`, `sesl_elastic_50_menu_popup`, `sesl_chip_default_interpolator`, `interpolator_022_025_0_1`, recoil release, the switch thumb, tab indicator scale, index tip, snackbar suggestion exit, page close, ViewPager2 and ItemTouchHelper. Its "open" sibling is `(.22,.5,0,1)`. The site's `--sesl-ease-standard` / `--sesl-ease-open` are correct.
2. **"Elastic" means springs, not overshooting béziers.** The XML `sesl_elastic_50_menu_popup` is an ordinary `(.22,.25,0,1)`. True elastic motion is in code: the snackbar suggestion reveal (`SpringForce` 300 / 0.72, peak ≈ 103.8%) and floating-toolbar items (650 / 0.65, peak ≈ 106.8%). The go-to-top button, the snackbar movement and the 9.5 floating toolbar press use critically damped springs (damping 1.0).
3. **The switch is wrong on the site.** Thumb travel is **300ms** `(.22,.25,0,1)`, not 350ms (`SwitchCompat.java:248–261`). The track does not fade over 150ms linear: it crossfades exactly with thumb position (`SwitchCompat.java:710–726`). Thumb press-shrink is **200ms `(.4,0,.6,1)`**.
4. **The radio dot overshoots.** It scales in over 233ms after a 50ms delay, using `cubic-bezier(.365,.483,0,1.215)`. The ring dips to 80% and recovers (133ms, then 150ms). The site uses one 350ms standard scale.
5. **SESL has no sliding selection indicator.** Bottom-navigation layout transitions have duration 0 (`ji2.java:144–149`). The tab indicator appears instantly on the new tab and only press-scales (.95, 250ms, then back over 350ms). The site's 560ms gliding pill (`shared.css:1792–1968`) is a site invention.
6. **SESL list item animations are not AOSP's.** Add is **200ms**, remove **100ms**, move/change **400ms `(.4,.6,0,1)`**. Additions are delayed **100ms** when removes/moves are present. Moves do *not* wait for removes (`DefaultItemAnimator.java:20, 531–556, 592, 644`).
7. **Dialog predictive back is fully specified.** Progress maps through `DecelerateInterpolator(1.5)` (≈ `1−(1−p)³`) to a downward translate of up to **36dp**. Cancel returns over **100ms fast-out-slow-in**. Commit calls `cancel()`, which plays the normal exit (`voice95 r.java:33,190–196`, `a4/z.java:17–55`).
8. **The loading spinner has a known porting bug.** `app/components/oneui-spinner.ts:24` uses control point `1.399`. The decompiled XML value is **`1.0`**; only the resource *name* says `1_399`, which Twidget's [loading-spinner.md](/Users/tjg/Development/XFollowerWidget/docs/loading-spinner.md) also documents.
9. **Reduced motion in SESL means instant, not shorter.** SESL respects Android's `animator_duration_scale`, including for springs through `AnimationHandler`. Samsung's own `remove_animations` setting makes go-to-top and smooth scroll jump instantly (`RecyclerView.java:7747`, `NestedScrollView.java:281`).

## 1. Source register

Short IDs refer to these files. Line numbers refer to the local decompiled files.

| ID | Source |
|---|---|
| R | [Voice Recorder 9.5 resources](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res) (`anim/`, `anim-sw600dp/`, `animator/`, `interpolator/`, `drawable/`) |
| INT | [values/integers.xml](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/integers.xml) |
| DIM | [values/dimens.xml](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml) |
| STY | [values/styles.xml](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/styles.xml) |
| G | Gallery 9.5 jadx sources: `/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/` (least obfuscated SESL classes) |
| V | Voice Recorder 9.5 jadx sources: `/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/` |
| AB | [App bar research](/Users/tjg/Development/TJG-Website/docs/sesl-research/app-bar-and-headings.md) (collapse/snap motion is covered there and not repeated) |
| TW | [Twidget loading-spinner notes](/Users/tjg/Development/XFollowerWidget/docs/loading-spinner.md), [SESL9 prototype notes](/Users/tjg/Development/XFollowerWidget-SESL9/docs/SESL9_PROTOTYPE.md) |
| WR | `/Users/tjg/Desktop/webroot` (hand-made One UI imitation; **not** treated as evidence: its `0.35s cubic-bezier(.19,1,.22,1)` submenu and `scale(.9)` presses have no SESL counterpart) |

Key Java files (all under G unless marked V):

- [SeslRecoilAnimator](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/appcompat/animation/SeslRecoilAnimator.java)
- [SeslRecoilDrawable](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/appcompat/graphics/drawable/SeslRecoilDrawable.java)
- [SeslAnimationUtils](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/appcompat/animation/SeslAnimationUtils.java)
- [SwitchCompat](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/appcompat/widget/SwitchCompat.java)
- [SeslTabRoundRectIndicator](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/com/google/android/material/tabs/SeslTabRoundRectIndicator.java)
- [DefaultItemAnimator](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/recyclerview/widget/DefaultItemAnimator.java)
- [RecyclerView](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/recyclerview/widget/RecyclerView.java)
- [SeslIndexTipView](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/recyclerview/widget/SeslIndexTipView.java)
- [SeslGoToTopAnimationHelper](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/core/widget/SeslGoToTopAnimationHelper.java)
- [SeslGoToTopAnimationConfig](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/core/widget/SeslGoToTopAnimationConfig.java)
- [NestedScrollView](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/core/widget/NestedScrollView.java)
- [SeslFragmentTransitionHelper](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/fragment/app/SeslFragmentTransitionHelper.java)
- [DefaultSpecialEffectsController](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/fragment/app/DefaultSpecialEffectsController.java)
- [StandardMenuPopup](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/appcompat/view/menu/StandardMenuPopup.java)
- [SeslAbsSeekBar](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/appcompat/widget/SeslAbsSeekBar.java)
- [SeslProgressBar](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/appcompat/widget/SeslProgressBar.java)
- [ViewPager2](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/viewpager2/widget/ViewPager2.java)
- [AppBarLayout](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/com/google/android/material/appbar/AppBarLayout.java)
- Snackbar show [vh.java](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/defpackage/vh.java) / hide [uh.java](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/defpackage/uh.java)
- Navigation menu view [ji2.java](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/defpackage/ji2.java)
- V: AlertDialog [r.java](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/appcompat/app/r.java), back callback [o.java](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/appcompat/app/o.java), predictive-back helper [a4/z.java](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/a4/z.java), interpolator tables [o5/a.java](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/o5/a.java), floating toolbar config [qa/a.java](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/qa/a.java) and motion [qa/y.java](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/qa/y.java)

Android defaults used below (framework knowledge, not in these APKs). A view `Animation` or `ValueAnimator` without an interpolator uses **AccelerateDecelerate** (`cos((t+1)π)/2+.5`). `decelerate_interpolator` (factor 1) and `decelerate_quad` are `1−(1−t)²`; `accelerate_quad` is `t²`. These defaults matter because many SESL alpha animators set no interpolator.

## 2. Token tables

### 2.1 Interpolators (cubic béziers are exact)

| Proposed / existing token | CSS value | SESL names (path) | Used by |
|---|---|---|---|
| `--sesl-ease-standard` *(exists)* | `cubic-bezier(.22,.25,0,1)` | `interpolator/sesl_interpolator_22_25_0_1`, `interpolator/sesl_elastic_50_menu_popup`, `interpolator/sesl_chip_default_interpolator`, `interpolator/interpolator_022_025_0_1`, `anim/interpolator_22_25_0_1`, `anim/sesl_recoil_released`; G `SwitchCompat:248`, `SeslTabRoundRectIndicator:29`, `SeslIndexTipView:103`, `ViewPager2:36`, `ItemTouchHelper:1337`, `SeslFragmentTransitionHelper:29`, `SeslDatePicker:82` | recoil release, menu/list popup enter, fragment close, hierarchy up, switch thumb, tabs, chips, chevron, snackbar-suggest exit, app-bar suggestion height |
| `--sesl-ease-open` *(exists)* | `cubic-bezier(.22,.5,0,1)` | `interpolator/interpolator_022_05_0_1`, `anim/interpolator_22_5_0_1`; G `LinearLayoutManager:174`, `SeslFragmentTransitionHelper:30` | fragment open, smooth scroll "jump if needed" |
| `--sesl-ease-linear` *(exists)* | `linear` | `anim/sesl_recoil_pressed`, `interpolator/sesl_interpolator_0_0_1_1`, `interpolator_0_0_1_1`, `sesl_snackbar_suggestion_interpolator` | recoil press, most alpha fades |
| `--sesl-ease-sine-out-80` *(exists)* | `cubic-bezier(.17,.17,.2,1)` | `interpolator/sine_out_80`; G `SeslAnimationUtils:13` | dialog translate (enter **and** exit), app-bar snap |
| `--sesl-ease-sine-in-out-33` *(exists)* | `cubic-bezier(.33,0,.67,1)` | `interpolator/sine_in_out_33`, `anim/sine_in_out_33`, `sesl_interpolator_33_0_67_1` | menu/list popup exit scale |
| `--sesl-ease-sine-in-out-80` *(exists)* | `cubic-bezier(.33,0,.2,1)` | `interpolator/sine_in_out_80`, `anim/sesl_easing_sine_in_out_80`; G `SeslAnimationUtils:10` | seekbar track expand, linear-progress head |
| `--sesl-ease-exit` *(exists)* | `cubic-bezier(.4,0,1,1)` | `interpolator/sesl_dialog_exit_interpolator`, `sesl_list_popup_interpolator`, `mtrl_fast_out_linear_in` | **declared but unreferenced** in this APK's anims |
| `--sesl-ease-sine-in-out-70` *new* | `cubic-bezier(.33,0,.3,1)` | `interpolator/sine_in_out_70`; G `SeslAnimationUtils:9`, `NestedScrollView:452` | go-to-top fade-in, circle-progress dot inward travel |
| `--sesl-ease-sine-in-out-90` *new* | `cubic-bezier(.33,0,.1,1)` | `anim/sesl_easing_sine_in_out_90`, `anim/sin_in_out_90`; G `SeslAnimationUtils:11` | seekbar thumb release, level-snap, linear-progress lines |
| `--sesl-ease-sine-out-33` *new* | `cubic-bezier(.17,.17,.67,1)` | `interpolator/sine_out_33`; G `SeslAnimationUtils:12`, `SeslRecoilDrawable:45` | **recoil highlight release**, pop-over close |
| `--sesl-ease-sine-out-70` *new* | `cubic-bezier(.17,.17,.3,1)` | `interpolator/sine_out_70`, `interpolator_sine_out_70`; G `SeslAnimationUtils:14` | list checkbox/radio "to on" |
| `--sesl-ease-sine-out-60` *new* | `cubic-bezier(.17,.17,.4,1)` | `interpolator/sine_out_60` | none found (catalogue only) |
| `--sesl-ease-sine-out-90` *new* | `cubic-bezier(.17,.17,.1,1)` | `interpolator/sine_out_90` | none found (catalogue only) |
| `--sesl-ease-sine-in-70` *new* | `cubic-bezier(.7,0,.83,.83)` | `interpolator/interpolator_sine_in_70` | list checkbox "to off" |
| `--sesl-ease-move` *new* | `cubic-bezier(.4,.6,0,1)` | `interpolator/interpolator_04_06_0_1`; G `DefaultItemAnimator:20` | list item move/change, pop-over open |
| `--sesl-ease-fast-out-slow-in` *new* | `cubic-bezier(.4,0,.2,1)` | `interpolator/fast_out_slow_in`, `anim/sine_in_out_standard`; V `o5/a(1)` | seekbar thumb AVD, predictive-back cancel, standard snackbar slide |
| `--sesl-ease-switch-press` *new* | `cubic-bezier(.4,0,.6,1)` | `anim/easing_custom_0_400_0_000_0_600_1_000` | switch thumb press/release shrink |
| `--sesl-ease-radio-dot` *new* | `cubic-bezier(.365,.483,0,1.215)` | `anim/easing_custom_0_365_0_483_0_000_1_215` | radio inner dot (overshoots ≈ 3–4%) |
| `--sesl-ease-check-dip` *new* | `cubic-bezier(.5,0,.82,1)` | `anim/easing_custom_0_500__0_000_0_820_1_000` | checkbox/radio ring shrink |
| `--sesl-ease-check-settle` *new* | `cubic-bezier(.1,0,.12,1)` | `anim/easing_custom_0_100_0_000_0_120_1_000` | checkbox/radio ring recovery |
| `--sesl-ease-progress-linear` *new* | `cubic-bezier(.54,0,.38,1)` | `anim/easing_custom_0_540_0_000_0_380_1_000` | indeterminate linear bar (2000ms) |
| `--sesl-ease-circle-out` *new* | `cubic-bezier(.34,0,.31,.97)` | `anim/sesl_progress_indeterminate_circle_interpolator1` | circle-progress dot outward travel |
| `--sesl-ease-fade-in-out` *new* | `cubic-bezier(.33,.5,0,1)` | `anim/sine_in_out_50` | `fragment_fade_in/out` (300ms) |
| `--sesl-ease-one` *new, app* | `cubic-bezier(.22,0,.25,1)` | `anim/one_ease` | app resource, not SESL-prefixed |
| `--sesl-ease-accel-decel` *new* | `cubic-bezier(.37,0,.63,1)` (≈ sine in-out) | Android default when no interpolator is set | menu/dialog alpha, item add/remove alpha |
| `--sesl-ease-decelerate` *new* | `cubic-bezier(.5,1,.89,1)` | `@android:anim/decelerate_interpolator`, `decelerate_quad` | grow/shrink-fade, tooltip in, progress value |
| `--sesl-ease-accelerate` *new* | `cubic-bezier(.11,0,.5,0)` | `@android:interpolator/accelerate_quad` | tooltip out, date-picker fade-in |
| `--sesl-ease-decelerate-cubic` *new* | `cubic-bezier(.33,1,.68,1)` | V `a4/z:17` `DecelerateInterpolator(1.5)` = `1−(1−t)³` | predictive-back progress mapping |
| `--sesl-ease-emphasized` *(not SESL)* | see §2.3 | `anim/fragment_fast_out_extra_slow_in` | stock androidx `animator/fragment_*`; overridden by SESL helper |
| (catalogue) | `cubic-bezier(.4,.6,0,1)` etc. | glance `easing_custom_*` duplicates | Voice Recorder glance widget; app-specific |

Misleading name: `anim/easing_custom_0_497_1_399_0_605_1_000` contains **controlY1 = 1.0**. Use the XML value, not the name (TW).

### 2.2 Durations

| Proposed / existing token | Value | Source |
|---|---|---|
| `--sesl-duration-recoil-press` *(exists)* | 100ms | INT:118 `sesl_recoil_effect_press_duration`; `SeslRecoilAnimator:26,183`; `SeslRecoilDrawable:42` |
| `--sesl-duration-recoil-release` *(exists)* | 350ms | INT:119; `SeslRecoilAnimator:27,196`; `SeslRecoilDrawable:43` |
| `--sesl-duration-recoil-disabled` *new* | 100ms | INT:117 `sesl_recoil_effect_disabled_duration`, INT:108 `sesl_dialog_disabled_anim_duration` |
| `--sesl-duration-short` *(exists)* | 150ms | INT:89 `sesl_config_activityShortDur`, INT:90 `sesl_config_tooltipAnimTime` |
| `--sesl-duration-default` *(exists)* | 220ms | INT:88 `sesl_config_activityDefaultDur` |
| `--sesl-duration-menu-enter` *(exists)* | 350ms | `anim/sesl_menu_popup_enter*`, `sesl_list_popup_enter`, `sesl_bottom_menu_popup_enter` |
| `--sesl-duration-menu-fade` *(exists)* | 200ms | same files, alpha |
| `--sesl-duration-menu-exit` *(exists)* | 200ms | `anim/sesl_menu_popup_exit*` |
| `--sesl-duration-list-popup-exit` *new* | 250ms | `anim/sesl_list_popup_exit` |
| `--sesl-duration-dialog-move` *(exists)* | 300ms | `anim/sesl_dialog_enter/exit` |
| `--sesl-duration-dialog-fade-in` *(exists)* | 150ms | `anim/sesl_dialog_enter` |
| `--sesl-duration-dialog-fade-out` *(exists)* | 100ms | `anim/sesl_dialog_exit` |
| `--sesl-dialog-offset` *new* | 100 **device px** (≈ 29–38 CSS px; see §3.4) | `fromYDelta="@integer/sesl_dialog_enter_anim_duration"` (= 100), INT:109–110 |
| `--sesl-duration-dialog-tablet` *new* | 350ms (no effective motion; §3.4) | `anim-sw600dp/sesl_dialog_enter/exit` |
| `--sesl-predictive-back-dialog-y` *new* | 36px | DIM:2362 |
| `--sesl-predictive-back-drawer-x` *new* | 90px | DIM:2389 |
| `--sesl-duration-predictive-cancel` *new* | 100ms | V `a4/z.java:33` |
| `--sesl-duration-fragment-open` *(exists)* | 450ms | `anim/sesl_fragment_open_*`; `SeslFragmentTransitionHelper:333,338` |
| `--sesl-duration-fragment-close` *(exists)* | 400ms | `anim/sesl_fragment_close_*`; `SeslFragmentTransitionHelper:322,327` |
| `--sesl-duration-fragment-fade` *new* (alias of short) | 150ms | `MOCRLang.GUJARATI = 150` in `SeslFragmentTransitionHelper:328,338` |
| `--sesl-duration-popover-open` *new* | 350ms scale, 150ms alpha | `animator/sesl_fragment_open_enter_pop_over` |
| `--sesl-duration-popover-close` *new* | 200ms | `animator/sesl_fragment_close_exit_pop_over` |
| `--sesl-duration-hierarchy-up` *new* | 400ms | `anim/sesl_hierarchy_up_enter/exit`, `samsung_activity_close_*` |
| `--sesl-duration-chip` *(exists)* | 450ms | INT:87 `sesl_chip_default_anim_duration` |
| `--sesl-duration-chevron` *new* | 300ms | INT:16 `expansion_button_rotate_anim_duration` via `drawable/$up_down_transition__0` |
| `--sesl-duration-switch-thumb` *new* | 300ms | `SwitchCompat:260` |
| `--sesl-duration-switch-press` *new* | 200ms | `anim/sesl_switchthumb_*` |
| `--sesl-duration-switchbar-bg` *new* | 350ms | `SeslSwitchBar:67` |
| `--sesl-duration-tab-press` / `-release` *new* | 250ms / 350ms (+100ms alpha) | `SeslTabRoundRectIndicator:59,65,79` |
| `--sesl-duration-item-add` *new* | 200ms (+100ms delay when mixed) | `DefaultItemAnimator:531–533,644` |
| `--sesl-duration-item-remove` *new* | 100ms | `DefaultItemAnimator:554–556` |
| `--sesl-duration-item-move` *new* | 400ms (change also 400ms) | `DefaultItemAnimator:536–547` |
| `--sesl-duration-last-item` *new* | 330ms | `RecyclerView:3634` (bottom fill animation) |
| `--sesl-duration-go-to-top-fade` *new* | 150ms (80ms on devices without 3D surface transition) | `SeslGoToTopAnimationConfig:18–23` |
| `--sesl-duration-go-to-top-scroll` *new* | 700ms | `NestedScrollView:86,1185` |
| `--sesl-duration-smooth-scroll` *new* | 250ms | `NestedScrollView:84` |
| `--sesl-duration-index-tip-fade` / `-width` / `-hide-delay` | 150 / 200 / 450ms (+90ms text delay) | `SeslIndexTipView:282,296,316,432` |
| `--sesl-duration-tooltip` *new* (alias short) | 150ms | `anim/sesl_tooltip_*`, `anim/sesl_tip_popup_enter` |
| `--sesl-duration-action-mode-in` / `-out` | 150ms / 50ms | `AppCompatDelegateImpl:163–164` |
| `--sesl-duration-snackbar-slide` *new* | 250ms | `ei.java:92` (`motionDurationLong2` fallback) |
| `--sesl-duration-snackbar-suggest-exit` *new* | 350ms move, 150ms fade | `uh.java:119–124` |
| `--sesl-duration-seekbar-track` *new* | 250ms | `SeslAbsSeekBar:1944,1956` |
| `--sesl-duration-seekbar-thumb-press` / `-release` | 533ms / 133ms | `anim/sesl_seekbar_thumb_*_thumb_anim` |
| `--sesl-duration-progress-value` *new* | 80ms | `SeslProgressBar:316,783` |
| `--sesl-duration-progress-loop` *new* | 2000ms (linear bar, dot spinner); 983ms (circle) | `anim/progress_bar_indterminate_*`, `progress_dot*`, `sesl_progress_indeterminate_circle_anim*` |
| `--sesl-duration-loading-anim` / `-rot` | 750ms / 3000ms | INT:111–112 (no consumer found) |
| `--sesl-duration-date-picker-fade` | 250ms | `anim/sesl_date_picker_fade_*` |
| `--sesl-duration-appbar-snap-min/max` | 250 / 450ms | `AppBarLayout:1849–1873`; see AB §5 |
| `--sesl-duration-suggestion-appbar` | 400ms | `animator/sesl_suggestion_appbar_height` |
| `--sesl-duration-viewpager-suggest` | 400ms | `ViewPager2:855,866` |

### 2.3 Springs and complex curves as CSS `linear()`

The springs are step responses (mass 1). The "settle" column is the time to stay within 0.1% of the target; use it as the CSS duration with the matching `linear()`. **All critically damped springs share one normalised curve**, so a single token with different durations covers them.

| Token | Spring (stiffness / damping) | Settle | Peak | Where |
|---|---|---|---|---|
| `--sesl-ease-spring-critical` | 361 / 1.0 | **486ms** | 100% | go-to-top scale .94↔1 (`SeslGoToTopAnimationHelper:109–112,139–162`) |
| (same curve) | 350 / 1.0 | 494ms | 100% | snackbar suggestion rise and circle growth (`vh.java:160–167`) |
| (same curve) | 1200 / 1.0 | 267ms | 100% | 9.5 floating toolbar press → scale .88 (V `qa/y.java:1546–1550`) |
| (same curve) | 420 / 1.0 | 451ms | 100% | floating toolbar third spring (V `qa/a.java:67–68`) |
| (same curve) | 200 / 1.0 | 653ms | 100% | androidx `Transition` seeking (`Transition.java:182–185`) |
| `--sesl-ease-spring-bouncy` | 650 / 0.65 | **406ms** | 106.8% | floating toolbar item release .94→1 (V `qa/y.java:695–702`) |
| `--sesl-ease-spring-elastic` | 300 / 0.72 | **583ms** | 103.8% | snackbar suggestion width reveal and final settle (`vh.java:172–175,210–215`) |
| (not portable) | 7 / 0.99 | ≈3s | — | number picker fling settle (`SeslNumberPickerSpinnerDelegate:1199–1200`) |

```css
:root {
  /* Critically damped step response; use with 486ms (go-to-top), 494ms (snackbar), 267ms (toolbar press). */
  --sesl-ease-spring-critical: linear(0, 0.004 1%, 0.019 2.2%, 0.079 5%, 0.162 7.8%, 0.363 13.8%, 0.466 17%, 0.559 20.2%, 0.639 23.5%, 0.707 26.8%, 0.769 30.2%, 0.818 33.8%, 0.861 37.5%, 0.9 42%, 0.929 46.8%, 0.954 52.2%, 0.971 58.5%, 0.991 73.8%, 1);
  /* SpringForce 650 / 0.65, 406ms. */
  --sesl-ease-spring-bouncy: linear(0, 0.008 1.2%, 0.03 2.5%, 0.063 3.8%, 0.116 5.2%, 0.235 8%, 0.503 13.5%, 0.619 16%, 0.723 18.5%, 0.813 21%, 0.888 23.5%, 0.948 26%, 0.997 28.7%, 1.032 31.5%, 1.061 35.8%, 1.068 40.5%, 1.059 45.5%, 1.015 59.8%, 1.001 67.8%, 0.995 79%, 1);
  /* SpringForce 300 / 0.72, 583ms. */
  --sesl-ease-spring-elastic: linear(0, 0.007 1.2%, 0.028 2.5%, 0.06 3.8%, 0.108 5.2%, 0.218 8%, 0.465 13.5%, 0.582 16.2%, 0.687 19%, 0.77 21.5%, 0.846 24.2%, 0.906 27%, 0.953 29.8%, 0.989 32.8%, 1.026 38%, 1.038 44.5%, 1.003 72.5%, 1);
  --sesl-duration-spring-go-to-top: 486ms;
  --sesl-duration-spring-snackbar: 494ms;
  --sesl-duration-spring-toolbar-press: 267ms;
  --sesl-duration-spring-bouncy: 406ms;
  --sesl-duration-spring-elastic: 583ms;
}
```

A CSS transition with a `linear()` spring does **not** preserve velocity when retargeted, whereas `SpringAnimation.animateToFinalPosition` does. For interruptible springs (go-to-top show/hide toggling, toolbar press/release), drive the value from a small JS spring integrator or Web Animations API. The CSS token is fine for fire-and-forget motion.

Multi-segment path interpolators as `linear()` (≤ 0.5% error):

```css
/* Stock androidx fragment_fast_out_extra_slow_in (M3 emphasized). Not used by SESL page motion. */
--sesl-ease-emphasized: linear(0, 0.009 3.2%, 0.033 6.2%, 0.073 9%, 0.124 11.2%, 0.19 13.2%, 0.273 15%, 0.361 16.2%, 0.479 17.5%, 0.538 18.2%, 0.6 19.2%, 0.656 20.5%, 0.72 22.5%, 0.764 24.5%, 0.808 27.3%, 0.848 30.8%, 0.885 35.2%, 0.919 41.2%, 0.965 55.8%, 0.991 75%, 1);
/* sesl_progress_rect* (declared; no consumer found in this APK). */
--sesl-ease-progress-rect1-scale: linear(0, 0 36.5%, 0.017 38.8%, 0.059 42.2%, 0.12 46%, 0.376 59%, 0.451 63.2%, 0.489 66.2%, 0.505 69.8%, 0.529 71.8%, 0.567 73.5%, 0.723 79.5%, 0.831 85%, 0.92 91.5%, 1);
--sesl-ease-progress-rect1-trans: linear(0, 0.005 25.2%, 0.033 32.2%, 0.08 38.2%, 0.143 43.5%, 0.247 50%, 0.461 61.5%, 0.744 75.2%, 0.856 81.8%, 0.915 86.2%, 0.958 90.8%, 0.986 95.2%, 1);
--sesl-ease-progress-rect2-scale: linear(0, 0.044 7%, 0.144 17%, 0.282 28.2%, 0.515 45.5%, 0.604 53.2%, 0.665 61%, 0.695 70%, 0.725 72.5%, 0.834 79.2%, 0.893 84.2%, 0.953 91.5%, 1);
--sesl-ease-progress-rect2-trans: linear(0, 0.021 4.5%, 0.083 11.8%, 0.372 39%, 0.474 47.2%, 0.743 65.5%, 0.862 75.8%, 0.913 81.5%, 0.951 87.2%, 0.979 93.2%, 1);
/* Exact Android AccelerateDecelerate if the cubic approximation is not close enough. */
--sesl-ease-accel-decel-exact: linear(0, 0.007 5.2%, 0.028 10.8%, 0.064 16.2%, 0.115 22%, 0.184 28.2%, 0.273 35%, 0.688 62.3%, 0.775 68.5%, 0.845 74.2%, 0.914 81%, 0.962 87.5%, 0.99 93.8%, 1);
```

## 3. Motion patterns: evidence, values and web adaptation

### 3.1 Recoil (press/release scale)

**Evidence:**

- `animator/sesl_recoil_button_selector` scales to **.96**, `sesl_recoil_card_selector` to **.98**, `sesl_recoil_list_selector` to **.99**.
- `sesl_recoil_dialog_button_selector` uses .96 and also animates alpha to `sesl_disabled_color_alpha` over 100ms when disabled.
- STY:1316–1339 maps theme attributes: `seslLargeTouchAnimator` uses the list selector, `seslMediumTouchAnimator` the card selector, and `seslSmallTouchAnimator` the button selector.
- The popup menu item's inner `LinearLayout` uses the button selector (`layout/sesl_popup_menu_item_layout.xml:5`).

**Values:**

- Press: 100ms to the scale, linear (`anim/sesl_recoil_pressed`).
- Release: 350ms to 1, `(.22,.25,0,1)`.

**Interruption** (`SeslRecoilAnimator:169–200`):

- Press cancels any running animation and starts from the *current* value.
- Release starts from the current value and always takes the full 350ms. A tap released mid-press does not jump.
- RecyclerView rows use `SeslRecoilAnimator.Holder`: .99, applied through `setAnimationMatrix` to **children only, scaled around the parent's centre** (`SeslRecoilAnimator:151–162`).
- The row press starts on `ACTION_DOWN` only when the list is idle (`RecyclerView:6160–6162`). Scrolling past touch slop cancels the highlight and releases the recoil (`RecyclerView:6314–6318`).
- The Enter key also drives recoil on the focused row (`RecyclerView:4546–4553`).

**Highlight background** (`SeslRecoilDrawable:113–158,248–262`). This is not the scale: it is a tint-alpha animator.

- Pressed targets alpha 1.0, focused 0.8 and hovered 0.6.
- Enter: 100ms linear from the current value.
- Exit: 350ms `sine_out_33 (.17,.17,.67,1)`.
- RecyclerView puts the row background in the *hovered* state (0.6) on touch-down, before the item's own pressed state (`RecyclerView:402–415`).

**Web mapping** (already largely done in `app/styles/ui.css:18–25`, `sesl-skin.css`, and `PressFeedback.tsx`):

```css
.ui-recoil { transition: transform var(--sesl-duration-recoil-release) var(--sesl-ease-standard),
  background-color var(--sesl-duration-recoil-release) var(--sesl-ease-sine-out-33); }
.ui-recoil:is(:active, .is-pressed) { transition-duration: var(--sesl-duration-recoil-press);
  transition-timing-function: linear; }
```

Gaps and notes:

- Highlight timing is 150ms linear both ways on the site. It should be 100ms linear in and 350ms `--sesl-ease-sine-out-33` out.
- `.ui-row-interactive > *` scales each child around its *own* centre (`ui.css:87–90`). SESL scales all children around the row centre. Put row content in a single full-size inner wrapper and scale that, or give each child `transform-origin` relative to the row.
- CSS "reversing shortening" (when a release interrupts a partial press) shortens the release below 350ms. SESL never does this. If it matters, run release through WAAPI with an explicit duration. Minor.
- `MIN_PRESS_MS = 150` (`PressFeedback.tsx:11`) is a web adaptation. **Inference:** Android shows a quick tap's pressed state for `ViewConfiguration.getPressedStateDuration()` = 64ms (framework constant, not in these APKs). Use **100ms**, which equals the recoil press duration, so the scale just reaches its target.

### 3.2 Popup menu, list popup and bottom menu (enter/exit, pivots)

**Evidence:**

- `anim/sesl_menu_popup_enter.xml` (and `_top_left|_top_center|_bottom_left|_bottom_center|_bottom_right`):
  - Scale **.8→1**, 350ms, `(.22,.25,0,1)`.
  - Alpha 0→1, **200ms, no interpolator** (so AccelerateDecelerate).
- Exit (`sesl_menu_popup_exit*`): scale 1→.8 over 200ms `sine_in_out_33`, with alpha 1→0 over 200ms (default interpolator).
- `sesl_list_popup_enter`: same as the menu enter, but pivotX comes from DIM. `sesl_list_popup_exit`: **250ms**, pivot X 50%.
- `sesl_bottom_menu_popup_enter/exit`: pivot from DIM:2554–2555, `sesl_menu_popup_scale_anim_pivot_x/y` = **100% / 100%**.
- Default `MenuPopup` style: pivotX 100%, pivotY 0 (top-right).
- `StandardMenuPopup:126–141` selects TopLeft/TopRight/BottomLeft/BottomRight styles from `seslSetPopupAnimationPosition` (1–4), set by the caller. 0 means the default style.
- No `values-ldrtl` override of the pivot exists, so the default does **not** mirror in RTL. Callers choose the corner.
- `popup_menu_show/hide_anim` (app resource): centre pivot, show 350ms standard and hide 250ms `(.33,0,.67,1)`, alpha 200ms linear.

**Trigger and interruption:** these are window animations, played once. A dismissed window cannot be reversed mid-way.

**Web mapping:**

- `Menu.tsx:88` computes the origin from `above` and `placement`. This matches the corner-variant model.
- Add a centre variant for anchors centred over the menu: `top center` / `bottom center`.
- The enter fade should use `--sesl-ease-accel-decel` instead of `linear` (`ui.css:224`). Minor visual difference.
- For dropdown-style list popups (e.g. a select or the filter menu in `FloatingSearchBar`), use `--sesl-duration-list-popup-exit` (250ms) with `transform-origin: 50% <edge>`.

### 3.3 Tooltips, tip popups, DropDownUp

- `sesl_tooltip_enter`: alpha in over 150ms `decelerate_quad`. `sesl_tooltip_exit`: alpha out over 150ms `accelerate_quad`. `sesl_tip_popup_enter`: alpha 150ms with the default interpolator.
- `sesl_grow_fade_in_from_bottom` (style `Animation.AppCompat.DropDownUp`, STY:233–235):
  - Scale **.9→1**, pivot (50%,100%), 220ms decelerate.
  - Alpha 150ms decelerate.
- `sesl_shrink_fade_out_from_bottom` mirrors it: 1→.9 over 220ms and alpha out over 150ms, both decelerate.
- **Web:**
  - `.shortcut-popover` (`sesl-skin.css:275–276`) should use `--sesl-ease-decelerate` in and `--sesl-ease-accelerate` out at 150ms.
  - `.ui-toast` borrows DropDownUp (an inference; the system Toast animation is framework-owned). The site's entry is correct (`ui.css:293`), but exit is fade-only. Exit should be `scale(.9)` over 220ms plus a 150ms fade, both `--sesl-ease-decelerate`, with `EXIT_DURATION` = 220 in `Toast.tsx:13`.

### 3.4 Dialog enter/exit and predictive back

**Phones** (`anim/sesl_dialog_enter.xml`, `sesl_dialog_exit.xml`):

- Enter: translateY from **+100** to 0 over 300ms `sine_out_80`, alpha 0→1 over 150ms `sine_out_80`.
- Exit: translateY 0→+100 over 300ms `sine_out_80`, alpha 1→0 over 100ms (default interpolator).
- `fromYDelta` references `@integer/sesl_dialog_enter_anim_duration` (= 100). An integer delta is an absolute **device-pixel** value. Converted to dp, that is ~38dp at 2.625×, 33dp at 3×, 29dp at 3.5×.
- The site's 38px (`ui.css:304–305`) corresponds to 2.625×. **Recommend:** keep 38px (or 36px, aligned with the predictive-back distance) as `--sesl-dialog-offset`, and label it a density-dependent approximation.

**Tablet, sw600dp** (`anim-sw600dp/sesl_dialog_*`):

- The decoded tag is `<translate>`, but it carries `fromXScale=.95` scale attributes, linear, 350ms, with alpha 150ms in / 100ms out.
- A `<translate>` ignores scale attributes, so the effective motion is **fade only**.
- **Inference:** the intent was likely scale .95→1. On the web at ≥600px, use a fade only (faithful) or scale .95 over 350ms linear (intent). Do not reuse the phone's slide, which the site currently does.

**Predictive back:**

- `r.java:190–196` maps progress through `DecelerateInterpolator(1.5)` and translates the dialog **down** by `p′ × 36dp`. It moves on Y only; there is no scale.
- The motion starts only when the swipe edge is not `EDGE_NONE` (`o.java:78–88`).
- Cancel animates X and Y back to 0 over **100ms fast-out-slow-in** (`a4/z.java:24–36`, `o5/a(1)` = the FastOutSlowIn table).
- Commit calls `cancel()` (`r.java:51–54`), so the normal exit continues from the dragged offset.
- The drawer uses the same helper with X = 90dp (DIM:2389).
- **Web:** there is no general browser predictive-back API. A swipe-down-to-dismiss gesture on mobile dialogs could reuse `translateY = 36px × (1−(1−p)³)` with a 100ms cancel. Optional.

### 3.5 Page (fragment) open/close, pop-over, RTL, hierarchy up

**XML** (`anim/sesl_fragment_*`):

| Animation | Translate | Alpha |
|---|---|---|
| Open, entering page | X 100%→0, 450ms `(.22,.5,0,1)` | — |
| Open, exiting page | 0→−33.3%, 450ms same curve | 1→0, 150ms linear |
| Close, entering page | −33.3%→0, 400ms `(.22,.25,0,1)` | 0→1, 150ms linear |
| Close, exiting page | 0→100%, 400ms | — |

- `_rtl` variants mirror the signs.
- The `animator/sesl_fragment_*` files are empty `<set/>` markers. `SeslFragmentTransitionHelper` builds the motion in code (lines 321–339), with the same values plus layout-margin geometry.
- Close motion uses `(.22,.25,0,1)` when the helper's first flag is true, otherwise **linear** (lines 322, 327). **Inference:** the linear branch is the predictive-back seeking path, driven by back progress (`DefaultSpecialEffectsController:285–310`). `getProgress` (lines 390–393) compresses progress >0.5 into 0.5–0.6, so a page never travels more than 60% before commit.
- The close-enter fade is added only when committed (`z && !z2`).

**Pop-over** (large-screen pop-over fragments, `animator/*_pop_over`):

- Open enter: scale .95→1 over 350ms `(.4,.6,0,1)`, alpha 0→1 over 150ms linear.
- Open exit: alpha 1→0 over 150ms linear after a 150ms delay.
- Close exit: scale 1→.95 over 200ms `sine_out_33`, alpha 200ms linear.
- Close enter: instant.

**Hierarchy up / activity close:** entering screen translateX −120dp→0, exiting 0→100%, both 400ms `(.22,.25,0,1)`. Activity open slides out by −120dp, not −33%.

**Web:**

- `app/styles/sesl-motion.css` matches the phone values.
- Missing: RTL mirroring. Add `html[dir="rtl"]` keyframes or use `translate: calc(var(--sesl-dir) * 100%)`.
- Missing: a pop-over variant for wide layouts (e.g. ≥ 840px, where pages render as a centred column). Map it to `::view-transition-new(.sesl-popover-enter)`.
- Under reduced motion, crossfade (already done).

### 3.6 Switch

**Evidence** (`SwitchCompat`):

- Thumb travel: 300ms `(.22,.25,0,1)` from the current position (lines 253–261; the ThumbAnimation's 150ms is overwritten by 300ms).
- Track: on and off drawables crossfade with `alpha = thumbPosition × 255` (lines 710–726). The colour change follows the thumb exactly, including while dragging.
- Drag: release with position >0.5 means checked (lines 354–356); a fling also counts (`mMinFlingVelocity`).
- RTL inverts the position (lines 358–364).

**Thumb press** (`drawable/sesl_switch_thumb_selector_light.xml`, an animated selector):

- Pressed↔unpressed transitions animate the thumb scale **.25→.2 (×0.8)** over 200ms `(.4,0,.6,1)`, then reverse over 200ms.
- The stroke ring and fill scale together.

**Halo:** `drawable/sesl_switch_recoil_background_*` is a `SeslRecoilDrawable` with radius **13.5dp**, using the recoil highlight timings from §3.1.

**Web** (`ui.css:162–184`, `Switch.tsx`):

```css
.ui-switch-thumb { transition: transform var(--sesl-duration-switch-thumb) var(--sesl-ease-standard),
  scale var(--sesl-duration-switch-press) var(--sesl-ease-switch-press),
  box-shadow var(--sesl-duration-recoil-release) var(--sesl-ease-sine-out-33); }
.ui-switch-indicator { transition: background-color var(--sesl-duration-switch-thumb) var(--sesl-ease-standard); }
.ui-switch:is(.is-active,.is-pressed) .ui-switch-thumb { box-shadow: 0 0 0 13.5px var(--sesl-state-pressed-on-surface);
  transition-duration: var(--sesl-duration-switch-thumb), var(--sesl-duration-switch-press), var(--sesl-duration-recoil-press);
  transition-timing-function: var(--sesl-ease-standard), var(--sesl-ease-switch-press), linear; }
```

Use the individual `scale` property so press-scale and travel have separate curves. While dragging, set the track's on-colour opacity from the drag position (the knob-x ratio).

### 3.7 Checkbox and radio

**Checkbox** (`drawable/sesl_btn_check.xml` animated selector, using `sesl_btn_check_to_on_024` and its reverse `_002`):

- Outer ring scale ×1→×0.8 over 133ms `(.5,0,.82,1)`, then ×0.8→×1 over 150ms `(.1,0,.12,1)`. Total ≈ 283ms.
- Inner fill A shows at 66–132ms (66ms linear fade-in). Fill B is solid from 116ms.
- The tick path is stepped frame-by-frame (≈16ms steps) from about 82ms to 115ms (first stroke) and 149ms to 300ms (long stroke).
- Unchecking plays the exact reverse.

**Radio** (`sesl_btn_radio_to_on_024`):

- The off ring dips the same way (133ms + 150ms) and its stroke vanishes at 116ms. The on-colour ring takes over, dipping 150ms + 133ms.
- The inner dot scales 0→full over **233ms after a 50ms delay** with `(.365,.483,0,1.215)` (overshoot). Off is the reverse.

**List-mode variants** (`anim/sesl_list_checkbox_*`, `sesl_radio_to_on_circle_*`) are declared in `public.xml` but have no consumer in this APK (likely resource-shrunk). Values, for selection-mode checkboxes (medium confidence):

- To checked: circle radius 31→26 over 133ms `sine_out_70`, then the check mark morphs over 133ms and holds 66ms (≈ 333ms total).
- To unchecked: `sine_in_70`, mark 66+133ms, circle 31 after a 200ms hold.
- List radio: dot 0→1.1→1 (133 + 66ms `sine_out_70`) after a 133ms hold; outline ×0.85 then back (133 + 200ms).

**Web:**

```css
.ui-radio { transition: scale 0ms; }
.ui-radio:checked { animation: sesl-ring-dip 283ms both; }
@keyframes sesl-ring-dip { 0% { scale: 1; animation-timing-function: var(--sesl-ease-check-dip); }
  47% { scale: .8; animation-timing-function: var(--sesl-ease-check-settle); } 100% { scale: 1; } }
.ui-radio::after { transition: transform 233ms var(--sesl-ease-radio-dot) 50ms; }
```

For checkboxes, animate an SVG tick with `stroke-dashoffset` using `steps()` that match the 16ms frame stepping, or a smooth linear stroke (approximation).

### 3.8 Progress and loading

- **Dot spinner** (`drawable/sesl_progress.xml` → `sesl_progress_indeterminate_circle_anim1–9`):
  - The group rotates 0→354° every **983ms**, linear (`interpolator2` = `(0,0,0,0)`, which is linear).
  - Each dot travels in from 35→15 over 500ms `sine_in_out_70`, then out 15→35 over 483ms `(.34,0,.31,.97)`.
- **Gradient dot spinner** (Cloud Sync / Voice `progress_dot*`):
  - Cycle 2000ms; rotation 0→720° linear.
  - Cluster scale 1 hold 633ms → 2 over 466ms `(.499,0,.765,1)` → 1 over 700ms `(.091,0,0,1)`.
  - Dot paths 633/466/700ms; alpha 1→.45→1.
  - The site's `LoadingAnim.tsx` + `oneui-spinner.ts` port this; fix `E_A13` (§4).
- **Indeterminate linear bar** (`sesl_progress_bar_indeterminate_*_transition`): 2000ms translate along a path with `(.54,0,.38,1)`. Line heads/tails use `sesl_easing_sine_in_out_80/90` with 350–666ms holds.
- **Determinate:** value changes animate over 80ms `DecelerateInterpolator` (`SeslProgressBar:314–317,778–784`). The gradient shimmer uses 2000ms `(.3,.2,.7,.8)` (lines 473, 710–714).
- **Web:** for the progress bar `width`/`scale`, use `transition: 80ms var(--sesl-ease-decelerate)`. For an indeterminate bar, use a 2000ms infinite translate with `--sesl-ease-progress-linear`.

### 3.9 Seekbar

- Thumb AVD: pressed scale 1.176→1.29 over **533ms**; unpressed 1.29→1.176 over **133ms**, both fast-out-slow-in (`anim/sesl_seekbar_thumb_*`).
- Expanding track: pressed and released both 250ms `sine_in_out_80` (`SeslAbsSeekBar:1935–1962`).
- Legacy thumb radius: press 100ms linear, release 300ms `sine_in_out_90` (lines 225–255).
- Level snap: 300ms `sine_in_out_90` (line 1494). Mute: 62ms linear (line 526).
- **Web** (if a range control is added): `input[type=range]::-webkit-slider-thumb { transition: scale 133ms var(--sesl-ease-fast-out-slow-in) }`, with `:active` → 533ms.

### 3.10 Tabs, bottom navigation and chips

- **Tabs** (`SeslTabRoundRectIndicator`):
  - Selecting a tab shows or hides indicators instantly (`a()`/`b()`, 0ms).
  - Press `c()`: scale 1→.95 over 250ms standard, plus alpha 0→1 over 100ms linear when not selected.
  - Release `d()`: .95→1 over 350ms standard.
  - **No sliding indicator.**
- **Bottom navigation:** the menu view's `AutoTransition` has duration **0** (`ji2.java:144–149`). Twidget notes that the SESL release provides only a press ripple for floating items (TW `SESL9_PROTOTYPE.md:167`). Selection is therefore an instant state swap plus the recoil highlight. Item shape: `bottom_navigation_item_shape` (radius 26dp).
- **Chips:** 450ms `(.22,.25,0,1)` (INT:87). The chip implementation class was not found. **Inference:** it covers chip width and close-icon changes, not colour.
- **Expansion chevron:** rotate 0→180° over 300ms standard (`drawable/$up_down_transition__0`). The M3 split-button chevron (200ms overshoot, tension 1) is a Material resource, not SESL.
- **Web:**
  - The mobile and desktop nav indicators (`shared.css:1792–1968`, `2125–2155`) glide over 560ms with `(.4,0,.2,1)`. Under `data-sesl-redesign`, either make the selection instant and add tab press-scale (.95, 250/350ms), or keep the glide as a declared site flourish retimed to 350ms `--sesl-ease-standard`.
  - Chips: keep 450ms for size/colour; a colour change of 450ms is an acceptable inference.

### 3.11 Lists: item add/remove/move, last item, index tip, selection

- **DefaultItemAnimator** (SESL overrides):
  - Remove: alpha →0 over **100ms**.
  - Add: alpha →1 over **200ms**, delayed **100ms** if removes, moves or changes are pending.
  - Move: translate over **400ms `(.4,.6,0,1)`**, starting together with removes (`mEnableRemoveDelay = false`).
  - Change: crossfade plus translate, 400ms, same curve.
  - Add/remove use the reset default interpolator (AccelerateDecelerate) (lines 121–127).
  - Rows tagged `preferencecategory` skip add/remove motion.
- **Last item fill:** `RecyclerView:3620–3645` animates the bottom background edge over 330ms when the last item is added or removed.
- **Index tip** (`SeslIndexTipView`):
  - Fade 150ms linear (line 296).
  - Width change 200ms `(.22,.25,0,1)` (line 316).
  - Text updates delayed 90ms (line 282).
  - Hides after a 450ms timer (line 432).
- **Selection-mode checkbox reveal:** no direct evidence in these sources. **Inference:** the checkbox appears through the list-checkbox AVDs (§3.7), while row content shifts as an item move (400ms `(.4,.6,0,1)`).
- **Web:**
  - Lists that add or remove rows (blog filters, search results) can use the View Transitions API with `view-transition-name` per row: `::view-transition-group(*.row) { animation-duration: var(--sesl-duration-item-move); animation-timing-function: var(--sesl-ease-move) }`.
  - New rows: `ui-fade-in 200ms var(--sesl-ease-accel-decel) 100ms`. Old rows: `ui-fade-out 100ms`.

### 3.12 Expand/collapse

- The `layout/sesl_expandable_container` ID exists in `public.xml:13872`, but the layout file and any consumer class are absent (shrunk). **Unknown.**
- Evidence-based composition:
  - Chevron 300ms standard.
  - Inserted rows animate as item adds (200ms fade, 100ms delay).
  - Following rows move over 400ms `(.4,.6,0,1)`.
  - The app-bar suggestion height uses 400ms standard (`animator/sesl_suggestion_appbar_height`).
- **Web:** use `interpolate-size: allow-keywords` with `transition: height 400ms var(--sesl-ease-move)` on `::details-content` / `.ui-expand`. Fade content over 200ms with a 100ms delay. Rotate the chevron over 300ms `--sesl-ease-standard`. Label this as inferred.

### 3.13 Go-to-top

**Show and hide** (`SeslGoToTopAnimationHelper`):

- Show: scale spring to 1 (stiffness 361, damping 1.0, start .94) and alpha to **1** (0.9 when not "blue enabled"). Alpha uses a linear `ValueAnimator` over 150ms (80ms on devices without the 3D-surface-transition floating feature).
- Hide: spring to .94 and alpha to 0. A running fade is cancelled from the current alpha; `playShow`/`playHide` are idempotent (lines 139–162).

**Scroll:**

- Scroll to top: 700ms (`NestedScrollView:86,1185`). The fade-in interpolator in the config is `SINE_IN_OUT_70`, fade-out linear.
- RecyclerView's "jump if needed" uses `(.22,.5,0,1)` (`LinearLayoutManager:174,1469–1481`).
- With `remove_animations` = 1 the scroll jumps instead (`RecyclerView:7747`).

**Web** (no current site implementation):

```css
.ui-go-to-top { opacity: 0; scale: .94; transition: opacity var(--sesl-duration-short) linear,
  scale var(--sesl-duration-spring-go-to-top) var(--sesl-ease-spring-critical); }
.ui-go-to-top[data-shown] { opacity: 1; scale: 1; }
```

Scroll: JS `requestAnimationFrame` over 700ms with `--sesl-ease-open`. CSS `scroll-behavior: smooth` timing is not controllable. Under reduced motion, use `scrollTo({ top: 0, behavior: 'instant' })`.

### 3.14 Snackbar (standard and suggestion)

**Standard** (`vh.java:90–102`, `uh.java:95–108`): slides from below by its height plus margin over 250ms (`motionDurationLong2` fallback) with fast-out-slow-in. Fade mode exits with 150ms linear.

**Suggestion** (pill, `vh.java:105–231`):

1. A 44dp circle (`sesl_design_snackbar_suggest_background_radius` × 2) rises with a spring (350 / 1.0). Its diameter grows toward 1.1 × 44dp with the same spring, and alpha 0→1 over 100ms linear.
2. When the diameter reaches 44dp, elevation is set to `sesl_figma_elevation_md`. The rise spring is retuned to 300 / 0.72 and settles to 0, and the width reveal (`li3`) springs 0→1 with 300 / 0.72.
3. Message and action fade in over 150ms after a 250ms delay.

**Exit** (`uh.java:116–131`): translateY +16dp (`sesl_design_snackbar_suggest_out_transition_height`) over 350ms `(.22,.25,0,1)`, with alpha →0 over 150ms linear.

**Web:** the toast or a future snackbar can use the circle-to-pill sequence:

- `clip-path: inset(0 calc(50% - 22px) round 22px)` → `inset(0 round 22px)`, 583ms `--sesl-ease-spring-elastic`.
- `translate` 494ms `--sesl-ease-spring-critical`.
- Text `opacity` 150ms with a 250ms delay.
- Exit: `translate: 0 16px` over 350ms standard, plus a 150ms fade.

### 3.15 App bar collapse and floating toolbar

See AB §5. Summary:

- Snap target uses .43 / .52 lifted thresholds (`AppBarLayout:2061`).
- Snap duration is `max(250, 0.4 × (3000 − |velocity|))`, capped at 450ms, or 0 if within 10px. Curve `SINE_OUT_80` (`AppBarLayout:1849–1873`).
- Lift elevation animates in 0ms (INT:4).
- 9.5 floating toolbar title: 150ms show / 100ms hide.
- Floating items: press springs to .88 (1200 / 1.0); release springs from .94 to 1 (650 / 0.65) (V `qa/y.java:695–702,1546–1550`). Fades use 80/150ms depending on the 3D-surface flag (V `qa/a.java:52–58`).
- **Web:** the TopAppBar pull-expand (`TopAppBar.tsx:261–263`, 260ms `(.2,.9,.3,1)`) is not SESL; follow AB P1. Floating capsule buttons (`.top-app-bar-icon`) could use `scale` .88 over 267ms `--sesl-ease-spring-critical` on press and 406ms `--sesl-ease-spring-bouncy` on release.

### 3.16 Other

| Element | Motion | Source |
|---|---|---|
| Action mode bar | fades in 150ms, out 50ms | `AppCompatDelegateImpl:163–164` |
| Switch bar | background colour changes over 350ms | `SeslSwitchBar:67` |
| ViewPager2 "suggestion paging" | container scales 1→.95 on drag and back on release, 400ms standard | `ViewPager2:855–868` |
| Fading edges | 300ms | `SeslFadingEdgeHelperImpl:106,194` |
| Date picker | fades over 250ms | — |
| Number picker | fades over 200ms (100ms delay); adjust-scroll `(.4,0,.3,1)` | `SeslNumberPickerSpinnerDelegate:995–1241` |
| Overscroll | SESL uses the platform stretch `EdgeEffect` (no SESL constants). WR's 0.4s `(.19,1,.22,1)` rubber band is invented | — |

## 4. Gap analysis against the current site

| # | Site location | Current | SESL | Fix |
|---|---|---|---|---|
| 1 | `app/components/oneui-spinner.ts:24` | `bez(.497, 1.399, .605, 1)` | controlY1 **1.0** | Change to 1.0 (bug: the alpha curve overshoots and clamps) |
| 2 | `ui.css:177` switch thumb | 350ms standard (travel) | **300ms** | `--sesl-duration-switch-thumb` |
| 3 | `ui.css:169` switch track | 150ms linear | follows thumb (300ms standard / drag ratio) | §3.6 |
| 4 | `ui.css:181–182` thumb press | .8 at 350ms standard; halo 13px | .8 at **200ms (.4,0,.6,1)**; halo 13.5px with 100ms linear in / 350ms sine-out-33 out | §3.6 |
| 5 | `ui.css:152–155` radio | 350ms standard dot | 233ms overshoot, 50ms delay, plus ring dip | §3.7 |
| 6 | highlight background (`ui.css:20,85`; `sesl-skin.css`) | 150ms linear both ways | 100ms linear in, 350ms `(.17,.17,.67,1)` out | add `--sesl-ease-sine-out-33` |
| 7 | `ui.css:87–90` row recoil | per-child centre | children scale about the row centre | single wrapper |
| 8 | `PressFeedback.tsx:11` | 150ms minimum press | 64ms Android (inference) | 100ms |
| 9 | `ui.css:224,226` menu fades | linear | AccelerateDecelerate | `--sesl-ease-accel-decel` |
| 10 | `ui.css:258,260` dialog ≥600px | same 38px slide | fade only (or .95 scale) | §3.4 |
| 11 | `ui.css:264` dialog exit alpha | linear | AccelerateDecelerate | minor |
| 12 | `ui.css:294`, `Toast.tsx:13` toast exit | fade 150ms | shrink .9 over 220ms plus 150ms fade, decelerate | §3.3 |
| 13 | `sesl-skin.css:275–276` shortcut popover | linear | decelerate-quad in / accelerate-quad out | §3.3 |
| 14 | `sesl-motion.css` page transitions | no RTL; no pop-over | `_rtl` variants; pop-over set | §3.5 |
| 15 | `shared.css:1792–1968` mobile nav pill | 560ms glide `(.4,0,.2,1)` | no selection motion; press-scale .95 | §3.10 |
| 16 | `TopAppBar.tsx:261–263` | 260ms `(.2,.9,.3,1)` pull-expand | snap SINE_OUT_80, 250–450ms | AB P1 |
| 17 | `ui.css:140` chip | 450ms colour | 450ms (property unverified) | keep |
| 18 | `sesl-tokens.css:336` `--sesl-ease-exit` | labelled "dialog exit, list popup" | interpolators unreferenced; dialog exit uses `sine_out_80` + default alpha | correct the comment |
| 19 | (missing) | — | go-to-top, list item animations, expand chevron, snackbar suggestion | new components / CSS |

The following already match SESL: recoil scales and timings (`ui.css:18–25`, `sesl-skin.css:58–95`); menu scale, durations and corner pivots; dialog phone timing; page open/close curves and durations; toast entry; spinner structure.

## 5. Reduced motion

SESL evidence:

- Every `ValueAnimator`/`Animation` follows `animator_duration_scale`. Springs read the same scale (`AnimationHandler:163,189`; `DynamicAnimation:308`). At 0 the animators end instantly; they do not crossfade.
- Samsung's "Remove animations" (`Settings.System remove_animations`) is checked explicitly by `RecyclerView:7747` and `NestedScrollView:281` to jump instead of smooth-scroll.
- `SeslDatePicker:1173` checks for scale 0; ViewPager2 suggestion paging turns off when animators are disabled (line 591).
- SESL visual-effect utilities read both settings (`DeviceSettingsUtil:27–34`).

Web guidance (`prefers-reduced-motion: reduce`):

1. Remove spatial motion: recoil scale, slides, menu/dialog scale and translate, springs, nav glide, chevrons (snap to the final rotation), page slides.
2. Keep state legible: colour and opacity state changes may run at ≤ 100–150ms linear, or instantly. The site's 1ms fades (`ui.css:308–314`) and 150ms crossfaded page transitions (`sesl-motion.css:31–34`) are acceptable. Instant is more SESL-faithful.
3. Smooth scroll (go-to-top, anchor jumps) becomes `behavior: 'instant'`.
4. Loading indicators: SESL stops AVDs under duration scale 0. The site already draws a static spinner frame (`LoadingAnim.tsx:52`). Keep an accessible label.
5. Do not use reduced motion to skip press *feedback*: keep the highlight colour change at 0–100ms.
6. Spring animations driven by JS must check `matchMedia('(prefers-reduced-motion: reduce)')` and set the final value directly.

## 6. Confidence and unknowns

High confidence:

- All interpolator values, XML durations, recoil, menu and dialog XML, fragment XML and helper, switch timing and track crossfade, item animator values, go-to-top spring, tab indicator, snackbar springs, and dialog predictive back.
- The spring `linear()` curves are analytic step responses (mass 1; Android `SpringForce` uses the same model). The settle threshold is 0.1%. Android ends slightly earlier, at `minimumVisibleChange × 0.75`, so durations may be 5–10% shorter on device.

Medium confidence:

- Checkbox/radio sub-timelines (pieced together from AVD targets; frame-stepped paths simplified).
- Exact tick timing.
- The list-checkbox AVDs (no consumer in this APK).
- Seekbar thumb mapping (two thumb systems coexist).
- The cubic approximation of AccelerateDecelerate (an exact `linear()` is given).

Inferences (labelled in the text):

- Tablet dialog intent (scale vs fade).
- Toast using DropDownUp.
- Chip 450ms applying to colour.
- Selection-mode checkbox reveal.
- Expand/collapse composition.
- The 64ms pressed-state duration (framework constant).
- `fromYDelta = 100` being absolute device pixels (Android `Animation` parses integer deltas as absolute values).

Unknown:

- `sesl_expandable_container` behaviour (layout stripped).
- `sesl_loading_progress_anim/rot_duration` consumers (750/3000ms; none found).
- `sesl_progress_rect*` consumers.
- Device fling feel.
- Bottom-navigation behaviour in newer apps that may add their own indicator.
- Whether One UI 9.5 system apps override `SeslGoToTopAnimationConfig` with the 3D-surface flag (on flagship devices fades are 150ms; elsewhere 80ms).

Not attempted: the phone is locked; no APKs were pulled because the local references were sufficient.

## 7. Prioritised implementation checklist

### P0: correctness bugs and cheap token fixes
- [ ] Change `E_A13` in `app/components/oneui-spinner.ts:24` to `bez(0.497, 1.0, 0.605, 1.0)`.
- [ ] Add the new tokens from §2.1–2.3 to `app/styles/sesl-tokens.css` (sine-out-33, move, switch-press, radio-dot, check-dip/settle, accel-decel, decelerate, accelerate, the three spring `linear()` tokens and the new durations). Correct the `--sesl-ease-exit` comment.
- [ ] Switch: 300ms travel, track colour tied to thumb, 200ms `(.4,0,.6,1)` press scale, 13.5px halo with recoil-highlight timings (`ui.css:162–184`).
- [ ] Highlight backgrounds: 100ms linear in, 350ms `--sesl-ease-sine-out-33` out (`ui.css`, `sesl-skin.css`).

### P1: faithful component motion
- [ ] Radio: ring dip plus 233ms overshooting dot with a 50ms delay.
- [ ] Toast exit: scale .9 over 220ms plus a 150ms fade (decelerate); `Toast.tsx` `EXIT_DURATION` = 220.
- [ ] Dialog at ≥600px: fade only (or .95 scale); keep the phone slide. Add `--sesl-dialog-offset`.
- [ ] Menu/dialog alpha: `--sesl-ease-accel-decel`; add centre-pivot menu variants and a 250ms list-popup exit for dropdowns.
- [ ] Page transitions: RTL keyframes; optional pop-over variant for wide layouts.
- [ ] Row recoil: scale a single content wrapper around the row centre; `MIN_PRESS_MS` = 100.
- [ ] Nav indicators under `data-sesl-redesign`: instant selection plus .95 press scale (250/350ms), or retime the glide to 350ms standard and document it as a site flourish.
- [ ] Tooltip/shortcut popover curves (decelerate in / accelerate out).

### P2: new patterns
- [ ] Go-to-top button: spring scale (486ms critical), 150ms fade, 700ms JS scroll on `--sesl-ease-open`, instant under reduced motion.
- [ ] List add/remove/move with View Transitions (200/100/400ms, 100ms add delay, `(.4,.6,0,1)`).
- [ ] Expand/collapse primitive: 400ms height on `--sesl-ease-move`, delayed content fade, 300ms chevron (labelled inference).
- [ ] Snackbar/suggestion pill: circle-to-pill elastic reveal and 350ms exit.
- [ ] Floating capsule press springs for top-app-bar icons (.88 press / bouncy release), JS-driven for retargeting.
- [ ] Optional mobile swipe-to-dismiss for dialogs using the predictive-back mapping.

### P3: verification
- [ ] Side-by-side screen recordings against a One UI 9.5 device at 60fps for the switch, radio, menu, dialog and page transitions. Confirm the tablet dialog behaviour and the go-to-top fade duration on the target device.
- [ ] Test reduced-motion and RTL paths for every item above.
