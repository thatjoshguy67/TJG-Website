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

import { type ArrayOfObjectsInputProps, type ObjectInputProps } from 'sanity';
import { ArticlePreview } from './ArticlePreview';
import { articleWords, usesHtml, type Article } from './article';

export function PostInput(props: ObjectInputProps) {
  const projectId = useProjectId(), dataset = useDataset();
  const [preview, setPreview] = useState(false);
  const post = (props.value ?? {}) as Article;
  const legacy = usesHtml(post);
  const [converting, setConverting] = useState(false);
  const candidate = [...(post.body || []), {_type:'legacyHtml', _key:'conversion-preview', html:post.legacyHtml}];
  return <>
    <div style={{display:'flex',alignItems:'center',gap:16,marginBottom:16}}>
      <button type="button" className="rb-studio-action" aria-expanded={preview} onClick={() => {setConverting(false);setPreview(!preview);}}>{preview ? 'Back to writing' : 'Preview draft'}</button>
      <span>{articleWords(post).toLocaleString()} words</span>
    </div>
    {preview ? <div style={{padding:16}}>
      <ArticlePreview post={converting && legacy ? {...post, contentSource:'portableText', body:candidate} : post} images={{projectId,dataset}}/>
      {legacy && post.legacyHtml && !props.readOnly && !converting && <button type="button" className="rb-studio-action" onClick={() => setConverting(true)}>Preview conversion to Portable Text</button>}
      {legacy && post.legacyHtml && !props.readOnly && converting && <>
        <p>Existing blocks are kept. The current HTML becomes an editable snippet. The original HTML stays on the document.</p>
        <button type="button" className="rb-studio-action" onClick={() => setConverting(false)}>Cancel</button>
        <button type="button" className="rb-studio-action" onClick={() => {
        const snippet = {_type:'legacyHtml', _key:crypto.randomUUID(), html:post.legacyHtml};
        props.onChange([set([...(post.body || []), snippet], ['body']),set('portableText',['contentSource'])]);
        setPreview(false);
      }}>Use Portable Text</button></>}
    </div> : props.renderDefault(props)}
  </>;
}

export function BodyInput(props: ArrayOfObjectsInputProps) {
  const render = props.renderBlock;
  if (!render) return props.renderDefault(props);
  return props.renderDefault({...props, renderBlock: block => {
    if (block.value._type !== 'block') return render(block);
    const align = (block.value as {alignment?:string}).alignment;
    return <div style={{textAlign:align === 'center' || align === 'right' ? align : undefined}}>
      {block.focused && !block.readOnly && <div contentEditable={false}>
        <select aria-label="Paragraph alignment" value={String(align || 'left')} onChange={event => {
          const path = [{_key:block.value._key}, 'alignment'];
          props.onChange(event.target.value === 'left' ? unset(path) : set(event.target.value,path));
        }}><option value="left">Left</option><option value="center">Centre</option><option value="right">Right</option></select>
      </div>}
      {render(block)}
    </div>;
  }});
}
