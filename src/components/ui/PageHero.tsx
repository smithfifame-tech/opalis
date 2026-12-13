import { Breadcrumb } from '@/components/ui/Basics';

/** En-tête de page avec photo en arrière-plan et dégradé sombre pour garantir la lisibilité. */
export function PageHero({ image, title, intro, crumbs, children, compact = false }: {
  image: string; title: React.ReactNode; intro?: React.ReactNode; crumbs?: { label: string; href?: string }[]; children?: React.ReactNode; compact?: boolean;
}) {
  return (
    <section className="relative isolate overflow-hidden bg-[#1E0A3C] text-white">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image} alt="" aria-hidden fetchPriority="high" className="absolute inset-0 -z-20 h-full w-full object-cover" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-[#1E0A3C] via-[#1E0A3C]/85 to-[#351269]/45" />
      <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-24 bg-gradient-to-t from-[#1E0A3C]/60 to-transparent" />
      <div className={`container ${compact ? 'py-10 md:py-14' : 'py-14 md:py-20'}`}>
        {crumbs && <div className="[&_a]:text-white/60 [&_a:hover]:text-white [&_span]:text-white/90 [&_svg]:text-white/40"><Breadcrumb items={crumbs} /></div>}
        <div className="mt-6 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <h1 className="font-display text-4xl font-semibold leading-[1.02] tracking-[-0.03em] text-white md:text-6xl">{title}</h1>
            {intro && <div className="mt-4 text-lg leading-relaxed text-white/75">{intro}</div>}
          </div>
          {children}
        </div>
      </div>
    </section>
  );
}
