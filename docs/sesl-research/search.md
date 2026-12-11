# SESL9 / One UI 9.5 search research

Research-only snapshot, 2026-12-11. No application code was changed.

## Scope and evidence quality

Primary authority: the decompiled Voice Recorder **21.5.95.41** library implementation and its resolved APK resources. The accompanying Twidget audit identifies this as AppCompat **2.0.25-sesl9**, Core **2.0.18-sesl9**, Material **2.0.27-sesl9** ([backport audit, lines 3–12][backport]). Java names in Voice Recorder are partly obfuscated; method names below deliberately identify the exact recovered method, not an invented public API.

“SESL9” is not a single immutable version. The Gallery 9.5 `SearchView` still has a separate `search_plate_stroke_overlay` and a different bottom-search setup ([Gallery SearchView, lines 545–573][gallery-search]); Voice Recorder has the newer FAB, semantic renderer, and shared decorative inner rim. Prefer Voice Recorder for this website's requested 9.5 treatment. Do not combine old Gallery outline overlays with the newer rim by assuming they are the same effect.

Confidence: **high** for literal resource values, branches, and animation parameters below; **medium** for translating Samsung's rendering/IME machinery to browsers; **unverified** for device-pixel parity. The locked phone was not driven. No browser work, APK pulls, external searches, or reads of `Development/One UI Web` were needed. The supplied Desktop `webroot` imitation has settings labelled “Natural Language Search” and “AI search on home screen”, but no actual search field implementation in the searched HTML/JS/CSS; it is not evidence for native search.

Conventions: Android `#AARRGGBB` is explicitly converted to CSS `#RRGGBBAA` where alpha matters. Native dp → CSS px is the existing site's baseline convention; native sp → CSS typography should still respect browser zoom and user text preferences. A recommendation is a **web adaptation**, not an assertion about Android.

## 1. Mode matrix: do not treat every search input as the same plate

Evidence: [styles, lines 2540–2559][search-styles]; [SearchView constructor, lines 334–388 and 419–495][search-constructor]; [style selection helper, lines 14–43][style-helper].

| Mode | Native contract | Website mapping / gap |
| --- | --- | --- |
| Toolbar-embedded, no query background | `Base.Widget.AppCompat.SearchView`: `queryBackground = @null`, submit background null; text **21sp**. Light/dark are separate style cases. A toolbar's action-view collapse/back affordance is distinct from clearing text. | Use only for an actual search-mode toolbar, potentially `TopAppBar`; **do not** raise the existing backed bottom plate's text to 21px. The site currently does not replace the toolbar with search. |
| Backed search plate | A non-null `search_plate` background selects **17sp** in either theme. `SearchView.setBackground()` targets the inner plate, not the outer whole widget. | `FloatingSearchBar` / exported `BlogSearchControl`, and expanded `PostSearchBar`. The current blog plate already uses 17px through `--sesl-type-search`. |
| Bottom search | `Base.Widget.AppCompat.SearchView.Bottom` adds bottom background, circular clear drawable, `seslIsBottomSearchView=true`, `seslSearchViewApplyBlur=true`. 72dp preferred host, 52dp actual plate. Unfocused empty state shows a leading magnifier; focusing hides it and changes start padding. | Both floating site controls are closer to this mode than toolbar search. Existing blog plate keeps its magnifier and a fixed 12px flex gap in every state. |
| Bottom FAB → plate | `showAsFab=true` additionally supplies a **56dp circular button**, own background/blur/rim, and spring-driven expansion. Native `searchbar.xml` opts into this mode. | Mobile `PostSearchBar` already approximates it, but its expanded surface stays 56px high and uses fixed 250ms width motion. Blog search is always expanded; a blog FAB is an optional product decision, not a required library default. |
| Semantic search hint / text visual | Boolean `seslSemanticSearchTextVi` (attrs line 2084), recovered `SearchView.H(boolean)`: **15sp**, custom rainbow hint renderer, reveal + sheen; not enabled for ordinary search by default. | Do not put AI-coloured hints on ordinary substring search solely because the placeholder says “What are you looking for?”. `rankPostSections` is local ranking, not proof of native semantic capability. |

Voice Recorder application overrides matter: its main search explicitly applies **15sp** and medium typeface ([Searchbar, lines 539–588][app-search-config]), even beyond the generic mode-size selector. Its playback/find bar explicitly uses **17sp** ([PlaybackSearchBar, lines 430–499][playback-config]). Therefore app-specific screenshots are not sufficient evidence that all SESL bottom search uses 15sp.

Web adaptation: model `mode` (`toolbar` / `plate` / `bottom`), expansion, focus, non-empty query, and semantic-hint eligibility separately. Keep the existing `html[data-sesl-redesign]` / `useSesl()` boundary; preserve non-SESL behaviour. Current implementation evidence: [FloatingSearchBar.tsx lines 28–139][site-floating], [FloatingSearchBar.css lines 64–127][site-floating-css], [SESL skin lines 108–142][site-skin], and [query provider lines 16–49][site-provider]. Native main-app FAB opt-in is [searchbar.xml line 4][app-search-layout]; semantic attribute spelling is [attrs.xml line 2084][search-attributes].

## 2. Geometry and spacing

Exact resources: [values/dimens.xml, lines 2687–2713][search-dimensions]. No alternate search-dimension definitions were found in the supplied Voice Recorder configuration-qualified `dimens.xml` files.

| Resource | Exact value | Proposed token / use |
| --- | --- | --- |
| `sesl_search_plate_height` | 52dp | `--sesl-search-plate-height: 52px`; both expanded bars |
| `sesl_search_plate_radius_size` | 26dp | Alias `--sesl-search-plate-radius` to existing `--sesl-radius-xl` |
| `sesl_search_plate_margin` | 10dp top and bottom | `--sesl-search-host-padding-block: 10px`; explains 72dp bottom host, not a 72px visible plate |
| `sesl_search_margin_start`, `sesl_search_margin_end` | 0dp each in layout | Base host margins; bottom setup overrides horizontal margins |
| `sesl_search_bottom_horizontal_margin` | 10dp | `--sesl-search-bottom-margin-inline: 10px`; layout inset, not inner padding |
| `sesl_search_plate_padding_start`, `_end` | 16dp / 2dp | Base inner plate paddings; not all bottom states |
| `sesl_search_plate_bottom_padding_start`, `_end` | 20dp / 10dp | Bottom editing state after leading magnifier disappears |
| `sesl_search_plate_bottom_stroke` | 0.5dp | Recorded resource, **not proof** that Voice Recorder's newer plate draws this outline; see surfaces |
| `sesl_search_view_bottom_preferred_height` | 72dp | Bottom widget host |
| `sesl_search_view_preferred_height` | 64dp | Non-bottom preferred host, constrained by measure specs |
| `sesl_search_view_preferred_width` | 800dp | Preferred unconstrained measure, **not** a required fixed or maximum CSS width |
| `sesl_search_view_fab_size` | 56dp | `--sesl-search-fab-size: 56px` |
| `sesl_search_fab_radius_size` | 28dp | `--sesl-search-fab-radius: 28px` |
| `sesl_search_view_icon_width`, `_height` | 24dp × 24dp | `--sesl-search-icon-size: 24px` for plate magnifier |
| `sesl_search_view_text_min_height`, `_min_width` | 28dp / 160dp | Resource baseline; JS/Java layout also adjusts minimum width by device |
| `sesl_search_dropdown_item_icon_width` | 32dp | Suggestion leading icon column |
| `sesl_search_view_hint_sheen_band_width` | 140dp | Hint sheen, **not** plate shimmer |

Actual hierarchy and placement: [sesl_search_view.xml, lines 5–22][search-layout]. Plate frame is 52dp high and centred in the host, with 10dp vertical margins. Inner content order is **back/up → magnifier → weighted text → clear → submit → voice → more → 4dp spacer → submit area**. Back, magnifier, submit, voice and more are initially gone; library/application state decides visibility. Text has 4dp start padding; magnifier has 2dp end margin. Clear/submit/voice/more each have 6dp horizontal padding. Everything is vertically centred. The native layout uses relative start/end, including RTL.

Bottom-state padding comes from [SearchView.Q(), lines 925–937][search-bottom-state]: magnifier visible ⇒ 16dp start; magnifier hidden ⇒ 20dp start; end becomes 10dp. In the visible-magnifier state, the input's first text position is therefore **16 + 24 + 2 + 4 = 46dp** from the plate start, before any app back button. In editing state without magnifier/back it is **20 + 4 = 24dp**. These positions are derived from the explicit layout values, not screenshot measurements. Current `FloatingSearchBar` instead has a 20px icon and 12px global gap, so its hint alignment is not native.

The XML's 160dp input minimum is not universal: [SearchAutoComplete, lines 1706–1719 and 1775–1777][autocomplete] selects 256dp on ≥960×720dp landscape displays, 192dp for width≥600dp or the remaining ≥640×480dp branch, otherwise160dp. The small-device branch decompiles to an unrelated `R.styleable` numeric alias, resolved to **0xA0=160** in [R.java line 21163][input-width-alias]. Do not implement that symbolic name as a meaningful dimension. Web adaptation: retain `min-width: 0` inside constrained flex layouts, let the field use remaining space, and avoid horizontal overflow from a hard160px minimum.

Native collapsed FAB setup: [SearchView.K(), lines 783–816][fab-setup] uses 56×56dp, end gravity, **20dp end margin**, and 4dp elevation. Its animation expands toward host width minus **2×5dp**; those 20/5dp values are hardcoded dp conversions ([constructor lines 460–465][fab-springs]). Voice Recorder's outer app can add a separate `search_fab_margin_end=12dp` (dimens line 1974). Neither is evidence to replace the website's safe-area/navigation-rail positioning blindly.

## 3. Typography, colour, icons, cursor, focus

### Text and colour roles

Evidence: [search colours, lines 1290–1323][search-colours]; [gray palette, lines 153–165][gray-colours]; [constructor lines 334–383][search-constructor]; [font sizing, lines 706–720][semantic-sizing].

| Role | Light | Dark | Existing/proposed web role |
| --- | --- | --- | --- |
| Backed input text | `#010102` | `#FCFCFF` | Existing `--sesl-text1`; `--sesl-search-text-color` alias |
| Unbacked input text | `#010102` | `#FFFFFF` | Separate toolbar role if exact distinction is wanted; dark is not exactly `text1` |
| Ordinary hint, backed or unbacked | `#848487` | `#A3A3A7` | Existing `--sesl-text5`; force placeholder opacity 1 |
| Generic backed action icons | `#252528` | `#E9E9EC` | `--sesl-sys-on-surface-container-high` |
| Generic unbacked action icons | `#010102` | `#FCFCFF` | `--sesl-text1` |
| Leading plate magnifier | `#848487` | `#A3A3A7` | `--sesl-sys-on-surface-container-lowest` |
| Voice drawable's fill role | `#010102` | `#FCFCFF` | `--sesl-sys-on-surface-container-highest`; constructor's image colour filter can override drawable fill |
| Bottom clear circle fill | Android `#0D17171A` | Android `#1AFCFCFF` | CSS `#17171A0D` / `#FCFCFF1A`; existing `--sesl-sys-tone-on-tone` |
| Bottom clear cross | `#252528` | `#E9E9EC` | `--sesl-sys-on-surface-container-high` |

These are resolved **resource roles**, not a guarantee of every final app pixel. Constructor lines369–383 install an image-level colour filter on clear, submit, voice, more and search-button images; that can override multicolour drawable fills. Voice Recorder also replaces its clear drawable in `Searchbar.initCloseButton()` (lines389–408). Preserve circle/cross roles as the web interpretation, but final tinted native clear appearance needs screenshot confirmation.

Input typeface is native `"sec"` **weight 600** in the generic constructor, not 400. Current `--sesl-type-search` is `400 17px/1.3` ([site typography, line 42][site-type]); faithful generic parity needs a search-specific 600 weight. Voice Recorder's application applies its medium typeface afterward; do not infer a precise numeric weight from the word “medium” alone. Native `F()` caps Android font-scale multiplication at **1.3**. On the web, retaining zoom/text accessibility is a deliberate adaptation; do not cap browser zoom at 130%. Line-height 1.3 is the website's chosen approximation, not a recovered Android line-height.

Text sizes are **21sp unbacked / 17sp backed / 15sp semantic**; propose `--sesl-search-text-size-toolbar` aliasing `--sesl-font-size-2xl`, plate aliasing `--sesl-font-size-md`, semantic aliasing `--sesl-font-size-sm`.

### Icon artwork versus hit target

- Search artwork: [sesl_ic_search_api.xml, lines 2–4][search-icon], **24×24dp** viewport/size (via `sesl_action_button_icon_size`, dimens line 2037). Native path bounds roughly 3.5–20.9 on that viewport. The site's custom 20px icon is not the same size/artwork.
- Back/up: [sesl_ic_search_back.xml, lines 2–4][back-icon], **24×24dp**, 72×72 source viewport, chevron, `autoMirrored=true`. Initially gone inside the search plate; toolbar action-view collapse button is separately provided by Toolbar.
- Standard voice: [sesl_ic_voice_search_api.xml, lines 2–4][voice-icon], **16×20dp** artwork. Samsung Voice Input alternate: [sesl_ic_voice_search_svi.xml, lines 2–6][voice-svi], **24×24dp**. Do not force every microphone to 24px drawing bounds.
- Standard clear: [sesl_ic_clear.xml, lines 2–4][clear-icon], **24×24dp** cross artwork. Bottom clear: [sesl_ic_search_bottom_clear.xml, lines 2–5][bottom-clear-icon], a **24dp circular background** containing a smaller cross. Site clear buttons are currently 26dp-ish circles with 10px or 14px crosses; change visual disk to 24px, but preserve a usable larger interaction box.
- Action-button style supplies min-width **34dp**, default horizontal padding **10dp**, and min-height `?actionBarSize` ([styles lines 2213–2222][action-button-style], dimens lines 2037–2040). Individual search XML overrides 6dp padding for trailing buttons. Thus the 24dp artwork is **not** the complete tap target; clear's nominal horizontal content footprint is 24+6+6=36dp before any app margins. Web touch targets can be enlarged with transparent padding; no requirement to shrink interaction to a 24px circle.
- Voice, submit and more are conditional functional controls, not mandatory decorative icons. Native voice needs resolvable speech activity / supported Samsung keyboard; do not add a non-functional microphone to the site.

### Cursor and focus

The cursor drawable is a **2dp** rectangle tinted by `?colorPrimary`, zero inset ([sesl_text_cursor.xml][cursor], dimens lines 2848–2849). AutoComplete styles install it ([styles lines 2077–2104][autocomplete-styles]). Voice Recorder wraps both main and playback search in `SearchViewCursorColor`, setting `colorPrimary` to **`#0381FE`** (styles lines 3473–3475; colours line 457). There is no night override for that cursor resource in the supplied APK. Generic SESL search has a theme-driven cursor, not universally that fixed blue.

Web: set `caret-color: var(--sesl-search-cursor-color, var(--sesl-sys-primary))` on `.floating-search-input` and `.post-search-input`. Use `#0381fe` only if deliberately copying Voice Recorder's application theme; colour-customisable website roles are already a design choice.

Focus evidence: [SearchView.O(), lines 899–909][search-focus] forwards focused/empty drawable states; the newer plate background is a solid shape, so this alone does **not** establish an accent border on whole-input focus. Search action-button focus foreground is a centred **30×30dp circle with 3dp inner stroke**, active only for keyboard focus ([light focus drawable][focus-light], [dark focus drawable][focus-dark]). Colours resolve to light **`#598FFF`**, dark **`#387AFF`** (colour resources lines 1150–1151, primary palette lines 204–205). This is separate from the always-visible white decorative rim.

Web adaptation: use `:focus-visible` on icon buttons and clear/filter triggers; retain a visible field keyboard-focus cue without presenting it as a traced native full-plate outline. Avoid focus-triggered width changes being the only keyboard focus indication. SearchShortcutChip remains a web-only keyboard affordance; hide it for touch input as it already does. Preserve its noninteractive `<kbd>` and ⌘K/Ctrl+K/Esc labels ([site chip][site-chip]).

## 4. Semantic hint reveal and sheen: exact specification

Authority: [m4.java, lines 28–33, 112–121, 175–314, 400–531][sheen], [k4 update callbacks, lines 21–35][sheen-update], [aa.n end callback, lines 41–44][sheen-end]. `SearchView.H()` enables the renderer, calls font sizing and hint refresh, and starts it only if expanded ([SearchView lines 724–738][semantic-sizing]). This is not a general loading animation.

### Colour and compositing

1. Base rainbow is horizontal across the **measured, ellipsized hint text bounds**, not across the entire plate. Opaque stops evenly spaced at 0, 1/3, 2/3, 1: **`#7659EE`, `#3581FF`, `#31AFFF`, `#79CCCA`**.
2. Bright rainbow overlay has opaque evenly spaced stops **`#7825FF`, `#2AD2FF`, `#35FFFF`, `#32FFFF`** over the same bounds.
3. Bright overlay is masked by a **140dp band**, alpha stops **0 / 1 / 1 / 0** at **0 / .3 / .7 / 1**. Android colour ints are transparent white / opaque white / opaque white / transparent white.
4. A second white-glint text pass uses the same moving band with alpha **0 / 128⁄255 / 191⁄255 / 191⁄255 / 128⁄255 / 0**, at **0 / .3 / .4 / .6 / .7 / 1**.
5. Band matrix uses `preSkew(+1, 0, 0, hintHeight/2)` for LTR, **−1** for RTL: a slanted band, not a vertical stripe. Shader tile mode is CLAMP.
6. LTR band starts at `textLeft − bandWidth` and travels `(textWidth + bandWidth)` to `textRight`. RTL travels in reverse from `textRight`. Reveal clipping is also RTL-aware. The native base colour array is still left-to-right in the code; **do not automatically reverse its colours for RTL** just because the sweep reverses.

Web adaptation: an `aria-hidden` hint layer aligned to input font/padding, using clipped gradient text + a separately masked bright/glint overlay. Keep the real input's accessible name and placeholder; only make the visual placeholder transparent while the replacement is actually drawing. Do not shimmer the plate, icons, typed query, or screen-reader label. Recompute measured hint width after font/size/language changes. A simple moving white `background-position` gradient is an approximation, not a faithful reproduction of the two overlay passes.

### Timing

| Phase | Delay from start | Duration | Interpolator |
| --- | --- | --- | --- |
| Reveal clip 0→1 | 350ms | 500ms | `cubic-bezier(.6, 0, .83, .83)` |
| Sheen progress 0→1 | 600ms | 1300ms | `cubic-bezier(.3, .1, .7, .9)` |

Both animators start together. Reveal finishes at **850ms**, sheen at **1900ms** total. Sheen `repeatCount=0`: **no loop**. End callback removes the moving overlay, leaving the full static base rainbow hint.

Proposed new tokens: `--sesl-search-hint-sheen-band-width: 140px`, `--sesl-search-hint-reveal-delay: 350ms`, `--sesl-search-hint-reveal-duration: 500ms`, `--sesl-search-hint-sheen-delay: 600ms`, `--sesl-search-hint-sheen-duration: 1300ms`, `--sesl-search-hint-reveal-ease`, `--sesl-search-hint-sheen-ease`, plus `--sesl-search-hint-color-1`…`-4` and `--sesl-search-hint-bright-color-1`…`-4`. These colours are not day/night alternatives.

### Lifecycle rules

- Only enabled semantic mode, empty query, non-empty hint, and a drawable measured area qualify.
- Enable resets the “user has entered text” latch; native placeholder colour is saved, then set transparent for custom rendering.
- Expansion starts animation, or queues it until attach. It is not explicitly gated on focus; an expanded unfocused semantic field may draw it.
- First **non-empty** text change latches the renderer as consumed, cancels both animators, sets reveal to 1, and removes moving sheen. Whitespace counts as non-empty here, unlike submission's trimmed-text check.
- Clearing afterward does **not** replay it. Because semantic mode remains active and reveal is 1, the **static rainbow hint** returns.
- Collapsing cancels and resets reveal only if not already consumed. Reopening while still empty and never typed **can replay** the non-looping sequence. Thus “once per component lifetime” is **not** the Voice Recorder rule.
- Detach cancels timers/animators. Disabling restores saved ordinary hint colours and stops custom drawing; disabling then re-enabling resets the consumption latch.
- A hint refresh invalidates layout/colour state; it is not itself an unconditional replay command.
- Web reduced-motion adaptation: skip reveal/delays/sweep and expose the static ordinary or semantic hint immediately. This preserves usability without depending on Android animator behaviour.

Twidget's [Sesl95SearchView.kt, lines 202–273][twidget-search] is useful but **not exact authority**: it has a lifetime `played` latch, a simpler white-only band, and reverses the rainbow in RTL. Do not copy those shortcuts while claiming full native sheen parity.

Current site gap: neither control has a semantic mode or sheen. That is not a defect for ordinary search. Implement only if the product intentionally adds semantic hint treatment; no new search engine is implied by visual research.

## 5. FAB expansion/collapse and interruption

Primary evidence: [SearchView constructor, lines 460–495][fab-springs]; [SearchView.D(), lines 629–686][expand]; [G(), lines 500–525][crossfade]; [Q(), lines 939–970][search-bottom-state]; [v2 property adapter][spring-properties]; [w2 completion callback][collapse-completion]. Spring setter meanings are proven by [p4.k, lines 42–56][spring-force]: `b` is stiffness, `a` is damping ratio.

| Property | Native values |
| --- | --- |
| Width | **56dp → measured host width −10dp**; collapse reverses |
| Side margins | **20dp → 5dp**; collapse reverses |
| Initial compression | Uniform frame scale **1 → .88**, spring stiffness **1200**, damping **1** |
| Scale recovery | After **55ms**, **.88 → 1**, stiffness **420**, damping **1** |
| Width spring | Stiffness **439**, damping **.84** |
| Margin spring | Stiffness **361**, damping **1** |
| Minimum visible change | `.002` passed to all four spring animations |
| Outgoing icon/content fade | Alpha **1→0**, **100ms**, standard `cubic-bezier(.22,.25,0,1)` |
| Incoming content/icon fade | Alpha **0→1**, **150ms delay +150ms duration**, same easing |
| Collapse completion | When width is within **2 physical measured pixels** of FAB width, mark iconified and restore FAB layout |

Expansion fades FAB search button out and inner plate content in; collapse does the reverse. It cancels conflicting springs/crossfades and removes completion callbacks before changing direction. There is **no single native “250ms expand duration”**: shape motion is spring-based, content fades finish at 300ms. `L()` forces final expanded layout and focus without waiting for springs; animation-disabled expansion uses it. [a2.a, lines 100–106][scale-recovery] supplies the delayed scale recovery.

Geometry caution: collapsed **button** is 56dp circular with radius28; expanded plate is 52dp/radius26 inside its frame. Native animates frame width/margins/scale and crossfades button versus content; do not assert that it linearly interpolates radius28→26 or height56→52 using a named duration.

Web adaptation for `.post-search-bar`, `.post-search-field`, `.post-search-open`: retain stable React input identity and query; separate collapsed circular button visual from expanded plate visual, or carefully reproduce their crossfade within one nonduplicated input host. A small JS spring can use the native stiffness/damping values (mass1 normalisation is a web modelling assumption); existing `--sesl-ease-standard` exactly matches native fade easing. If using a fixed CSS fallback, label it an approximation and keep the traced 100/150/150ms fades. New tokens may hold spring stiffness/damping, `--sesl-search-expand-compress-scale: .88`, `--sesl-search-expand-recover-delay: 55ms`, and fade durations.

Current gap: mobile post control uses **250ms** `.4,0,.2,1` width/padding/gap transitions, **160ms** content fade with 50ms opening delay, no compression spring, a persistent leading icon, and **56px expanded height** ([site blog.css, lines 1438–1481][site-post-mobile-css]). Its existing cancellation-aware focus-after-transition code should be preserved/adapted, not replaced by an arbitrary timeout. Keep reduced-motion instant states.

## 6. Keyboard, query, clear, voice and toolbar-mode behaviour

Evidence: [search layout line 12][search-layout]; [SearchView lines 629–702][expand]; [SearchView lines 1653–1676][clear-behaviour]; [SearchAutoComplete lines 1730–1859][autocomplete]; [accessory-keyboard helper lines 152–165][accessory-keyboard].

- Input is single-line, end-ellipsized, weighted width; layout maxLength **1000**. Generic input flags `textAutoComplete|textNoSuggestions`; IME action **Search**. Native suggestions are supplied by the app's searchable provider, not generic keyboard word suggestions.
- Expand requests field focus and shows IME unless Samsung reports an accessory keyboard. Pending IME visibility is retried when an input connection becomes active; hide cancels pending show callbacks.
- Submit ignores empty/whitespace-only queries. Listener can consume submission; otherwise launch search and hide IME + suggestions. Selecting a suggestion hides IME/dropdown.
- Clear is shown only when text is non-empty (`M()`, lines 868–876). Clear empties text, re-focuses and reopens IME unless an accessory keyboard is active; it announces “clear field” for accessibility. Requesting iconification with non-empty text first clears; iconification with empty text collapses only when iconified-by-default is true. Clearing is not universally “close search.”
- Magnifier in bottom plate is visible when empty and unfocused, hidden on focus or with query text. Native voice button is shown only when supported, expanded and query-empty; clear replaces it as text arrives. More/settings visibility is app-specific; Voice Recorder shows more for empty query ([Searchbar lines 675–683][app-ime]).
- Main Voice Recorder search debounces changes **300ms**, ignores duplicate trimmed queries, and submits explicitly ([Searchbar lines 187–240][app-ime-events]). Playback find debounce is **200ms** (`PlaybackSearchBar` lines 61–64). Neither timing is a universal SearchView requirement.
- Bottom main app follows IME insets during the actual `WindowInsetsAnimation`, subtracting navigation/system/cutout insets ([Searchbar lines 107–152][app-ime-events], [906–916][app-ime-position]). Toolbar-attached search skips that translation. Window soft input mode is **adjustResize (16)** ([Searchbar lines 694–700][app-ime]).

Web adaptation: `enterKeyHint="search"`, usually `autoComplete="off"` and `spellCheck={false}` for this app-search field, with careful composition handling; keep site's **200-character** API/query cap rather than silently raising it to native 1000. Blur on submitted search/selected result only when intended to dismiss a touch keyboard; desktop search may retain focus for repeated navigation. Browser IME access is focus-based, not controllable like Android; the current post code's async post-expansion focus can lose iOS transient user activation. That is a **browser risk to verify**, not an observed failure. A web implementation may need synchronous focus on the initiating gesture while deferring caret/content animation.

Existing PostSearchBar already tracks `visualViewport`, safe area, cancellation, and opening focus ([site post lines 154–187, 294–318][site-post]). Reuse its viewport-lift mechanism for blog search, which currently stays at a fixed CSS bottom offset and has **no equivalent visualViewport lift**. Avoid double-lifting on layout-resizing browsers. Keep composition text changes from causing premature submission and test IME acceptance, not only Latin typing.

### Toolbar transitions

Generic action view: [Toolbar presenter f5, lines 28–43, 82–116][toolbar-presenter] adds a collapse button, reparents search into toolbar, saves/removes normal toolbar children except the menu/expanded-action children ([Toolbar lines 1747–1754][toolbar-hide]), and calls `onActionViewExpanded()`. Search saves existing IME options, adds **IME_FLAG_NO_FULLSCREEN (`33554432`)**, clears query, then expands/focuses. Collapse clears query/focus, restores prior IME options and normal toolbar children ([SearchView lines 1160–1181][action-view]).

There is **no fixed toolbar title→search animation duration in these generic methods**. Do not invent a material shared-axis/morph animation as SESL evidence.

Voice Recorder laptop mode is another pattern: [ToolbarSearchbarAttachment lines 29–55][toolbar-attachment] reparents the **same owned search view**, idempotently; [SearchbarHandler lines 168–184, 359–387, 477–498][app-toolbar] swaps actionbar custom view/title presentation, sets toolbar mode, zeroes translation, and calls immediate expanded layout. It does not create a second independently controlled query.

Web mapping: if adding toolbar search to `TopAppBar`, hide/restore title/actions with correct focus return, use a real labelled close/back button, keep one shared query owner, and do not duplicate ⌘K global listeners by mounting top and bottom controls together. Existing website bottom searches can remain bottom-only; toolbar replacement is optional scope.

## 7. Suggestions dropdown, category filter, result rows and empty states

### Native suggestions

Evidence: [sesl_search_dropdown_item_icons_2line.xml][suggestion-layout], [result text appearances lines 431–441][result-type], [adapter r4 lines 61–89 and 129–222][suggestion-adapter], [anchor layout listener a3 lines 19–32][suggestion-anchor].

- Row minimum **58dp**, vertical padding **3dp each**, horizontal padding **24dp each** (`sesl_popup_menu_item_start_padding` / `_end_padding`, dimens lines 2624/2627).
- Leading icon column **32dp wide ×48dp high**, centre-inside, initially **invisible** (retains space). Text stack weighted to remaining width.
- Title **19sp**, weight **400**, `sec`; subtitle **14dp** (not sp in this APK), weight **400**, `sec`. XML initially single-line each, subtitle gone.
- Adapter allows **two title lines when subtitle empty**; otherwise single-line title. Empty subtitle is hidden. Optional right icon and query-refinement button each **48×48dp**, initially gone.
- Title literal resource resolves to **`#010102`**; subtitle literal Android **`#99252528`** ⇒ CSS **`#25252899`**. No night replacements for these two resources occur in supplied Voice Recorder `values-night`. **Do not falsely report a verified native dark subtitle colour.** These stock resources may depend on actual context or be unused by the app's main results.
- Adapter highlights the **first** case-insensitive matched segment in title and ordinary subtitle with a **foreground** span using `?colorPrimaryDark`, not a yellow marker. Generic AppCompat roles resolve to **light `#2E65D4` / dark `#598FFF`**; app themes may override. Fallback integer `−16736050` = **`#00A0CE`**, not the intended normal themed value.
- URL-style subtitle has its own `textColorSearchUrl` selector; default `#7FA87F`, pressed/selected black (colours lines 1294–1296). Do not apply URL-green to ordinary article excerpts.
- Dropdown is anchored to **whole plate**, XML vertical offset **1dp**, width plate width + popup background padding, horizontal offset minus background left padding; repositions while open on layout changes.

Web adaptation: `.post-search-results` can reuse `ui-surface-floating` and suggestion-row geometry with `--sesl-search-result-title-size: 19px`, `--sesl-search-result-subtitle-size: 14px`, `--sesl-search-suggestion-min-height: 58px`. On small screens use a deliberately documented responsive typography concession if 19px crowds the content; current 15/13px is not the traced native default. Prefer `--sesl-text1` / `--sesl-text3` for accessible theme-aware results instead of literal light-only subtitle resources; label this adaptation. Use `--sesl-sys-primary-high` for matched foreground text. Keep full article cards in blog results; suggestion-row layout is not a mandate to replace `BlogContentCard`.

`PostSearchBar` already has combobox/listbox roles, active-descendant, up/down wrapping, Enter selection and a status message ([site post lines 339–405][site-post]). Preserve them. Ensure selected result is scrolled into the result panel's visible area; current arrow-key state update has no corresponding `scrollIntoView` for the option. Selected/hover overlays can reuse existing `--sesl-sys-tone-on-tone` / selected-state roles. Apply result highlighting without injecting unescaped HTML.

### Category filter is not the suggestions list

`FloatingSearchBar` already delegates category radio choices to shared `Menu`. Under SESL, the menu renders `.ui-menu.ui-surface-floating` and `.ui-menu-item`, **not** the legacy `.floating-search-filter-menu` / `-item` classes ([Menu lines 90–166][site-menu]). Consequently editing only legacy filter CSS will not change the active redesigned filter popup.

Use the existing menu's theme roles, checkmark, 26px radius, popup blur/rim and focus handling ([ui.css lines 190–248][site-surfaces]); add an explicit semantic class/prop only if search-specific positioning is needed. It already chooses above/below using **visualViewport size/offset**, and listens to its resize/scroll events ([anchored positioning lines 19–55][site-anchored]). This part should be preserved, not reimplemented. Keep filter selection while clearing query; clear-filter is a separate action. A radio menu is suitable for the site's single-category filter; do not recast it as autocomplete suggestions.

Voice Recorder's application filter is richer: grouped time/category chips and recent queries ([search_filter_popup_layout.xml][filter-layout]); app popup resources **26dp radius /340dp width /8dp elevation**, header **13sp**, text-group horizontal margin **18dp** (dimens lines 1979–1983, 2003). These are **app-specific**, not generic `sesl_search_dropdown_item_*` dimensions. No requirement to add time filters or search history to this site.

### Main results and empty states

App-specific list matches use blue **foreground** plus medium/bold font span, not highlight background: [ListSearchTitleHighlighter lines 30–40, 101–125, 175–184][list-highlighter], [SpanStyleModel lines 66–84][span-style]. Resource `color_palette_listview_search_highlight` is **`#376FDE`**, unchanged by supplied night resources (colours line 489). Semantic list results use a contextual extracted keyword, not necessarily every word of the original query; Korean-initial and Arabic shaping have special handling. This is separate from generic suggestion matching.

Empty-state app evidence: [search_filter_layout_item.xml lines 36–37][empty-layout] / collapse counterpart use centred regular **17sp** `listview_empty_text_size`, light text **`#4D4D52`**, dark **`#CCCCCE`**, “**No results found**” (strings line 1009). Empty recent-history message is a different state. The list-background resource `listview_search_no_results` is light **`#F1F1F3`**, dark **`#010102`**; the cited TextView itself uses `main_window_bg`, so do not equate that unused-looking resource with its actual background.

Web adaptation: keep useful website copy “Try different keywords or categories” and retry/error/loading states distinct from a settled empty result. `BlogPostsWithSearch` currently renders its “No Posts Found” branch whenever result length is zero, including while loading/error; gate the empty message on a settled successful result. Its empty H2+panel is a website layout, not native centred plain status ([site blog results lines 21–50][site-results]). `.post-search-results-title` already announces no matching sections, but its 13px header is too small to represent the native main empty-state body; separate heading and empty body styles.

## 8. Surfaces, blur, outlines and decorative rim

Evidence: [bottom background light/night XML][plate-background-light], [night XML][plate-background-dark]; [SearchView bottom setup lines 419–450][search-constructor]; [FAB setup][fab-setup]; [SearchView blur methods lines 1110–1143 and 1335–1377][search-blur]; [blur presets l.c lines 21–25][blur-presets]; [shared rim attachment r1.a lines 875–906][rim-helper].

- Nonblur bottom plate/FAB: **surface-brightest**, light **`#FCFCFF`**, dark **`#3A3A3D`**. Applied alpha **.96** in both themes (`sesl_figma_non_blur_bg_alpha_md*`, dimens lines 2426–2428). Android rounds alpha to 245/255; a CSS 96% mix differs by less than .1 percentage point.
- Plate drawable intrinsic size **340×52dp**, radius26; width is allowed to stretch. FAB is an oval filled from the same role, not an accent-filled CTA.
- Elevation **4dp** (`sesl_figma_elevation_md` → `basic_token_sys_elevation_md`, dimens lines 2418/318). Existing CSS `--sesl-elevation-md` is the site's approximation, not Android's literal shadow function.
- Blur is conditional (`seslSearchViewApplyBlur`) and supported in these methods only on **API36+**. Modes allowed: **canvas0 /window2**; default2. Active blur target is FAB when iconified, plate when expanded.
- Both search surfaces use native **radius240** preset: light tuple **`(240, .4, 20, 15, 235, 173.1, 249.6)`**, dark **`(240, .4, −15, 0, 235, 31.2, 112.8)`**. These are native blur/curve parameters, **not CSS blur(240px)**.
- Reuse existing `--sesl-blur-popup` in the website: light `blur(40px) saturate(1.4) contrast(.209) brightness(1.665)`, dark `blur(40px) saturate(1.4) contrast(.587) brightness(.591)`. This is already documented as an approximate mapping in [site tokens lines 362–383][site-tokens]. Native search supplies `ThemeResourceColor(0,0)` to the blur builder, so the existing website popup tint **80% light /10% dark white** is **not proven to be a search-specific native tint**. Reuse it for site consistency, but do not label it an exact SearchView tint.
- The always-visible **decorative inner rim** attaches to `search_plate_frame` or FAB `search_button`, not every nested search child. Width **1dp**, white starting Android **`#B3FFFFFF` light** (~70.2%) / **`#1AFFFFFF` dark** (~10.2%), fading to transparent white at stops **[0,.75]**, angle **270°**. Web equivalent `linear-gradient(to bottom, var(--sesl-rim-color), transparent 75%)`, masked to an inner1px ring. It is static, not a shimmer. Skip under active Samsung theme packages in the reference helper.
- The **0.5dp search outline** is a distinct older resource/treatment; Voice Recorder's bottom drawable has no `<stroke>`, only solid fill and corners. Do not add a .5px gray border on top of its white rim solely because `sesl_search_plate_bottom_stroke` exists.

Playback/find is an application exception: [search_stt_bg.xml][find-background] uses **26dp radius**, **.5dp outline** light `#E4E4E7` /dark `#3A3A3D`, fill Android `#EBFCFCFF` /`#EB3A3A3D` ⇒ CSS `#FCFCFFEB` /`#3A3A3DEB` (92.2%). This is not the generic bottom plate drawable.

Site gap: `.floating-search-bar` already has popup blur, fallback, 26px radius and rim, but fallback aliases **surface-bright** (`#252528` dark), not native **surface-brightest** (`#3A3A3D` dark). Add `--sesl-search-surface: var(--sesl-sys-surface-brightest)` and override this component's fill. `.post-search-bar` is absent from the corresponding skin selector, so keeps 85% generic container fill, blur24, a legacy1px border and no rim. Reuse `.ui-surface-floating` with a search fill override or extend the gated skin; do not stack both pseudo-element rims. Override its inline `--post-search-backdrop` path consistently for blur preference off.

Twidget confirms correct rim ownership and composition ([surface observer lines 108–110, 169–197][twidget-rim]; [backport audit lines 15–25, 60][backport]). Its documentation explicitly disclaims smooth-corner contour parity. Native `SeslShapeDrawable` and browser border-radius need visual comparison before claiming identical Samsung corner smoothing.

## 9. Find-in-page patterns: real evidence exists

Authority: [search_stt_layout.xml][find-layout], [PlaybackSearchBar lines 430–499, 596–662][playback-config], [SpanStyleModel lines 82–125, 188–219][span-style]. This is Voice Recorder's transcript/summary search, not a generic browser “find” API.

- Root search plate height **52dp**, radius26, elevation4dp; backed application input **17sp** medium. With an empty query: microphone visible, clear/prev/next/divider hidden.
- Non-empty query: microphone gone, clear + prev + next + divider visible. Prev/next are **enabled only when combined result count >1**; 0 or1 result disables both.
- Prev/up and next/down are chevrons, **24dp artwork**, from the back-chevron path rotated ±90°. Layout divider **1dp ×20dp**, margin-end16dp before up; up margin-end12dp, down margin-end10dp; root padding-end10dp. This is a separate control group, not a substitute for the site's unrelated “next heading” button.
- Search navigation **wraps** first↔last, including title + body result collections. Accessibility labels are “Previous match” /“Next match”; selection navigation announces the moved match.
- Find highlight uses selected-text **foreground `#FCFCFF`** and **background `#387AFF`** for active result. Inactive background is the same blue at alpha **153/255 = .6**, i.e. CSS **`#387AFF99`**. Foreground stays `#FCFCFF`. No dark overrides for these two resources were found. Alpha153 is proven by the numeric `R.styleable...=0x99` alias ([R.java line 21156][alpha-alias]), not a meaningful styleable dependency.
- This is distinct from result-list blue foreground matching. Do not apply white-on-blue all-result rectangles to ordinary suggestion text.

Web adaptation: retain CSS Custom Highlight API (it avoids mutating React-owned text), add separate names such as `post-search` and `post-search-active`, and proposed roles `--sesl-search-find-background`/`--sesl-search-find-background-inactive`/`--sesl-search-find-foreground`. Existing primary role can feed active blue if retaining website accent customisation; literal native colour is #387aff.

Current `PostSearchBar` paints **every** exact match yellow `#FFE066` with text `#111` via dynamically injected CSS, reports only a count, and navigates **ranked sections**, not occurrences. Arrow keys select result rows; `[`/`]` jump headings. There is **no exact-match active index or previous/next-match UI**. Do not relabel next-heading as next-match. If exact-find parity is desired, add a separate match index, wrap navigation and status “x of n”, while preserving ranked-section suggestions and heading jump as distinct features. New exact-match controls must not move focus into the document unexpectedly or collapse the bar on every click.

Other functional gaps visible in current source: highlight ranges are recomputed on query changes only, not subsequent streamed DOM content changes; matching lowercases text before indexing original UTF-16 nodes, so case-expanding Unicode can invalidate offsets; matches split across text nodes are missed; the 10,000-range cap can make count a capped value. These are code-inspection risks, not failures demonstrated in this research run. Verify them before describing find as exhaustive. Keep a fallback when CSS Highlight API is absent.

## 10. Consolidated gap analysis

| Priority | Current implementation | Required or optional action |
| --- | --- | --- |
| P0 | Expanded post bar56px; legacy surface/no rim; blog dark fallback wrong surface role | Bring both backed plates to52px/r26, shared search surface/blur/rim; keep56px/r28 only collapsed FAB |
| P0 | Blog magnifier20px,12px global gap, remains while focused; search text400 | Apply24px artwork, state-aware magnifier/padding, search-specific weight; preserve input identity/focus |
| P0 | Both caret colours implicit; clear visuals26px with undersized glyphs/targets | Explicit theme caret, native24px clear disk/cross role, usable transparent hit target, keyboard focus |
| P0 | Blog fixed-bottom input lacks visualViewport lift | Reuse post viewport logic and verify keyboard opening/closing/orientation/safe areas |
| P1 | Post result popup title15px bold /excerpt13px, custom blur24/r24 | Suggestion19/14 regular baseline or documented responsive adaptation; shared popup surface/rim, semantic selected state, scroll active option |
| P1 | Post mobile fixed250ms expansion and160ms fades | Native spring parameters/crossfade lifecycle, interruption/reduced-motion handling; focus must remain reliable on mobile Safari |
| P1 | Find uses yellow exact matches but section navigation | Separate exact-occurrence active/inactive highlight and prev/next if implementing native find parity; preserve section/heading features |
| P1 | Blog empty state also appears for pending/failed empty results | Distinguish loading/error/settled-empty; use theme-aware17px empty body |
| P1 | Filter already uses shared `.ui-menu` in SESL | Do not rewrite legacy menu selectors expecting SESL changes; verify above-keyboard positioning and focus return |
| P2 | No toolbar replacement or semantic rainbow | Optional modes only; neither is mandatory for normal bottom search |
| P2 | No voice provider/history/time filtering | Do not add decorative functionality without a real product capability |

## 11. Confidence and remaining unknowns

- **High:** named dimensions, text-size mode split, colour aliases, 600 generic input weight, spring constants, delays/easings, conditional icons, semantic latch/reset rules, find prev/next and active/inactive colours.
- **High but version-specific:** Voice Recorder's newer rim/FAB/semantic implementation versus older Gallery overlay. Do not extrapolate availability to all One UI 9 apps or all `-sesl9` Maven versions.
- **Medium:** generic native themed suggestion highlight colours; concrete application themes can replace `colorPrimaryDark`. The stock title/subtitle resources have no night override in this dataset; a correct dark default must be an explicitly labelled web adaptation.
- **Medium:** cursor role tracing; exact system caret blink rhythm and rendered physical width were not measured. CSS cannot guarantee a2px caret on all browsers.
- **Unknown:** exact search-specific compositor tint under Samsung blur, device-GPU blur parity, Samsung smooth-corner curve parity, platform touch-focus visual suppression, app-specific search result row adaptations outside the cited layouts.
- **Unknown, test required:** iOS gesture-bound focus after an awaited expansion; browser virtual-keyboard resizing modes; portal filter placement in the visual viewport; high zoom/large fonts/RTL; native screenshot parity.
- **Not present as a generic spec:** an automatic pulsing loading search plate, looping sheen, mandatory microphone, mandatory toolbar morph duration, mandatory800px maximum width, or a single250ms FAB expansion.

## Source links

All line references above are to the following exact local files. Links open at the relevant starting line; ranges in prose identify the full evidence span.

[backport]: /Users/tjg/Development/XFollowerWidget/docs/sesl95-surface-backport.md:3
[search-dimensions]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2687
[search-colours]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1290
[gray-colours]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:153
[search-styles]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/styles.xml:2540
[search-layout]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/layout/sesl_search_view.xml:5
[search-constructor]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/appcompat/widget/SearchView.java:334
[style-helper]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/appcompat/widget/i3.java:14
[fab-springs]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/appcompat/widget/SearchView.java:460
[fab-setup]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/appcompat/widget/SearchView.java:783
[crossfade]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/appcompat/widget/SearchView.java:500
[expand]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/appcompat/widget/SearchView.java:629
[semantic-sizing]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/appcompat/widget/SearchView.java:706
[search-focus]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/appcompat/widget/SearchView.java:899
[search-bottom-state]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/appcompat/widget/SearchView.java:925
[search-blur]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/appcompat/widget/SearchView.java:1110
[action-view]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/appcompat/widget/SearchView.java:1160
[clear-behaviour]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/appcompat/widget/SearchView.java:1653
[autocomplete]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/appcompat/widget/SearchView.java:1706
[sheen]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/appcompat/widget/m4.java:28
[sheen-update]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/appcompat/widget/k4.java:21
[sheen-end]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/aa/n.java:41
[spring-properties]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/appcompat/widget/v2.java:18
[spring-force]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/p4/k.java:42
[collapse-completion]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/appcompat/widget/w2.java:19
[scale-recovery]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/a2/a.java:100
[rim-helper]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/r1/a.java:875
[blur-presets]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/l/c.java:21
[gallery-search]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/appcompat/widget/SearchView.java:545
[search-icon]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable/sesl_ic_search_api.xml:2
[back-icon]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable/sesl_ic_search_back.xml:2
[voice-icon]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable/sesl_ic_voice_search_api.xml:2
[voice-svi]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable/sesl_ic_voice_search_svi.xml:2
[clear-icon]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable/sesl_ic_clear.xml:2
[bottom-clear-icon]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable/sesl_ic_search_bottom_clear.xml:2
[cursor]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable/sesl_text_cursor.xml:2
[focus-light]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable/sesl_focus_stroke_search_button_light.xml:4
[focus-dark]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable/sesl_focus_stroke_search_button_dark.xml:4
[plate-background-light]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable/sesl_search_view_bottom_background_light.xml:2
[plate-background-dark]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable/sesl_search_view_bottom_background_night.xml:2
[action-button-style]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/styles.xml:2213
[autocomplete-styles]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/styles.xml:2077
[suggestion-layout]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/layout/sesl_search_dropdown_item_icons_2line.xml:2
[result-type]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/styles.xml:431
[suggestion-adapter]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/appcompat/widget/r4.java:61
[suggestion-anchor]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/appcompat/widget/a3.java:19
[accessory-keyboard]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/u7/f.java:152
[toolbar-presenter]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/appcompat/widget/f5.java:28
[toolbar-hide]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/appcompat/widget/Toolbar.java:1747
[toolbar-attachment]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/sec/android/app/voicenote/ui/fragment/list/ToolbarSearchbarAttachment.java:29
[app-toolbar]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/sec/android/app/voicenote/main/SearchbarHandler.java:168
[app-search-config]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/sec/android/app/voicenote/ui/fragment/list/Searchbar.java:539
[app-ime-events]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/sec/android/app/voicenote/ui/fragment/list/Searchbar.java:107
[app-ime]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/sec/android/app/voicenote/ui/fragment/list/Searchbar.java:649
[app-ime-position]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/sec/android/app/voicenote/ui/fragment/list/Searchbar.java:906
[list-highlighter]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/sec/android/app/voicenote/ui/fragment/list/ListSearchTitleHighlighter.java:30
[span-style]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/sec/android/app/voicenote/data/model/SpanStyleModel.java:66
[alpha-alias]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/sec/android/app/voicenote/R.java:21156
[playback-config]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/sec/android/app/voicenote/ui/pager/PlaybackSearchBar.java:430
[find-layout]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/layout/search_stt_layout.xml:2
[find-background]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable/search_stt_bg.xml:2
[filter-layout]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/layout/search_filter_popup_layout.xml:4
[empty-layout]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/layout/search_filter_layout_item.xml:36
[twidget-search]: /Users/tjg/Development/XFollowerWidget/app/src/main/java/com/tjg/twidget/ui/Sesl95SearchView.kt:202
[twidget-rim]: /Users/tjg/Development/XFollowerWidget/app/src/main/java/com/tjg/twidget/ui/SeslSurfaceHighlight.kt:108
[site-tokens]: /Users/tjg/Development/TJG-Website/app/styles/sesl-tokens.css:290
[site-type]: /Users/tjg/Development/TJG-Website/app/styles/sesl-typography.css:42
[site-surfaces]: /Users/tjg/Development/TJG-Website/app/styles/ui.css:190
[site-post]: /Users/tjg/Development/TJG-Website/app/blog/PostSearchBar.tsx:154
[site-post-mobile-css]: /Users/tjg/Development/TJG-Website/app/blog/blog.css:1438
[site-chip]: /Users/tjg/Development/TJG-Website/app/components/SearchShortcutChip.tsx:7
[site-menu]: /Users/tjg/Development/TJG-Website/app/components/ui/Menu.tsx:90
[site-results]: /Users/tjg/Development/TJG-Website/app/blog/BlogPostsWithSearch.tsx:21
[site-floating]: /Users/tjg/Development/TJG-Website/app/blog/FloatingSearchBar.tsx:28
[site-floating-css]: /Users/tjg/Development/TJG-Website/app/blog/FloatingSearchBar.css:64
[site-skin]: /Users/tjg/Development/TJG-Website/app/styles/sesl-skin.css:108
[site-provider]: /Users/tjg/Development/TJG-Website/app/blog/BlogSearchWrapper.tsx:16
[site-anchored]: /Users/tjg/Development/TJG-Website/app/components/ui/useAnchoredPosition.ts:19
[app-search-layout]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/layout/searchbar.xml:4
[search-attributes]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/attrs.xml:2084
[input-width-alias]: /Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/sec/android/app/voicenote/R.java:21163

## 12. Prioritised implementation checklist

1. **P0 — shared contract:** Introduce only the search-specific aliases above in `sesl-tokens.css`; reuse existing radius, colour, elevation, blur and standard-easing roles. Gate CSS/behaviour with existing SESL state; leave legacy paths intact.
2. **P0 — geometry/surface:** Apply52/r26 expanded plate to both controls and56/r28 FAB to post mobile; use surface-brightest fallback, one popup-blur layer, one static inner rim. Remove legacy border where using newer bottom-search treatment.
3. **P0 — input/icons:** Use backed17px search typography with recovered weight or explicitly documented app-medium adaptation;24px leading artwork,24px clear disk, proper trailing padding/hit areas; state-aware magnifier; themed caret and keyboard focus.
4. **P0 — keyboard reliability:** Keep clear→focus behaviour, query limits/composition handling, safe areas and shortcuts; extend viewport lifting to blog; verify no double-lift and synchronous-focus needs on iOS.
5. **P1 — dropdown/results:** Reuse `ui-surface-floating`; add search-specific result-row type/geometry and safe match spans; retain combobox semantics, scroll active result into view, and distinguish empty/loading/error. Keep article cards as cards.
6. **P1 — filter:** Modify shared active `.ui-menu` only as needed; preserve existing visualViewport-aware anchoring and test category radio selection, filter removal without query loss, outside/Esc dismissal, focus restoration and above-keyboard placement.
7. **P1 — motion:** Implement spring-based post FAB/plate transition with100ms out /150ms delayed150ms in; cancel/reverse cleanly; snap to a usable final state for reduced motion and resize.
8. **P1 — exact-find option:** Maintain match ranges + active match independently of ranked sections, apply blue active/inactive highlights, labelled wrapping prev/next and “x of n”; test zero/one/many matches, Unicode, split nodes, streamed content and unsupported Highlight API.
9. **P2 — optional modes:** Add toolbar search only with title/action restoration and a single query owner. Add semantic hint renderer only intentionally, using traced two-pass gradient/masks/timings and reset rules; never loop or replay after typing merely because query cleared.
10. **Verification before parity claim:** Test light/dark/custom accent, SESL on/off, blur on/off/unsupported,320px and wide viewports, keyboard/touch, IME composition, RTL, zoom/large text, reduced motion, interrupted opening, menu focus, and safe-area keyboard movement. Device screenshot comparison remains outstanding; research has not supplied visual proof.
