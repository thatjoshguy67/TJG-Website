'use client';
import {useEffect, useState, useRef} from 'react';
import {publishReview, missingDestinations, type Destination, type ReviewArticle, type ReferenceTargets} from './publishReview';

export function PublishChecklist({post, lookup, studio=false}:{
  post:ReviewArticle; lookup:(targets:ReferenceTargets)=>Promise<Destination[]>; studio?:boolean;
}) {
  const [open,setOpen]=useState(false);
  const [review,setReview]=useState<ReturnType<typeof publishReview>>();
  const [missing,setMissing]=useState<string[]>([]);
  const [checking,setChecking]=useState(false);
  useEffect(()=>{
    let active=true;
    const timer=setTimeout(async()=>{
      if(!active) return;
      try{
        const next=publishReview(post);
        setReview(next); setMissing([]);
        if(!open || !(next.refs.size || next.paths.size)) return;
        setChecking(true);
        const docs=await lookup({ids:[...next.refs.keys()],slugs:[...next.paths.keys()]});
        if(active) setMissing(missingDestinations(next,docs));
      }catch{
        if(active) setMissing(['Could not complete the checks. Review the draft and try again.']);
      }finally{if(active)setChecking(false);}
    },350);
    return ()=>{active=false;clearTimeout(timer);};
  },[post,lookup,open]);
  const issues=[...(review?.issues || []),...missing];
  const links=[...(review?.links || [])];
  return <details className="rb-publish-review" onToggle={e=>setOpen(e.currentTarget.open)}>
    <summary>Before publishing{issues.length?' · '+issues.length+' to review':''}</summary>
    {open && <>
      <p role="status">{checking || !review?'Checking draft…':issues.length?'Review these items before publishing.':'No issues found in the draft or linked posts.'}</p>
      {!!issues.length && <ul>{issues.map((item,i)=><li key={i}>{item}</li>)}</ul>}
      {!!links.length && <CheckLinks key={JSON.stringify(links)} links={links} studio={studio}/>}
    </>}
  </details>;
}

function CheckLinks({links,studio}:{links:[string,string][];studio:boolean}) {
  const [busy,setBusy]=useState(false);
  const [progress,setProgress]=useState(0);
  const [problems,setProblems]=useState<string[]>([]);
  const active=useRef<AbortController | null>(null);
  useEffect(()=>()=>active.current?.abort(),[]);
  async function check(){
    const controller=new AbortController(); active.current=controller;
    setProgress(0);setProblems([]);setBusy(true);
    const path=(studio?'https://admin.tjg.gg':'')+'/api/content/check-link';
    for (const [href,label] of links) {
      if(controller.signal.aborted) break;
      try {
        const response=await fetch(path,{method:'POST',credentials:'include',body:href,signal:controller.signal,redirect:'error'});
        if(!response.ok) throw Error();
        const {status}=await response.json();
        if(!status || status>=400) setProblems(old=>[...old,label+' · '+href+' · '+(status?'HTTP '+status:'Could not verify')]);
        setProgress(n=>n+1);
      }catch {
        if(!controller.signal.aborted) setProblems(old=>[...old,'Link checks unavailable. Sign in to TJG Admin as an editor and retry.']);
        break;
      }
    }
    setBusy(false);
  }
  return <>
    <button type="button" className={studio?'rb-studio-action':'admin-button'} disabled={busy} onClick={check}>
      {busy?'Checking…':'Check web links'} ({progress}/{links.length})
    </button>
    <p>Checks each destination via TJG Admin. Some sites block automated requests.</p>
    {progress===links.length && !problems.length && <p role="status">All web links responded.</p>}
    {!!problems.length && <ul>{problems.map((p,i)=><li key={i}>{p}</li>)}</ul>}
  </>;
}
