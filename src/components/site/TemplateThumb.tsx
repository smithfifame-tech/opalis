import type { CSSProperties } from 'react';
import type { SiteTemplate } from '@/lib/site-templates';
import { templateStyle } from '@/lib/sites';

/* Miniature fidèle d'un modèle : mêmes couleurs, polices, arrondis et mise en page que le vrai site. */

const Line = ({ w, o = 0.25, h = 3 }: { w: string; o?: number; h?: number }) => <span className="block rounded-full bg-[var(--ink)]" style={{ width: w, height: h, opacity: o }} />;

function Head({ v, name }: { v: SiteTemplate['header']; name: string }) {
  const logo = <span className="h-2.5 w-2.5 shrink-0 rounded-[min(var(--radius),999px)] bg-[var(--brand)]" />;
  const label = <span className="tpl-title truncate text-[8px] !leading-none">{name}</span>;
  const cart = <span className="ml-auto h-2.5 w-6 shrink-0 rounded-[var(--btn-radius)] bg-[var(--brand)]" />;
  if (v === 'float') return <div className="mx-2 mt-1.5 flex h-4 items-center gap-1 rounded-full border border-[var(--line)] bg-[var(--surface)] px-1.5">{logo}{label}{cart}</div>;
  if (v === 'center') return <div className="grid h-5 grid-cols-[1fr_auto_1fr] items-center border-b border-[var(--line)] px-2"><span /><span className="flex items-center gap-1">{logo}{label}</span>{cart}</div>;
  if (v === 'line') return <div className="flex h-5 items-center gap-1 border-b-2 border-[var(--ink)] px-2">{logo}{label}<span className="ml-auto flex gap-1"><Line w="10px" /><Line w="10px" /></span><span className="h-2.5 w-6 rounded-[var(--btn-radius)] bg-[var(--brand)]" /></div>;
  return <div className="flex h-5 items-center gap-1 border-b border-[var(--line)] bg-[var(--surface)] px-2">{logo}{label}<span className="ml-2 flex gap-1"><Line w="9px" /><Line w="9px" /></span>{cart}</div>;
}

function Hero({ t, title }: { t: SiteTemplate; title: string }) {
  const h = <span className="tpl-title line-clamp-2 block text-[15px]">{title}</span>;
  const btn = <span className="mt-1.5 block h-2.5 w-10 rounded-[var(--btn-radius)] bg-[var(--brand)]" />;
  const photo = 'bg-[linear-gradient(135deg,color-mix(in_srgb,var(--brand)_55%,#2b2b2b),color-mix(in_srgb,var(--brand)_20%,#d9d2c5))]';
  const deco = t.deco === 'none' ? null : <span aria-hidden className={`tpl-deco tpl-deco-${t.deco} !z-0`} />;
  switch (t.hero) {
    case 'banner': return <div className={`relative flex h-[52%] flex-col justify-end p-2.5 text-white ${photo}`}><span className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" /><div className="relative">{h}{btn}</div></div>;
    case 'split': return <div className="relative isolate grid h-[52%] grid-cols-2 items-center gap-2 p-2.5">{deco}<div className="relative">{h}<span className="mt-1 block"><Line w="80%" /></span>{btn}</div><div className={`relative h-full rounded-[var(--radius)] ${photo}`} /></div>;
    case 'covers': return <div className="grid h-[52%] grid-cols-2 items-center gap-2 p-2.5"><div>{h}{btn}</div><div className="relative h-full">{[-9, 0, 9].map((r, i) => <span key={r} className="absolute top-1 h-[85%] w-[38%] rounded-[2px] shadow-md" style={{ left: `${8 + i * 24}%`, transform: `rotate(${r}deg)`, zIndex: i === 1 ? 2 : 1, background: `color-mix(in srgb, var(--brand) ${40 + i * 20}%, #111)` }} />)}</div></div>;
    case 'centered': return <div className="relative isolate flex h-[52%] flex-col items-center justify-center p-2.5 text-center">{deco}<div className="relative flex flex-col items-center">{h}{btn}</div></div>;
    case 'editorial': return <div className="h-[52%] px-2.5 pt-1.5"><div className="border-y border-[var(--line)] py-0.5"><Line w="30%" h={2} /></div><span className="tpl-title mt-1 block truncate text-[17px]">{title}</span><div className="mt-1 grid grid-cols-[1fr_1.4fr] gap-1.5 border-t border-[var(--line)] pt-1.5"><div><Line w="90%" /><span className="mt-1 block"><Line w="70%" /></span></div><div className={`h-7 rounded-[var(--radius)] ${photo}`} /></div></div>;
    case 'minimal': return <div className="flex h-[52%] items-end gap-2 p-2.5"><span className="tpl-title line-clamp-2 block flex-1 text-[17px]">{title}</span><div className="w-[35%] pb-1"><Line w="100%" /><span className="mt-1 block h-[2px] w-1/2 bg-[var(--brand)]" /></div></div>;
    case 'poster': return <div className="h-[52%] p-1.5"><div className="relative flex h-full items-center gap-2 overflow-hidden rounded-[var(--radius)] bg-[var(--brand)] p-2 text-[var(--on-brand)]"><div className="flex-1">{h}<span className="mt-1.5 block h-2.5 w-10 rounded-[var(--btn-radius)] bg-[var(--on-brand)]" /></div><span className={`aspect-square h-[80%] rounded-full border-2 border-[color-mix(in_srgb,var(--on-brand)_40%,transparent)] ${photo}`} /></div></div>;
    default: return <div className="h-[52%] p-1.5"><div className="h-full rounded-[var(--radius)] border border-[var(--line)] p-1"><div className={`relative h-full rounded-[max(calc(var(--radius)-3px),0px)] ${photo}`}><div className="tpl-card absolute bottom-1 left-1 w-[62%] p-1.5">{h}</div></div></div></div>;
  }
}

function Cards({ v }: { v: SiteTemplate['cards'] }) {
  const cover = 'bg-[color-mix(in_srgb,var(--brand)_60%,#151515)]';
  if (v === 'row') return <div className="grid grid-cols-2 gap-x-2 px-2.5">{[0, 1].map((i) => <div key={i} className="flex gap-1.5 border-b border-[var(--line)] py-1.5"><span className={`h-7 w-5 shrink-0 rounded-[1px] ${cover}`} /><span className="flex flex-1 flex-col gap-1 pt-0.5"><Line w="90%" o={0.5} /><Line w="60%" /></span></div>)}</div>;
  return (
    <div className="grid grid-cols-3 gap-1.5 px-2.5">
      {[0, 1, 2].map((i) => {
        if (v === 'overlay') return <div key={i} className={`relative h-14 overflow-hidden rounded-[var(--radius)] ${cover}`}><span className="absolute inset-x-1 bottom-1 h-3 rounded-[3px] bg-[var(--surface)] opacity-90" /></div>;
        if (v === 'tile') return <div key={i} className="overflow-hidden rounded-[var(--radius)] bg-[var(--surface)]"><div className="grid h-9 place-items-end justify-center bg-[var(--brand)] pt-1.5"><span className={`h-7 w-5 -rotate-3 rounded-t-[1px] ${cover} brightness-75`} /></div><div className="p-1"><Line w="80%" o={0.5} /></div></div>;
        if (v === 'outline') return <div key={i} className="border-[1.5px] border-[var(--ink)] bg-[var(--surface)]" style={{ borderRadius: 'var(--radius)' }}><div className="grid h-9 place-items-center border-b-[1.5px] border-[var(--ink)]"><span className={`h-7 w-5 ${cover}`} /></div><div className="p-1"><Line w="80%" o={0.5} /></div></div>;
        if (v === 'flat') return <div key={i}><div className={`h-10 rounded-[var(--radius)] ${cover}`} /><span className="mt-1 block"><Line w="80%" o={0.5} /></span></div>;
        return <div key={i} className="tpl-card overflow-hidden"><div className="grid h-9 place-items-end justify-center bg-[var(--soft)] pt-1.5"><span className={`h-7 w-5 rounded-t-[1px] ${cover}`} /></div><div className="p-1"><Line w="80%" o={0.5} /></div></div>;
      })}
    </div>
  );
}

export function TemplateThumb({ t, name, title, style }: { t: SiteTemplate; name: string; title: string; style?: CSSProperties }) {
  return (
    <div aria-hidden className="tpl pointer-events-none relative aspect-[4/3] w-full select-none overflow-hidden" style={style ?? templateStyle(t)}>
      <Head v={t.header} name={name} />
      <Hero t={t} title={title} />
      <div className="mt-1.5"><Cards v={t.cards} /></div>
    </div>
  );
}
