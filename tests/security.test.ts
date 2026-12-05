import crypto from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { generateAccessCode, normalizeCode, safeEqual } from '@/lib/security';
import { extractTxRef, normalizePhone, countryFromPhone, verifySignature } from '@/lib/payments';
import { signSession, verifySession } from '@/lib/session';

describe('codes d’accès', () => {
  it('génère des codes au format OPL-XXXX-XXXX sans caractères ambigus', () => {
    const set = new Set(Array.from({ length: 2000 }, () => generateAccessCode()));
    expect(set.size).toBe(2000);
    for (const c of set) expect(c).toMatch(/^OPL-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);
  });
  it('normalise la saisie utilisateur', () => {
    expect(normalizeCode('opl ab12 cd34')).toBe('OPL-AB12-CD34');
    expect(normalizeCode('AB12CD34')).toBe('OPL-AB12-CD34');
    expect(normalizeCode('OPL-AB12-CD34')).toBe('OPL-AB12-CD34');
  });
  it('compare en temps constant', () => { expect(safeEqual('abc', 'abc')).toBe(true); expect(safeEqual('abc', 'abd')).toBe(false); expect(safeEqual('a', 'ab')).toBe(false); });
});

describe('webhook SaaSPay — signature HMAC', () => {
  const secret = 'whsec_test';
  const body = '{"event":"transaction.success","data":{"id":"abc12345"}}';
  const now = 1_800_000_000;
  const sign = (ts: number, b = body) => crypto.createHmac('sha256', secret).update(`${ts}.${b}`).digest('hex');
  it('accepte une signature valide et récente', () => { expect(verifySignature(secret, body, sign(now), String(now), now)).toBe(true); });
  it('accepte le préfixe sha256=', () => { expect(verifySignature(secret, body, `sha256=${sign(now)}`, String(now), now)).toBe(true); });
  it('refuse un corps modifié', () => { expect(verifySignature(secret, body + ' ', sign(now), String(now), now)).toBe(false); });
  it('refuse un horodatage hors tolérance (rejeu)', () => { expect(verifySignature(secret, body, sign(now - 600), String(now - 600), now)).toBe(false); });
  it('refuse en l’absence de secret ou d’en-têtes', () => {
    expect(verifySignature('', body, sign(now), String(now), now)).toBe(false);
    expect(verifySignature(secret, body, null, String(now), now)).toBe(false);
  });
});

describe('utilitaires de paiement', () => {
  it('extrait la référence de transaction de la description', () => { expect(extractTxRef('Commande OPL-1001 — OPALIS · Réf. OPL:TXABCDEF123456')).toBe('TXABCDEF123456'); });
  it('normalise les numéros béninois', () => {
    expect(normalizePhone('01 97 00 00 00')).toBe('+2290197000000');
    expect(normalizePhone('+229 97000000')).toBe('+2290197000000');
    expect(countryFromPhone('+22890000000')).toBe('TG');
  });
});

describe('sessions', () => {
  it('signe et vérifie un jeton, refuse un jeton altéré', async () => {
    const t = await signSession({ sub: 'u1', role: 'customer', name: 'A', email: 'a@b.co' });
    expect((await verifySession(t))?.sub).toBe('u1');
    expect(await verifySession(t.slice(0, -2) + 'xx')).toBeNull();
  });
});
