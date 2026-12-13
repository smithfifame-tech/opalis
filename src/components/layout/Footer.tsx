import Link from 'next/link';
import { Mail, MapPin, Phone } from 'lucide-react';
import { Logo } from '../ui/Basics';
import type { StoreSettings } from '@/lib/types';

const COLS = [
  { title: 'Catalogue', links: [['Boutique', '/boutique'], ['Ebooks', '/boutique?type=ebook'], ['Formations', '/formations'], ['Documents', '/boutique?type=document']] },
  { title: 'Services', links: [['Nos prestations', '/services'], ['Demander un devis', '/services#demande'], ['Débloquer un produit', '/deblocage'], ['Espace client', '/compte']] },
  { title: 'Entreprise', links: [['À propos', '/a-propos'], ['Contact', '/contact'], ['Support', '/contact#support'], ['Devenir vendeur', '/devenir-vendeur'], ['Booster ma page', '/reseaux'], ['Affiliation', '/contact?sujet=Affiliation']] },
];

export function Footer({ settings }: { settings: StoreSettings }) {
  return (
    <footer className="relative overflow-hidden bg-ink text-white">
      <div aria-hidden className="pointer-events-none absolute -left-40 -top-40 h-96 w-96 rounded-full bg-violet/25 blur-3xl" />
      <div className="container py-16 md:py-20">
        <div className="grid gap-12 lg:grid-cols-[1.3fr_2fr]">
          <div>
            <Logo light />
            <p className="mt-5 max-w-sm text-[15px] leading-relaxed text-white/60">{settings.tagline} Ebooks, formations, documents et prestations pour apprendre et entreprendre.</p>
            <ul className="mt-8 space-y-3 text-sm text-white/70">
              <li className="flex items-center gap-3"><Mail size={16} className="text-violet-300" /><a href={`mailto:${settings.contact_email}`} className="hover:text-white">{settings.contact_email}</a></li>
              <li className="flex items-center gap-3"><Phone size={16} className="text-violet-300" />{settings.contact_phone}</li>
              <li className="flex items-center gap-3"><MapPin size={16} className="text-violet-300" />{settings.address}</li>
            </ul>
          </div>
          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3">
            {COLS.map((c) => (
              <div key={c.title}>
                <p className="text-sm font-semibold text-white">{c.title}</p>
                <ul className="mt-4 space-y-3">
                  {c.links.map(([l, h]) => <li key={h}><Link href={h} className="text-sm text-white/60 transition-colors hover:text-white">{l}</Link></li>)}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-16 flex flex-col gap-6 border-t border-white/10 pt-8 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/50">
            <span>© {new Date().getFullYear()} {settings.store_name}. Tous droits réservés.</span>
            <Link href="/legal/cgv" className="hover:text-white">Conditions générales</Link>
            <Link href="/legal/confidentialite" className="hover:text-white">Confidentialité</Link>
            <Link href="/legal/cookies" className="hover:text-white">Cookies</Link>
            <Link href="/legal/remboursement" className="hover:text-white">Remboursement</Link>
          </div>
          <div className="flex gap-2">
            {settings.socials.map((s) => (
              <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" className="rounded-full border border-white/15 px-3.5 py-1.5 text-xs text-white/70 transition-colors hover:border-violet-300 hover:text-white">{s.label}</a>
            ))}
          </div>
        </div>
      </div>
      <div aria-hidden className="footer-wordmark select-none">OPALIS</div>
    </footer>
  );
}
