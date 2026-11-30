import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const css = readFileSync(fileURLToPath(new URL('../src/app.css', import.meta.url)), 'utf8');

function token(name: string): string {
  const match = css.match(new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{6})\\b`));
  if (!match) throw new Error(`Token --color-${name} is missing from src/app.css`);
  return match[1];
}

function channel(c: number): number {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  return (
    0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255)
  );
}

function contrast(fg: string, bg: string): number {
  const [a, b] = [luminance(token(fg)), luminance(token(bg))].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
}

const textPairs: [string, string][] = [
  ...['surface', 'canvas', 'surface-muted', 'primary-soft', 'danger-soft', 'info-soft'].map(
    (bg): [string, string] => ['ink', bg],
  ),
  ...['surface', 'canvas', 'surface-muted'].map((bg): [string, string] => ['ink-muted', bg]),
  ['on-primary', 'primary'],
  ['on-primary', 'primary-hover'],
  ['on-danger', 'danger'],
  ['on-danger', 'danger-hover'],
  ['primary', 'surface'],
  ['primary', 'canvas'],
  ['danger', 'surface'],
  ['danger', 'canvas'],
];

const graphicPairs: [string, string][] = [
  ['control-border', 'surface'],
  ['control-border', 'canvas'],
  ['focus', 'surface'],
  ['focus', 'canvas'],
  ['focus', 'surface-muted'],
  ['primary', 'primary-soft'],
  ['danger', 'danger-soft'],
  ['info', 'info-soft'],
];

describe('theme colour contrast', () => {
  it.each(textPairs)('text colour %s on %s meets 4.5:1', (fg, bg) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(graphicPairs)('boundary or accent colour %s on %s meets 3:1', (fg, bg) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(3);
  });

  it('names the missing token when one is absent', () => {
    expect(() => token('not-a-real-token')).toThrow('--color-not-a-real-token is missing');
  });
});
