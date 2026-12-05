export function formatPrice(amount: number, currency = 'XOF') {
  if (currency === 'XOF' || currency === 'XAF') return `${new Intl.NumberFormat('fr-FR').format(Math.round(amount)).replace(/ | /g, ' ')} FCFA`;
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency }).format(amount);
}

export function formatDate(iso: string | null | undefined, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }) {
  if (!iso) return '—';
  return new Intl.DateTimeFormat('fr-FR', opts).format(new Date(iso));
}
export const formatDateTime = (iso: string | null | undefined) =>
  formatDate(iso, { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export function relativeTime(iso: string) {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return 'à l’instant';
  if (diff < 3600) return `il y a ${Math.floor(diff / 60)} min`;
  if (diff < 86400) return `il y a ${Math.floor(diff / 3600)} h`;
  if (diff < 86400 * 7) return `il y a ${Math.floor(diff / 86400)} j`;
  return formatDate(iso);
}

export const typeLabel: Record<string, string> = { ebook: 'Ebook', course: 'Formation', document: 'Document', service: 'Service' };
export const typeLabelPlural: Record<string, string> = { ebook: 'Ebooks', course: 'Formations', document: 'Documents', service: 'Services' };

export const orderStatusLabel: Record<string, string> = {
  pending_payment: 'En attente de paiement', paid: 'Payée', failed: 'Échouée', refunded: 'Remboursée', cancelled: 'Annulée',
};

export function slugify(s: string) {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('');
}
