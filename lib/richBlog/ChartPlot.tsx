'use client';

import { chartLineAxis, type ChartData } from './chartData';
import type { ChartBlock } from './types';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Rectangle, Scatter, ScatterChart, XAxis, YAxis, type BarShapeProps } from 'recharts';
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from './shadcn/chart';

const format = (value: number) => new Intl.NumberFormat('en-GB', { maximumFractionDigits: 3, notation: Math.abs(value) >= 10000 ? 'compact' : 'standard' }).format(value);
const formatLabel = (value: unknown) => {
  const label = String(value);
  if (/^\d{4}-\d{2}-\d{2}$/.test(label) && Number.isFinite(Date.parse(label))) return new Date(label).toLocaleDateString('en-GB', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  return label.length > 12 ? `${label.slice(0, 10)}…` : label;
};
const motion = { isAnimationActive: 'auto', animationBegin: 0, animationDuration: 240, animationEasing: 'ease-out' } as const;
const dateLabel = (value: number, includeYear: boolean) => new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', ...(includeYear ? { year: 'numeric' } : {}), timeZone: 'UTC',
}).format(value);

export default function ChartPlot({ block, data, visible, gradientId }: {
  block: ChartBlock;
  data: ChartData;
  visible: { name: string; index: number }[];
  gradientId: string;
}) {
  const kind = block.chartType || 'line';
  const config: ChartConfig = Object.fromEntries(data.series.map((name, index) => [`s${index}`, { label: name, color: `var(--chart-${index + 1})` }]));
  const axis = kind === 'line' ? chartLineAxis(data, block.xScale) : null;
  const displayed = new Set(visible.map(({ index }) => index));
  const rows = data.rows.map((row, i) => ({ label: row.label, axisX: axis?.coordinates[i], ...Object.fromEntries(row.values.map((value, index) => [`s${index}`, kind === 'stackedBar' && !displayed.has(index) ? null : value])) }));
  const grid = <CartesianGrid vertical={false} />;
  const xLabel = (value: unknown) => axis?.type === 'time' && typeof value === 'number' ? dateLabel(value, true) : formatLabel(value);
  const tick = axis?.type === 'time'
    ? (value: number) => dateLabel(value, new Date(axis.coordinates[0]).getUTCFullYear() !== new Date(axis.coordinates[axis.coordinates.length - 1]).getUTCFullYear())
    : format;
  const xAxis = axis
    ? <XAxis type="number" scale={axis.type} dataKey="axisX" domain={['dataMin', 'dataMax']} ticks={axis.coordinates} padding={{ left: 8, right: 8 }} axisLine={false} tickLine={false} tickMargin={10} minTickGap={24} tickFormatter={tick} />
    : <XAxis dataKey="label" axisLine={false} tickLine={false} tickMargin={10} minTickGap={24} tickFormatter={formatLabel} />;
  const yAxis = <YAxis axisLine={false} tickLine={false} tickMargin={8} width={48} tickFormatter={format} />;
  const showLegend = block.legendMode === 'show' || (block.legendMode !== 'hide' && data.series.length > 1);
  const legend = showLegend ? <ChartLegend itemSorter={null} content={<ChartLegendContent />} /> : null;
  // Keep series registered in CSV order even while filtered, so restoring one does not swap the stack.
  const barSeries = kind === 'stackedBar' ? data.series.map((name, index) => ({ name, index })) : visible;
  const roundedBar = (index: number) => function RoundedBar({ x, y, width, height, fill, payload, value: range }: BarShapeProps) {
    const value: unknown = payload?.[`s${index}`];
    if (typeof value !== 'number' || value === 0) return null;
    const negative = value < 0;
    const end = visible.reduce((sum, { index: candidate }) => {
      const next: unknown = payload?.[`s${candidate}`];
      return sum + (typeof next === 'number' && (negative ? next < 0 : next > 0) ? next : 0);
    }, 0);
    const internal = kind === 'stackedBar' && Array.isArray(range)
      && Math.abs(range[1] - end) > Math.max(1, Math.abs(end)) * 1e-12;
    return <Rectangle x={x} y={Math.min(y, y + height)} width={width} height={Math.abs(height)} fill={fill}
      radius={internal ? 0 : negative ? [0, 0, 3, 3] : [3, 3, 0, 0]} />;
  };
  const tooltip = <ChartTooltip isAnimationActive={false} cursor={kind !== 'line'} content={<ChartTooltipContent labelFormatter={axis ? xLabel : undefined} indicator={kind === 'line' ? 'line' : 'dot'} />} />;
  const gradients = <defs>{data.series.map((name, index) => <g key={name}>
    <linearGradient id={`${gradientId}-fill-${index}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={`var(--chart-${index + 1})`} /><stop offset="100%" stopColor={`var(--chart-${index + 1}-end)`} /></linearGradient>
    <linearGradient id={`${gradientId}-line-${index}`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="100%" y2="0"><stop offset="0%" stopColor={`var(--chart-${index + 1})`} /><stop offset="100%" stopColor={`var(--chart-${index + 1}-end)`} /></linearGradient>
    <linearGradient id={`${gradientId}-area-${index}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={`var(--chart-${index + 1})`} stopOpacity={0.24} /><stop offset="100%" stopColor={`var(--chart-${index + 1}-end)`} stopOpacity={0.02} /></linearGradient>
  </g>)}</defs>;
  return <ChartContainer config={config} className="rb:h-[280px] rb:w-full rb:aspect-auto rich-blog-chart" aria-label={block.title || 'Chart'}>
      {kind === 'line' ? <AreaChart accessibilityLayer data={rows} margin={{ top: 16, right: 12, bottom: 8, left: 0 }}>{gradients}{grid}{xAxis}{yAxis}{tooltip}{legend}{visible.map(({ name, index }) => <Area type="linear" key={name} name={name} dataKey={`s${index}`} stroke={`url(#${gradientId}-line-${index})`} fill={`url(#${gradientId}-area-${index})`} fillOpacity={1} strokeWidth={2} dot={data.rows.length <= 50 ? { r: 3, fill: `var(--color-s${index})` } : false} activeDot={{ r: 5 }} connectNulls={false} {...motion} />)}</AreaChart>
        : kind === 'scatter' ? <ScatterChart accessibilityLayer margin={{ top: 16, right: 12, bottom: 8, left: 0 }}>{gradients}{grid}<XAxis type="number" domain={['auto', 'auto']} padding={{ left: 8, right: 8 }} dataKey="x" name={block.xLabel || 'X'} axisLine={false} tickLine={false} tickFormatter={format} /><YAxis type="number" domain={['auto', 'auto']} tickMargin={8} dataKey="value" name={block.yLabel || 'Value'} width={40} axisLine={false} tickLine={false} tickFormatter={format} />{tooltip}{legend}{visible.map(({ name, index }) => <Scatter key={name} name={name} data={data.rows.filter(row => row.values[index] !== null).map(row => ({ x: Number(row.label), value: row.values[index], label: row.label }))} fill={`url(#${gradientId}-fill-${index})`} {...motion} />)}</ScatterChart>
          : <BarChart accessibilityLayer data={rows} stackOffset="sign" margin={{ top: 16, right: 12, bottom: 8, left: 0 }}>{gradients}{grid}{xAxis}{yAxis}{tooltip}{legend}{barSeries.map(({ name, index }) => <Bar key={kind === 'bar' ? 'active-series' : name} name={name} dataKey={`s${index}`} fill={`url(#${gradientId}-fill-${index})`} legendType={displayed.has(index) ? undefined : 'none'} tooltipType={displayed.has(index) ? undefined : 'none'} shape={roundedBar(index)} stackId={kind === 'stackedBar' ? 'series' : undefined} {...motion} />)}</BarChart>}
    </ChartContainer>;
}
