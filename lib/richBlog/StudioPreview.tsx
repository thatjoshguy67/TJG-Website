import { useDataset, useProjectId, type PreviewProps, type TextInputProps, set, unset } from 'sanity';
import {useClient,useEditState, useFormValue,insert} from 'sanity';
import {slugHistory} from './postLifecycle';
import {useCallback,useEffect, useState } from 'react';
import { PublishChecklist } from './PublishChecklist';
import { referenceQuery, type ReferenceTargets, type Destination } from './publishReview';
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
  const chart = useFormValue(props.path.slice(0, -1)) as Extract<Block, {_type:'chart'}> | undefined;
  return <CsvInput {...props} validate={value => chartDataError(value, chart?.chartType, chart?.xScale)} />;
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
  const client=useClient({apiVersion:'2025-02-19'});
  const loadPatterns=useCallback((ids:string[])=>client.fetch<{_id:string;body:import('./article').ArticleBlock[]}[]>(
    '*[_type=="blogPattern" && _id in $ids]{_id,body}',{ids},{perspective:'published'}),[client]);
  const lookup=useCallback((targets:ReferenceTargets)=>client.fetch<Destination[]>(
    referenceQuery,targets,{perspective:'published'}),[client]);
  const versions=useEditState(String(props.value?._id||'').replace(/^drafts\./,''),'post');
  const published=(versions.published?.slug as {current?:string}|undefined)?.current;
  const current=(props.value?.slug as {current?:string}|undefined)?.current;
  const aliases=props.value?.previousSlugs as string[]|undefined;
  useEffect(()=>{
    if(!versions.draft || props.readOnly || !published || !current || !props.value?._id) return;
    const next=slugHistory(aliases,published,current);
    if(JSON.stringify(next)!==JSON.stringify(aliases || [])) props.onChange(set(next,['previousSlugs']));
  },[versions.draft,published,current,aliases,props]);
  const legacy = usesHtml(post);
  const [converting, setConverting] = useState(false);
  const candidate = [...(post.body || []), {_type:'legacyHtml', _key:'conversion-preview', html:post.legacyHtml}];
  return <>
    <div style={{display:'flex',flexWrap:'wrap',alignItems:'center',gap:16,marginBottom:16}}>
      <button type="button" className="rb-studio-action" aria-expanded={preview} onClick={() => {setConverting(false);setPreview(!preview);}}>{preview ? 'Back to writing' : 'Preview draft'}</button>
      <span>{articleWords(post).toLocaleString()} words · {Math.max(1,Math.ceil(articleWords(post)/220))} min read</span>
      {published && <a href={"https://admin.tjg.gg/content/analytics?post="+encodeURIComponent(published)} target="_blank" rel="noreferrer">Article analytics ↗</a>}
    </div>
    <PublishChecklist post={post} studio lookup={lookup}/>
    {preview ? <div style={{padding:16}}>
      <ArticlePreview loadPatterns={loadPatterns} post={converting && legacy ? {...post, contentSource:'portableText', body:candidate} : post} images={{projectId,dataset}}/>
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
  const body=props.value || [];
  const client=useClient({apiVersion:'2025-02-19'});
  const [selection,setSelection]=useState<string[]>([]);
  const [name,setName]=useState('');
  const [message,setMessage]=useState('');
  const [saving,setSaving]=useState(false);
  async function makePattern(){
    const source=body.filter(b=>selection.includes(b._key));
    if(!name.trim() || !source.length) return;
    setSaving(true);
    try{
      await client.create({_id:'drafts.'+crypto.randomUUID(),_type:'blogPattern',title:name.trim(),body:source});
      setSelection([]);setName('');setMessage('Saved in Reusable blocks. Publish the reusable block before inserting it.');
    } catch {setMessage('Could not create a reusable block. Check your editing permissions.');}
    finally{setSaving(false);}
  }
  const trashed=useFormValue(['trashedAt']);
  return <>
    {Boolean(trashed) && <p role="status">In Trash. Use Restore as draft in the document menu.</p>}
    {!!body.length && <details style={{marginBlock:8}}><summary style={{cursor:'pointer'}}>Block navigator · {body.length}</summary>
      <div style={{maxHeight:320,overflow:'auto'}}>
      {body.map((block,i)=>{
        const source=block as import('./article').ArticleBlock;
        const name=source.children?.map(c=>c.text).join('')||source.title||source.caption||source._type;
        const path=[{_key:block._key}];
        function move(delta:number){
          props.onChange([unset(path),insert([block],delta<0?'before':'after',[{_key:body[i+delta]._key}])]);
        }
        return <div key={block._key} style={{display:'flex',gap:4,marginBlock:4}}>
          {!props.readOnly && source._type!=='patternBlock' && <input type="checkbox" aria-label={'Include block '+(i+1)+' in reusable block'} checked={selection.includes(block._key)} onChange={e=>setSelection(e.target.checked?[...selection,block._key]:selection.filter(k=>k!==block._key))}/>}
          <button className="rb-studio-action" type="button" style={{flex:1,textAlign:'left',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}} onClick={()=>props.onPathFocus(path)}>{i+1}. {name}</button>
          {!props.readOnly && <>
            <button type="button" aria-label="Move up" disabled={!i} onClick={()=>move(-1)}>↑</button>
            <button type="button" aria-label="Move down" disabled={i===body.length-1} onClick={()=>move(1)}>↓</button>
            <button type="button" onClick={()=>props.onChange(insert([{...block,_key:crypto.randomUUID()}],'after',path))}>Duplicate</button>
          </>}
        </div>;
      })}
      </div>
      {!!selection.length && !props.readOnly && <>
        <input value={name} placeholder="Reusable block name" onChange={event=>setName(event.target.value)}/>
        <button type="button" className="rb-studio-action" disabled={!name.trim() || saving} onClick={makePattern}>Create reusable block draft</button>
      </>}
      {message && <p role="status">{message}</p>}
    </details>}
    <AlignedBody {...props}/>
  </>;
}

function AlignedBody(props:ArrayOfObjectsInputProps) {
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
