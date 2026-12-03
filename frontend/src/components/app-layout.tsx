"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Loader2 } from "lucide-react";
import Sidebar from "@/components/sidebar";
import MobileHeader from "@/components/MobileHeader";
import MobileBottomNav from "@/components/MobileBottomNav";
import { useAuth } from "@/contexts/AuthContext";

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuth();

  const isAuthPage = pathname === "/login" || pathname === "/cadastro";
  const isHelpPage = pathname === "/ajuda" || pathname?.startsWith("/ajuda");

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated && !isAuthPage) {
      router.replace("/login");
    } else if (isAuthenticated && isAuthPage) {
      router.replace("/");
    }
  }, [isAuthenticated, isAuthPage, isLoading, router]);

  const handleBack = (e: React.MouseEvent) => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      e.preventDefault();
      router.back();
    }
  };

  if (isLoading || (!isAuthenticated && !isAuthPage) || (isAuthenticated && isAuthPage)) {
    return (
      <div className="min-h-screen w-full bg-[#0B0914] text-white flex flex-col items-center justify-center gap-4 p-6">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#9D4EDD] to-[#00E5FF] p-[1.5px] shadow-[0_0_24px_rgba(157,78,221,0.35)]">
          <div className="relative w-full h-full bg-[#131024] rounded-[14px] overflow-hidden">
            <Image
              src="/logo.png"
              alt="Logo MANNS"
              fill
              sizes="56px"
              className="object-cover"
              priority
            />
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs font-medium text-zinc-400">
          <Loader2 size={16} className="animate-spin text-[#4DE8B3]" />
          <span>Carregando sessão MANNS...</span>
        </div>
      </div>
    );
  }

  if (isAuthPage) {
    return <main className="min-h-screen w-full">{children}</main>;
  }

  if (isHelpPage) {
    return (
      <div className="min-h-screen w-full bg-[#0B0914] text-white flex flex-col">
        {/* Barra Superior em largura total com o Botão de Voltar no Canto Superior Esquerdo */}
        <header className="sticky top-0 z-50 w-full border-b border-white/[0.08] bg-[#0B0914]/90 backdrop-blur-md px-4 sm:px-10 py-3.5 flex items-center justify-between">
          <Link
            href="/"
            onClick={handleBack}
            className="inline-flex items-center gap-2.5 min-h-[44px] px-4 py-2.5 rounded-xl border border-[#9D4EDD]/40 bg-[#131024] hover:bg-[#1C1832] hover:border-[#D6B2FF] text-white text-sm font-semibold transition-all group shadow-lg shadow-[#9D4EDD]/10 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-[#D6B2FF] group-hover:-translate-x-1 transition-transform" />
            <span>Voltar</span>
          </Link>

          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <span className="font-semibold text-white">MANNS</span>
            <span>/</span>
            <span className="text-[#D6B2FF]">Central de Ajuda</span>
          </div>
        </header>

        <main className="flex-1 w-full p-4 sm:p-8 max-w-7xl mx-auto transition-all">
          {children}
        </main>
      </div>
    );
  }

  return (
    <>
      <MobileHeader />
      <Sidebar />
      <main className="flex-1 w-full p-4 pt-20 pb-28 md:ml-64 md:p-8 md:pt-8 md:pb-10">
        {children}
      </main>
      <MobileBottomNav />
    </>
  );
}
