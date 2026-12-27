/**
 * Keeps uploaded files in a local folder when the app runs outside Replit (for example on Windows).
 * On Replit, object storage is configured and none of this is used.
 */
import { randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { hash } from './authStore';
import type { StorageObject } from './objectAcl';

export const enabled = !process.env.PRIVATE_OBJECT_DIR && !process.env.REPL_ID && !process.env.REPLIT_DEPLOYMENT;

// The server is started from artifacts/api-server, so this is <project>/.data/uploads.
const folder = () => path.resolve(process.env.LOCAL_STORAGE_DIR || '../../.data/uploads');
const UUID = /^[a-f0-9-]{36}$/i;
const webUrl = () => (process.env.APP_URL || 'http://localhost:5173').replace(/\/$/, '');

export function uploadUrl(): string {
  const id = randomUUID();
  const expires = Date.now() + 15 * 60_000;
  return `${webUrl()}/api/storage/local-upload/${id}?expires=${expires}&sig=${hash(`upload:${id}:${expires}`)}`;
}

export const validUpload = (id: string, expires: string, sig: string) =>
  UUID.test(id) && Number(expires) > Date.now() && sig === hash(`upload:${id}:${expires}`);

export function objectPath(rawPath: string): string {
  const match = /\/api\/storage\/local-upload\/([a-f0-9-]{36})/i.exec(rawPath);
  return match ? `/objects/uploads/${match[1]}` : rawPath;
}

export async function saveFile(id: string, body: Buffer, contentType: string) {
  await mkdir(folder(), { recursive: true });
  // 'wx' refuses to overwrite a file that has already been checked and attached.
  await writeFile(path.join(folder(), id), body, { flag: 'wx' });
  await writeFile(path.join(folder(), `${id}.json`), JSON.stringify({ contentType, metadata: {} }));
}

export async function findFile(objectPathValue: string): Promise<StorageObject | null> {
  const id = /^\/objects\/uploads\/([a-f0-9-]{36})$/i.exec(objectPathValue)?.[1];
  if (!id) return null;
  const file = path.join(folder(), id);
  const info = `${file}.json`;
  const size = await stat(file).then((s) => s.size).catch(() => null);
  if (size === null) return null;
  const read = async () => JSON.parse(await readFile(info, 'utf8')) as { contentType: string; metadata: Record<string, string> };
  return {
    bucketName: 'local',
    name: `uploads/${id}`,
    exists: async () => true,
    getMetadata: async () => ({ ...(await read()), size }),
    setMetadata: async (metadata) => {
      const current = await read();
      await writeFile(info, JSON.stringify({ ...current, metadata: { ...current.metadata, ...metadata } }));
    },
    createReadStream: () => createReadStream(file),
  };
}
