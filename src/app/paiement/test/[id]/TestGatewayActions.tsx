'use client';
import { Check, X } from 'lucide-react';
import { useState } from 'react';
import { Spinner } from '@/components/ui/Basics';

export function TestGatewayActions({ id, token }: { id: string; token: string }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState('');
  async function go(outcome: 'success' | 'fail') {
    setBusy(outcome); setErr('');
    const r = await fetch(`/api/payment/test/${id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ outcome, token }) }).catch(() => null);
    const d = await r?.json().catch(() => ({}));
    if (r?.ok) window.location.href = d.redirect; else { setErr(d?.error || 'Erreur'); setBusy(null); }
  }
  return (
    <div className="mt-6 space-y-2">
      <button onClick={() => go('success')} disabled={!!busy} className="btn-primary btn-lg w-full">{busy === 'success' ? <Spinner /> : <Check size={18} />} Simuler un paiement réussi</button>
      <button onClick={() => go('fail')} disabled={!!busy} className="btn-outline btn-lg w-full">{busy === 'fail' ? <Spinner /> : <X size={18} />} Simuler un refus</button>
      {err && <p className="field-error text-center">{err}</p>}
    </div>
  );
}
