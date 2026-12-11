'use client';

import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Line, LineChart, Scatter, ScatterChart, XAxis, YAxis } from 'recharts';
import { ArrowDown } from '@thatjoshguy/oneui-icons';
import { chartDataError, parseChartData } from './chartData';
import type { ChartBlock } from './types';
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from './shadcn/chart';
import { Button } from './shadcn/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from './shadcn/collapsible';
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from './shadcn/table';

const format = (value: number) => new Intl.NumberFormat('en-GB', { maximumFractionDigits: 3, notation: Math.abs(value) >= 10000 ? 'compact' : 'standard' }).format(value);
export function Chart({ block }: { block: ChartBlock }) {
  const [hidden, setHidden] = useState<string[]>([]);
  const { data, error } = useMemo(() => {
    const error = chartDataError(block.data || '', block.chartType);
    return { error, data: error ? null : parseChartData(block.data || '') };
  }, [block.data, block.chartType]);
  if (error || !data) return <p className="rich-blog-note">Chart unavailable. {error}</p>;
  const kind = block.chartType || 'line';
  const config: ChartConfig = Object.fromEntries(data.series.map((name, index) => [`s${index}`, { label: name, color: `var(--chart-${index + 1})` }]));
  const rows = data.rows.map(row => ({ label: row.label, ...Object.fromEntries(row.values.map((value, index) => [`s${index}`, value])) }));
  const visible = data.series.map((name, index) => ({ name, index })).filter(({ name }) => !hidden.includes(name));
  const grid = <CartesianGrid vertical={false} />;
  const xAxis = <XAxis dataKey="label" axisLine={false} tickLine={false} tickMargin={10} minTickGap={24} tickFormatter={value => String(value).length > 12 ? `${String(value).slice(0, 10)}…` : String(value)} />;
  const yAxis = <YAxis axisLine={false} tickLine={false} tickMargin={8} width={52} tickFormatter={format} />;
  const tooltip = <ChartTooltip cursor={kind !== 'line'} content={<ChartTooltipContent indicator={kind === 'line' ? 'line' : 'dot'} />} />;
  return <>
    <div className="rich-blog-legend" aria-label="Chart series">{data.series.map((name, index) => <Button key={name} variant={hidden.includes(name) ? 'ghost' : 'outline'} size="sm" aria-pressed={!hidden.includes(name)} onClick={() => setHidden(current => current.includes(name) ? current.filter(item => item !== name) : [...current, name])}><span className="rich-blog-swatch" style={{ background: `var(--chart-${index + 1})` }} />{name}</Button>)}</div>
    {(block.yLabel || block.unit) && <p className="rich-blog-axis-heading">{[block.yLabel, block.unit].filter(Boolean).join(' · ')}</p>}
    <ChartContainer config={config} className="rb:h-[280px] rb:w-full rb:aspect-auto rich-blog-chart" aria-label={block.title || 'Chart'}>
      {kind === 'line' ? <LineChart accessibilityLayer data={rows} margin={{ top: 16, right: 12, bottom: 8, left: 0 }}>{grid}{xAxis}{yAxis}{tooltip}{visible.map(({ name, index }) => <Line key={name} name={name} dataKey={`s${index}`} stroke={`var(--color-s${index})`} strokeWidth={2} dot={data.rows.length <= 50 ? { r: 3, fill: `var(--color-s${index})` } : false} activeDot={{ r: 5 }} connectNulls={false} isAnimationActive={false} />)}</LineChart>
        : kind === 'scatter' ? <ScatterChart accessibilityLayer margin={{ top: 16, right: 12, bottom: 8, left: 0 }}>{grid}<XAxis type="number" dataKey="x" name={block.xLabel || 'X'} axisLine={false} tickLine={false} tickFormatter={format} /><YAxis type="number" dataKey="value" name={block.yLabel || 'Value'} width={52} axisLine={false} tickLine={false} tickFormatter={format} />{tooltip}{visible.map(({ name, index }) => <Scatter key={name} name={name} data={data.rows.filter(row => row.values[index] !== null).map(row => ({ x: Number(row.label), value: row.values[index], label: row.label }))} fill={`var(--color-s${index})`} isAnimationActive={false} />)}</ScatterChart>
          : <BarChart accessibilityLayer data={rows} stackOffset="sign" margin={{ top: 16, right: 12, bottom: 8, left: 0 }}>{grid}{xAxis}{yAxis}{tooltip}{visible.map(({ name, index }) => <Bar key={name} name={name} dataKey={`s${index}`} fill={`var(--color-s${index})`} radius={4} stackId={kind === 'stackedBar' ? 'series' : undefined} isAnimationActive={false} />)}</BarChart>}
    </ChartContainer>
    {block.xLabel && <p className="rich-blog-x-label">{block.xLabel}</p>}
    <Collapsible className="rich-blog-data"><CollapsibleTrigger asChild><Button variant="ghost" size="sm" className="rb:mt-4 rb:gap-2">View data<ArrowDown size={16} color="currentColor" aria-hidden="true" /></Button></CollapsibleTrigger><CollapsibleContent><Table><TableCaption>{block.title || 'Chart data'}{block.unit ? ` (${block.unit})` : ''}</TableCaption><TableHeader><TableRow><TableHead>{block.xLabel || 'Label'}</TableHead>{data.series.map(name => <TableHead key={name}>{name}</TableHead>)}</TableRow></TableHeader><TableBody>{data.rows.map((row, index) => <TableRow key={index}><TableHead scope="row">{row.label}</TableHead>{row.values.map((value, series) => <TableCell key={series}>{value === null ? '—' : value.toLocaleString('en-GB', { maximumFractionDigits: 8 })}</TableCell>)}</TableRow>)}</TableBody></Table></CollapsibleContent></Collapsible>
    {block.source && <p className="rich-blog-note">Source: {/^https?:\/\//i.test(block.sourceUrl || '') ? <a href={block.sourceUrl} target="_blank" rel="noopener noreferrer">{block.source}</a> : block.source}</p>}
  </>;
}
