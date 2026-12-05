'use client';
import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';

/* Fine barre violette en haut de l'écran pendant le changement de page. */
function Bar() {
  const pathname = usePathname();
  const search = useSearchParams();
  const [state, setState] = useState<'idle' | 'loading' | 'done'>('idle');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement).closest('a');
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname && url.search === location.search) return;
      clearTimeout(timer.current);
      setState('loading');
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);

  useEffect(() => {
    setState((s) => (s === 'loading' ? 'done' : s));
    timer.current = setTimeout(() => setState('idle'), 450);
    return () => clearTimeout(timer.current);
  }, [pathname, search]);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[120] h-[3px] overflow-hidden">
      <div className="h-full origin-left bg-violet shadow-[0_0_10px_rgba(100,40,200,.7)]"
        style={{
          transform: state === 'loading' ? 'scaleX(.8)' : state === 'done' ? 'scaleX(1)' : 'scaleX(0)',
          opacity: state === 'idle' ? 0 : 1,
          transition: state === 'loading' ? 'transform 8s cubic-bezier(.1,.6,.2,1), opacity .2s' : state === 'done' ? 'transform .25s ease-out, opacity .3s .2s' : 'opacity .2s',
        }} />
    </div>
  );
}

export function RouteProgress() {
  return <Suspense fallback={null}><Bar /></Suspense>;
}
