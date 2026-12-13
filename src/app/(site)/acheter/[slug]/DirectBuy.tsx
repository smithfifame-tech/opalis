'use client';
import Link from 'next/link';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useCart, type CartItem } from '@/components/cart/CartProvider';
import { Spinner } from '@/components/ui/Basics';

type P = Omit<CartItem, 'quantity'>;

export function DirectBuy({ product, slug, title }: { product: P; slug: string; title: string }) {
  const { add, has } = useCart();
  const router = useRouter();
  useEffect(() => {
    // Laisse le suivi ambassadeur (?ref=) s'enregistrer, puis passe au paiement
    const t = setTimeout(() => { if (!has(product.productId)) add(product); router.replace('/checkout'); }, 150);
    return () => clearTimeout(t);
  }, [add, has, product, router]);
  return (
    <div className="container flex min-h-[50vh] flex-col items-center justify-center gap-4 py-20 text-center">
      <Spinner size={22} />
      <p className="text-lg font-medium">Préparation du paiement de « {title} »…</p>
      <Link href={`/produit/${slug}`} className="text-sm text-violet underline">Voir d’abord la fiche du produit</Link>
    </div>
  );
}
