export default function Loading() {
  return (<main className="mx-auto max-w-4xl p-4"><div className="mt-6 h-8 w-64 animate-pulse rounded bg-slate-200" /><div className="my-5 h-12 animate-pulse rounded-xl bg-slate-100" />
    {[1, 2, 3].map(i => <div key={i} className="card mb-3 h-28 animate-pulse bg-slate-100" />)}</main>);
}
