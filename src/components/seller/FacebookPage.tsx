import { facebookEmbedSrc } from '@/lib/facebook';

/** Logo « f » dessiné en SVG (sans dépendre d'une icône de marque). */
export function FacebookGlyph({ size = 16, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden fill="currentColor">
      <path d="M13.5 21.9v-7.4h2.5l.4-2.9h-2.9V9.8c0-.8.2-1.4 1.4-1.4h1.5V5.8c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8v2.1H8v2.9h2.5v7.4A10 10 0 1 1 13.5 21.9Z" />
    </svg>
  );
}

/** Fil public de la page Facebook du vendeur (plugin officiel, aucun identifiant requis). */
export function FacebookEmbed({ url, name, height = 560, smallHeader = false, tabs = true, className = '' }: {
  url: string; name?: string | null; height?: number; smallHeader?: boolean; tabs?: boolean; className?: string;
}) {
  return (
    <div className={`overflow-hidden rounded-xl border border-neutral-200 bg-white ${className}`}>
      <iframe
        title={`Page Facebook ${name ?? ''}`.trim()}
        src={facebookEmbedSrc(url, { height, smallHeader, tabs })}
        width="100%" height={height} loading="lazy"
        style={{ border: 'none', overflow: 'hidden', display: 'block' }}
        allow="encrypted-media; clipboard-write; picture-in-picture; web-share"
      />
    </div>
  );
}

export function FollowOnFacebook({ url, className = 'btn-outline btn-sm', label = 'Suivre sur Facebook' }: { url: string; className?: string; label?: string }) {
  return <a href={url} target="_blank" rel="noopener noreferrer" className={className}><FacebookGlyph size={15} />{label}</a>;
}
