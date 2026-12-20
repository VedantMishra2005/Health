"use client";
import { useEffect, useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/browser";
const STATUS = ["pending", "confirmed", "collection_assigned", "sample_collected", "handed_over", "report_ready", "completed", "cancelled"];
const wa = (m: string, t: string) => `https://wa.me/91${m}?text=${encodeURIComponent(t)}`;
const rs = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");
export default function Admin() {
  const router = useRouter(); const [d, setD] = useState<any>(null); const [tab, setTab] = useState("bookings"); const [msg, setMsg] = useState(""); const [tok, setTok] = useState(""); const [pick, setPick] = useState<any>({});
  const call = useCallback(async (action: string, p: any = {}, t = tok) => { const r = await fetch("/api/admin", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + t }, body: JSON.stringify({ action, ...p }) }); const j = await r.json(); if (!r.ok) { setMsg(j.error || "Error"); return null; } return j; }, [tok]);
  const load = useCallback(async (t: string) => { const j = await call("overview", {}, t); if (j) setD(j); }, [call]);
  useEffect(() => { supabaseBrowser().auth.getSession().then(({ data }) => { if (!data.session) { router.push("/login?next=/admin"); return; } setTok(data.session.access_token); load(data.session.access_token); }); }, []);
  const busyRef = useRef(false); const [busy, setBusy] = useState(false);
  async function act(action: string, p: any) { if (busyRef.current) return null; busyRef.current = true; setBusy(true); setMsg(""); try { const j = await call(action, p); if (j) { setMsg("Saved"); await load(tok); } return j; } finally { busyRef.current = false; setBusy(false); } }
  const submit = (action: string) => async (e: any) => { e.preventDefault(); const f = e.currentTarget; const o = Object.fromEntries(new FormData(f) as any); if (await act(action, o)) f.reset(); };
  useEffect(() => { if (!tok) return; const i = setInterval(() => load(tok), 30000); return () => clearInterval(i); }, [tok, load]);
  useEffect(() => { if (d) { const n = d.bookings.filter((x: any) => x.status === "pending").length; document.title = n ? `(${n}) HEALTHSETU Admin` : "HEALTHSETU Admin"; } }, [d]);
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(""), 4000); return () => clearTimeout(t); }, [msg]);
  if (!d) return <p className="p-6">{msg || "Loading..."}</p>;
  const live = d.bookings.filter((b: any) => b.status !== "cancelled"); const today = new Date().toISOString().slice(0, 10);
  const revenue = live.reduce((s: number, b: any) => s + Number(b.selling_price), 0); const profit = live.reduce((s: number, b: any) => s + Number(b.selling_price) - Number(b.partner_cost) - Number(b.collection_cost) - Number(b.other_expenses), 0);
  const cards = [["Total bookings", d.bookings.length], ["Today", d.bookings.filter((b: any) => b.appointment_date === today).length], ["Pending", d.bookings.filter((b: any) => b.status === "pending").length], ["Revenue", rs(revenue)], ["Est. profit", rs(profit)], ["Labs", d.labs.length]];
  const tabs = ["bookings", "labs", "tests", "prices", "offers", "alerts", "staff", "admins"];
  return (<main className="mx-auto max-w-6xl p-4">
    <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">{cards.map(([k, v]) => <div key={String(k)} className="card !p-4"><p className="text-xs text-slate-500">{k}</p><p className="text-xl font-bold text-[#123047]">{v}</p></div>)}</div>
    <div className="mt-6 flex gap-2 overflow-x-auto whitespace-nowrap border-b">{tabs.map(t => <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 capitalize ${tab === t ? "border-b-2 border-[#0D9488] font-semibold text-[#0D9488]" : "text-slate-500"}`}>{t === "prices" ? "Lab prices" : t === "offers" ? "Home & offers" : t}</button>)}</div>
    {(msg || busy) && <div className="fixed inset-x-4 bottom-4 z-50 rounded-xl bg-[#123047] p-3 text-center text-sm text-white shadow-xl">{busy ? "Saving..." : msg}</div>}{busy && <div className="fixed inset-x-0 top-0 z-50 h-1 animate-pulse bg-[#0D9488]" />}

    {tab === "bookings" && <div className="mt-4 grid gap-3">{d.bookings.length === 0 && <p>No bookings yet.</p>}{d.bookings.map((b: any) => {
      const p = Array.isArray(b.booking_patients) ? b.booking_patients[0] : b.booking_patients; const o = b.lab_test_offerings; const asg = b.collection_assignments?.[0]; const st = d.staff.find((s: any) => s.id === asg?.staff_id);
      const pay = b.payments?.[0]; const ad = b.address;
      const custMsg = `Namaste ${p?.full_name}, aapki HEALTHSETU booking ${b.booking_code} (${o?.diagnostic_tests?.name}) ${b.appointment_date}, ${b.time_slot} ke liye ${b.status === "pending" ? "mil gayi hai" : "confirm hai"}. Dhanyavaad!`;
      const staffMsg = st ? `Naya collection ${b.booking_code}\nPatient: ${p?.full_name} ${p?.mobile}\nTest: ${o?.diagnostic_tests?.name} -> ${o?.laboratories?.name}\n${b.appointment_date} ${b.time_slot}\n${ad ? `${ad.line1}, ${ad.area}, ${ad.city} ${ad.pincode}` : "Lab visit"}` : "";
      return (<div key={b.id} className="card"><div className="flex flex-wrap justify-between gap-2"><div><b className="text-[#123047]">{b.booking_code}</b>{b.status === "pending" && <span className="ml-2 rounded bg-amber-400 px-2 py-0.5 text-xs font-bold text-[#123047]">NEW</span>} <span className="text-xs rounded-full bg-[#F5FAF9] px-2 py-1">{b.collection_type === "home" ? "Home" : "Lab visit"}</span></div>
        <div className="text-sm text-right">{rs(b.selling_price)} · margin {rs(b.selling_price - b.partner_cost)}<br />Payment: {pay?.method?.replace("_", " ")} / {pay?.status}</div></div>
        <p className="mt-2"><b>{p?.full_name}</b> · {p?.mobile} · {o?.diagnostic_tests?.name} @ {o?.laboratories?.name}</p>
        <p className="text-sm text-slate-600">{b.appointment_date}, {b.time_slot}{ad && ` · ${ad.line1}, ${ad.area}, ${ad.city} ${ad.pincode}`}</p><Resched b={b} act={act} />
        <div className="mt-3 flex flex-wrap gap-2 items-center">
          <select className="inp !w-auto !py-2" value={b.status} onChange={e => act("setStatus", { id: b.id, status: e.target.value })}>{STATUS.map(s => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}</select>
          {b.collection_type === "home" && <><select className="inp !w-auto !py-2" value={pick[b.id] ?? asg?.staff_id ?? ""} onChange={e => setPick({ ...pick, [b.id]: e.target.value })}><option value="">Assign collector</option>{d.staff.map((s: any) => <option key={s.id} value={s.id}>{s.profiles?.full_name}</option>)}</select>
            <button className="btn2" disabled={!pick[b.id]} onClick={() => act("assign", { booking_id: b.id, staff_id: pick[b.id] })}>Assign</button></>}
          {st && <a className="btn2" target="_blank" href={wa(st.profiles?.mobile, staffMsg)}>WhatsApp collector</a>}
          <a className="btn2" target="_blank" href={wa(p?.mobile, custMsg)}>WhatsApp customer</a>
          {pay && ["pending", "advance_paid"].includes(pay.status) && <button className="btn2" onClick={() => act("setPayment", { id: b.id, status: pay.method === "cash" ? "cash_collected" : "paid" })}>Mark paid</button>}</div></div>); })}</div>}

    {tab === "labs" && <div className="mt-4 grid gap-4 md:grid-cols-2"><form onSubmit={submit("addLab")} className="card grid gap-3 h-fit"><h3 className="font-semibold">Add laboratory</h3>
      <input name="name" required placeholder="Lab name" className="inp" /><input name="location" required placeholder="Area (e.g. Gomti Nagar, Lucknow)" className="inp" />
      <input name="address" placeholder="Full address" className="inp" /><input name="phone" placeholder="Phone" className="inp" />
      <input name="accreditation" placeholder="Accreditation (only if verified, e.g. NABL cert no.)" className="inp" /><button className="btn">Add lab</button></form>
      <div className="grid gap-3">{d.labs.length === 0 && <p>Abhi koi lab nahi hai. Left form se add karo.</p>}{d.labs.map((l: any) => <LabCard key={l.id} l={l} act={act} />)}{d.labs.some((l: any) => l.is_demo) && <button className="btn2 text-red-700" onClick={() => confirm("Sample labs, unki prices aur unki test bookings hamesha ke liye delete honge. Pakka?") && act("purgeDemo", {})}>Delete sample data ({d.labs.filter((l: any) => l.is_demo).length} labs)</button>}</div></div>}

    {tab === "prices" && <div className="mt-4 grid gap-4 lg:grid-cols-3"><div className="grid gap-4 h-fit">

      <form onSubmit={submit("saveOffering")} className="card grid gap-3"><h3 className="font-semibold">Set lab price</h3>
        <select name="lab_id" required className="inp"><option value="">Lab</option>{d.labs.map((l: any) => <option key={l.id} value={l.id}>{l.name}</option>)}</select>
        <select name="test_id" required className="inp"><option value="">Test</option>{d.tests.map((t: any) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
        <input name="partner_rate" type="number" required placeholder="Lab partner rate (private)" className="inp" /><input name="selling_price" type="number" required placeholder="Customer price" className="inp" />
        <input name="report_hours" type="number" placeholder="Report time (hours)" className="inp" /><button className="btn">Save price</button></form></div>
      <div className="lg:col-span-2 card overflow-x-auto !p-0"><table className="w-full text-sm"><thead className="bg-[#F5FAF9] text-left"><tr>{["Test", "Lab", "Partner ₹", "Selling ₹", "Hours", "Margin", ""].map(h => <th key={h} className="p-3">{h}</th>)}</tr></thead><tbody>
        {d.offers.map((o: any) => <OfferRow key={o.id} o={o} act={act} rs={rs} />)}</tbody></table></div></div>}

    {tab === "tests" && <div className="mt-4 grid gap-4 md:grid-cols-2"><div className="h-fit"><form onSubmit={submit("addTest")} className="card grid gap-3"><h3 className="font-semibold">Add test</h3><input name="name" required placeholder="Test name (e.g. CBC)" className="inp" />
        <input name="category" list="cats" placeholder="Category" className="inp" /><datalist id="cats">{["Blood Tests", "Liver Tests", "Kidney Tests", "Thyroid Tests", "Diabetes Tests", "Vitamin Tests", "Lipid Tests"].map(c => <option key={c} value={c} />)}</datalist>
        <input name="sample_type" placeholder="Sample type" className="inp" /><input name="preparation" placeholder="Preparation (fasting etc.)" className="inp" /><button className="btn">Add test</button></form></div><div className="grid gap-3">{d.tests.map((t: any) => <TestRow key={t.id} t={t} act={act} />)}</div></div>}

    {tab === "alerts" && <div className="mt-4 grid gap-2"><p className="text-sm text-slate-500">Yahan dikhta hai ki nayi booking par aapko WhatsApp/Telegram message gaya ya nahi.</p><button className="btn2 w-fit" onClick={async () => { setMsg("Bhej raha hoon..."); const j = await call("testAlert"); if (j) setMsg(j.sent ? "Test alert bheja gaya (" + j.note + "). Apna WhatsApp/Telegram check karo." : "Alert nahi gaya: " + j.note); }}>Send test alert</button>{d.logs.length === 0 && <p>Abhi koi alert nahi.</p>}{d.logs.map((x: any, i: number) => <div key={i} className="card flex flex-wrap justify-between gap-2 !p-3 text-sm"><span><b>{x.bookings?.booking_code}</b> · {x.event.replace(/_/g, " ")}</span><span className={x.delivered ? "text-green-700" : "text-amber-700"}>{x.delivered ? "Sent via " + x.channel : "Not sent: " + (x.note || "")}</span><span className="text-slate-400">{new Date(x.created_at).toLocaleString("en-IN")}</span></div>)}</div>}

    {tab === "offers" && <><DiscountCard d={d} act={act} /><OffersTab d={d} act={act} /></>}
    {tab === "admins" && <AdminsCard d={d} act={act} submit={submit} />}

    {tab === "staff" && <div className="mt-4 grid gap-4 md:grid-cols-2"><form onSubmit={submit("addStaff")} className="card grid gap-3 h-fit"><h3 className="font-semibold">Add collection staff</h3>
      <p className="text-sm text-slate-500">Staff pehle /register par account banaye. Phir uski email yahan daalo.</p>
      <input name="email" type="email" required placeholder="Staff email" className="inp" /><input name="qualification" required placeholder="Qualification (e.g. DMLT phlebotomist)" className="inp" /><button className="btn">Make staff</button></form>
      <div className="grid gap-3">{d.staff.map((s: any) => <div key={s.id} className="card !p-4"><b>{s.profiles?.full_name}</b> · {s.profiles?.mobile}<p className="text-sm text-slate-500">{s.qualification}</p></div>)}</div></div>}
  </main>);
}

function OfferRow({ o, act, rs }: any) {
  const [p, setP] = useState(String(o.partner_rate)); const [s, setS] = useState(String(o.selling_price)); const [h, setH] = useState(String(o.report_hours));
  const dirty = p !== String(o.partner_rate) || s !== String(o.selling_price) || h !== String(o.report_hours);
  const ni = "w-20 rounded-lg border border-slate-300 px-2 py-1";
  return (<tr className="border-t"><td className="p-3">{o.diagnostic_tests?.name}</td><td className="p-3">{o.laboratories?.name}</td>
    <td className="p-3"><input className={ni} type="number" min={0} value={p} onChange={e => setP(e.target.value)} /></td>
    <td className="p-3"><input className={ni} type="number" min={0} value={s} onChange={e => setS(e.target.value)} /></td>
    <td className="p-3"><input className={ni + " !w-16"} type="number" min={1} value={h} onChange={e => setH(e.target.value)} /></td>
    <td className="p-3 text-green-700">{rs(Number(s) - Number(p))}</td>
    <td className="flex gap-2 p-3"><button disabled={!dirty} className={dirty ? "btn !px-3 !py-1" : "btn2 !py-1 opacity-40"} onClick={() => act("updateOffering", { id: o.id, partner_rate: p, selling_price: s, report_hours: h })}>Save</button>
      <button className="btn2 !py-1" onClick={() => act("toggleOffering", { id: o.id, value: !o.is_active })}>{o.is_active ? "Active" : "Off"}</button></td></tr>);
}

const SLOTS = ["7-9 AM", "9-11 AM", "11 AM-1 PM", "4-6 PM"];
function Resched({ b, act }: any) {
  const [date, setDate] = useState(b.appointment_date); const [slot, setSlot] = useState(b.time_slot);
  const dirty = date !== b.appointment_date || slot !== b.time_slot;
  return (<div className="mt-2 flex flex-wrap items-center gap-2 text-sm"><span className="text-slate-500">Reschedule:</span><input type="date" className="rounded-lg border border-slate-300 px-2 py-1" value={date} onChange={e => setDate(e.target.value)} />
    <select className="rounded-lg border border-slate-300 px-2 py-1" value={slot} onChange={e => setSlot(e.target.value)}>{[...new Set([...SLOTS, b.time_slot])].map(x => <option key={x}>{x}</option>)}</select>
    {dirty && <button className="btn !px-3 !py-1" onClick={() => act("reschedule", { id: b.id, date, slot })}>Save</button>}</div>);
}
function LabCard({ l, act }: any) {
  const [edit, setEdit] = useState(false); const [f, setF] = useState({ name: l.name, location: l.location ?? "", address: l.address ?? "", phone: l.phone ?? "", accreditation: l.accreditation_info ?? "" });
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });
  return (<div className="card !p-4"><div className="flex flex-wrap items-center justify-between gap-2"><div><b>{l.name}</b><p className="text-sm text-slate-500">{l.location}</p></div>
    <div className="flex gap-2"><button className="btn2" onClick={() => setEdit(!edit)}>{edit ? "Close" : "Edit"}</button><button className="btn2" onClick={() => act("toggleLab", { id: l.id, value: !l.is_active })}>{l.is_active ? "Active" : "Inactive"}</button>
      <button className="btn2 text-red-700" onClick={() => confirm("Archive this lab?") && act("deleteLab", { id: l.id })}>Archive</button></div></div>
    {edit && <div className="mt-3 grid gap-2"><input className="inp" value={f.name} onChange={set("name")} placeholder="Lab name" /><input className="inp" value={f.location} onChange={set("location")} placeholder="Area" /><input className="inp" value={f.address} onChange={set("address")} placeholder="Address" />
      <input className="inp" value={f.phone} onChange={set("phone")} placeholder="Phone" /><input className="inp" value={f.accreditation} onChange={set("accreditation")} placeholder="Accreditation (only if verified)" />
      <button className="btn" onClick={async () => { await act("updateLab", { id: l.id, ...f }); setEdit(false); }}>Save changes</button></div>}</div>);
}
function TestRow({ t, act }: any) {
  const [edit, setEdit] = useState(false); const [f, setF] = useState({ name: t.name, category: t.test_categories?.name ?? "", sample_type: t.sample_type ?? "", preparation: t.preparation ?? "", description: t.description ?? "" });
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });
  return (<div className="card !p-4"><div className="flex flex-wrap items-center justify-between gap-2"><div><b>{t.name}</b><p className="text-sm text-slate-500">{t.test_categories?.name}</p></div>
    <div className="flex gap-2"><button className="btn2" onClick={() => setEdit(!edit)}>{edit ? "Close" : "Edit"}</button><button className="btn2 text-red-700" onClick={() => confirm("Archive this test?") && act("deleteTest", { id: t.id })}>Archive</button></div></div>
    {edit && <div className="mt-3 grid gap-2"><input className="inp" value={f.name} onChange={set("name")} placeholder="Test name" /><input className="inp" value={f.category} onChange={set("category")} placeholder="Category" /><input className="inp" value={f.sample_type} onChange={set("sample_type")} placeholder="Sample type" />
      <input className="inp" value={f.preparation} onChange={set("preparation")} placeholder="Preparation" /><textarea className="inp" value={f.description} onChange={set("description")} placeholder="Description" />
      <button className="btn" onClick={async () => { await act("updateTest", { id: t.id, ...f }); setEdit(false); }}>Save changes</button></div>}</div>);
}
function OffersTab({ d, act }: any) {
  const [promos, setPromos] = useState<any[]>(d.promos); const [pop, setPop] = useState<string[]>(d.popular);
  const upd = (i: number, k: string, v: any) => setPromos(promos.map((o, j) => j === i ? { ...o, [k]: v } : o));
  const pick = (i: number, oid: string) => { const of = d.offers.find((x: any) => x.id === oid); setPromos(promos.map((o, j) => j === i ? { ...o, offering_id: oid, title: o.title || of?.diagnostic_tests?.name || "", old_price: o.old_price === "" || o.old_price == null ? of?.selling_price ?? "" : o.old_price } : o)); };
  return (<div className="mt-4 grid gap-4 lg:grid-cols-2"><div className="grid h-fit gap-3"><h3 className="font-semibold">Home page offers (max 3 dikhte hain)</h3>
    <p className="text-sm text-slate-500">Customer jab offer par click karega to seedha booking page khulega, aur booking isi Offer price par hogi.</p>
    {promos.map((o, i) => <div key={i} className="card grid gap-2">
      <select className="inp" value={o.offering_id ?? ""} onChange={e => pick(i, e.target.value)}><option value="">Kaun sa test + lab?</option>{d.offers.filter((x: any) => x.is_active).map((x: any) => <option key={x.id} value={x.id}>{x.diagnostic_tests?.name} @ {x.laboratories?.name} (₹{x.selling_price})</option>)}</select>
      <input className="inp" placeholder="Title (e.g. Full Body Checkup)" value={o.title} onChange={e => upd(i, "title", e.target.value)} />
      <input className="inp" placeholder="Short line" value={o.desc} onChange={e => upd(i, "desc", e.target.value)} />
      <div className="grid grid-cols-3 gap-2"><input className="inp" placeholder="Badge (20% OFF)" value={o.badge} onChange={e => upd(i, "badge", e.target.value)} />
        <input className="inp" type="number" placeholder="Old ₹" value={o.old_price ?? ""} onChange={e => upd(i, "old_price", e.target.value)} /><input className="inp" type="number" placeholder="Offer ₹" value={o.price ?? ""} onChange={e => upd(i, "price", e.target.value)} /></div>
      <div className="flex justify-between"><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={o.active} onChange={e => upd(i, "active", e.target.checked)} /> Show on home</label>
        <button className="text-sm text-red-700" onClick={() => setPromos(promos.filter((_, j) => j !== i))}>Remove</button></div></div>)}
    <button className="btn2 w-fit" onClick={() => setPromos([...promos, { id: Math.random().toString(36).slice(2, 10), offering_id: "", title: "", desc: "", badge: "", old_price: "", price: "", active: true }])}>+ Add offer</button></div>
    <div className="grid h-fit gap-3"><h3 className="font-semibold">Popular tests (jo home par dikhane hain unhe tick karo)</h3>
      <div className="card grid max-h-96 gap-2 overflow-y-auto">{d.tests.map((t: any) => <label key={t.id} className="flex items-center gap-2"><input type="checkbox" checked={pop.includes(t.slug)} onChange={e => setPop(e.target.checked ? [...pop, t.slug] : pop.filter(x => x !== t.slug))} /> {t.name}</label>)}</div>
      <p className="text-xs text-slate-500">Kuch tick nahi kiya to pehle 8 tests dikhenge. Sirf wahi tests dikhte hain jinki kisi lab me price active hai.</p>
      <button className="btn" onClick={() => act("saveHome", { promos, popular: pop })}>Save home page</button></div></div>);
}
function DiscountCard({ d, act }: any) {
  const [pct, setPct] = useState(String(d.discount?.percent ?? 0)); const [on, setOn] = useState(!!d.discount?.active);
  const n = Math.min(Math.max(Number(pct) || 0, 0), 90);
  const loss = on ? d.offers.filter((x: any) => x.is_active && Math.round(x.selling_price * (1 - n / 100)) < x.partner_rate).length : 0;
  return (<div className="card mt-4"><h3 className="font-semibold">Sabhi tests par ek saath discount</h3>
    <p className="text-sm text-slate-500">Chalu karne par search, home aur booking, sab jagah discounted price dikhegi aur usi price par booking hogi. Kisi khaas test ka alag offer neeche banaya ho to wo is discount se upar chalta hai.</p>
    <div className="mt-3 flex flex-wrap items-center gap-3"><input className="inp !w-24" type="number" min={0} max={90} value={pct} onChange={e => setPct(e.target.value)} /><span className="font-semibold">% OFF</span>
      {[10, 20, 30, 40, 50, 60].map(v => <button key={v} className="btn2 !px-3 !py-1" onClick={() => setPct(String(v))}>{v}%</button>)}</div>
    <div className="mt-3 flex flex-wrap items-center gap-4"><label className="flex items-center gap-2"><input type="checkbox" checked={on} onChange={e => setOn(e.target.checked)} /> Discount chalu</label><button className="btn" onClick={() => act("saveDiscount", { percent: n, active: on })}>Save discount</button></div>
    {loss > 0 && <p className="mt-2 text-sm text-red-700">Dhyan: {loss} lab-offerings par {n}% discount ke baad price lab ke partner rate se neeche jayegi (loss).</p>}</div>);
}
function AdminsCard({ d, act, submit }: any) {
  return (<div className="mt-4 grid gap-4 md:grid-cols-2"><form onSubmit={submit("addAdmin")} className="card grid h-fit gap-3"><h3 className="font-semibold">Naya admin banao</h3>
    <p className="text-sm text-slate-500">Us vyakti ko pehle site par Sign up karna hoga. Phir uski email yahan daalo. Admin ko sab kuch dikhta hai, partner rate aur profit bhi.</p>
    <input name="email" type="email" required placeholder="Email" className="inp" /><button className="btn">Make admin</button></form>
    <div className="grid gap-3">{d.admins.map((a: any) => <div key={a.id} className="card flex items-center justify-between !p-4"><div><b>{a.full_name || a.email}</b>{a.id === d.me && <span className="ml-2 text-xs text-slate-500">(aap)</span>}<p className="text-sm text-slate-500">{a.email} · {a.mobile}</p></div>
      {a.id !== d.me && <button className="btn2 text-red-700" onClick={() => confirm("Is vyakti ka admin access hatayein?") && act("removeAdmin", { id: a.id })}>Remove</button>}</div>)}</div></div>);
}
