# shadcn/ui

These are the upstream shadcn/ui New York components from
`https://ui.shadcn.com/r/styles/new-york-v4/<component>.json`.
The MIT licence is preserved in `LICENSE.md`.

Local integration changes: relative imports, One UI icon substitutions, the
site's data-theme selector, a safe default button type, and `rb:` utility
prefixes. Geometry and component composition remain shadcn's. The surrounding
theme maps semantic colours to SESL tokens and chart colours to Twidget's
`InteractionCharts` and `MetricChartView` gradient pairs.

`utilities.css` is generated without Tailwind's reset; prefixed utilities cannot
restyle the rest of the site, admin or Studio. Rebuild after changing utilities:

```sh
npx @tailwindcss/cli -i lib/richBlog/shadcn/input.css -o lib/richBlog/shadcn/utilities.css --minify
node scripts/sync-rich-blog.mjs --write
```

The chart header, totals and single-series bar interaction are adapted from
`https://ui.shadcn.com/r/styles/new-york-v4/chart-bar-interactive.json` (MIT).
The shared renderer adds author-selected total/mean/latest summaries and
Twidget gradients for arbitrary Portable Text datasets.
