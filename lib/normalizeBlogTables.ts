import { parseDocument } from 'htmlparser2';
import { Element, isTag, type AnyNode } from 'domhandler';
import render from 'dom-serializer';
import { TABLE_STYLES } from './richBlog/shadcn/tableStyles';

/** Applied only after sanitizing. Existing cell markup, captions and spans remain. */
export function normalizeBlogTables(html: string): string {
  if (!/<table\b/i.test(html)) return html;
  const document = parseDocument(html, { lowerCaseTags: false, lowerCaseAttributeNames: false });
  const slots: Record<string, keyof typeof TABLE_STYLES> = { table: 'table', thead: 'header', tbody: 'body', tfoot: 'footer', tr: 'row', th: 'head', td: 'cell', caption: 'caption' };
  function decorate(node: AnyNode, inTable = false) {
    if (!isTag(node)) return;
    const table = node.name === 'table';
    if (table || inTable) {
      const slot = slots[node.name];
      if (slot) {
        node.attribs['data-slot'] = `table-${slot}`.replace('table-table', 'table');
        node.attribs.class = [...new Set([...(node.attribs.class || '').split(/\s+/), ...TABLE_STYLES[slot].split(' ')].filter(name => name && name !== 'wp-block-table'))].join(' ');
      }
    }
    for (const child of [...node.children]) decorate(child, inTable || table);
    if (table && node.parent && !(isTag(node.parent) && node.parent.attribs['data-slot'] === 'table-container')) {
      const parent = node.parent, index = parent.children.indexOf(node);
      if (isTag(parent) && parent.name === 'figure') parent.attribs.class = (parent.attribs.class || '').split(/\s+/).filter(name => name !== 'wp-block-table').join(' ');
      const wrapper = new Element('div', { class: `rich-blog rb-shadcn rich-blog-legacy-table ${TABLE_STYLES.container}`, 'data-slot': 'table-container', tabindex: '0', role: 'region', 'aria-label': 'Article table — scroll horizontally' }, [node]);
      wrapper.parent = parent; wrapper.prev = node.prev; wrapper.next = node.next;
      if (wrapper.prev) wrapper.prev.next = wrapper;
      if (wrapper.next) wrapper.next.prev = wrapper;
      parent.children[index] = wrapper; node.parent = wrapper; node.prev = null; node.next = null;
    }
  }
  for (const node of [...document.children]) decorate(node);
  return render(document);
}
