import "./globals.css";
import Link from "next/link";
import { MessageCircle, Phone } from "lucide-react";
import NavProgress from "@/components/NavProgress";
import { SUPPORT_PHONE, SUPPORT_TEL } from "@/lib/site";
import Header from "@/components/Header";
export const metadata = { title: "HEALTHSETU - One App. Every Healthcare Need.", description: "Compare lab tests and book home sample collection in Lucknow." };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="en"><body className="text-[#263238] bg-white">
    <NavProgress />
    <Header />
    {children}
    <a href={SUPPORT_TEL} aria-label="Call us" className="fixed bottom-5 left-5 z-30 grid h-14 w-14 place-items-center rounded-full bg-[#0D9488] text-white shadow-xl"><Phone /></a>
    {process.env.NEXT_PUBLIC_WHATSAPP_NUMBER && <a href={`https://wa.me/${process.env.NEXT_PUBLIC_WHATSAPP_NUMBER}?text=Hi%20HEALTHSETU`} target="_blank" aria-label="WhatsApp" className="fixed bottom-5 right-5 z-30 grid h-14 w-14 place-items-center rounded-full bg-[#25D366] text-white shadow-xl"><MessageCircle /></a>}
    <footer className="mt-20 bg-[#123047] text-slate-300 p-8 text-sm"><div className="mx-auto max-w-6xl"><b className="text-white">HEALTHSETU</b> · Lucknow, Uttar Pradesh<p className="mt-2">Koi dikkat ya sawal ho to call karein: <a href={SUPPORT_TEL} className="font-bold text-white underline">{SUPPORT_PHONE}</a></p><p className="mt-2">Tests are processed by partner laboratories. HEALTHSETU does not provide diagnosis or medical advice.</p></div></footer>
  </body></html>);
}
