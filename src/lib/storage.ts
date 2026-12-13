import 'server-only';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { isPostgresConfigured, isSupabaseConfigured } from './store';
import { sql } from './store/postgres';
import { supabaseAdmin } from './store/supabase';
import { del as blobDel, head as blobHead, put as blobPut } from '@vercel/blob';

/* Fichiers protégés (ebooks, vidéos, documents) et photos de couverture.
   - Vercel Blob (magasin PRIVÉ, BLOB_READ_WRITE_TOKEN) : choix prioritaire, gros fichiers acceptés ;
     les fichiers ne sont jamais servis directement, toujours relayés par le serveur après contrôle des droits.
   - Supabase : bucket PRIVÉ ; accès uniquement par URL signée à durée courte, émise après contrôle des droits.
   - Démo : fichiers d'exemple dans /content (jamais exposés publiquement) ou dossier temporaire. */

export const bucket = () => process.env.SUPABASE_BUCKET || 'private-content';
const TMP_DIR = path.join(os.tmpdir(), 'opalis-uploads');

export const isBlobConfigured = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);
export function blobPathname(url: string): string | null {
  try { const u = new URL(url); return u.protocol === 'https:' && u.hostname.endsWith('.blob.vercel-storage.com') ? decodeURIComponent(u.pathname.slice(1)) : null; } catch { return null; }
}
/** Lecture d'un fichier du magasin privé, avec plage d'octets éventuelle. */
export function blobFetch(url: string, range?: string | null) {
  const headers: Record<string, string> = { Authorization: `Bearer ${process.env.BLOB_READ_WRITE_TOKEN}` };
  if (range) headers.Range = range;
  return fetch(url, { headers, cache: 'no-store' });
}
/** Vérifie qu'un fichier envoyé par le navigateur existe bien dans le magasin et sous le bon dossier. */
export async function verifyBlob(url: string, prefix: string) {
  const name = blobPathname(url);
  if (!name || !name.startsWith(prefix)) return null;
  try { return await blobHead(url); } catch { return null; }
}

export const MIME: Record<string, string> = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', avif: 'image/avif', m4v: 'video/mp4', epub: 'application/epub+zip',
  pdf: 'application/pdf', mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime', zip: 'application/zip',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};
export const mimeOf = (name: string) => MIME[name.split('.').pop()?.toLowerCase() ?? ''] ?? 'application/octet-stream';
const safeName = (name: string) => name.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9._-]+/g, '-').slice(-80);

export type ResolvedFile = { kind: 'local'; filePath: string; mime: string } | { kind: 'remote'; url: string; mime: string } | { kind: 'buffer'; data: Buffer; mime: string } | { kind: 'blob'; url: string; mime: string };

export async function resolveProductFile(filePath: string): Promise<ResolvedFile | null> {
  if (filePath.startsWith('blob:')) {
    const url = filePath.slice(5);
    if (!isBlobConfigured() || !blobPathname(url)) return null;
    return { kind: 'blob', url, mime: mimeOf(blobPathname(url) ?? '') };
  }
  if (filePath.startsWith('demo:')) {
    const name = path.basename(filePath.slice(5));
    return { kind: 'local', filePath: path.join(process.cwd(), 'content', 'demo', name), mime: mimeOf(name) };
  }
  if (filePath.startsWith('tmp:')) {
    const name = path.basename(filePath.slice(4));
    return { kind: 'local', filePath: path.join(TMP_DIR, name), mime: mimeOf(name) };
  }
  if (filePath.startsWith('db:')) {
    if (!isPostgresConfigured()) return null;
    const [row] = await sql()<{ data: Buffer; mime: string }[]>`select data, mime from files where id = ${filePath.slice(3)}`;
    return row ? { kind: 'buffer', data: row.data, mime: row.mime } : null;
  }
  if (!isSupabaseConfigured()) return null;
  const { data, error } = await supabaseAdmin().storage.from(bucket()).createSignedUrl(filePath, 120);
  if (error || !data) return null;
  return { kind: 'remote', url: data.signedUrl, mime: mimeOf(filePath) };
}

/** Envoi côté serveur (petits fichiers, ou mode démo). */
export async function uploadProductFile(productId: string, file: File, folder: 'products' | 'covers' | 'previews' | 'kyc' = 'products'): Promise<{ path: string; name: string }> {
  const name = safeName(file.name || 'fichier');
  if (isBlobConfigured()) {
    const b = await blobPut(`${folder}/${productId}/${name}`, file, { access: 'private', addRandomSuffix: true, contentType: file.type || mimeOf(name) });
    return { path: `blob:${b.url}`, name };
  }
  if (!isSupabaseConfigured() && isPostgresConfigured()) {
    // Sans clé de stockage : fichier conservé dans PostgreSQL (table privée, jamais exposée)
    const owner = (await sql()`select 1 from products where id = ${productId}`).length ? productId : null;
    const [row] = await sql()<{ id: string }[]>`insert into files (product_id, name, mime, size, data) values (${owner}, ${name}, ${mimeOf(name)}, ${file.size}, ${Buffer.from(await file.arrayBuffer())}) returning id`;
    return { path: `db:${row.id}`, name };
  }
  if (!isSupabaseConfigured()) {
    await fs.mkdir(TMP_DIR, { recursive: true });
    const stored = `${productId}-${Date.now()}-${name}`;
    await fs.writeFile(path.join(TMP_DIR, stored), Buffer.from(await file.arrayBuffer()));
    return { path: `tmp:${stored}`, name };
  }
  const key = `products/${productId}/${Date.now()}-${name}`;
  const { error } = await supabaseAdmin().storage.from(bucket()).upload(key, file, { contentType: mimeOf(name), upsert: false });
  if (error) throw new Error(`Envoi impossible : ${error.message}`);
  return { path: key, name };
}

/** URL d'envoi signée : le navigateur de l'administrateur envoie directement les gros fichiers (vidéos) vers le bucket privé. */
export async function createSignedUpload(productId: string, fileName: string) {
  if (!isSupabaseConfigured()) return null;
  const key = `products/${productId}/${Date.now()}-${safeName(fileName)}`;
  const { data, error } = await supabaseAdmin().storage.from(bucket()).createSignedUploadUrl(key);
  if (error || !data) throw new Error(`URL d’envoi indisponible : ${error?.message}`);
  return { path: key, token: data.token, signedUrl: data.signedUrl };
}

export async function deleteStoredFile(filePath: string | null) {
  if (!filePath || filePath.startsWith('demo:')) return;
  if (filePath.startsWith('blob:')) { if (isBlobConfigured()) await blobDel(filePath.slice(5)).catch(() => {}); return; }
  if (filePath.startsWith('db:')) { if (isPostgresConfigured()) await sql()`delete from files where id = ${filePath.slice(3)}`; return; }
  if (filePath.startsWith('tmp:')) { await fs.rm(path.join(TMP_DIR, path.basename(filePath.slice(4))), { force: true }); return; }
  if (isSupabaseConfigured()) await supabaseAdmin().storage.from(bucket()).remove([filePath]);
}

/** Lit entièrement un fichier résolu (pour le transformer, ex. filigrane). */
export async function readResolvedFile(file: ResolvedFile): Promise<Buffer> {
  if (file.kind === 'buffer') return file.data;
  if (file.kind === 'local') return fs.readFile(file.filePath);
  const res = file.kind === 'blob' ? await blobFetch(file.url) : await fetch(file.url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Lecture du fichier impossible (${res.status}).`);
  return Buffer.from(await res.arrayBuffer());
}

/** Enregistre un fichier généré par le serveur (stockage privé). Renvoie null si aucun stockage durable n'est disponible. */
export async function storeGeneratedFile(pathname: string, data: Buffer, contentType: string): Promise<string | null> {
  if (!isBlobConfigured()) return null;
  const b = await blobPut(pathname, data, { access: 'private', addRandomSuffix: true, contentType });
  return `blob:${b.url}`;
}
