import { blockNames } from "../../lib/richBlog/article";
import { hintAnnotation, richBlogBlocks } from '../../lib/richBlog/schema';
import { defineArrayMember, defineField } from 'sanity';

// Match the Admin body format so every saved block has an editor node.
export const patternMembers = [
  defineArrayMember({
    name: 'gallery', type: 'object', title: 'Gallery',
    fields: [
      defineField({name:'images', type:'array', options:{layout:'grid'}, validation:r=>r.required().min(1).max(30),
        of:[{type:'image',fields:[
          defineField({name:'alt',type:'string',title:'Alt text',validation:r=>r.required().warning('Describe informative images.')}),
          defineField({name:'caption',type:'string'}),
        ]}]}),
      defineField({name:'caption',type:'string'}),
    ],
    preview:{select:{title:'caption',media:'images.0'},prepare:({title,media})=>({title:title || 'Gallery',media})},
  }),
  ...Object.keys(blockNames).flatMap(name => richBlogBlocks.filter(block => block.name === name)),
  defineArrayMember({
    name: 'callout', title: 'Callout', type: 'object',
    initialValue: { tone: 'info', title: '' },
    fields: [
      defineField({ name: 'tone', title: 'Tone', type: 'string', initialValue: 'info',
        options: { list: [{ title: 'Information', value: 'info' }, { title: 'Tip', value: 'tip' }, { title: 'Warning', value: 'warning' }] },
        validation: (rule) => rule.required().custom((value) => ['info', 'tip', 'warning'].includes(value || '') ? true : 'Choose a callout tone.') }),
      defineField({ name: 'title', title: 'Title', type: 'string' }),
      defineField({ name: 'text', title: 'Body', type: 'text', rows: 4,
        validation: (rule) => rule.required().custom((value) => typeof value === 'string' && value.trim().length > 0 ? true : 'Enter a callout message.') }),
      defineField({ name: 'icon', title: 'Icon (optional)', type: 'object', fields: [
        defineField({ name: 'name', title: 'Icon name', type: 'string', validation: (rule) => rule.max(100) }),
        defineField({ name: 'svg', title: 'SVG', type: 'text', rows: 5,
          description: 'Paste an SVG icon. Only inert shapes are displayed on the website.',
          validation: (rule) => rule.max(50000) }),
      ] }),
    ],
    preview: { select: { title: 'title', text: 'text', tone: 'tone' },
      prepare: ({ title, text, tone }) => ({ title: title || 'Callout', subtitle: `${tone || 'info'} — ${text || 'No message'}` }) },
  }),
  defineArrayMember({
    type: 'block',
    marks: {
      decorators: [
        { title: 'Bold', value: 'strong' },
        { title: 'Italic', value: 'em' },
        { title: 'Underline', value: 'underline' },
        { title: 'Strikethrough', value: 'strike-through' },
        { title: 'Code', value: 'code' },
      ],
      annotations: [hintAnnotation, {
        name:'footnote', title:'Footnote', type:'object',
        fields:[defineField({name:'text',title:'Note or citation',type:'text',rows:3,validation:r=>r.required()})],
      }, {
        name:'internalLink', title:'Link to post', type:'object',
        fields:[defineField({name:'post',type:'reference',to:[{type:'post'}],weak:true,
          options:{filter:'!defined(trashedAt)'},validation:r=>r.required()})],
      }, {
        name: 'link', title: 'Link', type: 'object',
        fields: [defineField({ name: 'href', title: 'URL', type: 'string', validation: rule => rule.required().regex(/^(https?:\/\/|mailto:|tel:|\/(?!\/)|#)/i),
          description: 'An absolute URL, relative path, or anchor.' })],
      }],
    },
  }),
  defineArrayMember({
    type: 'image', options: { hotspot: true },
    fields: [
      defineField({ name: 'alt', title: 'Alt text', type: 'string', validation: rule => rule.required().warning('Describe informative images. Leave blank for decorative images.') }),
      defineField({ name: 'caption', title: 'Caption', type: 'string' }),
    ],
  }),
  defineArrayMember({
    name: 'embed', title: 'Reusable embed', type: 'object',
    fields: [defineField({ name: 'embedKey', title: 'Embed key', type: 'string', validation: rule => rule.required(),
      description: 'Use the reusable embed key configured on the website.' })],
    preview: {
      select: { key: 'embedKey' },
      prepare: ({ key }) => ({ title: 'Reusable embed', subtitle: key || 'No embed key' }),
    },
  }),
  defineArrayMember({
    name: 'blogButton', title: 'Button', type: 'object',
    fields: [
      defineField({ name: 'label', title: 'Label', type: 'string', validation: rule => rule.required() }),
      defineField({ name: 'href', title: 'URL', type: 'string', validation: rule => rule.required().regex(/^(https?:\/\/|mailto:|tel:|\/(?!\/)|#)/i),
        description: 'An absolute URL, relative path, or anchor.' }),
      defineField({ name: 'iconName', title: 'Icon name', type: 'string' }),
    ],
    preview: { select: { title: 'label', subtitle: 'href' } },
  }),
  defineArrayMember({
    name: 'legacyHtml', title: 'HTML snippet', type: 'object',
    fields: [defineField({ name: 'html', title: 'HTML', type: 'text', rows: 16, validation: rule => rule.required(),
      description: 'Preserved composer or WordPress HTML, including iframe embeds. Edit the source here.' })],
    preview: {
      select: { html: 'html' },
      prepare: ({ html }) => ({
        title: 'HTML snippet',
        subtitle: typeof html === 'string' ? html : 'Empty HTML snippet',
      }),
    },
  }),
];

export const postBodyMembers = [...patternMembers, defineArrayMember({
  name:'patternBlock',type:'object',title:'Reusable block',
  fields:[defineField({name:'title',type:'string',hidden:true}),defineField({name:'pattern',type:'reference',to:[{type:'blogPattern'}],validation:r=>r.required()})],
  preview:{select:{title:'pattern.title'},prepare:({title})=>({title:title || 'Choose a reusable block',subtitle:'Reusable block'})},
})];
export const blogPattern = {
  name:'blogPattern',type:'document',title:'Reusable block',
  fields:[
    defineField({name:'title',type:'string',validation:r=>r.required()}),
    defineField({name:'body',type:'array',of:patternMembers,validation:r=>r.required().min(1),
      description:'Publishing changes updates every post using this reusable block.'}),
  ],
};
