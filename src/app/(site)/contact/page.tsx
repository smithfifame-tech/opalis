import type { Metadata } from 'next';
import Link from 'next/link';
import { Clock, LifeBuoy, Mail, MapPin, Phone } from 'lucide-react';
import { Breadcrumb } from '@/components/ui/Basics';
import { Accordion } from '@/components/ui/Interactive';
import { ContactForm } from '@/components/forms/Forms';
import { getFaqs } from '@/lib/catalog';
import { getSettings } from '@/lib/settings';
import { getCurrentUser } from '@/lib/auth';

export const metadata: Metadata = { title: 'Contact', description: 'Contactez l’équipe OPALIS : support, partenariats, prestations.' };
export const dynamic = 'force-dynamic';

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ sujet?: string }> }) {
  const [s, faqs, user, sp] = await Promise.all([getSettings(), getFaqs(['contact', 'payment', 'general']), getCurrentUser(), searchParams]);
  return (
    <>
      <section className="border-b hairline bg-violet-soft">
        <div className="container py-12 md:py-16">
          <Breadcrumb items={[{ label: 'Accueil', href: '/' }, { label: 'Contact' }]} />
          <h1 className="mt-6 text-display-lg">Parlons de votre besoin.</h1>
          <p className="mt-4 max-w-xl text-lg text-neutral-600">Une question sur un produit, un accès, un paiement ou une prestation ? Notre équipe vous répond sous 24 h ouvrées.</p>
        </div>
      </section>
      <section className="container grid gap-12 py-14 lg:grid-cols-[1fr_1.4fr]">
        <div className="space-y-4">
          {[
            [Mail, 'E-mail professionnel', s.contact_email, `mailto:${s.contact_email}`],
            [Phone, 'Téléphone / WhatsApp', s.contact_phone, `tel:${s.contact_phone.replace(/\s/g, '')}`],
            [MapPin, 'Adresse', s.address, null],
            [Clock, 'Horaires', 'Lundi – vendredi, 8 h – 18 h (GMT+1)', null],
          ].map(([I, t, v, href]) => {
            const Icon = I as typeof Mail;
            return (
              <div key={t as string} className="card flex items-start gap-4 p-5">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-md bg-violet-50 text-violet"><Icon size={19} /></span>
                <div><p className="text-sm text-neutral-500">{t as string}</p>{href ? <a href={href as string} className="font-semibold hover:text-violet">{v as string}</a> : <p className="font-semibold">{v as string}</p>}</div>
              </div>
            );
          })}
          <div id="support" className="scroll-mt-24 rounded-xl bg-ink p-6 text-white">
            <LifeBuoy className="text-violet-300" />
            <p className="mt-4 text-lg font-semibold">Support client</p>
            <p className="mt-1 text-sm text-white/65">Problème d’accès ou de paiement ? Ouvrez un ticket depuis votre espace : vous suivez la réponse et l’historique.</p>
            <Link href="/compte/support" className="btn-white btn-sm mt-5">Ouvrir un ticket</Link>
          </div>
        </div>
        <div className="card p-6 md:p-10">
          <h2 className="text-2xl font-semibold">Formulaire de contact</h2>
          <p className="mt-2 text-neutral-600">Tous les champs sont obligatoires.</p>
          <div className="mt-8"><ContactForm defaultSubject={sp.sujet} defaults={user ? { name: user.name, email: user.email } : undefined} /></div>
        </div>
      </section>
      <section className="section border-t hairline">
        <div className="container max-w-3xl">
          <h2 className="text-display-md">Questions fréquentes</h2>
          <div className="mt-8"><Accordion items={faqs.map((f) => ({ q: f.question, a: f.answer }))} /></div>
        </div>
      </section>
    </>
  );
}
