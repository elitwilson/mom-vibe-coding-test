import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

export const builtFilePath: string = resolve(import.meta.dirname, '../../dist/Safe-Hands-Log.html');
export const builtFileUrl: string = pathToFileURL(builtFilePath).href;
