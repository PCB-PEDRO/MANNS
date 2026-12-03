"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { ApiError } from "@/lib/api";

export default function LoginPage() {
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setFieldErrors({});

    const trimmedEmail = email.trim();
    const errors: Record<string, string> = {};
    if (!trimmedEmail) {
      errors.email = "Informe seu e-mail.";
    }
    if (!senha) {
      errors.senha = "Informe sua senha.";
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setIsSubmitting(true);
    try {
      await login({ email: trimmedEmail, senha });
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
        setFieldErrors(err.fieldErrors || {});
      } else {
        setErrorMessage("Não foi possível realizar o login. Tente novamente.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#0B0914] text-white flex items-center justify-center p-4 sm:p-6 relative overflow-hidden">
      {/* Glow decorativo de fundo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 -left-32 w-96 h-96 rounded-full bg-[#9D4EDD]/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -right-32 w-96 h-96 rounded-full bg-[#4DE8B3]/10 blur-3xl"
      />

      <div className="w-full max-w-md relative z-10 space-y-6">
        {/* Marca MANNS */}
        <div className="flex flex-col items-center text-center space-y-3">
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

          <div>
            <span className="text-[11px] font-semibold uppercase tracking-widest text-[#4DE8B3] block mb-1">
              Organização Financeira & Acadêmica
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Entrar no MANNS
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400 mt-1">
              Acesse sua conta universitária para acompanhar finanças, RU e biblioteca.
            </p>
          </div>
        </div>

        {/* Cartão de Login */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="rounded-2xl bg-[#131024] border border-white/[0.08] p-6 sm:p-7 shadow-2xl space-y-5"
        >
          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300"
            >
              <AlertCircle size={16} className="text-rose-400 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="login-email"
              className="text-xs font-semibold text-zinc-300 block"
            >
              E-mail
            </label>
            <div className="relative">
              <Mail
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none"
              />
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="seu.email@universidade.edu.br"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-xl bg-[#19152B] border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#4DE8B3] transition-colors"
              />
            </div>
            {fieldErrors.email && (
              <p className="text-[11px] text-rose-400">{fieldErrors.email}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="login-senha"
              className="text-xs font-semibold text-zinc-300 block"
            >
              Senha
            </label>
            <div className="relative">
              <Lock
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none"
              />
              <input
                id="login-senha"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Sua senha"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                className="w-full min-h-[44px] pl-10 pr-12 py-2.5 rounded-xl bg-[#19152B] border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#4DE8B3] transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                className="min-w-[44px] min-h-[44px] absolute right-0 top-1/2 -translate-y-1/2 flex items-center justify-center text-zinc-400 hover:text-white cursor-pointer"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {fieldErrors.senha && (
              <p className="text-[11px] text-rose-400">{fieldErrors.senha}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full min-h-[48px] flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#4DE8B3] text-[#090812] text-sm font-bold shadow-[0_0_24px_rgba(77,232,179,0.28)] hover:brightness-110 active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed transition-all cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                <span>Entrando...</span>
              </>
            ) : (
              <>
                <span>Entrar</span>
                <ArrowRight size={17} />
              </>
            )}
          </button>

          <div className="pt-3 border-t border-white/[0.06] text-center">
            <p className="text-xs text-zinc-400">
              Ainda não tem uma conta?{" "}
              <Link
                href="/cadastro"
                className="font-semibold text-[#D6B2FF] hover:text-white transition-colors"
              >
                Criar conta gratuita
              </Link>
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}
