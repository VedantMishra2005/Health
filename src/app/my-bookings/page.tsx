"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/browser";
export default function MyBookings() {
  const router = useRouter(); const [rows, setRows] = useState<any[] | null>(null);
  useEffect(() => { const sb = supabaseBrowser();
    sb.auth.getSession().then(({ data }) => { if (!data.session) { router.push("/login?next=/my-bookings"); return; }
      sb.from("my_bookings").select("*").order("created_at", { ascending: false }).then((r: any) => setRows(r.data ?? [])); }); }, [router]);
  async function logout() { await supabaseBrowser().auth.signOut(); router.push("/"); }
  if (!rows) return <p className="p-4">Loading...</p>;
  return (<main className="mx-auto max-w-3xl p-4"><div className="flex justify-between"><h1 className="text-2xl font-bold text-[#123047]">My bookings</h1><button onClick={logout} className="text-sm underline">Log out</button></div>
    {rows.length === 0 && <p className="mt-4">No bookings yet. <a className="text-[#0D9488]" href="/tests">Book a test</a></p>}
    <ul className="mt-4 grid gap-3">{rows.map(b => <li key={b.id} className="border rounded-xl p-4"><b>{b.test_name}</b> at {b.lab_name}
      <p className="text-sm">{b.booking_code} · {b.appointment_date}, {b.time_slot} · ₹{b.selling_price}</p>
      <p className="text-sm">Status: {b.status} · Payment: {b.payment_status}</p></li>)}</ul></main>);
}
