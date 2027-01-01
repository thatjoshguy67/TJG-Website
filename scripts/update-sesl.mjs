import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const kit = resolve(process.argv[2] || process.env.SESL_WEB_DIR || resolve(root, '../sesl-web'));
const read = file => JSON.parse(readFileSync(file, 'utf8'));
if (read(resolve(kit, 'package.json')).name !== 'sesl-web') {
  throw new Error('Expected a sesl-web checkout. Set SESL_WEB_DIR or pass the path after --');
}
const { name, version } = read(resolve(kit, 'packages/oneui/package.json'));
if (name !== '@thatjoshguy/oneui' || !/^\d+\.\d+\.\d+[-.\w]*$/.test(version)) {
  throw new Error('Expected the sesl-web React package');
}
// Browser fixtures also load these CSS files as plain text. Keep the mirrors
// byte-identical to the installed package, and protect local edits on refresh.
const roles = ['sesl-tokens.css', 'sesl-typography.css'];
const installed = file => resolve(root, 'node_modules', name, 'dist', file);
const mirror = file => resolve(root, 'app/styles', file);
for (const file of roles) {
  if (existsSync(installed(file)) && !readFileSync(mirror(file)).equals(readFileSync(installed(file)))) {
    throw new Error('Move local changes in ' + file + ' to sesl-web before refreshing the package.');
  }
}
const previous = read(resolve(root, 'package.json')).dependencies[name];
const npm = (cwd, ...args) => execFileSync(process.execPath, [process.env.npm_execpath, ...args], {
  cwd, stdio: 'inherit',
});
npm(kit, 'run', 'pack:kit');
const archive = readFileSync(resolve(kit, 'artifacts/thatjoshguy-oneui-' + version + '.tgz'));
// npm caches local tarballs by path. A content hash also supports testing unreleased changes.
const hash = createHash('sha256').update(archive).digest('hex').slice(0, 12);
const file = 'vendor/oneui-' + version + '-' + hash + '.tgz';
writeFileSync(resolve(root, file), archive);
npm(root, 'install', '--ignore-scripts', '--no-fund', '--no-audit', './' + file);
for (const file of roles) writeFileSync(mirror(file), readFileSync(installed(file)));
if (previous !== 'file:' + file && /^file:vendor\/oneui-[\d.]+[-.\w]*-[a-f0-9]{12}\.tgz$/.test(previous)) {
  unlinkSync(resolve(root, previous.slice(5)));
}
