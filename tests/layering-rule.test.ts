import { describe, it, expect } from 'vitest';
import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';

const root = fileURLToPath(new URL('..', import.meta.url));
const eslint = new ESLint({ cwd: root });

async function restrictedImportMessages(source: string, filePath: string) {
  const [result] = await eslint.lintText(source, { filePath: `${root}${filePath}` });
  return result.messages.filter((m) => m.ruleId === 'no-restricted-imports');
}

const domainProbe = 'src/lib/domain/probe.ts';
const componentProbe = 'src/lib/components/probe.ts';

describe('layering rule', () => {
  it('flags a Svelte import in domain code with a message naming the layering rule', async () => {
    const messages = await restrictedImportMessages(
      "import { onMount } from 'svelte';\nonMount(() => {});\n",
      domainProbe,
    );
    expect(messages).toHaveLength(1);
    expect(messages[0].message).toContain('Layering rule');
  }, 30_000);

  it('flags a svelte subpath import in domain code', async () => {
    const messages = await restrictedImportMessages(
      "import { writable } from 'svelte/store';\nwritable(0);\n",
      domainProbe,
    );
    expect(messages).toHaveLength(1);
  }, 30_000);

  it('flags a .svelte file import in domain code', async () => {
    const messages = await restrictedImportMessages(
      "import Placeholder from '../components/Placeholder.svelte';\nconsole.log(Placeholder);\n",
      domainProbe,
    );
    expect(messages).toHaveLength(1);
  }, 30_000);

  it('flags a runes module import in domain code', async () => {
    const messages = await restrictedImportMessages(
      "import { x } from './state.svelte.ts';\nconsole.log(x);\n",
      domainProbe,
    );
    expect(messages).toHaveLength(1);
  }, 30_000);

  it('allows Svelte and .svelte imports in components', async () => {
    const messages = await restrictedImportMessages(
      "import { onMount } from 'svelte';\nimport Placeholder from './Placeholder.svelte';\nonMount(() => {});\nconsole.log(Placeholder);\n",
      componentProbe,
    );
    expect(messages).toEqual([]);
  }, 30_000);

  it('allows ordinary relative TypeScript imports in domain code', async () => {
    const messages = await restrictedImportMessages(
      "import { isStudent } from './model';\nisStudent(null);\n",
      domainProbe,
    );
    expect(messages).toEqual([]);
  }, 30_000);
});
