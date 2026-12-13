import 'server-only';
import { store } from './store';
import { HttpError, generateAccessCode } from './security';

/* Certificats de réussite des formations : délivrés quand la formation est suivie jusqu'au bout,
   vérifiables publiquement par leur code (page /certificat/<code>). */

export const CERT_MIN_PERCENT = 95;

export async function certificateFor(userId: string, productId: string) {
  return store().findOne('certificates', { user_id: userId, product_id: productId });
}

export async function issueCertificate(user: { id: string; name: string }, productId: string, holderName?: string) {
  const s = store();
  const existing = await certificateFor(user.id, productId);
  if (existing) return existing;
  const product = await s.get('products', productId);
  if (!product || product.type !== 'course') throw new HttpError(404, 'Formation introuvable.');
  const ent = await s.findOne('entitlements', { user_id: user.id, product_id: productId });
  if (!ent) throw new HttpError(403, 'Vous n’avez pas accès à cette formation.');
  const prog = await s.findOne('progress', { user_id: user.id, product_id: productId });
  if ((prog?.percent ?? 0) < CERT_MIN_PERCENT) throw new HttpError(422, `Terminez la formation (au moins ${CERT_MIN_PERCENT} %) pour obtenir votre certificat.`);
  if (Date.now() - new Date(ent.created_at).getTime() < 60 * 60_000) throw new HttpError(422, 'Le certificat est disponible une heure après le début de votre accès à la formation.');
  const seller = product.seller_id ? await s.get('sellers', product.seller_id) : null;
  const name = (holderName?.trim() || user.name).replace(/\s+/g, ' ').slice(0, 80);
  if (name.length < 2) throw new HttpError(422, 'Indiquez le nom à inscrire sur le certificat.');
  for (let i = 0; i < 5; i++) {
    try {
      return await s.insert('certificates', { code: generateAccessCode('CRT'), user_id: user.id, product_id: productId, holder_name: name, course_title: product.title, seller_name: seller?.shop_name ?? 'OPALIS' });
    } catch (e) { if (i === 4) throw e; const again = await certificateFor(user.id, productId); if (again) return again; }
  }
  throw new HttpError(500, 'Certificat impossible à créer.');
}

/** PDF du certificat (A4 paysage), généré à la volée. */
export async function certificatePdf(c: { code: string; holder_name: string; course_title: string; seller_name: string | null; issued_at: string }, verifyUrl: string) {
  const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
  const doc = await PDFDocument.create();
  doc.setTitle(`Certificat ${c.code}`); doc.setAuthor('OPALIS'); doc.setSubject(c.course_title);
  const page = doc.addPage([842, 595]);
  const [serif, serifBold, sans, sansBold] = await Promise.all([doc.embedFont(StandardFonts.TimesRoman), doc.embedFont(StandardFonts.TimesRomanBold), doc.embedFont(StandardFonts.Helvetica), doc.embedFont(StandardFonts.HelveticaBold)]);
  const violet = rgb(0.392, 0.157, 0.784), deep = rgb(0.208, 0.071, 0.412), grey = rgb(0.38, 0.38, 0.42);
  const W = 842, H = 595;
  // pdf-lib n'encode que le jeu WinAnsi : on retire ce qui n'y figure pas
  const safe = (t: string) => t.replace(/[’‘]/g, "'").replace(/[“”«»]/g, '"').replace(/[–—]/g, '-').replace(/[^\x20-\x7E -ÿ]/g, '');
  const center = (t: string, y: number, f: typeof serif, size: number, color = deep) => { const s = safe(t); page.drawText(s, { x: (W - f.widthOfTextAtSize(s, size)) / 2, y, size, font: f, color }); };
  page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: rgb(0.99, 0.985, 1) });
  page.drawRectangle({ x: 24, y: 24, width: W - 48, height: H - 48, borderColor: violet, borderWidth: 2 });
  page.drawRectangle({ x: 34, y: 34, width: W - 68, height: H - 68, borderColor: rgb(0.82, 0.76, 0.95), borderWidth: 0.8 });
  center('OPALIS', H - 92, sansBold, 16, violet);
  center('CERTIFICAT DE RÉUSSITE', H - 150, sansBold, 26);
  center('Ce certificat est décerné à', H - 200, serif, 15, grey);
  let size = 40; const holder = safe(c.holder_name);
  while (serifBold.widthOfTextAtSize(holder, size) > W - 160 && size > 20) size -= 2;
  center(holder, H - 255, serifBold, size);
  page.drawLine({ start: { x: W / 2 - 170, y: H - 270 }, end: { x: W / 2 + 170, y: H - 270 }, thickness: 0.8, color: violet });
  center('pour avoir suivi avec succès la formation', H - 305, serif, 15, grey);
  let ts = 22; const title = safe(c.course_title);
  while (sansBold.widthOfTextAtSize(title, ts) > W - 160 && ts > 12) ts -= 1;
  center(title, H - 340, sansBold, ts);
  if (c.seller_name) center(`proposée par ${c.seller_name}`, H - 368, serif, 13, grey);
  const date = new Date(c.issued_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Lagos' });
  page.drawText(safe(`Délivré le ${date}`), { x: 80, y: 92, size: 11, font: sans, color: grey });
  page.drawText(`Code : ${c.code}`, { x: 80, y: 74, size: 11, font: sansBold, color: deep });
  const v = safe(`Vérifier : ${verifyUrl}`);
  page.drawText(v, { x: W - 80 - sans.widthOfTextAtSize(v, 9), y: 74, size: 9, font: sans, color: grey });
  return doc.save();
}

export function normalizeCertCode(input: string) {
  const m = input.toUpperCase().replace(/[^A-Z0-9]/g, '').match(/^(?:CRT)?([A-Z0-9]{4})([A-Z0-9]{4})$/);
  return m ? `CRT-${m[1]}-${m[2]}` : '';
}
