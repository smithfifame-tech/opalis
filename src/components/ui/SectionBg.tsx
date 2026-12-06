/* Photo d'arrière-plan d'une section : noir et blanc, teintée violet, assez discrète pour garder le texte lisible.
   La section parente doit avoir `relative isolate overflow-hidden`. */
export function SectionBg({ src, tone = 'light', position = 'center' }: { src: string; tone?: 'light' | 'violet' | 'dark'; position?: string }) {
  return (
    <div aria-hidden className="section-bg pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" loading="lazy" decoding="async" className="h-full w-full scale-105 object-cover grayscale" style={{ objectPosition: position }} />
      {tone === 'light' && <div className="absolute inset-0 bg-gradient-to-b from-white/[0.93] via-white/[0.84] to-white/[0.93]" />}
      {tone === 'violet' && <div className="absolute inset-0 bg-gradient-to-b from-violet-50/[0.95] via-violet-50/[0.86] to-violet-50/[0.95]" />}
      {tone === 'dark' && <><div className="absolute inset-0 bg-violet-deep/[0.86] mix-blend-multiply" /><div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/40 to-ink/70" /></>}
      {tone !== 'dark' && <div className="absolute inset-0 bg-violet/[0.05] mix-blend-multiply" />}
    </div>
  );
}
