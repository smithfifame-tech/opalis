'use client';
import { useEffect } from 'react';

/* ?ref=CODE → mémorisé 30 jours et compté une fois par session (programme d'affiliation). */
export function AffiliateTracker() {
  useEffect(() => {
    const ref = new URLSearchParams(window.location.search).get('ref');
    if (!ref || !/^[A-Za-z0-9_-]{3,30}$/.test(ref)) return;
    try {
      localStorage.setItem('opalis.ref', JSON.stringify({ code: ref.toUpperCase(), exp: Date.now() + 30 * 86400_000 }));
      if (sessionStorage.getItem('opalis.ref.counted') !== ref) {
        sessionStorage.setItem('opalis.ref.counted', ref);
        fetch('/api/affiliate/click', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: ref }) }).catch(() => {});
      }
    } catch { /* stockage indisponible */ }
  }, []);
  return null;
}

export function readAffiliate(): string | null {
  try {
    const v = JSON.parse(localStorage.getItem('opalis.ref') || 'null');
    return v && v.exp > Date.now() ? v.code : null;
  } catch { return null; }
}
