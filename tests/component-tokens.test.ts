import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const componentsDir = fileURLToPath(new URL('../src/lib/components/', import.meta.url));
const reportDir = fileURLToPath(new URL('../src/lib/screens/report/', import.meta.url));
const css = readFileSync(fileURLToPath(new URL('../src/app.css', import.meta.url)), 'utf8');

const styledFiles = [
  ...readdirSync(componentsDir).filter((f) => f.endsWith('.svelte')),
  'button-styles.ts',
].filter((f) => {
  try {
    readFileSync(componentsDir + f);
    return true;
  } catch {
    return false;
  }
});

const reportFiles = readdirSync(reportDir)
  .filter((f) => f.endsWith('.svelte'))
  .map((f) => reportDir + f);
const allStyledPaths = [...styledFiles.map((f) => componentsDir + f), ...reportFiles];

describe('shared components and report sections use theme tokens only', () => {
  it('includes the report section components in the scan', () => {
    expect(reportFiles.length).toBeGreaterThan(0);
  });

  it.each(allStyledPaths)('%s contains no hex colour', (path) => {
    const source = readFileSync(path, 'utf8');
    expect(source.match(/#[0-9a-fA-F]{3,8}\b/g) ?? []).toEqual([]);
  });

  it.each(allStyledPaths)('%s contains no arbitrary Tailwind value', (path) => {
    const source = readFileSync(path, 'utf8');
    expect(source.match(/[a-z]-\[[^\]]*\]/g) ?? []).toEqual([]);
  });
});

describe('theme definition in app.css', () => {
  it('switches off the default colour, type and radius scales', () => {
    expect(css).toMatch(/--color-\*:\s*initial/);
    expect(css).toMatch(/--text-\*:\s*initial/);
    expect(css).toMatch(/--radius-\*:\s*initial/);
  });

  it('defines the touch target size and overlay shadow tokens', () => {
    expect(css).toMatch(/--spacing-target:\s*2\.75rem/);
    expect(css).toMatch(/--shadow-overlay:/);
  });

  it('draws a visible focus outline on every keyboard-focused element', () => {
    expect(css).toMatch(/:focus-visible\s*{[^}]*outline:\s*3px solid var\(--color-focus\)/);
  });

  it('sets the body background, text colour and system font stack', () => {
    expect(css).toMatch(/body\s*{[^}]*background-color:\s*var\(--color-canvas\)/);
    expect(css).toMatch(/body\s*{[^}]*color:\s*var\(--color-ink\)/);
    expect(css).toMatch(/body\s*{[^}]*font-family:\s*var\(--font-sans\)/);
  });
});
