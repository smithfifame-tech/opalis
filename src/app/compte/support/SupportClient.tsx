'use client';
import { useRouter } from 'next/navigation';
import { Plus, Send } from 'lucide-react';
import { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Spinner } from '@/components/ui/Basics';
import { useToast } from '@/components/ui/Toast';

async function post(body: Record<string, unknown>) {
  const r = await fetch('/api/forms', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
  const d = await r?.json().catch(() => ({}));
  if (!r?.ok) throw new Error(d?.error || 'Envoi impossible.');
  return d;
}

export function NewTicket() {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const router = useRouter(); const toast = useToast();
  return (
    <>
      <button onClick={() => setOpen(true)} className="btn-primary btn-sm"><Plus size={15} />Nouveau ticket</button>
      <Modal open={open} onClose={() => setOpen(false)} title="Nouvelle demande de support">
        <form className="space-y-4" onSubmit={async (e) => {
          e.preventDefault(); setBusy(true); setErr('');
          const fd = Object.fromEntries(new FormData(e.currentTarget));
          try { const d = await post({ kind: 'ticket', ...fd }); toast({ kind: 'success', title: 'Ticket créé' }); setOpen(false); router.push(`/compte/support?ticket=${d.id}`); router.refresh(); }
          catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
        }}>
          <div><label className="field-label" htmlFor="subject">Objet</label><input id="subject" name="subject" required minLength={3} className="input" placeholder="Ex. Accès à ma formation" /></div>
          <div><label className="field-label" htmlFor="priority">Priorité</label><select id="priority" name="priority" className="input"><option value="normal">Normale</option><option value="high">Urgente (paiement, accès bloqué)</option></select></div>
          <div><label className="field-label" htmlFor="message">Message</label><textarea id="message" name="message" required minLength={10} className="input" rows={5} placeholder="Décrivez le problème, avec la référence de commande si possible." /></div>
          {err && <p className="field-error">{err}</p>}
          <button className="btn-primary w-full" disabled={busy}>{busy ? <Spinner /> : 'Envoyer'}</button>
        </form>
      </Modal>
    </>
  );
}

export function ReplyTicket({ ticketId }: { ticketId: string }) {
  const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false);
  const router = useRouter(); const toast = useToast();
  return (
    <form className="flex gap-2" onSubmit={async (e) => {
      e.preventDefault(); if (msg.trim().length < 10) { toast({ kind: 'error', title: 'Message trop court', description: '10 caractères minimum.' }); return; }
      setBusy(true);
      try { await post({ kind: 'ticket_reply', ticketId, message: msg }); setMsg(''); router.refresh(); } catch (x) { toast({ kind: 'error', title: (x as Error).message }); } finally { setBusy(false); }
    }}>
      <textarea value={msg} onChange={(e) => setMsg(e.target.value)} rows={2} className="input min-h-0 flex-1" placeholder="Votre réponse…" aria-label="Votre réponse" />
      <button className="btn-primary self-end" disabled={busy} aria-label="Envoyer">{busy ? <Spinner /> : <Send size={16} />}</button>
    </form>
  );
}
