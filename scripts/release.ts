import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { BUILT_FILE_NAME } from './build-output-check.ts';
import {
  RELEASE_DIR,
  RELEASE_FILE_NAMES,
  RELEASE_FOLDER_NAME,
  RELEASE_ZIP_NAME,
  buildReleaseZip,
  folderProblems,
  zipEntryNames,
  zipEntryProblems,
} from './release-check.ts';

const ROOT = resolve(import.meta.dirname, '..');
const releaseDir = join(ROOT, RELEASE_DIR);
const folder = join(releaseDir, RELEASE_FOLDER_NAME);
const zipPath = join(releaseDir, RELEASE_ZIP_NAME);

class ReleaseFailure extends Error {}

function fail(reason: string): never {
  throw new ReleaseFailure(reason);
}

function run(args: string[], reason: string): void {
  const result = spawnSync('pnpm', args, { cwd: ROOT, stdio: 'inherit' });
  if (result.status !== 0) fail(reason);
}

function main(): void {
  rmSync(releaseDir, { recursive: true, force: true });
  rmSync(join(ROOT, 'guides/screenshots'), { recursive: true, force: true });

  run(['build'], 'the build failed; see the output above.');
  run(
    ['exec', 'playwright', 'test', '-c', 'playwright.release.config.ts'],
    'printing the guides failed; see the Playwright output above.',
  );

  const built = join(ROOT, 'dist', BUILT_FILE_NAME);
  mkdirSync(folder, { recursive: true });
  copyFileSync(built, join(folder, BUILT_FILE_NAME));
  if (!readFileSync(built).equals(readFileSync(join(folder, BUILT_FILE_NAME)))) {
    fail('the packaged app file is not identical to the built file.');
  }
  const folderIssues = folderProblems(readdirSync(folder));
  if (folderIssues.length > 0) fail(`${folderIssues[0]}.`);

  const files = Object.fromEntries(
    RELEASE_FILE_NAMES.map((name) => [name, new Uint8Array(readFileSync(join(folder, name)))]),
  );
  writeFileSync(zipPath, buildReleaseZip(files));

  const zipIssues = zipEntryProblems(zipEntryNames(new Uint8Array(readFileSync(zipPath))));
  if (zipIssues.length > 0) fail(`${zipIssues[0]}.`);

  console.log(`Release folder: ${folder}`);
  console.log(`Release zip: ${zipPath}`);
}

try {
  main();
} catch (error) {
  const reason =
    error instanceof ReleaseFailure ? error.message : `unexpected error: ${String(error)}`;
  console.error(`Release failed: ${reason}`);
  process.exitCode = 1;
}
