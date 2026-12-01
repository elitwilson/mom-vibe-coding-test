import { describe, it, expect } from 'vitest';
import { CONTENT_SECURITY_POLICY, cspPlugin } from './single-file.ts';
import { checkContentSecurityPolicy } from '../scripts/build-output-check.ts';

describe('cspPlugin', () => {
  const transform = cspPlugin().transformIndexHtml as (html: string) => string;
  const META = `<meta http-equiv="Content-Security-Policy" content="${CONTENT_SECURITY_POLICY}" />`;

  it('throws naming the charset anchor when index.html has no meta charset', () => {
    expect(() => transform('<html><head><title>x</title></head></html>')).toThrow(/meta charset/);
  });

  it('inserts the policy meta after the charset meta in a form the output check accepts', () => {
    const out = transform('<head><meta charset="UTF-8" /></head>');
    expect(out).toContain(`<meta charset="UTF-8" />\n    ${META}`);
    expect(checkContentSecurityPolicy(out)).toEqual([]);
  });
});
