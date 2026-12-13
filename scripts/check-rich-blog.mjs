// Standalone check for independent deployments without credentials for sibling repos.
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const files = JSON.parse(await readFile(path.join(root, 'scripts/rich-blog.lock.json'), 'utf8'));
for (const [name, digest] of Object.entries(files)) {
  const data = await readFile(path.join(root, name)).catch(() => null);
  if (!data || createHash('sha256').update(data).digest('hex') !== digest) {
    console.error('Shared blog file changed:', name, '— run node scripts/sync-rich-blog.mjs --write from TJG-Website.');
    process.exitCode = 1;
  }
}
