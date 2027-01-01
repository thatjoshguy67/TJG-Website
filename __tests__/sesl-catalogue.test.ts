import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { destinations, examples } from '../app/playground/catalogue';

test('the SESL catalogue has stable links and identifies site and experimental examples', () => {
  const slugs = examples.map(item => item.slug);
  expect(new Set(slugs).size).toBe(slugs.length);
  expect(slugs).not.toContain('all');
  for (const item of examples) {
    expect(item.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    expect(item.hosts.length === 0).toBe(item.group === 'Experimental');
    for (const host of item.hosts) expect(destinations[host]).toMatch(/^\//);
    for (const related of item.related ?? []) expect(slugs).toContain(related);
  }
});

test('showcased tokens exist in the site stylesheets', () => {
  const styles = readFileSync('app/globals.css', 'utf8')
    .replace(/@import '(@thatjoshguy\/oneui\/sesl-[a-z]+\.css)';/g, (_, file) => {
      // next/jest resolves CSS imports to a mock. Read the installed package beside its entry point.
      const css = readFileSync(join(dirname(require.resolve('@thatjoshguy/oneui')), file.split('/').pop()!), 'utf8');
      expect(readFileSync('app/styles/' + file.split('/').pop(), 'utf8')).toBe(css);
      return css;
    })
    .replace(/@import url\('\.\/(.*?)'\);/g, (_, file) => readFileSync('app/' + file, 'utf8'));
  for (const token of new Set(examples.flatMap(item => item.tokens ?? []))) {
    expect(styles.includes(token + ':') ? token : undefined).toBe(token);
  }
});
