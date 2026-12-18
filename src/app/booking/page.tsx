"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/browser";
const SLOTS = ["7-9 AM", "9-11 AM", "11 AM-1 PM", "4-6 PM"];
function Form() {
  const sp = useSearchParams(); const id = sp.get("offering"); const promoId = sp.get("promo"); const [promo, setPromo] = useState<any>(null); const router = useRouter();
  const [o, setO] = useState<any>(null); const [cfg, setCfg] = useState<any>(null); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const [f, setF] = useState<any>({ name: "", mobile: "", email: "", age: "", gender: "Male", date: "", slot: SLOTS[0], collection: "home", payment: "cash", line1: "", area: "", city: "Lucknow", pincode: "", landmark: "", ref: "self", doctor: "", clinic: "", rloc: "", notes: "", consent: false });
  useEffect(() => {
    const sb = supabaseBrowser();
    sb.from("public_offerings").select("*").eq("id", id).single().then((r: any) => setO(r.data));
    sb.from("platform_settings").select("value").eq("key", "offers").single().then((r: any) => setPromo((r.data?.value ?? []).find((x: any) => x.id === promoId && x.offering_id === id && x.active) ?? null));
    sb.from("platform_settings").select("value").eq("key", "payments").single().then((r: any) => setCfg(r.data?.value));
  }, [id]);
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  async function submit(e: any) {
    e.preventDefault(); setErr("");
    const sb = supabaseBrowser(); const { data: { session } } = await sb.auth.getSession();
    if (!session) { router.push("/login?next=" + encodeURIComponent("/booking?offering=" + id)); return; }
    setBusy(true);
    const res = await fetch("/api/bookings", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + session.access_token },
      body: JSON.stringify({ offeringId: id, promoId: promo ? promoId : undefined, date: f.date, slot: f.slot, collection: f.collection, payment: f.payment, consent: f.consent,
        patient: { name: f.name, mobile: f.mobile, email: f.email, age: Number(f.age), gender: f.gender },
        address: f.collection === "home" ? { line1: f.line1, area: f.area, city: f.city, pincode: f.pincode, landmark: f.landmark } : undefined,
        referral: { source: f.ref, doctor: f.doctor, clinic: f.clinic, location: f.rloc }, notes: f.notes }) });
    const j = await res.json(); setBusy(false);
    if (!res.ok) { setErr(j.error || "Booking failed."); return; }
    router.push(`/booking/confirmation?code=${j.bookingCode}&total=${j.total}&advance=${j.advance}&remaining=${j.remaining}&test=${encodeURIComponent(o.test_name)}&lab=${encodeURIComponent(o.lab_name)}&date=${f.date}&slot=${encodeURIComponent(f.slot)}&type=${f.collection}&pay=${f.payment}`);
  }
  if (!id) return <p className="p-4">No test selected. <a className="text-[#0D9488]" href="/tests">Choose a test</a></p>;
  if (!o) return <p className="p-4">Loading...</p>;
  const inp = "inp"; const today = new Date().toISOString().slice(0, 10);
  return (<main className="mx-auto max-w-xl p-4"><h1 className="text-2xl font-bold text-[#123047]">Book {o.test_name}</h1>
    <p className="mb-4">{o.lab_name} · <b>₹{promo?.price ?? o.selling_price}</b>{!promo && Number(o.discount_percent) > 0 && <><s className="ml-2 text-slate-400">₹{o.original_price}</s><span className="ml-2 rounded bg-amber-400 px-2 py-0.5 text-xs font-bold text-[#123047]">{o.discount_percent}% OFF</span></>}{promo && <span className="ml-2 rounded bg-amber-400 px-2 py-0.5 text-xs font-bold text-[#123047]">{promo.badge || "OFFER"}</span>}{promo?.old_price != null && <span className="ml-2 text-slate-400 line-through">₹{promo.old_price}</span>}</p>
    <form onSubmit={submit} className="grid gap-3">
      <input required placeholder="Patient full name" className={inp} value={f.name} onChange={set("name")} />
      <input required pattern="[6-9][0-9]{9}" placeholder="Mobile number" className={inp} value={f.mobile} onChange={set("mobile")} />
      <input type="email" placeholder="Email (optional)" className={inp} value={f.email} onChange={set("email")} />
      <div className="flex gap-2"><input required type="number" min={0} max={120} placeholder="Age" className={inp} value={f.age} onChange={set("age")} />
        <select className={inp} value={f.gender} onChange={set("gender")}><option>Male</option><option>Female</option><option>Other</option></select></div>
      <div className="flex gap-2"><input required type="date" min={today} className={inp} value={f.date} onChange={set("date")} />
        <select className={inp} value={f.slot} onChange={set("slot")}>{SLOTS.map(s => <option key={s}>{s}</option>)}</select></div>
      <select className={inp} value={f.collection} onChange={set("collection")}>
        {o.home_collection && <option value="home">Home collection</option>}{o.lab_visit && <option value="lab">Lab visit</option>}</select>
      {f.collection === "home" && <>
        <input required placeholder="House/Flat number" className={inp} value={f.line1} onChange={set("line1")} />
        <input required placeholder="Street/Area" className={inp} value={f.area} onChange={set("area")} />
        <div className="flex gap-2"><input required placeholder="City" className={inp} value={f.city} onChange={set("city")} />
          <input required pattern="[0-9]{6}" placeholder="Pincode" className={inp} value={f.pincode} onChange={set("pincode")} /></div>
        <input placeholder="Landmark (optional)" className={inp} value={f.landmark} onChange={set("landmark")} /></>}
      <label className="font-medium">Who referred you for this test?</label>
      <select className={inp} value={f.ref} onChange={set("ref")}><option value="self">Self</option><option value="doctor">Doctor</option><option value="hospital">Hospital/Clinic</option><option value="other">Other</option></select>
      {f.ref === "doctor" && <><input placeholder="Doctor name" className={inp} value={f.doctor} onChange={set("doctor")} />
        <input placeholder="Clinic/Hospital name" className={inp} value={f.clinic} onChange={set("clinic")} />
        <input placeholder="Location" className={inp} value={f.rloc} onChange={set("rloc")} /></>}
      <textarea placeholder="Additional notes (optional)" className={inp} value={f.notes} onChange={set("notes")} />
      <label className="font-medium">Payment</label>
      <select className={inp} value={f.payment} onChange={set("payment")}>
        {cfg?.full_online && <option value="full_online">Full online payment</option>}
        {cfg?.advance && <option value="advance_online">Advance online ({cfg.advance_percent}%)</option>}
        {cfg?.cash && <option value="cash">Cash on collection</option>}</select>
      {f.payment !== "cash" && <p className="text-sm bg-yellow-50 border border-yellow-300 rounded p-2">Online payment abhi automatic nahi hai. Booking ke baad hamari team aapse payment ke liye sampark karegi.</p>}
      <label className="flex gap-2 text-sm"><input type="checkbox" required checked={f.consent} onChange={set("consent")} /> I accept the Terms and Privacy Policy and consent to my data being used for this booking.</label>
      {err && <p className="text-red-700 text-sm">{err}</p>}
      <button disabled={busy} className="bg-[#0D9488] text-white rounded-lg p-3 disabled:opacity-60">{busy ? "Booking..." : "Confirm booking"}</button></form></main>);
}
export default function Page() { return <Suspense fallback={<p className="p-4">Loading...</p>}><Form /></Suspense>; }
