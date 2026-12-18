"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabase/browser";
export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter(); const [err, setErr] = useState(""); const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(e: any) {
    e.preventDefault(); setErr(""); setMsg(""); setBusy(true);
    const d = new FormData(e.target); const email = String(d.get("email")); const password = String(d.get("password"));
    const sb = supabaseBrowser();
    if (mode === "register") {
      const res = await fetch("/api/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: d.get("name"), mobile: d.get("mobile"), email, password }) });
      const j = await res.json();
      if (!res.ok) setErr(j.error); else { const { error } = await sb.auth.signInWithPassword({ email, password }); if (error) setErr(error.message); else router.push("/tests"); }
    } else {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) setErr("Wrong email or password."); else router.push(new URLSearchParams(location.search).get("next") || "/my-bookings");
    }
    setBusy(false);
  }
  const inp = "inp";
  return (<main className="mx-auto max-w-sm p-4 mt-8"><h1 className="text-2xl font-bold text-[#123047] mb-4">{mode === "login" ? "Log in" : "Create account"}</h1>
    <form onSubmit={submit} className="grid gap-3">
      {mode === "register" && <><input name="name" required placeholder="Full name" className={inp} /><input name="mobile" required pattern="[6-9][0-9]{9}" placeholder="10-digit mobile" className={inp} /></>}
      <input name="email" type="email" required placeholder="Email" className={inp} />
      <input name="password" type="password" required minLength={6} placeholder="Password (min 6)" className={inp} />
      {err && <p className="text-red-700 text-sm">{err}</p>}{msg && <p className="text-green-700 text-sm">{msg}</p>}
      <button disabled={busy} className="bg-[#0D9488] text-white rounded-lg p-3 disabled:opacity-60">{busy ? "Please wait..." : mode === "login" ? "Log in" : "Create account"}</button></form>
    <p className="mt-4 text-sm">{mode === "login" ? <>New here? <Link className="text-[#0D9488]" href="/register">Create account</Link></> : <>Have an account? <Link className="text-[#0D9488]" href="/login">Log in</Link></>}</p></main>);
}
