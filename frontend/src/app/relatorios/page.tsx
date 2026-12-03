"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  FileText,
  Printer,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  Wallet,
  X,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import {
  MESES_NOMES,
  dashboardApi,
  extractErrorInfo,
  formatCurrency,
  formatDateBr,
  transacoesApi,
} from "@/lib/services";
import type { DashboardResponse, TransacaoResponse } from "@/types/api";

function escapeCsvField(value: string): string {
  const safe = value.replace(/"/g, '""');
  return `"${safe}"`;
}

export default function RelatoriosPage() {
  const { user } = useAuth();
  const now = new Date();
  const [mes, setMes] = useState<number>(now.getMonth() + 1);
  const [ano, setAno] = useState<number>(now.getFullYear());

  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [transacoes, setTransacoes] = useState<TransacaoResponse[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const [pdfModalOpen, setPdfModalOpen] = useState(false);

  const triggerReload = () => {
    setIsLoading(true);
    setLoadError(null);
    setRefreshTick((prev) => prev + 1);
  };

  useEffect(() => {
    let active = true;

    Promise.all([
      dashboardApi.buscar(mes, ano),
      transacoesApi.listar({ mes, ano }),
    ])
      .then(([dashRes, txRes]) => {
        if (!active) return;
        setDashboard(dashRes);
        setTransacoes(txRes);
        setLoadError(null);
      })
      .catch((err) => {
        if (!active) return;
        const info = extractErrorInfo(err);
        setLoadError(info.message);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [mes, ano, refreshTick]);

  const handlePreviousMonth = () => {
    setIsLoading(true);
    if (mes === 1) {
      setMes(12);
      setAno((prev) => prev - 1);
    } else {
      setMes((prev) => prev - 1);
    }
  };

  const handleNextMonth = () => {
    setIsLoading(true);
    if (mes === 12) {
      setMes(1);
      setAno((prev) => prev + 1);
    } else {
      setMes((prev) => prev + 1);
    }
  };

  const handleExportCsv = () => {
    const header = [
      "Data",
      "Descrição",
      "Categoria",
      "Tipo",
      "Origem",
      "Parcela",
      "Status",
      "Valor (BRL)",
    ].join(";");

    const rows = transacoes.map((tx) => {
      const origem = tx.contaNomeBanco
        ? `Conta: ${tx.contaNomeBanco}`
        : tx.cartaoNome
          ? `Cartão: ${tx.cartaoNome}`
          : "Sem origem";
      const parcela =
        tx.numeroParcela && tx.totalParcelas
          ? `${tx.numeroParcela}/${tx.totalParcelas}`
          : "-";
      const valorFormatted = tx.valor.toFixed(2).replace(".", ",");

      return [
        escapeCsvField(formatDateBr(tx.dataTransacao)),
        escapeCsvField(tx.descricao),
        escapeCsvField(tx.categoriaNome),
        escapeCsvField(tx.tipo),
        escapeCsvField(origem),
        escapeCsvField(parcela),
        escapeCsvField(tx.status),
        escapeCsvField(valorFormatted),
      ].join(";");
    });

    const csvContent = "\uFEFF" + [header, ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute(
      "download",
      `manns-extrato-${ano}-${String(mes).padStart(2, "0")}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const anosDisponiveis = Array.from(
    new Set([now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1, ano])
  ).sort((a, b) => a - b);

  const mesNome = MESES_NOMES[mes - 1];

  return (
    <div className="max-w-[1240px] mx-auto space-y-6 pb-10 select-none">
      {/* CABEÇALHO */}
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-widest text-[#FF85A1] block mb-1">
            CENTRAL FINANCEIRA
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Exportar e relatórios
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            Demonstrativos reais por competência com exportação CSV e impressão em PDF.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-[#131022] border border-white/10 rounded-xl p-1 gap-1">
            <button
              type="button"
              onClick={handlePreviousMonth}
              aria-label="Mês anterior"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-white cursor-pointer"
            >
              <ChevronLeft size={16} />
            </button>

            <div className="flex items-center gap-1.5 px-1.5">
              <Calendar size={14} className="text-[#FF85A1] shrink-0" />
              <select
                aria-label="Selecionar mês"
                value={mes}
                onChange={(e) => {
                  setIsLoading(true);
                  setMes(Number(e.target.value));
                }}
                className="min-h-[36px] bg-transparent text-xs font-semibold text-white focus:outline-none cursor-pointer"
              >
                {MESES_NOMES.map((nome, idx) => (
                  <option key={nome} value={idx + 1}>
                    {nome}
                  </option>
                ))}
              </select>

              <select
                aria-label="Selecionar ano"
                value={ano}
                onChange={(e) => {
                  setIsLoading(true);
                  setAno(Number(e.target.value));
                }}
                className="min-h-[36px] bg-transparent text-xs font-semibold text-zinc-300 focus:outline-none cursor-pointer"
              >
                {anosDisponiveis.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="Próximo mês"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-white cursor-pointer"
            >
              <ChevronRight size={16} />
            </button>
          </div>

          <button
            type="button"
            onClick={triggerReload}
            disabled={isLoading}
            className="min-h-[44px] px-4 rounded-xl bg-[#131022] border border-white/10 text-xs font-semibold text-zinc-200 hover:text-white flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw
              size={15}
              className={isLoading ? "animate-spin text-[#FF85A1]" : "text-[#FF85A1]"}
            />
            <span>Atualizar</span>
          </button>
        </div>
      </header>

      {/* ERRO */}
      {loadError && !isLoading && (
        <div className="rounded-2xl bg-[#131022] border border-rose-500/30 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <AlertCircle size={20} className="text-rose-400 shrink-0" />
            <div>
              <h2 className="text-sm font-bold text-white">
                Erro ao carregar relatório
              </h2>
              <p className="text-xs text-zinc-400">{loadError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={triggerReload}
            className="min-h-[44px] px-5 rounded-xl bg-[#FF85A1] text-[#090812] text-xs font-bold cursor-pointer"
          >
            Tentar novamente
          </button>
        </div>
      )}

      {/* SKELETON */}
      {isLoading && (
        <div className="space-y-6 animate-pulse">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-28 rounded-2xl bg-[#131022] border border-white/[0.06]"
              />
            ))}
          </div>
          <div className="h-44 rounded-2xl bg-[#131022] border border-white/[0.06]" />
        </div>
      )}

      {!isLoading && dashboard && (
        <>
          {/* MÉTRICAS CONSOLIDADAS */}
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-2xl bg-[#131022] border border-white/[0.07] p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-400">
                  Total de Receitas
                </span>
                <TrendingUp size={16} className="text-[#10E59B]" />
              </div>
              <div className="text-2xl font-bold text-[#10E59B]">
                {formatCurrency(dashboard.receitasMes)}
              </div>
              <div className="w-full h-1.5 rounded-full bg-[#10E59B]/20 overflow-hidden">
                <div className="h-full w-full bg-[#10E59B] rounded-full" />
              </div>
            </div>

            <div className="rounded-2xl bg-[#131022] border border-white/[0.07] p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-400">
                  Total de Despesas
                </span>
                <TrendingDown size={16} className="text-[#FF85A1]" />
              </div>
              <div className="text-2xl font-bold text-[#FF85A1]">
                {formatCurrency(dashboard.despesasMes)}
              </div>
              <div className="w-full h-1.5 rounded-full bg-[#FF85A1]/20 overflow-hidden">
                <div className="h-full w-full bg-[#FF85A1] rounded-full" />
              </div>
            </div>

            <div className="rounded-2xl bg-[#131022] border border-white/[0.07] p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-400">
                  Saldo Final ({mesNome})
                </span>
                <Wallet size={16} className="text-[#D6B2FF]" />
              </div>
              <div className="text-2xl font-bold text-white">
                {formatCurrency(dashboard.balancoMes)}
              </div>
              <div className="w-full h-1.5 rounded-full bg-[#D6B2FF]/20 overflow-hidden">
                <div className="h-full w-full bg-[#D6B2FF] rounded-full" />
              </div>
            </div>
          </section>

          {/* EXPORTAÇÃO RÁPIDA */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <button
              type="button"
              onClick={() => setPdfModalOpen(true)}
              className="rounded-2xl bg-gradient-to-br from-[#19152B] to-[#131022] border border-[#FF85A1]/25 hover:border-[#FF85A1]/60 p-6 text-left flex items-center justify-between gap-4 transition-all cursor-pointer"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-[#FF85A1]">
                  <FileText size={20} />
                  <span className="text-sm font-bold text-white">
                    Demonstrativo Consolidado (PDF)
                  </span>
                </div>
                <p className="text-xs text-zinc-400">
                  Visualize o extrato completo de {mesNome}/{ano} formatado para impressão ou salvar em PDF.
                </p>
              </div>
              <span className="min-h-[44px] px-4 rounded-xl bg-[#FF85A1]/15 text-[#FF85A1] text-xs font-bold flex items-center gap-1.5 shrink-0">
                <Printer size={15} />
                <span>Abrir</span>
              </span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="rounded-2xl bg-gradient-to-br from-[#19152B] to-[#131022] border border-[#4DE8B3]/25 hover:border-[#4DE8B3]/60 p-6 text-left flex items-center justify-between gap-4 transition-all cursor-pointer"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-[#4DE8B3]">
                  <FileSpreadsheet size={20} />
                  <span className="text-sm font-bold text-white">
                    Exportar Planilha (.CSV)
                  </span>
                </div>
                <p className="text-xs text-zinc-400">
                  Baixe imediatamente todas as {transacoes.length} movimentações reais de {mesNome}/{ano}.
                </p>
              </div>
              <span className="min-h-[44px] px-4 rounded-xl bg-[#4DE8B3] text-[#090812] text-xs font-bold flex items-center gap-1.5 shrink-0">
                <Download size={15} />
                <span>Baixar CSV</span>
              </span>
            </button>
          </section>

          {/* CONFERÊNCIA DAS TRANSAÇÕES DO PERÍODO */}
          <section className="rounded-2xl bg-[#131022] border border-white/[0.07] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.06]">
              <h2 className="text-base font-bold text-white">
                Movimentações de {mesNome} / {ano} ({transacoes.length})
              </h2>
              <span className="text-xs text-zinc-400">
                Saldo em contas:{" "}
                <strong className="text-white">
                  {formatCurrency(dashboard.saldoTotalContas)}
                </strong>
              </span>
            </div>

            {transacoes.length === 0 ? (
              <p className="text-xs text-zinc-400 py-8 text-center">
                Nenhuma transação registrada para esta competência.
              </p>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {transacoes.map((tx) => {
                  const isRec = tx.tipo === "RECEITA";
                  const origem = tx.contaNomeBanco
                    ? tx.contaNomeBanco
                    : tx.cartaoNome
                      ? `Cartão ${tx.cartaoNome}`
                      : "—";

                  return (
                    <div
                      key={tx.id}
                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-white truncate">
                          {tx.descricao}
                        </p>
                        <p className="text-[11px] text-zinc-400">
                          {formatDateBr(tx.dataTransacao)} • {tx.categoriaNome} •{" "}
                          {origem} • {tx.status}
                        </p>
                      </div>
                      <span
                        className={`font-bold shrink-0 ${
                          isRec ? "text-[#4DE8B3]" : "text-[#FF85A1]"
                        }`}
                      >
                        {isRec ? "+ " : "- "}
                        {formatCurrency(tx.valor)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}

      {/* MODAL: PRÉ-VISUALIZAÇÃO / IMPRESSÃO PDF */}
      {pdfModalOpen && dashboard && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-3xl rounded-2xl bg-[#131024] border border-white/10 p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#FF85A1]">
                  DEMONSTRATIVO FINANCEIRO MANNS
                </span>
                <h3 className="text-lg font-bold text-white">
                  {user?.nome || "Estudante"} — {mesNome} de {ano}
                </h3>
                <p className="text-xs text-zinc-400">
                  {[user?.curso, user?.universidade].filter(Boolean).join(" • ") ||
                    user?.email}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="min-h-[44px] px-4 rounded-xl bg-[#FF85A1] text-[#090812] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer size={15} />
                  <span>Imprimir / Salvar PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPdfModalOpen(false)}
                  aria-label="Fechar"
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-zinc-400 hover:text-white cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 text-xs">
              <div className="rounded-xl bg-[#19152B] p-3">
                <span className="text-zinc-400 block">Receitas</span>
                <strong className="text-sm text-[#4DE8B3]">
                  {formatCurrency(dashboard.receitasMes)}
                </strong>
              </div>
              <div className="rounded-xl bg-[#19152B] p-3">
                <span className="text-zinc-400 block">Despesas</span>
                <strong className="text-sm text-[#FF85A1]">
                  {formatCurrency(dashboard.despesasMes)}
                </strong>
              </div>
              <div className="rounded-xl bg-[#19152B] p-3">
                <span className="text-zinc-400 block">Balanço</span>
                <strong className="text-sm text-white">
                  {formatCurrency(dashboard.balancoMes)}
                </strong>
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                Extrato Detalhado ({transacoes.length} lançamentos)
              </h4>
              <div className="divide-y divide-white/[0.06] rounded-xl bg-[#19152B] px-4">
                {transacoes.length === 0 ? (
                  <p className="text-xs text-zinc-400 py-4 text-center">
                    Nenhum lançamento neste período.
                  </p>
                ) : (
                  transacoes.map((tx) => (
                    <div
                      key={tx.id}
                      className="py-2.5 flex items-center justify-between text-xs gap-3"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-white truncate">
                          {tx.descricao}
                        </p>
                        <p className="text-[10px] text-zinc-400">
                          {formatDateBr(tx.dataTransacao)} • {tx.categoriaNome}
                        </p>
                      </div>
                      <span
                        className={`font-bold shrink-0 ${
                          tx.tipo === "RECEITA" ? "text-[#4DE8B3]" : "text-white"
                        }`}
                      >
                        {tx.tipo === "RECEITA" ? "+ " : "- "}
                        {formatCurrency(tx.valor)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
