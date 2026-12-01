import type { Plugin } from 'vite';

export const OUTPUT_FILENAME = 'Safe-Hands-Log.html' as const;
export const OUTPUT_DIR = 'dist' as const;

// No 'self': on file:// its meaning differs between browsers and can expose
// sibling local files. Everything the page needs is inline or data:/blob:.
export const CONTENT_SECURITY_POLICY = [
  "default-src 'none'",
  "script-src 'unsafe-inline'",
  "style-src 'unsafe-inline'",
  'img-src data: blob:',
  'font-src data:',
  'media-src data: blob:',
  "connect-src 'none'",
  "object-src 'none'",
  "frame-src 'none'",
  "worker-src 'none'",
  "manifest-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

// Build only: the dev server's HMR websocket would be blocked by this policy.
export function cspPlugin(): Plugin {
  return {
    name: 'csp-meta',
    apply: 'build',
    transformIndexHtml(html) {
      // String insertion, not a tag descriptor: the descriptor form HTML-escapes the quotes in the
      // policy (&#39;), which browsers decode but which makes the shipped literal hard to verify.
      const meta = `<meta http-equiv="Content-Security-Policy" content="${CONTENT_SECURITY_POLICY}" />`;
      const charsetTag = /<meta charset[^>]*>/i;
      if (!charsetTag.test(html)) {
        throw new Error(
          'cspPlugin: no <meta charset> tag found in index.html to anchor the Content-Security-Policy meta',
        );
      }
      return html.replace(charsetTag, (charset) => `${charset}\n    ${meta}`);
    },
  };
}

// Runs after vite-plugin-singlefile has inlined and removed the chunks.
export function renameOutputPlugin(): Plugin {
  return {
    name: 'rename-output',
    apply: 'build',
    // Must share singlefile's 'post' group so plugin array order decides which runs first.
    enforce: 'post',
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        const html = bundle['index.html'];
        if (!html || html.type !== 'asset') {
          this.error('Expected an index.html asset in the bundle');
        }
        html.fileName = OUTPUT_FILENAME;
        const keys = Object.keys(bundle);
        if (keys.length !== 1) {
          this.error(`Expected exactly one output file, found: ${keys.join(', ')}`);
        }
      },
    },
  };
}
