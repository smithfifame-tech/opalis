'use client';
import { useRouter } from 'next/navigation';
import { Check, Copy, RefreshCw } from 'lucide-react';
import { useEffect, useState, useRef } from 'react';
import { useCart } from '@/components/cart/CartProvider';
import { Spinner } from '@/components/ui/Basics';

export function ClearCart() {
  const { clear, ready } = useCart();
  const done = useRef(false);
  useEffect(() => {
    if (!ready || done.current) return;
    done.current = true; clear();
    try { sessionStorage.removeItem('opalis.coupon'); } catch { /* ignore */ }
  }, [ready, clear]);
  return null;
}

export function AutoRefresh() {
  const router = useRouter();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (n > 40) return;
    const t = setTimeout(() => { router.refresh(); setN((x) => x + 1); }, 4000);
    return () => clearTimeout(t);
  }, [n, router]);
  return <p className="mt-6 inline-flex items-center gap-2 text-sm text-violet"><Spinner /> {n > 40 ? 'Toujours en attente. Rechargez la page plus tard.' : 'Vérification automatique…'}</p>;
}

export function CopyCode({ code }: { code: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button onClick={() => { navigator.clipboard?.writeText(code); setOk(true); setTimeout(() => setOk(false), 1600); }}
      className="inline-flex items-center gap-3 rounded-md border border-dashed border-violet bg-violet-50 px-4 py-2.5 font-mono text-[15px] tracking-[0.12em] text-violet-deep hover:bg-violet-100" aria-label={`Copier le code ${code}`}>
      {code}{ok ? <Check size={15} /> : <Copy size={15} />}
    </button>
  );
}

export function RetryPayment({ order, token, label = 'Réessayer le paiement' }: { order: string; token: string; label?: string }) {
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  return (
    <div className="flex flex-col items-center">
      <button className="btn-primary" disabled={loading} onClick={async () => {
        setLoading(true); setErr('');
        const r = await fetch('/api/payment/retry', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ order, token }) }).catch(() => null);
        const d = await r?.json().catch(() => ({}));
        if (r?.ok && d.redirectUrl) window.location.href = d.redirectUrl; else { setErr(d?.error || 'Réessayez dans un instant.'); setLoading(false); }
      }}>{loading ? <Spinner /> : <RefreshCw size={16} />} {label}</button>
      {err && <p className="field-error">{err}</p>}
    </div>
  );
}
