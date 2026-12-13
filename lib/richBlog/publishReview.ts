import { hasArticleBody, slugPattern, usesHtml, type Article, type ArticleBlock } from './article';
import { validateRichBlogBlock } from './validation';
import type { RichImage } from './types';

export type ReviewArticle = Article & {
  slug?: {current?: string}; excerpt?: string; featuredImage?: RichImage;
  seo?: {description?: string; openGraphImage?: RichImage; openGraphImageAlt?: string; canonicalUrl?: string};
};
export type ReferenceTargets = {ids: string[]; slugs: string[]};
export const referenceQuery = `*[
 (_type=="post" && defined(slug.current) && !defined(trashedAt) &&
  (_id in $ids || slug.current in $slugs || array::intersects(previousSlugs, $slugs))) ||
 (_type=="blogPattern" && _id in $ids)
]{_id,"slug":slug.current,previousSlugs}`;
export type Destination = {_id:string; slug?:string; previousSlugs?:string[]};

export function publishReview(post: ReviewArticle) {
  const issues:string[] = [];
  const links = new Map<string,string>();
  const refs = new Map<string,string>();
  const paths = new Map<string,string>();
  if (!post.title?.trim()) issues.push('Add a title.');
  const slug=post.slug?.current || '';
  if (!slugPattern.test(slug) || slug.length>96) issues.push('Check the article slug.');
  if (!post.excerpt?.trim()) issues.push('Add an excerpt for article previews.');
  if (!post.seo?.description?.trim()) issues.push('Add a search description.');
  if (!hasArticleBody(post)) issues.push('Add article content.');
  function image(value: RichImage | undefined, where: string) {
    if (!value?.asset?._ref) issues.push(where + ' needs an image.');
    else if (!value.alt?.trim()) issues.push(where + ' needs alt text.');
  }
  if(post.featuredImage?.asset) image(post.featuredImage,'Featured image');
  if(post.seo?.openGraphImage?.asset && !post.seo.openGraphImageAlt?.trim()) issues.push('Social image needs alt text.');
  function link(value:string | undefined, where:string) {
    const href=value?.trim() || '';
    if (/^(?:mailto:|tel:|#).+/i.test(href)) return;
    try {
      if (!/^(?:https?:\/\/|\/(?!\/))/i.test(href)) throw Error();
      const url=new URL(href,'https://tjg.gg');
      if(url.username || url.password || !url.hostname) throw Error();
      const match=/^\/blog\/([a-z0-9-]+)\/?$/i.exec(url.pathname);
      if(match && ['tjg.gg','www.tjg.gg','college.tjg.gg'].includes(url.hostname)) {
        if(match[1]!==slug) paths.set(match[1],where);
      } else {
        url.hash='';
        links.set(url.href,where);
      }
    } catch {issues.push(where+' has an invalid link.');}
  }
  if(post.seo?.canonicalUrl) link(post.seo.canonicalUrl,'Canonical URL');
  function html(source:string,where:string) {
    // Template contents are inert. Never mount the author's HTML in the editor.
    if(typeof document==='undefined') return;
    const template=document.createElement('template');
    template.innerHTML=source;
    template.content.querySelectorAll('a[href]').forEach(a=>link(a.getAttribute('href')||'',where));
    template.content.querySelectorAll('img').forEach((img,i)=>{
      if (!img.alt?.trim()) issues.push(where+' image '+(i+1)+' needs alt text.');
    });
  }
  if (usesHtml(post)) html(post.legacyHtml || '', 'HTML');
  else post.body?.forEach((block:ArticleBlock,i)=>{
    const where='Block '+(i+1);
    const error=validateRichBlogBlock(block);
    if(error) issues.push(where+' · '+error);
    if(block._type==='legacyHtml') html(block.html || '',where);
    if(block._type==='image') image(block as RichImage,where);
    if(block._type==='gallery') block.images?.forEach((img,j)=>image(img as RichImage,where+' image '+(j+1)));
    if(block._type==='blogButton') link(block.href,where);
    const source=(block as {sourceUrl?:string}).sourceUrl;
    if(source) link(source,where);
    if(block._type==='patternBlock') {
      if(block.pattern?._ref) refs.set(block.pattern._ref,where+' reusable block');
      else issues.push(where+' needs a reusable block.');
    }
    for (const def of block.markDefs || []) {
      if(def._type==='link') link(def.href,where);
      if(def._type==='internalLink') {
        const id=(def as {post?:{_ref?:string}}).post?._ref;
        if(id) refs.set(id,where+' post link');
        else issues.push(where+' needs a linked post.');
      }
    }
  });
  return {issues,links,refs,paths};
}

export function missingDestinations(review: ReturnType<typeof publishReview>, docs:Destination[]) {
  const ids=new Set(docs.map(d=>d._id));
  const slugs=new Set(docs.flatMap(d=>[d.slug,...(d.previousSlugs||[])]));
  return [
    ...Array.from(review.refs,([id,label])=>ids.has(id)?'':label+' is missing or unpublished.'),
    ...Array.from(review.paths,([slug,label])=>slugs.has(slug)?'':label+' links to a missing article /blog/'+slug),
  ].filter(Boolean);
}
