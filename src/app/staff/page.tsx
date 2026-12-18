"use client";
import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/browser";
export default function Staff() {
  const router = useRouter(); const [items, setItems] = useState<any[] | null>(null); const [tok, setTok] = useState(""); const [err, setErr] = useState("");
  const call = useCallback(async (p: any, t: string) => { const r = await fetch("/api/staff", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + t }, body: JSON.stringify(p) }); const j = await r.json(); if (!r.ok) { setErr(j.error); return null; } return j; }, []);
  useEffect(() => { supabaseBrowser().auth.getSession().then(async ({ data }) => { if (!data.session) { router.push("/login?next=/staff"); return; } setTok(data.session.access_token); const j = await call({}, data.session.access_token); if (j) setItems(j.items); }); }, [router, call]);
  async function upd(id: string, status: string) { if (await call({ action: "status", id, status }, tok)) { const j = await call({}, tok); if (j) setItems(j.items); } }
  if (err) return <p className="p-6 text-red-700">{err}</p>; if (!items) return <p className="p-6">Loading...</p>;
  return (<main className="mx-auto max-w-xl p-4"><h1 className="text-2xl font-bold text-[#123047]">My collections</h1>
    {items.length === 0 && <p className="mt-4">No bookings assigned yet.</p>}
    {items.map(a => { const b = a.bookings; const p = Array.isArray(b.booking_patients) ? b.booking_patients[0] : b.booking_patients; const ad = b.address; const o = b.lab_test_offerings;
      return (<div key={a.id} className="card mt-4"><div className="flex justify-between"><b>{b.booking_code}</b><span className="text-xs rounded-full bg-[#F5FAF9] px-3 py-1">{a.status.replace(/_/g, " ")}</span></div>
        <p className="mt-2 font-semibold">{p?.full_name} ({p?.age}, {p?.gender})</p>
        <p>{o?.diagnostic_tests?.name} → {o?.laboratories?.name}</p><p>{b.appointment_date}, {b.time_slot}</p>
        {ad && <p className="text-sm mt-1">{ad.line1}, {ad.area}, {ad.city} {ad.pincode} {ad.landmark && `(${ad.landmark})`}</p>}
        <div className="mt-3 flex gap-2 flex-wrap"><a className="btn2" href={`tel:${p?.mobile}`}>Call {p?.mobile}</a>
          {ad && <a className="btn2" target="_blank" href={`https://www.google.com/maps/search/${encodeURIComponent(`${ad.line1} ${ad.area} ${ad.city} ${ad.pincode}`)}`}>Open map</a>}</div>
        <div className="mt-3 flex gap-2"><button className="btn flex-1" onClick={() => upd(a.id, "sample_collected")}>Sample collected</button>
          <button className="btn2 flex-1 justify-center" onClick={() => upd(a.id, "handed_over")}>Handed to lab</button></div></div>); })}</main>);
}
