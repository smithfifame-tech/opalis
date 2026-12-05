/* Graphiques SVG du tableau de bord — violet / noir uniquement, sans dépendance externe. */
import { formatPrice } from '@/lib/format';

export function AreaChart({ data, height = 220, valueFormat = 'price' }: { data: { label: string; value: number }[]; height?: number; valueFormat?: 'price' | 'count' }) {
  const W = 800, H = height, P = { t: 16, r: 12, b: 28, l: 12 };
  const max = Math.max(1, ...data.map((d) => d.value)) * 1.12;
  const x = (i: number) => P.l + (i * (W - P.l - P.r)) / Math.max(1, data.length - 1);
  const y = (v: number) => P.t + (1 - v / max) * (H - P.t - P.b);
  const line = data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d.value).toFixed(1)}`).join(' ');
  const area = `${line} L${x(data.length - 1)},${H - P.b} L${x(0)},${H - P.b} Z`;
  const total = data.reduce((s, d) => s + d.value, 0);
  const peak = data.reduce((m, d, i) => (d.value > data[m].value ? i : m), 0);
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`Évolution sur ${data.length} jours, total ${valueFormat === 'price' ? formatPrice(total) : total}`}>
        <defs><linearGradient id="ag" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#6428C8" stopOpacity=".28" /><stop offset="1" stopColor="#6428C8" stopOpacity="0" /></linearGradient></defs>
        {[0.25, 0.5, 0.75, 1].map((g) => <line key={g} x1={P.l} x2={W - P.r} y1={y(max * g / 1.12)} y2={y(max * g / 1.12)} stroke="#E6E6E8" strokeDasharray="3 5" />)}
        <path d={area} fill="url(#ag)" />
        <path d={line} fill="none" stroke="#6428C8" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        {data.map((d, i) => (
          <g key={i}>
            <circle cx={x(i)} cy={y(d.value)} r={i === peak ? 5 : 0} fill="#351269" stroke="#fff" strokeWidth="2" />
            <rect x={x(i) - (W / data.length) / 2} y={0} width={W / data.length} height={H} fill="transparent"><title>{`${d.label} : ${valueFormat === 'price' ? formatPrice(d.value) : d.value}`}</title></rect>
            {(i % Math.ceil(data.length / 7) === 0 || i === data.length - 1) && <text x={x(i)} y={H - 8} textAnchor={i === 0 ? 'start' : i === data.length - 1 ? 'end' : 'middle'} fontSize="11" fill="#71717A">{d.label}</text>}
          </g>
        ))}
      </svg>
    </figure>
  );
}

export function BarList({ items, format = 'price' }: { items: { label: string; value: number; sub?: string }[]; format?: 'price' | 'count' }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="space-y-3.5">
      {items.map((it, i) => (
        <li key={it.label}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm"><span className="truncate"><span className="mr-2 font-mono text-xs text-neutral-400">{String(i + 1).padStart(2, '0')}</span>{it.label}</span><span className="shrink-0 font-medium tabular">{format === 'price' ? formatPrice(it.value) : it.value}{it.sub && <span className="ml-1.5 text-xs text-neutral-400">{it.sub}</span>}</span></div>
          <div className="h-2 rounded-full bg-violet-50"><div className="h-2 rounded-full" style={{ width: `${(it.value / max) * 100}%`, background: i === 0 ? '#351269' : '#6428C8', opacity: 1 - i * 0.1 }} /></div>
        </li>
      ))}
      {!items.length && <li className="py-6 text-center text-sm text-neutral-500">Aucune donnée.</li>}
    </ul>
  );
}

export function Donut({ parts, label }: { parts: { label: string; value: number }[]; label: string }) {
  const colors = ['#351269', '#6428C8', '#B79CEA', '#111111', '#D6C6F4'];
  const total = parts.reduce((s, p) => s + p.value, 0) || 1;
  let acc = 0;
  const R = 52, C = 2 * Math.PI * R;
  return (
    <div className="flex items-center gap-6">
      <svg viewBox="0 0 140 140" className="h-36 w-36 shrink-0" role="img" aria-label={label}>
        <circle cx="70" cy="70" r={R} fill="none" stroke="#F4F0FC" strokeWidth="18" />
        {parts.map((p, i) => { const len = (p.value / total) * C; const el = <circle key={p.label} cx="70" cy="70" r={R} fill="none" stroke={colors[i % colors.length]} strokeWidth="18" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-acc} transform="rotate(-90 70 70)" />; acc += len; return el; })}
        <text x="70" y="66" textAnchor="middle" fontSize="20" fontWeight="600" fill="#351269">{parts.reduce((s, p) => s + p.value, 0)}</text>
        <text x="70" y="84" textAnchor="middle" fontSize="10" fill="#71717A">{label}</text>
      </svg>
      <ul className="space-y-2 text-sm">{parts.map((p, i) => <li key={p.label} className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: colors[i % colors.length] }} />{p.label}<span className="ml-1 text-neutral-500 tabular">{Math.round((p.value / total) * 100)} %</span></li>)}</ul>
    </div>
  );
}

export function StatCard({ label, value, delta, hint }: { label: string; value: string; delta?: number | null; hint?: string }) {
  return (
    <div className="card p-5">
      <p className="text-sm text-neutral-500">{label}</p>
      <p className="mt-2 text-[26px] font-semibold tracking-tight tabular">{value}</p>
      <p className="mt-1 text-xs">
        {delta !== undefined && delta !== null && <span className={delta >= 0 ? 'font-medium text-violet' : 'font-medium text-ink'}>{delta >= 0 ? '▲' : '▼'} {Math.abs(delta)} %</span>}
        {hint && <span className="ml-1.5 text-neutral-500">{hint}</span>}
      </p>
    </div>
  );
}
