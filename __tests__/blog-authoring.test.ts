import {codeLanguage} from '../lib/richBlog/code';
import {publishReview, missingDestinations} from '../lib/richBlog/publishReview';

test.each([
  ['const count: number = 1;', 'typescript'], ['export function run() {}', 'javascript'],
  ['const App = () => <main />', 'jsx'], ['const App = (n: number) => <main />', 'tsx'],
  ['{"hello":"world"}','json'], ['<p>Example</p>', 'html'], ['.example { color: red; }', 'css'],
  ['#!/bin/bash\necho hello', 'bash'], ['def hello():\n  print(42)', 'python'],
  ['public class Test {}', 'java'], ['fun main() { println("Hello") }', 'kotlin'],
  ['SELECT * FROM posts', 'sql'], ['name: blog', 'yaml'], ['# Title', 'markdown'],
  ['--- old\n+++ new', 'diff'], ['A plain message', 'text'],
])('auto-detects %s', (code, language) => expect(codeLanguage({code})).toBe(language));

test('manual choices including plain text override filename and source', () => {
  const input = {filename:'main.KT', code:'print(42)'};
  expect(codeLanguage({...input, language:'auto'})).toBe('kotlin');
  expect(codeLanguage({...input, language:'text'})).toBe('text');
  expect(codeLanguage({...input, language:'java'})).toBe('java');
});

test('publishing review flags missing metadata, missing alt text and unresolved links', () => {
  const review = publishReview({title:'Story', slug:{current:'story'}, body:[
    {_type:'image',asset:{_ref:'test'}},
    {_type:'block',children:[{text:'Read more'}],markDefs:[
      {_key:'one',_type:'link',href:'/blog/old-slug#jump'},
      {_key:'two',_type:'link',href:'javascript:void(0)'},
      {_key:'three',_type:'link',href:'https://example.com/path#jump'},
    ]},
    {_type:'patternBlock',pattern:{_ref:'snippet'}},
  ]});
  expect(review.issues).toEqual(['Add an excerpt for article previews.', 'Add a search description.',
    'Block 1 needs alt text.', 'Block 2 has an invalid link.']);
  expect([...review.links.keys()]).toEqual(['https://example.com/path']);
  expect(missingDestinations(review,[])).toHaveLength(2);
  expect(missingDestinations(review,[{_id:'snippet'},{_id:'live',previousSlugs:['old-slug']}])).toEqual([]);
});
