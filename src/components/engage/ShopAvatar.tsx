import { BadgeCheck } from 'lucide-react';
import { shopLogoSrc } from '@/lib/media';

export function ShopAvatar({ seller, size = 48 }: { seller: { id: string; shop_name: string; logo?: string | null }; size?: number }) {
  const src = shopLogoSrc(seller);
  return src
    // eslint-disable-next-line @next/next/no-img-element
    ? <img src={src} alt="" width={size} height={size} className="shrink-0 rounded-full bg-violet-50 object-cover" style={{ width: size, height: size }} />
    : <span className="grid shrink-0 place-items-center rounded-full bg-violet font-semibold text-white" style={{ width: size, height: size, fontSize: size * 0.4 }}>{seller.shop_name.slice(0, 1).toUpperCase()}</span>;
}

export const CertifiedBadge = ({ className = '' }: { className?: string }) => (
  <span className={`inline-flex items-center gap-1 rounded-full bg-violet-50 px-2.5 py-1 text-xs font-medium text-violet-deep ${className}`}><BadgeCheck size={14} className="text-violet" />Vendeur certifié</span>
);
