import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { ResolvedConfig } from 'vite';
import {
  BUILT_FILE_NAME,
  buildOutputCheck,
  checkOutputFiles,
  findExternalReferences,
} from './build-output-check.ts';

describe('checkOutputFiles', () => {
  it('accepts an output folder holding only the built file', () => {
    expect(checkOutputFiles([BUILT_FILE_NAME])).toEqual([]);
  });

  it('names an unexpected file, including one in a subfolder', () => {
    const errors = checkOutputFiles([BUILT_FILE_NAME, 'assets/index.js']);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('assets/index.js');
  });

  it('names every unexpected file', () => {
    const errors = checkOutputFiles([BUILT_FILE_NAME, 'a.css', 'img/b.png']).join('\n');
    expect(errors).toContain('a.css');
    expect(errors).toContain('img/b.png');
  });

  it('reports the built file as missing when the folder is empty', () => {
    const errors = checkOutputFiles([]);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain(BUILT_FILE_NAME);
    expect(errors[0]).toMatch(/missing/i);
  });

  it('reports the built file as missing when only other files exist', () => {
    const errors = checkOutputFiles(['index.html']).join('\n');
    expect(errors).toContain('index.html');
    expect(errors).toMatch(/missing/i);
  });
});

describe('findExternalReferences', () => {
  const flagged: [string, string, string][] = [
    ['img src with https', '<img src="https://x.test/a.png">', 'attribute'],
    ['unquoted protocol-relative script src', '<script src=//cdn.test/a.js>', 'attribute'],
    ['single-quoted uppercase-scheme link href', "<link href='HTTP://x.test/a.css'>", 'attribute'],
    ['JS property assignment of src', 'x.src="https://x.test/a.js"', 'attribute'],
    ['whitespace around attribute equals', '<img src = "ftp://x.test/a.png">', 'attribute'],
    [
      'css url with padded quoted argument',
      'background:url( "https://x.test/f.woff2" )',
      'css-url',
    ],
    ['css url unquoted', 'a{background:url(https://x.test/f.png)}', 'css-url'],
    ['css @import', '@import "https://x.test/a.css"', 'import'],
    ['static import from', 'import x from"https://x.test/m.js"', 'import'],
    ['bare import', 'import "https://x.test/m.js"', 'import'],
    ['dynamic import', 'import("https://x.test/m.js")', 'import'],
    ['fetch with template literal', 'fetch(`https://x.test/api`)', 'fetch'],
    ['fetch with protocol-relative url', "fetch('//x.test/api')", 'fetch'],
  ];

  it.each(flagged)('flags %s', (_name, source, kind) => {
    const refs = findExternalReferences(source);
    expect(refs.map((r) => r.kind)).toContain(kind);
  });

  it('quotes the offending source text in the match', () => {
    const [ref] = findExternalReferences('<p>hi</p><img src="https://x.test/a.png">');
    expect(ref.match).toContain('https://x.test/a.png');
  });

  it('trims a very long match to about 120 characters', () => {
    const [ref] = findExternalReferences(`<img src="https://x.test/${'a'.repeat(500)}">`);
    expect(ref.match.length).toBeLessThanOrEqual(130);
  });

  const passed: [string, string][] = [
    ['svg namespace attribute', 'xmlns="http://www.w3.org/2000/svg"'],
    ['namespace string argument', 'setAttributeNS("http://www.w3.org/1999/xlink",n,v)'],
    ['data: image src', '<img src="data:image/png;base64,AAAA">'],
    ['data: css url', 'url(data:font/woff2;base64,AAAA)'],
    ['blob: fetch', 'fetch("blob:null/1")'],
    ['fragment href', '<a href="#top">'],
    ['relative import', 'import{a as b}from"./x.js"'],
    ['bare words', 'we import fetch href src things'],
  ];

  it.each(passed)('does not flag %s', (_name, source) => {
    expect(findExternalReferences(source)).toEqual([]);
  });
});

describe('buildOutputCheck plugin', () => {
  let root: string;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'output-check-'));
    mkdirSync(join(root, 'dist'));
  });
  afterEach(() => rmSync(root, { recursive: true, force: true }));

  function runCheck() {
    const plugin = buildOutputCheck();
    const configResolved = plugin.configResolved as (c: ResolvedConfig) => void;
    configResolved({ root, build: { outDir: 'dist' } } as ResolvedConfig);
    const closeBundle = plugin.closeBundle as () => void;
    return () => closeBundle();
  }

  it('runs after the build as a post-enforced build-only plugin', () => {
    const plugin = buildOutputCheck();
    expect(plugin).toMatchObject({ name: 'build-output-check', apply: 'build', enforce: 'post' });
  });

  it('passes a clean output folder', () => {
    writeFileSync(join(root, 'dist', BUILT_FILE_NAME), '<p>Safe Hands Log</p>');
    expect(runCheck()).not.toThrow();
  });

  it('fails naming an extra file in a subfolder of the output folder', () => {
    writeFileSync(join(root, 'dist', BUILT_FILE_NAME), '<p>ok</p>');
    mkdirSync(join(root, 'dist', 'assets'));
    writeFileSync(join(root, 'dist', 'assets', 'index.js'), '');
    expect(runCheck()).toThrow(/^Build output check failed:[\s\S]*assets\/index\.js/);
  });

  it('fails quoting an external load found in the built file', () => {
    writeFileSync(join(root, 'dist', BUILT_FILE_NAME), '<img src="https://example.com/x.png">');
    expect(runCheck()).toThrow(/^Build output check failed:[\s\S]*https:\/\/example\.com\/x\.png/);
  });

  it('fails when the built file is missing', () => {
    expect(runCheck()).toThrow(/Build output check failed:[\s\S]*Safe-Hands-Log\.html/);
  });
});
