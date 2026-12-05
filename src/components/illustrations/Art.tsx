/* Illustrations originales — chaque état et chaque catégorie possède son visuel. */
import clsx from 'clsx';

const V = '#6428C8', D = '#351269', L = '#F4F0FC', K = '#111111', S = '#D6C6F4', M = '#8F62DB';

export function CategoryArt({ kind, className = '' }: { kind: string; className?: string }) {
  return (
    <svg viewBox="0 0 240 160" className={className} aria-hidden>
      <rect width="240" height="160" fill={L} />
      <circle cx="200" cy="20" r="60" fill={S} opacity=".6" />
      {kind === 'ebook' && (<g>
        <path d="M50 120 L120 104 L190 120 L190 44 L120 28 L50 44Z" fill="#fff" stroke={K} strokeWidth="2" />
        <path d="M120 28 V104" stroke={K} strokeWidth="2" />
        {[0, 1, 2, 3].map((i) => <path key={i} d={`M64 ${56 + i * 12} L106 ${47 + i * 12}`} stroke={i === 0 ? V : '#A1A1A8'} strokeWidth={i === 0 ? 4 : 2} />)}
        {[0, 1, 2].map((i) => <path key={i} d={`M134 ${47 + i * 12} L176 ${56 + i * 12}`} stroke="#A1A1A8" strokeWidth="2" />)}
        <rect x="140" y="86" width="30" height="16" rx="3" fill={V} transform="rotate(12 155 94)" />
      </g>)}
      {kind === 'course' && (<g>
        <rect x="40" y="30" width="160" height="96" rx="8" fill={D} />
        <rect x="40" y="30" width="160" height="96" rx="8" fill="none" stroke={K} strokeWidth="2" />
        <circle cx="120" cy="74" r="20" fill="#fff" /><path d="M114 64 L130 74 L114 84Z" fill={K} />
        <rect x="56" y="110" width="128" height="4" rx="2" fill="#ffffff40" /><rect x="56" y="110" width="58" height="4" rx="2" fill="#fff" />
        <rect x="96" y="130" width="48" height="6" rx="3" fill={K} />
      </g>)}
      {kind === 'document' && (<g>
        <rect x="88" y="22" width="84" height="108" rx="4" fill={S} stroke={K} strokeWidth="2" transform="rotate(8 130 76)" />
        <rect x="70" y="26" width="84" height="108" rx="4" fill="#fff" stroke={K} strokeWidth="2" />
        {[0, 1, 2, 3, 4].map((i) => <rect key={i} x="82" y={44 + i * 14} width={i === 0 ? 40 : 60} height={i === 0 ? 6 : 3} rx="1.5" fill={i === 0 ? V : '#A1A1A8'} />)}
        <circle cx="150" cy="118" r="16" fill={V} /><path d="M143 118 l5 5 l9 -10" stroke="#fff" strokeWidth="3" fill="none" />
      </g>)}
      {kind === 'service' && (<g>
        <circle cx="120" cy="80" r="46" fill="#fff" stroke={K} strokeWidth="2" />
        <circle cx="120" cy="80" r="30" fill="none" stroke={S} strokeWidth="10" />
        <path d="M120 80 L146 54" stroke={V} strokeWidth="5" strokeLinecap="round" />
        <circle cx="120" cy="80" r="6" fill={K} />
        {[0, 90, 180, 270].map((a) => <rect key={a} x="117" y="30" width="6" height="10" fill={K} transform={`rotate(${a} 120 80)`} />)}
      </g>)}
    </svg>
  );
}

export function EmptyArt({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 140" className={className} aria-hidden>
      <ellipse cx="100" cy="124" rx="70" ry="8" fill={L} />
      <rect x="50" y="40" width="100" height="74" rx="8" fill="#fff" stroke={K} strokeWidth="2" />
      <path d="M50 62 H150" stroke={K} strokeWidth="2" />
      <circle cx="62" cy="51" r="3" fill={V} /><circle cx="72" cy="51" r="3" fill={S} />
      <rect x="66" y="76" width="44" height="5" rx="2.5" fill={S} /><rect x="66" y="88" width="68" height="5" rx="2.5" fill={L} />
      <circle cx="148" cy="38" r="16" fill={V} /><path d="M142 38 h12 M148 32 v12" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function SuccessArt({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 160" className={className} aria-hidden>
      <circle cx="100" cy="80" r="70" fill={L} />
      <circle cx="100" cy="80" r="50" fill={S} opacity=".7" />
      <circle cx="100" cy="80" r="34" fill={V} />
      <path d="M84 80 l11 11 l22 -24" stroke="#fff" strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {[[30, 30], [170, 40], [160, 130], [36, 120]].map(([x, y], i) => <rect key={i} x={x} y={y} width="8" height="8" fill={i % 2 ? K : M} transform={`rotate(${i * 30} ${x + 4} ${y + 4})`} />)}
    </svg>
  );
}

export function ErrorArt({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 160" className={className} aria-hidden>
      <circle cx="100" cy="80" r="70" fill={L} />
      <path d="M100 30 L150 118 H50Z" fill="#fff" stroke={K} strokeWidth="2.5" strokeLinejoin="round" />
      <rect x="96" y="62" width="8" height="30" rx="4" fill={V} /><circle cx="100" cy="104" r="5" fill={V} />
      <path d="M30 136 H170" stroke={S} strokeWidth="2" strokeDasharray="4 6" />
    </svg>
  );
}

export function LockArt({ unlocked = false, className = '' }: { unlocked?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 160 160" className={className} aria-hidden>
      <circle cx="80" cy="80" r="74" fill={L} />
      <path d={unlocked ? 'M56 70 V52 a24 24 0 0 1 46 -9' : 'M56 70 V52 a24 24 0 0 1 48 0 V70'} stroke={K} strokeWidth="8" fill="none" strokeLinecap="round" className="transition-all duration-500" />
      <rect x="42" y="68" width="76" height="58" rx="10" fill={unlocked ? V : D} className="transition-colors duration-500" />
      <circle cx="80" cy="93" r="8" fill="#fff" /><rect x="77" y="96" width="6" height="14" rx="3" fill="#fff" />
    </svg>
  );
}

export function NotFoundArt({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 160" className={className} aria-hidden>
      <text x="0" y="130" fontSize="150" fontWeight="700" letterSpacing="-8" fill={D} fontFamily="var(--font-geist-sans)">4</text>
      <circle cx="160" cy="80" r="52" fill="none" stroke={K} strokeWidth="14" /><circle cx="184" cy="56" r="16" fill={V} />
      <text x="222" y="130" fontSize="150" fontWeight="700" letterSpacing="-8" fill={D} fontFamily="var(--font-geist-sans)">4</text>
    </svg>
  );
}

/* Icônes « valeurs » de la section Pourquoi nous choisir */
export function ValueGlyph({ n, className = '' }: { n: number; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={clsx('h-14 w-14', className)} aria-hidden>
      <rect width="64" height="64" rx="14" fill={L} />
      {n === 0 && <g><path d="M32 14 L48 20 V32 C48 42 41 48 32 51 C23 48 16 42 16 32 V20Z" fill={V} /><path d="M25 32 l5 5 l9 -10" stroke="#fff" strokeWidth="3.5" fill="none" strokeLinecap="round" /></g>}
      {n === 1 && <g><circle cx="32" cy="30" r="13" fill="none" stroke={K} strokeWidth="3" /><path d="M26 41 L23 52 L32 47 L41 52 L38 41" fill={V} /><circle cx="32" cy="30" r="5" fill={V} /></g>}
      {n === 2 && <g><rect x="15" y="18" width="34" height="28" rx="5" fill="#fff" stroke={K} strokeWidth="3" /><path d="M22 32 H42" stroke={V} strokeWidth="4" strokeLinecap="round" /><circle cx="47" cy="44" r="7" fill={V} /></g>}
      {n === 3 && <g><circle cx="32" cy="32" r="17" fill="none" stroke={K} strokeWidth="3" /><path d="M15 32 H49 M32 15 C24 24 24 40 32 49 C40 40 40 24 32 15" stroke={K} strokeWidth="2.5" fill="none" /><circle cx="44" cy="20" r="6" fill={V} /></g>}
    </svg>
  );
}
