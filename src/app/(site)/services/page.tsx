import type { Metadata } from 'next';
import { PAGE_BG } from '@/lib/photos';
import Link from 'next/link';
import { ArrowRight, BadgeCheck, CalendarCheck, FileSignature, MessagesSquare, PackageCheck, Rocket } from 'lucide-react';
import { Breadcrumb, Price, SectionHeading } from '@/components/ui/Basics';
import { Accordion } from '@/components/ui/Interactive';
import { BuyNowButton } from '@/components/cart/CartButtons';
import { cartPayload } from '@/components/product/ProductCard';
import { ServiceRequestForm } from '@/components/forms/Forms';
import { CategoryArt } from '@/components/illustrations/Art';
import { getFaqs, productsWhere } from '@/lib/catalog';
import { PHOTOS } from '@/lib/photos';

export const metadata: Metadata = { title: 'Services', description: 'Prestations sur mesure : sites web, identité visuelle, stratégie marketing.' };
export const dynamic = 'force-dynamic';

export default async function ServicesPage({ searchParams }: { searchParams: Promise<{ service?: string }> }) {
  const sp = await searchParams;
  const [services, faqs] = await Promise.all([productsWhere({ type: 'service' }, 20, 'price'), getFaqs('services')]);
  return (
    <>
      <section className="relative isolate overflow-hidden bg-violet-soft">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={PAGE_BG.services} alt="" aria-hidden className="absolute inset-0 -z-20 h-full w-full object-cover" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-white via-white/92 to-white/60" />
        <div className="container grid gap-12 py-14 md:py-20 lg:grid-cols-[1.1fr_1fr] lg:items-center">
          <div>
            <Breadcrumb items={[{ label: 'Accueil', href: '/' }, { label: 'Services' }]} />
            <h1 className="mt-6 text-display-lg">Des experts à vos côtés, du devis à la livraison.</h1>
            <p className="mt-5 max-w-xl text-lg text-neutral-600">Prestations au périmètre clair et au prix affiché. Un interlocuteur dédié, un planning tenu, des livrables professionnels.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#offres" className="btn-primary btn-lg">Voir les offres <ArrowRight size={18} /></a>
              <a href="#demande" className="btn-outline btn-lg">Demander un devis</a>
            </div>
          </div>
          <div className="relative">
            <div className="duotone aspect-[4/3] rounded-xl"><img src={PHOTOS.team2.src} alt={PHOTOS.team2.alt} /></div>
            <div className="absolute -bottom-6 left-6 flex items-center gap-3 rounded-lg border border-neutral-200 bg-white p-4 shadow-lift">
              <CalendarCheck className="text-violet" /><div><p className="text-sm font-semibold">Délais respectés</p><p className="text-xs text-neutral-500">96 % des projets livrés à temps</p></div>
            </div>
          </div>
        </div>
      </section>

      <section id="offres" className="section scroll-mt-24">
        <div className="container">
          <SectionHeading eyebrow="Tarification" title="Nos prestations" intro="Tarifs de départ indicatifs, ajustés au besoin dans un devis détaillé." />
          <div className="grid gap-5 lg:grid-cols-3">
            {services.map((s, i) => (
              <article key={s.id} className={`flex flex-col overflow-hidden rounded-xl border ${i === 1 ? 'border-violet bg-violet-deep text-white shadow-glow' : 'border-neutral-200 bg-white shadow-soft'}`}>
                <CategoryArt kind="service" className={`h-36 w-full object-cover ${i === 1 ? 'opacity-90' : ''}`} />
                <div className="flex flex-1 flex-col p-7">
                  <div className="flex items-center justify-between"><span className={i === 1 ? 'badge bg-white/15 text-white' : 'badge-violet'}>{s.delivery_days} jours ouvrés</span>{i === 1 && <span className="badge bg-white text-ink">Le plus demandé</span>}</div>
                  <h3 className={`mt-5 text-2xl font-semibold ${i === 1 ? 'text-white' : ''}`}>{s.title}</h3>
                  <p className={`mt-2 ${i === 1 ? 'text-white/70' : 'text-neutral-600'}`}>{s.subtitle}</p>
                  <p className={`mt-6 text-sm ${i === 1 ? 'text-violet-200' : 'text-neutral-500'}`}>À partir de</p>
                  <div className={i === 1 ? '[&_span]:!text-white' : ''}><Price value={s.finalPrice} size="lg" /></div>
                  <ul className="mt-6 space-y-2.5 text-sm">{[...s.features, ...s.includes].map((f) => <li key={f} className="flex gap-2.5"><BadgeCheck size={17} className={i === 1 ? 'text-violet-200' : 'text-violet'} />{f}</li>)}</ul>
                  <div className="mt-auto grid grid-cols-2 gap-2 pt-8">
                    <Link href={`/services?service=${s.id}#demande`} className={i === 1 ? 'btn border border-white/40 text-white hover:bg-white hover:text-ink' : 'btn-outline'}>Devis</Link>
                    <BuyNowButton product={cartPayload(s)} label="Commander" className={i === 1 ? '!bg-white !text-ink hover:!bg-violet-50' : ''} />
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section bg-ink text-white">
        <div className="container">
          <p className="eyebrow text-violet-300"><span className="h-px w-6 bg-violet-300" />Processus</p>
          <h2 className="mt-4 text-display-lg text-white">Comment se déroule une commande</h2>
          <ol className="mt-14 grid gap-px overflow-hidden rounded-xl bg-white/10 md:grid-cols-5">
            {[[MessagesSquare, 'Demande', 'Vous décrivez votre besoin ou commandez directement.'], [FileSignature, 'Devis', 'Un devis détaillé sous 24 h ouvrées.'], [CalendarCheck, 'Cadrage', 'Atelier de lancement et planning.'], [Rocket, 'Réalisation', 'Points d’étape et cycles de retouches.'], [PackageCheck, 'Livraison', 'Livrables, fichiers sources et support.']].map(([I, t, d], i) => {
              const Icon = I as typeof Rocket;
              return (
                <li key={t as string} className="bg-ink p-7">
                  <span className="font-mono text-sm text-violet-300">Étape {i + 1}</span>
                  <Icon className="mt-6 text-white" size={26} />
                  <p className="mt-4 text-lg font-semibold text-white">{t as string}</p>
                  <p className="mt-2 text-sm text-white/60">{d as string}</p>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      <section className="section">
        <div className="container grid gap-14 lg:grid-cols-[1fr_1.2fr]">
          <div>
            <SectionHeading eyebrow="FAQ" title="Questions fréquentes" />
            <Accordion items={faqs.map((f) => ({ q: f.question, a: f.answer }))} />
          </div>
          <div id="demande" className="scroll-mt-24 rounded-xl border border-neutral-200 p-6 shadow-soft md:p-10">
            <h2 className="text-2xl font-semibold">Formulaire de demande</h2>
            <p className="mt-2 text-neutral-600">Décrivez votre projet : nous revenons vers vous avec un devis gratuit.</p>
            <div className="mt-8"><ServiceRequestForm services={services.map((s) => ({ id: s.id, title: s.title }))} defaultService={sp.service} /></div>
          </div>
        </div>
      </section>
    </>
  );
}
