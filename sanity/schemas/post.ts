import { defineType, defineField } from 'sanity';
import { hasArticleBody, slugPattern, usesHtml, type Article } from '../../lib/richBlog/article';
import { BodyInput, PostInput } from '../../lib/richBlog/StudioPreview';
import { postBodyMembers } from './postBody';

export default defineType({
  name: 'post',
  title: 'Blog Post',
  type: 'document',
  components: { input: PostInput },
  groups: [
    { name: 'write', title: 'Write', default: true },
    { name: 'publish', title: 'Publish' },
    { name: 'discoverability', title: 'Discoverability' },
  ],
  fields: [
    defineField({
      name: 'title', group: 'write',
      title: 'Title',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'slug', group: 'publish',
      title: 'Slug',
      type: 'slug',
      options: { source: 'title', maxLength: 96 },
      validation: rule => rule.required().custom(value => value?.current && value.current.length <= 96 && slugPattern.test(value.current) ? true : 'Use letters, numbers and single hyphens, up to 96 characters.'),
    }),
    defineField({name:'series', title:'Series name', group:'publish',type:'string',
      description:'Use exactly the same name for each article in a series.'}),
    defineField({name:'seriesOrder', title:'Part number',group:'publish',type:'number',validation:r=>r.integer().positive()}),
    defineField({name:'previousSlugs',type:'array',of:[{type:'string'}],hidden:true}),
    defineField({name:'trashedAt',type:'datetime',hidden:true,validation:r=>r.custom(v=>v ? 'Restore this post from Trash before publishing.' : true)}),
    defineField({
      name: 'publishedAt', group: 'publish',
      title: 'Article date', description: 'For display and sorting. A future date does not schedule publication.', initialValue: () => new Date().toISOString(),
      type: 'datetime',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'hideFromBlogLists', group: 'publish',
      title: 'Hide from blog lists',
      type: 'boolean',
      description: 'Keep the direct post URL available, but exclude this post from the blog index, search, and recent-post lists.',
      initialValue: false,
    }),
    defineField({
      name: 'excerpt', group: 'discoverability',
      title: 'Excerpt',
      type: 'text',
      rows: 3,
    }),
    defineField({
      name: 'featuredImage', group: 'write',
      title: 'Featured Image',
      type: 'image',
      options: { hotspot: true },
      fields: [
        defineField({
          name: 'alt',
          title: 'Alt Text',
          type: 'string',
          validation: rule => rule.required().warning('Describe the featured image.'),
        }),
      ],
    }),
    defineField({
      name: 'seo', group: 'discoverability',
      title: 'SEO',
      type: 'object',
      fields: [
        defineField({ name: 'title', title: 'SEO Title', type: 'string' }),
        defineField({ name: 'description', title: 'SEO Description', type: 'text', rows: 3 }),
        defineField({ name: 'canonicalUrl', title: 'Canonical URL', type: 'url' }),
        defineField({
          name: 'openGraphImage',
          title: 'Open Graph Image',
          type: 'image',
          options: { hotspot: true },
          fields: [
            defineField({ name: 'alt', title: 'Alt Text', type: 'string' }),
          ],
        }),
        defineField({ name: 'openGraphImageAlt', title: 'Open Graph Image Alt', type: 'string' }),
        defineField({ name: 'noIndex', title: 'No Index', type: 'boolean', initialValue: false }),
      ],
    }),
    defineField({
      name: 'categories', group: 'publish',
      title: 'Categories',
      type: 'array',
      of: [{ type: 'reference', to: [{ type: 'category' }] }],
    }),
    defineField({
      name: 'tags', group: 'publish',
      title: 'Tags', description: 'Use the College tag for the College edition. All other posts appear on Main.',
      type: 'array',
      of: [{ type: 'reference', to: [{ type: 'tag' }] }],
    }),
    defineField({
      name: 'contentSource',
      title: 'Content source', readOnly: true, hidden: true,
      type: 'string',
      options: {
        list: [
          { title: 'Legacy HTML (migrated from WordPress)', value: 'legacyHtml' },
          { title: 'Portable Text (native Sanity)', value: 'portableText' },
        ],
      },
      initialValue: 'portableText',
    }),
    defineField({
      name: 'body', group: 'write',
      title: 'Body (Portable Text)',
      type: 'array',
      of: postBodyMembers,
      components: { input: BodyInput },
      validation: rule => rule.custom((_,ctx) => usesHtml(ctx.document as Article) || hasArticleBody(ctx.document as Article) || 'Add content before publishing.'),
      hidden: ({ parent }) => usesHtml(parent || {}),
    }),
    defineField({
      name: 'legacyHtml', group: 'write',
      title: 'Legacy HTML',
      validation: rule => rule.custom((_,ctx) => !usesHtml(ctx.document as Article) || hasArticleBody(ctx.document as Article) || 'Add HTML before publishing.'),
      type: 'text',
      hidden: ({ parent }) => !usesHtml(parent || {}),
    }),
    defineField({
      name: 'wordCount', readOnly: true, hidden: true,
      title: 'Word Count',
      type: 'number',
    }),
  ],
  preview: {
    select: {
      title: 'title',
      media: 'featuredImage',
      date: 'publishedAt',
    },
    prepare({ title, media, date }) {
      return {
        title,
        media,
        subtitle: date ? new Date(date).toLocaleDateString() : 'No date',
      };
    },
  },
});
