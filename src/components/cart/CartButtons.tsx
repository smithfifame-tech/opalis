'use client';
import { Check, ShoppingBag, Zap } from 'lucide-react';
import { useRouter } from 'next/navigation';
import clsx from 'clsx';
import { useCart, type CartItem } from './CartProvider';
import { useToast } from '../ui/Toast';

type P = Omit<CartItem, 'quantity'>;

export function AddToCartButton({ product, className = '', compact = false, label = 'Ajouter au panier' }: { product: P; className?: string; compact?: boolean; label?: string }) {
  const { add, has, setOpen } = useCart();
  const toast = useToast();
  const inCart = has(product.productId) && product.type !== 'service';
  return (
    <button type="button" className={clsx(compact ? 'btn-primary btn-sm' : 'btn-outline', className)}
      onClick={(e) => {
        e.preventDefault(); e.stopPropagation();
        if (inCart) { setOpen(true); return; }
        add(product);
        toast({ kind: 'success', title: 'Ajouté au panier', description: product.title });
      }}>
      {inCart ? <Check size={16} /> : <ShoppingBag size={16} />}
      {inCart ? 'Dans le panier' : label}
    </button>
  );
}

export function BuyNowButton({ product, className = '', label = 'Acheter maintenant' }: { product: P; className?: string; label?: string }) {
  const { add, has } = useCart();
  const router = useRouter();
  return (
    <button type="button" className={clsx('btn-primary', className)}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); if (!has(product.productId)) add(product); router.push('/checkout'); }}>
      <Zap size={16} /> {label}
    </button>
  );
}
