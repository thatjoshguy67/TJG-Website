import { useState } from 'react';
import { useClient, type DocumentActionComponent } from 'sanity';
import type { StructureResolver } from 'sanity/structure';
import { transitionPost } from './postLifecycle';

export const structure: StructureResolver = (S) =>
  S.list()
    .title('Content')
    .items([
      ...['Blog posts', 'Trash'].map((title, i) =>
        S.listItem()
          .title(title)
          .id(i ? 'trash' : 'posts')
          .child(
            S.documentList()
              .title(title)
              .schemaType('post')
              .filter('_type == "post" && ' + (i ? '' : '!') + 'defined(trashedAt)')
              .defaultOrdering([{ field: '_updatedAt', direction: 'desc' }]),
          ),
      ),
      ...S.documentTypeListItems().filter((item) => item.getId() !== 'post')
        .map(item => item.getId() === 'blogPattern' ? item.title('Reusable blocks') : item),
    ]);

const TrashAction: DocumentActionComponent = function TrashAction(props) {
  const client = useClient({ apiVersion: '2025-02-19' });
  const [busy, setBusy] = useState(false);
  const restore = !!props.draft?.trashedAt;
  return {
    label: restore ? 'Restore as draft' : 'Move to Trash',
    disabled: busy || (!props.draft && !props.published),
    onHandle: async () => {
      if (!restore && !confirm('Move this post to Trash? This also removes the published article.')) return;
      setBusy(true);
      try {
        await transitionPost(
          client,
          props.id,
          restore ? 'restore' : 'trash',
          props.draft?._rev,
          props.published?._rev,
        );
        props.onComplete();
      } catch {
        alert('Could not update this post. Check for concurrent changes or references and retry.');
      } finally {
        setBusy(false);
      }
    },
  };
};
export function postActions(actions: DocumentActionComponent[], context: { schemaType: string }) {
  if (context.schemaType !== 'post') return actions;
  return [...actions.filter((a) => a.action !== 'delete'), TrashAction];
}
