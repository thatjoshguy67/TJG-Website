'use client';

import { useNearViewport } from './nearViewport';
import { lazy, Suspense, useId, useMemo, useState } from 'react';
import { chartSummaries, readChartData } from './chartData';
import type { ChartBlock } from './types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './shadcn/card';

const ChartPlot = lazy(() => import('./ChartPlot').catch(() => ({
  default: () => <div className="rich-blog-chart rich-blog-placeholder">Plot unavailable</div>,
})));
const pending = <div className="rich-blog-chart rich-blog-placeholder">Loading chart…</div>;

export function Chart({ block }: { block: ChartBlock }) {
  const { ref, ready } = useNearViewport();
  const gradientId = `chart-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const [hidden, setHidden] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const { data, error } = useMemo(() => readChartData(block.data || '', block.chartType, block.xScale), [block.data, block.chartType, block.xScale]);
  if (error || !data) return <p className="rich-blog-note">Chart unavailable. {error}</p>;
  const kind = block.chartType || 'line';
  const active = data.series.includes(selected || '') ? selected : data.series[0];
  const series = data.series.map((name, index) => ({ name, index }));
  const enabledSeries = series.filter(({name}) => kind === 'bar' ? name === active : !hidden.includes(name));
  const visible = enabledSeries.length ? enabledSeries : series;
  const summaries = chartSummaries(data, block.summary);
  const summaryLabel = block.summary === 'mean' ? 'Mean' : block.summary === 'latest' ? 'Latest' : 'Total';
  // Adapted from shadcn/ui chart-bar-interactive (MIT); data comes from Portable Text.
  return <Card className="rich-blog-chart-card">
    <CardHeader className="rich-blog-chart-header">
      <div className="rich-blog-chart-intro"><CardTitle className="rich-blog-title">{block.title || 'Chart'}</CardTitle>{block.caption && <CardDescription>{block.caption}</CardDescription>}</div>
      <div className="rich-blog-chart-metrics" data-series={Math.min(data.series.length, 3)} aria-label="Chart series">
        {data.series.map((name, index) => {
          const enabled = visible.some(series => series.index === index);
          const number = summaries[index]?.toLocaleString('en-GB', { maximumFractionDigits: 1 }) ?? '—';
          const detail = summaryLabel + (block.unit ? ' · ' + block.unit : '');
          const last = kind !== 'bar' && enabled && visible.length === 1;
          return <button key={name} aria-describedby={gradientId+"-summary-"+index} aria-disabled={last} type="button" className="rich-blog-chart-metric" aria-label={name} aria-pressed={enabled} data-active={enabled} onClick={() => last ? undefined : kind === 'bar' ? setSelected(name) : setHidden(current => current.includes(name) ? current.filter(item => item !== name) : [...current, name])}>
            <span className="rich-blog-chart-metric-label"><i className="rich-blog-swatch" style={{ background: `linear-gradient(135deg, var(--chart-${index + 1}), var(--chart-${index + 1}-end))` }} />{name}</span>
            <span hidden id={gradientId+"-summary-"+index}>{number} {detail}</span>
            <strong>{number}</strong>
            <span className="rich-blog-chart-metric-detail">{detail}</span>
          </button>;
        })}
      </div>
    </CardHeader>
    <CardContent className="rich-blog-chart-content">
      {block.yLabel && <div className="rich-blog-axis-heading">{block.yLabel}{block.unit ? ` (${block.unit})` : ''}</div>}
      <div ref={ref}>
        {ready ? <Suspense fallback={pending}>
          <ChartPlot block={block} data={data} visible={visible} gradientId={gradientId} />
        </Suspense> : pending}
      </div>
      {block.xLabel && <div className="rich-blog-x-label" data-has-y-axis={kind !== 'bar'}>{block.xLabel}</div>}
    </CardContent>
  </Card>;
}
