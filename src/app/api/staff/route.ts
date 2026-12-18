import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/server";
import { who } from "@/lib/auth";
export async function POST(req: Request) {
  const me = await who(req); if (!me || me.role !== "staff") return NextResponse.json({ error: "Staff access required" }, { status: 403 });
  const b = await req.json(); const db = supabaseAdmin();
  if (b.action === "status") {
    const { data: a } = await db.from("collection_assignments").select("booking_id").eq("id", b.id).eq("staff_id", me.id).single();
    if (!a) return NextResponse.json({ error: "Not your booking" }, { status: 403 });
    if (!["sample_collected", "handed_over"].includes(b.status)) return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    await db.from("collection_assignments").update({ status: b.status, notes: b.notes ?? null, updated_at: new Date().toISOString() }).eq("id", b.id);
    await db.from("bookings").update({ status: b.status }).eq("id", a.booking_id);
    return NextResponse.json({ ok: true });
  }
  // No cost/price columns selected for staff.
  const { data } = await db.from("collection_assignments").select("id,status,notes,bookings(booking_code,appointment_date,time_slot,collection_type,address,booking_patients(full_name,mobile,age,gender),lab_test_offerings(diagnostic_tests(name),laboratories(name)))").eq("staff_id", me.id).order("updated_at", { ascending: false });
  return NextResponse.json({ items: data ?? [] });
}
