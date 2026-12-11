import { useDataset, useProjectId, type PreviewProps, type TextInputProps, set, unset } from 'sanity';
import { useState } from 'react';
import { RichBlogBlock } from './RichBlogBlock';
import { chartDataError } from './chartData';
import { tableDataError } from './tableData';
import type { RichBlogBlock as Block } from './types';

export function RichBlockPreview(props: PreviewProps & { richBlock?: Block }) {
  const projectId = useProjectId(), dataset = useDataset();
  return <div>
    {props.renderDefault(props)}
    {props.richBlock && <div style={{ padding: 12 }} onClick={event => event.stopPropagation()}><RichBlogBlock block={props.richBlock} images={{ projectId, dataset }} /></div>}
  </div>;
}

export function ChartDataInput(props: TextInputProps) {
  return <CsvInput {...props} validate={chartDataError} />;
}
export function TableDataInput(props: TextInputProps) {
  return <CsvInput {...props} validate={tableDataError} />;
}
function CsvInput(props: TextInputProps & { validate: (value: string) => string | null }) {
  const [error, setError] = useState('');
  const { validate, ...inputProps } = props;
  return <div className="rich-blog-studio-code-input">
    {props.renderDefault(inputProps)}
    <label style={{ display: 'block', marginTop: 12 }}>Import CSV
      <input type="file" accept=".csv,text/csv" disabled={props.readOnly} onChange={async event => {
        const file = event.target.files?.[0];
        if (!file) return;
        if (file.size > 200000) { setError('Use a CSV smaller than 200 KB.'); return; }
        const value = await file.text(), problem = validate(value);
        if (problem) { setError(problem); return; }
        props.onChange(value ? set(value) : unset()); setError('');
        event.target.value = '';
      }} />
    </label>
    {error && <p role="alert">{error}</p>}
  </div>;
}

export function CodeTextInput(props: TextInputProps) {
  return <div className="rich-blog-studio-code-input">{props.renderDefault(props)}</div>;
}
