"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  BookOpen,
  Calendar,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Landmark,
  Receipt,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import { useTheme } from "@/components/theme-provider";
import { useAuth } from "@/contexts/AuthContext";
import { api, ApiError } from "@/lib/api";
import type { DashboardResponse } from "@/types/api";

const MESES_NOMES = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

function formatCurrency(value: number): string {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatDatePtBr(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const [year, month, day] = parts;
  const monthIdx = Number(month) - 1;
  const shortMonth = MESES_NOMES[monthIdx]?.slice(0, 3).toLowerCase() ?? month;
  return `${day} ${shortMonth}. ${year}`;
}

function formatAccountType(tipo: string): string {
  switch (tipo) {
    case "CORRENTE":
      return "Conta corrente";
    case "POUPANCA":
      return "Reserva / Poupança";
    case "UNIVERSITARIA":
      return "Conta universitária";
    default:
      return tipo;
  }
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Bom dia";
  if (hour < 18) return "Boa tarde";
  return "Boa noite";
}

function getHeaderDateLabel(): string {
  return new Date()
    .toLocaleDateString("pt-BR", {
      weekday: "long",
      day: "2-digit",
      month: "long",
    })
    .toUpperCase();
}

export default function VisaoGeralPage() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const isLight = theme === "light";

  const now = new Date();
  const [mes, setMes] = useState<number>(now.getMonth() + 1);
  const [ano, setAno] = useState<number>(now.getFullYear());

  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [activeAccountSlide, setActiveAccountSlide] = useState(0);
  const accountsCarouselRef = useRef<HTMLDivElement>(null);

  const [refreshTick, setRefreshTick] = useState(0);

  const triggerReload = () => {
    setIsLoading(true);
    setErrorMessage(null);
    setRefreshTick((prev) => prev + 1);
  };

  useEffect(() => {
    let active = true;

    api
      .get<DashboardResponse>(`/api/dashboard?mes=${mes}&ano=${ano}`)
      .then((data) => {
        if (!active) return;
        setDashboard(data);
        setErrorMessage(null);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError) {
          setErrorMessage(err.message);
        } else {
          setErrorMessage("Não foi possível carregar os dados do painel.");
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [mes, ano, refreshTick]);

  const handleAccountsScroll = () => {
    const el = accountsCarouselRef.current;
    if (!el) return;
    const firstCard = el.firstElementChild as HTMLElement | null;
    if (!firstCard || !dashboard?.contas.length) return;
    const step = firstCard.offsetWidth + 16;
    const index = Math.round(el.scrollLeft / step);
    setActiveAccountSlide(
      Math.max(0, Math.min(dashboard.contas.length - 1, index))
    );
  };

  const scrollToAccountSlide = (index: number) => {
    const el = accountsCarouselRef.current;
    if (!el) return;
    const targetCard = el.children[index] as HTMLElement | undefined;
    if (!targetCard) return;
    el.scrollTo({
      left: targetCard.offsetLeft - el.offsetLeft,
      behavior: "smooth",
    });
    setActiveAccountSlide(index);
  };

  const handlePreviousMonth = () => {
    setIsLoading(true);
    setErrorMessage(null);
    if (mes === 1) {
      setMes(12);
      setAno((prev) => prev - 1);
    } else {
      setMes((prev) => prev - 1);
    }
  };

  const handleNextMonth = () => {
    setIsLoading(true);
    setErrorMessage(null);
    if (mes === 12) {
      setMes(1);
      setAno((prev) => prev + 1);
    } else {
      setMes((prev) => prev + 1);
    }
  };

  const firstName = (user?.nome || "Estudante").trim().split(/\s+/)[0];
  const anosDisponiveis = Array.from(
    new Set([now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1, ano])
  ).sort((a, b) => a - b);

  return (
    <div className="max-w-[1240px] mx-auto space-y-6 md:space-y-8 pb-6 md:pb-12 select-none relative">
      {/* CABEÇALHO SUPERIOR */}
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-widest text-zinc-500 block mb-1">
            {getHeaderDateLabel()}
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {getGreeting()}, {firstName}
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            Resumo financeiro e acadêmico sincronizado em tempo real.
          </p>
        </div>

        {/* Seletor de Competência (Mês / Ano) + Atualizar */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-[#131022] border border-white/10 rounded-xl p-1 gap-1">
            <button
              type="button"
              onClick={handlePreviousMonth}
              aria-label="Mês anterior"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.05] transition-colors cursor-pointer"
            >
              <ChevronLeft size={16} />
            </button>

            <div className="flex items-center gap-1.5 px-1.5">
              <Calendar size={14} className="text-[#4DE8B3] shrink-0" />
              <select
                aria-label="Selecionar mês"
                value={mes}
                onChange={(e) => {
                  setIsLoading(true);
                  setErrorMessage(null);
                  setMes(Number(e.target.value));
                }}
                className="min-h-[36px] bg-transparent text-xs font-semibold text-white focus:outline-none cursor-pointer pr-1"
              >
                {MESES_NOMES.map((nomeMes, index) => (
                  <option key={nomeMes} value={index + 1}>
                    {nomeMes}
                  </option>
                ))}
              </select>

              <select
                aria-label="Selecionar ano"
                value={ano}
                onChange={(e) => {
                  setIsLoading(true);
                  setErrorMessage(null);
                  setAno(Number(e.target.value));
                }}
                className="min-h-[36px] bg-transparent text-xs font-semibold text-zinc-300 focus:outline-none cursor-pointer"
              >
                {anosDisponiveis.map((yearOption) => (
                  <option key={yearOption} value={yearOption}>
                    {yearOption}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="Próximo mês"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.05] transition-colors cursor-pointer"
            >
              <ChevronRight size={16} />
            </button>
          </div>

          <button
            type="button"
            onClick={triggerReload}
            disabled={isLoading}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#131022] border border-white/10 text-xs font-semibold text-zinc-200 hover:text-white hover:border-white/20 flex items-center gap-2 transition-all cursor-pointer disabled:opacity-60"
          >
            <RefreshCw size={15} className={isLoading ? "animate-spin text-[#4DE8B3]" : "text-[#4DE8B3]"} />
            <span>Atualizar</span>
          </button>
        </div>
      </header>

      {/* ESTADO DE ERRO COM TENTAR NOVAMENTE */}
      {errorMessage && !isLoading && (
        <div
          role="alert"
          className="rounded-2xl bg-[#131022] border border-rose-500/30 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/15 text-rose-400 flex items-center justify-center shrink-0">
              <AlertCircle size={20} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">
                Erro ao carregar o Dashboard
              </h2>
              <p className="text-xs text-zinc-400 mt-1">{errorMessage}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={triggerReload}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#4DE8B3] text-[#090812] text-xs font-bold hover:brightness-110 transition-all cursor-pointer shrink-0"
          >
            Tentar novamente
          </button>
        </div>
      )}

      {/* ESTADO DE CARREGAMENTO (SKELETON) */}
      {isLoading && (
        <div className="space-y-6 animate-pulse">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="h-28 rounded-2xl bg-[#131022] border border-white/[0.06]"
              />
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-44 rounded-2xl bg-[#131022] border border-white/[0.06]"
              />
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="h-64 rounded-2xl bg-[#131022] border border-white/[0.06]" />
            <div className="h-64 rounded-2xl bg-[#131022] border border-white/[0.06]" />
          </div>
        </div>
      )}

      {/* CONTEÚDO REAL DO DASHBOARD */}
      {!isLoading && dashboard && (
        <>
          {/* SEÇÃO 1: INDICADORES CONSOLIDADOS DA COMPETÊNCIA */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl bg-[#131022] border border-white/[0.07] p-5 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 block mb-1">
                  Receitas ({MESES_NOMES[dashboard.mes - 1]})
                </span>
                <span className="text-xl font-bold text-[#4DE8B3] tracking-tight">
                  {formatCurrency(dashboard.receitasMes)}
                </span>
              </div>
              <div className="w-10 h-10 rounded-xl bg-[#4DE8B3]/10 text-[#4DE8B3] flex items-center justify-center shrink-0">
                <TrendingUp size={18} />
              </div>
            </div>

            <div className="rounded-2xl bg-[#131022] border border-white/[0.07] p-5 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 block mb-1">
                  Despesas ({MESES_NOMES[dashboard.mes - 1]})
                </span>
                <span className="text-xl font-bold text-[#FF85A1] tracking-tight">
                  {formatCurrency(dashboard.despesasMes)}
                </span>
              </div>
              <div className="w-10 h-10 rounded-xl bg-[#FF85A1]/10 text-[#FF85A1] flex items-center justify-center shrink-0">
                <TrendingDown size={18} />
              </div>
            </div>

            <div className="rounded-2xl bg-[#131022] border border-white/[0.07] p-5 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 block mb-1">
                  Balanço do Mês
                </span>
                <span
                  className={`text-xl font-bold tracking-tight ${
                    dashboard.balancoMes >= 0 ? "text-white" : "text-[#FF85A1]"
                  }`}
                >
                  {formatCurrency(dashboard.balancoMes)}
                </span>
              </div>
              <div className="w-10 h-10 rounded-xl bg-[#D6B2FF]/10 text-[#D6B2FF] flex items-center justify-center shrink-0">
                <Wallet size={18} />
              </div>
            </div>

            <div className="rounded-2xl bg-[#131022] border border-white/[0.07] p-5 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 block mb-1">
                  Faturas Abertas
                </span>
                <span className="text-xl font-bold text-[#FFD166] tracking-tight">
                  {formatCurrency(dashboard.faturasAbertasTotal)}
                </span>
              </div>
              <div className="w-10 h-10 rounded-xl bg-[#FFD166]/10 text-[#FFD166] flex items-center justify-center shrink-0">
                <CreditCard size={18} />
              </div>
            </div>
          </section>

          {/* SEÇÃO 2: MINHAS CONTAS (CARROSSEL MOBILE + GRID 3 COLUNAS DESKTOP) */}
          <section className="space-y-3.5">
            <div className="flex items-end justify-between">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-widest text-zinc-400 block mb-0.5">
                  MINHAS CONTAS
                </span>
                <div className="text-2xl font-bold text-white tracking-tight">
                  {formatCurrency(dashboard.saldoTotalContas)}
                </div>
              </div>

              <span className="text-xs text-zinc-400">
                {dashboard.contas.length}{" "}
                {dashboard.contas.length === 1 ? "conta ativa" : "contas ativas"}
              </span>
            </div>

            {dashboard.contas.length === 0 ? (
              <div className="rounded-2xl bg-[#131022] border border-white/[0.07] p-6 text-center space-y-2">
                <Landmark size={24} className="mx-auto text-zinc-500" />
                <p className="text-sm font-semibold text-white">
                  Nenhuma conta bancária cadastrada
                </p>
                <p className="text-xs text-zinc-400">
                  Adicione suas contas bancárias para acompanhar seu saldo disponível em tempo real.
                </p>
              </div>
            ) : (
              <>
                <div
                  ref={accountsCarouselRef}
                  onScroll={handleAccountsScroll}
                  className="flex md:grid md:grid-cols-3 gap-4 md:gap-5 overflow-x-auto md:overflow-visible snap-x snap-mandatory scroll-smooth -mx-4 px-4 md:mx-0 md:px-0 pb-1 md:pb-0 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
                >
                  {dashboard.contas.map((acc) => {
                    const accentColor = acc.corHex || "#4DE8B3";
                    const glowColor = `${accentColor}1A`;

                    return (
                      <div
                        key={acc.id}
                        data-account-card
                        style={{
                          background: isLight
                            ? `radial-gradient(circle at 90% 90%, ${glowColor}, transparent 60%), #FFFFFF`
                            : `radial-gradient(circle at 90% 90%, ${glowColor}, transparent 60%), #131022`,
                        }}
                        className="account-card min-w-[84%] sm:min-w-[300px] md:min-w-0 shrink-0 snap-center rounded-2xl border border-white/[0.07] p-5 sm:p-6 flex flex-col justify-between min-h-[155px] md:min-h-[165px] hover:border-white/15 transition-all"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2.5">
                            <span
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold border border-white/10"
                              style={{
                                backgroundColor: `${accentColor}20`,
                                color: accentColor,
                              }}
                            >
                              {acc.nomeBanco.slice(0, 2).toUpperCase()}
                            </span>
                            <span className="text-sm font-bold text-white tracking-tight">
                              {acc.nomeBanco}
                            </span>
                          </div>

                          <span
                            className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full"
                            style={{
                              backgroundColor: `${accentColor}18`,
                              color: accentColor,
                            }}
                          >
                            {acc.tipo}
                          </span>
                        </div>

                        <div className="mt-5">
                          <span className="text-xs text-zinc-400 block mb-1">
                            {formatAccountType(acc.tipo)}
                          </span>
                          <span className="text-2xl font-bold text-white tracking-tight">
                            {formatCurrency(acc.saldoDisponivel)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Indicadores do Carrossel Mobile */}
                {dashboard.contas.length > 1 && (
                  <div className="flex md:hidden items-center justify-center gap-1.5 pt-1">
                    {dashboard.contas.map((acc, idx) => {
                      const isActive = activeAccountSlide === idx;
                      return (
                        <button
                          key={acc.id}
                          type="button"
                          onClick={() => scrollToAccountSlide(idx)}
                          aria-label={`Ir para conta ${acc.nomeBanco}`}
                          className="py-2 px-1 flex items-center justify-center cursor-pointer"
                        >
                          <span
                            className={`h-1.5 rounded-full transition-all duration-300 ${
                              isActive
                                ? "w-6 bg-[#4DE8B3] shadow-[0_0_8px_#4DE8B3]"
                                : "w-1.5 bg-white/20"
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </section>

          {/* SEÇÃO 3: FATURAS ABERTAS DO PERÍODO */}
          <section className="rounded-2xl bg-[#131022] border border-white/[0.07] p-4 sm:p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.06]">
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-bold uppercase tracking-wider text-white">
                  Faturas Abertas ({MESES_NOMES[dashboard.mes - 1]} / {dashboard.ano})
                </span>
                <span className="text-[11px] text-zinc-500 font-normal">
                  ({dashboard.faturasAbertas.length})
                </span>
              </div>

              <span className="text-xs text-zinc-400">
                Total:{" "}
                <strong className="text-[#FFD166] font-semibold">
                  {formatCurrency(dashboard.faturasAbertasTotal)}
                </strong>
              </span>
            </div>

            {dashboard.faturasAbertas.length === 0 ? (
              <p className="text-xs text-zinc-400 py-2">
                Nenhuma fatura em aberto para {MESES_NOMES[dashboard.mes - 1]} de {dashboard.ano}.
              </p>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {dashboard.faturasAbertas.map((fatura) => {
                  const usedPct =
                    fatura.limiteTotal > 0
                      ? Math.min(
                          100,
                          Math.round((fatura.valorTotal / fatura.limiteTotal) * 100)
                        )
                      : 0;
                  const disponivel = Math.max(
                    0,
                    fatura.limiteTotal - fatura.valorTotal
                  );

                  return (
                    <div
                      key={fatura.id}
                      className="py-3.5 first:pt-1 last:pb-1 flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3 min-w-[220px]">
                        <div
                          className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border border-white/10"
                          style={{
                            backgroundColor: `${fatura.corHex || "#9D4EDD"}20`,
                            color: fatura.corHex || "#D6B2FF",
                          }}
                        >
                          <CreditCard size={16} />
                        </div>

                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-white">
                              {fatura.nomeCartao}
                            </span>
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/5 text-zinc-300">
                              {fatura.bandeira}
                            </span>
                          </div>
                          <p className="text-[11px] text-zinc-400 mt-0.5">
                            Fecha dia {fatura.diaFechamento} • Vence dia{" "}
                            {fatura.diaVencimento}
                          </p>
                        </div>
                      </div>

                      <div className="flex-1 max-w-lg w-full space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-zinc-400">
                            Fatura:{" "}
                            <strong className="text-white font-semibold">
                              {formatCurrency(fatura.valorTotal)}
                            </strong>{" "}
                            <span className="text-[10px] text-zinc-500">
                              ({usedPct}%)
                            </span>
                          </span>

                          <span className="text-zinc-400">
                            Disponível:{" "}
                            <strong className="text-[#4DE8B3] font-semibold">
                              {formatCurrency(disponivel)}
                            </strong>{" "}
                            <span className="text-[10px] text-zinc-500">
                              (de {formatCurrency(fatura.limiteTotal)})
                            </span>
                          </span>
                        </div>

                        <div className="w-full h-2 rounded-full bg-[#1A162B] border border-white/5 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${usedPct}%`,
                              backgroundColor: fatura.corHex || "#9D4EDD",
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* SEÇÃO 4: ORÇAMENTOS DO MÊS + ECOSSISTEMA UNIVERSITÁRIO (RU E BIBLIOTECA) */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            {/* Orçamentos */}
            <div className="rounded-2xl bg-[#131022] border border-white/[0.07] p-5 sm:p-6 flex flex-col justify-between space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400 block mb-1">
                    LIMITES POR CATEGORIA
                  </span>
                  <h2 className="text-lg font-bold text-white">
                    Orçamentos do Mês
                  </h2>
                </div>

                <Link
                  href="/planejamento"
                  className="min-h-[44px] px-2 flex items-center gap-1 text-xs font-medium text-[#D6B2FF] hover:text-white transition-colors"
                >
                  <span>Planejar</span>
                  <ChevronRight size={14} />
                </Link>
              </div>

              {dashboard.orcamentosResumo.length === 0 ? (
                <div className="py-8 text-center space-y-1.5">
                  <p className="text-xs font-semibold text-white">
                    Nenhum orçamento definido para esta competência
                  </p>
                  <p className="text-[11px] text-zinc-400">
                    Defina tetos de gasto em Planejamento para acompanhar o progresso aqui.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {dashboard.orcamentosResumo.map((orc) => {
                    const pct =
                      orc.limiteMensal > 0
                        ? Math.min(
                            100,
                            Math.round((orc.gastoReal / orc.limiteMensal) * 100)
                          )
                        : 0;
                    const estourou = orc.restante < 0;

                    return (
                      <div key={orc.id} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: orc.categoriaCorHex }}
                            />
                            <span className="font-semibold text-white">
                              {orc.categoriaNome}
                            </span>
                          </div>

                          <div className="text-right">
                            <span className="font-semibold text-white">
                              {formatCurrency(orc.gastoReal)}
                            </span>
                            <span className="text-zinc-500">
                              {" "}
                              / {formatCurrency(orc.limiteMensal)}
                            </span>
                          </div>
                        </div>

                        <div className="w-full h-2 rounded-full bg-[#1A162B] border border-white/5 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: estourou
                                ? "#FF85A1"
                                : orc.categoriaCorHex,
                            }}
                          />
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-zinc-400">
                          <span>{pct}% utilizado</span>
                          <span
                            className={
                              estourou
                                ? "text-[#FF85A1] font-semibold"
                                : "text-[#4DE8B3]"
                            }
                          >
                            {estourou
                              ? `Excedido em ${formatCurrency(Math.abs(orc.restante))}`
                              : `Restam ${formatCurrency(orc.restante)}`}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Hub Universitário (RU + Biblioteca) */}
            <div className="rounded-2xl bg-[#131022] border border-white/[0.07] p-5 sm:p-6 flex flex-col justify-between space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400 block mb-1">
                    VIDA UNIVERSITÁRIA
                  </span>
                  <h2 className="text-lg font-bold text-white">
                    RU & Biblioteca
                  </h2>
                </div>

                <Link
                  href="/hub-academico"
                  className="min-h-[44px] px-2 flex items-center gap-1 text-xs font-medium text-[#FFD166] hover:text-white transition-colors"
                >
                  <span>Abrir Hub</span>
                  <ChevronRight size={14} />
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Carteirinha RU */}
                <div className="rounded-xl bg-[#19152B] border border-white/5 p-4 space-y-2.5">
                  <div className="flex items-center gap-2 text-[#FFD166]">
                    <UtensilsCrossed size={16} />
                    <span className="text-xs font-semibold text-white">
                      Saldo do RU
                    </span>
                  </div>
                  <div className="text-2xl font-bold text-white">
                    {formatCurrency(dashboard.saldoRu)}
                  </div>
                  <p className="text-[11px] text-zinc-400">
                    {Math.floor(dashboard.saldoRu / 3)} refeições (R$ 3) •{" "}
                    {Math.floor(dashboard.saldoRu)} tortas (R$ 1)
                  </p>
                </div>

                {/* Biblioteca */}
                <div className="rounded-xl bg-[#19152B] border border-white/5 p-4 space-y-2.5">
                  <div className="flex items-center gap-2 text-[#00E5FF]">
                    <BookOpen size={16} />
                    <span className="text-xs font-semibold text-white">
                      Biblioteca
                    </span>
                  </div>
                  <div className="text-2xl font-bold text-white">
                    {dashboard.bibliotecaResumo.totalLivrosAtivos}{" "}
                    <span className="text-xs font-normal text-zinc-400">
                      {dashboard.bibliotecaResumo.totalLivrosAtivos === 1
                        ? "livro ativo"
                        : "livros ativos"}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    {dashboard.bibliotecaResumo.livrosAtrasados > 0 ? (
                      <span className="text-[#FF85A1] font-semibold">
                        {dashboard.bibliotecaResumo.livrosAtrasados} em atraso
                      </span>
                    ) : (
                      <span className="text-[#4DE8B3]">Empréstimos em dia</span>
                    )}
                    <span className="text-zinc-600">•</span>
                    <span className="text-zinc-400">
                      Multas:{" "}
                      <strong className="text-white">
                        {formatCurrency(
                          dashboard.bibliotecaResumo.totalMultasPendentes
                        )}
                      </strong>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* SEÇÃO 5: ÚLTIMAS TRANSAÇÕES */}
          <section className="rounded-2xl bg-[#131022] border border-white/[0.07] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.06]">
              <div className="flex items-center gap-2">
                <Receipt size={16} className="text-[#4DE8B3]" />
                <h2 className="text-sm font-bold uppercase tracking-wider text-white">
                  Últimas Transações
                </h2>
              </div>

              <Link
                href="/planejamento"
                className="min-h-[44px] px-2 flex items-center gap-1 text-xs font-medium text-[#4DE8B3] hover:text-white transition-colors"
              >
                <span>Ver planejamento</span>
                <ChevronRight size={14} />
              </Link>
            </div>

            {dashboard.ultimasTransacoes.length === 0 ? (
              <p className="text-xs text-zinc-400 py-4 text-center">
                Nenhuma transação registrada até o momento.
              </p>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {dashboard.ultimasTransacoes.map((tx) => {
                  const isReceita = tx.tipo === "RECEITA";
                  return (
                    <div
                      key={tx.id}
                      className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                            isReceita
                              ? "bg-[#4DE8B3]/10 text-[#4DE8B3]"
                              : "bg-[#FF85A1]/10 text-[#FF85A1]"
                          }`}
                        >
                          {isReceita ? (
                            <ArrowUpRight size={16} />
                          ) : (
                            <ArrowDownLeft size={16} />
                          )}
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-white truncate">
                              {tx.descricao}
                            </span>
                            {tx.numeroParcela && tx.totalParcelas && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/5 text-zinc-300 shrink-0">
                                {tx.numeroParcela}/{tx.totalParcelas}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-[11px] text-zinc-400 mt-0.5">
                            <span className="flex items-center gap-1.5">
                              <span
                                className="w-2 h-2 rounded-full shrink-0"
                                style={{ backgroundColor: tx.categoriaCorHex }}
                              />
                              {tx.categoriaNome}
                            </span>
                            <span>•</span>
                            <span>{formatDatePtBr(tx.dataTransacao)}</span>
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span
                          className={`text-xs sm:text-sm font-bold block ${
                            isReceita ? "text-[#4DE8B3]" : "text-white"
                          }`}
                        >
                          {isReceita ? "+ " : "- "}
                          {formatCurrency(tx.valor)}
                        </span>
                        <span className="text-[10px] text-zinc-500 uppercase">
                          {tx.status}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
