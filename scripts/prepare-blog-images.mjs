// Run before Next builds, or manually with node --env-file=.env.local scripts/prepare-blog-images.mjs.
import { createClient } from '@sanity/client';
import { DomUtils, parseDocument } from 'htmlparser2';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

// npm's prebuild runs before Next loads local environment files.
if (!process.env.NEXT_PUBLIC_SANITY_PROJECT_ID && existsSync('.env.local')) process.loadEnvFile('.env.local');
const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID;
const output = 'public/blog-media';
const manifest = {};
const client = projectId && createClient({
  projectId, dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || 'production',
  apiVersion: '2024-01-01', perspective: 'published', useCdn: false, maxRetries: 1,
});

async function prepare(src) {
  const response = await fetch(src, { redirect: 'error', signal: AbortSignal.timeout(15000) });
  if (!response.ok || !response.body) throw new Error('Image unavailable');
  const chunks = [];
  let bytes = 0;
  for await (const chunk of response.body) {
    bytes += chunk.length;
    if (bytes > 20 * 1024 * 1024) throw new Error('Oversized image');
    chunks.push(chunk);
  }
  const input = sharp(Buffer.concat(chunks), { limitInputPixels: 40000000 });
  const meta = await input.metadata();
  if (meta.pages > 1 || !['jpeg', 'png', 'webp'].includes(meta.format)) return;
  const variants = [];
  for (const width of [480, 1200]) {
    const { data, info } = await input.clone().autoOrient().resize({ width, withoutEnlargement: true })
      .webp({ quality: 80, effort: 3 }).toBuffer({ resolveWithObject: true });
    const name = createHash('sha256').update(data).digest('hex').slice(0, 24) + '.webp';
    await writeFile(output + '/' + name, data);
    variants.push({ src: '/blog-media/' + name, width: info.width, height: info.height });
    if (info.width < width || meta.autoOrient.width <= width) break;
  }
  const thumb = await input.clone().autoOrient().resize(16).webp({ quality: 35 }).toBuffer();
  manifest[src] = { variants, preview: thumb.toString('base64') };
}

async function generate() {
  if (!client) return;
  const posts = await client.fetch(`*[_type=="post" && defined(slug.current) && defined(legacyHtml)
    && coalesce(contentSource,"legacyHtml")=="legacyHtml" && !coalesce(hideFromBlogLists,false)
    && !coalesce(seo.noIndex,false)].legacyHtml`);
  const sources = new Set();
  for (const html of posts) {
    const images = DomUtils.getElementsByTagName('img', parseDocument(html));
    if (images.length < 30) continue;
    for (const { attribs: { src } } of images) {
      if (/^https:\/\/joshskinnertjg\.wordpress\.com\/wp-content\/uploads\/[\w./%-]+\.(png|jpe?g|webp)(\?w=\d+)?$/i.test(src)) sources.add(src);
    }
  }
  await mkdir(output, { recursive: true });
  const queue = [...sources];
  await Promise.all(Array.from({ length: 5 }, async () => {
    while (queue.length) {
      try { await prepare(queue.pop()); }
      catch { /* The regular optimizer remains available for missing variants. */ }
    }
  }));
  console.log('Prepared', Object.keys(manifest).length, 'of', sources.size, 'blog images');
}

await generate().catch(() => console.warn('Blog image preparation unavailable. Using the regular optimizer.'));
await writeFile('lib/blog-media.generated.json', JSON.stringify(manifest));
