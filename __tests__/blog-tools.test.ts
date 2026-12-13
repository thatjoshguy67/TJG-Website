import { collectNotes } from '../lib/richBlog/notes';
import { slugHistory } from '../lib/richBlog/postLifecycle';
import { mapSanityPostForTest, type SanityPostDoc } from '../lib/sanity';
import { hasArticleBody } from '../lib/richBlog/article';

jest.mock('@sanity/client', () => ({ createClient: jest.fn() }));
jest.mock('@sanity/image-url', () => ({ createImageUrlBuilder: jest.fn() }));

it('places one footnote after the last styled span and ignores orphan definitions', () => {
  const spans = [
    { text: 'One', marks: ['a'] },
    { text: ' two', marks: ['strong', 'a'] },
    { text: ' three', marks: ['b'] },
  ];
  const { notes, references } = collectNotes([
    {
      _type: 'block',
      children: spans,
      markDefs: ['b', 'a', 'unused'].map((k) => ({ _key: k, _type: 'footnote', text: k })),
    },
  ]);
  expect(notes).toEqual(['a', 'b']);
  expect(references.has(spans[0])).toBe(false);
  expect(references.get(spans[1])).toEqual([1]);
});
it('remembers published slugs and removes the current slug on rename back', () => {
  expect(slugHistory(['first', 'second'], 'third', 'first')).toEqual(['second', 'third']);
  expect(slugHistory(['first'], 'first', 'second')).toEqual(['first']);
});
it('expands reused patterns with distinct keys while leaving galleries intact', () => {
  const pattern = {
    _type: 'patternBlock',
    pattern: { _ref: 'shared' },
    resolved: [{ _key: 'title', _type: 'block', children: [{ text: 'Intro' }] }],
  };
  const gallery = { _type: 'gallery', images: [{ _type: 'image', asset: { _ref: 'test' } }] };
  expect(hasArticleBody({ body: [gallery] })).toBe(true);
  const doc = {
    _id: 'post',
    slug: { current: 'article' },
    title: 'Test',
    body: [{ ...pattern, _key: 'a' }, gallery, { ...pattern, _key: 'b' }],
  } as unknown as SanityPostDoc;
  expect(mapSanityPostForTest(doc).portableBody?.map((b) => b._key)).toEqual(['a-title', undefined, 'b-title']);
});
