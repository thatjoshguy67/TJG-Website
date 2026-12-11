'use client';

import { useId, useMemo, useState } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Rectangle, Scatter, ScatterChart, XAxis, YAxis } from 'recharts';
import { chartDataError, chartSummaries, parseChartData } from './chartData';
import type { RectangleProps } from 'recharts';
import type { ChartBlock } from './types';
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from './shadcn/chart';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './shadcn/card';

const format = (value: number) => new Intl.NumberFormat('en-GB', { maximumFractionDigits: 3, notation: Math.abs(value) >= 10000 ? 'compact' : 'standard' }).format(value);
const formatLabel = (value: unknown) => {
  const label = String(value);
  if (/^\d{4}-\d{2}-\d{2}$/.test(label) && Number.isFinite(Date.parse(label))) return new Date(label).toLocaleDateString('en-GB', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  return label.length > 12 ? `${label.slice(0, 10)}…` : label;
};
function RoundedBar({ shape, series, following, stacked }: { shape: unknown; series: number; following: number[]; stacked: boolean }) {
  const props = shape as RectangleProps & { payload?: Record<string, number | null> };
  const value = props.payload?.[`s${series}`] ?? 0;
  const negative = value < 0;
  const exposed = !stacked || !following.some(index => { const next = props.payload?.[`s${index}`]; return next != null && next !== 0 && (next < 0) === negative; });
  const radius = Math.max(0, Math.min(Math.abs(Number(props.width || 0)), Math.abs(Number(props.height || 0))) / 2);
  const corners: [number, number, number, number] = !exposed ? [0, 0, 0, 0] : negative ? [0, 0, radius, radius] : [radius, radius, 0, 0];
  return <Rectangle {...props} radius={corners} data-rounded-end={!exposed ? 'none' : negative ? 'bottom' : 'top'} />;
}
export function Chart({ block }: { block: ChartBlock }) {
  const gradientId = `chart-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const [hidden, setHidden] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const { data, error } = useMemo(() => {
    const error = chartDataError(block.data || '', block.chartType);
    return { error, data: error ? null : parseChartData(block.data || '') };
  }, [block.data, block.chartType]);
  if (error || !data) return <p className="rich-blog-note">Chart unavailable. {error}</p>;
  const kind = block.chartType || 'line';
  const config: ChartConfig = Object.fromEntries(data.series.map((name, index) => [`s${index}`, { label: name, color: `var(--chart-${index + 1})` }]));
  const rows = data.rows.map(row => ({ label: row.label, ...Object.fromEntries(row.values.map((value, index) => [`s${index}`, value])) }));
  const active = data.series.includes(selected || '') ? selected : data.series[0];
  const visible = data.series.map((name, index) => ({ name, index })).filter(({ name }) => kind === 'bar' ? name === active : !hidden.includes(name));
  const summaries = chartSummaries(data, block.summary);
  const summaryLabel = block.summary === 'mean' ? 'Mean' : block.summary === 'latest' ? 'Latest' : 'Total';
  const grid = <CartesianGrid vertical={false} />;
  const xAxis = <XAxis dataKey="label" axisLine={false} tickLine={false} tickMargin={10} minTickGap={24} tickFormatter={formatLabel} />;
  const yAxis = <YAxis hide={kind === 'bar'} axisLine={false} tickLine={false} tickMargin={8} width={40} tickFormatter={format} />;
  const tooltip = <ChartTooltip cursor={kind !== 'line'} content={<ChartTooltipContent indicator={kind === 'line' ? 'line' : 'dot'} />} />;
  const gradients = <defs>{data.series.map((name, index) => <g key={name}>
    <linearGradient id={`${gradientId}-fill-${index}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={`var(--chart-${index + 1})`} /><stop offset="100%" stopColor={`var(--chart-${index + 1}-end)`} /></linearGradient>
    <linearGradient id={`${gradientId}-line-${index}`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="100%" y2="0"><stop offset="0%" stopColor={`var(--chart-${index + 1})`} /><stop offset="100%" stopColor={`var(--chart-${index + 1}-end)`} /></linearGradient>
    <linearGradient id={`${gradientId}-area-${index}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={`var(--chart-${index + 1})`} stopOpacity={0.24} /><stop offset="100%" stopColor={`var(--chart-${index + 1}-end)`} stopOpacity={0.02} /></linearGradient>
  </g>)}</defs>;
  // Adapted from shadcn/ui chart-bar-interactive (MIT); data comes from Portable Text.
  return <Card className="rich-blog-chart-card">
    <CardHeader className="rich-blog-chart-header">
      <div className="rich-blog-chart-intro"><CardTitle className="rich-blog-title">{block.title || 'Chart'}</CardTitle>{block.caption && <CardDescription>{block.caption}</CardDescription>}</div>
      <div className="rich-blog-chart-metrics" style={{ gridTemplateColumns: `repeat(${Math.min(data.series.length, 3)}, minmax(0, 1fr))` }} aria-label="Chart series">
        {data.series.map((name, index) => {
          const enabled = visible.some(series => series.index === index);
          return <button key={name} type="button" className="rich-blog-chart-metric" aria-label={name} aria-pressed={enabled} data-active={enabled} onClick={() => kind === 'bar' ? setSelected(name) : setHidden(current => current.includes(name) ? current.filter(item => item !== name) : [...current, name])}>
            <span className="rich-blog-chart-metric-label"><i className="rich-blog-swatch" style={{ background: `linear-gradient(135deg, var(--chart-${index + 1}), var(--chart-${index + 1}-end))` }} />{name}</span>
            <strong>{summaries[index] === null ? '—' : summaries[index].toLocaleString('en-GB', { maximumFractionDigits: 1 })}</strong>
            <span className="rich-blog-chart-metric-detail">{summaryLabel}{block.unit ? ` · ${block.unit}` : ''}</span>
          </button>;
        })}
      </div>
    </CardHeader>
    <CardContent className="rich-blog-chart-content">
    <ChartContainer config={config} className="rb:h-[280px] rb:w-full rb:aspect-auto rich-blog-chart" aria-label={block.title || 'Chart'}>
      {kind === 'line' ? <AreaChart accessibilityLayer data={rows} margin={{ top: 16, right: 12, bottom: 8, left: 0 }}>{gradients}{grid}{xAxis}{yAxis}{tooltip}{visible.map(({ name, index }) => <Area type="linear" key={name} name={name} dataKey={`s${index}`} stroke={`url(#${gradientId}-line-${index})`} fill={`url(#${gradientId}-area-${index})`} fillOpacity={1} strokeWidth={2} dot={data.rows.length <= 50 ? { r: 3, fill: `var(--color-s${index})` } : false} activeDot={{ r: 5 }} connectNulls={false} isAnimationActive={false} />)}</AreaChart>
        : kind === 'scatter' ? <ScatterChart accessibilityLayer margin={{ top: 16, right: 12, bottom: 8, left: 0 }}>{gradients}{grid}<XAxis type="number" domain={['auto', 'auto']} padding={{ left: 8, right: 8 }} dataKey="x" name={block.xLabel || 'X'} axisLine={false} tickLine={false} tickFormatter={format} /><YAxis type="number" domain={['auto', 'auto']} tickMargin={8} dataKey="value" name={block.yLabel || 'Value'} width={40} axisLine={false} tickLine={false} tickFormatter={format} />{tooltip}{visible.map(({ name, index }) => <Scatter key={name} name={name} data={data.rows.filter(row => row.values[index] !== null).map(row => ({ x: Number(row.label), value: row.values[index], label: row.label }))} fill={`url(#${gradientId}-fill-${index})`} isAnimationActive={false} />)}</ScatterChart>
          : <BarChart accessibilityLayer data={rows} stackOffset="sign" margin={{ top: 16, right: 12, bottom: 8, left: 0 }}>{gradients}{grid}{xAxis}{yAxis}{tooltip}{visible.map(({ name, index }, order) => <Bar key={name} name={name} dataKey={`s${index}`} fill={`url(#${gradientId}-fill-${index})`} shape={props => <RoundedBar shape={props} series={index} following={visible.slice(order + 1).map(series => series.index)} stacked={kind === 'stackedBar'} />} stackId={kind === 'stackedBar' ? 'series' : undefined} isAnimationActive={false} />)}</BarChart>}
    </ChartContainer>
    {block.xLabel && <div className="rich-blog-x-label" data-has-y-axis={kind !== 'bar'}>{block.xLabel}</div>}
    </CardContent>
  </Card>;
}
