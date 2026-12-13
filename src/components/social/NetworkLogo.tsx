import { networkInfo, networkLogoSrc, type NetworkKey } from '@/lib/social';

/** Logo officiel d'un réseau social sur sa couleur de marque. */
export function NetworkLogo({ network, size = 44, rounded = 'rounded-xl', className = '' }: { network: NetworkKey | string; size?: number; rounded?: string; className?: string }) {
  const n = networkInfo(network);
  if (!n) return null;
  const glyph = Math.round(size * 0.52);
  return (
    <span className={`inline-grid shrink-0 place-items-center ${rounded} ${className}`} style={{ width: size, height: size, background: n.bg }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={networkLogoSrc(n.key)} alt={n.name} width={glyph} height={glyph} loading="lazy" decoding="async"
        style={{ width: glyph, height: glyph, filter: n.glyph === 'white' ? 'brightness(0) invert(1)' : 'none' }} />
    </span>
  );
}
