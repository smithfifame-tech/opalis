import Link from 'next/link';
import { Crown, ExternalLink, Eye, Lock, Palette, Sparkles } from 'lucide-react';
import { AdminTitle } from '@/components/admin/AdminShell';
import { ActionForm, Submit } from '@/components/account/ActionForm';
import { CopyField } from '@/components/admin/SaspayForm';
import { SiteDesigner } from '@/components/seller/ProTools';
import { requireSeller } from '@/lib/marketplace';
import { store } from '@/lib/store';
import { SITE_COLORS, siteTheme, sitePath } from '@/lib/sites';
import { FREE_TEMPLATES, PRO_TEMPLATES, WRITING_STYLES, type SiteTemplate } from '@/lib/site-templates';
import { siteFontVars } from '@/lib/site-fonts';
import { TemplateThumb } from '@/components/site/TemplateThumb';
import { isPro } from '@/lib/pro';
import { siteUrl } from '@/lib/settings';
import { saveSiteAction } from '../site-actions';

export const metadata = { title: 'Mon site' };
export const dynamic = 'force-dynamic';

export default async function SellerSitePage() {
  const { seller } = await requireSeller();
  const t = siteTheme(seller);
  const s = t.site;
  const pro = isPro(seller);
  const url = `${siteUrl()}${sitePath(seller.slug)}`;
  const { rows: products } = await store().list('products', { eq: { seller_id: seller.id, status: 'published' }, order: { column: 'title', ascending: true } });
  const custom = t.own.color && !SITE_COLORS.some((c) => c.hex.toLowerCase() === t.color.toLowerCase());
  const heroTitle = s.hero_title || seller.shop_name;
  const option = (tpl: SiteTemplate) => {
    const locked = tpl.tier === 'pro' && !pro;
    return (
      <li key={tpl.id} className="relative">
        <label className={`group block ${locked ? 'cursor-default' : 'cursor-pointer'}`}>
          <input type="radio" name="template" value={tpl.id} defaultChecked={t.tpl.id === tpl.id} disabled={locked} className="peer sr-only" />
          <span className="block overflow-hidden rounded-xl border border-neutral-200 ring-2 ring-transparent ring-offset-2 transition peer-checked:border-violet peer-checked:ring-violet peer-focus-visible:ring-violet group-hover:shadow-lift">
            <TemplateThumb t={tpl} name={seller.shop_name} title={heroTitle} />
          </span>
          <span className="mt-2 flex items-center gap-2 text-sm font-semibold">{tpl.name}{tpl.tier === 'pro' && <span className="badge-violet !py-0 text-[11px]">Pro</span>}<span className="ml-auto hidden text-xs font-medium text-violet group-has-[:checked]:inline">Sélectionné</span></span>
          <span className="mt-0.5 block text-xs leading-snug text-neutral-500">{tpl.pitch}</span>
          {locked && <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-ink/85 px-2 py-1 text-[11px] font-medium text-white"><Lock size={11} />Offre Pro</span>}
        </label>
        <Link href={`${sitePath(seller.slug)}?modele=${tpl.id}`} target="_blank" className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-violet hover:underline"><Eye size={13} />Aperçu avec mes produits</Link>
      </li>
    );
  };

  return (
    <div className="p-4 md:p-8">
      <AdminTitle title="Mon site" intro="Votre site de vente gratuit : choisissez un modèle, puis réglez son nom, ses couleurs et ses textes. Les changements sont en ligne dès l’enregistrement."
        action={<Link href={sitePath(seller.slug)} target="_blank" className="btn-violet btn-sm"><ExternalLink size={14} />Voir mon site</Link>} />

      <div className="mb-6 grid gap-6 xl:grid-cols-[1fr_1fr]">
        <section className="card p-6">
          <p className="text-sm font-medium">Adresse de votre site</p>
          <p className="mb-3 text-xs text-neutral-500">Partagez-la sur WhatsApp, Facebook et dans votre bio Instagram ou TikTok.</p>
          <CopyField value={url} />
          <p className="mt-4 text-sm text-neutral-600">Logo et photo de couverture : <Link href="/vendeur/boutique" className="font-medium text-violet underline">Ma boutique</Link>. Réseaux sociaux : <Link href="/vendeur/reseaux" className="font-medium text-violet underline">Mes réseaux sociaux</Link>.</p>
        </section>
        <section className={`card p-6 ${pro ? '' : 'bg-violet-50/40'}`}>
          <p className="flex items-center gap-2 font-semibold"><Sparkles size={17} className="text-violet" />Créer mon site avec l’IA {pro ? '' : <span className="badge-violet">Pro</span>}</p>
          {pro ? <SiteDesigner />
            : <p className="mt-2 text-sm text-neutral-600">Décrivez votre activité en une phrase : l’assistant IA écrit vos textes, choisit vos couleurs et met votre site en forme. <Link href="/vendeur/pro" className="font-medium text-violet underline">Découvrir l’offre Pro</Link></p>}
        </section>
      </div>

      <ActionForm action={saveSiteAction} className="grid gap-6 xl:grid-cols-[1.2fr_1fr]">
        <section id="modeles" className={`card scroll-mt-20 p-6 md:p-8 xl:col-span-2 ${siteFontVars}`}>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">Modèle du site</h2>
              <p className="mt-1 max-w-2xl text-sm text-neutral-600">Le modèle donne la mise en page, les polices et l’ambiance. Vous gardez la main : couleur, fond, style d’écriture, textes, logo et bannière se règlent plus bas. Ouvrez « Aperçu » pour voir un modèle avec vos produits avant de l’enregistrer.</p>
            </div>
            <p className="text-sm text-neutral-500">Modèle actuel : <strong className="text-ink">{t.tpl.name}</strong></p>
          </div>
          <h3 className="mt-6 text-sm font-semibold">Inclus gratuitement ({FREE_TEMPLATES.length})</h3>
          <ul className="mt-3 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{FREE_TEMPLATES.map(option)}</ul>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
            <h3 className="flex items-center gap-2 text-sm font-semibold"><Crown size={16} className="text-violet" />Modèles Pro ({PRO_TEMPLATES.length})</h3>
            {!pro && <Link href="/vendeur/pro" className="btn-violet btn-sm">Débloquer les {FREE_TEMPLATES.length + PRO_TEMPLATES.length} modèles avec Pro</Link>}
          </div>
          <ul className="mt-3 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{PRO_TEMPLATES.map(option)}</ul>
          <div className="mt-6 flex justify-end"><Submit className="btn-violet" pendingLabel="Mise en ligne…">Appliquer ce modèle</Submit></div>
        </section>

        <section className="card space-y-5 p-6 md:p-8">
          <h2 className="text-lg font-semibold">Textes</h2>
          <div><label htmlFor="shop_name" className="field-label">Nom du site</label><input id="shop_name" name="shop_name" defaultValue={seller.shop_name} required minLength={3} maxLength={60} className="input" /></div>
          <div><label htmlFor="hero_title" className="field-label">Titre d’accueil</label><input id="hero_title" name="hero_title" defaultValue={s.hero_title ?? ''} maxLength={80} placeholder={seller.shop_name} className="input" /></div>
          <div><label htmlFor="tagline" className="field-label">Slogan</label><input id="tagline" name="tagline" defaultValue={s.tagline ?? ''} maxLength={120} placeholder="Ex. Des formations simples pour lancer votre activité" className="input" /></div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div><label htmlFor="cta_label" className="field-label">Texte du bouton principal</label><input id="cta_label" name="cta_label" defaultValue={s.cta_label ?? ''} maxLength={30} placeholder="Voir les produits" className="input" /></div>
            <div><label htmlFor="announcement" className="field-label">Bandeau d’annonce</label><input id="announcement" name="announcement" defaultValue={s.announcement ?? ''} maxLength={140} placeholder="Ex. -20 % cette semaine" className="input" /></div>
          </div>
          <div><label htmlFor="about" className="field-label">À propos</label><textarea id="about" name="about" rows={6} defaultValue={s.about ?? ''} maxLength={3000} placeholder={seller.bio} className="input h-auto py-3" /></div>
          <div><label htmlFor="featured_product_id" className="field-label">Produit vedette</label>
            <select id="featured_product_id" name="featured_product_id" defaultValue={s.featured_product_id ?? ''} className="input"><option value="">Aucun</option>{products.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="show_reviews" defaultChecked={s.show_reviews !== false} className="h-4 w-4 accent-violet" />Afficher les avis clients sur mon site</label>
        </section>

        <div className="space-y-6">
          <section className="card space-y-5 p-6 md:p-8">
            <h2 className="flex items-center gap-2 text-lg font-semibold"><Palette size={18} className="text-violet" />Apparence</h2>
            <fieldset>
              <legend className="field-label">Couleur principale</legend>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
                <label className="cursor-pointer text-center text-[11px] text-neutral-600">
                  <input type="radio" name="color" value="modele" defaultChecked={!t.own.color} className="peer sr-only" />
                  <span className="mx-auto grid h-10 w-10 place-items-center rounded-full border-2 border-dashed border-neutral-300 text-[10px] font-semibold ring-2 ring-transparent ring-offset-2 transition peer-checked:ring-ink" style={{ color: t.tpl.color }}>Aa</span>
                  <span className="mt-1 block">Du modèle</span>
                </label>
                {SITE_COLORS.map((c) => (
                  <label key={c.hex} className="cursor-pointer text-center text-[11px] text-neutral-600">
                    <input type="radio" name="color" value={c.hex} defaultChecked={t.own.color && !custom && c.hex.toLowerCase() === t.color.toLowerCase()} className="peer sr-only" />
                    <span className="mx-auto block h-10 w-10 rounded-full ring-2 ring-transparent ring-offset-2 transition peer-checked:ring-ink peer-focus-visible:ring-violet" style={{ background: c.hex }} />
                    <span className="mt-1 block">{c.name}</span>
                  </label>
                ))}
                <label className="cursor-pointer text-center text-[11px] text-neutral-600">
                  <input type="radio" name="color" value="custom" defaultChecked={custom} className="peer sr-only" />
                  <span className="mx-auto block h-10 w-10 rounded-full bg-[conic-gradient(red,yellow,lime,cyan,blue,magenta,red)] ring-2 ring-transparent ring-offset-2 transition peer-checked:ring-ink" />
                  <span className="mt-1 block">Autre</span>
                </label>
              </div>
              <div className="mt-3 flex items-center gap-3 text-sm"><label htmlFor="color_custom" className="text-neutral-600">Couleur personnalisée :</label><input id="color_custom" name="color_custom" type="color" defaultValue={t.color} className="h-9 w-14 cursor-pointer rounded border border-neutral-200" /><span className="text-xs text-neutral-500">(cochez « Autre »)</span></div>
            </fieldset>
            <div className="grid gap-5 sm:grid-cols-2">
              <div><label htmlFor="theme" className="field-label">Fond</label><select id="theme" name="theme" defaultValue={t.own.theme ? t.theme : 'modele'} className="input"><option value="modele">Celui du modèle ({t.tpl.mode === 'dark' ? 'sombre' : 'clair'})</option><option value="light">Clair</option><option value="dark">Sombre</option></select></div>
              <div><label htmlFor="font" className="field-label">Style d’écriture</label><select id="font" name="font" defaultValue={t.own.font ? s.font : 'modele'} className="input"><option value="modele">Celui du modèle</option>{Object.entries(WRITING_STYLES).map(([k, w]) => <option key={k} value={k}>{w.label}</option>)}</select></div>
            </div>
          </section>

          <section className="card space-y-5 p-6 md:p-8">
            <h2 className="text-lg font-semibold">Contact et réseaux</h2>
            <div><label htmlFor="whatsapp" className="field-label">WhatsApp</label><input id="whatsapp" name="whatsapp" type="tel" defaultValue={s.whatsapp ?? ''} placeholder="+229 01 97 00 00 00" className="input" /></div>
            <div className="grid gap-5 sm:grid-cols-2">
              <div><label htmlFor="instagram" className="field-label">Instagram</label><input id="instagram" name="instagram" defaultValue={s.instagram ?? ''} placeholder="@maboutique" className="input" /></div>
              <div><label htmlFor="tiktok" className="field-label">TikTok</label><input id="tiktok" name="tiktok" defaultValue={s.tiktok ?? ''} placeholder="@maboutique" className="input" /></div>
            </div>
            <div><label htmlFor="email" className="field-label">E-mail public</label><input id="email" name="email" type="email" defaultValue={s.email ?? ''} placeholder="contact@…" className="input" /></div>
            <p className="text-xs text-neutral-500">Vos clients peuvent aussi vous écrire directement sur le site (Messages clients).</p>
          </section>

          <div className="flex justify-end"><Submit className="btn-violet btn-lg" pendingLabel="Mise en ligne…">Enregistrer et publier</Submit></div>
        </div>
      </ActionForm>
    </div>
  );
}
