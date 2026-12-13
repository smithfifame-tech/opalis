import type { Metadata } from 'next';
import { PageHero } from '@/components/ui/PageHero';
import { PAGE_BG } from '@/lib/photos';
import Link from 'next/link';
import { ArrowRight, BadgeCheck } from 'lucide-react';
import { Breadcrumb, SectionHeading } from '@/components/ui/Basics';
import { ValueGlyph } from '@/components/illustrations/Art';
import { Reveal } from '@/components/ui/Reveal';
import { PHOTOS } from '@/lib/photos';

export const metadata: Metadata = { title: 'À propos', description: 'La mission, la vision et les valeurs d’OPALIS.' };

export default function AboutPage() {
  return (
    <>
      <PageHero image={PAGE_BG.apropos} title="À propos d’OPALIS" crumbs={[{ label: 'Accueil', href: '/' }, { label: 'À propos' }]}
        intro="La plateforme qui aide les créateurs et entrepreneurs africains à vendre, se faire connaître et encaisser en ligne." />
      <section className="container pb-16 pt-10 md:pb-24">
        <div className="mt-10 grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:items-end">
          <h1 className="text-display-xl">Le savoir utile,<br /><span className="text-violet">accessible</span> à tous ceux qui entreprennent.</h1>
          <p className="text-lg leading-relaxed text-neutral-600">OPALIS réunit des ebooks, des formations, des documents et des prestations conçus par des praticiens, pour celles et ceux qui veulent apprendre vite et appliquer tout de suite.</p>
        </div>
        <div className="mt-14 grid gap-4 md:grid-cols-[2fr_1fr]">
          <div className="duotone aspect-[16/9] rounded-xl"><img src={PHOTOS.team3.src} alt={PHOTOS.team3.alt} /></div>
          <div className="grid gap-4">
            <div className="duotone rounded-xl"><img src={PHOTOS.desk.src} alt={PHOTOS.desk.alt} /></div>
            <div className="rounded-xl bg-violet-deep p-6 text-white"><p className="text-4xl font-semibold tracking-tight tabular">12 400+</p><p className="mt-1 text-white/70">apprenants accompagnés depuis le lancement</p></div>
          </div>
        </div>
      </section>

      <section className="section bg-violet-50/60">
        <div className="container grid gap-12 md:grid-cols-2">
          {[['Mission', 'Rendre les compétences qui créent de la valeur accessibles, dans un format clair, abordable et immédiatement applicable — avec un paiement adapté aux usages locaux.'],
            ['Vision', 'Devenir la référence francophone du savoir pratique : une plateforme où chaque achat fait gagner du temps et ouvre une opportunité concrète.']].map(([t, d]) => (
            <Reveal key={t}><p className="eyebrow"><span className="h-px w-6 bg-violet" />{t}</p><p className="mt-5 text-2xl font-medium leading-snug text-violet-deep md:text-3xl">{d}</p></Reveal>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="container">
          <SectionHeading eyebrow="Valeurs" title="Ce qui guide chaque décision" />
          <div className="grid gap-px overflow-hidden rounded-xl border border-neutral-200 bg-neutral-200 sm:grid-cols-2 lg:grid-cols-4">
            {[['Exigence', 'Chaque contenu est relu, testé et mis à jour.'], ['Transparence', 'Prix affichés, conditions claires, aucun frais caché.'], ['Simplicité', 'Un parcours d’achat court et une expérience fluide.'], ['Ouverture', 'Des contenus pensés pour tous les écrans et toutes les connexions.']].map(([t, d], i) => (
              <div key={t} className="bg-white p-8"><ValueGlyph n={i} /><h3 className="mt-6 text-xl font-semibold">{t}</h3><p className="mt-2 text-neutral-600">{d}</p></div>
            ))}
          </div>
        </div>
      </section>

      <section className="section border-t hairline">
        <div className="container grid gap-12 lg:grid-cols-2 lg:items-center">
          <div>
            <SectionHeading eyebrow="Engagement qualité" title="Nos garanties" />
            <ul className="space-y-4">
              {['Paiements vérifiés auprès de la passerelle avant toute livraison', 'Contenus protégés, servis uniquement aux clients autorisés', 'Mises à jour des produits incluses sans frais', 'Support humain sous 24 h ouvrées', 'Données personnelles minimisées et jamais revendues'].map((g) => (
                <li key={g} className="flex gap-3 text-lg"><BadgeCheck className="mt-0.5 shrink-0 text-violet" />{g}</li>
              ))}
            </ul>
            <Link href="/boutique" className="btn-primary btn-lg mt-10">Découvrir le catalogue <ArrowRight size={18} /></Link>
          </div>
          <div className="duotone aspect-[4/3] rounded-xl"><img src={PHOTOS.desk2.src} alt={PHOTOS.desk2.alt} loading="lazy" /></div>
        </div>
        <p className="container mt-16 text-xs text-neutral-400">Crédits photos : Unsplash — {Array.from(new Set(Object.values(PHOTOS).map((p) => p.credit))).join(', ')}.</p>
      </section>
    </>
  );
}
