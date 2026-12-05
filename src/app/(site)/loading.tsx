export default function Loading() {
  return (
    <div className="container py-14" aria-busy="true" aria-label="Chargement">
      <div className="skeleton h-10 w-72" />
      <div className="skeleton mt-4 h-5 w-96 max-w-full" />
      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => <div key={i} className="rounded-lg border border-neutral-200 p-5"><div className="skeleton aspect-[4/3]" /><div className="skeleton mt-4 h-5 w-3/4" /><div className="skeleton mt-2 h-4 w-1/2" /></div>)}
      </div>
    </div>
  );
}
