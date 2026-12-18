import Link from "next/link";
import { Droplets, ArrowRight, Check, Search, Scale, Home as HomeIcon, FileText, ShieldCheck, Phone, IndianRupee, Sparkles } from "lucide-react";
import { supabasePublic } from "@/lib/supabase/server";
export const dynamic = "force-dynamic"; export const fetchCache = "force-no-store"; export const revalidate = 0;
const short = (n: string) => n.split(" (")[0];
export default async function Home() {
  const db = supabasePublic();
  const [{ data: all }, { data: st }, { data: cbc }] = await Promise.all([
    db.from("public_offerings").select("test_name,test_slug,selling_price,discount_percent"),
    db.from("platform_settings").select("key,value").in("key", ["offers", "popular"]),
    db.from("public_offerings").select("lab_name,selling_price,report_hours,test_name").eq("test_slug", "cbc").order("selling_price").limit(3)]);
  const promos = (((st?.find(x => x.key === "offers")?.value as any[]) ?? []).filter(o => o.active && o.title)).slice(0, 3);
  const popSlugs = (st?.find(x => x.key === "popular")?.value as string[]) ?? [];
  const map: Record<string, { name: string; min: number; n: number }> = {};
  all?.forEach(o => { const m = map[o.test_slug] ?? (map[o.test_slug] = { name: o.test_name, min: 1e9, n: 0 }); m.min = Math.min(m.min, Number(o.selling_price)); m.n++; });
  const popularTests = (popSlugs.length ? popSlugs.map(s => map[s]).filter(Boolean) : Object.values(map)).slice(0, 8);
  const disc = Number(all?.[0]?.discount_percent ?? 0);
  const steps = [[Search, "Search", "Type the test you need."], [Scale, "Compare", "See each lab's price and report time."], [HomeIcon, "Book", "Pick a slot. We come to your home."], [FileText, "Get report", "Download it from your account."]] as const;
  return (<main>
    <section className="relative overflow-hidden bg-[#123047] text-white"><div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-[#0D9488]/30 blur-3xl" /><div className="pointer-events-none absolute -bottom-32 -left-16 h-72 w-72 rounded-full bg-[#5eead4]/10 blur-3xl" />
      <div className="relative z-10 mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 md:grid-cols-2 md:py-24">
        <div><p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm"><HomeIcon size={14} /> Home sample collection in Lucknow</p>
          {disc > 0 && <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-amber-400 px-4 py-1.5 text-sm font-extrabold text-[#123047]"><Sparkles size={16} /> Sabhi tests par {disc}% OFF</p>}
          <h1 className="mt-5 text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl md:text-6xl">Same test.<br />Different labs.<br /><span className="text-[#5eead4]">Pick the best price.</span></h1>
          <p className="mt-5 max-w-md text-lg text-slate-300">Book diagnostic tests from trusted partner laboratories with convenient home sample collection.</p>
          <form action="/tests" className="mt-8 flex max-w-md overflow-hidden rounded-2xl bg-white p-1.5"><input name="q" placeholder="Search CBC, LFT, Thyroid..." className="min-w-0 flex-1 px-4 text-[#263238] outline-none" /><button className="btn !rounded-xl">Search</button></form>
          <div className="mt-4 flex flex-wrap gap-2">{popularTests.slice(0, 8).map(t => <Link key={t.name} href={`/tests?q=${encodeURIComponent(short(t.name))}`} className="rounded-full border border-white/20 px-3 py-1 text-sm hover:bg-white/10">{short(t.name)}</Link>)}</div>
          <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-300">{["Home sample collection", "Compare lab prices", "Reports online"].map(t => <span key={t} className="inline-flex items-center gap-1.5"><Check size={16} className="text-[#5eead4]" />{t}</span>)}</div></div>
        <div className="rounded-3xl bg-white p-5 text-[#263238] shadow-2xl">
          {promos.length > 0 ? <>
            <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0D9488]"><Sparkles size={16} /> Special offers</p>
            <div className="mt-3 grid gap-3">{promos.map((o: any, i: number) => <Link key={i} href={o.offering_id && o.id ? `/booking?offering=${o.offering_id}&promo=${o.id}` : "/tests"} className="group relative block overflow-hidden rounded-2xl border border-[#0D9488]/30 bg-gradient-to-br from-[#F5FAF9] to-white p-4 transition hover:border-[#0D9488] hover:shadow-md">
              {o.badge && <span className="absolute right-0 top-0 rounded-bl-xl bg-amber-400 px-3 py-1 text-xs font-extrabold text-[#123047]">{o.badge}</span>}
              <h3 className="pr-20 text-lg font-bold text-[#123047]">{o.title}</h3>{o.desc && <p className="text-sm text-slate-600">{o.desc}</p>}
              <div className="mt-2 flex items-end justify-between"><div>{o.price != null && <span className="text-2xl font-extrabold text-[#123047]">₹{o.price}</span>}{o.old_price != null && <span className="ml-2 text-sm text-slate-400 line-through">₹{o.old_price}</span>}</div>
                <span className="inline-flex items-center gap-1 text-sm font-semibold text-[#0D9488]">Book now <ArrowRight size={14} className="transition group-hover:translate-x-1" /></span></div></Link>)}</div>
            <Link href="/tests" className="btn mt-4 w-full">Explore all tests</Link></>
          : <><p className="text-sm text-slate-500">Compare labs for</p><h2 className="text-xl font-bold text-[#123047]">{cbc?.[0] ? short(cbc[0].test_name) : "Any test"}</h2>
            <div className="mt-4 grid gap-2">{cbc?.length ? cbc.map((o, i) => <div key={o.lab_name} className={`flex items-center justify-between rounded-xl border p-3 ${i === 0 ? "border-[#0D9488] bg-[#F5FAF9]" : ""}`}><div><b>{o.lab_name}</b><p className="text-xs text-slate-500">Report in ~{o.report_hours}h</p></div><div className="text-right"><b className="text-lg">₹{o.selling_price}</b>{i === 0 && <p className="text-xs font-semibold text-[#0D9488]">Lowest</p>}</div></div>) : <p className="rounded-xl bg-[#F5FAF9] p-4 text-sm">Labs and prices will appear here once added.</p>}</div>
            <Link href="/tests" className="btn mt-4 w-full">Explore tests</Link></>}</div></div></section>
    <section className="mx-auto max-w-6xl px-4 pt-16"><div className="flex items-end justify-between"><div><p className="text-sm font-semibold uppercase tracking-widest text-[#0D9488]">Popular tests</p><h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#123047] md:text-4xl">Sabse zyada book hone wale</h2></div><Link href="/tests" className="hidden items-center gap-1 font-semibold text-[#0D9488] sm:flex">All tests <ArrowRight size={16} /></Link></div>
      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">{popularTests.length === 0 && <p className="card col-span-full">Tests will appear here once added.</p>}{popularTests.map(t => <Link key={t.name} href={`/tests?q=${encodeURIComponent(short(t.name))}`} className="card group transition hover:-translate-y-1 hover:border-[#0D9488] hover:shadow-lg">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#F5FAF9] text-[#0D9488]"><Droplets size={20} /></span><h3 className="mt-3 font-bold leading-snug text-[#123047]">{short(t.name)}</h3>
        <p className="mt-1 text-sm text-slate-500">from <b className="text-lg text-[#123047]">₹{t.min}</b>{disc > 0 && <span className="ml-1 text-xs font-bold text-amber-600">{disc}% OFF</span>}</p><p className="text-xs text-slate-500">{t.n} lab{t.n > 1 ? "s" : ""} to compare</p></Link>)}</div></section>
    <section id="how" className="mx-auto max-w-6xl px-4 py-20"><p className="text-sm font-semibold uppercase tracking-widest text-[#0D9488]">Simple process</p>
      <h2 className="mt-2 text-4xl font-extrabold tracking-tight text-[#123047]">Test book karna, 4 steps me</h2>
      <div className="relative mt-12 grid gap-10 md:grid-cols-4"><div className="absolute left-0 right-0 top-7 hidden border-t-2 border-dashed border-[#0D9488]/40 md:block" />
        {steps.map(([I, t, s], i) => <div key={t} className="relative"><div className="relative z-10 grid h-14 w-14 place-items-center rounded-2xl bg-[#0D9488] text-white shadow-lg shadow-[#0D9488]/30"><I size={26} /></div>
          <p className="mt-4 text-5xl font-black text-[#123047]/10">0{i + 1}</p><h3 className="-mt-3 text-xl font-bold text-[#123047]">{t}</h3><p className="mt-1 text-slate-600">{s}</p></div>)}</div>
      <Link href="/tests" className="btn mt-12">Abhi test book karein</Link></section>
    <section className="bg-[#F5FAF9] py-16"><div className="mx-auto grid max-w-6xl gap-4 px-4 md:grid-cols-3">
      {[[IndianRupee, "One clear price", "The price you see is the price you pay."], [ShieldCheck, "Reports stay private", "Only you can open your reports."], [Phone, "We coordinate everything", "Booking, collection and report delivery in one place."]].map(([I, t, s]: any) => <div key={t} className="card"><I className="text-[#0D9488]" /><h3 className="mt-2 font-bold">{t}</h3><p className="text-sm text-slate-600">{s}</p></div>)}</div></section>
    <section className="mx-auto max-w-3xl px-4 py-16"><h2 className="text-3xl font-extrabold tracking-tight text-[#123047]">Questions</h2>
      {[["Who collects my sample?", "A trained collection professional assigned by HEALTHSETU comes to your address."], ["Who runs the test?", "Your selected partner laboratory. HEALTHSETU is not a laboratory."], ["How do I get my report?", "It appears in My Bookings once the lab report is received and verified."]].map(([q, a]) => <details key={q} className="card mt-3 !p-4"><summary className="cursor-pointer font-semibold">{q}</summary><p className="mt-2 text-slate-600">{a}</p></details>)}</section>
    <section className="mx-auto max-w-6xl px-4"><div className="rounded-3xl bg-gradient-to-br from-[#0D9488] to-[#123047] p-8 text-white md:p-12"><h2 className="text-3xl font-extrabold tracking-tight md:text-4xl">Ghar baithe apna test book karein</h2><p className="mt-2 max-w-lg text-white/80">Lab compare karein, slot chunein, baaki hum sambhal lenge.</p><Link href="/tests" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 font-bold text-[#123047]">Book a test <ArrowRight size={18} /></Link></div></section>
  </main>);
}
