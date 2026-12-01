import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const read = (path: string) => readFileSync(resolve(ROOT, path), 'utf8');

const GUIDE_SOURCES = [
  'guides/quick-start.html',
  'guides/teacher-guide.html',
  'guides/faq.html',
  'guides/illustrated-instructions.html',
];

const collapse = (value: string) => value.replace(/\s+/g, ' ').trim();

function declarations(css: string, namePattern: RegExp): Map<string, string> {
  const found = new Map<string, string>();
  for (const m of css.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)) {
    if (namePattern.test(m[1])) found.set(m[1], collapse(m[2].replace(/\/\*.*?\*\//g, '')));
  }
  return found;
}

describe('guide stylesheet', () => {
  const guideCss = read('guides/guide.css');
  const appCss = read('src/app.css');
  const TOKEN = /^--(color-|font-sans$)/;

  it('declares colour and font tokens with the same values as the app theme', () => {
    const guide = declarations(guideCss, TOKEN);
    const app = declarations(appCss, TOKEN);
    expect(guide.size).toBeGreaterThan(0);
    for (const [name, value] of guide) {
      expect(app.has(name), `${name} is not declared in src/app.css`).toBe(true);
      expect(value, name).toBe(app.get(name));
    }
  });

  it('uses hex colour literals only inside its :root token block', () => {
    const root = /:root\s*\{[^}]*\}/.exec(guideCss);
    expect(root, 'guide.css has a :root block').not.toBeNull();
    const outside = guideCss.replace(root![0], '');
    expect(outside.match(/#[0-9a-fA-F]{3,8}\b/g) ?? []).toEqual([]);
  });

  it('prints on US letter pages', () => {
    expect(guideCss).toMatch(/@page\s*\{[^}]*size:\s*letter/);
  });

  it.each(GUIDE_SOURCES)('%s links the shared stylesheet', (source) => {
    expect(read(source)).toMatch(/<link rel="stylesheet" href="guide\.css"\s*\/?>/);
  });
});
