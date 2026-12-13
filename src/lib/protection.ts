import 'server-only';
import { store } from './store';
import { getSettings } from './settings';
import { readResolvedFile, resolveProductFile, storeGeneratedFile, type ResolvedFile } from './storage';
import { sha256 } from './security';
import type { Entitlement, Product } from './types';

/* ==========================================================================
   Protection anti-piratage des ebooks et documents PDF
   - Chaque acheteur reçoit SA copie : son nom, son e-mail et le numéro de commande sont inscrits
     sur chaque page (pied de page + filigrane discret en diagonale) et dans les propriétés du fichier.
     Une copie qui circule désigne donc la personne qui l'a partagée.
   - La copie personnelle est générée une fois puis conservée (stockage privé) ; elle est régénérée
     automatiquement si le vendeur remplace son fichier.
   - Les téléchargements hors ligne sont comptés et limités (réglage administrateur, 0 = illimité).
   ========================================================================== */

const MAX_WATERMARK_BYTES = 40 * 1024 * 1024;

export async function downloadLimit() {
  const v = Number((await getSettings()).marketplace?.download_limit);
  return Number.isFinite(v) && v >= 0 ? Math.min(100, Math.round(v)) : 5;
}

export const isPdf = (file: ResolvedFile, product: Pick<Product, 'file_name' | 'file_path'>) =>
  file.mime === 'application/pdf' || /\.pdf$/i.test(product.file_name ?? product.file_path ?? '');

/** Texte compatible avec la police standard des PDF (latin) : les autres caractères sont remplacés. */
const latin = (s: string) => s.normalize('NFC').replace(/[’‘]/g, "'").replace(/[“”«»]/g, '"').replace(/[^\x20-\x7E -ÿ]/g, '?');

async function watermark(original: Buffer, label: { name: string; email: string; order: string; title: string }) {
  const { PDFDocument, StandardFonts, rgb, degrees } = await import('pdf-lib');
  const pdf = await PDFDocument.load(original, { ignoreEncryption: true, updateMetadata: false });
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const footer = latin(`Exemplaire personnel de ${label.name} - ${label.email} - ${label.order} - Reproduction et partage interdits`);
  const diag = latin(`${label.name} - ${label.email}`);
  for (const page of pdf.getPages()) {
    const { width, height } = page.getSize();
    const size = Math.max(6, Math.min(8, width / 80));
    const w = font.widthOfTextAtSize(footer, size);
    page.drawText(footer, { x: Math.max(8, (width - w) / 2), y: 10, size, font, color: rgb(0.45, 0.45, 0.5), opacity: 0.85 });
    const big = Math.max(14, Math.min(28, width / 22));
    const dw = font.widthOfTextAtSize(diag, big);
    page.drawText(diag, { x: width / 2 - (dw / 2) * 0.7, y: height / 2 - (dw / 2) * 0.7, size: big, font, color: rgb(0.39, 0.16, 0.78), opacity: 0.07, rotate: degrees(45) });
  }
  pdf.setAuthor(latin(`OPALIS - licence ${label.name}`));
  pdf.setSubject(latin(`Exemplaire personnel ${label.order} - ${label.email}`));
  pdf.setKeywords([latin(label.email), latin(label.order)]);
  return Buffer.from(await pdf.save({ useObjectStreams: true }));
}

/** Copie filigranée de l'acheteur (créée au premier accès, puis réutilisée). Renvoie null pour servir l'original. */
export async function personalCopy(user: { id: string; name: string; email: string }, product: Product, original: ResolvedFile, ent: Entitlement | null): Promise<ResolvedFile | null> {
  if (!ent || !product.file_path || !isPdf(original, product)) return null;
  const sourceKey = sha256(product.file_path).slice(0, 16);
  // Copie déjà prête pour ce fichier ?
  if (ent.watermarked_path) {
    const [path, key] = ent.watermarked_path.split('#');
    if (key === sourceKey) { const f = await resolveProductFile(path); if (f) return { ...f, mime: 'application/pdf' }; }
  }
  const bytes = await readResolvedFile(original);
  if (bytes.length > MAX_WATERMARK_BYTES) return null;
  const order = ent.order_id ? (await store().get('orders', ent.order_id))?.number ?? 'achat OPALIS' : 'accès OPALIS';
  let marked: Buffer;
  try { marked = await watermark(bytes, { name: user.name, email: user.email, order, title: product.title }); }
  catch (e) { console.error('[protection] filigrane impossible', (e as Error).message); return null; }
  const stored = await storeGeneratedFile(`copies/${user.id}/${product.id}.pdf`, marked, 'application/pdf').catch(() => null);
  if (stored) await store().update('entitlements', { eq: { id: ent.id } }, { watermarked_path: `${stored}#${sourceKey}` });
  return { kind: 'buffer', data: marked, mime: 'application/pdf' };
}

/** Compte un téléchargement hors ligne ; refuse au-delà de la limite. */
export async function registerDownload(ent: Entitlement) {
  const limit = await downloadLimit();
  const used = ent.downloads ?? 0;
  if (limit > 0 && used >= limit) return { ok: false as const, limit, used };
  const done = await store().update('entitlements', { eq: { id: ent.id, downloads: used } }, { downloads: used + 1 });
  if (!done.length) { const fresh = await store().get('entitlements', ent.id); if (limit > 0 && (fresh?.downloads ?? 0) >= limit) return { ok: false as const, limit, used: fresh?.downloads ?? used }; }
  return { ok: true as const, limit, used: used + 1 };
}
