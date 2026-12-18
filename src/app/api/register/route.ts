import { NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase/server";
const Body = z.object({ name: z.string().min(2), mobile: z.string().regex(/^[6-9]\d{9}$/), email: z.string().email(), password: z.string().min(6) });
export async function POST(req: Request) {
  const p = Body.safeParse(await req.json());
  if (!p.success) return NextResponse.json({ error: "Please check name, 10-digit mobile, email and password (min 6)." }, { status: 400 });
  const { error } = await supabaseAdmin().auth.admin.createUser({ email: p.data.email, password: p.data.password, email_confirm: true, user_metadata: { full_name: p.data.name, mobile: p.data.mobile } });
  if (error) return NextResponse.json({ error: /already/i.test(error.message) ? "This email is already registered. Please log in." : error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
