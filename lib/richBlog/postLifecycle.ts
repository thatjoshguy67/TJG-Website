import type { SanityClient, SanityDocument } from '@sanity/client';

export type PostOperation = 'trash' | 'restore' | 'unpublish';
export function slugHistory(
  previous: string[] | undefined,
  published: string | undefined,
  current: string | undefined,
) {
  const history = new Set(previous || []);
  if (published) history.add(published);
  if (current) history.delete(current);
  return [...history];
}

/** Preserve the most recent working copy. Never republish just because a post is restored. */
export async function transitionPost(
  client: SanityClient,
  id: string,
  operation: PostOperation,
  draftRev?: string,
  publishedRev?: string,
) {
  const base = id.replace(/^drafts\./, ''),
    draftId = 'drafts.' + base;
  if (!/^[a-zA-Z0-9_-]+$/.test(base)) throw Error('Invalid post ID.');
  const docs = await client.fetch<SanityDocument[]>(
    '*[_type=="post" && _id in $ids]',
    { ids: [base, draftId] },
    { perspective: 'raw' },
  );
  const live = docs.find((d) => d._id === base),
    draft = docs.find((d) => d._id === draftId);
  if ((!live && !draft) || draft?._rev !== draftRev || live?._rev !== publishedRev)
    throw Error('This post changed. Reload before continuing.');
  const tx = client.transaction();
  if (operation === 'restore') {
    if (!draft?.trashedAt || live) throw Error('This post is not in Trash.');
    tx.patch(draftId, (p) => p.ifRevisionId(draft._rev).unset(['trashedAt']));
  } else {
    if (operation !== 'trash' && operation !== 'unpublish') throw Error('Unknown operation.');
    if (operation === 'unpublish' && !live) throw Error('Already unpublished.');
    const fields: Record<string, string> = operation === 'trash' ? { trashedAt: new Date().toISOString() } : {};
    if (draft)
      tx.patch(draftId, (p) => p.ifRevisionId(draft._rev).set({ ...fields, title: draft.title ?? '' }));
    else if (live)
      tx.create({
        ...Object.fromEntries(Object.entries(live).filter(([k]) => !k.startsWith('_'))),
        ...fields,
        _id: draftId,
        _type: 'post',
      });
    if (live) {
      tx.patch(base, (p) => p.ifRevisionId(live._rev).set({ title: live.title ?? '' }));
      tx.delete(base);
    }
  }
  await tx.commit();
  return (live?.slug as { current?: string } | undefined)?.current;
}
