# SESL9 / 9.5 blur, special effects and outlines

Research date: 11 December 2026. Research only; no application files changed and no device interaction performed.

## Findings that change the proposed port

1. **The inspected Gallery implementation supplies a reproducible colour model:** six control points define one degree-five Bézier curve, rasterised to a 256-entry RGB lookup texture, followed by **max-channel-based proportional saturation**. Positive saturation is rounded to two decimals after computing **1 + 4s²**, not 1+s. Ordinary CSS saturate() does not implement the latter colour operation, even with the corrected multiplier.
2. **This is GalleryGradientBlur, not the uninspected native SemBlurInfo renderer.** It is selected by a Gallery feature flag and API33+, not established as SESL's universal accessibility/low-end fallback. Applying its algorithm to SESL's explicit CurveParameter tuples is an evidence-informed web model, not native parity proof.
3. **The dialog tuple was misread in the site:** light LG has curveLevel=25, minX=15; dark LG has curveLevel=-15, minX=0. Level is not an X endpoint. Both current dialog contrast/brightness pairs are consequently wrong even for their intended linear approximation.
4. **Popup is not universally MD.** Voice Recorder's ListPopupWindow selects MD for the desktop branch, and a separate radius-300/.75-light/.70-dark tuple otherwise. Gallery embeds that radius-300 pair for both popups and dialogs. Keep these named variants separate.
5. **Most floating components request transparent tint (0), not 80% pale white.** The light #ccfcfcff resource is real, but applying it to every already tone-mapped floating surface double-whitens the result. Search/bottom navigation/tabs/divider toolbar use the MD pair and ThemeResourceColor(0,0).
6. **Rims, focus strokes, content faders, scrims and blur are independent layers.** The shared decorative rim is 1dp, #b3ffffff light / #1affffff dark, fading to transparent at .75. Focus strokes are 3dp. The generic basic-token outline starts at #b2ffffff, a one-alpha-step difference from the helper.
7. **Mode numbers in these wrappers are 0=window, 2=canvas.** Mode 1 is captured bitmap blur in the widget preview. A sentence in the sibling search research reverses 0/2; use the builder dispatch evidence below.

## Evidence notation and scope

V = Voice Recorder sources; G = Gallery sources; F = Samsung My Files/fast95 sources; R = Voice Recorder resources. All source links below expand to absolute local paths with the decompiler's line number. Base directory is:

/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/

Voice Recorder is the principal 9.5 component reference (21.5.95.41); Gallery and fast95 demonstrate embedded-library and application variations. Decompiled code, particularly impossible-looking branches or uninitialised local variables, is static evidence rather than an executed trace. No locked phone was probed. No files under /Users/tjg/Development/One UI Web were consulted.

The sibling [search research](/Users/tjg/Development/TJG-Website/docs/sesl-research/search.md) and [app-bar research](/Users/tjg/Development/TJG-Website/docs/sesl-research/app-bar-and-headings.md) cover geometry and transitions; this document supersedes their speculative tone-filter mappings and reversed blur-mode label. It does not rewrite them.

The bundled Next.js CSS guide was read at /Users/tjg/Development/TJG-Website/node_modules/next/dist/docs/app/getting-started/css.md. Proposed CSS belongs in the existing global stylesheet import order; examples here are documentation, not installed code.

## 1. Blur boundary, modes and disabling conditions

### Wrapper contracts

| Evidence | Exact behaviour |
| --- | --- |
| [V:a4/v.java:11](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/a4/v.java:11) | CurveParameter fields, in order: radius, saturation, curveLevel, minX, maxX, minY, maxY. |
| [V:a4/w.java:72](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/a4/w.java:72) | Explicit tuple path builds SemBlurInfo, sets radius, calls setColorCurve(s, level, minX, maxX, minY, maxY), optionally sets colour/corner radius, then applies it. |
| [V:a4/w.java:47](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/a4/w.java:47) | Integer-preset path calls setColorCurvePreset(id); it does not expose that ID's numerical curve. |
| [G:androidx/appcompat/oneui/common/internal/semblurinfo/SemBlurInfoStateBuilder.java:30](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/appcompat/oneui/common/internal/semblurinfo/SemBlurInfoStateBuilder.java:30) | Dispatches mode 0 to SemBlurInfoStateWindow, mode 2 to SemBlurInfoStateCanvas; rejects other modes. |
| [V:l/d.java:37](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/l/d.java:37) | Window wrapper: passes background colour and corner radius into builder, clips view to outline, useTypeCanvasBlur=0; clearing restores saved drawable. |
| [V:l/b.java:34](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/l/b.java:34) | Canvas wrapper: applies tuple with useTypeCanvasBlur=1, then clips and background-tints the existing view; clearing removes blur and tint and restores drawable. |
| [V:com/sec/android/app/voicenote/activity/GlanceWidgetPreviewHelper.java:101](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/sec/android/app/voicenote/activity/GlanceWidgetPreviewHelper.java:101) | Mode 1 supplies an explicit bitmap plus preset 133 light /136 dark. This is captured-image blur, not live DOM backdrop blur. |
| [V:zh/c.java:526](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/zh/c.java:526), [V:zh/c.java:581](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/zh/c.java:581), [V:zh/c.java:598](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/zh/c.java:598), [V:kf/b.java:240](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/kf/b.java:240) | Reflection bridge calls hidden_build, constructs Builder(mode), forwards six colour values and applies hidden_semSetBlurInfo. Native algorithm is beyond this boundary. |

Window and canvas are sampling/compositing paths, not “dialog vs ordinary element” labels. In a web port both may be approximated by a backdrop-filter on a separate backed element. CSS filter on the whole component would blur its text and icons and is the wrong mapping.

### Central support gate

[V:a4/w.java:16](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/a4/w.java:16) and [V:a4/w.java:20](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/a4/w.java:20):

- sesl.debug.blurcompat.blur_force_off=1 immediately disables blur.
- An active Samsung theme package disables it; Voice Recorder treats a nonempty current_sec_active_themepackage as active ([V:qb/a.java:291](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/qb/a.java:291)).
- The reflected accessibility reduce-transparency setting, when supported and equal to 1, disables it.
- Non-canvas modes require SEC_FLOATING_FEATURE_GRAPHICS_SUPPORT_3D_SURFACE_TRANSITION_FLAG=true.
- Canvas mode 2 with useTypeCanvasBlur=1 additionally requires the feature flag and platform version integer >=170500. Gallery's named equivalent identifies this threshold as OneUI.Version.ONEUI_8_5 ([G:androidx/core/view/SemBlurCompat.java:111](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/core/view/SemBlurCompat.java:111)).
- Other canvas use types can pass without that flag; do not infer that all canvas blur works on every low-end device. Builder/reflection availability and component-specific guards still apply.
- Gallery's theme test only checks non-null rather than Voice's nonempty string ([G:androidx/core/view/SemBlurCompat.java:138](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/core/view/SemBlurCompat.java:138)): a small embedded-version difference.

**Low-end evidence:** the hardware feature flag is the inspected capability gate. No universal “RAM below N GB” or model allowlist was found here. Calling it a low-end heuristic is an inference, not an exact policy.

**Failure behaviour:** callers return false, restore the saved component drawable, remove tint, and/or retain their nonblur colour. The shared wrappers do not install GalleryGradientBlur as an alternative. They also do not make foregrounds, text or focus indicators translucent.

**Web mapping:** preserve the site's data-progressive-blur="false" preference; add prefers-reduced-transparency: reduce and an explicit conservative fallback for unsupported backdrop-filter. Keep reduce-motion separate: it stops animated effects but need not disable a static rim. There is no web equivalent of Samsung's active theme-package test; custom site accent alone is not grounds to turn off blur. Any device-performance gate should be labelled a web policy.

## 2. Exact CurveParameter inventory

Columns are (r, s, L, xmin, xmax, ymin, ymax). Values are native parameters, not CSS units.

Shared constants: [V:l/c.java:10](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/l/c.java:10), independently named in [G:androidx/appcompat/oneui/common/internal/semblurinfo/SemBlurInfoStateKt.java:11](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/appcompat/oneui/common/internal/semblurinfo/SemBlurInfoStateKt.java:11), and repeated in [F:j/c.java:11](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/fast95/sources/j/c.java:11).

| Preset | r | s | L | xmin | xmax | ymin | ymax |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| ZERO light/dark | 0 | 0 | 0 | 0 | 255 | 0 | 255 |
| SM light | 200 | .50 | 15 | 15 | 235 | 122.4 | 249.9 |
| SM dark | 200 | .45 | -15 | 0 | 235 | 22.3 | 160 |
| MD light | 240 | .40 | 20 | 15 | 235 | 173.1 | 249.6 |
| MD dark | 240 | .40 | -15 | 0 | 235 | 31.2 | 112.8 |
| LG light | 270 | .35 | 25 | 15 | 235 | 204.9 | 250.8 |
| LG dark | 270 | .35 | -15 | 0 | 235 | 35.8 | 91.9 |
| XL light | 300 | .30 | 30 | 15 | 235 | 217.1 | 252.8 |
| XL dark | 300 | .30 | -15 | 0 | 235 | 39.5 | 75.2 |
| Popup handset / Gallery popup-dialog light | 300 | .75 | 25 | 15 | 235 | 214.6 | 252.8 |
| Popup handset / Gallery popup-dialog dark | 300 | .70 | -15 | 0 | 235 | 36.7 | 87.7 |
| Thick/controller light | 300 | .40 | 15 | 15 | 235 | 176.7 | 253.2 |
| Thick/controller dark | 300 | .50 | -15 | 0 | 255 | 33.8 | 153.7 |
| Voice app-local MD dark variant | 240 | .40 | -15 | 0 | 235 | 31.3 | 112.8 |

Additional-pair authorities: [V:androidx/appcompat/widget/b2.java:265](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/appcompat/widget/b2.java:265), [G:androidx/appcompat/widget/ListPopupWindow.java:369](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/appcompat/widget/ListPopupWindow.java:369), [G:androidx/appcompat/app/AlertController.java:912](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/appcompat/app/AlertController.java:912), [V:androidx/core/widget/x.java:11](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/core/widget/x.java:11), [V:com/sec/android/app/voicenote/common/util/UiUtil.java:280](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/sec/android/app/voicenote/common/util/UiUtil.java:280). The 31.3 variant is application-local; the library MD constant is 31.2.

### Radius is not yet a web conversion

The current site divides native r by roughly 6. That is a visual hypothesis, not a derived Samsung rule. Gallery's Java path explicitly uses **RenderEffect radius = r/2.25** for both axes ([G:com/samsung/android/gallery/support/blur/GalleryGradientBlur.java:289](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/com/samsung/android/gallery/support/blur/GalleryGradientBlur.java:289)). Android pixel density, source downsampling, Skia's radius interpretation and CSS blur's standard deviation must be reconciled before claiming parity. Native SemBlurInfo could use a different kernel.

Use one tunable spatial-scale token and preserve the native tuple independently:

~~~css
html[data-sesl-redesign] {
  /* Provisional calibration only, retaining today's spatial scale. */
  --sesl-blur-radius-unit: .166666667px;
  --sesl-blur-radius-sm: calc(200 * var(--sesl-blur-radius-unit));
  --sesl-blur-radius-md: calc(240 * var(--sesl-blur-radius-unit));
  --sesl-blur-radius-lg: calc(270 * var(--sesl-blur-radius-unit));
  --sesl-blur-radius-xl: calc(300 * var(--sesl-blur-radius-unit));
}
~~~

At that provisional scale, r200/240/270/300 becomes 33.333/40/45/50px. No source establishes one-sixth as correct.

## 3. Reproducible Gallery colour model

### What was actually found

[G:com/samsung/android/gallery/support/blur/GradientBlurCompat.java:12](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/com/samsung/android/gallery/support/blur/GradientBlurCompat.java:12) selects GalleryGradientBlur when the GalleryGradientBlur PoC feature is enabled and API>=33; otherwise it selects GraphicsGradientBlur. The latter forwards values to REImageFilter, which reflects a platform image filter ([G:com/samsung/android/gallery/support/blur/GraphicsGradientBlur.java:19](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/com/samsung/android/gallery/support/blur/GraphicsGradientBlur.java:19), [G:com/samsung/android/sesl/REImageFilter.java:490](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/com/samsung/android/sesl/REImageFilter.java:490)).

The inspectable model is GPU AGSL plus a Java-generated LUT; “software fallback” here means an application-controlled alternative implementation, not necessarily CPU-only rendering or a default no-blur path.

Critical source locations:

| Stage | Evidence |
| --- | --- |
| Saturation multiplier and LUT setup | [G:com/samsung/android/gallery/support/blur/GalleryGradientBlur.java:62](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/com/samsung/android/gallery/support/blur/GalleryGradientBlur.java:62) |
| Control-point construction | [G:com/samsung/android/gallery/support/blur/GalleryGradientBlur.java:159](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/com/samsung/android/gallery/support/blur/GalleryGradientBlur.java:159) |
| De Casteljau sampling and 8-bit LUT | [G:com/samsung/android/gallery/support/blur/GalleryGradientBlur.java:236](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/com/samsung/android/gallery/support/blur/GalleryGradientBlur.java:236) |
| Binary segment search | [G:com/samsung/android/gallery/support/blur/GalleryGradientBlur.java:136](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/com/samsung/android/gallery/support/blur/GalleryGradientBlur.java:136) |
| AGSL, including max-based saturation | [G:defpackage/j11.java:9](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/defpackage/j11.java:9) (entire shader in one Java string) |
| Float lerp helper | [G:defpackage/a11.java:25](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/defpackage/a11.java:25) |
| Last-element helper | [G:defpackage/m.java:40](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/defpackage/m.java:40) |
| Blur chain and compositing | [G:com/samsung/android/gallery/support/blur/GalleryGradientBlur.java:289](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/com/samsung/android/gallery/support/blur/GalleryGradientBlur.java:289) |
| LUT cache and bitmap shader | [G:com/samsung/android/gallery/support/blur/GalleryGradientBlur.java:315](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/com/samsung/android/gallery/support/blur/GalleryGradientBlur.java:315) |

### Saturation is proportional to the maximum channel

First compute:

~~~text
K = round(100 * (1 + min(s,0) + 4*max(s,0)^2)) / 100
~~~

Thus positive s=.3/.35/.4/.45/.5/.7/.75 gives K=1.36/1.49/1.64/1.81/2/2.96/3.25. For s<0 the pre-rounding result is 1+s.

After the curve lookup (not before):

~~~text
M = max(R,G,B)
m = min(R,G,B)
k = min(K, M / max(M-m, .0001))
R' = min(M - (M-R)*k, 1)
G' = min(M - (M-G)*k, 1)
B' = min(M - (M-B)*k, 1)
alpha' = alpha
~~~

This preserves maximum brightness and changes channel distance from the maximum. The clamp prevents the smallest channel going below zero for the usual nonnegative K. CSS saturate() is a luminance-matrix operation and does not preserve M. For input (.8,.6,.4), K=1.64 yields (.8,.472,.144), with unchanged alpha. Replacing saturate(1.4) by saturate(1.64) alone cannot reproduce that operation.

### Six-point curve: exact construction

Let a=xmin, b=xmax, c=ymin, d=ymax and L=curveLevel. Define:

~~~text
D = b-a
m = min(D,d-c)
q = max((m<30 ? m/10 : m/30+2)-1,0)
h = 1 + q*abs(L)*2/120
u = m*h/255
P0=(a,c), P5=(b,d)

if L>0:
  x4=b-D*L/120; y4=d
  x2=x4-(x4-a)/3-h
  y2=d-(d-c)/3+h
  x3=x2+(x4-x2)*L/120 + 2*u*min((70-L)/25,L/45)
  y3=y2+(y4-y2)*L*1.25/120 - u*max(-100/L,min((70-L)/15,L/55))
  x1=a+(x4-a)/3-h - (m/50)*max(-1.2,min((70-L)/20,1))
  y1=c+(y4-c)/3 + h/((L+100)/64)

if L<0:
  x1=a-D*L/120; y1=c
  x3=x1+(b-x1)/3+h
  y3=c+(d-c)/3-h
  x2=x3+(x3-x1)*L/120 - 2*u*min((70+L)/25,-L/45)
  y2=y3+(y3-y1)*L*1.25/120 + u*max(100/L,min((70+L)/15,-L/55))
  x4=b-(b-x1)/3+h + (m/50)*max(-1.2,min((70+L)/20,1))
  y4=d-(d-y1)/3-h/((-L+100)/64)

if L=0: use only P0 and (b,d), i.e. a straight line.
~~~

These are six control points for **one degree-five Bézier**, not six points joined by straight lines, and not a cubic easing. Each Pj=(xj,yj).

The source's unusual monotonicity fix must be recorded literally: initialise prev=P0.x; for each subsequent point, if prev>point.x, increment prev by .001 and set point.x=prev. It does **not** update prev when the comparison is false. Do not silently replace this with a running maximum while claiming byte-identical reproduction. The listed presets do not trigger this fix.

### LUT rasterisation, including endpoint quirks

1. For t=k/256, k=0..255, evaluate the curve by repeated lerp (De Casteljau), using all six points or the two L=0 points.
2. Divide the resulting x and y by **256**, not 255.
3. Force the final sample's x to 1; force the first sample's x to 0 and its y to the second sample's y.
4. For LUT index j=0..255, query x=j/256; substitute .001 when x=0.
5. Binary-search adjacent sample x values; linearly interpolate y; if segment width<=0, use interpolation factor 0.
6. Store clamp(round(255*y),0,255) into all three colour bytes of an opaque ARGB pixel.
7. AGSL samples that texture at (channel*255,.5). Texture CLAMP and pixel-centre/filtering details matter for exact runtime output; the tables below describe stored LUT entries, not a claim that a GPU samples each at precisely the same input grey.
8. Cache keys truncate each of xmin/ymin/xmax/ymax/L times 100 to integers; LRU limit=30; evictions recycle the bitmap. Cache is a performance detail, not an extra filter.

Java uses float32 arithmetic. The formulas and sample values below were independently reconstructed with ordinary double arithmetic; a strict bit-for-bit implementation should retain Java float rounding at every operation and test the original shader's sampling. Quantisation can differ by one code value at boundary cases.

**ZERO caveat:** passing the identity tuple through this literal LUT builder does not produce a perfect 0..255 identity because of /256, endpoint rewrites and rounding. A web ZERO preset should bypass colour processing, matching its design intent. Do not attribute the Gallery LUT's slight quantisation artefact to SemBlurInfo.

### Worked controls and LUT values

Representative computed controls for MD light:

~~~text
P0=(15,173.1)
P1=(72.397778,199.764444)
P2=(135.038889,226.283333)
P3=(146.170185,230.902790)
P4=(198.333333,249.6)
P5=(235,249.6)
K=1.64
~~~

For LG dark:

~~~text
P0=(0,35.8)
P1=(29.375,35.8)
P2=(90.599871,50.232034)
P3=(99.634167,52.7825)
P4=(169.297833,72.244174)
P5=(235,91.9)
K=1.49
~~~

Rounded displayed controls are explanatory; generate the full precision controls from the formulas. Each row below is the stored LUT at j=[0,64,128,192,255]. These values make the nonlinearity and light/dark differences reviewable.

| Preset | K | LUT samples |
| --- | ---: | --- |
| ZERO via literal builder; bypass in web ZERO | 1.00 | 1, 64, 128, 191, 253 |
| SM light | 2.00 | 123, 157, 200, 236, 249 |
| SM dark | 1.81 | 22, 46, 85, 128, 158 |
| MD light | 1.64 | 173, 195, 222, 242, 249 |
| MD dark | 1.64 | 31, 45, 68, 94, 112 |
| LG light | 1.49 | 204, 218, 235, 247, 250 |
| LG dark | 1.49 | 36, 45, 61, 79, 91 |
| XL light | 1.36 | 217, 228, 242, 250, 252 |
| XL dark | 1.36 | 39, 45, 55, 67, 75 |
| Popup handset / Gallery light | 3.25 | 214, 226, 240, 250, 252 |
| Popup handset / Gallery dark | 2.96 | 37, 45, 59, 76, 87 |
| Thick light | 1.64 | 177, 197, 223, 244, 252 |
| Thick dark | 2.00 | 34, 52, 82, 117, 152 |
| App MD dark 31.3 | 1.64 | 31, 45, 68, 94, 112 |


### Executable reconstruction (standard-library Python)

This reproduces the documented control construction and stored LUT using Python double arithmetic. It intentionally retains the source's endpoint and monotonicity quirks. It does not emulate Android float32 rounding, GPU texture filtering, the blur kernel or live DOM sampling.

~~~python
import math

def curve_controls(L, a, b, c, d):
    D = b - a
    m = min(D, d - c)
    q = max((m / 10 if m < 30 else m / 30 + 2) - 1, 0)
    h = 1 + q * abs(L) * 2 / 120
    u = m * h / 255
    if L == 0:
        return [[a, c], [b, d]]
    if L > 0:
        x4, y4 = b - D * L / 120, d
        x2 = x4 - (x4 - a) / 3 - h
        y2 = d - (d - c) / 3 + h
        x3 = x2 + (x4 - x2) * L / 120 + 2*u*min((70-L)/25, L/45)
        y3 = y2 + (y4-y2)*L*1.25/120 - u*max(-100/L, min((70-L)/15,L/55))
        x1 = a + (x4-a)/3 - h - (m/50)*max(-1.2,min((70-L)/20,1))
        y1 = c + (y4-c)/3 + h/((L+100)/64)
    else:
        x1, y1 = a - D*L/120, c
        x3, y3 = x1 + (b-x1)/3 + h, c + (d-c)/3 - h
        x2 = x3 + (x3-x1)*L/120 - 2*u*min((70+L)/25,-L/45)
        y2 = y3 + (y3-y1)*L*1.25/120 + u*max(100/L,min((70+L)/15,-L/55))
        x4 = b - (b-x1)/3 + h + (m/50)*max(-1.2,min((70+L)/20,1))
        y4 = d - (d-y1)/3 - h/((-L+100)/64)
    return [[a,c],[x1,y1],[x2,y2],[x3,y3],[x4,y4],[b,d]]

def curve_lut(preset):
    r, s, L, a, b, c, d = preset
    points = curve_controls(L,a,b,c,d)
    prev = points[0][0]
    for point in points[1:]:
        if prev > point[0]:
            prev += .001
            point[0] = prev
        # Source intentionally does not update prev in the other branch.
    samples = []
    for k in range(256):
        t = k / 256
        work = [point[:] for point in points]
        for n in range(len(work)-1,0,-1):
            for j in range(n):
                work[j] = [work[j][axis] +
                    (work[j+1][axis]-work[j][axis])*t for axis in (0,1)]
        samples.append([work[0][0]/256, work[0][1]/256])
    samples[-1][0] = 1
    samples[0] = [0,samples[1][1]]
    lut = []
    for j in range(256):
        x = j/256 if j else .001
        lo, hi, index = 0, len(samples)-2, len(samples)-2
        if x <= samples[0][0]:
            index = 0
        else:
            while lo <= hi:
                mid = (lo+hi)//2
                if samples[mid][0] <= x < samples[mid+1][0]:
                    index = mid
                    break
                if x < samples[mid][0]:
                    hi = mid-1
                else:
                    lo = mid+1
        ax, ay = samples[index]
        bx, by = samples[index+1]
        t = (x-ax)/(bx-ax) if bx>ax else 0
        lut.append(max(0,min(255,math.floor((ay+(by-ay)*t)*255+.5))))
    return lut

def saturation_strength(s):
    return math.floor((1+min(s,0)+4*max(s,0)**2)*100+.5)/100

def proportional_saturation(rgb_after_curve, s):
    M, m = max(rgb_after_curve), min(rgb_after_curve)
    k = min(saturation_strength(s), M/max(M-m,.0001))
    return tuple(min(M-(M-channel)*k,1) for channel in rgb_after_curve)

PRESETS = {
    "ZERO": (0,0,0,0,255,0,255),
    "SM-light": (200,.5,15,15,235,122.4,249.9),
    "SM-dark": (200,.45,-15,0,235,22.3,160),
    "MD-light": (240,.4,20,15,235,173.1,249.6),
    "MD-dark": (240,.4,-15,0,235,31.2,112.8),
    "LG-light": (270,.35,25,15,235,204.9,250.8),
    "LG-dark": (270,.35,-15,0,235,35.8,91.9),
    "XL-light": (300,.3,30,15,235,217.1,252.8),
    "XL-dark": (300,.3,-15,0,235,39.5,75.2),
    "popup-handset-light": (300,.75,25,15,235,214.6,252.8),
    "popup-handset-dark": (300,.7,-15,0,235,36.7,87.7),
    "thick-light": (300,.4,15,15,235,176.7,253.2),
    "thick-dark": (300,.5,-15,0,255,33.8,153.7),
    "app-MD-dark": (240,.4,-15,0,235,31.3,112.8),
    "widget-pre9-light": (300,.3,12,5,235,17.8,247.3),
    "widget-pre9-dark": (300,.35,-5,0,255,13.3,235.1),
    "widget9-light": (180,.35,17,5,245,17.8,247.3),
    "widget9-dark": (180,.5,-5,5,250,17.9,239.8),
}
if __name__ == "__main__":
    for name, preset in PRESETS.items():
        lut = curve_lut(preset)
        print(name, saturation_strength(preset[1]),
              [lut[j] for j in (0,64,128,192,255)])
    # Full SVG table text, e.g. for a generated feFuncR/G/B:
    print("MD-light tableValues:",
          " ".join(str(x/255) for x in curve_lut(PRESETS["MD-light"])))
~~~

### Processing order and other Gallery effects

The AGSL string does: optional offset → optional colour-gradient overlay → optional dither → per-channel curve → proportional saturation. It returns early for alpha=0 at the curve stage. Dither uses deterministic sine-hash noise at approximately 1/255 amplitude before the curve.

getRenderEffect() wraps the colour shader in an outer blur effect with radius r/2.25, optionally adds a spatial gradient-blur effect, then composites that result over the original with SRC_OVER. Thus the inspected order is colour processing **before spatial blur**. This differs from a naive CSS chain beginning blur() then colour filters. The [RenderEffect chain contract](https://developer.android.com/reference/android/graphics/RenderEffect#createChainEffect(android.graphics.RenderEffect,%20android.graphics.RenderEffect)) applies the inner effect before the outer effect.

The gradient-blur branch uses uBezierStart=percent*pivotPercent, uBezierEnd=percent and cubic controls (.42,0,.58,1), [G:com/samsung/android/gallery/support/blur/GalleryGradientBlur.java:119](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/com/samsung/android/gallery/support/blur/GalleryGradientBlur.java:119). It is separate from SESL's content edge fader.

The adjacent j11.l() shader contains lens distortion and chromatic edge splitting; its existence is **not** evidence that the shared SESL rim or every SESL blurred surface refracts content. Do not add refraction/chromatic aberration to .ui-rim on that basis.

## 4. Per-surface blur, tint, fallback and website mapping

### Core surfaces

| Surface | Evidence and conditions | Native values / fallback | Concrete web assignment |
| --- | --- | --- | --- |
| List popup / menu | [V:androidx/appcompat/widget/b2.java:265](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/appcompat/widget/b2.java:265), [V:r3/a.java:15](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/r3/a.java:15), [V:androidx/appcompat/widget/b2.java:546](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/appcompat/widget/b2.java:546) | Mode0; desktop branch MD pair; other branch radius300 popup pair. Explicit tuple path passes **null** background tint, tries a custom clip path then corner-radius fallback. Rim suppressed/replaced in special window branch. | .ui-menu and generic .ui-surface-floating use --sesl-blur-popup; select --sesl-blur-popup-handset or --sesl-blur-component-md deliberately, not a CSS width proxy falsely called native desktop detection. .shortcut-popover-fill is a website hover adaptation, not proof of ListPopupWindow equivalence. |
| Older/alternate popup | [F:androidx/appcompat/widget/d2.java:383](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/fast95/sources/androidx/appcompat/widget/d2.java:383), [G:androidx/appcompat/widget/ListPopupWindow.java:369](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/appcompat/widget/ListPopupWindow.java:369) | fast95 API35+ builds mode0 with background tint and corner radius but no explicit curve/radius in this branch. Gallery API35 branch uses simple radius120 plus light/dark popup tint; newer branch explicit radius300 popup pair, tint null. | Preserve a separate --sesl-blur-popup-legacy if supporting old visual treatment; do not collapse resource tint and explicit-colour-curve paths into one “exact” preset. |
| Dialog | [V:androidx/appcompat/app/m.java:713](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/appcompat/app/m.java:713), [G:androidx/appcompat/app/AlertController.java:912](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/appcompat/app/AlertController.java:912) | Voice source explicit LG pair, mode0, sesl_dialog_blur_background_color=#0d000000, corner radius sesl_dialog_background_corner_radius. Gallery uses radius300 popup/dialog pair instead. Saved inset/panel drawable remains the nonblur basis. | .ui-dialog.ui-surface-floating and .dialogue-sheet use --sesl-blur-dialog alias to LG for Voice target, --sesl-blur-dialog-gallery as opt-in variant. --sesl-non-blur-alpha-lg=.98 for generic LG fallback; actual dialog inset drawable can be opaque. |
| Floating toolbar / projection backgrounds | [V:qa/t.java:124](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/qa/t.java:124), [V:qa/f1.java:88](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/qa/f1.java:88), [V:na/b.java:35](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/na/b.java:35) | Modes0/2; tuple interpolated by elevation: 0/2/4/8/16dp → ZERO/SM/MD/LG/XL. Background colour resource object defaults to 0. Rim on projection surface, not each icon. Background has normal/theme-specific variants. | .top-app-bar-action-group and backed standalone .top-app-bar-icon use --sesl-blur-toolbar = component-md at 4dp. Make backing state-dependent. Children of a shared group have transparent fill/no second filter or shadow. |
| Bottom navigation | [V:com/google/android/material/bottomnavigation/BottomNavigationView.java:48](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/google/android/material/bottomnavigation/BottomNavigationView.java:48), [V:com/google/android/material/bottomnavigation/BottomNavigationView.java:156](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/google/android/material/bottomnavigation/BottomNavigationView.java:156) | Default mode2, opt-in blur and rim attributes; MD pair, colour0; radius sesl_bottom_navigation_icon_only_mode_background_radius. Base bottom-navigation elevation=0dp; floating geometry may provide its own elevation. | .mobile-nav-tabs uses --sesl-blur-bottom-navigation = MD, tint0. Avoid assigning elevation merely because blur is present. Use source-backed floating variant's elevation when applicable. |
| Tab layout | [V:com/google/android/material/tabs/TabLayout.java:998](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/google/android/material/tabs/TabLayout.java:998) | MD pair, modes0/2, colour0, radius sesl_tablayout_item_radius; applies only when f6507q0==1 and v() is true (main/floating treatment, not all tab modes). | Backed tab container uses --sesl-blur-tabs=MD. Ordinary text tabs and individual selected tab indicators do not each receive backdrop blur/rim. |
| Divider action bar | [V:com/google/android/material/oneui/dividerbuttonlayout/DividerButtonLayout.java:219](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/google/android/material/oneui/dividerbuttonlayout/DividerButtonLayout.java:219) | MD pair, modes0/2, transparent colour; radius sesl_divider_button_layout_background_radius. | Grouped footer/action capsule uses --sesl-blur-toolbar and one rim. |
| Search plate / FAB | [V:androidx/appcompat/widget/SearchView.java:1110](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/appcompat/widget/SearchView.java:1110), [V:androidx/appcompat/widget/SearchView.java:1335](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/appcompat/widget/SearchView.java:1335), [V:androidx/appcompat/widget/SearchView.java:1592](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/appcompat/widget/SearchView.java:1592) | API36+; MD pair, modes0/2, colour0. .96 nonblur alpha, surface-brightest (#fcfcff light/#3a3a3d dark). Backed target switches with iconified state. | .floating-search-bar and backed .post-search-bar use --sesl-blur-search=MD, --sesl-blur-search-tint=transparent, --sesl-search-surface=surface-brightest. Preserve saved fill independently of blur. |
| Suggestion snackbar | [V:com/google/android/material/snackbar/SnackbarContentLayout.java:73](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/google/android/material/snackbar/SnackbarContentLayout.java:73), [V:com/google/android/material/snackbar/SnackbarContentLayout.java:106](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/google/android/material/snackbar/SnackbarContentLayout.java:106) | API36+, feature flag required; mode2/type1; **MD dark pair in both themes**, tint0. Rim helper called with false (dark rim) in both. Nonblur sesl_design_snackbar_suggest_background_color → surface-fixed. | .ui-toast/.toast when used as snackbar: --sesl-blur-snackbar=MD-dark and --sesl-rim-snackbar-color=#ffffff1a. Do not use a light curve because site theme is light. Keep plain toast variant separate. |
| Go-to-top / index-tip | [V:androidx/core/widget/x.java:11](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/core/widget/x.java:11), [V:androidx/core/widget/i0.java:450](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/core/widget/i0.java:450), [G:androidx/recyclerview/widget/SeslIndexTipView.java:232](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/recyclerview/widget/SeslIndexTipView.java:232) | Radius300 thick/controller pair, mode2/type1. Transparent background tint on success; provider supplies fallback fill, alpha, outline and elevation. | Future .ui-go-to-top/.ui-index-tip: --sesl-blur-thick. Do not assign to every popup; their bright/light and dark outputs differ from MD. |
| App bar “blur header” | [R:values/strings.xml:1402](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/strings.xml:1402) | Strings name SeslBlurHeaderBehavior and SeslBlurScrollingBehavior; executable classes not recovered in these app sources. No exact blur-header preset/policy established. | Keep viewport .progressive-blur-overlay--top explicitly a website adaptation. Proven native floating toolbar backing and native content fading can be mapped separately. Do not invent a universal full-width blurred app bar. |
| Chips | [R:values/colors.xml:135](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:135) | basic_token_effect_blur_chip_light=#b2f3f3f5, dark=#80000000. No SemBlurInfo invocation in the inspected Material chip classes. A colour token is not a blur renderer. | --sesl-chip-on-blur-fill-light:#f3f3f5b2; dark:#00000080. Use on .ui-chip only when intentionally placed on a blurred parent; no new child filter. Ordinary chips retain existing state/fill treatment. |

**Dialog condition caveat:** Voice m.java lines 713–738 contains a decompiled early-return condition involving the feature flag, panel/background eligibility and m7.q.R(context). Read literally, it can prevent reaching the blur call when the flag is true; the central wrapper then also rejects unsupported window blur. This apparent contradiction was not resolved by smali/runtime inspection. The explicit tuple is high-confidence evidence; “all Voice dialogs actively show this blur” is not. Do not paper over this with an invented capability explanation.

### Panes and drawers

- **Responsive drawer:** default canvas mode2, initial ZERO tuple, then elevation concept supplies interpolated tuple. [V:com/google/android/material/oneui/responsivepane/ResponsiveDrawerLayout.java:47](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/google/android/material/oneui/responsivepane/ResponsiveDrawerLayout.java:47), [V:com/google/android/material/oneui/responsivepane/ResponsiveDrawerLayout.java:65](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/google/android/material/oneui/responsivepane/ResponsiveDrawerLayout.java:65). Resize strategy chooses expanded LG/8dp and collapsed ZERO/0dp ([V:ya/e.java:50](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/ya/e.java:50), [V:ka/a.java:21](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/ka/a.java:21)). The concept interpolates curve, fallback alpha, elevation and foreground alpha with PathInterpolator(.22,.25,0,1), [V:ab/d.java:57](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/ab/d.java:57). Generic LG fallback alpha=.98, ZERO=0. It requires the relevant ResponsivePaneLayout parent/controller; a method call does not prove arbitrary hierarchy support.
- **Phone drawer:** inspected NavigationDrawerPhone delegates responsive pane behaviour; its ordinary background is app-local main_window_bg/search_main_background_color, [V:com/sec/android/app/voicenote/main/drawer/NavigationDrawerPhone.java:113](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/sec/android/app/voicenote/main/drawer/NavigationDrawerPhone.java:113). Do not replace a content host with a second blurred sheet. The actual responsive drawer surface owns the blur.
- **Floating pane docking preview:** mode default2; setBlurEffect(view) uses **integer preset105 light /120 dark**, optional corner radius for non-canvas, useType=0 ([V:com/google/android/material/oneui/floatingdock/FloatingPaneLayout.java:250](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/google/android/material/oneui/floatingdock/FloatingPaneLayout.java:250)). Internal blur-disable state installs sesl_floating_pane_pre_docking_effect_no_blur with #cce9e9ec light /#cc17171a dark ([V:com/google/android/material/oneui/floatingdock/FloatingPaneLayout.java:427](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/google/android/material/oneui/floatingdock/FloatingPaneLayout.java:427), [R:values/colors.xml:1135](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1135)).
- **Floating pane actual background:** rim attachment in ta/v.java:1769 chooses normal/minimised corner radius. Do not assume its docking-preview integer preset is also the final pane's shared elevation curve.
- **Web:** add --sesl-blur-drawer=component-lg and --sesl-non-blur-alpha-lg for an expanded responsive .ui-drawer surface; interpolate backing and rim opacity from 0 to1 with open progress, without fading content. Add --sesl-pane-docking-fallback-light:#e9e9eccc and dark:#17171acc. The exact 105/120 numerical curves are **unknown** from these sources; use a clearly labelled component-MD/LG approximation until native preset attrs are captured. A future .ui-floating-pane is a proposed selector, not an existing component claim.

### Exact tint and fallback resource ledger

Android colours are AARRGGBB; web values below are RRGGBBAA.

| Resource | Android light /dark | Web light /dark | Evidence |
| --- | --- | --- | --- |
| basic_token_effect_blur_surface | #ccfcfcff /#cc3a3a3d | #fcfcffcc /#3a3a3dcc | [R:values/colors.xml:144](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:144) |
| sesl_popup_menu_blur_background(_dark) | alias light surface /#1affffff | #fcfcffcc /#ffffff1a | [R:values/colors.xml:1253](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1253) |
| sesl_dialog_blur_background_color | #0d000000 both | #0000000d | [R:values/colors.xml:1074](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1074) |
| sesl_bottom_navigation_background_blur_* | transparent /#1affffff | transparent /#ffffff1a | [R:values/colors.xml:1000](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1000) |
| sesl_floating_toolbar_background_blur_* | transparent /#1affffff | transparent /#ffffff1a | [R:values/colors.xml:1144](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1144) |
| sesl_figma_floating_component_blur_background_dark | #1affffff | #ffffff1a | [R:values/colors.xml:1131](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1131) |
| sesl_tablayout_main_background_blur | transparent | transparent | [R:values/colors.xml:1406](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1406) |
| sesl_divider_button_layout_background_blur | transparent | transparent | [R:values/colors.xml:1097](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1097) |
| nonblur ZERO /SM /MD /LG /XL alpha | 0 /.96 /.96 /.98 /.98; same day/night aliases | 0 /96% /96% /98% /98% | [R:values/dimens.xml:2423](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2423), [V:ka/a.java:33](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/ka/a.java:33) |

The default Voice colour object is directly inspectable in [k/a.java:10](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/k/a.java:10): constructor super(0,0), toString ThemeResourceColor(resourceLight=0, resourceDark=0). This resolves the obfuscated new k.a() at the component call sites.

A dark-white blur colour resource can coexist with a call site that explicitly requests 0; call-site evidence wins. Saved drawable, component styling and native blur fill are different layers. Nonblur .96 rounds to 245/255; .98 rounds to 250/255 when using the observed round(alpha*255) pattern. Search confirms the pattern explicitly. Do not put opacity:.96 on a whole component.

## 5. Correcting the website's blur tokens

Current evidence: [sesl-tokens.css:362](/Users/tjg/Development/TJG-Website/app/styles/sesl-tokens.css:362), [ui.css:190](/Users/tjg/Development/TJG-Website/app/styles/ui.css:190), [sesl-skin.css:106](/Users/tjg/Development/TJG-Website/app/styles/sesl-skin.css:106).

### What to correct immediately

- Replace the statement that the linear contrast/brightness chain is the native colour transform. Retain it only as a named approximation.
- Correct dialog minX values and expose curveLevel separately.
- Separate component-MD, popup-handset, dialog-LG, thick-controller and fixed-dark-snackbar aliases.
- Stop globally applying #fcfcffcc on top of MD curves for toolbar/search/navigation. The source builders in those components ask for 0.
- Use separate SM/MD/LG/XL nonblur alpha tokens rather than one 96% default for everything.
- Treat native radius→CSS scale as calibration, not “Samsung units are a sixth”.
- Put colour curve before spatial blur if deliberately following Gallery's inspected processing order.
- Keep html[data-sesl-redesign] gating on every added override; useSesl() should gate semantic component behaviour as today. Do not apply research styling to the legacy experience.

### Derived linear fallback, with every preset worked

A reasonable CSS-only **endpoint/secant approximation**, not the nonlinear algorithm, is:

~~~text
A = (ymax-ymin)/(xmax-xmin)
B = (ymin-A*xmin)/255
brightness = A+2B
contrast = A/brightness
~~~

For normalized input x, contrast(C) then brightness(J) gives J*C*x + J*(1-C)/2 = A*x+B (before clamping). **L does not enter this secant; it enters the actual Bézier construction.** This is why a linear chain cannot encode the whole preset.

Recommended compatibility order for the Gallery-inspired approximation: contrast(C) brightness(J) saturate(K) blur(radius). K is only a proportional-saturation strength proxy; the CSS operation still differs. This also avoids suggesting colour-after-blur matches the inspected Gallery chain. Native SemBlurInfo's order remains unknown.

| Preset | K proxy | A | B | C contrast | J brightness |
| --- | ---: | ---: | ---: | ---: | ---: |
| ZERO | 1 | 1 | 0 | 1 | 1 |
| SM light | 2.00 | .579545 | .445909 | .393883 | 1.471364 |
| SM dark | 1.81 | .585957 | .087451 | .770126 | .760859 |
| MD light | 1.64 | .347727 | .658369 | .208912 | 1.664465 |
| MD dark | 1.64 | .347234 | .122353 | .586604 | .591940 |
| LG light | 1.49 | .208636 | .791257 | .116482 | 1.791150 |
| LG dark | 1.49 | .238723 | .140392 | .459518 | .519508 |
| XL light | 1.36 | .162273 | .841827 | .087909 | 1.845927 |
| XL dark | 1.36 | .151915 | .154902 | .329020 | .461719 |
| Popup handset /Gallery light | 3.25 | .173636 | .831355 | .094555 | 1.836346 |
| Popup handset /Gallery dark | 2.96 | .217021 | .143922 | .429861 | .504864 |
| Thick light | 1.64 | .347727 | .672487 | .205428 | 1.692701 |
| Thick dark | 2.00 | .470196 | .132549 | .639467 | .735294 |
| App MD dark31.3 | 1.64 | .346809 | .122745 | .585530 | .592299 |

Example: LG light A=45.9/220=.20863636; B=(204.9-15A)/255=.79125668; J=1.79114973; C=.11648184. Current contrast(.123) brightness(1.777) comes from a different/misread endpoint geometry. LG dark uses xmin=0, not -15, yielding C=.459518 and J=.519508.

### Token and selector proposal

These snippets illustrate the corrected compatibility mode; they are not native-parity claims. Theme selection must follow the site's existing explicit theme + system theme rules in all three existing blocks.

~~~css
html[data-sesl-redesign] {
  --sesl-non-blur-alpha-sm: 96%;
  --sesl-non-blur-alpha-md: 96%;
  --sesl-non-blur-alpha-lg: 98%;
  --sesl-non-blur-alpha-xl: 98%;
  --sesl-non-blur-alpha: var(--sesl-non-blur-alpha-md);

  --sesl-blur-component-md-light:
    contrast(.208912) brightness(1.664465) saturate(1.64)
    blur(var(--sesl-blur-radius-md));
  --sesl-blur-component-md-dark:
    contrast(.586604) brightness(.591940) saturate(1.64)
    blur(var(--sesl-blur-radius-md));
  --sesl-blur-component-lg-light:
    contrast(.116482) brightness(1.791150) saturate(1.49)
    blur(var(--sesl-blur-radius-lg));
  --sesl-blur-component-lg-dark:
    contrast(.459518) brightness(.519508) saturate(1.49)
    blur(var(--sesl-blur-radius-lg));
  --sesl-blur-popup-handset-light:
    contrast(.094555) brightness(1.836346) saturate(3.25)
    blur(var(--sesl-blur-radius-xl));
  --sesl-blur-popup-handset-dark:
    contrast(.429861) brightness(.504864) saturate(2.96)
    blur(var(--sesl-blur-radius-xl));

  --sesl-blur-component-md: var(--sesl-blur-component-md-light);
  --sesl-blur-component-lg: var(--sesl-blur-component-lg-light);
  --sesl-blur-popup-handset: var(--sesl-blur-popup-handset-light);

  /* Explicit product choice: target Voice handset popup. */
  --sesl-blur-popup: var(--sesl-blur-popup-handset);
  --sesl-blur-dialog: var(--sesl-blur-component-lg);
  --sesl-blur-toolbar: var(--sesl-blur-component-md);
  --sesl-blur-search: var(--sesl-blur-component-md);
  --sesl-blur-tabs: var(--sesl-blur-component-md);
  --sesl-blur-bottom-navigation: var(--sesl-blur-component-md);
  --sesl-blur-drawer: var(--sesl-blur-component-lg);
  --sesl-blur-snackbar: var(--sesl-blur-component-md-dark);
  --sesl-blur-popup-tint: transparent;
  --sesl-blur-dialog-tint: #0000000d;
  --sesl-blur-search-tint: transparent;
  --sesl-rim-width: 1px;
  --sesl-rim-color: #ffffffb3;
  --sesl-rim-snackbar-color: #ffffff1a;
}
html[data-sesl-redesign][data-theme="dark"] {
  --sesl-blur-component-md: var(--sesl-blur-component-md-dark);
  --sesl-blur-component-lg: var(--sesl-blur-component-lg-dark);
  --sesl-blur-popup-handset: var(--sesl-blur-popup-handset-dark);
  --sesl-rim-color: #ffffff1a;
}
/* Repeat those aliases under:
   @media(prefers-color-scheme:dark) { html[data-sesl-redesign]:not([data-theme="light"]) ... }
   as required by the existing theme contract. */

html[data-sesl-redesign] .ui-dialog.ui-surface-floating {
  --ui-blur: var(--sesl-blur-dialog);
  --ui-blur-tint: var(--sesl-blur-dialog-tint);
  --sesl-non-blur-alpha: var(--sesl-non-blur-alpha-lg);
}
html[data-sesl-redesign] :is(.floating-search-bar,.post-search-bar) {
  --ui-blur: var(--sesl-blur-search);
  --ui-blur-tint: var(--sesl-blur-search-tint);
  --ui-floating-fill: var(--sesl-sys-surface-brightest);
}
html[data-sesl-redesign] .mobile-nav-tabs {
  --ui-blur: var(--sesl-blur-bottom-navigation);
  --ui-blur-tint: transparent;
}
~~~

The legacy skin currently hardcodes popup filter/tint in its grouped selectors. Repoint those declarations to the surface-specific variables too, or the new aliases will not take effect. .ui-surface-floating already consumes --ui-blur and --ui-blur-tint; keep that contract. Add thin preset modifiers or explicit component rules, not copies of the entire floating-surface implementation.

### SVG lookup-curve option and its limits

[MDN backdrop-filter](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/backdrop-filter) includes SVG url() in its syntax. [feComponentTransfer](https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Element/feComponentTransfer) can perform component-wise table remapping; it operates on non-premultiplied values and defaults to linearRGB. Set **color-interpolation-filters="sRGB"** when modelling the 8-bit channel LUT instead. Neither this colour-space choice nor LUT sampling alone proves a full match to the native compositor.

Generate all 256 LUT entries, normalize each by255, and use them for R/G/B tableValues. Do not provide only xmin/xmax endpoints or treat six Bézier controls as tableValues. The five sample entries above are diagnostics, not a production table.

~~~xml
<svg width="0" height="0" aria-hidden="true" focusable="false">
  <defs>
    <filter id="sesl-md-light" color-interpolation-filters="sRGB"
            x="-50%" y="-50%" width="200%" height="200%">
      <!-- All 256 generated values, each divided by255, replace LUT256. -->
      <feComponentTransfer>
        <feFuncR type="table" tableValues="LUT256"/>
        <feFuncG type="table" tableValues="LUT256"/>
        <feFuncB type="table" tableValues="LUT256"/>
        <feFuncA type="identity"/>
      </feComponentTransfer>
      <!-- This is still a CSS/SVG saturation proxy, not the max-based AGSL. -->
      <feColorMatrix type="saturate" values="1.64"/>
    </filter>
  </defs>
</svg>
~~~

LUT256 is an explanatory placeholder in this research document, not valid ready-to-deploy SVG. The generator must supply the complete list. For a self-contained filter, append feGaussianBlur with the calibrated CSS sigma; alternatively keep blur() after url() in the filter list. Expand filter bounds enough to avoid clipping and preserve border-radius clipping on the actual surface. Keep SVG definitions in the document rather than display:none until behaviour is verified.

~~~css
/* Compatibility chain is the default. */
html[data-sesl-redesign] .ui-surface-floating {
  background: color-mix(in srgb, var(--ui-floating-fill)
    var(--sesl-non-blur-alpha), transparent);
}
@supports (backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)) {
  html[data-sesl-redesign]:not([data-progressive-blur="false"])
    .ui-surface-floating {
    background: var(--ui-blur-tint);
    -webkit-backdrop-filter: var(--ui-blur);
    backdrop-filter: var(--ui-blur);
  }
}
/* Only set this marker after the URL-backed path was actually validated
   for this rendering environment; CSS.supports() is not a pixel test. */
html[data-sesl-redesign][data-sesl-lut-backdrop="true"]:not([data-progressive-blur="false"])
  :is(.floating-search-bar,.post-search-bar) {
  backdrop-filter: url("#sesl-md-light") blur(var(--sesl-blur-radius-md));
}
/* Dark lookup variant must reference a separate sesl-md-dark filter. */

@media (prefers-reduced-transparency: reduce) {
  html[data-sesl-redesign] .ui-surface-floating {
    -webkit-backdrop-filter: none !important;
    backdrop-filter: none !important;
    background: var(--ui-floating-fill) !important; /* opaque accessibility adaptation */
  }
}
~~~

Do not blindly put a url() declaration after a basic fallback: an engine may parse/accept the declaration and then fail to render the SVG backdrop filter, replacing a working fallback with nothing. [MDN browser-compat-data issue24110](https://github.com/mdn/browser-compat-data/issues/24110) records the Firefox/Safari gap. Treat this as an engine-dependent enhancement, with **no claim here of current cross-browser pixel verification**. Chrome/Chromium is the first candidate to test; Firefox/Safari need the plain-filter/nonblur route unless actual rendering tests show otherwise.

That final reduced-transparency rule must cover all backed legacy selectors too (.floating-search-bar, .post-search-bar, .mobile-nav-tabs, .dialogue-sheet, .shortcut-popover-fill and backed app-bar capsules). It must outrank the legacy skin's existing !important declarations; place it after that skin or use matching specificity. The sample only demonstrates the shared primitive. The LUT enhancement must also obey the existing blur-off preference, as its selector above does.

The exact max-channel saturation requires a custom programmable colour processor (e.g. WebGL/AGSL equivalent) or a more involved filter construction; feColorMatrix/saturate is not it. Browsers cannot simply sample arbitrary live DOM into a WebGL texture. Do not introduce expensive scene duplication merely to claim exactness; document the CSS colour limitation.

## 6. SESL9.5 rim and shared stroke helper

### Authoritative rim specification

[V:r1/a.java:875](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/r1/a.java:875) returns when radius<=0 or an active Samsung theme is applied. It creates SeslStrokeDrawable with no wrapped drawable, sets inner width, supplies light/dark start colour + transparent end, reads gradient stops, sets angle270, sets corner radius, and **sets the view foreground**.

| Item | Exact value | Evidence |
| --- | --- | --- |
| Width | 1dp | [R:values/dimens.xml:2780](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2780) sesl_stroke_inner_width |
| Shared-helper start, light | #b3ffffff =179/255=70.196% | [R:values/colors.xml:1364](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1364) |
| Shared-helper start, dark | #1affffff =26/255=10.196% | same |
| End | #00ffffff | same |
| Stops | [0,.75] | [R:values/arrays.xml:128](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/arrays.xml:128) |
| Angle | 270 native; top→bottom | [V:r1/a.java:897](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/r1/a.java:897), [V:androidx/core/oneui/graphics/drawable/SeslStrokeDrawable.java:351](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/core/oneui/graphics/drawable/SeslStrokeDrawable.java:351) |
| Basic-token outline start | light #b2ffffff=69.804%; dark #1affffff | [R:values/colors.xml:138](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:138) |
| Basic-token outline end | #00ffffff in both | same |

Drawable gradient direction is derived from (cos(angle),-sin(angle)) across the bounds; 270 therefore maps to CSS **to bottom**, not CSS270deg. The rim is inside the edge: the stroke centre is inset by half its width (plus any configured inner inset), [V:androidx/core/oneui/graphics/drawable/SeslStrokeDrawable.java:316](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/core/oneui/graphics/drawable/SeslStrokeDrawable.java:316). It caches its gradient by bounds and reads/clamps radii; smooth-corner support is requested via reflected GradientDrawable.setSmoothCorner ([V:androidx/core/oneui/graphics/drawable/SeslStrokeDrawable.java:644](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/core/oneui/graphics/drawable/SeslStrokeDrawable.java:644)). Ordinary CSS border-radius cannot be asserted to reproduce that contour.

### Every shared-helper call site in Voice Recorder

These are the 15 direct r1.a.b(...) invocations found in the reference source, not a list inferred from component names.

| Source | Surface |
| --- | --- |
| [V:ua/c.java:110](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/ua/c.java:110) | View used during pane/background transition |
| [V:androidx/core/widget/i0.java:455](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/core/widget/i0.java:455) | Go-to-top overlay |
| [V:androidx/appcompat/app/m.java:738](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/appcompat/app/m.java:738) | Alert parent panel |
| [V:androidx/appcompat/widget/SearchView.java:1316](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/appcompat/widget/SearchView.java:1316) | Backed search plate or FAB |
| [V:androidx/appcompat/widget/b2.java:560](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/appcompat/widget/b2.java:560) | Whole popup content, conditional branch |
| [V:androidx/recyclerview/widget/q3.java:123](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/recyclerview/widget/q3.java:123) | Index-tip overlay |
| [V:qa/t.java:163](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/qa/t.java:163) | Projection background |
| [V:qa/f1.java:140](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/qa/f1.java:140) | Floating app-bar projection backing view |
| [V:ta/v.java:1769](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/ta/v.java:1769) | Floating pane normal/minimised background |
| [V:com/google/android/material/bottomnavigation/BottomNavigationView.java:62](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/google/android/material/bottomnavigation/BottomNavigationView.java:62) | Opt-in bottom-navigation container |
| [V:com/google/android/material/snackbar/SnackbarContentLayout.java:98](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/google/android/material/snackbar/SnackbarContentLayout.java:98) | Suggestion snackbar, forced dark treatment |
| [V:com/google/android/material/tabs/TabLayout.java:274](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/google/android/material/tabs/TabLayout.java:274) | Tab-layout backed container |
| [V:com/google/android/material/oneui/responsivepane/ResponsiveDrawerLayout.java:220](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/google/android/material/oneui/responsivepane/ResponsiveDrawerLayout.java:220) | Responsive drawer background |
| [V:com/google/android/material/oneui/dividerbuttonlayout/DividerButtonLayout.java:94](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/google/android/material/oneui/dividerbuttonlayout/DividerButtonLayout.java:94) | Divider/action-group container |
| [V:com/sec/android/app/voicenote/ui/actionbar/MenuPopup.java:258](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/sec/android/app/voicenote/ui/actionbar/MenuPopup.java:258) | App-specific menu |

Separate direct XML uses of SeslStrokeDrawable include focus-only picker/compound-button/button resources; they are not additional always-visible decorative rims.

**App-local toast exception:** [V:com/sec/android/app/voicenote/common/util/ToastBorderDrawable.java:31](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/sec/android/app/voicenote/common/util/ToastBorderDrawable.java:31) uses the basic-token colours and 1dp border-md, with a gradient over the **full height**, not the helper's .75 stop. ToastHelper installs it only in dark theme ([V:com/sec/android/app/voicenote/common/util/ToastHelper.java:140](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/sec/android/app/voicenote/common/util/ToastHelper.java:140)). Do not give a toast the helper's light70% rim and call it native.

### CSS for the existing .ui-rim and .ui-surface-floating

~~~css
html[data-sesl-redesign] :is(.ui-rim,.ui-surface-floating) {
  position: relative;
}
html[data-sesl-redesign] :is(.ui-rim,.ui-surface-floating)::after {
  content: "";
  pointer-events: none;
  position: absolute;
  inset: 0;
  border-radius: inherit;
  padding: var(--sesl-rim-width,1px);
  background: linear-gradient(to bottom,var(--sesl-rim-color),#ffffff00 75%);
  -webkit-mask: linear-gradient(#fff 0 0) content-box,linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#fff 0 0) content-box,linear-gradient(#fff 0 0);
  mask-composite: exclude;
}
~~~

This matches the static gradient/ring design, subject to antialiasing and contour differences. No rotation, moving highlight, pulsing glow, refraction or backdrop-filter belongs to the rim itself.

The source helper replaces foreground; the website should preserve separate focus/ripple/state layers. The existing Twidget backport deliberately composes foregrounds instead of erasing them: [backport notes](/Users/tjg/Development/XFollowerWidget/docs/sesl95-surface-backport.md:9), [renderer](/Users/tjg/Development/XFollowerWidget/app/src/main/java/com/tjg/twidget/ui/SeslSurfaceHighlight.kt). This is supporting implementation history, not native proof for extra surface families.

## 7. Focus strokes and “show button shapes”

These are accessibility/input treatments, not decorative blur outlines.

| Effect | Exact evidence and values | Web mapping |
| --- | --- | --- |
| List choice focus | [R:values/styles.xml:1393](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/styles.xml:1393) dark attr seslListChoiceBackgroundIndicatorFocusStroke → sesl_focus_stroke_square_dark; light counterpart at1409. Square resource has activeState=focused and radius0. [R:drawable/sesl_focus_stroke_square_light.xml:2](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable/sesl_focus_stroke_square_light.xml:2). | .ui-row:focus-visible/.ui-menu-item:focus-visible: 3px inner stroke. Use border-radius appropriate to the clipped row, not a new decorative surface. |
| Width and colour | sesl_focus_stroke_width=3dp; light=basic_token_primary_40=#598fff; dark=primary_50=#387aff. [R:values/dimens.xml:2478](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2478), [R:values/colors.xml:1150](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1150), [R:values/colors.xml:204](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:204). | New --sesl-focus-stroke-width:3px, --sesl-focus-stroke-color-light:#598fff, dark:#387aff. Existing primary-high is **not** this exact pair. Preserve custom-accent support as an intentional site adaptation if desired. |
| Focus visibility gate | focused-state drawables additionally require desktop mode or sesl.debug.focus.stroke, [V:androidx/core/oneui/graphics/drawable/SeslStrokeDrawable.java:166](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/core/oneui/graphics/drawable/SeslStrokeDrawable.java:166), [V:androidx/core/oneui/graphics/drawable/SeslStrokeDrawable.java:528](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/core/oneui/graphics/drawable/SeslStrokeDrawable.java:528). Some dialog styles explicitly set the list focus attr null ([R:values/styles.xml:1697](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/styles.xml:1697),1917). | Use :focus-visible rather than hiding keyboard focus on a phone browser. This is a portable accessibility adaptation, not an exact Samsung input-mode test. |
| Compound button | icon-sized layer, inner inset2dp, width3dp, corner radius=compound_button_ripple_radius, active focused. [R:drawable/sesl_focus_stroke_compound_button_light.xml:4](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable/sesl_focus_stroke_compound_button_light.xml:4), [R:values/dimens.xml:2257](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2257). | .ui-radio and checkbox icon focus belongs around the control icon, inset2px from its icon/layer bounds. Do not outline the whole label. A pseudo border at inset2px is more faithful than current 2px outline offset+2. |
| Switch | focus shape radius13.5dp, width3dp; switch focus gap token2dp. [R:drawable/sesl_focus_stroke_switch_light.xml:5](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable/sesl_focus_stroke_switch_light.xml:5), [R:values/dimens.xml:2787](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2787). | .ui-switch:has(input:focus-visible) .ui-switch-indicator gets a separate 3px ring with the2px gap policy. Keep native switch geometry independent. |
| Show button shapes | show_button_background setting; action/more-button shape uses fill selector and stroke selector; radius2dp, **stroke2px, not2dp**. [V:androidx/appcompat/app/m.java:414](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/appcompat/app/m.java:414), [R:drawable/sesl_action_icon_button_show_button_shapes_shape_mark.xml:2](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable/sesl_action_icon_button_show_button_shapes_shape_mark.xml:2), [R:values/dimens.xml:2738](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2738). | Optional explicit user setting/data-show-button-shapes, not default borders on all buttons. New --sesl-show-button-shape-stroke-width:2px and --sesl-show-button-shape-radius:2px; source physical px vs CSS px needs density consideration. |
| Shape fill/stroke states | default fill#47ffffff, disabled#66ffffff; default stroke#4d000000, disabled#66000000. [R:values/colors.xml:1337](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1337), colour selectors below. Dialog shape fill#47ffffff. | New shape-state tokens; retain disabled appearance rather than fading the whole border indiscriminately. |

~~~css
html[data-sesl-redesign] {
  --sesl-focus-stroke-width: 3px;
  --sesl-focus-stroke-color: #598fff;
  --sesl-compound-button-focus-inset: 2px;
}
html[data-sesl-redesign][data-theme="dark"] {
  --sesl-focus-stroke-color: #387aff;
}
html[data-sesl-redesign] :is(.ui-row,.ui-menu-item):focus-visible {
  outline: var(--sesl-focus-stroke-width) solid var(--sesl-focus-stroke-color);
  outline-offset: calc(-1 * var(--sesl-focus-stroke-width));
}
~~~

Add the same system-dark alias rule as for blur. Existing ui.css uses 2px primary-high outlines; that is a site approximation, not the inspected SESL focus token.

## 8. Search hint sheen and other glows

The inspectable search sheen is on **semantic hint glyphs**, not a moving ring or a loading shimmer across the whole search plate.

Evidence: [V:androidx/appcompat/widget/m4.java:28](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/appcompat/widget/m4.java:28), [V:androidx/appcompat/widget/m4.java:112](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/appcompat/widget/m4.java:112), [V:androidx/appcompat/widget/m4.java:230](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/appcompat/widget/m4.java:230), [V:androidx/appcompat/widget/m4.java:455](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/appcompat/widget/m4.java:455), [R:values/colors.xml:1308](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:1308), [R:values/dimens.xml:2704](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2704), [V:androidx/appcompat/widget/SearchView.java:724](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/androidx/appcompat/widget/SearchView.java:724).

- Base four-colour horizontal gradient: #7659ee, #3581ff, #31afff, #79ccca; evenly spaced.
- Bright gradient: #7825ff, #2ad2ff, #35ffff, #32ffff. These are two compositing layers, not light/dark variants.
- Band width140dp. Base-band mask stops [0,.3,.7,1] with alpha [0,1,1,0]; white highlight-band stops [0,.3,.4,.6,.7,1] with alpha [0,128/255,191/255,191/255,128/255,0].
- Matrix preSkew is +1 or-1 by direction (45-degree x shear); travel goes from one band-width before the hint to beyond its full width, reversing for RTL. Mask uses DST_IN.
- Reveal: start delay350ms, duration500ms, PathInterpolator(.6,0,.83,.83).
- Sheen: delay600ms, duration1300ms, PathInterpolator(.3,.1,.7,.9), repeatCount0.
- Enabled only for the semantic text visual flag; empty text + nonempty hint required. Nonempty typed text consumes/cancels it. Attachment and visibility control deferred starts; do not loop it every live update.
- Reduced-motion: show final base gradient without moving reveal/band. This is the appropriate web adaptation.

Tokens: --sesl-search-hint-sheen-band-width:140px; --sesl-search-hint-reveal-delay:350ms; --sesl-search-hint-reveal-duration:500ms; --sesl-search-hint-sheen-delay:600ms; --sesl-search-hint-sheen-duration:1300ms; --sesl-search-hint-reveal-ease and --sesl-search-hint-sheen-ease with the above cubic-bezier controls. Add --sesl-search-hint-color-1..4 and --sesl-search-hint-bright-color-1..4.

A concrete CSS base for a deliberately added semantic-hint span:

~~~css
html[data-sesl-redesign] .ui-search-semantic-hint {
  color: transparent;
  background: linear-gradient(90deg,#7659ee,#3581ff,#31afff,#79ccca);
  background-clip: text;
  -webkit-background-clip: text;
}
~~~

Use an overlaid duplicate/masked glyph layer for the bright band; a simple full-element gradient animation is only an approximation. Keep actual placeholder/label accessibility and cancel on typing. Do not add a semantic-AI sheen to the site's ordinary search without a product decision.

Gallery also includes GuidingLightRenderEffect with glow, albedo, border and reflection uniforms ([G:com/samsung/android/sesl/visualeffect/lighteffects/guidinglight/GuidingLightRenderEffect.java:1](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/com/samsung/android/sesl/visualeffect/lighteffects/guidinglight/GuidingLightRenderEffect.java:1)). This is a separate visual-effects package; finding those knobs does not establish default SESL button/menu glow. Voice recording “focusing spot/ambient” colours are app-specific per recording mode ([V:com/sec/android/app/voicenote/common/util/UiUtil.java:317](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/sec/android/app/voicenote/common/util/UiUtil.java:317)), not general UI focus strokes.

## 9. Fading edges: alpha shader, not progressive blur

### Heights and scalar tokens

[R:values/dimens.xml:2398](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2398):

| Resource suffix under sesl_fading_edge_ | dp | Proposed token |
| --- | ---: | --- |
| top_height | 48 | --sesl-fading-edge-top-height |
| bottom_height | 40 | --sesl-fading-edge-bottom-height |
| bottom_padding | 18 | --sesl-fading-edge-bottom-padding |
| extra_top_height | 116 | --sesl-fading-edge-extra-top-height |
| extra_bottom_height | 120 | --sesl-fading-edge-extra-bottom-height |
| on_status_bar_top_height | 80 | --sesl-fading-edge-on-status-bar-top-height |
| on_status_bar_extra_top_height | 148 | --sesl-fading-edge-on-status-bar-extra-top-height |
| on_navi_bar_bottom_height | 92 | --sesl-fading-edge-on-navi-bar-bottom-height |
| on_navi_bar_bottom_height_with_task_bar | 100 | --sesl-fading-edge-on-navi-bar-bottom-height-with-task-bar |
| on_navi_bar_extra_bottom_height | 154 | --sesl-fading-edge-on-navi-bar-extra-bottom-height |

Floating tab-toolbar horizontal fade length52dp: [R:values/dimens.xml:2808](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2808). Voice transcript overrides56dp top/146dp bottom: [R:values/dimens.xml:3080](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:3080). These are application overrides, not replacements for the generic heights.

### Shader path

[G:androidx/core/util/SeslFadingEdgeShaderController.java:33](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/core/util/SeslFadingEdgeShaderController.java:33) defines cubic easings; [G:defpackage/nc.java:9](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/defpackage/nc.java:9) contains the complete AGSL; [G:androidx/core/util/SeslFadingEdgeHelperImpl.java:499](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/core/util/SeslFadingEdgeHelperImpl.java:499) applies geometry.

| Slot | Cubic controls (x1,y1,x2,y2) |
| --- | --- |
| Top | (.38,0,.54,1) |
| Top extra | (.62,0,.74,1) |
| Top over status bar | (.42,0,.58,1) |
| Top extra over status bar | (.70,0,.80,1) |
| Bottom | (.35,0,.40,1) |
| Bottom extra | (.35,0,.60,1) |
| Bottom over navigation bar | (.46,0,.58,1) |
| Bottom over taskbar | (.80,0,.35,1) |
| Bottom extra over navigation bar | (.35,0,.60,1) |

Shader:

~~~text
t = clamp(localY / resolutionY,0,1)
t = clamp(t*(1-startAlpha)+startAlpha,0,1)
alpha = clamp(1 - cubicBezierYatX(t,controls),0,1)
alpha += deterministicNoise(localCoord) * ditherStrength/255
~~~

The cubic solver performs up to6 Newton iterations, slope threshold .0001 and error threshold .0001. DitherStrength=3. Initial startAlpha=.04 for all; updating bottom type changes it to .04 when navigation-bar overlap is active and .2 otherwise ([G:androidx/core/util/SeslFadingEdgeShaderController.java:188](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/core/util/SeslFadingEdgeShaderController.java:188)). startAlpha is an **input-coordinate offset**, not the final endpoint opacity.

Top uses the base local direction; bottom rotates180 degrees. Shader path needs API33+. API37+ can use custom RuntimeXfermode unless forced legacy; the custom code handles premultiplication explicitly. With configured colour0 it uses DST_OUT/restore-unclipped-layer to remove content alpha; with a nonzero colour it overlays the RGB with SRC_OVER. Colour-change animation duration300ms. [G:androidx/core/util/SeslFadingEdgeHelperImpl.java:376](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/core/util/SeslFadingEdgeHelperImpl.java:376), [G:androidx/core/util/SeslFadingEdgeHelperImpl.java:653](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/core/util/SeslFadingEdgeHelperImpl.java:653), [G:androidx/core/util/SeslFadingEdgeHelperImpl.java:100](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/core/util/SeslFadingEdgeHelperImpl.java:100).

Dynamic height depends on visible scroll extent, offset/range, last-item visibility, edge-to-edge overlap, available bounds and explicit hide/clamp/override calls. Heights are clamped when a small viewport cannot accommodate both edges. A permanent viewport gradient is not equivalent.

### Legacy gradient path

[G:androidx/core/util/SeslFadingEdgeLegacyHelperImpl.java:60](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/core/util/SeslFadingEdgeLegacyHelperImpl.java:60), [G:androidx/core/util/SeslFadingEdgeLegacyHelperImpl.java:289](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/core/util/SeslFadingEdgeLegacyHelperImpl.java:289):

| Edge | Positions | Alphas |
| --- | --- | --- |
| Top | [0,.28,1] | [255,224,0] |
| Bottom | [0,.32,1] | [255,224,0] |
| Top extra | [0,.16,.65,1] | [255,224,163,0] |
| Bottom extra | [0,.12,.48,1] | [255,224,163,0] |

These are LinearGradient overlays, not Gaussian blur. The legacy path and AGSL easing should remain separately named if both are offered.

### Web adaptation and current ProgressiveBlur correction

[ProgressiveBlur.tsx:8](/Users/tjg/Development/TJG-Website/app/components/ProgressiveBlur.tsx:8) layers seven masked backdrop blurs at1/2/4/8/16/32/64px plus a fill gradient. That is a valid website visual, but **not a direct implementation of the inspected SESL fader**.

For SESL mode:

- Tie a single content-edge alpha mask/colour-overlay to the scrolling region's bounds and available content, not the whole window by default.
- Sample the cubic-inverted alpha formula to generate CSS linear-gradient stops (e.g. 33 or65 samples) or an SVG mask. CSS cubic-bezier() in animation timing does not change a spatial gradient.
- Use a content mask for the source colour0/DST_OUT case; use a noninteractive colour overlay for the SRC_OVER case.
- Keep controls and focus rings outside the masked scroll-content layer. Do not reduce pointer target hit areas with a visual fade.
- Use safe-area insets only when relevant; website browser chrome is not Android's status/navigation/taskbar.
- Avoid placing a 64px blurred layer behind an already blurred toolbar merely to emulate a content fader.

Concrete legacy fallback (colour-overlay case):

~~~css
html[data-sesl-redesign] .ui-scroll-fade-top {
  position: absolute;
  inset: 0 0 auto;
  height: var(--sesl-fading-edge-top-height,48px);
  pointer-events: none;
  background: linear-gradient(to bottom,
    var(--sesl-fading-edge-color),
    color-mix(in srgb,var(--sesl-fading-edge-color) 87.843%,transparent) 28%,
    transparent);
}
html[data-sesl-redesign] .ui-scroll-fade-bottom {
  position: absolute;
  inset: auto 0 0;
  height: var(--sesl-fading-edge-bottom-height,40px);
  pointer-events: none;
  background: linear-gradient(to top,
    var(--sesl-fading-edge-color),
    color-mix(in srgb,var(--sesl-fading-edge-color) 87.843%,transparent) 32%,
    transparent);
}
~~~

.ui-scroll-fade-top/bottom and --sesl-fading-edge-color are proposed names. For alpha-removal, invert these opacity profiles into a mask rather than painting background colour. Keep the native height/padding policy in JS layout state; do not infer scroll endpoints solely from intersection with a viewport-level blur overlay.

## 10. Scrims, dimming, elevation and shadows

### Scrim tokens

[R:values/colors.xml:234](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:234):

| Basic token /existing --sesl-state-* alias | Light CSS | Dark CSS |
| --- | --- | --- |
| scrim-default | #0000002e (18.039%) | #000000b2 (69.804%) |
| scrim-help-overlay | #252528bf (74.902%) | same |
| scrim-on-blur-small-screen | #00000026 (14.902%) | same |
| scrim-on-blur-small-screen-variant | #000000cc (80%) | same |

The existing sesl-tokens.css already transcribes these ARGB→RGBA values correctly. .ui-dialog::backdrop and .dialogue-overlay can keep --sesl-state-scrim-default as a design-token choice.

Native window dim resources are not identical in every style: styles.xml1736/1997 use .65;1956/2038 use .18;3133/3165 use .6. [R:values/styles.xml:1736](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/styles.xml:1736), [R:values/styles.xml:1956](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/styles.xml:1956), [R:values/styles.xml:3133](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/styles.xml:3133). Do not describe70% dark scrim as the exact dim amount of every dialog. The resource navigation_drawer_scrim_color=#33000000 (20%) at colors.xml842 is an app-specific drawer scrim, not the common18% token.

Use one backdrop/scrim layer per modal surface. A dialog's5.098% black blur tint belongs **inside its rounded bounds** and is not a replacement for the full-screen dim. For a native <dialog>, keep ::backdrop and surface fill separate; avoid adding a second full-screen black pseudo-element.

### Elevation/shadow ledger

| Token/resource | Exact value |
| --- | --- |
| basic_token_sys_elevation_sm/md/lg/xl | 2/4/8/16dp, [R:values/dimens.xml:317](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:317) |
| sesl_figma_elevation_zero | 0dp, [R:values/dimens.xml:2421](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2421) |
| dialog window | 8dp, [R:values/dimens.xml:2369](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2369) |
| popup, go-to-top, hover-popup, index-tip | MD=4dp, [R:values/dimens.xml:2484](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2484),2490,2501,2547 |
| toolbar projection and floating tabs | MD=4dp, [R:values/dimens.xml:2807](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2807),2898 |
| floating pane /pane menu | 8dp, [R:values/dimens.xml:2451](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2451),2459 |
| base action bar /base bottom navigation | 0dp, [R:values/dimens.xml:2028](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2028),2208 |
| ambient shadow alpha light/dark | .04/.10, [R:values/dimens.xml:2051](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2051) |
| spot shadow alpha light/dark | .14/.35, [R:values/dimens.xml:2778](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/dimens.xml:2778) |
| basic shadow default light/dark | #24000000/#59000000 ≈14.118%/34.902%, [R:values/colors.xml:147](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:147) |
| basic shadow variant light/dark | #0a000000/#1a000000 ≈3.922%/10.196%, [R:values/colors.xml:150](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:150) |

Styles wire android:ambientShadowAlpha and android:spotShadowAlpha for day/night ([R:values/styles.xml:1314](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/styles.xml:1314),1334). Components call setElevation and provide an outline; Android's renderer projects ambient and spot shadows from that geometry. **An elevation number and alpha do not specify CSS blur radius, spread or offset.** No inspected universal mapping of these tokens to CSS box-shadow exists.

The current website's two-shadow lists in [sesl-tokens.css:322](/Users/tjg/Development/TJG-Website/app/styles/sesl-tokens.css:322) are already described as visual tuning. Keep that status explicit. They do not yet use separate day/night weights.

Concrete approximation preserving existing --sesl-elevation-* contracts:

~~~css
html[data-sesl-redesign] {
  --sesl-shadow-ambient-alpha: 4%;
  --sesl-shadow-spot-alpha: 14%;
  --sesl-elevation-md:
    0 1px 4px rgb(0 0 0 / var(--sesl-shadow-ambient-alpha)),
    0 4px 12px rgb(0 0 0 / var(--sesl-shadow-spot-alpha));
}
html[data-sesl-redesign][data-theme="dark"] {
  --sesl-shadow-ambient-alpha: 10%;
  --sesl-shadow-spot-alpha: 35%;
}
~~~

Offsets/blur in this snippet are **web tuning**, while alpha inputs are native scalar-token values. Generate SM/LG/XL shadow recipes consistently if required; avoid asserting an exact Android shadow convolution. Add matching system-dark aliases.

Use box-shadow for a rounded backed element; use filter:drop-shadow only when the silhouette is a nonrectangular SVG/path, as with .shortcut-popover-surface. Keep overflow clipping on an inner fill/blur layer so it does not accidentally clip the outer shadow. Do not apply drop-shadow to text+icons along with the surface and claim it follows only the native background outline.

Voice also intentionally colours both platform shadows for recording/playback focus: [ListViewHolder.java:353](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/sec/android/app/voicenote/ui/fragment/list/ListViewHolder.java:353) calls setOutlineSpotShadowColor and setOutlineAmbientShadowColor with the per-mode colours chosen by UiUtil. This is how those app-specific glows are drawn; it is separate from the blue3dp input-focus stroke and from the white decorative rim.

Older/material compat-rendered shadows and cardview shadow resources also exist (e.g. cardview_shadow_start_color=#37000000/end=#03000000 at colors.xml419). These belong to their own widgets; they do not supersede the platform ambient/spot token contract.

## 11. Ripple and state overlays

The state layer belongs over the fill/blur and under content/focus/rim. It is independent from the component's base alpha.

[R:values/colors.xml:225](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:225) and [R:values/colors.xml:246](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/values/colors.xml:246):

| State role | Light | Dark |
| --- | --- | --- |
| pressed-on-color | #0000001a | #ffffff29 |
| pressed-on-surface | #0000001a | #ffffff33 |
| pressed-on-surface-variant | #00000029 | #ffffff29 |
| selected-on-background | #0000000d | #ffffff33 |
| selected-on-surface | #0000001a | #ffffff1a |
| selected-on-surface-variant | #0000000d | #ffffff1a |

Aliases include sesl_ripple_color_light/dark at1280 and sesl_list_ripple_color_dark at1213. Suggestion-snackbar action ripple deliberately aliases the light pressed-on-surface token at1069; general snackbar action ripple uses dark surface-variant at1348. Do not choose ripple colour from global theme without considering the fixed-dark snackbar surface.

Android RippleDrawable owns hotspot, bounded mask and release animation; XML uses named mask drawables. Example: [R:drawable/sesl_dialog_btn_show_button_shapes_borderless.xml:2](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/voice-res95/res/drawable/sesl_dialog_btn_show_button_shapes_borderless.xml:2) references the dialog button shape mask. The shape's clipping and focus stroke are distinct.

Web CSS overlay:

~~~css
html[data-sesl-redesign] .ui-menu-item:hover {
  background-color: var(--sesl-state-selected-on-surface);
}
html[data-sesl-redesign] .ui-menu-item:active {
  background-color: var(--sesl-state-pressed-on-surface);
}
~~~

Hover using the selected role is a **web interaction mapping**, not evidence of a dedicated Samsung hover token. Do not stack a pressed background and a second pseudo-overlay of the same alpha; their composition darkens twice. A real hotspot ripple can be a dedicated clipped child with pointer position, retaining the existing timing system; an instantaneous :active overlay is a compatibility approximation. Do not fake pressed state by lowering text opacity or by tinting the backdrop-filter input globally.

## 12. Additional SemBlurInfo uses and opaque preset IDs

Gallery's base snackbar class also differs from Voice's suggestion-content path: [G:defpackage/uo3.java:112](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/defpackage/uo3.java:112) applies mode2/type1, radius300 **thick-dark** tuple. This confirms that even “snackbar” is not a universal MD policy. Target the concrete variant rather than class-name similarity. Gallery projection background [G:defpackage/dw0.java:81](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/defpackage/dw0.java:81) accepts an elevation-policy curve; [G:defpackage/wv3.java:513](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/defpackage/wv3.java:513) uses the shared floating MD builder. Neither establishes a new mathematical curve.

These are app-specific or alternate renderer paths discovered while auditing the requested surface families. Keep them out of generic tokens unless they match the chosen target.

| Source | Usage and exact exposed values |
| --- | --- |
| [V:com/sec/android/app/voicenote/common/util/UiUtil.java:110](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/sec/android/app/voicenote/common/util/UiUtil.java:110) | getBlurComponentThick uses mode2 and thick/controller light/dark pair. |
| [V:com/sec/android/app/voicenote/common/util/UiUtil.java:280](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/sec/android/app/voicenote/common/util/UiUtil.java:280) | getBlurComponentForSize(mode,size1..4) supplies SM/MD/LG/XL; app dark MD minY31.3. |
| [V:com/sec/android/app/voicenote/ui/util/ViewParamsUtil.java:253](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/sec/android/app/voicenote/ui/util/ViewParamsUtil.java:253) | Control-button background mode2 takes caller-supplied light/dark integer IDs. |
| [V:com/sec/android/app/voicenote/ui/util/ViewParamsUtil.java:287](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/sec/android/app/voicenote/ui/util/ViewParamsUtil.java:287) | Toolbar control button uses radius300 thick pair, mode2. |
| [V:com/sec/android/app/voicenote/common/util/ToastHelper.java:133](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/sec/android/app/voicenote/common/util/ToastHelper.java:133) | App toast mode0 radius300, **thick dark pair in both themes**, support3D flag; otherwise toast_popup_bg; dark-only ToastBorderDrawable foreground. Separate from Material suggestion snackbar. |
| [V:com/sec/android/app/voicenote/ui/actionbar/MenuPopup.java:247](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/sec/android/app/voicenote/ui/actionbar/MenuPopup.java:247) | OneUI9.5+ menu preset143 light /147 dark; older110 light /136 dark; mode0 and ai_pop_up_menu_radius. Source writes some IDs through R.styleable constants; resolved below. |
| [V:com/sec/android/app/voicenote/ui/dialog/SortModeMenuPopup.java:203](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/sec/android/app/voicenote/ui/dialog/SortModeMenuPopup.java:203) | Mode0 preset110 light /136 dark, same app menu radius. |
| [V:com/sec/android/app/voicenote/activity/GlanceWidgetPreviewHelper.java:101](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/sec/android/app/voicenote/activity/GlanceWidgetPreviewHelper.java:101) | Captured mode1 preset133 light /136 dark + wallpaper bitmap; not a live window treatment. |
| [V:yf/o.java:138](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/yf/o.java:138) | Glance preview-container mode0; feature flag; four corner radii converted from dp; preset-derived curves by OneUI version, explicit radius300 before9,180 for9,50 from9.5. Special branch preset111 radius180. |
| [V:yf/m.java:13](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/yf/m.java:13) | Reflects SemBlurInfo.Builder.getBlurPresetAttrs(int). Caller can receive firmware values; when unavailable yf.o uses explicit arrays below. |
| [G:androidx/reflect/view/SeslSemBlurInfoReflector.java:1](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/reflect/view/SeslSemBlurInfoReflector.java:1), [G:androidx/reflect/view/SeslViewReflector.java:1](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/gallery95/sources/androidx/reflect/view/SeslViewReflector.java:1) | Named equivalents of the reflection boundary. Do not infer a second colour algorithm from them. |

Resolved R.styleable integers: spinnerStyle=0x85=133, textAppearanceLargePopupMenu=0x88=136, textAppearanceSmallPopupMenu=0x8f=143, toolbarNavigationButtonStyle=0x93=147 ([V:com/sec/android/app/voicenote/R.java:21136](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/com/sec/android/app/voicenote/R.java:21136)). These happen to be styleable indexes reused by the decompiler for numeric literals, not resource IDs to copy into web code.

**Opaque integer presets:**105/120 (docking),110/136 (old menu),143/147 (new menu),133/136 (captured preview),111 etc are native tables. Their exact values cannot be recovered merely from the ID. No phone pull or native framework dump was performed to resolve them. Never assert that ID105 equals shared SM or that147 equals LG without the returned attrs.

Widget preview's explicit fallback arrays ([V:yf/o.java:26](/Users/tjg/.t3/scratch/2026-11-08-inside-storage-emulated-0-download-a7773049/work/src/voice95/sources/yf/o.java:26)):

| Version branch and fallback ID | (r,s,L,xmin,xmax,ymin,ymax) |
| --- | --- |
| pre9 light106 | (300,.3,12,5,235,17.8,247.3) |
| pre9 dark121 | (300,.35,-5,0,255,13.3,235.1) |
| 9+ light111 | (180,.35,17,5,245,17.8,247.3) |
| 9+ dark126 | (180,.5,-5,5,250,17.9,239.8) |

The radius is independently overridden to50 on9.5; the tuple arrays are fallback values when firmware attrs are unavailable, not authoritative contents of those firmware IDs. Shader/curve processing can use the same model above, but do not expose widget-wallpaper defaults as generic menu presets.

Worked values for those four fallback curves, using the same formulas:

| Curve | K proxy | C contrast | J brightness | LUT[0,64,128,192,255] |
| --- | ---: | ---: | ---: | --- |
| pre9 light | 1.36 | .908516 | 1.098303 | 19,88,159,220,246 |
| pre9 dark | 1.49 | .892915 | .974118 | 13,60,116,174,232 |
| 9+ light | 1.49 | .903522 | 1.058358 | 19,89,160,219,246 |
| 9+ dark | 2.00 | .896225 | 1.010588 | 18,63,120,181,237 |

No numeric worked curve is possible for unresolved firmware IDs or the simple radius-only popup path without inventing parameters. Those gaps are explicit.

## 13. Confidence, verification and unknowns

**High confidence static evidence:** explicit tuples and field order; builder dispatch; helper call sites; 1dp rim geometry/stops; scalar resource values;3dp focus stroke; Gallery control-point and proportional-saturation formulas; fader shader maths and legacy stops.

**Reconstructed and checked locally:** derived K, secant coefficients, sample LUT tables and representative Bézier controls. These were calculated from the inspected formulas, not eyeballed. Float32 and texture-sampling parity were not executed in Android.

**Inferences /web choices:** one-sixth radius scale; CSS Gaussian strength; CSS saturation proxy; endpoint/secant fallback; shadow offset/blur recipes; breakpoint-driven choice of desktop/handset visual variant; colour-space equivalence with the Samsung compositor; use of :focus-visible and opaque reduced-transparency fill.

**Unknown or deliberately unverified:**

- Native SemBlurInfo kernel, exact colour transform, gamma/HDR/wide-gamut behaviour, quantisation and ordering. The Gallery implementation is evidence, not proof that these match.
- Full firmware tables for integer colour presets.
- Which dialog blur branches actually execute, given the suspicious decompiler gate.
- Exact implementation of named SeslBlurHeaderBehavior/SeslBlurScrollingBehavior.
- GPU/driver-specific compositing and smooth-corner contour.
- Browser rendering of url()-backdrop filters on the actual supported browser matrix. Browsed documentation describes syntax and known gaps, not a runtime pass.
- Precise theme-package overrides and foreground replacement outside inspected call sites.
- Generic chip blur shader: only chip colour resources were found in this component scope.
- Dynamic focus/ripple motion timing beyond the inspected state resources.

The supplied /Users/tjg/Desktop/webroot imitation uses48px blur for back-button/toast and24px for dialog sheets ([style.css:230](/Users/tjg/Desktop/webroot/style.css:230), [style.css:624](/Users/tjg/Desktop/webroot/style.css:624), [style.css:686](/Users/tjg/Desktop/webroot/style.css:686)). It is useful visual prior art, not Samsung measurement or a way to resolve these unknowns.

## 14. Prioritised implementation checklist

### P0 — correctness and contracts

- [ ] Correct dialog field interpretation and comments; preserve native tuples as data independently from CSS approximations.
- [ ] Add separate MD/LG/handset-popup/thick/snackbar aliases; choose the target popup/dialog variant explicitly.
- [ ] Correct floating search/toolbar/tab/navigation tint to the call-site transparent treatment; retain the pale80% tint only for the branches that use that resource.
- [ ] Add .96/.98 fallback-alpha tokens; use surface-brightest for backed search/toolbar where the cited component supplies it.
- [ ] Keep existing --ui-blur/--ui-blur-tint contract, html[data-sesl-redesign] scope, explicit/system theme semantics and data-progressive-blur preference.
- [ ] Preserve one backing layer, one state overlay, one rim and an independent focus layer per surface; remove duplicate nested filters/rims.
- [ ] Correct sibling docs' reversed0/2 mode sentence and speculative “native” filter descriptions when those documents are next edited.

### P1 — fidelity with honest fallbacks

- [ ] Implement the six-point LUT generator from the exact formulas; assert generated samples against the table and add float32 comparison if strict parity is pursued.
- [ ] Make SVG lookup an opt-in validated enhancement; keep plain CSS and nonblur paths. Do not equate CSS saturate(K) with proportional saturation.
- [ ] Calibrate radius on fixed reference imagery at known density; keep the radius-scale token provisional until then.
- [ ] Use #ffffffb3/#ffffff1a helper rims, .75 stop,1px width; keep full-height toast rim as a separate variant.
- [ ] Give keyboard focus its3px token pair and compound-control inset; preserve accessible browser focus even where native touch focus is gated.
- [ ] Apply fixed-dark MD to the snackbar; keep app-toast/thick treatment separate.
- [ ] Add theme-aware ambient/spot shadow alpha while explicitly treating CSS offsets and convolution as tuning.
- [ ] Support reduced transparency with a readable fill and no backdrop filtering.

### P2 — behaviour-specific refinements

- [ ] Replace or clearly separate ProgressiveBlur's multi-blur aesthetic from SESL scroll-bound alpha faders; implement scroll endpoint/overlap/clamping policy.
- [ ] Follow toolbar elevation and drawer open progress for background blur/rim alpha; preserve content opacity.
- [ ] Add semantic search sheen only for an intentionally enabled semantic hint; one pass, correct masks/timing/RTL, reduced-motion final state.
- [ ] Add optional show-button-shapes treatment from its separate resources/settings.
- [ ] Resolve firmware preset attrs and suspicious dialog control flow before claiming those native branches work.

### Review evidence required before “faithful port” language

- [ ] Compare native and web screenshots with the same backdrops in light/dark, including saturated colour patches, black/white ramps and fine text behind the surface.
- [ ] Verify blur off, unsupported backdrop-filter, reduced transparency, system/explicit theme and custom accent.
- [ ] Test Chromium, Safari and Firefox separately for any SVG backdrop path; parsing support alone is insufficient.
- [ ] Inspect scroll-bound faders, small viewports, search typed/empty/RTL states, focus, ripple and layered shadows.
- [ ] Record exactly which parts are pixel-compared and which remain source-derived approximations.
