import { findExternalReferences } from '../../scripts/build-output-check.ts';

/**
 * Static proof that a saved printable copy is inert, self-contained and shows only what the
 * printed report shows. One message per problem; an empty array means the file passes.
 */
export function printableCopyProblems(html: string, forbidden: readonly string[]): string[] {
  const problems: string[] = [];
  for (const ref of findExternalReferences(html)) {
    problems.push(`external reference (${ref.kind}): ${ref.match}`);
  }
  if (/<script\b/i.test(html)) problems.push('contains a script element');
  const blocked = /<(link|iframe|object|embed|base)\b/i.exec(html);
  if (blocked) problems.push(`contains a ${blocked[1].toLowerCase()} element`);
  // Only the body: the inlined CSS legitimately holds text such as `on…=` and `[data-teacher-only]` in selectors.
  const body = html.slice(html.indexOf('</head>'));
  if (/\son[a-z]+\s*=/i.test(body)) problems.push('contains an inline event handler');
  for (const marker of ['data-teacher-only', 'data-screen-only']) {
    if (body.includes(marker)) problems.push(`contains ${marker}`);
  }
  for (const text of forbidden) {
    if (html.includes(text)) problems.push(`contains forbidden text: ${text}`);
  }
  return problems;
}
