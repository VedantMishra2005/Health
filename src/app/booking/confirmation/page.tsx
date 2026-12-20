"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
function C() {
  const p = useSearchParams(); const g = (k: string) => p.get(k) ?? "";
  const rows: [string, string][] = [["Booking ID", g("code")], ["Test", g("test")], ["Laboratory", g("lab")], ["Appointment", `${g("date")}, ${g("slot")}`],
    ["Collection", g("type") === "home" ? "Home collection" : "Lab visit"], ["Payment option", g("pay").replace("_", " ")], ["Total", "₹" + g("total")],
    ...(Number(g("advance")) > 0 ? [["Advance", "₹" + g("advance")], ["Remaining", "₹" + g("remaining")]] as [string, string][] : []), ["Status", "Pending confirmation"]];
  return (<main className="mx-auto max-w-lg p-4"><h1 className="text-2xl font-bold text-green-700">Booking received</h1>
    <dl className="mt-4 border rounded-xl divide-y">{rows.map(([k, v]) => <div key={k} className="flex justify-between p-3"><dt>{k}</dt><dd className="font-medium">{v}</dd></div>)}</dl>
    <div className="mt-4 flex gap-3"><button onClick={() => window.print()} className="border rounded-lg px-4 py-2">Print receipt</button>
      <a href="tel:+918303075860" className="btn2">Call support</a><a href="/my-bookings" className="bg-[#0D9488] text-white rounded-lg px-4 py-2">View my bookings</a></div></main>);
}
export default function Page() { return <Suspense fallback={null}><C /></Suspense>; }
