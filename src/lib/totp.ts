import 'server-only';
import crypto from 'node:crypto';

/* Double authentification par code à 6 chiffres (TOTP, RFC 6238) :
   compatible Google Authenticator, Microsoft Authenticator, Authy, 2FAS… */

const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export function base32Encode(buf: Buffer) {
  let bits = 0, value = 0, out = '';
  for (const b of buf) { value = (value << 8) | b; bits += 8; while (bits >= 5) { out += B32[(value >>> (bits - 5)) & 31]; bits -= 5; } }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31];
  return out;
}
export function base32Decode(s: string) {
  const clean = s.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0, value = 0; const out: number[] = [];
  for (const c of clean) { value = (value << 5) | B32.indexOf(c); bits += 5; if (bits >= 8) { out.push((value >>> (bits - 8)) & 255); bits -= 8; } }
  return Buffer.from(out);
}

export const newTotpSecret = () => base32Encode(crypto.randomBytes(20));

function hotp(secret: Buffer, counter: number) {
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(counter));
  const h = crypto.createHmac('sha1', secret).update(msg).digest();
  const o = h[h.length - 1] & 15;
  const n = ((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(n % 1_000_000).padStart(6, '0');
}

/** Vérifie un code (tolère ±30 s de décalage d'horloge). */
export function verifyTotp(secretB32: string, code: string, now = Date.now()) {
  const c = code.replace(/\D/g, '');
  if (c.length !== 6 || !secretB32) return false;
  const key = base32Decode(secretB32);
  const step = Math.floor(now / 30_000);
  return [-1, 0, 1].some((d) => crypto.timingSafeEqual(Buffer.from(hotp(key, step + d)), Buffer.from(c)));
}

export const otpauthUri = (secretB32: string, account: string, issuer = 'OPALIS') =>
  `otpauth://totp/${encodeURIComponent(`${issuer}:${account}`)}?secret=${secretB32}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;

/** Codes de secours à usage unique (affichés une seule fois, conservés hachés). */
export function newRecoveryCodes(n = 8) {
  return Array.from({ length: n }, () => {
    const r = base32Encode(crypto.randomBytes(5)).slice(0, 8);
    return `${r.slice(0, 4)}-${r.slice(4)}`;
  });
}
export const hashRecovery = (code: string) => crypto.createHash('sha256').update(`opl-rc:${code.toUpperCase().replace(/[^A-Z0-9]/g, '')}`).digest('hex');
