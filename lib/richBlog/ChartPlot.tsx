'use client';

import type { ChartData } from './chartData';
import type { ChartBlock } from './types';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Scatter, ScatterChart, XAxis, YAxis } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from './shadcn/chart';

const format = (value: number) => new Intl.NumberFormat('en-GB', { maximumFractionDigits: 3, notation: Math.abs(value) >= 10000 ? 'compact' : 'standard' }).format(value);
const formatLabel = (value: unknown) => {
  const label = String(value);
  if (/^\d{4}-\d{2}-\d{2}$/.test(label) && Number.isFinite(Date.parse(label))) return new Date(label).toLocaleDateString('en-GB', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  return label.length > 12 ? `${label.slice(0, 10)}…` : label;
};
export default function ChartPlot({ block, data, visible, gradientId }: {
  block: ChartBlock;
  data: ChartData;
  visible: { name: string; index: number }[];
  gradientId: string;
}) {
  const kind = block.chartType || 'line';
  const config: ChartConfig = Object.fromEntries(data.series.map((name, index) => [`s${index}`, { label: name, color: `var(--chart-${index + 1})` }]));
  const rows = data.rows.map(row => ({ label: row.label, ...Object.fromEntries(row.values.map((value, index) => [`s${index}`, value])) }));
  const grid = <CartesianGrid vertical={false} />;
  const xAxis = <XAxis dataKey="label" axisLine={false} tickLine={false} tickMargin={10} minTickGap={24} tickFormatter={formatLabel} />;
  const yAxis = <YAxis hide={kind === 'bar'} axisLine={false} tickLine={false} tickMargin={8} width={40} tickFormatter={format} />;
  const tooltip = <ChartTooltip isAnimationActive={false} cursor={kind !== 'line'} content={<ChartTooltipContent indicator={kind === 'line' ? 'line' : 'dot'} />} />;
  const gradients = <defs>{data.series.map((name, index) => <g key={name}>
    <linearGradient id={`${gradientId}-fill-${index}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={`var(--chart-${index + 1})`} /><stop offset="100%" stopColor={`var(--chart-${index + 1}-end)`} /></linearGradient>
    <linearGradient id={`${gradientId}-line-${index}`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="100%" y2="0"><stop offset="0%" stopColor={`var(--chart-${index + 1})`} /><stop offset="100%" stopColor={`var(--chart-${index + 1}-end)`} /></linearGradient>
    <linearGradient id={`${gradientId}-area-${index}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={`var(--chart-${index + 1})`} stopOpacity={0.24} /><stop offset="100%" stopColor={`var(--chart-${index + 1}-end)`} stopOpacity={0.02} /></linearGradient>
  </g>)}</defs>;
  return <ChartContainer config={config} className="rb:h-[280px] rb:w-full rb:aspect-auto rich-blog-chart" aria-label={block.title || 'Chart'}>
      {kind === 'line' ? <AreaChart accessibilityLayer data={rows} margin={{ top: 16, right: 12, bottom: 8, left: 0 }}>{gradients}{grid}{xAxis}{yAxis}{tooltip}{visible.map(({ name, index }) => <Area type="linear" key={name} name={name} dataKey={`s${index}`} stroke={`url(#${gradientId}-line-${index})`} fill={`url(#${gradientId}-area-${index})`} fillOpacity={1} strokeWidth={2} dot={data.rows.length <= 50 ? { r: 3, fill: `var(--color-s${index})` } : false} activeDot={{ r: 5 }} connectNulls={false} isAnimationActive={false} />)}</AreaChart>
        : kind === 'scatter' ? <ScatterChart accessibilityLayer margin={{ top: 16, right: 12, bottom: 8, left: 0 }}>{gradients}{grid}<XAxis type="number" domain={['auto', 'auto']} padding={{ left: 8, right: 8 }} dataKey="x" name={block.xLabel || 'X'} axisLine={false} tickLine={false} tickFormatter={format} /><YAxis type="number" domain={['auto', 'auto']} tickMargin={8} dataKey="value" name={block.yLabel || 'Value'} width={40} axisLine={false} tickLine={false} tickFormatter={format} />{tooltip}{visible.map(({ name, index }) => <Scatter key={name} name={name} data={data.rows.filter(row => row.values[index] !== null).map(row => ({ x: Number(row.label), value: row.values[index], label: row.label }))} fill={`url(#${gradientId}-fill-${index})`} isAnimationActive={false} />)}</ScatterChart>
          : <BarChart accessibilityLayer data={rows} stackOffset="sign" margin={{ top: 16, right: 12, bottom: 8, left: 0 }}>{gradients}{grid}{xAxis}{yAxis}{tooltip}{visible.map(({ name, index }) => <Bar key={name} name={name} dataKey={`s${index}`} fill={`url(#${gradientId}-fill-${index})`} radius={0} stackId={kind === 'stackedBar' ? 'series' : undefined} isAnimationActive={false} />)}</BarChart>}
    </ChartContainer>;
}
