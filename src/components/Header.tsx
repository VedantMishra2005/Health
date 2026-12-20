"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { HeartPulse, Menu, X } from "lucide-react";
import { SUPPORT_PHONE, SUPPORT_TEL } from "@/lib/site";
import { supabaseBrowser } from "@/lib/supabase/browser";
export default function Header() {
  const router = useRouter(); const [open, setOpen] = useState(false); const [user, setUser] = useState<string | null>(null); const [role, setRole] = useState<string | null>(null);
  useEffect(() => {
    const sb = supabaseBrowser();
    const sync = async (uid: string | null) => { setUser(uid); if (!uid) { setRole(null); return; } const { data } = await sb.from("profiles").select("role").eq("id", uid).single(); setRole(data?.role ?? null); };
    sb.auth.getSession().then(({ data }) => sync(data.session?.user.id ?? null));
    const { data: sub } = sb.auth.onAuthStateChange((_e, s) => { sync(s?.user.id ?? null); });
    return () => sub.subscription.unsubscribe();
  }, []);
  async function logout() { await supabaseBrowser().auth.signOut(); setOpen(false); router.push("/"); }
  const go = () => setOpen(false);
  const link = "block whitespace-nowrap rounded-lg px-3 py-3 hover:bg-white/10 md:py-1.5";
  const links = (<>
    <Link href="/" onClick={go} className={link}>Home</Link>
    <Link href="/tests" onClick={go} className={link}>Book a Test</Link>
    <a href={SUPPORT_TEL} className={link}>Call {SUPPORT_PHONE}</a>
    {user && <Link href="/my-bookings" onClick={go} className={link}>My Bookings</Link>}
    {role === "admin" && <Link href="/admin" onClick={go} className="block whitespace-nowrap rounded-lg bg-[#0D9488] px-3 py-3 font-semibold md:py-1.5">Admin Panel</Link>}
    {role === "staff" && <Link href="/staff" onClick={go} className="block whitespace-nowrap rounded-lg bg-[#0D9488] px-3 py-3 font-semibold md:py-1.5">My Collections</Link>}
    {!user && <><Link href="/login" onClick={go} className={link}>Login</Link><Link href="/register" onClick={go} className="block whitespace-nowrap rounded-lg bg-[#0D9488] px-4 py-3 text-center font-semibold md:py-1.5">Sign up</Link></>}
    {user && <button onClick={logout} className={link + " w-full text-left"}>Logout</button>}
  </>);
  return (<header className="sticky top-0 z-30 bg-[#123047] text-white"><nav className="mx-auto flex max-w-6xl items-center justify-between p-4">
    <Link href="/" className="flex items-center gap-2 text-lg font-extrabold tracking-tight"><span className="grid h-8 w-8 place-items-center rounded-lg bg-[#0D9488]"><HeartPulse size={18} /></span>HEALTHSETU</Link>
    <div className="hidden items-center gap-1 text-sm md:flex">{links}</div>
    <button aria-label="Menu" onClick={() => setOpen(!open)} className="rounded-lg p-2 hover:bg-white/10 md:hidden">{open ? <X /> : <Menu />}</button></nav>
    {open && <div className="grid gap-1 border-t border-white/10 px-4 pb-4 pt-2 md:hidden">{links}</div>}</header>);
}
