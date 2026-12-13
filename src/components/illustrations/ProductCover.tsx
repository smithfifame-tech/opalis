import { autoCoverPhoto } from '@/lib/media';
/* Couvertures de produits générées en SVG — 16 compositions originales,
   strictement en violet / blanc / noir. Chaque produit a sa propre variante. */

const V = '#6428C8', D = '#351269', L = '#F4F0FC', K = '#111111', W = '#FFFFFF', M = '#8F62DB', S = '#D6C6F4';
type Theme = { bg: string; fg: string; accent: string; soft: string; text: string };
const THEMES: Theme[] = [
  { bg: D, fg: V, accent: W, soft: M, text: W },
  { bg: K, fg: V, accent: W, soft: '#2A2A2A', text: W },
  { bg: L, fg: V, accent: K, soft: S, text: D },
  { bg: W, fg: D, accent: V, soft: L, text: K },
];

function Pattern({ n, t }: { n: number; t: Theme }) {
  switch (n % 8) {
    case 0: return (<g>{[150, 115, 80, 45].map((r, i) => <circle key={r} cx="270" cy="120" r={r} fill={i % 2 ? t.bg : t.fg} />)}<circle cx="270" cy="120" r="14" fill={t.accent} /></g>);
    case 1: return (<g>{Array.from({ length: 8 }).map((_, i) => <rect key={i} x={-60 + i * 48} y="-20" width="22" height="300" fill={i % 3 === 0 ? t.accent : t.fg} opacity={i % 3 === 0 ? 0.9 : 0.85} transform="rotate(-28 150 150)" />)}</g>);
    case 2: return (<g>{Array.from({ length: 7 }).flatMap((_, r) => Array.from({ length: 7 }).map((__, c) => <circle key={`${r}${c}`} cx={40 + c * 38} cy={30 + r * 30} r={(r + c) % 4 === 0 ? 9 : 4} fill={(r + c) % 4 === 0 ? t.fg : t.soft} />))}</g>);
    case 3: return (<g><rect x="150" y="0" width="150" height="150" fill={t.fg} /><circle cx="150" cy="150" r="100" fill={t.soft} /><path d="M150 50 A100 100 0 0 1 250 150 L150 150Z" fill={t.accent} /></g>);
    case 4: return (<g>{[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M-10 ${60 + i * 26} Q 75 ${20 + i * 26} 150 ${60 + i * 26} T 310 ${60 + i * 26}`} stroke={i === 2 ? t.accent : t.fg} strokeWidth={i === 2 ? 5 : 10} fill="none" />)}</g>);
    case 5: return (<g><rect x="40" y="30" width="220" height="190" rx="110" fill={t.fg} /><rect x="85" y="75" width="130" height="100" rx="50" fill={t.bg} /><rect x="125" y="110" width="50" height="30" rx="15" fill={t.accent} /></g>);
    case 6: return (<g>{Array.from({ length: 5 }).map((_, i) => <rect key={i} x={40 + i * 22} y={30 + i * 22} width={220 - i * 44} height={180 - i * 22} fill="none" stroke={i === 4 ? t.accent : t.fg} strokeWidth="8" />)}</g>);
    default: return (<g><polygon points="150,10 290,230 10,230" fill={t.fg} /><polygon points="150,80 230,210 70,210" fill={t.soft} /><circle cx="150" cy="170" r="18" fill={t.accent} /></g>);
  }
}

const label: Record<string, string> = { ebook: 'Ebook', course: 'Formation', document: 'Document', service: 'Service' };
const UPPER: Record<string, string> = { ebook: 'EBOOK', course: 'FORMATION', document: 'DOCUMENT', service: 'SERVICE' };

export function ProductCover({ title, type, className = '', image }: { variant: number; title: string; type: string; className?: string; image?: string | null }) {
  // eslint-disable-next-line @next/next/no-img-element
  if (image) return <img src={image} alt={`Couverture : ${title}`} loading="lazy" decoding="async" className={`aspect-[3/4] bg-violet-50 object-cover ${className}`} />;
  // Pas de couverture fournie : vraie photo choisie d'après le sujet, avec le titre composé par-dessus
  return (
    <span role="img" aria-label={`Couverture : ${title}`} style={{ containerType: 'inline-size' }}
      className={`relative isolate block aspect-[3/4] overflow-hidden bg-[#1E0A3C] ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={autoCoverPhoto(title, type)} alt="" loading="lazy" decoding="async" className="absolute inset-0 -z-20 h-full w-full object-cover" />
      <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-[#1E0A3C] via-[#1E0A3C]/55 to-[#1E0A3C]/5" />
      <span className="cover-text absolute left-[7%] top-[6%] rounded-full bg-white/90 px-[0.6em] py-[0.25em] text-[clamp(5px,4.2cqw,12px)] font-semibold tracking-wide text-[#351269]">{label[type] ?? 'OPALIS'}</span>
      <span className="cover-text absolute inset-x-[7%] bottom-[7%] block">
        <span className="block h-[3px] w-[14%] bg-violet-300" />
        <span className="font-display mt-[0.4em] line-clamp-3 block text-[clamp(7px,10.5cqw,30px)] font-semibold leading-[1.05] tracking-[-0.02em] text-white">{title}</span>
      </span>
    </span>
  );
}

/** Ancienne couverture graphique (sans photo), conservée pour les rendus hors ligne. */
export function ProductCoverGraphic({ variant, title, type, className = '' }: { variant: number; title: string; type: string; className?: string }) {
  const t = THEMES[(variant + Math.floor(variant / 8)) % THEMES.length];
  const words = title.split(' ');
  const lines: string[] = [];
  for (const w of words) { const last = lines[lines.length - 1]; if (last && (last + ' ' + w).length <= 14) lines[lines.length - 1] = last + ' ' + w; else lines.push(w); }
  return (
    <svg viewBox="0 0 300 400" className={className} role="img" aria-label={`Couverture : ${title}`} preserveAspectRatio="xMidYMid slice">
      <rect width="300" height="400" fill={t.bg} />
      <Pattern n={variant} t={t} />
      <rect x="0" y="250" width="300" height="150" fill={t.bg} opacity="0.94" />
      <text x="24" y="40" fontSize="11" letterSpacing="2.5" fontWeight="600" fill={t.text} opacity="0.8" fontFamily="var(--font-geist-sans), sans-serif">OPALIS · {UPPER[type] ?? ''}</text>
      {lines.slice(0, 3).map((l, i) => (
        <text key={i} x="24" y={292 + i * 30} fontSize="26" fontWeight="700" letterSpacing="-0.8" fill={t.text} fontFamily="var(--font-geist-sans), sans-serif">{l}</text>
      ))}
      <rect x="24" y="372" width="28" height="3" fill={t.fg === D && t.bg === W ? V : t.accent === K ? V : t.accent} />
    </svg>
  );
}
