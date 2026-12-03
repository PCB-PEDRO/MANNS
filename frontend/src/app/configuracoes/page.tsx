"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useTheme, type Theme } from "@/components/theme-provider";
import { useAuth } from "@/contexts/AuthContext";
import { ApiError } from "@/lib/api";
import {
  ACCOUNT_COLOR_OPTIONS,
  formatContaTipoLabel,
  parseBrlNumber,
} from "@/lib/accountPrefs";
import {
  cartoesApi,
  categoriasApi,
  contasApi,
  extractErrorInfo,
  formatCurrency,
} from "@/lib/services";
import type {
  CartaoCreditoResponse,
  CategoriaResponse,
  ContaResponse,
} from "@/types/api";
import {
  User,
  Bell,
  Landmark,
  ShieldCheck,
  CheckCircle2,
  X,
  Eye,
  EyeOff,
  KeyRound,
  Download,
  AlertTriangle,
  Plus,
  LogOut,
  Sliders,
  Check,
  Sun,
  Moon,
  CreditCard,
  ExternalLink,
} from "lucide-react";
import GlassModal from "@/components/GlassModal";

type ConfigTab =
  | "perfil"
  | "preferencias"
  | "notificacoes"
  | "conexoes"
  | "seguranca";

interface LocalUserPrefs {
  hideBalances: boolean;
  currency: "BRL" | "USD" | "EUR";
  budgetCycleDay: string;
  dateFormat: "DD/MM/AAAA" | "AAAA-MM-DD";
  notifyDueDates: boolean;
  notifyScholarship: boolean;
  notifyBudgetLimit: boolean;
  notifyLibraryDue: boolean;
  notifyArticles: boolean;
}

const DEFAULT_LOCAL_PREFS: LocalUserPrefs = {
  hideBalances: false,
  currency: "BRL",
  budgetCycleDay: "Dia 01",
  dateFormat: "DD/MM/AAAA",
  notifyDueDates: true,
  notifyScholarship: true,
  notifyBudgetLimit: true,
  notifyLibraryDue: true,
  notifyArticles: false,
};

function readLocalPrefs(key: string): LocalUserPrefs {
  if (typeof window === "undefined") return { ...DEFAULT_LOCAL_PREFS };
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return { ...DEFAULT_LOCAL_PREFS };
    const parsed = JSON.parse(raw) as Partial<LocalUserPrefs>;
    return {
      ...DEFAULT_LOCAL_PREFS,
      ...parsed,
    };
  } catch {
    return { ...DEFAULT_LOCAL_PREFS };
  }
}

function writeLocalPrefs(key: string, prefs: LocalUserPrefs): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function formatMemberSince(isoDate: string | null | undefined): string {
  if (!isoDate) return "Conta estudantil ativa";
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return "Conta estudantil ativa";
  const formatted = parsed.toLocaleDateString("pt-BR", {
    month: "short",
    year: "numeric",
  });
  return `Membro desde ${formatted.replace(".", "")}`;
}

export default function ConfiguracoesPage() {
  const { theme, setTheme } = useTheme();
  const { user, updateProfile, logout } = useAuth();

  const userKey = user?.id || "guest";
  const prefsStorageKey = `manns-config-prefs:${userKey}`;

  // 1. Navegação de Abas
  const [activeTab, setActiveTab] = useState<ConfigTab>("perfil");

  // 2. Estados de Perfil (sincronizados com o usuário autenticado)
  const [userName, setUserName] = useState(() => user?.nome ?? "");
  const [university, setUniversity] = useState(
    () => user?.universidade ?? ""
  );
  const [course, setCourse] = useState(() => user?.curso ?? "");
  const [semester, setSemester] = useState(() => user?.semestre ?? "");
  const [studentId, setStudentId] = useState(() => user?.matriculaRa ?? "");
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isSavingTheme, setIsSavingTheme] = useState(false);

  const userEmail = user?.email ?? "";

  useEffect(() => {
    if (!user) return;
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      setUserName(user.nome ?? "");
      setUniversity(user.universidade ?? "");
      setCourse(user.curso ?? "");
      setSemester(user.semestre ?? "");
      setStudentId(user.matriculaRa ?? "");
    });
    return () => {
      active = false;
    };
  }, [user]);

  const initials =
    (userName || user?.nome || "Estudante")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || "")
      .join("") || "MN";

  // 3. Preferências e Notificações persistidas em localStorage por user.id
  const [localPrefs, setLocalPrefs] = useState<LocalUserPrefs>(() => ({
    ...DEFAULT_LOCAL_PREFS,
  }));

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      setLocalPrefs(readLocalPrefs(prefsStorageKey));
    });
    return () => {
      active = false;
    };
  }, [prefsStorageKey]);

  const updateLocalPref = <K extends keyof LocalUserPrefs>(
    field: K,
    value: LocalUserPrefs[K],
    toastText?: string
  ) => {
    setLocalPrefs((prev) => {
      const next = { ...prev, [field]: value };
      writeLocalPrefs(prefsStorageKey, next);
      return next;
    });
    if (toastText) {
      showToast(toastText);
    }
  };

  // 4. Dados Reais de Contas, Cartões e Categorias
  const [contas, setContas] = useState<ContaResponse[]>([]);
  const [cartoes, setCartoes] = useState<CartaoCreditoResponse[]>([]);
  const [categorias, setCategorias] = useState<CategoriaResponse[]>([]);
  const [loadingFinance, setLoadingFinance] = useState(true);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.all([
      contasApi.listar(),
      cartoesApi.listar(),
      categoriasApi.listar(),
    ])
      .then(([contasRes, cartoesRes, categoriasRes]) => {
        if (!active) return;
        setContas(contasRes);
        setCartoes(cartoesRes);
        setCategorias(categoriasRes);
      })
      .catch(() => {
        if (!active) return;
      })
      .finally(() => {
        if (active) setLoadingFinance(false);
      });
    return () => {
      active = false;
    };
  }, [refreshTick]);

  // 5. Modal de Nova Conta Bancária Real
  const [showNewAccountModal, setShowNewAccountModal] = useState(false);
  const [newAccountName, setNewAccountName] = useState("");
  const [newAccountType, setNewAccountType] = useState<
    "CORRENTE" | "POUPANCA" | "UNIVERSITARIA"
  >("CORRENTE");
  const [newAccountBalance, setNewAccountBalance] = useState("");
  const [newAccountColor, setNewAccountColor] = useState<string>(
    ACCOUNT_COLOR_OPTIONS[0]
  );
  const [isCreatingAccount, setIsCreatingAccount] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  };

  // Salvar Perfil no Back-end (PUT /api/usuarios/me)
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userName.trim()) {
      showToast("O nome completo é obrigatório.");
      return;
    }

    setIsSavingProfile(true);
    try {
      const updated = await updateProfile({
        nome: userName.trim(),
        universidade: university.trim() || null,
        curso: course.trim() || null,
        semestre: semester.trim() || null,
        matriculaRa: studentId.trim() || null,
        tema: theme === "light" ? "LIGHT" : "DARK",
      });
      setUserName(updated.nome);
      setUniversity(updated.universidade ?? "");
      setCourse(updated.curso ?? "");
      setSemester(updated.semestre ?? "");
      setStudentId(updated.matriculaRa ?? "");
      showToast("Perfil salvo e sincronizado com o servidor!");
    } catch (err) {
      showToast(
        err instanceof ApiError
          ? err.message
          : "Não foi possível salvar as alterações do perfil."
      );
    } finally {
      setIsSavingProfile(false);
    }
  };

  // Alternar e Persistir Tema no Back-end (PUT /api/usuarios/me)
  const handleChangeTheme = async (newTheme: Theme) => {
    const previousTheme = theme;
    setTheme(newTheme);
    setIsSavingTheme(true);
    try {
      await updateProfile({
        nome: (userName || user?.nome || "Estudante").trim(),
        universidade: (university || user?.universidade || "").trim() || null,
        curso: (course || user?.curso || "").trim() || null,
        semestre: (semester || user?.semestre || "").trim() || null,
        matriculaRa: (studentId || user?.matriculaRa || "").trim() || null,
        tema: newTheme === "light" ? "LIGHT" : "DARK",
      });
      showToast(
        newTheme === "light"
          ? "Tema claro ativado e salvo na sua conta!"
          : "Tema escuro ativado e salvo na sua conta!"
      );
    } catch (err) {
      setTheme(previousTheme);
      showToast(
        err instanceof ApiError
          ? err.message
          : "Não foi possível salvar a preferência de tema."
      );
    } finally {
      setIsSavingTheme(false);
    }
  };

  // Criar Nova Conta Bancária Real (POST /api/contas)
  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newAccountName.trim();
    if (!trimmed || trimmed.length > 50) {
      showToast("Informe um nome válido para a conta (máx. 50 caracteres).");
      return;
    }

    const parsedBalance = newAccountBalance.trim()
      ? parseBrlNumber(newAccountBalance)
      : 0;
    if (!Number.isFinite(parsedBalance)) {
      showToast("Informe um saldo inicial numérico válido.");
      return;
    }

    setIsCreatingAccount(true);
    try {
      const created = await contasApi.criar({
        nomeBanco: trimmed,
        tipo: newAccountType,
        saldoDisponivel: parsedBalance,
        corHex: newAccountColor,
      });
      setNewAccountName("");
      setNewAccountType("CORRENTE");
      setNewAccountBalance("");
      setNewAccountColor(ACCOUNT_COLOR_OPTIONS[0]);
      setShowNewAccountModal(false);
      setRefreshTick((prev) => prev + 1);
      showToast(`Conta "${created.nomeBanco}" adicionada com sucesso!`);
    } catch (err) {
      showToast(extractErrorInfo(err).message);
    } finally {
      setIsCreatingAccount(false);
    }
  };

  // Exportar Dados Reais (LGPD) em JSON
  const handleExportData = () => {
    const userData = {
      usuario: {
        id: user?.id ?? null,
        nome: userName || user?.nome || "",
        email: userEmail,
        universidade: university || null,
        curso: course || null,
        semestre: semester || null,
        matriculaRa: studentId || null,
        tema: theme === "light" ? "LIGHT" : "DARK",
        criadoEm: user?.criadoEm ?? null,
      },
      contas: contas.map((c) => ({
        id: c.id,
        nomeBanco: c.nomeBanco,
        tipo: c.tipo,
        saldoDisponivel: c.saldoDisponivel,
      })),
      cartoes: cartoes.map((card) => ({
        id: card.id,
        nomeCartao: card.nomeCartao,
        bandeira: card.bandeira,
        limiteTotal: card.limiteTotal,
        limiteUtilizado: card.limiteUtilizado,
        diaFechamento: card.diaFechamento,
        diaVencimento: card.diaVencimento,
      })),
      categorias: categorias.map((cat) => ({
        id: cat.id,
        nome: cat.nome,
        tipo: cat.tipo,
        padraoSistema: cat.padraoSistema,
      })),
      exportedAt: new Date().toISOString(),
      platform: "MANNS Gestão Financeira Universitária",
    };

    const slug = (userName || user?.nome || "estudante")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    const blob = new Blob([JSON.stringify(userData, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `dados-manns-${slug || "conta"}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast("Download dos seus dados (LGPD) concluído!");
  };

  return (
    <div className="max-w-[1240px] mx-auto space-y-8 pb-16 select-none relative">
      {/* TOAST FLUTUANTE */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 bg-[#1A162B] border border-[#D6B2FF]/40 text-white px-4 py-3 rounded-xl shadow-2xl shadow-purple-950/60 transition-all animate-bounce">
          <CheckCircle2 size={18} className="text-[#4DE8B3]" />
          <span className="text-xs font-medium">{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="text-zinc-400 hover:text-white ml-2 cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* 1. CABEÇALHO SUPERIOR */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-widest text-zinc-400 block mb-1">
            Preferências & Conta
          </span>
          <h1 className="text-3xl font-bold text-white tracking-tight leading-tight">
            Configurações
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            Gerencie seu perfil, aparência, preferências locais, contas e segurança da sessão.
          </p>
        </div>

        {/* Indicador de Sincronização */}
        <div className="flex items-center gap-2 bg-[#131024] border border-white/5 px-3.5 py-2 rounded-xl self-start md:self-auto">
          <CheckCircle2 size={15} className="text-[#4DE8B3]" />
          <span className="text-xs font-medium text-zinc-300">
            {isSavingProfile || isSavingTheme
              ? "Sincronizando..."
              : "Conectado à conta real"}
          </span>
        </div>
      </header>

      {/* 2. NAVEGAÇÃO EM ABAS (ESTILO SEGMENTED CONTROL) */}
      <div className="flex items-center gap-1.5 p-1.5 bg-[#131024] border border-white/5 rounded-2xl overflow-x-auto scrollbar-none">
        {(
          [
            { id: "perfil", label: "Meu Perfil", icon: User },
            { id: "preferencias", label: "Preferências", icon: Sliders },
            { id: "notificacoes", label: "Notificações", icon: Bell },
            { id: "conexoes", label: "Contas & Cartões", icon: Landmark },
            { id: "seguranca", label: "Segurança", icon: ShieldCheck },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                isActive
                  ? "bg-[#1C1832] text-[#D6B2FF] border border-[#D6B2FF]/30 shadow-sm"
                  : "text-zinc-400 hover:text-white hover:bg-white/[0.03]"
              }`}
            >
              <Icon size={16} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 3. CONTEÚDO DAS ABAS */}

      {/* ABA 1: MEU PERFIL */}
      {activeTab === "perfil" && (
        <div className="space-y-6 animate-fadeIn">
          {/* Card Resumo do Perfil */}
          <div className="rounded-2xl border border-white/5 bg-[#131024] p-6 shadow-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-[#9D4EDD] to-[#4DE8B3] flex items-center justify-center text-lg font-bold text-black shadow-lg shrink-0">
                {initials}
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-bold text-white">
                    {userName || user?.nome || "Estudante"}
                  </h3>
                  <span className="bg-[#00E5FF]/15 border border-[#00E5FF]/30 text-[#00E5FF] text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">
                    Conta Estudantil
                  </span>
                </div>
                <p className="text-xs text-zinc-400 mt-0.5">{userEmail}</p>
                <span className="text-[11px] text-zinc-500 block mt-1">
                  {formatMemberSince(user?.criadoEm)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={logout}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-xs font-semibold text-red-300 hover:text-red-200 transition-colors cursor-pointer border border-red-500/25 inline-flex items-center justify-center gap-2 self-stretch sm:self-auto"
            >
              <LogOut size={14} />
              <span>Sair da conta</span>
            </button>
          </div>

          {/* Formulário de Dados Pessoais & Acadêmicos */}
          <form
            onSubmit={handleSaveProfile}
            className="rounded-2xl border border-white/5 bg-[#131024] p-6 shadow-lg space-y-5"
          >
            <div>
              <h3 className="text-base font-bold text-white tracking-tight">
                Dados Pessoais & Acadêmicos
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Mantenha suas informações institucionais sincronizadas com o servidor
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[11px] text-zinc-400 font-medium block">
                  Nome Completo
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  placeholder="Seu nome completo"
                  className="w-full bg-[#19152B] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[#D6B2FF] transition-colors"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] text-zinc-400 font-medium block">
                  E-mail Cadastrado
                </label>
                <input
                  type="email"
                  value={userEmail}
                  readOnly
                  className="w-full bg-[#19152B] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-zinc-400 opacity-80 cursor-not-allowed focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] text-zinc-400 font-medium block">
                  Universidade / Instituição
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={university}
                  onChange={(e) => setUniversity(e.target.value)}
                  placeholder="Ex: USP, UFMG, UNICAMP..."
                  className="w-full bg-[#19152B] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[#D6B2FF] transition-colors"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] text-zinc-400 font-medium block">
                  Curso de Graduação
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={course}
                  onChange={(e) => setCourse(e.target.value)}
                  placeholder="Ex: Ciência da Computação"
                  className="w-full bg-[#19152B] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[#D6B2FF] transition-colors"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] text-zinc-400 font-medium block">
                  Semestre Atual
                </label>
                <input
                  type="text"
                  maxLength={30}
                  value={semester}
                  onChange={(e) => setSemester(e.target.value)}
                  placeholder="Ex: 5º semestre"
                  className="w-full bg-[#19152B] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[#D6B2FF] transition-colors"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] text-zinc-400 font-medium block">
                  Matrícula / RA
                </label>
                <input
                  type="text"
                  maxLength={30}
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  placeholder="Informe sua matrícula acadêmica"
                  className="w-full bg-[#19152B] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[#D6B2FF] transition-colors"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={isSavingProfile}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#D6B2FF] hover:bg-[#c79efc] text-[#0B0914] font-bold text-xs transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isSavingProfile ? "Salvando..." : "Salvar Alterações"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ABA 2: PREFERÊNCIAS DA APLICAÇÃO */}
      {activeTab === "preferencias" && (
        <div className="space-y-5 animate-fadeIn">
          {/* SELEÇÃO DE TEMA (ESCURO / CLARO) */}
          <div className="rounded-2xl border border-white/5 bg-[#131024] p-6 shadow-lg space-y-5">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#D6B2FF] bg-[#D6B2FF]/10 px-2.5 py-0.5 rounded-md border border-[#D6B2FF]/20">
                  Aparência
                </span>
              </div>
              <h3 className="text-base font-bold text-white tracking-tight">
                Tema da Interface
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Escolha o tema que melhor se adapta ao seu estilo e ambiente de estudo
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Opção Tema Escuro */}
              <button
                type="button"
                disabled={isSavingTheme}
                onClick={() => void handleChangeTheme("dark")}
                className={`relative p-5 rounded-xl border text-left transition-all duration-200 cursor-pointer flex flex-col justify-between gap-4 min-h-[44px] disabled:opacity-70 ${
                  theme === "dark"
                    ? "bg-[#1C1832] border-[#D6B2FF] ring-1 ring-[#D6B2FF]/40"
                    : "bg-[#19152B] border-white/5 hover:border-white/20"
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="w-10 h-10 rounded-xl bg-[#0B0914] border border-white/10 flex items-center justify-center text-[#D6B2FF] shadow-sm">
                    <Moon size={20} />
                  </div>
                  {theme === "dark" ? (
                    <span className="flex items-center gap-1 text-[11px] font-bold text-[#4DE8B3] bg-[#4DE8B3]/10 border border-[#4DE8B3]/25 px-2.5 py-1 rounded-full">
                      <Check size={12} strokeWidth={3} />
                      Ativo
                    </span>
                  ) : (
                    <span className="text-[11px] font-medium text-zinc-400 border border-white/10 px-2.5 py-1 rounded-full">
                      Selecionar
                    </span>
                  )}
                </div>

                <div>
                  <h4 className="text-sm font-bold text-white">Tema Escuro</h4>
                  <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                    Fundo escuro profundo com alto contraste e conforto visual para estudos noturnos.
                  </p>
                </div>

                <div className="w-full h-11 rounded-lg bg-[#0B0914] border border-white/10 p-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full bg-[#4DE8B3]" />
                    <div className="w-12 h-2 rounded bg-white/20" />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-8 h-2 rounded bg-[#D6B2FF]/50" />
                    <div className="w-4 h-2 rounded bg-[#00E5FF]/50" />
                  </div>
                </div>
              </button>

              {/* Opção Tema Claro */}
              <button
                type="button"
                disabled={isSavingTheme}
                onClick={() => void handleChangeTheme("light")}
                className={`relative p-5 rounded-xl border text-left transition-all duration-200 cursor-pointer flex flex-col justify-between gap-4 min-h-[44px] disabled:opacity-70 ${
                  theme === "light"
                    ? "bg-[#1C1832] border-[#D6B2FF] ring-1 ring-[#D6B2FF]/40"
                    : "bg-[#19152B] border-white/5 hover:border-white/20"
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-500 shadow-sm">
                    <Sun size={20} />
                  </div>
                  {theme === "light" ? (
                    <span className="flex items-center gap-1 text-[11px] font-bold text-[#4DE8B3] bg-[#4DE8B3]/10 border border-[#4DE8B3]/25 px-2.5 py-1 rounded-full">
                      <Check size={12} strokeWidth={3} />
                      Ativo
                    </span>
                  ) : (
                    <span className="text-[11px] font-medium text-zinc-400 border border-white/10 px-2.5 py-1 rounded-full">
                      Selecionar
                    </span>
                  )}
                </div>

                <div>
                  <h4 className="text-sm font-bold text-white">Tema Claro</h4>
                  <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                    Visual limpo, arejado e de alto contraste. Recomendado para leitura diurna.
                  </p>
                </div>

                <div className="w-full h-11 rounded-lg bg-[#F8FAFC] border border-slate-300/60 p-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full bg-[#059669]" />
                    <div className="w-12 h-2 rounded bg-slate-300" />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-8 h-2 rounded bg-[#7C3AED]/40" />
                    <div className="w-4 h-2 rounded bg-[#0284C7]/40" />
                  </div>
                </div>
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-white/5 bg-[#131024] p-6 shadow-lg space-y-6">
            <div>
              <h3 className="text-base font-bold text-white tracking-tight">
                Preferências de Visualização
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Salvas localmente no navegador para a sua conta
              </p>
            </div>

            {/* Privacidade de Saldos */}
            <div className="flex items-center justify-between p-4 rounded-xl bg-[#19152B] border border-white/5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#D6B2FF]/10 text-[#D6B2FF] flex items-center justify-center">
                  {localPrefs.hideBalances ? <EyeOff size={18} /> : <Eye size={18} />}
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-white">
                    Modo Privacidade por Padrão
                  </h4>
                  <p className="text-[11px] text-zinc-400">
                    Preferência salva para ocultar saldos em ambientes públicos
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={localPrefs.hideBalances}
                onClick={() =>
                  updateLocalPref(
                    "hideBalances",
                    !localPrefs.hideBalances,
                    !localPrefs.hideBalances
                      ? "Modo privacidade ativado."
                      : "Modo privacidade desativado."
                  )
                }
                className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer ${
                  localPrefs.hideBalances ? "bg-[#4DE8B3]" : "bg-white/10"
                }`}
              >
                <span
                  className={`w-4 h-4 rounded-full bg-[#0B0914] absolute top-1 transition-transform ${
                    localPrefs.hideBalances ? "left-7" : "left-1"
                  }`}
                />
              </button>
            </div>

            {/* Moeda Padrão */}
            <div className="flex items-center justify-between gap-3 p-4 rounded-xl bg-[#19152B] border border-white/5">
              <div>
                <h4 className="text-xs font-semibold text-white">Moeda Principal</h4>
                <p className="text-[11px] text-zinc-400">
                  Moeda de referência para exibição pessoal
                </p>
              </div>

              <select
                value={localPrefs.currency}
                onChange={(e) =>
                  updateLocalPref(
                    "currency",
                    e.target.value as LocalUserPrefs["currency"],
                    `Moeda de preferência definida para ${e.target.value}.`
                  )
                }
                className="bg-[#131024] border border-white/10 text-xs text-white rounded-xl px-3 py-2 focus:outline-none cursor-pointer"
              >
                <option value="BRL">BRL (R$) — Real Brasileiro</option>
                <option value="USD">USD ($) — Dólar Americano</option>
                <option value="EUR">EUR (€) — Euro</option>
              </select>
            </div>

            {/* Ciclo do Mês Orçamentário */}
            <div className="flex items-center justify-between gap-3 p-4 rounded-xl bg-[#19152B] border border-white/5">
              <div>
                <h4 className="text-xs font-semibold text-white">
                  Dia de Início do Orçamento Mensal
                </h4>
                <p className="text-[11px] text-zinc-400">
                  Referência de início do seu ciclo financeiro pessoal
                </p>
              </div>

              <select
                value={localPrefs.budgetCycleDay}
                onChange={(e) =>
                  updateLocalPref(
                    "budgetCycleDay",
                    e.target.value,
                    `Ciclo orçamentário definido para ${e.target.value}.`
                  )
                }
                className="bg-[#131024] border border-white/10 text-xs text-white rounded-xl px-3 py-2 focus:outline-none cursor-pointer"
              >
                <option value="Dia 01">Dia 01 (Padrão)</option>
                <option value="Dia 05">Dia 05 (5º dia útil)</option>
                <option value="Dia 10">Dia 10</option>
                <option value="Dia 15">Dia 15</option>
              </select>
            </div>

            {/* Formato de Data */}
            <div className="flex items-center justify-between gap-3 p-4 rounded-xl bg-[#19152B] border border-white/5">
              <div>
                <h4 className="text-xs font-semibold text-white">Formato de Data</h4>
                <p className="text-[11px] text-zinc-400">Formato preferido no sistema</p>
              </div>

              <select
                value={localPrefs.dateFormat}
                onChange={(e) =>
                  updateLocalPref(
                    "dateFormat",
                    e.target.value as LocalUserPrefs["dateFormat"],
                    `Formato de data atualizado para ${e.target.value}.`
                  )
                }
                className="bg-[#131024] border border-white/10 text-xs text-white rounded-xl px-3 py-2 focus:outline-none cursor-pointer"
              >
                <option value="DD/MM/AAAA">DD/MM/AAAA (Brasileiro)</option>
                <option value="AAAA-MM-DD">AAAA-MM-DD (ISO)</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* ABA 3: NOTIFICAÇÕES */}
      {activeTab === "notificacoes" && (
        <div className="space-y-5 animate-fadeIn">
          <div className="rounded-2xl border border-white/5 bg-[#131024] p-6 shadow-lg space-y-4">
            <div>
              <h3 className="text-base font-bold text-white tracking-tight">
                Preferências de Alertas no Aplicativo
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Suas preferências ficam salvas neste navegador para a sua conta
              </p>
            </div>

            <div className="space-y-3 pt-2">
              {(
                [
                  {
                    field: "notifyDueDates" as const,
                    title: "Avisos de Vencimento de Faturas & Contas",
                    desc: "Exibir lembretes próximos ao fechamento e vencimento dos seus cartões",
                  },
                  {
                    field: "notifyScholarship" as const,
                    title: "Bolsas de Permanência & Auxílios",
                    desc: "Destacar contagem regressiva e repasses programados no Hub Acadêmico",
                  },
                  {
                    field: "notifyBudgetLimit" as const,
                    title: "Alerta de Limite do Orçamento",
                    desc: "Destacar categorias próximas ou acima do teto mensal definido",
                  },
                  {
                    field: "notifyLibraryDue" as const,
                    title: "Devolução de Livros na Biblioteca",
                    desc: "Exibir alertas de prazo para evitar multas acadêmicas",
                  },
                  {
                    field: "notifyArticles" as const,
                    title: "Novos Conteúdos de Educação Financeira",
                    desc: "Mostrar destaques de guias práticos na aba Educação Financeira",
                  },
                ] as const
              ).map((item) => {
                const checked = localPrefs[item.field];
                return (
                  <div
                    key={item.field}
                    className="flex items-center justify-between gap-3 p-4 rounded-xl bg-[#19152B] border border-white/5"
                  >
                    <div>
                      <h4 className="text-xs font-semibold text-white">
                        {item.title}
                      </h4>
                      <p className="text-[11px] text-zinc-400">{item.desc}</p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={checked}
                      onClick={() =>
                        updateLocalPref(
                          item.field,
                          !checked,
                          `${item.title}: ${!checked ? "ativado" : "desativado"}.`
                        )
                      }
                      className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                        checked ? "bg-[#4DE8B3]" : "bg-white/10"
                      }`}
                    >
                      <span
                        className={`w-4 h-4 rounded-full bg-[#0B0914] absolute top-1 transition-transform ${
                          checked ? "left-7" : "left-1"
                        }`}
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ABA 4: CONTAS & CARTÕES REAIS */}
      {activeTab === "conexoes" && (
        <div className="space-y-5 animate-fadeIn">
          <div className="rounded-2xl border border-white/5 bg-[#131024] p-6 shadow-lg space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-white tracking-tight">
                  Contas Bancárias & Cartões Cadastrados
                </h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Resumo em tempo real das contas e cartões vinculados ao seu perfil
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                <Link
                  href="/"
                  className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-200 hover:text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <span>Gerenciar na Visão Geral</span>
                  <ExternalLink size={13} />
                </Link>
                <button
                  type="button"
                  onClick={() => setShowNewAccountModal(true)}
                  className="px-4 py-2 rounded-xl bg-[#4DE8B3] hover:bg-[#3cdca4] text-[#0B0914] font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus size={15} />
                  <span>Nova Conta</span>
                </button>
              </div>
            </div>

            {loadingFinance ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                {[1, 2].map((idx) => (
                  <div
                    key={idx}
                    className="h-20 rounded-xl bg-white/[0.03] animate-pulse"
                  />
                ))}
              </div>
            ) : (
              <div className="space-y-6 pt-2">
                {/* Contas Bancárias Reais */}
                <div className="space-y-3">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 block">
                    Contas Bancárias ({contas.length})
                  </span>
                  {contas.length === 0 ? (
                    <div className="p-4 rounded-xl bg-[#19152B] border border-white/5 text-xs text-zinc-400">
                      Nenhuma conta bancária cadastrada ainda. Clique em &ldquo;Nova Conta&rdquo; para adicionar.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      {contas.map((conta) => {
                        const cor = conta.corHex || "#4DE8B3";
                        return (
                          <div
                            key={conta.id}
                            className="p-4 rounded-xl bg-[#19152B] border border-white/5 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div
                                className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs shrink-0"
                                style={{
                                  backgroundColor: `${cor}20`,
                                  border: `1px solid ${cor}40`,
                                  color: cor,
                                }}
                              >
                                {conta.nomeBanco.slice(0, 2).toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <h4 className="text-xs font-bold text-white truncate">
                                  {conta.nomeBanco}
                                </h4>
                                <span className="text-[11px] text-zinc-400 block">
                                  {formatContaTipoLabel(conta.tipo)}
                                </span>
                              </div>
                            </div>

                            <span
                              className={`text-xs font-bold tabular-nums shrink-0 ${
                                conta.saldoDisponivel < 0
                                  ? "text-red-400"
                                  : "text-[#4DE8B3]"
                              }`}
                            >
                              {formatCurrency(conta.saldoDisponivel)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Cartões de Crédito Reais */}
                <div className="space-y-3 pt-2 border-t border-white/5">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 block">
                    Cartões de Crédito ({cartoes.length})
                  </span>
                  {cartoes.length === 0 ? (
                    <div className="p-4 rounded-xl bg-[#19152B] border border-white/5 text-xs text-zinc-400">
                      Nenhum cartão de crédito cadastrado. Você pode adicionar cartões na Visão Geral.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      {cartoes.map((card) => {
                        const cor = card.corHex || "#D6B2FF";
                        return (
                          <div
                            key={card.id}
                            className="p-4 rounded-xl bg-[#19152B] border border-white/5 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div
                                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                                style={{
                                  backgroundColor: `${cor}20`,
                                  border: `1px solid ${cor}40`,
                                  color: cor,
                                }}
                              >
                                <CreditCard size={18} />
                              </div>
                              <div className="min-w-0">
                                <h4 className="text-xs font-bold text-white truncate">
                                  {card.nomeCartao}
                                </h4>
                                <span className="text-[11px] text-zinc-400 block">
                                  {card.bandeira} • Fecha dia {card.diaFechamento} • Vence dia {card.diaVencimento}
                                </span>
                              </div>
                            </div>

                            <div className="text-right shrink-0 tabular-nums">
                              <span className="text-[10px] text-zinc-400 block">
                                Limite total
                              </span>
                              <span className="text-xs font-bold text-white">
                                {formatCurrency(card.limiteTotal)}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ABA 5: SEGURANÇA, SESSÃO & DADOS */}
      {activeTab === "seguranca" && (
        <div className="space-y-5 animate-fadeIn">
          {/* Card 1: Sessão Atual e Autenticação */}
          <div className="rounded-2xl border border-white/5 bg-[#131024] p-6 shadow-lg space-y-4">
            <div>
              <h3 className="text-base font-bold text-white tracking-tight">
                Sessão & Credenciais
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Gerencie sua sessão autenticada por token JWT
              </p>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-[#19152B] border border-white/5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#10E59B]/10 text-[#4DE8B3] flex items-center justify-center shrink-0">
                  <ShieldCheck size={20} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-xs font-semibold text-white">
                      Sessão Ativa ({userEmail || "Estudante"})
                    </h4>
                    <span className="bg-[#10E59B]/15 text-[#10E59B] text-[10px] font-bold px-2 py-0.5 rounded-full">
                      JWT Ativo
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-400">
                    Ao sair, o token de acesso é removido deste dispositivo
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={logout}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-xs font-semibold text-red-300 transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 shrink-0"
              >
                <LogOut size={14} />
                <span>Sair da Conta</span>
              </button>
            </div>

            <div className="flex items-start gap-3 p-4 rounded-xl bg-[#19152B] border border-white/5">
              <div className="w-10 h-10 rounded-xl bg-[#D6B2FF]/10 text-[#D6B2FF] flex items-center justify-center shrink-0">
                <KeyRound size={20} />
              </div>
              <div>
                <h4 className="text-xs font-semibold text-white">
                  Alteração de Senha
                </h4>
                <p className="text-[11px] text-zinc-400 mt-0.5 leading-relaxed">
                  Sua senha é protegida com hash BCrypt no servidor. A troca direta de senha pela interface ainda não está disponível nesta versão da API.
                </p>
              </div>
            </div>
          </div>

          {/* Card 2: Privacidade & Exportação de Dados (LGPD) */}
          <div className="rounded-2xl border border-white/5 bg-[#131024] p-6 shadow-lg space-y-4">
            <h3 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
              <AlertTriangle size={18} className="text-[#FFD166]" />
              <span>Privacidade & Exportação de Dados (LGPD)</span>
            </h3>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-[#19152B] border border-white/5">
              <div>
                <h4 className="text-xs font-semibold text-white">
                  Exportar Dados Cadastrais e Estrutura (JSON)
                </h4>
                <p className="text-[11px] text-zinc-400">
                  Baixe um arquivo JSON com seu perfil real, contas, cartões e categorias
                </p>
              </div>

              <button
                type="button"
                onClick={handleExportData}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-200 hover:text-white border border-white/10 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
              >
                <Download size={14} />
                <span>Exportar JSON</span>
              </button>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-[#19152B] border border-white/5">
              <div>
                <h4 className="text-xs font-semibold text-white">
                  Extrato Bancário Unificado (CSV / PDF)
                </h4>
                <p className="text-[11px] text-zinc-400">
                  Acesse a central de relatórios para exportar todas as movimentações financeiras
                </p>
              </div>

              <Link
                href="/relatorios"
                className="min-h-[40px] px-4 py-2 rounded-xl bg-[#D6B2FF]/15 hover:bg-[#D6B2FF]/25 text-[#D6B2FF] border border-[#D6B2FF]/30 text-xs font-semibold flex items-center justify-center gap-1.5 shrink-0"
              >
                <span>Ir para Relatórios</span>
                <ExternalLink size={14} />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CADASTRAR NOVA CONTA BANCÁRIA REAL */}
      <GlassModal
        isOpen={showNewAccountModal}
        onClose={() => setShowNewAccountModal(false)}
        icon={<Landmark size={18} className="text-[#4DE8B3]" />}
        title="Nova Conta Bancária"
        subtitle="Cadastre uma conta real vinculada ao seu painel financeiro"
        maxWidthClass="max-w-md"
        zIndexClass="z-50"
        onSubmit={handleCreateAccount}
        footer={
          <>
            <button
              type="button"
              disabled={isCreatingAccount}
              onClick={() => setShowNewAccountModal(false)}
              className="glass-btn-secondary"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isCreatingAccount}
              className="glass-btn-primary"
            >
              {isCreatingAccount ? "Criando..." : "Criar Conta"}
            </button>
          </>
        }
      >
        <div>
          <label className="glass-label">Nome do Banco / Conta</label>
          <input
            type="text"
            required
            maxLength={50}
            value={newAccountName}
            onChange={(e) => setNewAccountName(e.target.value)}
            placeholder="Ex: Nubank, Banco Inter, BB..."
            className="glass-input text-xs"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="glass-label">Tipo da Conta</label>
            <select
              value={newAccountType}
              onChange={(e) =>
                setNewAccountType(
                  e.target.value as "CORRENTE" | "POUPANCA" | "UNIVERSITARIA"
                )
              }
              className="glass-input text-xs cursor-pointer"
            >
              <option value="CORRENTE">Conta corrente</option>
              <option value="POUPANCA">Reserva estudantil</option>
              <option value="UNIVERSITARIA">Conta universitária</option>
            </select>
          </div>

          <div>
            <label className="glass-label">Saldo Inicial (R$)</label>
            <input
              type="text"
              inputMode="decimal"
              value={newAccountBalance}
              onChange={(e) => setNewAccountBalance(e.target.value)}
              placeholder="0,00"
              className="glass-input text-xs tabular-nums"
            />
          </div>
        </div>

        <div>
          <label className="glass-label">Cor de Destaque</label>
          <div className="flex flex-wrap items-center gap-2">
            {ACCOUNT_COLOR_OPTIONS.map((hex) => {
              const isSelected =
                newAccountColor.toLowerCase() === hex.toLowerCase();
              return (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setNewAccountColor(hex)}
                  aria-label={`Cor ${hex}`}
                  className={`w-7 h-7 rounded-full transition-transform cursor-pointer border ${
                    isSelected
                      ? "ring-2 ring-white ring-offset-2 ring-offset-[#11131c] scale-110 border-white/70"
                      : "border-white/20 opacity-80 hover:opacity-100"
                  }`}
                  style={{ backgroundColor: hex }}
                />
              );
            })}
          </div>
        </div>
      </GlassModal>
    </div>
  );
}
