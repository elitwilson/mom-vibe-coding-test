import type { BrowserContext } from '@playwright/test';

export interface GuardRecord {
  requests: string[];
  cspViolations: string[];
}

const IGNORED_SCHEMES = ['data:', 'blob:'];

function normalize(url: string): string {
  try {
    return new URL(url).href;
  } catch {
    return url;
  }
}

// Call before any navigation. Two detection paths: Chromium blocks CSP-disallowed loads before
// they become requests, so the request listener alone would miss exactly the case the CSP handles.
export async function guardNetwork(
  context: BrowserContext,
  allowedUrl: string,
): Promise<GuardRecord> {
  const record: GuardRecord = { requests: [], cspViolations: [] };
  const allowed = normalize(allowedUrl);
  const isRecorded = (url: string) =>
    !IGNORED_SCHEMES.some((scheme) => url.startsWith(scheme)) && normalize(url) !== allowed;

  context.on('request', (request) => {
    const url = request.url();
    if (isRecorded(url)) record.requests.push(normalize(url));
  });

  // Nothing recorded actually reaches the network. (Route does not see file://; the request
  // listener still records those.)
  await context.route(
    (url) => isRecorded(url.href),
    (route) => route.abort(),
  );

  await context.exposeBinding('__reportCspViolation', (_source, blockedUri: string) => {
    record.cspViolations.push(normalize(blockedUri));
  });
  await context.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (e) => {
      (window as unknown as { __reportCspViolation: (uri: string) => void }).__reportCspViolation(
        e.blockedURI,
      );
    });
  });

  return record;
}
