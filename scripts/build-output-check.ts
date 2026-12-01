import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Plugin } from 'vite';
import { CONTENT_SECURITY_POLICY } from '../build/single-file.ts';

export const BUILT_FILE_NAME = 'Safe-Hands-Log.html';

export type ExternalReferenceKind = 'attribute' | 'css-url' | 'import' | 'fetch';
export interface ExternalReference {
  kind: ExternalReferenceKind;
  match: string;
}

const MAX_MATCH_LENGTH = 120;

// Any scheme except data:/blob:, or protocol-relative "//".
const REMOTE = String.raw`(?!(?:data|blob):)(?:[a-z][a-z0-9+.\-]*:|//)`;
const QUOTE = '["\'`]';

// One regex per kind, each anchored on a load context so that namespace strings,
// bare words and minified framework code are not flagged.
const PATTERNS: Record<ExternalReferenceKind, RegExp> = {
  attribute: new RegExp(
    String.raw`\b(?:src|href)\s*=\s*(?:${QUOTE}\s*)?${REMOTE}[^\s"'\`>]*`,
    'gi',
  ),
  'css-url': new RegExp(String.raw`\burl\(\s*${QUOTE}?\s*${REMOTE}[^)]*`, 'gi'),
  import: new RegExp(String.raw`(?:\bimport\s*\(?\s*|\bfrom\s*)${QUOTE}\s*${REMOTE}[^"'\`]*`, 'gi'),
  fetch: new RegExp(String.raw`\bfetch\s*\(\s*${QUOTE}\s*${REMOTE}[^"'\`]*`, 'gi'),
};

export function findExternalReferences(html: string): ExternalReference[] {
  const found: ExternalReference[] = [];
  for (const [kind, pattern] of Object.entries(PATTERNS) as [ExternalReferenceKind, RegExp][]) {
    for (const m of html.matchAll(pattern)) {
      found.push({ kind, match: m[0].trim().slice(0, MAX_MATCH_LENGTH) });
    }
  }
  return found;
}

export function checkOutputFiles(relativePaths: string[]): string[] {
  const errors = relativePaths
    .filter((p) => p !== BUILT_FILE_NAME)
    .map((p) => `Unexpected file in output folder: ${p}`);
  if (!relativePaths.includes(BUILT_FILE_NAME)) {
    errors.push(`Missing expected output file: ${BUILT_FILE_NAME}`);
  }
  return errors;
}

// A policy meta only governs what follows it, so only one before the first script counts. That
// also excludes the printable copy's HTML template, which is inlined into the bundle's script.
export function checkContentSecurityPolicy(html: string): string[] {
  const firstScript = html.search(/<script/i);
  const head = firstScript === -1 ? html : html.slice(0, firstScript);
  const tag = [...head.matchAll(/<meta\b[^>]*>/gi)]
    .map((m) => m[0])
    .find((t) => /\bhttp-equiv\s*=\s*(["']?)content-security-policy\1/i.test(t));
  if (tag === undefined) {
    return [
      `Missing Content-Security-Policy meta in ${BUILT_FILE_NAME} (it must appear in the head before any script)`,
    ];
  }
  const found = /\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(tag);
  const value = found ? (found[1] ?? found[2]) : undefined;
  if (value === CONTENT_SECURITY_POLICY) return [];
  return [
    `Content-Security-Policy in ${BUILT_FILE_NAME} differs from the policy the build injects. Found: ${(value ?? '(no content attribute)').trim().slice(0, MAX_MATCH_LENGTH)}`,
  ];
}

function listFiles(dir: string, prefix = ''): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? listFiles(join(dir, entry.name), `${prefix}${entry.name}/`)
      : [`${prefix}${entry.name}`],
  );
}

// Reads the folder from disk (not the in-memory bundle) so files copied from public/
// or emitted by other plugins are caught too.
export function buildOutputCheck(): Plugin {
  let outDir = '';
  return {
    name: 'build-output-check',
    apply: 'build',
    enforce: 'post',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const files = existsSync(outDir) ? listFiles(outDir) : [];
      const problems = checkOutputFiles(files);
      if (files.includes(BUILT_FILE_NAME)) {
        const html = readFileSync(join(outDir, BUILT_FILE_NAME), 'utf8');
        problems.push(...checkContentSecurityPolicy(html));
        for (const ref of findExternalReferences(html)) {
          problems.push(`External load (${ref.kind}) in ${BUILT_FILE_NAME}: ${ref.match}`);
        }
      }
      if (problems.length > 0) {
        throw new Error(`Build output check failed:\n${problems.join('\n')}`);
      }
    },
  };
}
