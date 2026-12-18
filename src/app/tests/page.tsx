import { supabasePublic } from "@/lib/supabase/server";
export const dynamic = "force-dynamic"; export const fetchCache = "force-no-store"; export const revalidate = 0;
export default async function Tests({ searchParams }: { searchParams: { q?: string; sort?: string } }) {
  const q = (searchParams.q ?? "").replace(/[%,()]/g, "").trim();
  let query = supabasePublic().from("public_offerings").select("*");
  if (q) query = query.or(`test_name.ilike.%${q}%,category.ilike.%${q}%,lab_name.ilike.%${q}%,location.ilike.%${q}%`);
  const sort = searchParams.sort;
  query = sort === "report" ? query.order("report_hours") : query.order("selling_price", { ascending: sort !== "price_desc" }).order("lab_name");
  const { data, error } = await query;
  const low: Record<string, number> = {}; data?.forEach(o => { low[o.test_id] = Math.min(low[o.test_id] ?? 1e9, Number(o.selling_price)); });
  return (
    <main className="mx-auto max-w-4xl p-4">
      <h1 className="mt-6 text-3xl font-extrabold tracking-tight text-[#123047]">Find a test, compare labs</h1>
      <form className="my-5 flex flex-col gap-2 sm:flex-row"><input name="q" defaultValue={q} placeholder="Search tests like CBC, LFT, Thyroid..." className="inp flex-1" />
        <select name="sort" defaultValue={sort} className="inp sm:!w-auto"><option value="price_asc">Price: Low to High</option><option value="price_desc">Price: High to Low</option><option value="report">Report time</option></select>
        <button className="btn">Search</button></form>
      {error && <p className="text-red-700">Could not load tests. Please try again.</p>}
      {data?.length === 0 && <p className="card">No tests found{q && ` for "${q}"`}. Try a different name.</p>}
      <ul className="grid gap-3">{data?.map(o => (
        <li key={o.id} className="card flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div><h3 className="font-bold text-[#123047]">{o.test_name}</h3>
            <p className="text-sm">{o.lab_name} · {o.location}</p>
            <p className="mt-1 text-xs text-slate-500">Report in ~{o.report_hours}h · {[o.home_collection && "Home collection", o.lab_visit && "Lab visit"].filter(Boolean).join(" · ")}</p>
            {o.preparation && <p className="text-xs text-slate-500">Prep: {o.preparation}</p>}</div>
          <div className="text-right">{Number(o.discount_percent) > 0 && <div className="text-xs text-slate-400"><span className="mr-1 rounded bg-amber-400 px-2 py-0.5 font-bold text-[#123047]">{o.discount_percent}% OFF</span><s>₹{o.original_price}</s></div>}<div className="text-2xl font-extrabold">₹{o.selling_price}</div>
            {Number(o.selling_price) === low[o.test_id] && <span className="text-xs font-semibold text-[#0D9488]">Lowest price</span>}
            <a href={`/booking?offering=${o.id}`} className="btn mt-2 block !py-2">Book now</a></div></li>))}</ul>
    </main>);
}
