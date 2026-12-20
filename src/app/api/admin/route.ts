import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase/server";
import { who, notifyAdmin } from "@/lib/auth";
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") + "-" + Math.random().toString(36).slice(2, 5);
const num = (v: any) => Number(v) || 0;
export async function POST(req: Request) {
  const me = await who(req); if (!me || me.role !== "admin") return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  const b = await req.json(); const db = supabaseAdmin(); let r: any = null;
  const log = (action: string, entity: string, id: string) => db.from("admin_audit_logs").insert({ actor_id: me.id, action, entity, entity_id: id });
  switch (b.action) {
    case "overview": {
      const [bk, labs, tests, offers, staff, st, lg] = await Promise.all([
        db.from("bookings").select("*,booking_patients(*),payments(status,method,advance_amount),collection_assignments(staff_id,status),lab_test_offerings(diagnostic_tests(name),laboratories(name))").order("created_at", { ascending: false }).limit(200),
        db.from("laboratories").select("*").is("archived_at", null).order("created_at"),
        db.from("diagnostic_tests").select("*,test_categories(name)").is("archived_at", null).order("name"),
        db.from("lab_test_offerings").select("*,diagnostic_tests(name),laboratories(name)").order("created_at", { ascending: false }),
        db.from("collection_staff").select("id,qualification,profiles(full_name,mobile)"), db.from("platform_settings").select("key,value").in("key", ["offers", "popular", "discount"]), db.from("notification_log").select("event,channel,delivered,note,created_at,bookings(booking_code)").order("created_at", { ascending: false }).limit(50)]);
      const sv = (k: string, def: any) => st.data?.find((x: any) => x.key === k)?.value ?? def;
      const { data: us } = await db.auth.admin.listUsers({ page: 1, perPage: 1000 });
      const { data: ad } = await db.from("profiles").select("id,full_name,mobile").eq("role", "admin");
      return NextResponse.json({ me: me.id, admins: (ad ?? []).map((a: any) => ({ ...a, email: us?.users.find(u => u.id === a.id)?.email })), discount: sv("discount", { percent: 0, active: false }), bookings: bk.data ?? [], labs: labs.data ?? [], tests: tests.data ?? [], offers: offers.data ?? [], staff: staff.data ?? [], promos: sv("offers", []), popular: sv("popular", []), logs: lg.data ?? [] });
    }
    case "addLab": r = await db.from("laboratories").insert({ slug: slug(b.name), name: b.name, location: b.location, address: b.address, phone: b.phone, accreditation_info: b.accreditation || null }).select("id").single(); break;
    case "toggleLab": r = await db.from("laboratories").update({ is_active: !!b.value }).eq("id", b.id); break;
    case "deleteLab": r = await db.from("laboratories").update({ archived_at: new Date().toISOString(), is_active: false }).eq("id", b.id); break;
    case "saveHome": {
      const promos = (Array.isArray(b.promos) ? b.promos : []).slice(0, 10).map((o: any) => ({ id: String(o.id || Math.random().toString(36).slice(2, 10)), offering_id: String(o.offering_id || "").slice(0, 40), title: String(o.title || "").slice(0, 60), desc: String(o.desc || "").slice(0, 120), badge: String(o.badge || "").slice(0, 20), old_price: o.old_price === "" || o.old_price == null ? null : num(o.old_price), price: o.price === "" || o.price == null ? null : num(o.price), active: !!o.active }));
      const popular = (Array.isArray(b.popular) ? b.popular : []).map(String).slice(0, 12);
      r = await db.from("platform_settings").upsert([{ key: "offers", value: promos }, { key: "popular", value: popular }]); break; }
    case "updateLab": r = await db.from("laboratories").update({ name: b.name, location: b.location, address: b.address, phone: b.phone, accreditation_info: b.accreditation || null }).eq("id", b.id); break;
    case "updateTest": {
      let cid: string | null = null;
      if (b.category) { const c = await db.from("test_categories").upsert({ name: b.category }, { onConflict: "name" }).select("id").single(); cid = c.data?.id ?? null; }
      r = await db.from("diagnostic_tests").update({ name: b.name, category_id: cid, sample_type: b.sample_type, preparation: b.preparation, description: b.description }).eq("id", b.id); break; }
    case "deleteTest": r = await db.from("diagnostic_tests").update({ archived_at: new Date().toISOString(), is_active: false }).eq("id", b.id); break;
    case "reschedule": r = await db.from("bookings").update({ appointment_date: b.date, time_slot: b.slot, updated_at: new Date().toISOString() }).eq("id", b.id); break;
    case "purgeDemo": {
      const { data: labs } = await db.from("laboratories").select("id").eq("is_demo", true); const ids = (labs ?? []).map((x: any) => x.id);
      if (ids.length) {
        const { data: offs } = await db.from("lab_test_offerings").select("id").in("lab_id", ids); const oids = (offs ?? []).map((x: any) => x.id);
        if (oids.length) {
          const { data: bks } = await db.from("bookings").select("id").in("offering_id", oids); const bids = (bks ?? []).map((x: any) => x.id);
          if (bids.length) { await db.from("notification_log").delete().in("booking_id", bids); await db.from("support_requests").delete().in("booking_id", bids); await db.from("bookings").delete().in("id", bids); }
          const { data: ps } = await db.from("platform_settings").select("value").eq("key", "offers").maybeSingle();
          if (ps) await db.from("platform_settings").upsert({ key: "offers", value: (ps.value as any[]).filter(x => !oids.includes(x.offering_id)) });
        }
        r = await db.from("laboratories").delete().in("id", ids);
      } break; }
    case "addTest": {
      const ex = await db.from("diagnostic_tests").select("id").ilike("name", String(b.name).trim()).is("archived_at", null).maybeSingle();
      if (ex.data) return NextResponse.json({ error: "Ye test pehle se hai. 'Set lab price' se uski price daalo." }, { status: 400 });
      let cid: string | null = null;
      if (b.category) { const c = await db.from("test_categories").upsert({ name: b.category }, { onConflict: "name" }).select("id").single(); cid = c.data?.id ?? null; }
      r = await db.from("diagnostic_tests").insert({ slug: slug(b.name), name: b.name, category_id: cid, sample_type: b.sample_type, preparation: b.preparation, description: b.description }).select("id").single(); break; }
    case "saveOffering":
      r = await db.from("lab_test_offerings").upsert({ lab_id: b.lab_id, test_id: b.test_id, partner_rate: num(b.partner_rate), selling_price: num(b.selling_price), collection_charge: num(b.collection_charge), report_hours: num(b.report_hours) || 24, is_active: true }, { onConflict: "lab_id,test_id" }); break;
    case "updateOffering": r = await db.from("lab_test_offerings").update({ partner_rate: num(b.partner_rate), selling_price: num(b.selling_price), report_hours: num(b.report_hours) || 24 }).eq("id", b.id); break;
    case "toggleOffering": r = await db.from("lab_test_offerings").update({ is_active: !!b.value }).eq("id", b.id); break;
    case "testAlert": { const n = await notifyAdmin("HEALTHSETU test alert. Agar ye message aaya to alerts sahi chal rahe hain."); return NextResponse.json({ ok: true, sent: n.sent, note: n.note }); }
    case "saveDiscount": r = await db.from("platform_settings").upsert({ key: "discount", value: { percent: Math.min(Math.max(num(b.percent), 0), 90), active: !!b.active } }); break;
    case "addAdmin": {
      const { data: us } = await db.auth.admin.listUsers({ page: 1, perPage: 1000 });
      const u = us?.users.find(x => x.email?.toLowerCase() === String(b.email).trim().toLowerCase());
      if (!u) return NextResponse.json({ error: "No account with this email. Ask them to sign up first." }, { status: 400 });
      r = await db.from("profiles").update({ role: "admin" }).eq("id", u.id); break; }
    case "removeAdmin":
      if (b.id === me.id) return NextResponse.json({ error: "You cannot remove yourself." }, { status: 400 });
      r = await db.from("profiles").update({ role: "customer" }).eq("id", b.id); break;
    case "addStaff": {
      const { data: us } = await db.auth.admin.listUsers({ page: 1, perPage: 1000 });
      const u = us?.users.find(x => x.email?.toLowerCase() === String(b.email).toLowerCase());
      if (!u) return NextResponse.json({ error: "No account with this email. Ask them to register first." }, { status: 400 });
      await db.from("profiles").update({ role: "staff" }).eq("id", u.id);
      r = await db.from("collection_staff").upsert({ id: u.id, qualification: b.qualification, is_active: true }); break; }
    case "assign":
      await db.from("collection_assignments").delete().eq("booking_id", b.booking_id);
      r = await db.from("collection_assignments").insert({ booking_id: b.booking_id, staff_id: b.staff_id });
      await db.from("bookings").update({ status: "collection_assigned", updated_at: new Date().toISOString() }).eq("id", b.booking_id); break;
    case "setStatus":
      r = await db.from("bookings").update({ status: b.status, updated_at: new Date().toISOString() }).eq("id", b.id);
      await db.from("collection_assignments").update({ status: b.status }).eq("booking_id", b.id); break;
    case "setPayment": r = await db.from("payments").update({ status: b.status }).eq("booking_id", b.id); break;
    default: return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  }
  if (r?.error) return NextResponse.json({ error: r.error.message }, { status: 400 });
  revalidateTag("offers"); revalidatePath("/");
  await log(b.action, "admin", String(b.id ?? b.booking_id ?? ""));
  return NextResponse.json({ ok: true });
}
