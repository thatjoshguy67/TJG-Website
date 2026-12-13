// These apps deploy independently: vendor the small contract/renderers rather
// than importing sibling checkouts at build time. CI can use --check for drift.
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const embeddedFont = `// Generated from one-ui-sans.woff2 by sync-rich-blog.mjs.
export const interactiveFont = ${JSON.stringify('data:font/woff2;base64,' + (await readFile(path.join(root, 'lib/richBlog/one-ui-sans.woff2'))).toString('base64'))};
`;
const fontPath = path.join(root, 'lib/richBlog/interactiveFont.ts');
if (process.argv.includes('--write')) await writeFile(fontPath, embeddedFont);
const fontDrift = (await readFile(fontPath, 'utf8').catch(() => '')) !== embeddedFont;
const runtime = ['ArticlePreview.tsx', 'article.ts', 'types.ts', 'chartData.ts', 'code.ts', 'highlightCode.ts', 'CodeBlock.tsx', 'validation.ts', 'interactiveDocument.ts', 'images.ts', 'Chart.tsx', 'RichBlogBlock.tsx', 'rich-blog.css', 'google-sans-code.ttf', 'google-sans-code-OFL.txt'];
runtime.push('postLifecycle.ts', 'publishReview.ts', 'PublishChecklist.tsx', 'nearViewport.ts', 'ChartPlot.tsx', 'interactiveFont.ts', 'interactiveAppearance.ts', 'hintData.ts', 'Hint.tsx', 'one-ui-sans.woff2', 'csv.ts', 'tableData.ts', 'DataTable.tsx', 'Accordion.tsx');
runtime.push(...(await readdir(path.join(root, 'lib/richBlog/shadcn'))).map(file => `shadcn/${file}`));
const targets = [
  { directory: path.resolve(process.env.RICH_BLOG_ADMIN_ROOT || path.join(root, '../TJG-Admin'), 'src/lib/richBlog'), files: runtime },
  { directory: path.resolve(process.env.RICH_BLOG_STUDIO_ROOT || path.join(root, '../tjg-sanity-studio'), 'shared/richBlog'), files: [...runtime, 'schema.ts', 'StudioPreview.tsx', 'StudioActions.tsx'] },
];
let drift = fontDrift;
const locks = new Map();
function record(base, name, data) {
  if (!locks.has(base)) locks.set(base, {});
  locks.get(base)[path.relative(base, name).split(path.sep).join('/')] = createHash('sha256').update(data).digest('hex');
}
const admin = path.resolve(targets[0].directory, '../../..');
const studio = path.resolve(targets[1].directory, '../..');
for (const target of targets) {
  for (const file of target.files) {
    const source = await readFile(path.join(root, 'lib/richBlog', file));
    const destination = path.join(target.directory, file);
    record(root, path.join(root, 'lib/richBlog', file), source);
    record(target === targets[0] ? admin : studio, destination, source);
    if (process.argv.includes('--write')) {
      await mkdir(path.dirname(destination), { recursive: true }); await writeFile(destination, source);
    } else {
      const existing = await readFile(destination).catch(() => null);
      if (!existing?.equals(source)) { console.error(`Rich-blog contract differs: ${destination}`); drift = true; }
    }
  }
}
for (const file of ['post.ts','postBody.ts']) {
  const source = (await readFile(path.join(root,'sanity/schemas',file),'utf8')).replaceAll('../../lib/richBlog/', '../shared/richBlog/');
  const destination = path.join(targets[1].directory, '../../schemas', file);
  const original = path.join(root, 'sanity/schemas', file);
  record(root, original, await readFile(original));
  record(studio, destination, source);
  if (process.argv.includes('--write')) await writeFile(destination,source);
  else if (await readFile(destination,'utf8').catch(() => '') !== source) {
    console.error('Post schema differs',destination);
    drift = true;
  }
}
const checker = await readFile(path.join(root, 'scripts/check-rich-blog.mjs'), 'utf8');
for (const [base, files] of locks) {
  const lock = JSON.stringify(files, Object.keys(files).sort(), 2) + '\n';
  for (const [name, contents] of [['rich-blog.lock.json', lock], ['check-rich-blog.mjs', checker]]) {
    const file = path.join(base, 'scripts', name);
    if (process.argv.includes('--write')) {
      await mkdir(path.dirname(file), {recursive: true});
      await writeFile(file, contents);
    } else if (await readFile(file, 'utf8').catch(() => '') !== contents) {
      console.error('Blog check differs', file);
      drift = true;
    }
  }
}
if (drift) process.exitCode = 1;
else console.log(process.argv.includes('--write') ? 'Rich-blog files synced to admin and Studio.' : 'All three rich-blog implementations match.');
