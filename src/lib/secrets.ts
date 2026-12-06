import 'server-only';
import crypto from 'node:crypto';
import { store } from './store';

/* Réglages sensibles saisis depuis l'administration (clés SaaSPay).
   Conservés chiffrés (AES-256-GCM, clé dérivée d'AUTH_SECRET) dans une ligne séparée des réglages publics,
   jamais envoyés au navigateur. Les variables d'environnement restent prioritaires si elles existent. */

const PAY_ID = '00000000-0000-0000-0000-000000000002';
const key = () => crypto.createHash('sha256').update(`opalis-secrets:${process.env.AUTH_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || 'opalis-dev'}`).digest();

export function seal(plain: string): string {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', key(), iv);
  const enc = Buffer.concat([c.update(plain, 'utf8'), c.final()]);
  return `v1.${iv.toString('base64url')}.${c.getAuthTag().toString('base64url')}.${enc.toString('base64url')}`;
}
export function open(sealed: string | undefined | null): string {
  if (!sealed) return '';
  try {
    const [v, iv, tag, data] = sealed.split('.');
    if (v !== 'v1') return '';
    const d = crypto.createDecipheriv('aes-256-gcm', key(), Buffer.from(iv, 'base64url'));
    d.setAuthTag(Buffer.from(tag, 'base64url'));
    return Buffer.concat([d.update(Buffer.from(data, 'base64url')), d.final()]).toString('utf8');
  } catch { return ''; }
}

export interface StoredPayment { environment: 'live' | 'sandbox'; secretKey: string; webhookSecret: string; updatedAt: string | null }
interface Row { environment?: 'live' | 'sandbox'; secret_key?: string; webhook_secret?: string; updated_at?: string }

export async function getStoredPayment(): Promise<StoredPayment> {
  const row = await store().get('settings', PAY_ID).catch(() => null);
  const d = ((row?.data ?? {}) as unknown as Row);
  return { environment: d.environment === 'live' ? 'live' : 'sandbox', secretKey: open(d.secret_key), webhookSecret: open(d.webhook_secret), updatedAt: d.updated_at ?? null };
}

/** Met à jour les clés. Une valeur vide laisse la valeur enregistrée inchangée ; `null` l'efface. */
export async function saveStoredPayment(input: { environment: 'live' | 'sandbox'; secretKey?: string | null; webhookSecret?: string | null }) {
  const row = await store().get('settings', PAY_ID).catch(() => null);
  const prev = ((row?.data ?? {}) as unknown as Row);
  const next: Row = {
    environment: input.environment,
    secret_key: input.secretKey === null ? undefined : input.secretKey ? seal(input.secretKey) : prev.secret_key,
    webhook_secret: input.webhookSecret === null ? undefined : input.webhookSecret ? seal(input.webhookSecret) : prev.webhook_secret,
    updated_at: new Date().toISOString(),
  };
  const now = new Date().toISOString();
  if (row) await store().update('settings', { eq: { id: PAY_ID } }, { data: next as never, updated_at: now });
  else await store().insert('settings', { id: PAY_ID, data: next as never, updated_at: now });
}

export const mask = (v: string) => (v ? `${v.slice(0, 8)}…${v.slice(-4)}` : '');
