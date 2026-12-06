import 'server-only';
import { store } from './store';
import { DEFAULT_SETTINGS } from './seed';
import type { StoreSettings } from './types';

export const SETTINGS_ID = '00000000-0000-0000-0000-000000000001';

export async function getSettings(): Promise<StoreSettings> {
  try {
    await (await import('./bootstrap')).ensureCatalog();
    const row = await store().get('settings', SETTINGS_ID);
    return { ...DEFAULT_SETTINGS, ...(row?.data ?? {}), announcement: { ...DEFAULT_SETTINGS.announcement, ...(row?.data?.announcement ?? {}) }, marketplace: { ...DEFAULT_SETTINGS.marketplace!, ...(row?.data?.marketplace ?? {}) } };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(patch: Partial<StoreSettings>) {
  const current = await getSettings();
  const data = { ...current, ...patch };
  const updated = await store().update('settings', { eq: { id: SETTINGS_ID } }, { data, updated_at: new Date().toISOString() });
  if (!updated.length) await store().insert('settings', { id: SETTINGS_ID, data });
  return data;
}

export const siteUrl = () => (process.env.SITE_URL || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000')).replace(/\/$/, '');
