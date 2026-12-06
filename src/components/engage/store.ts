'use client';
import { useCallback, useEffect, useState } from 'react';

/* Petites listes gardées dans le navigateur : favoris et produits récemment consultés.
   Aucune donnée personnelle n'est envoyée au serveur. */
export interface SavedProduct { id: string; slug: string; title: string; type: string; price: number; coverVariant: number; coverImage?: string | null }

const EVT = 'opl-lists';
function read(key: string): SavedProduct[] { try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch { return []; } }
function write(key: string, v: SavedProduct[]) { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* ignore */ } window.dispatchEvent(new Event(EVT)); }

export function useSavedList(key: 'opl_favs' | 'opl_recent') {
  const [items, setItems] = useState<SavedProduct[]>([]);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const sync = () => setItems(read(key));
    sync(); setReady(true);
    window.addEventListener(EVT, sync); window.addEventListener('storage', sync);
    return () => { window.removeEventListener(EVT, sync); window.removeEventListener('storage', sync); };
  }, [key]);
  const toggle = useCallback((p: SavedProduct) => {
    const cur = read(key); const has = cur.some((x) => x.id === p.id);
    write(key, has ? cur.filter((x) => x.id !== p.id) : [p, ...cur].slice(0, 60));
    return !has;
  }, [key]);
  const remove = useCallback((id: string) => write(key, read(key).filter((x) => x.id !== id)), [key]);
  const push = useCallback((p: SavedProduct) => write(key, [p, ...read(key).filter((x) => x.id !== p.id)].slice(0, 12)), [key]);
  const clear = useCallback(() => write(key, []), [key]);
  return { items, ready, toggle, remove, push, clear, has: (id: string) => items.some((x) => x.id === id) };
}
