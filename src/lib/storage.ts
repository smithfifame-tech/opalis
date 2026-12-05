import 'server-only';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { isPostgresConfigured, isSupabaseConfigured } from './store';
import { sql } from './store/postgres';
import { supabaseAdmin } from './store/supabase';

/* Fichiers protégés (ebooks, vidéos, documents).
   - Supabase : bucket PRIVÉ ; accès uniquement par URL signée à durée courte, émise après contrôle des droits.
   - Démo : fichiers d'exemple dans /content (jamais exposés publiquement) ou dossier temporaire. */

export const bucket = () => process.env.SUPABASE_BUCKET || 'private-content';
const TMP_DIR = path.join(os.tmpdir(), 'opalis-uploads');

export const MIME: Record<string, string> = {
  pdf: 'application/pdf', mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime', zip: 'application/zip',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};
export const mimeOf = (name: string) => MIME[name.split('.').pop()?.toLowerCase() ?? ''] ?? 'application/octet-stream';
const safeName = (name: string) => name.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9._-]+/g, '-').slice(-80);

export type ResolvedFile = { kind: 'local'; filePath: string; mime: string } | { kind: 'remote'; url: string; mime: string } | { kind: 'buffer'; data: Buffer; mime: string };

export async function resolveProductFile(filePath: string): Promise<ResolvedFile | null> {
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
export async function uploadProductFile(productId: string, file: File): Promise<{ path: string; name: string }> {
  const name = safeName(file.name || 'fichier');
  if (!isSupabaseConfigured() && isPostgresConfigured()) {
    // Sans clé de stockage : fichier conservé dans PostgreSQL (table privée, jamais exposée)
    const [row] = await sql()<{ id: string }[]>`insert into files (product_id, name, mime, size, data) values (${productId}, ${name}, ${mimeOf(name)}, ${file.size}, ${Buffer.from(await file.arrayBuffer())}) returning id`;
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
  if (filePath.startsWith('db:')) { if (isPostgresConfigured()) await sql()`delete from files where id = ${filePath.slice(3)}`; return; }
  if (filePath.startsWith('tmp:')) { await fs.rm(path.join(TMP_DIR, path.basename(filePath.slice(4))), { force: true }); return; }
  if (isSupabaseConfigured()) await supabaseAdmin().storage.from(bucket()).remove([filePath]);
}
