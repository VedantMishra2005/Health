import { createClient } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/lib/supabase/server";
export async function who(req: Request) {
  const t = req.headers.get("authorization")?.replace("Bearer ", ""); if (!t) return null;
  const a = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
  const { data } = await a.auth.getUser(t); if (!data.user) return null;
  const { data: p } = await supabaseAdmin().from("profiles").select("role,full_name,mobile").eq("id", data.user.id).single();
  return p ? { id: data.user.id, ...p } : null;
}
export async function notifyAdmin(text: string) {
  const ok: string[] = [], notes: string[] = [];
  const t = process.env.TELEGRAM_BOT_TOKEN, c = process.env.TELEGRAM_CHAT_ID;
  if (t && c) { try { const r = await fetch(`https://api.telegram.org/bot${t}/sendMessage`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chat_id: c, text }), signal: AbortSignal.timeout(5000) });
    if (r.ok) ok.push("telegram"); else notes.push("telegram error " + r.status); } catch { notes.push("telegram failed"); } }
  const ph = process.env.CALLMEBOT_PHONE, key = process.env.CALLMEBOT_APIKEY;
  if (ph && key) { try { const r = await fetch(`https://api.callmebot.com/whatsapp.php?phone=${ph}&text=${encodeURIComponent(text)}&apikey=${key}`, { signal: AbortSignal.timeout(5000) });
    if (r.ok) ok.push("whatsapp"); else notes.push("whatsapp error " + r.status); } catch { notes.push("whatsapp failed"); } }
  if (!(t && c) && !(ph && key)) notes.push("No WhatsApp/Telegram configured");
  return { sent: ok.length > 0, channel: ok.join("+") || "none", note: [...ok, ...notes].join("; ") };
}
