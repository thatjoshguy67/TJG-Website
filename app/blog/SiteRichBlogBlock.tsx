'use client';
import { ActionRow, ItemGroup } from '../components/ui/Rows';
import { RichBlogBlock } from '../../lib/richBlog/RichBlogBlock';
import type { AccordionUi } from '../../lib/richBlog/Accordion';

const accordionUi: AccordionUi = { Group: ItemGroup, Row: ActionRow };
export default function SiteRichBlogBlock(props: React.ComponentProps<typeof RichBlogBlock>) {
  return <RichBlogBlock {...props} accordionUi={accordionUi} />;
}
