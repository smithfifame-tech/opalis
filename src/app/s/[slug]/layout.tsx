import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SiteHeader } from '@/components/site/SiteChrome';
import { getSellerBySlug } from '@/lib/marketplace';
import { store } from '@/lib/store';
import { autoBannerSrc, shopBannerSrc, shopLogoSrc } from '@/lib/media';
import { siteTheme, sitePath } from '@/lib/sites';
import { siteUrl } from '@/lib/settings';
import { WhatsAppIcon } from '@/components/share/WhatsAppIcon';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const s = await getSellerBySlug((await params).slug);
  if (s?.status !== 'approved') return { title: 'Site introuvable' };
  const { site } = siteTheme(s);
  const banner = shopBannerSrc(s);
  const description = (site.tagline || s.bio).slice(0, 160);
  return {
    title: { default: `${s.shop_name}${site.tagline ? ` — ${site.tagline}` : ''}`, template: `%s · ${s.shop_name}` },
    description,
    openGraph: { title: s.shop_name, description, images: [{ url: banner ? `${siteUrl()}${banner}` : autoBannerSrc(s) }] },
    alternates: { canonical: `${siteUrl()}${sitePath(s.slug)}` },
  };
}

export default async function SellerSiteLayout({ children, params }: { children: React.ReactNode; params: Promise<{ slug: string }> }) {
  const seller = await getSellerBySlug((await params).slug);
  if (!seller || seller.status !== 'approved') notFound();
  const t = siteTheme(seller);
  const base = sitePath(seller.slug);
  const { rows } = await store().list('products', { eq: { seller_id: seller.id, status: 'published' }, limit: 500 });
  const dark = t.theme === 'dark';
  const contactHref = `/compte/messages/nouveau?vendeur=${encodeURIComponent(seller.slug)}`;
  const year = new Date().getFullYear();
  const wa = (t.site.whatsapp || seller.whatsapp || '').replace(/\D/g, '') || null;
  return (
    <div className={`min-h-screen ${dark ? 'bg-[#0d0d12] text-white' : 'bg-white text-ink'}`}
      style={{ ['--brand' as string]: t.color, ['--on-brand' as string]: t.onColor, fontFamily: t.fontFamily }}>
      {t.site.announcement && <div className="bg-[var(--brand)] px-4 py-2 text-center text-sm font-medium text-[var(--on-brand)]">{t.site.announcement}</div>}
      <SiteHeader base={base} name={seller.shop_name} logo={shopLogoSrc(seller)} productIds={rows.map((p) => p.id)} contactHref={contactHref} dark={dark} />
      <main id="contenu">{children}</main>
      {wa && (
        <a href={`https://wa.me/${wa}?text=${encodeURIComponent(`Bonjour ${seller.shop_name}, je viens de votre site.`)}`} target="_blank" rel="noopener noreferrer" aria-label={`Écrire à ${seller.shop_name} sur WhatsApp`}
          className="fixed bottom-5 right-5 z-40 grid h-14 w-14 place-items-center rounded-full bg-[#25D366] text-white shadow-[0_12px_30px_-8px_rgba(37,211,102,.7)] transition hover:scale-105">
          <WhatsAppIcon size={28} />
        </a>
      )}
      <footer className={`mt-16 border-t ${dark ? 'border-white/10' : 'border-neutral-200'}`}>
        <div className="container flex flex-col gap-6 py-10 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="font-semibold">{seller.shop_name}</p>
            <p className="mt-1 text-sm opacity-60">Paiement Mobile Money sécurisé · accès immédiat après paiement</p>
            <div className="mt-3 flex flex-wrap gap-3 text-sm">
              {t.site.whatsapp && <a href={`https://wa.me/${t.site.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" className="underline opacity-80 hover:opacity-100">WhatsApp</a>}
              {seller.facebook_page_url && <a href={seller.facebook_page_url} target="_blank" rel="noopener noreferrer" className="underline opacity-80 hover:opacity-100">Facebook</a>}
              {t.site.instagram && <a href={`https://instagram.com/${t.site.instagram}`} target="_blank" rel="noopener noreferrer" className="underline opacity-80 hover:opacity-100">Instagram</a>}
              {t.site.tiktok && <a href={`https://www.tiktok.com/@${t.site.tiktok}`} target="_blank" rel="noopener noreferrer" className="underline opacity-80 hover:opacity-100">TikTok</a>}
              {t.site.email && <a href={`mailto:${t.site.email}`} className="underline opacity-80 hover:opacity-100">{t.site.email}</a>}
              <Link href={contactHref} className="underline opacity-80 hover:opacity-100">Écrire au vendeur</Link>
            </div>
          </div>
          <div className="text-sm opacity-60 md:text-right">
            <p>© {year} {seller.shop_name}</p>
            <p className="mt-1">Site gratuit propulsé par <Link href="/" className="font-medium underline">OPALIS</Link> · <Link href="/devenir-vendeur" className="underline">Créer le vôtre</Link></p>
          </div>
        </div>
      </footer>
    </div>
  );
}
