# SESL9 / One UI 9.5 lists, RecyclerViews and cards

Research-only snapshot, 2026-12-11. No application code was changed; this file is the only output.

## 0. Scope, sources and conventions

Primary authority is the SESL9 library as shipped inside the One UI 9.5 reference apps:

| Alias used below | Path | What it provides |
| --- | --- | --- |
| **VR** | `/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res` | Voice Recorder 21.5.95.41 resources (apktool). Authority for every `sesl_*` value. |
| **GS** | `/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources` | Gallery 9.5 jadx sources. Unlike Voice/Fast, the SESL classes keep their real names here (`SeslRoundedCorner`, `PreferenceFragmentCompat`, `SeslGoToTopController`, `SeslIndexTipView`…). |
| **VS** | `/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources` | Voice Recorder app code (selection mode, per-item cards). |
| **GR** | `/tmp/gallery95res/res` | Gallery 9.5 resources, decoded for this research with `apktool d -s -f …/apk95/gallery_95.apk -o /tmp/gallery95res`. **Ephemeral**: rerun that command if `/tmp` was cleared. |
| AAR | `~/.gradle/caches/9.8.0/transforms/*/transformed/{appcompat-1.8.0+1.0.38-sesl9,recyclerview-1.4.0+1.0.25-sesl9,indexscroll-1.0.2+1.0.2-sesl9}` | Cross-check of library values used by Twidget. Agrees with VR except the fast-scroll thumb (noted where relevant). |

Secondary: Twidget SESL9 ([`InsetPreferenceFragment.kt`](/Users/tjg/Development/XFollowerWidget-SESL9/app/src/main/java/com/tjg/twidget/ui/InsetPreferenceFragment.kt), [`docs/SESL9_PROTOTYPE.md` lines 289–338](/Users/tjg/Development/XFollowerWidget-SESL9/docs/SESL9_PROTOTYPE.md:289)) and the Desktop web imitation ([`webroot/style.css`](/Users/tjg/Desktop/webroot/style.css:380)). Webroot is **not** evidence of native values; its numbers (28px radius, 0.982 recoil, 18px titles) differ from SESL9 and are listed only to prevent them leaking into the port. The phone was not used; `Development/One UI Web` was not read.

Conventions: dp → CSS px and sp → CSS px (the site's existing convention, see [`sesl-tokens.css` line 289](/Users/tjg/Development/TJG-Website/app/styles/sesl-tokens.css:289)). Android `#AARRGGBB` is written as CSS `#RRGGBBAA`. "Phone" means width ≥ 251dp, because `values-w251dp` overrides list padding for practically every real phone; the base values only apply to watch-sized windows. **Inference** marks anything not read directly from code or resources.

---

## 1. Quick reference

### 1.1 List geometry ([VR `values/dimens.xml` 2513–2535, 2632–2640, 2686, 2786](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2513); [VR `values-w251dp/dimens.xml` 3–7](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values-w251dp/dimens.xml:3))

| Resource | Base (<251dp) | Phone (≥251dp) | Meaning |
| --- | --- | --- | --- |
| `sesl_list_item_padding_horizontal` → `listPreferredItemPaddingStart/End` | 12dp | **18dp** | Row start padding; subheader and caption inline padding |
| `sesl_list_item_padding_end` | 2dp | **8dp** | Row end padding (Preference rows use this, not 18dp) |
| `sesl_list_widget_start_padding` / `_end_padding` | 6dp / 14dp | same | Trailing widget frame (min width 32dp) |
| `sesl_list_icon_frame_width` | 44dp (min) | same | Leading icon frame minimum |
| `sesl_list_image_end_padding` | 9dp | **14dp** | Inside the icon frame, after the icon |
| `sesl_preference_item_icon_size` | 34dp max | same | Icon max width/height |
| `sesl_list_divider_inset` | 10dp | **16dp** | Divider inset from each side of the list |
| `sesl_list_divider_height` | 1px (`xhdpi`), **3px** (`xxhdpi`) | — | ≈1dp on typical phones ([VR `values-xxhdpi/dimens.xml` 3](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values-xxhdpi/dimens.xml:3)) |
| `sesl_list_preferred_item_height_small` | **52dp** | same | Min height of every Preference row |
| `sesl_list_preferred_item_height` | 58.5dp | same | SeekBarPreference min height |
| `listPreferredItemHeightLarge` | 80dp | same | Theme value ([VR styles 1667](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/styles.xml:1667)) |
| `sesl_preference_item_padding_vertical` | 12dp | same | Text block top/bottom padding |
| `sesl_preference_summary_padding_top` | 1dp | same | Title → summary gap |
| `sesl_preference_dot_frame_size` | 10dp | same | Dot badge frame; also title/summary end padding |
| `sesl_preference_padding_horizontal` | 10dp | same | Default left/right padding of the whole preference list (group inset from window) |
| `sesl_rounded_corner_radius` | **26dp** | same | Group corner radius |
| `sesl_list_subheader_padding_top/bottom` | 16dp / 8dp | same | PreferenceCategory |
| `sesl_list_subheader_min_height` | 20dp | same | Height of an *empty* category spacer |
| `sesl_list_caption_padding_top/bottom` | 8dp / 16dp | same | SeslPreferenceCaption |
| `sesl_switch_divider_height` | 1px | same | Vertical divider width in SwitchPreferenceScreen |

### 1.2 Type ([VR styles 451–466, 2598–2629](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/styles.xml:451); dimens 2515, 2527–2532, 2859–2860)

| Role | Size | Weight | Colour light / dark |
| --- | --- | --- | --- |
| Title (`textAppearanceListItem` → Subhead) | **17sp** | 400 | `textColorPrimary` = `#010102` / `#fcfcff` |
| Summary (`textAppearanceSmall` → `sesl_text_size_small` → `sesl_list_secondary_text_size`) | **12sp** | 400 | `textColorSecondary` = `#848487` / `#a3a3a7` |
| Value summary (app convention, §2.6) | 12sp | 400 | `#2e65d4` / `#598fff` |
| Subheader (ListSeparator) | 13sp | 600 | `#848487` / `#a3a3a7` |
| Caption | 12sp | 400 | `#848487` / `#a3a3a7` |
| Select-dialog / list-menu item | 17sp | 400 | `#010102` / `#fcfcff`, disabled α 0.4 |

The 12sp summary is confirmed in both VR and the appcompat SESL9 AAR (`sesl_list_secondary_text_size 12sp`). Voice Recorder's *own* recording rows use 14sp (`listrow_summary_text_size`, [VR dimens 1160](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:1160)); that is an app row, not the Preference default.

### 1.3 Colour roles ([VR `values/colors.xml` 1192–1216, 1263, 1280–1283, 1324–1325, 1383–1384](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1192); tokens 153–166, 191, 204–205, 226–230, 297–377)

| Role | Light | Dark | Existing site token |
| --- | --- | --- | --- |
| Page / rounded-corner fill (`roundedCornerColor` = `sesl_round_and_bgcolor`) | `#f3f3f5` (gray_05) | `#010102` (gray_100) | `--sesl-sys-background` |
| Group/row surface (Voice `listRow_item_layout_bg`) | `#fcfcff` | `#17171a` | `--sesl-sys-surface` (site uses `--sesl-content-surface` = `--container-background`, `#fff` / `#17171a`) |
| Divider (`sesl_list_divider_color` = outline_low) | `#e4e4e7` | `#3a3a3d` | `--sesl-sys-outline-low` |
| Switch-screen vertical divider (`switchDividerColor` = outline) | `#ccccce` | `#636368` | `--sesl-sys-outline` |
| List press highlight (`sesl_list_ripple_color`) | `#0000001a` | **`#ffffff29`** (pressed_on_color_dark) | light = `--sesl-state-pressed-on-surface-light`; dark = `--sesl-state-pressed-on-color-dark` |
| Focus stroke inner colour | `#598fff` (primary_40) | `#387aff` (primary_50) | `--sesl-sys-primary-high` (accent-mapped) |
| Dot / menu badge | `#e65b17` | `#e65b17` | `--sesl-sys-orange` |
| Index tip fill | `#fcfcff` @ 92% | `#3a3a3d` @ 92% | — |

---

## 2. Preference family

### 2.1 Shared row anatomy

Evidence: [VR `layout/sesl_preference.xml` 2–16](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/layout/sesl_preference.xml:2); binding in [GS `androidx/preference/Preference.java` 572–666](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/preference/Preference.java:572).

```
[18 start pad][icon frame ≥44: icon ≤34 + 14 end pad][text block, weight 1, 12 top/bottom pad][widget frame ≥32: 6 start, 14 end pad][8 end pad]
```

- Root: horizontal, `gravity=center_vertical`, `minHeight=52dp`, `background=?listChoiceBackgroundIndicator` (recoil highlight), `foreground=?seslListChoiceBackgroundIndicatorFocusStroke` (focus stroke).
- With a 34dp icon on a phone the frame is max(44, 34+14) = **48dp**, so text starts **66dp** from the group edge (18+48). Without an icon the frame is `gone` and text starts at 18dp. `iconSpaceReserved` makes it `invisible` instead (keeps 48dp).
- Title: 17sp, `maxLines=5`, ellipsis end, `paddingEnd=10dp` (room for the dot). Summary: 12sp, `maxLines=10`, 1dp top padding, `paddingEnd=10dp`. The summary is `gone` when empty, so one-line and two-line rows share the same 52dp minimum and simply grow (12+title+1+summary+12).
- Trailing widget content is vertically centred within the full row height.
- Non-selectable rows that have a summary copy the summary colour into the title (`!isSelectable() && isEnabled()` branch, Preference.java 615–617). So information-only rows render a grey title.
- Disabled: whole view tree disabled, colour selectors drop to α 0.4 (`sesl_disabled_color_alpha`, [VR dimens 2370](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2370)).

**Web:** `.ui-row` already models this. Proposed tokens (in `sesl-tokens.css`, next to the radius block):

```css
--sesl-list-padding-start: 18px;      /* sesl_list_item_padding_horizontal, w251dp */
--sesl-list-padding-end: 8px;         /* sesl_list_item_padding_end, w251dp */
--sesl-list-widget-padding-start: 6px;
--sesl-list-widget-padding-end: 14px;
--sesl-list-icon-size: 34px;
--sesl-list-icon-frame: 48px;         /* max(44, 34 + 14) */
--sesl-list-divider-inset: 16px;
--sesl-list-row-min-height: 52px;
--sesl-list-row-min-height-large: 58.5px;
--sesl-list-side-margin: 10px;        /* sesl_preference_padding_horizontal */
--sesl-type-list-secondary: 400 var(--sesl-font-size-3xs)/1.35 var(--sesl-font-family); /* 12sp */
```

Under 251px container width the start/end/inset values fall back to 12px / 2px / 10px (`@container (max-width: 250px)`).

### 2.2 Preference / PreferenceScreen (navigation) and information rows

Native: base layout above, no widget. A `PreferenceScreen` opens a destination; One UI shows **no chevron**. Information rows are `selectable=false` (no press state, no dividers next to them because `allowDividerAbove/Below` default to `selectable`, Preference.java 193–196).

Web mapping: `NavigationRow`, `ActionRow`, `InformationRow` in [Rows.tsx 74–96](/Users/tjg/Development/TJG-Website/app/components/ui/Rows.tsx:74). Use for Settings, About, Feature flags, Contact.

Gaps: padding (24px vs 18/8px), summary size/colour (14px `--sesl-text3` vs 12px on-surface-container-lowest), and `InformationRow` does not copy the summary colour into its title. Whether the site wants the grey information-title is a product choice; the native rule only applies when the row has a summary.

### 2.3 SwitchPreferenceCompat

Evidence: [VR `sesl_preference_switch.xml`](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/layout/sesl_preference_switch.xml:2); style [VR styles 3314–3319](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/styles.xml:3314).

- Same anatomy; the switch sits in the trailing widget frame (6dp start, 14dp end). The switch's visual end is therefore 22dp from the group edge (14 + 8).
- A second, initially `gone` `widget_frame` below the text (12dp bottom padding, 14dp end) holds the switch on its own line. This is the large-text / narrow layout. The trigger lives in Java not inspected here (**inference**: font scale or measured overflow).
- Whole row toggles.

Web mapping: `SwitchRow` ([Rows.tsx 118–128](/Users/tjg/Development/TJG-Website/app/components/ui/Rows.tsx:118)) plus the existing `@container (max-width: 320px)` wrap ([ui.css 102–109](/Users/tjg/Development/TJG-Website/app/styles/ui.css:102)). That fallback also changes padding to 20px, which is not native; keep the native 18/8 instead.

### 2.4 SeslSwitchPreferenceScreen (separate switch + vertical divider)

Evidence: [VR `sesl_preference_switch_screen.xml` 2–28](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/layout/sesl_preference_switch_screen.xml:2), widget [VR `sesl_switch_preference_screen_widget_divider.xml` 4–5](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/layout/sesl_switch_preference_screen_widget_divider.xml:4), class [GS `SeslSwitchPreferenceScreen.java`](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/preference/SeslSwitchPreferenceScreen.java).

- Trailing frame `switch_background` is its own focusable target; its widget frame has only **2dp** start padding (`sesl_list_switch_sreen_start_padding`), then the widget: a **1px × 22dp** vertical divider in `switchDividerColor` (`#ccccce` / `#636368`), then the switch with **13dp** start padding.
- Behaviour: the row body opens the `fragment` destination (the class logs a warning if none is set); `onClick()` and `callClickListener()` are no-ops so the body never toggles. Only the switch area toggles. Keyboard: on the row, ←/→ (keycodes 21/22) set off/on. Switch content descriptions copy the title.
- Large layout: a `gone` `switch_background_large` puts divider + switch (9dp start padding) under the text.

Web: **new `SwitchScreenRow`** in Rows.tsx: `<div class="ui-row" data-row-kind="switch-screen">` containing a `Link` (title/summary, navigation, full height) and a separate `Switch` button. Divider as `.ui-row-switch-divider { width: 1px; height: 22px; background: var(--sesl-sys-outline); margin-inline: 2px 13px; }`. Each half needs its own press highlight (**inference**: native draws the row recoil only for the half that was pressed, because the switch frame is a separate focusable view). Candidates: Settings rows whose toggle has a sub-page (e.g. motion or blur preference with detail page), Feature flags with a detail view.

### 2.5 CheckBoxPreference

Evidence: style [VR styles 3214–3216](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/styles.xml:3214), widget [VR `sesl_preference_widget_checkbox.xml`](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/layout/sesl_preference_widget_checkbox.xml:2). Base layout with a **trailing** checkbox (`?checkboxStyle`, not clickable/focusable; the row toggles).

Gallery's settings add a **leading**-checkbox variant ([GR `check_box_preference_layout.xml`](/tmp/gallery95res/res/layout/check_box_preference_layout.xml), [GS `BaseCheckBoxPreference.java` 23](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/com/samsung/android/gallery/settings/widget/BaseCheckBoxPreference.java:23)): single-line title after the checkbox and `seslSetDividerStartOffset(46dp)` (`check_box_preference_divider_padding_start`, 40dp base / 46dp at w250dp) so the divider starts under the title.

Web: **new `CheckBoxRow`** (trailing by default, `placement="leading"` option) with a `.ui-checkbox` primitive alongside `.ui-radio`. `RadioRow` currently puts the radio at the start, which matches Gallery's `RadioPreference` (also offset 46dp, [GS `RadioPreference.java` 30](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/com/samsung/android/gallery/settings/widget/RadioPreference.java:30)).

### 2.6 DropDownPreference / ListPreference (value summary in primary colour)

Evidence: [VR `sesl_preference_dropdown.xml` 2–19](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/layout/sesl_preference_dropdown.xml:2): the same row with a zero-size invisible `AppCompatSpinner` as the popup anchor. Dropdown popup items are inset 10dp (`sesl_list_dropdown_item_start_padding`, dimens 2518).

The blue summary is **not** library default. `Preference.onBindViewHolder` uses `textColorSecondary` unless `seslSetSummaryColor()` was called (Preference.java 586–597, setter 822–826). Samsung apps call it on value rows:

- Gallery: `settings_value_text_color` `#2e65d4` / `#598fff` ([GS `SettingFragment.java` 544, 649](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/com/samsung/android/gallery/settings/ui/SettingFragment.java:544); [`AutoAlbumSettingFragment.java` 60](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/com/samsung/android/gallery/app/ui/list/albums/pictures/setting/AutoAlbumSettingFragment.java:60) for a `DropDownPreference`; colours [GR colors 1074](/tmp/gallery95res/res/values/colors.xml:1074), [night 320](/tmp/gallery95res/res/values-night/colors.xml:320)).
- Voice: `color_palette_summary_settings_primary_text_color` `#2e65d4` / `#578fff` ([VS `PreferenceSettingFragment.java` 462](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/sec/android/app/voicenote/ui/fragment/PreferenceSettingFragment.java:462); [VR colors 511](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:511)).
- Red summaries mark warnings (Gallery `NoticePreference`).

These hexes equal the site's raw `--sesl-sys-primary-high-light/-dark`. Web: `ChoiceRow` ([Rows.tsx 97–116](/Users/tjg/Development/TJG-Website/app/components/ui/Rows.tsx:97)) already shows the current value via `.ui-row-value` in `--sesl-sys-primary-high`. Gap: value is 14px; native is 12sp (same size as a summary). Add `tone="value" | "warning"` on `description` rather than a separate slot, so one summary line exists, as natively.

### 2.7 SeekBarPreference

Evidence: [VR `sesl_preference_widget_seekbar.xml` 2–12](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/layout/sesl_preference_widget_seekbar.xml:2); style [VR styles 3284–3289](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/styles.xml:3284).

- `minHeight=58.5dp`; padding is `listPreferredItemPaddingStart/End` = **18dp both sides** (unlike other rows' 8dp end). No icon frame: a bare optional icon.
- Title: single line, marquee. Summary: max 4 lines. `SeslSeekBar` below the summary, full width.
- `showSeekBarValue=true` in the style, but the SESL layout has **no `seekbar_value` TextView** and `SeekBarPreference.java` never looks one up, so **no numeric value is shown**. `sesl_preference_seekbar_value_width` 36dp exists for app layouts. `updatesContinuously=false`: value commits on release.

Web: **new `SeekBarRow`** (`<input type="range">` styled as SeslSeekBar; seek bar visuals belong to the controls research). Candidate: reading-preference text size or line height in [`ReadingPreferenceControls.tsx`](/Users/tjg/Development/TJG-Website/app/blog/ReadingPreferenceControls.tsx).

### 2.8 EditTextPreference

Base row; the summary usually shows the current value (SimpleSummaryProvider). Opens an alert dialog with [VR `sesl_preference_dialog_edittext.xml`](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/layout/sesl_preference_dialog_edittext.xml:2): 24dp side padding, 18dp+18dp top, optional 12sp secondary message with 48dp gap, EditText offset −6dp. Web: `ActionRow` + `ConfirmDialog` with an input (a thin `EditTextRow` wrapper). No current site use; low priority.

### 2.9 PreferenceCategory, empty category, caption

Evidence: layouts [VR `sesl_preference_category.xml`](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/layout/sesl_preference_category.xml:2), [`_category_empty.xml`](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/layout/sesl_preference_category_empty.xml:2), [`_caption.xml`](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/layout/sesl_preference_caption.xml:2); styles [VR 2598–2629](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/styles.xml:2598); adapter [GS `PreferenceGroupAdapter.java` 179–186](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/preference/PreferenceGroupAdapter.java:179).

| | Category | Empty category | Caption (`SeslPreferenceCaption`) |
| --- | --- | --- | --- |
| Text | 13sp, 600, `sec`, 1 line, ellipsis | none | 12sp regular, multi-line |
| Padding | 16 top / 8 bottom, 18 start / 18 end | fixed height **20dp** | 8 top / 16 bottom, 18 / 18 |
| Background | `?roundedCornerColor` (page colour) | same | same |
| Accessibility | heading | not important for a11y | `setAccessibilityHeading(false)` |
| Corners | draws the neighbouring groups' corners (§3.2) | same | same (extends PreferenceCategory) |

The adapter swaps an untitled category to the empty layout automatically. Categories are not selectable, so no divider touches them.

Web: `CategoryHeader` / `Caption` ([Rows.tsx 45–57](/Users/tjg/Development/TJG-Website/app/components/ui/Rows.tsx:45)); CSS [ui.css 31–40](/Users/tjg/Development/TJG-Website/app/styles/ui.css:31). Gaps: inline padding 24 → 18; `.ui-subheader:empty` is 16px tall → must be **20px** (`height: 20px; padding: 0`).

### 2.10 Dot badge

[`sesl_preference.xml` 9–12](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/layout/sesl_preference.xml:9): a 10×10dp frame aligned to the **end of the title** (inside the title's 10dp end padding), dot 6dp oval `#e65b17` centred in it. The dot therefore sits 2dp after the last glyph and 2dp below the title's top. Disabled: α 0.4 (`sesl_preference_dot_color`). Content description `sesl_preferecne_badge_description` ("New" equivalent). Toggled with `setDotVisibility()` / `isDotVisible`.

Web: `.ui-row-dot` ([ui.css 69](/Users/tjg/Development/TJG-Website/app/styles/ui.css:69)) uses a 4px gap and `vertical-align: super`. Use `margin-inline-start: 2px; vertical-align: top; margin-top: 2px` (**inference** for exact baseline equivalence in CSS).

---

## 3. Rounded groups

### 3.1 How SESL draws corners

Evidence: [GS `SeslRoundedCorner.java` 41–138, 206–304](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/appcompat/util/SeslRoundedCorner.java:41).

SESL does not clip rows. It **paints page-coloured corner "chunks" on top** of square rows. Each chunk is a 26dp square filled with `roundedCornerColor` and masked by a smooth (squircle-like) path. Corner flags: 1 = top-left, 2 = top-right, 4 = bottom-left, 8 = bottom-right, 15 = all. `setRoundedCornerColor(corners, colour)` recolours individual corners (used when the area behind is not the page colour). The path spans about 1.28× the radius per side with continuous-curvature control points (`getTopLeftSmoothCornerPath`), and is adjusted once the radius approaches half the item height. Lisse's `squircle` with `smoothing: 0.6` in [CornerSmoothingManager.tsx 75–85](/Users/tjg/Development/TJG-Website/app/components/CornerSmoothingManager.tsx:75) is a close approximation (**inference**; not compared pixel by pixel).

### 3.2 Which item gets corners

Evidence: [GS `PreferenceFragmentCompat.java` 105–144, 404–419](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/preference/PreferenceFragmentCompat.java:105); [GS `SeslSubheaderRoundedCorner.java` 15–45](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/appcompat/util/SeslSubheaderRoundedCorner.java:15); [GS `PreferenceGroupAdapter.java` 179–182](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/preference/PreferenceGroupAdapter.java:179).

- Every `PreferenceCategory` gets `seslSetSubheaderRoundedBackground(15)`. `SeslSubheaderRoundedCorner` draws its "top" corners at the subheader's **bottom** edge, extending downwards (= the top corners of the group below), and its "bottom" corners at its **top** edge, extending upwards (= the bottom corners of the group above). So **the category, empty category or caption carries the rounding of the groups on both sides of it**. Rows themselves never know they are first or last.
- The list draws its own top-left/top-right corners at the padded list bounds (`mListRoundedCorner`, corners = 3), so the first group is always rounded at the top even without a category.
- End of the list: `RecyclerView.seslSetFillBottomEnabled(true)` paints the area below the last item in the subheader colour and, when `seslSetLastRoundedCorner(true)` (the default), draws bottom corners at the last item's bottom ([GS `RecyclerView.java` 2449–2467, 4242–4298, 7277–7290, 7393–7395](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/recyclerview/widget/RecyclerView.java:4242)). This only applies when the list cannot scroll in either direction; the fill top animates with item add/remove. `seslSetFillHorizontalPaddingEnabled` also fills the list's left/right padding.
- Twidget turns off the last corner and appends an empty `InsetPreferenceCategory` with bottom-only corners (4|8), so scrolling lists also end rounded ([`InsetPreferenceFragment.kt` 23, 53–62](/Users/tjg/Development/XFollowerWidget-SESL9/app/src/main/java/com/tjg/twidget/ui/InsetPreferenceFragment.kt:23)).

Web adaptation: CSS clipping is simpler and correct here: `.ui-group { overflow: hidden; border-radius: 26px }`, which the site already does ([ui.css 41–44](/Users/tjg/Development/TJG-Website/app/styles/ui.css:41)). The native rule maps to "every group is wrapped by headers/captions or list edges, so every group has four corners". Keep `ItemSection` as the unit. Do not port the painted-chunk technique: it would fight the page background on the website's blurred/gradient surfaces. Exception: a group sitting on a non-page surface (e.g. inside a dialog) needs no special colour handling on the web, because clipping does not depend on the backdrop.

### 3.3 Group surfaces in apps that are not preference lists

Voice Recorder 9.5 does **not** group recordings: each recording is its own card ([VR `adapter_list_standard.xml` 10](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/layout/adapter_list_standard.xml:10); [VR `drawable/recyclerview_item_voice_background.xml`](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable/recyclerview_item_voice_background.xml)): radius **22dp**, fill `#fcfcff` / `#17171a`, 10dp horizontal margin, 4dp bottom gap, recoil highlight with the same 22dp mask, 2dp elevation resource (`listrow_content_elevation`, raised while playing). Date-group headers above cards: 14sp medium, `#010102` / `#fcfcff`, min height 32dp, 8dp top margin ([VR dimens 1117–1125](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:1117)).

This "card per item" pattern is the native precedent for content lists with rich rows (blog posts with metadata), in contrast to grouped settings rows.

---

## 4. Dividers and item decoration

Evidence: decoration in [GS `PreferenceFragmentCompat.java` 83–163](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/preference/PreferenceFragmentCompat.java:83); drawable [VR `drawable/sesl_list_divider_light.xml`](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable/sesl_list_divider_light.xml); holder [GS `PreferenceViewHolder.java` 57–109](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/preference/PreferenceViewHolder.java:57).

- Drawn **below** an item when that item allows a divider below **and** the next item allows one above. Defaults equal `selectable`, so no divider next to categories, captions or information rows. After the last item: `allowDividerAfterLastItem` (default true; visually covered by the fill/corner).
- Geometry: an `inset` drawable, `sesl_list_divider_inset` on both sides (**16dp** phone), height `sesl_list_divider_height` (≈1dp), colour `#e4e4e7` / `#3a3a3d`. Bounds run from the list's padded left to padded right, plus `seslGetDividerLeftOffset()` on the start side (RTL-aware).
- **Library default offset is 0, including rows with icons.** Apps opt in: Gallery offsets checkbox/radio rows by 46dp so the divider starts under the text.
- It is drawn in `seslOnDispatchDraw`, i.e. over the item backgrounds. The press highlight does not hide it natively (**inference** from draw order; the site's 100ms fade-out on press is a webroot-style refinement and is harmless).

Web: [ui.css 71–79](/Users/tjg/Development/TJG-Website/app/styles/ui.css:71). Gaps: inset 24px → **16px** on both sides; the icon-row offset is `24+34+16 = 74px` and should be `calc(var(--sesl-list-padding-start) + var(--sesl-list-icon-frame))` = **66px** (text start; app convention). Also exclude dividers next to `data-row-kind="information"` rows to match native selectable rules (optional; current behaviour is visually acceptable).

---

## 5. Press, hover and focus states

Evidence: theme [VR styles 1316, 1384–1411](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/styles.xml:1384); drawable [VR `sesl_list_item_recoil_background_light.xml`](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable/sesl_list_item_recoil_background_light.xml); animators [VR `animator/sesl_recoil_list_selector.xml`](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/animator/sesl_recoil_list_selector.xml), [`sesl_recoil_card_selector.xml`](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/animator/sesl_recoil_card_selector.xml); [VR `anim/sesl_recoil_pressed.xml`, `sesl_recoil_released.xml`]; [VR integers 117–119](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/integers.xml:117); [GS `SeslRecoilAnimator.java` 26–28, 76–81, 151–197](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/appcompat/animation/SeslRecoilAnimator.java:26).

| State | Native |
| --- | --- |
| Pressed highlight | `SeslRecoilDrawable`, full-row black mask, colour `#0000001a` light / `#ffffff29` dark |
| Pressed scale | RecyclerView items: **children only**, scale **0.99**, pivot = **row centre** (each child is translated so the scale origin is the parent's centre). 100ms linear press; 350ms release `cubic-bezier(.22,.25,0,1)` |
| Card recoil (`seslMediumTouchAnimator`) | 0.98, same timing |
| Button recoil (`seslSmallTouchAnimator`) | 0.96 (in tokens already) |
| Focus | `SeslStrokeDrawable`: 3dp inner stroke, square (radius 0), shown only in `focused` state, `#598fff` light / `#387aff` dark |
| Hover | Mouse hover reuses the press highlight path via the recoil drawable (**inference**; no separate hover colour resource for lists was found) |
| Disabled | α 0.4; recoil disabled duration 100ms |

Web gaps vs [ui.css 81–95](/Users/tjg/Development/TJG-Website/app/styles/ui.css:81):

1. `> *` scales each child about its own centre, so the icon, text and switch shrink towards three different centres. Wrap row content in one `.ui-row-inner` (or set every child's `transform-origin` to the row centre) to match the native single pivot.
2. Dark press colour should be `#ffffff29` (`--sesl-state-pressed-on-color-dark`), not 20%.
3. Focus ring is 2px; native is 3px inset. Use `outline: 3px solid …; outline-offset: -3px` (keep ≥2px for WCAG).
4. Webroot's 0.982 scale and 120ms `cubic-bezier(0.2,0,0,1)` are not SESL9; keep 0.99 / 100ms linear / 350ms standard.

---

## 6. List menu items and select-dialog items

Evidence: [VR `sesl_list_menu_item_layout.xml`](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/layout/sesl_list_menu_item_layout.xml:2), [`_checkbox.xml`, `_radio.xml`, `_badge.xml`](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/layout/sesl_list_menu_item_badge.xml:2); [VR `sesl_select_dialog*.xml`](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/layout/sesl_select_dialog.xml:2); dimens 2728–2737, 2354–2355, 2538–2541; dialog list text style [VR styles 334–341](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/styles.xml:334).

| | List menu item (`ListMenuItemView`) | Select dialog: plain | Single / multi choice |
| --- | --- | --- | --- |
| Min height | 52dp | 52dp | 52dp |
| Vertical padding | 14dp | 14dp | 14dp |
| Horizontal | title 4dp each side | 4dp each side | start **−2dp**, check mark at end |
| Text | 17sp primary, 1 line marquee; optional 12sp shortcut below | 17sp | 17sp |
| Extras | optional leading radio/checkbox (`listChoiceIndicatorSingle/Multiple`), orange 6dp badge (7dp margins; 11sp count variant) | — | `CheckedTextView` check mark |
| Touch | — | `seslLargeTouchAnimator` (0.99 recoil) | same |

Select dialog list container: 20dp start/end padding, 16dp bottom (12dp landscape, 26dp `sw412dp-land`), 20dp bottom with no buttons, 24dp top with no title, **no dividers** (`listDividerAlertDialog=@null`). So plain items' text sits 24dp from the dialog edge and choice items' text 18dp. Secondary dialog text 13sp `#99999e`.

Web: popup menus are already covered by `Menu`/`.ui-menu-item` from `sesl_popup_menu_item_layout` (16px, 44px rows), which is a different, correct source for popups. **New `ChoiceList`** (single/multi) inside `ConfirmDialog` for "pick one of N" flows that should not be a popup (e.g. theme choice on narrow screens): 52px rows, 14px block padding, 17px text, trailing radio/check, no dividers.

---

## 7. Cards in Samsung apps

### 7.1 Gallery album grid: description **below** the thumbnail

[GR `recycler_item_mx_albums_image_grid_layout.xml`](/tmp/gallery95res/res/layout/recycler_item_mx_albums_image_grid_layout.xml); dimens [GR 56–65, 91–96, 843](/tmp/gallery95res/res/values/dimens.xml:56).

- Square thumbnail, corner radius **22dp** (`album_view_corner_radius_grid`; 12dp in the blur variant), placeholder `#ebebeb` light.
- Text below: start margin 6dp, title top 3dp / bottom 1dp, title **13sp** regular 1 line (`#252525` / `#e5e5e5`), count **10sp** (`#848487` / `#99999e`). New-badge dot after the title.
- Grid gaps: 5dp item offset each side (10dp between items), 10dp view side gap.
- Selection: checkbox top-start (8dp margins) over the thumbnail.

### 7.2 Gallery album list row: image + two lines

[GR `recycler_item_mx_albums_image_list_layout.xml`](/tmp/gallery95res/res/layout/recycler_item_mx_albums_image_list_layout.xml); dimens [GR 826–833](/tmp/gallery95res/res/values/dimens.xml:826): 90dp row, **68dp** thumbnail (radius 12dp, `album_view_corner_radius_list`), 10dp start gap, 12dp text side margin, title 17sp and count 13sp on either side of a vertical centre guideline (3dp gap). Selection checkbox before the thumbnail (16dp start / 4dp end).

### 7.3 Gallery stories: title **above** the image, or title **inside** the image

- Stories list ([GR `recycler_item_stories_image_layout.xml`](/tmp/gallery95res/res/layout/recycler_item_stories_image_layout.xml), dimens [GR 2699–2744](/tmp/gallery95res/res/values/dimens.xml:2699)): title row **above** the thumbnail (title 20sp semibold `#252525` / `#fafafa`, duration 13sp `#909090` / `#999999`, 52dp min title area, 14dp gap to image, 35dp more button with oval recoil). Image radius **26dp** (`stories_view_round_radius`), 210dp tall, 16dp gap between items, 66dp bottom padding per item. "NEW" badge top-end, play button 29dp bottom-end.
- Category/pinch grid ([GR `recycler_item_stories_category_image_layout.xml`](/tmp/gallery95res/res/layout/recycler_item_stories_category_image_layout.xml), [`stories_category_image_deco_layout.xml`](/tmp/gallery95res/res/layout/stories_category_image_deco_layout.xml)): title **inside** the image at the bottom, centred, over a bottom-to-top gradient **`#00000066` → transparent** ([GR colors 1128–1131](/tmp/gallery95res/res/values/colors.xml:1128); [`stories_pinch_item_lower_gradient.xml`](/tmp/gallery95res/res/drawable/stories_pinch_item_lower_gradient.xml)). Title 13dp weight 500 white, max 2 lines; subtitle 10dp white; 8dp bottom / 5dp side margins. Checkbox top-start 8dp; favourite and NEW top-end.
- Selected state on any thumbnail: a `#00000050` dim overlay (`selected_image_tint_color`, [GR colors 702](/tmp/gallery95res/res/values/colors.xml:702)) plus a checked box.

### 7.4 Horizontally scrolling card rows with a header

Gallery search categories ([GR `recycler_item_cardlist_layout_v2.xml`](/tmp/gallery95res/res/layout/recycler_item_cardlist_layout_v2.xml), [`search_category_card_header.xml`](/tmp/gallery95res/res/layout/search_category_card_header.xml), dimens [GR 1531–1544](/tmp/gallery95res/res/values/dimens.xml:1531)): header row = title **18sp semibold** (`#252525` / `#fcfcfc`) + count 18sp light (`#848487` / `#a5a5a5`, 9dp gap) + trailing chevron "View more", 24dp top margin, 18dp start / 24dp end, 6dp text start; the whole header uses `seslSmallTouchAnimator` and is the "see all" target. The horizontal list beneath has its own padding, `overScrollMode=never`, and go-to-top disabled. Story rows use a 5dp content side margin and 163dp creation cards (radius 22 → 12dp in the 8.5 variant).

### 7.5 Card recoil and density summary

| Card family | Radius | Text position | Press |
| --- | --- | --- | --- |
| Voice per-item card | 22dp | inside, on surface | recoil highlight (22dp mask) |
| Gallery album grid | 22dp (12 blur) | below | **Inference:** `seslMediumTouchAnimator` 0.98 (Gallery uses its own list view; exact animator not traced) |
| Gallery album list thumb | 12dp | beside | row highlight |
| Gallery story (list) | 26dp | above | — |
| Gallery story (grid) | 26dp area / category 22dp | inside, bottom gradient 40% black | — |
| Preference group | 26dp | n/a | row recoil 0.99 |

---

## 8. Long-press multi-select mode

Evidence: Voice Recorder [VS `ListSelectionAnimationHelper.java` 34–37, 111–200](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/sec/android/app/voicenote/ui/fragment/list/ListSelectionAnimationHelper.java:34); [VR `adapter_list_standard.xml` 5–12](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/layout/adapter_list_standard.xml:5); [VR `listrow_checkbox_layout.xml`]; library hooks [GS `RecyclerView.java` 7397–7399](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/recyclerview/widget/RecyclerView.java:7397).

- Checkbox reveal (enter selection): the checkbox container's width animates **0 → 32dp** with margins 0 → 4dp start / 6dp end (a ChangeBounds transition over the row, so title and metadata slide over), **400ms `cubic-bezier(.22,.25,0,1)`**; the checkbox scales **0 → 1** over the same 400ms curve; alpha **0 → 1, 150ms linear, 50ms delay**. Exit is the exact reverse; the container becomes `gone` when the transition ends. Group headers get the same animation with 4/4dp margins.
- Toolbar: list toolbar hides in 100ms; selection toolbar shows in 150ms after a 50ms delay (constants lines 34–37).
- Library gesture: `seslSetLongPressMultiSelectionListener` reports items while the finger drags after a long press (drag-select with edge auto-scroll); `Ctrl`/stylus-button variants also exist (`multiSelection`, lines 4745–4760).
- Selection highlight: Voice shows only the checkbox state (no row tint). Gallery dims selected thumbnails with `#00000050`.

Web: a `SelectableList` mode is only useful if the site gains bulk actions (none today). If added: `.ui-row-check { inline-size: 0; transition: inline-size 400ms var(--sesl-ease-standard), margin 400ms var(--sesl-ease-standard); }` and the checkbox `scale` / `opacity` as above. `--sesl-state-selected-on-surface` (already in tokens) is the right optional row tint (**inference**: not observed in Voice rows).

---

## 9. Go-to-top button

Evidence: config [GS `RecyclerView.java` 3760](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/recyclerview/widget/RecyclerView.java:3760); triggers 1853, 7048–7055, 7678–7683, 7720; [GS `core/widget/SeslGoToTopController.java` 160–172, 309–324, 543–552](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/core/widget/SeslGoToTopController.java:309); [GS `SeslGoToTopAnimationHelper.java` 23–25, 101–117](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/core/widget/SeslGoToTopAnimationHelper.java:23); [GS `SeslGoToTopAnimationConfig.java` 13–18](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/core/widget/SeslGoToTopAnimationConfig.java:13) (duration constant resolves to 150, `MOCRLang.GUJARATI = 150`); resources [VR dimens 2484–2487](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2484), [VR `drawable/sesl_go_to_top_light.xml`], colors 1194–1212.

- Geometry: **40dp circle**, centred horizontally in the list's padded width, **24dp above the bottom** (plus immersive/nav padding), elevation 4dp (`basic_token_sys_elevation_md`).
- Fill: `#fcfcff` light / `#3a3a3d` dark (`…_inner_round_*_v26`); blur variant uses the light fill and a `#ffffff1a` blur tint. Icon 40dp: chevron-up (`#010102` / `#fcfcff`) under a short horizontal bar (`#848487` / `#a3a3a7`). Recoil highlight on press.
- Show: on any vertical scroll or fling (either direction) when the list can scroll up; never while suppressed, never at the top, not when TalkBack/Universal Switch is on, not when the list is shorter than the 280dp overlay threshold.
- Hide: **1500ms** after scrolling stops (not while the fast scroller is active) and immediately once at the top.
- Motion: alpha fade **150ms** (80ms on devices without the 3D surface-transition flag); fade-in `cubic-bezier(.33,0,.3,1)` (`SINE_IN_OUT_70`), fade-out linear; target alpha **0.9** without blur, 1.0 with blur. Scale spring 0.94 → 1.0, damping 1.0, stiffness 361.
- Click: smooth scroll to top unless a listener consumes it.

Web: **new `GoToTop`** client component (portal, `position: fixed`, centred over the content column, `bottom: calc(24px + env(safe-area-inset-bottom) + <floating bar height>)` so it clears the mobile nav and blog search bar). Use `.ui-surface-floating` + `.ui-rim` for the blur case. Spring → `cubic-bezier(.22,.25,0,1)` 350ms scale is an acceptable approximation (**inference**). Candidates: blog index, long blog posts, playground. Respect `prefers-reduced-motion` (fade only, `scrollTo({ behavior: 'auto' })`).

---

## 10. Fast scroller, index tip and index scroll bar

**Fast scroller** ([VR dimens 2408–2416](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2408), [VR `drawable/sesl_fastscroll_thumb_alpha.xml`]): touch thumb 15dp × min 40dp (VR; the rev0 AAR says 23dp, VR is newer), 8dp end margin (AAR 10dp), visual thumb 3–5dp, 11dp extra touch area, 48dp minimum touch target, track vertical padding 26dp; pressed thumb shows a pill with up/down chevrons (#231f20 vector, 19×40dp). Background track colour `#5a5a5de6`. Hide after 1500ms; AOSP-derived show/hide fade 500ms ([GS `FastScroller.java` 395, 412](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/recyclerview/widget/FastScroller.java:395)). The full SESL fast scroller class was stripped from Gallery; its behaviour beyond resources is **medium confidence**.

**Index tip** (replaces the old side preview bubble; [GS `SeslIndexTipView.java` 102–103, 180, 208–228, 294–297, 316, 432](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/recyclerview/widget/SeslIndexTipView.java:102); [VR dimens 2501–2512](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2501)): a pill at the top centre, 6dp below the list top, height 29dp, radius 15dp, 14dp × 6dp padding, width 50–300dp, 20dp horizontal margin (phone), text 13sp `sec` 400 `#010102` / `#fcfcff`, fill `#fcfcff` / `#3a3a3d` at 92% alpha, elevation 4dp. Shows the section (`SectionIndexer`) of the first visible item while scrolling. Fade 150ms linear; width changes 200ms `cubic-bezier(.22,.25,0,1)`; text swaps after 90ms; hides 450ms after scrolling stops. Disabled below 400×442dp windows.

**Index scroll bar** (A–Z, `indexscroll` AAR): bar 15dp wide, 8dp side margin, 36dp top / 18dp bottom margins, 11dp text, background tint `#e9e9ec80` / `#3a3a3d99`, preview circle radius 35dp with 41dp text, 70dp from centre.

Web: the site has no long alphabetic lists. An **index tip** is the only one worth adding: on the blog index, show the month/year of the first visible post while scrolling (`IntersectionObserver`), using the values above. Skip the fast scroller and A–Z bar.

---

## 11. Empty states and loading

- Empty preference list: nothing special; the fill-bottom paints the page colour.
- Gallery `NoItemView` ([GS `NoItemView.java`](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/com/samsung/android/gallery/widget/NoItemView.java); [GR styles 3011–3033](/tmp/gallery95res/res/values/styles.xml:3011); dimens [GR 1233–1239](/tmp/gallery95res/res/values/dimens.xml:1233); colours [GR 241–242](/tmp/gallery95res/res/values/colors.xml:241), [night 92–93](/tmp/gallery95res/res/values-night/colors.xml:92)): vertically centred (bias 0.47) on the page, label **17sp** `#4d4d52` / `#ccccce` max 2 lines, description **13sp** `#848487` / `#a3a3a7`, +4sp line spacing, 10dp gap, centred, 45dp side padding, optional action button 16dp above. Initial translateY resource 25dp (enter animation; **inference**: fades/slides up). No card or panel behind it.
- Voice `fragment_empty_view` is a plain background view ([VR layout](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/layout/fragment_empty_view.xml)).
- Loading: no skeleton or shimmer component exists in SESL; apps use the SESL circular progress (`loading_progress_bar.xml`, `dialog_loading.xml`). Rows simply appear.

Web: **new `EmptyState`** (`label`, `description`, optional `action`), page-coloured, centred. Use for blog "No Posts Found" ([BlogPostsWithSearch.tsx 40–51](/Users/tjg/Development/TJG-Website/app/blog/BlogPostsWithSearch.tsx:40), currently a section header + panel) and the shop's unavailable/empty catalogue ([shop/page.tsx 39–51](/Users/tjg/Development/TJG-Website/app/shop/page.tsx:39)). Loading: keep content layout stable; a muted placeholder card is a web addition, not a SESL pattern (label it as such); the "Loading articles…" text can become the SESL progress circle.

---

## 12. Spacing between groups and responsive margins

- Between groups: a category (16 + 13sp line + 8 ≈ 41dp) or an empty category (**20dp**). Group → caption: 8dp then caption text then 16dp.
- List side inset: `sesl_preference_padding_horizontal` **10dp** ([GS `PreferenceFragmentCompat.java` 423–438](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/preference/PreferenceFragmentCompat.java:423)), no qualifier override found. Voice uses 10dp for card lists and **40dp** side margins at `sw600dp` (`list_margin_side`, [VR `values-sw600dp/dimens.xml` 26](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values-sw600dp/dimens.xml:26)); search lists use 50dp in landscape (dimens 2000).
- In-row values (18/8/16/48) do **not** grow on tablets; only the outer margin does.
- Large-text: switch rows reflow to the stacked layout (§2.3–2.4).

Web: `.ui-group` lives inside the site's page column, so the 10px inset is already provided by the page gutter on phones; on ≥600px the column width replaces the 40dp app margin. Recommend: `--sesl-list-side-margin: 10px` for full-bleed contexts (mobile settings) and no extra tablet margin inside the existing max-width column. Use container queries on `.ui-group` (it already sets `container-type: inline-size`) for the <251px fallback only.

---

## 13. Item-type catalogue for the website

| # | Item type | SESL source | Web component (existing / **new**) | Site sections |
| --- | --- | --- | --- | --- |
| 1 | Navigation row | PreferenceScreen | `NavigationRow` | Settings root, About links, Contact links |
| 2 | Information row (title + value summary) | non-selectable Preference | `InformationRow` | About (version/build), home facts list |
| 3 | Action row | Preference w/ click | `ActionRow` | Settings actions (reset, copy) |
| 4 | Switch row | SwitchPreferenceCompat | `SwitchRow` | Settings, Feature flags, reading prefs |
| 5 | Switch + sub-page row | SeslSwitchPreferenceScreen | **`SwitchScreenRow`** | Settings toggles with detail pages |
| 6 | Checkbox row | CheckBoxPreference (trailing) / Gallery leading | **`CheckBoxRow`** | Multi-option filters (blog categories) |
| 7 | Radio row | Gallery RadioPreference | `RadioRow` | Theme/appearance choice |
| 8 | Dropdown/value row | DropDownPreference + `seslSetSummaryColor` | `ChoiceRow` | Reading layout, sort order |
| 9 | Slider row | SeekBarPreference | **`SeekBarRow`** | Reading text size/spacing |
| 10 | Edit row | EditTextPreference | **`EditTextRow`** (ActionRow + dialog) | none yet |
| 11 | Category / empty / caption | PreferenceCategory, SeslPreferenceCaption | `CategoryHeader`, `Caption`, `ItemSection` | everywhere rows are grouped |
| 12 | Dot badge | `isDotVisible` | `dot` prop | "New" settings / feature flags |
| 13 | Choice list in dialog | sesl_select_dialog_single/multichoice | **`ChoiceList`** | narrow-screen choice dialogs |
| 14 | Content card, text inside (bottom gradient) | Gallery story category, Voice card | `BlogContentCard`, `ShopContentCard`, project app card → **`MediaCard variant="overlay"`** | Blog index, shop, design projects |
| 15 | Content card, text below | Gallery album grid | **`MediaCard variant="below"`** | Home "Popular articles" carousel, recent-posts carousel |
| 16 | Card row with header | Gallery search category card list | **`CardRowHeader`** + existing carousels | Home carousels ("Popular articles", projects) |
| 17 | Thumbnail list row | Gallery album list | **`MediaRow`** (68px thumb, 12px radius) | Publications or compact blog list (optional) |
| 18 | Grid tile | Gallery album grid / role cards | `MediaCard` in CSS grid, 10px gaps | Role cards, shop grid on desktop |
| 19 | Empty state | Gallery NoItemView | **`EmptyState`** | Blog no results, shop unavailable |
| 20 | Go-to-top | SeslGoToTopController | **`GoToTop`** | Blog index, long posts |
| 21 | Index tip | SeslIndexTipView | **`IndexTip`** (optional) | Blog index month/year |

Publications marquee is a logo strip; it is not a list type and should stay outside these primitives.

---

## 14. Gap analysis

### 14.1 `Rows.tsx` / `ui.css` (SESL mode)

| Area | Current | Native | Action |
| --- | --- | --- | --- |
| Row inline padding | 24px both (`--ui-row-padding-inline` = `sesl_horizontal_padding`, [ui.css 9](/Users/tjg/Development/TJG-Website/app/styles/ui.css:9)) | 18px start / 8px end + widget 6/14 | Split into start/end tokens; `sesl_horizontal_padding` is a dialog/app-bar value |
| Summary type | 14px, `--sesl-text3` (`#4d4d52` / `#ccccce`) | **12px**, `#848487` / `#a3a3a7` | New `--sesl-type-list-secondary`, colour `--sesl-sys-on-surface-container-lowest`; keep `--sesl-type-list-summary` (14px) for app-style rows |
| Value summary | separate 14px line | same single summary line, 12px, primary-high | Merge into `description` with `tone` |
| Leading gap | icon 34 + 16px gap → text at 74px | icon frame 48 → text at 66px | `gap: 0`; leading `inline-size: 48px; padding-inline-end: 14px` |
| Divider inset | 24px; icon rows 74px | 16px; icon rows 66px (app convention) | Update `::before` insets |
| Empty category | 16px | 20px | Fix `.ui-subheader:empty` |
| Subheader/caption inline padding | 24px | 18px | Token change |
| Press scale pivot | each child | row centre | `.ui-row-inner` wrapper |
| Dark press colour | 20% white | 16% white | Token swap for rows |
| Focus | 2px | 3px inset | Update outline |
| Narrow fallback | `max-width: 320px` → 20px padding | `<251dp` → 12px/2px, 10px divider inset | Replace values; keep switch reflow |
| Missing types | — | SwitchScreen, CheckBox, SeekBar, EditText, ChoiceList | New components (§13) |
| Dot | 4px gap, superscript | 2px gap, top-aligned | Minor |

### 14.2 Legacy `.list` skin and content cards

- [`sesl-skin.css` 31–61](/Users/tjg/Development/TJG-Website/app/styles/sesl-skin.css:31) repeats the 24px padding/inset; update together with `ui.css`.
- **Possible conflict (inferred from selector specificity; verify in a browser):** `BlogContentCard` renders `<a class="list blog-index-card">` inside `.list-group` ([ContentCards.tsx 85](/Users/tjg/Development/TJG-Website/app/components/ContentCards.tsx:85)). `:root[data-sesl-redesign] .list-group` (specificity 0,3,0) beats `.blog-posts-slide-wrapper .list-group` (0,2,0, [blog.css 1016–1021](/Users/tjg/Development/TJG-Website/app/blog/blog.css:1016)), so the blog grid may get a 26px rounded content-surface slab behind the cards and gaps. `:root[data-sesl-redesign] .list` (0,3,0) also beats `.list-group > a.blog-index-card` (0,2,1) for padding/min-height/radius, and the `a.list:active` rule scales the card's children by 0.99 while `.blog-card-container` also recoils 0.98 (double recoil). Fix by dropping the `list`/`list-group` classes from blog cards in SESL mode or adding `:not(.blog-index-card)`.
- Cards' radii: SESL skin forces 26px on story/design/shop/blog/role cards ([sesl-skin.css 72–79](/Users/tjg/Development/TJG-Website/app/styles/sesl-skin.css:72)) — matches Gallery stories (26) and preference groups. Gallery album/Voice cards use 22px; 26px is the defensible single value for large editorial cards. Small thumbnails in a future `MediaRow` should use 12px.
- Overlay gradients: blog card `rgba(0,0,0,.68)` + side gradient, story card `.76`, design project `.92` ([ContentCards.css 43–50, 154–166](/Users/tjg/Development/TJG-Website/app/components/ContentCards.css:43); [home.css story-card::after](/Users/tjg/Development/TJG-Website/app/styles/home.css:1179)). Native overlay is a single **40% black → transparent** bottom gradient. Large editorial titles need more contrast than Gallery's 13dp captions, so keep stronger gradients, but unify them through one token (`--sesl-card-scrim`) and drop the extra side gradient (**design inference**).
- Overlay type: card titles use 700 weight and text shadows; native overlay titles are 500 (stories grid) or bold 18dp (transitory); no text shadows. Body text inside cards at weight 600 is not native (summary text is 400).
- "Text below" option: the home "Popular articles" carousel (`story-card`, 320×240) and the recent-posts carousel (`CarouselContentCard`) are browsing rows like Gallery's album grid; a text-below `MediaCard` (title 13–17px regular, meta 12px secondary) would be more native and more legible over busy thumbnails. Product decision; both variants are native.
- Carousel headers: home section headlines are standalone `h2`s; native card rows put a tappable header (title + count + chevron) directly above the row (§7.4).
- Hover lift: home carousels still translate −4px on hover ([home.css 1207–1226](/Users/tjg/Development/TJG-Website/app/styles/home.css:1207)); the SESL skin cancels it (`sesl-skin.css` 9–21). Good.
- Home facts list ([home.css 2147–2225](/Users/tjg/Development/TJG-Website/app/styles/home.css:2147)): 28px radius, 85px rows, label 14px above value 18px semibold, 50% surface. Native equivalent is an `InformationRow` group (26px, 52px min, title 17px + summary 12px). Swap to `ItemGroup` + `InformationRow` with icons in SESL mode (Webroot's 32px coloured icon circles are an imitation detail, not SESL).
- Blog "No Posts Found" and shop empty catalogue use header + panel; native is a centred `EmptyState`.
- No go-to-top anywhere on the site.

---

## 15. Confidence and unknowns

High confidence (read directly): every dimension, colour and style value in §1–2, §6; corner/divider/fill mechanics (§3.2, §4); recoil parameters and the row-centre pivot (§5); selection checkbox animation (§8); go-to-top and index tip parameters (§9–10); Gallery card dimensions (§7).

Medium / inferred:

- What triggers the stacked switch layout (font scale vs measured overflow): Java not traced.
- Hover visuals for list rows on desktop pointers: no dedicated resource found; assumed to reuse the recoil highlight.
- Whether native press hides dividers: draw order suggests not; the site's fade is harmless.
- Gallery grid press animator: not traced (Gallery uses its own list view).
- Full SESL fast scroller behaviour: the class was stripped from Gallery; resources only. VR and the rev0 AAR disagree on thumb width (15 vs 23dp) and margin (8 vs 10dp); VR used.
- `NoItemView` enter animation beyond the 25dp translate resource.
- Lisse squircle vs SESL corner path: visually close, not pixel-compared.
- No device screenshots were taken (phone locked; not driven). Values are not verified at device-pixel level.

Not found / not applicable: a SESL skeleton/shimmer loader; a library-level "description below card" component (it is app layout); responsive in-row padding growth on tablets.

---

## 16. Prioritised implementation checklist

1. **Tokens** — add the `--sesl-list-*` block (§2.1) and `--sesl-type-list-secondary` to `sesl-tokens.css` / `sesl-typography.css`; set `--ui-row-padding-*` from them in `ui.css`.
2. **Row geometry** — `.ui-row` padding 18/8, leading frame 48px (no gap), trailing widget padding 6/14, divider inset 16 / icon 66, subheader/caption inline 18, empty category 20px; mirror in `sesl-skin.css` `.list` rules.
3. **Summary type** — `.ui-row-summary` and `.ui-row-value` to 12px; summary colour `--sesl-sys-on-surface-container-lowest`; single summary line with `tone="value|warning"`.
4. **States** — wrap row content in `.ui-row-inner` so recoil pivots at the row centre; dark row press `#ffffff29`; 3px inset focus stroke.
5. **Blog card skin conflict** — verify in a browser and stop `.list`/`.list-group` SESL rules applying to `.blog-index-card` (§14.2).
6. **`EmptyState`** — replace blog "No Posts Found" and shop empty/unavailable panels.
7. **`SwitchScreenRow`** and **`CheckBoxRow`** (+ `.ui-checkbox`) in Rows.tsx; add playground demos.
8. **`GoToTop`** for the blog index and long posts (40px, 24px gap, 150ms fade to 0.9, 1500ms auto-hide, hidden at top, reduced-motion fallback).
9. **Card unification** — `--sesl-card-scrim` single bottom gradient token, 400/500 overlay weights without text shadows, shared 26px radius; optional `MediaCard variant="below"` for home carousels; `CardRowHeader` (title + count + chevron) above carousels.
10. **Home facts list** — render as `ItemGroup` + `InformationRow` in SESL mode.
11. **`SeekBarRow`** for reading preferences (no numeric value label, commit on release).
12. **`ChoiceList`** dialog list (single/multi), 52px rows, no dividers.
13. Optional: `IndexTip` for the blog index; `MediaRow` thumbnail list; selection mode only if bulk actions appear.
