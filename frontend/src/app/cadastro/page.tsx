"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Building2,
  Eye,
  EyeOff,
  GraduationCap,
  Hash,
  Loader2,
  Lock,
  Mail,
  User,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { ApiError } from "@/lib/api";

export default function CadastroPage() {
  const { register } = useAuth();

  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [universidade, setUniversidade] = useState("");
  const [curso, setCurso] = useState("");
  const [semestre, setSemestre] = useState("");
  const [matriculaRa, setMatriculaRa] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setFieldErrors({});

    const errors: Record<string, string> = {};
    if (!nome.trim()) {
      errors.nome = "O nome é obrigatório.";
    }
    if (!email.trim()) {
      errors.email = "O e-mail é obrigatório.";
    }
    if (senha.length < 6) {
      errors.senha = "A senha deve ter pelo menos 6 caracteres.";
    }
    if (confirmarSenha !== senha) {
      errors.confirmarSenha = "As senhas não coincidem.";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setIsSubmitting(true);
    try {
      await register({
        nome: nome.trim(),
        email: email.trim(),
        senha,
        universidade: universidade.trim() || null,
        curso: curso.trim() || null,
        semestre: semestre.trim() || null,
        matriculaRa: matriculaRa.trim() || null,
      });
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
        setFieldErrors(err.fieldErrors || {});
      } else {
        setErrorMessage("Não foi possível concluir o cadastro. Tente novamente.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#0B0914] text-white flex items-center justify-center p-4 sm:p-6 relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 -right-32 w-96 h-96 rounded-full bg-[#00E5FF]/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -left-32 w-96 h-96 rounded-full bg-[#9D4EDD]/15 blur-3xl"
      />

      <div className="w-full max-w-xl relative z-10 space-y-6 my-4">
        {/* Cabeçalho */}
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
            <span className="text-[11px] font-semibold uppercase tracking-widest text-[#D6B2FF] block mb-1">
              Criar Conta Estudantil
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Comece no MANNS
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400 mt-1">
              Suas categorias iniciais serão configuradas automaticamente ao criar a conta.
            </p>
          </div>
        </div>

        {/* Formulário */}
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5 sm:col-span-2">
              <label
                htmlFor="cad-nome"
                className="text-xs font-semibold text-zinc-300 block"
              >
                Nome completo *
              </label>
              <div className="relative">
                <User
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none"
                />
                <input
                  id="cad-nome"
                  type="text"
                  placeholder="Ex: Pedro Vinicius"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-xl bg-[#19152B] border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#D6B2FF] transition-colors"
                />
              </div>
              {fieldErrors.nome && (
                <p className="text-[11px] text-rose-400">{fieldErrors.nome}</p>
              )}
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label
                htmlFor="cad-email"
                className="text-xs font-semibold text-zinc-300 block"
              >
                E-mail *
              </label>
              <div className="relative">
                <Mail
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none"
                />
                <input
                  id="cad-email"
                  type="email"
                  autoComplete="email"
                  placeholder="pedro@ufal.br"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-xl bg-[#19152B] border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#D6B2FF] transition-colors"
                />
              </div>
              {fieldErrors.email && (
                <p className="text-[11px] text-rose-400">{fieldErrors.email}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="cad-senha"
                className="text-xs font-semibold text-zinc-300 block"
              >
                Senha *
              </label>
              <div className="relative">
                <Lock
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none"
                />
                <input
                  id="cad-senha"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Mínimo 6 caracteres"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  className="w-full min-h-[44px] pl-10 pr-12 py-2.5 rounded-xl bg-[#19152B] border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#D6B2FF] transition-colors"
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

            <div className="space-y-1.5">
              <label
                htmlFor="cad-confirmar-senha"
                className="text-xs font-semibold text-zinc-300 block"
              >
                Confirmar senha *
              </label>
              <div className="relative">
                <Lock
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none"
                />
                <input
                  id="cad-confirmar-senha"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Repita a senha"
                  value={confirmarSenha}
                  onChange={(e) => setConfirmarSenha(e.target.value)}
                  className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-xl bg-[#19152B] border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#D6B2FF] transition-colors"
                />
              </div>
              {fieldErrors.confirmarSenha && (
                <p className="text-[11px] text-rose-400">
                  {fieldErrors.confirmarSenha}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="cad-universidade"
                className="text-xs font-semibold text-zinc-300 block"
              >
                Universidade
              </label>
              <div className="relative">
                <Building2
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none"
                />
                <input
                  id="cad-universidade"
                  type="text"
                  placeholder="Ex: UFAL"
                  value={universidade}
                  onChange={(e) => setUniversidade(e.target.value)}
                  className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-xl bg-[#19152B] border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#D6B2FF] transition-colors"
                />
              </div>
              {fieldErrors.universidade && (
                <p className="text-[11px] text-rose-400">
                  {fieldErrors.universidade}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="cad-curso"
                className="text-xs font-semibold text-zinc-300 block"
              >
                Curso
              </label>
              <div className="relative">
                <GraduationCap
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none"
                />
                <input
                  id="cad-curso"
                  type="text"
                  placeholder="Ex: Ciência da Computação"
                  value={curso}
                  onChange={(e) => setCurso(e.target.value)}
                  className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-xl bg-[#19152B] border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#D6B2FF] transition-colors"
                />
              </div>
              {fieldErrors.curso && (
                <p className="text-[11px] text-rose-400">{fieldErrors.curso}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="cad-semestre"
                className="text-xs font-semibold text-zinc-300 block"
              >
                Semestre
              </label>
              <div className="relative">
                <BookOpen
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none"
                />
                <input
                  id="cad-semestre"
                  type="text"
                  placeholder="Ex: 5º Semestre"
                  value={semestre}
                  onChange={(e) => setSemestre(e.target.value)}
                  className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-xl bg-[#19152B] border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#D6B2FF] transition-colors"
                />
              </div>
              {fieldErrors.semestre && (
                <p className="text-[11px] text-rose-400">
                  {fieldErrors.semestre}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="cad-matricula"
                className="text-xs font-semibold text-zinc-300 block"
              >
                Matrícula / RA
              </label>
              <div className="relative">
                <Hash
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none"
                />
                <input
                  id="cad-matricula"
                  type="text"
                  placeholder="Ex: 2024018492"
                  value={matriculaRa}
                  onChange={(e) => setMatriculaRa(e.target.value)}
                  className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-xl bg-[#19152B] border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#D6B2FF] transition-colors"
                />
              </div>
              {fieldErrors.matriculaRa && (
                <p className="text-[11px] text-rose-400">
                  {fieldErrors.matriculaRa}
                </p>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full min-h-[48px] flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#4DE8B3] text-[#090812] text-sm font-bold shadow-[0_0_24px_rgba(77,232,179,0.28)] hover:brightness-110 active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed transition-all cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                <span>Criando conta...</span>
              </>
            ) : (
              <>
                <span>Criar conta e entrar</span>
                <ArrowRight size={17} />
              </>
            )}
          </button>

          <div className="pt-3 border-t border-white/[0.06] text-center">
            <p className="text-xs text-zinc-400">
              Já possui uma conta?{" "}
              <Link
                href="/login"
                className="font-semibold text-[#4DE8B3] hover:text-white transition-colors"
              >
                Fazer login
              </Link>
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}
