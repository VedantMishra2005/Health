import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/lib/supabase/server";
import { notifyAdmin } from "@/lib/auth";

const Body = z.object({
  offeringId: z.string().uuid(), promoId: z.string().max(40).optional(), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), slot: z.string().min(3),
  collection: z.enum(["home", "lab"]), payment: z.enum(["full_online", "advance_online", "cash"]),
  patient: z.object({ name: z.string().min(2), mobile: z.string().regex(/^[6-9]\d{9}$/), email: z.string().email().optional().or(z.literal("")), age: z.number().int().min(0).max(120), gender: z.string() }),
  address: z.object({ line1: z.string(), area: z.string(), city: z.string(), pincode: z.string().regex(/^\d{6}$/), landmark: z.string().optional() }).optional(),
  referral: z.object({ source: z.enum(["doctor", "hospital", "self", "other"]), doctor: z.string().optional(), clinic: z.string().optional(), location: z.string().optional() }),
  notes: z.string().max(500).optional(), consent: z.literal(true),
});

export async function POST(req: Request) {
  const token = req.headers.get("authorization")?.replace("Bearer ", "");
  if (!token) return NextResponse.json({ error: "Please log in to book." }, { status: 401 });
  const anon = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
  const { data: u } = await anon.auth.getUser(token);
  if (!u.user) return NextResponse.json({ error: "Session expired. Please log in again." }, { status: 401 });

  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Please check the form.", issues: parsed.error.flatten() }, { status: 400 });
  const b = parsed.data;
  if (b.collection === "home" && !b.address) return NextResponse.json({ error: "Address is required for home collection." }, { status: 400 });

  const db = supabaseAdmin();
  // Price and cost come from the DB, never from the client.
  const { data: o } = await db.from("lab_test_offerings").select("*").eq("id", b.offeringId).eq("is_active", true).single();
  if (!o) return NextResponse.json({ error: "This test is no longer available." }, { status: 404 });
  if ((b.collection === "home" && !o.home_collection) || (b.collection === "lab" && !o.lab_visit))
    return NextResponse.json({ error: "That collection type is not offered for this test." }, { status: 400 });

  const { data: s } = await db.from("platform_settings").select("value").eq("key", "payments").single();
  const cfg = s?.value as any; const enabled: Record<string, boolean> = { full_online: false, advance_online: false, cash: true };
  if (!enabled[b.payment]) return NextResponse.json({ error: "That payment option is unavailable." }, { status: 400 });

  let base = Number(o.selling_price);
  const { data: ds } = await db.from("platform_settings").select("value").eq("key", "discount").maybeSingle();
  const dv = ds?.value as any;
  if (dv?.active) base = Math.round(base * (1 - Math.min(Math.max(Number(dv.percent) || 0, 0), 90) / 100));
  if (b.promoId) {
    const { data: ps } = await db.from("platform_settings").select("value").eq("key", "offers").single();
    const pr = (ps?.value as any[] | undefined)?.find(x => x.id === b.promoId && x.active && x.offering_id === b.offeringId && x.price != null);
    if (!pr) return NextResponse.json({ error: "This offer is no longer available. Please book at the regular price." }, { status: 400 });
    base = Number(pr.price);
  }
  const total = base + (b.collection === "home" ? Number(o.collection_charge) : 0);
  const advance = b.payment === "advance_online" ? Math.round(total * cfg.advance_percent) / 100 : 0;
  const code = "HS-" + new Date().toISOString().slice(2, 10).replace(/-/g, "") + "-" + Math.random().toString(36).slice(2, 7).toUpperCase();

  let referralId: string | null = null;
  const r = b.referral;
  const { data: ref } = await db.from("doctor_referrals").insert({ source: r.source, doctor_name: r.doctor, clinic_name: r.clinic, location: r.location }).select("id").single();
  referralId = ref?.id ?? null;

  const { data: bk, error } = await db.from("bookings").insert({
    booking_code: code, customer_id: u.user.id, offering_id: o.id, appointment_date: b.date, time_slot: b.slot,
    collection_type: b.collection, address: b.address ?? null, referral_id: referralId, notes: b.notes,
    selling_price: total, partner_cost: o.partner_rate, collection_cost: 0, consent_at: new Date().toISOString(),
  }).select("id").single();
  if (error || !bk) return NextResponse.json({ error: "Could not create booking. Please try again." }, { status: 500 });

  await db.from("booking_patients").insert({ booking_id: bk.id, full_name: b.patient.name, mobile: b.patient.mobile, email: b.patient.email || null, age: b.patient.age, gender: b.patient.gender });
  await db.from("payments").insert({ booking_id: bk.id, method: b.payment, mode: "demo", total, advance_amount: advance, status: "pending" });
  await db.from("lab_payables").insert({ booking_id: bk.id, amount: o.partner_rate });
  const { data: nm } = await db.from("public_offerings").select("test_name,lab_name").eq("id", o.id).single();
  const n = await notifyAdmin(`NEW BOOKING ${code}\n${nm?.test_name} @ ${nm?.lab_name}\nPatient: ${b.patient.name} (${b.patient.mobile})\n${b.date} ${b.slot}, ${b.collection === "home" ? "Home: " + b.address?.line1 + ", " + b.address?.area : "Lab visit"}\nTotal Rs ${total} (${b.payment})`);
  await db.from("notification_log").insert({ booking_id: bk.id, event: "new_booking_admin", channel: n.channel, delivered: n.sent, note: n.note });
  return NextResponse.json({ bookingCode: code, total, advance, remaining: total - advance, paymentMode: "demo" });
}
