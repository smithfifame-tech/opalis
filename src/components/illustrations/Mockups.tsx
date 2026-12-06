import { ProductCover } from './ProductCover';
import clsx from 'clsx';

/* Mockups réalistes : livre en volume, smartphone, lecteur vidéo. */

export function BookMockup({ variant, title, type = 'ebook', className = '', tilt = true, image }: { variant: number; title: string; type?: string; className?: string; tilt?: boolean; image?: string | null }) {
  return (
    <div className={clsx('relative [perspective:1400px]', className)}>
      <div className={clsx('relative aspect-[3/4] transition-transform duration-700 [transform-style:preserve-3d]', tilt && '[transform:rotateY(-22deg)_rotateX(4deg)] hover:[transform:rotateY(-8deg)_rotateX(2deg)]')}>
        <div className="absolute inset-0 overflow-hidden rounded-r-md rounded-l-[3px] shadow-[18px_24px_40px_-12px_rgba(17,17,17,.45)]">
          <ProductCover variant={variant} title={title} type={type} image={image} className="h-full w-full" />
          <div className="absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/35 via-white/10 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/0 to-white/15" />
        </div>
        <div className="absolute inset-y-[3px] -right-[10px] w-[10px] rounded-r-sm bg-[repeating-linear-gradient(180deg,#fff_0,#fff_2px,#E6E6E8_3px)] [transform:rotateY(70deg)] origin-left" />
      </div>
    </div>
  );
}

export function PhoneMockup({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={clsx('relative w-[230px] rounded-[38px] bg-ink p-[9px] shadow-[0_40px_80px_-30px_rgba(53,18,105,.55)]', className)}>
      <div className="absolute left-1/2 top-[14px] z-10 h-[18px] w-[72px] -translate-x-1/2 rounded-full bg-ink" />
      <div className="relative overflow-hidden rounded-[30px] bg-white aspect-[9/19.2]">{children}</div>
    </div>
  );
}

export function PhoneLibraryScreen() {
  const rows = [{ v: 0, t: 'Le Système Freelance', p: 38 }, { v: 6, t: 'Maîtriser Figma', p: 46 }, { v: 1, t: 'Marketing Digital', p: 100 }];
  return (
    <div className="flex h-full flex-col bg-white px-4 pt-10 text-ink">
      <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-violet">Bibliothèque</p>
      <p className="mt-1 text-[17px] font-semibold text-violet-deep">Bonjour Aïcha</p>
      <div className="mt-4 rounded-xl bg-violet-deep p-3 text-white">
        <p className="text-[9px] uppercase tracking-widest text-violet-200">Reprendre</p>
        <p className="mt-1 text-[12px] font-semibold">Maîtriser Figma — Leçon 8</p>
        <div className="mt-2 h-1 rounded-full bg-white/20"><div className="h-1 w-[46%] rounded-full bg-white" /></div>
      </div>
      <div className="mt-4 space-y-3">
        {rows.map((r) => (
          <div key={r.t} className="flex items-center gap-3">
            <div className="h-12 w-9 shrink-0 overflow-hidden rounded-[3px] shadow-soft"><ProductCover variant={r.v} title={r.t} type="ebook" className="h-full w-full" /></div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[11px] font-semibold">{r.t}</p>
              <div className="mt-1.5 h-1 rounded-full bg-violet-50"><div className="h-1 rounded-full bg-violet" style={{ width: `${r.p}%` }} /></div>
            </div>
            <span className="text-[10px] text-neutral-500 tabular">{r.p}%</span>
          </div>
        ))}
      </div>
      <div className="mt-auto mb-3 flex justify-around border-t hairline pt-3 text-[9px] text-neutral-500">
        <span className="font-semibold text-violet">Accueil</span><span>Formations</span><span>Commandes</span><span>Profil</span>
      </div>
    </div>
  );
}

export function VideoMockup({ title, variant = 6, className = '', image }: { title: string; variant?: number; className?: string; image?: string | null }) {
  return (
    <div className={clsx('overflow-hidden rounded-xl border border-white/10 bg-ink shadow-[0_40px_80px_-30px_rgba(17,17,17,.6)]', className)}>
      <div className="flex items-center gap-1.5 border-b border-white/10 px-4 py-3">
        <span className="h-2.5 w-2.5 rounded-full bg-white/20" /><span className="h-2.5 w-2.5 rounded-full bg-white/20" /><span className="h-2.5 w-2.5 rounded-full bg-violet" />
        <span className="ml-3 truncate text-xs text-white/60">{title}</span>
      </div>
      <div className="grid grid-cols-[1fr_auto]">
        <div className="relative aspect-video bg-violet-radial">
          {image ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image} alt="" className="absolute inset-0 h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/20 to-transparent" />
              <div className="absolute left-6 bottom-12 max-w-[75%] text-xl font-semibold text-white md:text-2xl">{title}</div>
            </>
          ) : (
            <>
              <div className="absolute inset-0 grid-lines opacity-40" />
              <div className="absolute left-6 top-6 text-[11px] uppercase tracking-[0.2em] text-violet-200">Module 2 · Leçon 4</div>
              <div className="absolute left-6 bottom-12 max-w-[70%] text-xl font-semibold text-white md:text-2xl">Composants & variantes</div>
            </>
          )}
          <div className="absolute inset-0 grid place-items-center">
            <span className="grid h-16 w-16 place-items-center rounded-full bg-white/95 shadow-glow"><svg width="22" height="22" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="#111" /></svg></span>
          </div>
          <div className="absolute inset-x-6 bottom-5 h-1 rounded-full bg-white/20"><div className="h-1 w-[46%] rounded-full bg-white" /></div>
        </div>
        <div className="hidden w-48 border-l border-white/10 p-3 sm:block">
          {['Introduction', 'Les fondamentaux', 'Composants', 'Auto layout', 'Prototypage'].map((c, i) => (
            <div key={c} className={clsx('mb-1 flex items-center gap-2 rounded-md px-2 py-2 text-[11px]', i === 2 ? 'bg-white/10 text-white' : 'text-white/50')}>
              <span className={clsx('h-1.5 w-1.5 rounded-full', i < 2 ? 'bg-violet-300' : i === 2 ? 'bg-white' : 'bg-white/20')} />{c}
            </div>
          ))}
          <div className="mt-3 overflow-hidden rounded-md"><ProductCover variant={variant} title={title} type="course" image={image} className="h-20 w-full" /></div>
        </div>
      </div>
    </div>
  );
}
