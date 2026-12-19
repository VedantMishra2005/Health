"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
export default function SearchBar({ variant, q = "", sort = "price_asc" }: { variant?: "hero"; q?: string; sort?: string }) {
  const router = useRouter(); const [pending, start] = useTransition(); const [text, setText] = useState(q); const [so, setSo] = useState(sort);
  const go = (e: any) => { e.preventDefault(); start(() => router.push(`/tests?q=${encodeURIComponent(text.trim())}&sort=${so}`)); };
  const btn = <button disabled={pending} className="btn !rounded-xl">{pending ? <><Loader2 className="animate-spin" size={18} /> Searching...</> : "Search"}</button>;
  if (variant === "hero") return (<form onSubmit={go} className="mt-8 flex max-w-md overflow-hidden rounded-2xl bg-white p-1.5"><input value={text} onChange={e => setText(e.target.value)} placeholder="Search CBC, LFT, Thyroid..." className="min-w-0 flex-1 px-4 text-[#263238] outline-none" />{btn}</form>);
  return (<form onSubmit={go} className="my-5 flex flex-col gap-2 sm:flex-row"><input value={text} onChange={e => setText(e.target.value)} placeholder="Search tests like CBC, LFT, Thyroid..." className="inp flex-1" />
    <select value={so} onChange={e => setSo(e.target.value)} className="inp sm:!w-auto"><option value="price_asc">Price: Low to High</option><option value="price_desc">Price: High to Low</option><option value="report">Report time</option></select>{btn}</form>);
}
