# Rich blog blocks

The public site, TJG Admin and standalone Sanity Studio accept these Portable
Text object types. Existing posts require no migration.

| Type | Authoring | Reader experience |
| --- | --- | --- |
| `imageComparison` | Before/after Sanity images and alternative text, labels, direction and initial percentage | Direct pointer/touch dragging on the image handle and keyboard slider control |
| `chart` | Line, bar, stacked bar or scatter; CSV, axis labels, units, caption and source | Selectable series summaries, focus/hover values and Twidget gradients |
| `interactiveHtml` | HTML, CSS, JavaScript, frame height, text explanation and optional fallback image | Automatic loading, theme-aware isolated frame and print fallback |
| `accordion` | Section headings, content, initial state and single/multiple expansion | Existing SESL list rows, keyboard navigation and accessible expand/collapse |
| `dataTable` | Text CSV, editable cells, caption and row headings | Shadcn table with keyboard accessible horizontal scrolling |
| `codeBlock` | Language, filename, source, optional line numbers and highlighted line ranges | On-demand syntax highlighting, copy action and horizontally scrolling code |

The admin toolbar has **Compare images**, **Chart**, **Interactive HTML** **Code block**, **Table** and **Expandable sections**.
Each opens an editing panel with Edit and Preview views. Comparisons support
uploads through the existing authenticated image endpoint or existing Sanity
asset references. Chart data supports CSV import and editable table cells.
Studio exposes the same fields and renderer previews; its CSV field also imports
files. Changing an editor does not convert the document to HTML.

Buttons, code headers, editing dialog/tabs, fields, chart tooltip and tables use the actual vendored shadcn/ui components from
[shadcn Tabs](https://ui.shadcn.com/docs/components/tabs) and
[Code Block](https://ui.shadcn.com/docs/components/code-block). Their semantic colour variables map to SESL tokens. Charts use the gradient pairs from Twidget’s InteractionCharts and MetricChartView, with fading area fills for line charts. The controls use One UI icons and One UI Sans. Code and code inputs use
Google Sans Code. The font and its OFL licence are included with the shared files.

## Tables and expandable sections

Use Table for ordinary text data, with up to 20 columns and 500 rows. CSV preserves quoted commas and line breaks. Enable first-column headings when those cells identify a row. Existing HTML tables retain their links, cells and spans while gaining shadcn styling.

Expandable sections support up to 30 sections. Add a heading and content, choose initially open sections and whether multiple may stay open. The site uses its existing SESL ActionRow and ItemGroup components; hover and keyboard focus highlight the whole section, including expanded content.

## Code blocks

Use the language selector for accurate highlighting. Supported languages include
TypeScript/TSX, JavaScript/JSX, JSON, HTML, CSS, shell, Python, Java, Kotlin, SQL,
YAML, Markdown, diff and plain text. Set a filename for the header and enter line
ranges such as `1,3-5` to emphasise important code. The Wrap button switches long lines between horizontal scrolling and wrapping. Copy always copies the
original source without line numbers or inserted wrapping. Source is always rendered as escaped text.

Shiki and the chosen grammar load when a block approaches the viewport. Both
light and dark token colours are generated together, so theme switching does not
reset the block. Plain code remains readable before highlighting or if it fails.
Limits: 50,000 characters and 2,000 lines per block.

## Chart data

```csv
Month,Before,After
Jan,120,80
Feb,160,90
Mar,140,70
```

The first column is the category (a numeric x value for scatter charts).
Every other header names a series. Quoted fields and escaped quotes work.
Empty numeric cells represent missing observations; they never become zero and
line charts leave gaps. Use up to 500 rows, 8 series and 200,000 characters.
Numbers use a decimal point and no thousands separators. Values and numeric
scatter positions must be within ±10¹⁵. Stacked bars support negative values.
Charts resize to the available width using shadcn’s ChartContainer and Recharts. The header summary can show Total, Mean or Latest. Use Mean for measurements such as latency, and Total for additive counts. Bar charts select one series at a time from the header, matching shadcn’s interactive bar example; other styles let readers toggle series. The tooltip retains complete values; the reader does not expose a CSV data view. Legends can be automatic for multi-series charts, always shown, or hidden. For line charts, choose equal-spaced categories, elapsed-time dates, or linear numbers on the x-axis. Automatic uses elapsed time only for strictly increasing ISO dates; explicit date and numeric scales require strictly increasing values. Bar charts keep categories and scatter charts keep numeric axes.

## Interactive HTML

Demos are self-contained. Put markup in HTML, styles in CSS and behaviour in
JavaScript. The document provides `--background`, `--foreground`, `--surface`,
`--primary`, `--outline`, and `--radius` variables; it follows the site's theme.
Use these variables when designing a demo to match the surrounding SESL card.

HTML defaults to the site’s typography, with an embedded One UI Sans font; author CSS can override it. A subtle outline appears when the frame background is too close to the page background. Frames add no padding to authored content.

Code loads automatically in a lazy-loaded frame, inside `sandbox="allow-scripts"` without
same-origin permission. The frame has its own CSP: external scripts, fetch/XHR,
workers, forms and nested frames are blocked. Images can use data URLs or Sanity's
CDN. Fonts are embedded data URLs; external font requests remain blocked. Do not rely on CDN libraries or site/global JavaScript. Theme changes preserve the running demo's state.

Provide a text explanation; an optional image is displayed before loading.
Printing displays that fallback instead of the running frame. Images, HTML, code and tables render directly in the article. Charts use shadcn's interactive chart panel, with selectable summaries in the header.
Author CSS applies only inside the frame.

## Editor compatibility and maintenance

The admin keeps all non-text blocks in opaque Tiptap objects. Editing surrounding
text preserves future block types, callouts, image crop/hotspot fields and source
keys. Unknown annotations/decorators and text metadata also round-trip. Nested
lists retain their levels. Unrecognised blocks have a JSON editing panel instead
of silently becoming paragraphs. Invalid JSON blocks post submission.

The canonical rich-block files live in `lib/richBlog/`. Because these projects
deploy independently, equivalent files are vendored into
`TJG-Admin/src/lib/richBlog/` and `tjg-sanity-studio/shared/richBlog/`.

With all three checkouts side by side:

```sh
node scripts/sync-rich-blog.mjs --write
node scripts/sync-rich-blog.mjs --check
npm test -- --runInBand
node --import tsx scripts/validate-schemas.ts
npx playwright test --config tests/browser/rich-blog.config.ts
```

The browser suite uses the actual renderer and admin composer with fixture data;
it never publishes a post. Admin browser checks require the sibling checkout and
its dependencies; reader checks also run independently. The admin has focused
round-trip tests at `tests/portable-text-editor.test.ts`, run with
`node --import tsx --test tests/portable-text-editor.test.ts` from its checkout.
Studio retains its schema compatibility tests and Node 22 build requirement.

Deploy the public renderer before making new blocks available to published
articles. Deploy both editor applications and their local schemas together.
No production content is changed by adding these definitions.

## Text hints

Select text in Admin and choose **Hint** in the toolbar or command palette.
Enter the information and optional title/footer, then Save hint and save the
post. To edit or remove it, place the cursor in the marked text and choose
Hint again. Studio exposes **Hint** in the selected text's annotation menu.
Both editors preview the information when hovering the annotated text.

Hints use `_type: 'hint'` in the text block's `markDefs`; spans reference their
annotation key. They remain structured Portable Text across both editors.
Readers can hover, focus with Tab or tap the marked text. Escape or an outside
tap dismisses the card. Information is plain text, limited to 2,000 characters.
