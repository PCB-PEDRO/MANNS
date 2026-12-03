"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Calendar,
  ChevronDown,
  ChevronRight,
  Download,
  FileText,
  FileSpreadsheet,
  CheckCircle2,
  X,
} from "lucide-react";
import GlassModal from "@/components/GlassModal";
import { useAuth } from "@/contexts/AuthContext";
import { ApiError } from "@/lib/api";
import {
  MESES_NOMES,
  bibliotecaApi,
  contasApi,
  extractErrorInfo,
  ruApi,
  transacoesApi,
} from "@/lib/services";
import {
  buildUnifiedStatement,
  formatSignedBrAmount,
  generateStatementCsv,
  type StatementPeriodMode,
} from "@/lib/statement";
import type {
  ContaResponse,
  MultaBibliotecaResponse,
  RuResumoResponse,
  TransacaoResponse,
} from "@/types/api";

// Tipos e Interfaces
interface ReportItem {
  id: string;
  name: string;
  size: string;
  period: string;
  format: "PDF" | "CSV";
  createdAt: string;
}

interface PeriodMetrics {
  month: string;
  income: number;
  expenses: number;
  balance: number;
  performance: string;
}

function formatContaTipoLabel(tipo: string): string {
  switch (tipo) {
    case "CORRENTE":
      return "Conta corrente";
    case "POUPANCA":
      return "Reserva estudantil";
    case "UNIVERSITARIA":
      return "Conta universitária";
    default:
      return tipo;
  }
}

function getCurrentEmittedAtLabel(): string {
  return new Date().toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function RelatoriosPage() {
  const { user } = useAuth();
  const now = useMemo(() => new Date(), []);

  // 1. Estados de Período (Extrato completo por padrão ou competência mensal)
  const [periodMode, setPeriodMode] = useState<StatementPeriodMode>("all");
  const [mes, setMes] = useState<number>(now.getMonth() + 1);
  const [ano, setAno] = useState<number>(now.getFullYear());
  const [isMonthDropdownOpen, setIsMonthDropdownOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [emittedAtLabel, setEmittedAtLabel] = useState<string>(() =>
    getCurrentEmittedAtLabel()
  );

  const selectedPeriodLabel =
    periodMode === "all"
      ? "Todo o período (Extrato completo)"
      : `${MESES_NOMES[mes - 1]} de ${ano}`;

  const monthOptions = useMemo(() => {
    const opts: { mes: number; ano: number; label: string }[] = [];
    for (let i = 0; i < 6; i += 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      opts.push({
        mes: d.getMonth() + 1,
        ano: d.getFullYear(),
        label: `${MESES_NOMES[d.getMonth()]} de ${d.getFullYear()}`,
      });
    }
    return opts;
  }, [now]);

  // Dados reais unificados do back-end
  const [transacoes, setTransacoes] = useState<TransacaoResponse[]>([]);
  const [contas, setContas] = useState<ContaResponse[]>([]);
  const [ruResumo, setRuResumo] = useState<RuResumoResponse | null>(null);
  const [multasPagas, setMultasPagas] = useState<MultaBibliotecaResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const transacoesPromise =
      periodMode === "all"
        ? transacoesApi.listar()
        : transacoesApi.listar({ mes, ano });

    const ruPromise = ruApi.resumo().catch((err) => {
      if (err instanceof ApiError && err.status === 404) {
        return null;
      }
      throw err;
    });

    Promise.all([
      transacoesPromise,
      contasApi.listar(),
      ruPromise,
      bibliotecaApi.listarMultas("PAGA"),
    ])
      .then(([txRes, contasRes, ruRes, multasRes]) => {
        if (!active) return;
        setTransacoes(txRes);
        setContas(contasRes);
        setRuResumo(ruRes);
        setMultasPagas(multasRes);
        setEmittedAtLabel(getCurrentEmittedAtLabel());
      })
      .catch((err) => {
        if (!active) return;
        const info = extractErrorInfo(err);
        setToastMessage(info.message);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [periodMode, mes, ano]);

  const statement = useMemo(
    () =>
      buildUnifiedStatement({
        transacoes,
        ruResumo,
        multasPagas,
        contas,
        periodMode,
        mes,
        ano,
      }),
    [transacoes, ruResumo, multasPagas, contas, periodMode, mes, ano]
  );

  const currentMetrics: PeriodMetrics = useMemo(() => {
    const income = statement.totalEntradas;
    const expenses = statement.totalSaidas;
    const balance = statement.balancoPeriodo;
    const pct =
      income > 0 ? ((balance / income) * 100).toFixed(1).replace(".", ",") : "0,0";
    return {
      month: selectedPeriodLabel,
      income,
      expenses,
      balance,
      performance: `${balance >= 0 ? "+ " : ""}${pct}%`,
    };
  }, [statement, selectedPeriodLabel]);

  // 2. Histórico de Relatórios Recentes
  const [reports, setReports] = useState<ReportItem[]>(() => {
    const baseOpts: ReportItem[] = [
      {
        id: "rep-all",
        name: "Extrato Bancário Completo — Unificado",
        size: "PDF",
        period: "Todo o período (Extrato completo)",
        format: "PDF",
        createdAt: "Disponível",
      },
    ];
    for (let i = 0; i < 3; i += 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const mNome = MESES_NOMES[d.getMonth()];
      const mShort = mNome.slice(0, 3).toLowerCase();
      const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
      baseOpts.push({
        id: `rep-${i + 1}`,
        name:
          i % 2 === 0
            ? `Movimentações — ${mNome} ${d.getFullYear()}`
            : `Relatório mensal — ${mNome} ${d.getFullYear()}`,
        size: i % 2 === 0 ? "CSV" : "PDF",
        period: `01 ${mShort} — ${String(lastDay).padStart(2, "0")} ${mShort} ${d.getFullYear()}`,
        format: i % 2 === 0 ? "CSV" : "PDF",
        createdAt: `${mNome.slice(0, 3)} ${d.getFullYear()}`,
      });
    }
    return baseOpts;
  });

  // 3. Modais e Toasts
  const [showPdfPreviewModal, setShowPdfPreviewModal] = useState(false);
  const [showAllReportsModal, setShowAllReportsModal] = useState(false);
  const [historyFilter, setHistoryFilter] = useState<"all" | "PDF" | "CSV">("all");

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  };

  // Formatação de Moeda
  const formatCurrency = (val: number) => {
    return val.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
  };

  const defaultCsvFilename =
    periodMode === "all"
      ? "extrato-manns-completo.csv"
      : `extrato-manns-${String(mes).padStart(2, "0")}-${ano}.csv`;

  const defaultPdfFilename =
    periodMode === "all"
      ? "extrato-manns-completo.pdf"
      : `extrato-manns-${String(mes).padStart(2, "0")}-${ano}.pdf`;

  // 4. Função Real de Download do Extrato Unificado em CSV (UTF-8 BOM + ';')
  const handleDownloadCsv = (reportName = defaultCsvFilename) => {
    const issuedNow = getCurrentEmittedAtLabel();
    setEmittedAtLabel(issuedNow);

    const csvContent = generateStatementCsv({
      summary: statement,
      user,
      periodLabel: selectedPeriodLabel,
      emittedAtLabel: issuedNow,
    });

    const blob = new Blob([csvContent], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", reportName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setReports((prev) => [
      {
        id: `rep-csv-${Date.now()}`,
        name: `Extrato CSV — ${selectedPeriodLabel}`,
        size: `${statement.entries.length} movimentações`,
        period: selectedPeriodLabel,
        format: "CSV",
        createdAt: "Agora",
      },
      ...prev,
    ]);

    showToast(`Arquivo CSV "${reportName}" gerado e baixado com sucesso!`);
  };

  // Ação de Download / Impressão de PDF Real
  const handleDownloadPdf = (reportName = defaultPdfFilename) => {
    const issuedNow = getCurrentEmittedAtLabel();
    setEmittedAtLabel(issuedNow);

    setReports((prev) => [
      {
        id: `rep-pdf-${Date.now()}`,
        name: `Extrato PDF — ${selectedPeriodLabel}`,
        size: `${statement.entries.length} movimentações`,
        period: selectedPeriodLabel,
        format: "PDF",
        createdAt: "Agora",
      },
      ...prev,
    ]);

    if (typeof window !== "undefined") {
      setTimeout(() => {
        window.print();
      }, 60);
    }
    showToast(`Impressão / PDF de "${reportName}" preparado!`);
  };

  const academicInfoParts = [
    user?.universidade,
    user?.curso,
    user?.matriculaRa
      ? `Matrícula ${user.matriculaRa}`
      : ruResumo?.carteirinha?.matriculaRu
        ? `RU ${ruResumo.carteirinha.matriculaRu}`
        : null,
  ].filter(Boolean);

  return (
    <>
      <div className="no-print max-w-[1240px] mx-auto space-y-8 pb-16 select-none relative">
        {/* TOAST FLUTUANTE */}
        {toastMessage && (
          <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 bg-[#1A162B] border border-[#FF85A1]/40 text-white px-4 py-3 rounded-xl shadow-2xl shadow-pink-950/60 transition-all animate-bounce">
            <CheckCircle2 size={18} className="text-[#4DE8B3]" />
            <span className="text-xs font-medium">{toastMessage}</span>
            <button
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
              Central Financeira
            </span>
            <h1 className="text-3xl font-bold text-white tracking-tight leading-tight">
              Exportar e relatórios
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400 mt-1">
              Organize seus dados e leve sua vida financeira com você.
            </p>
          </div>

          {/* Seletor de Período Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsMonthDropdownOpen(!isMonthDropdownOpen)}
              className="bg-[#131024] border border-white/10 hover:border-white/20 text-zinc-200 px-4 py-2.5 rounded-xl font-medium text-xs flex items-center gap-2 cursor-pointer transition-colors shadow-sm"
            >
              <Calendar size={15} className="text-zinc-400" />
              <span>{selectedPeriodLabel}</span>
              <ChevronDown
                size={14}
                className={`text-zinc-400 transition-transform duration-200 ${
                  isMonthDropdownOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {isMonthDropdownOpen && (
              <div className="absolute right-0 top-12 w-64 bg-[#131024] border border-white/10 rounded-xl p-1.5 shadow-2xl z-40">
                <button
                  type="button"
                  onClick={() => {
                    if (periodMode !== "all") {
                      setIsLoading(true);
                      setPeriodMode("all");
                      showToast("Carregando extrato completo (todo o período).");
                    }
                    setIsMonthDropdownOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 text-xs rounded-lg transition-colors cursor-pointer ${
                    periodMode === "all"
                      ? "bg-[#D6B2FF] text-[#0B0914] font-semibold"
                      : "text-zinc-300 hover:bg-white/5"
                  }`}
                >
                  Todo o período (Extrato completo)
                </button>
                <div className="my-1 border-t border-white/5" />
                {monthOptions.map((opt) => {
                  const isActiveMonth =
                    periodMode === "month" && opt.mes === mes && opt.ano === ano;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => {
                        if (periodMode !== "month" || opt.mes !== mes || opt.ano !== ano) {
                          setIsLoading(true);
                          setPeriodMode("month");
                          setMes(opt.mes);
                          setAno(opt.ano);
                          showToast(`Carregando extrato de ${opt.label}.`);
                        }
                        setIsMonthDropdownOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 text-xs rounded-lg transition-colors cursor-pointer ${
                        isActiveMonth
                          ? "bg-[#D6B2FF] text-[#0B0914] font-semibold"
                          : "text-zinc-300 hover:bg-white/5"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </header>

        {/* 2. MÉTRICAS CONSOLIDADAS (LINHA SUPERIOR) */}
        <div className="rounded-2xl border border-white/5 bg-[#131024] p-6 shadow-lg">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 divide-y md:divide-y-0 md:divide-x divide-white/5">
            {/* Total de Receitas */}
            <div className="flex items-center">
              <span className="w-2 h-10 rounded-full bg-[#10E59B] shrink-0 mr-4 shadow-[0_0_10px_rgba(16,229,155,0.4)]" />
              <div>
                <span className="text-xs text-zinc-400 font-medium block">Total de Receitas</span>
                <span className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-0.5 block">
                  {isLoading ? "..." : formatCurrency(currentMetrics.income)}
                </span>
              </div>
            </div>

            {/* Total de Despesas */}
            <div className="flex items-center pt-4 md:pt-0 md:pl-6">
              <span className="w-2 h-10 rounded-full bg-[#FF85A1] shrink-0 mr-4 shadow-[0_0_10px_rgba(255,133,161,0.4)]" />
              <div>
                <span className="text-xs text-zinc-400 font-medium block">Total de Despesas</span>
                <span className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-0.5 block">
                  {isLoading ? "..." : formatCurrency(currentMetrics.expenses)}
                </span>
              </div>
            </div>

            {/* Saldo Final com Badge */}
            <div className="flex items-center justify-between pt-4 md:pt-0 md:pl-6">
              <div className="flex items-center">
                <span className="w-2 h-10 rounded-full bg-[#D6B2FF] shrink-0 mr-4 shadow-[0_0_10px_rgba(214,178,255,0.4)]" />
                <div>
                  <span className="text-xs text-zinc-400 font-medium block">Saldo Final</span>
                  <span className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-0.5 block">
                    {isLoading ? "..." : formatCurrency(currentMetrics.balance)}
                  </span>
                </div>
              </div>

              <span className="bg-[#10E59B]/15 text-[#10E59B] border border-[#10E59B]/25 text-xs font-semibold px-2.5 py-1 rounded-full shrink-0">
                {currentMetrics.performance}
              </span>
            </div>
          </div>
        </div>

        {/* 3. EXPORTAÇÃO RÁPIDA (CARDS DE PDF & CSV) */}
        <section className="space-y-5 pt-2">
          <div className="text-center space-y-1">
            <span className="text-[10px] font-semibold tracking-wider text-zinc-400 uppercase block">
              Exportação Rápida
            </span>
            <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              Como você quer seus dados?
            </h2>
            <p className="text-xs text-zinc-400">
              Escolha o formato ideal para visualizar ou analisar suas finanças.
            </p>
          </div>

          {/* 2 Grandes Cards de Ação */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 max-w-4xl mx-auto">
            {/* Card: Baixar PDF */}
            <div
              onClick={() => {
                setEmittedAtLabel(getCurrentEmittedAtLabel());
                setShowPdfPreviewModal(true);
              }}
              className="rounded-2xl border border-[#9D4EDD]/25 bg-gradient-to-r from-[#1A142D] to-[#141026] p-5 sm:p-6 shadow-lg flex items-center justify-between hover:border-[#9D4EDD]/50 hover:bg-[#1E1736] transition-all cursor-pointer group relative overflow-hidden"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-[#9D4EDD]/20 border border-[#9D4EDD]/30 text-[#D6B2FF] flex items-center justify-center shrink-0 shadow-lg group-hover:scale-105 transition-transform">
                  <FileText size={22} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white group-hover:text-[#D6B2FF] transition-colors">
                    Baixar PDF
                  </h3>
                  <p className="text-xs text-zinc-400 mt-0.5">Relatório visual completo</p>
                </div>
              </div>

              <div className="w-10 h-10 rounded-xl bg-white/5 group-hover:bg-[#D6B2FF] text-zinc-400 group-hover:text-[#0B0914] border border-white/5 flex items-center justify-center transition-all shrink-0">
                <Download size={18} />
              </div>
            </div>

            {/* Card: Exportar CSV */}
            <div
              onClick={() => handleDownloadCsv()}
              className="rounded-2xl border border-[#10E59B]/25 bg-gradient-to-r from-[#102420] to-[#0E1A18] p-5 sm:p-6 shadow-lg flex items-center justify-between hover:border-[#10E59B]/50 hover:bg-[#142C27] transition-all cursor-pointer group relative overflow-hidden"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-[#10E59B]/20 border border-[#10E59B]/30 text-[#4DE8B3] flex items-center justify-center shrink-0 shadow-lg group-hover:scale-105 transition-transform">
                  <FileSpreadsheet size={22} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white group-hover:text-[#4DE8B3] transition-colors">
                    Exportar CSV
                  </h3>
                  <p className="text-xs text-zinc-400 mt-0.5">Dados prontos para planilhas</p>
                </div>
              </div>

              <div className="w-10 h-10 rounded-xl bg-white/5 group-hover:bg-[#4DE8B3] text-zinc-400 group-hover:text-[#0B0914] border border-white/5 flex items-center justify-center transition-all shrink-0">
                <Download size={18} />
              </div>
            </div>
          </div>
        </section>

        {/* 4. HISTÓRICO: RELATÓRIOS RECENTES */}
        <section className="space-y-4 pt-2">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[10px] font-semibold tracking-wider text-zinc-500 uppercase block mb-0.5">
                Histórico
              </span>
              <h2 className="text-lg font-bold text-white tracking-tight">Relatórios Recentes</h2>
            </div>

            <button
              type="button"
              onClick={() => setShowAllReportsModal(true)}
              className="text-xs font-semibold text-zinc-400 hover:text-white flex items-center gap-1 cursor-pointer transition-colors"
            >
              <span>Ver todos</span>
              <ChevronRight size={14} />
            </button>
          </div>

          {/* Tabela do Histórico */}
          <div className="rounded-2xl border border-white/5 bg-[#131024] p-5 shadow-lg overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/5 text-[10px] font-semibold text-zinc-500 uppercase tracking-wider">
                  <th className="pb-3 pl-2">Arquivo</th>
                  <th className="pb-3">Período</th>
                  <th className="pb-3 text-center sm:text-left">Formato</th>
                  <th className="pb-3 hidden sm:table-cell">Criado em</th>
                  <th className="pb-3 pr-2 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {reports.slice(0, 3).map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-white/[0.02] transition-colors group cursor-pointer"
                    onClick={() => {
                      if (item.format === "PDF") {
                        setEmittedAtLabel(getCurrentEmittedAtLabel());
                        setShowPdfPreviewModal(true);
                      } else {
                        handleDownloadCsv(defaultCsvFilename);
                      }
                    }}
                  >
                    {/* Arquivo */}
                    <td className="py-4 pl-2">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                            item.format === "PDF"
                              ? "bg-[#9D4EDD]/15 text-[#D6B2FF] border border-[#9D4EDD]/25"
                              : "bg-[#10E59B]/15 text-[#4DE8B3] border border-[#10E59B]/25"
                          }`}
                        >
                          {item.format === "PDF" ? <FileText size={18} /> : <FileSpreadsheet size={18} />}
                        </div>
                        <div>
                          <h4 className="font-semibold text-white group-hover:text-[#D6B2FF] transition-colors">
                            {item.name}
                          </h4>
                          <span className="text-[10px] text-zinc-500">{item.size}</span>
                        </div>
                      </div>
                    </td>

                    {/* Período */}
                    <td className="py-4 text-zinc-400 font-medium">{item.period}</td>

                    {/* Formato */}
                    <td className="py-4 text-center sm:text-left">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider ${
                          item.format === "PDF"
                            ? "bg-[#9D4EDD]/20 text-[#D6B2FF] border border-[#9D4EDD]/30"
                            : "bg-[#10E59B]/20 text-[#4DE8B3] border border-[#10E59B]/30"
                        }`}
                      >
                        {item.format}
                      </span>
                    </td>

                    {/* Criado em */}
                    <td className="py-4 text-zinc-400 hidden sm:table-cell">{item.createdAt}</td>

                    {/* Botão de Download */}
                    <td className="py-4 pr-2 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (item.format === "PDF") {
                            handleDownloadPdf(defaultPdfFilename);
                          } else {
                            handleDownloadCsv(defaultCsvFilename);
                          }
                        }}
                        className="text-zinc-500 hover:text-white p-2 rounded-lg hover:bg-white/5 transition-colors cursor-pointer inline-flex"
                        title={`Baixar ${item.name}`}
                      >
                        <Download size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 5. MODAL: PREVIEW DO EXTRATO BANCÁRIO PDF */}
        <GlassModal
          isOpen={showPdfPreviewModal}
          onClose={() => setShowPdfPreviewModal(false)}
          icon={<FileText size={18} className="text-[#D6B2FF]" />}
          title={`Extrato Bancário MANNS — ${selectedPeriodLabel}`}
          subtitle={`Pré-visualização unificada (${statement.entries.length} movimentações)`}
          maxWidthClass="max-w-4xl"
          zIndexClass="z-50"
          bodyClassName="space-y-4 text-xs text-zinc-300"
          footerLeft={
            <span className="text-xs text-zinc-400">Formato: PDF / Pronto para impressão</span>
          }
          footer={
            <>
              <button
                type="button"
                onClick={() => setShowPdfPreviewModal(false)}
                className="glass-btn-secondary"
              >
                Fechar
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowPdfPreviewModal(false);
                  handleDownloadPdf(defaultPdfFilename);
                }}
                className="glass-btn-primary inline-flex items-center gap-1.5"
              >
                <Download size={14} />
                <span>Baixar Arquivo PDF</span>
              </button>
            </>
          }
        >
          {/* Resumo Único Consolidado do Extrato */}
          <div className="glass-summary space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/[0.08]">
              <div>
                <h4 className="text-sm font-bold text-white tracking-wider">MANNS FINANCE</h4>
                <span className="text-xs text-zinc-200 font-medium block mt-0.5">
                  Titular: {user?.nome || "Estudante"}
                </span>
                {academicInfoParts.length > 0 && (
                  <span className="text-[11px] text-zinc-400 block">
                    {academicInfoParts.join(" • ")}
                  </span>
                )}
              </div>
              <div className="sm:text-right">
                <span className="font-semibold text-white block">Extrato Bancário Consolidado</span>
                <span className="text-[11px] text-zinc-300 block">
                  Período: {selectedPeriodLabel}
                </span>
                <span className="text-[10px] text-zinc-400 block">
                  Emitido em {emittedAtLabel}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div>
                <span className="text-[10px] text-zinc-400 block uppercase font-medium">
                  Saldo em Contas
                </span>
                <span
                  className={`text-sm font-bold tabular-nums mt-0.5 block ${
                    statement.saldoTotalContas < 0 ? "text-red-400" : "text-white"
                  }`}
                >
                  {formatCurrency(statement.saldoTotalContas)}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-zinc-400 block uppercase font-medium">
                  Total de Entradas
                </span>
                <span className="text-sm font-bold tabular-nums text-[#4DE8B3] mt-0.5 block">
                  + {formatCurrency(statement.totalEntradas)}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-zinc-400 block uppercase font-medium">
                  Total de Saídas
                </span>
                <span className="text-sm font-bold tabular-nums text-[#FF85A1] mt-0.5 block">
                  - {formatCurrency(statement.totalSaidas)}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-zinc-400 block uppercase font-medium">
                  Balanço do Período
                </span>
                <span
                  className={`text-sm font-bold tabular-nums mt-0.5 block ${
                    statement.balancoPeriodo >= 0 ? "text-[#4DE8B3]" : "text-red-400"
                  }`}
                >
                  {statement.balancoPeriodo >= 0 ? "+ " : "- "}
                  {formatCurrency(Math.abs(statement.balancoPeriodo))}
                </span>
              </div>
            </div>
          </div>

          {/* Contas Bancárias Conectadas (Flat List) */}
          {statement.contas.length > 0 && (
            <div className="space-y-1.5">
              <h5 className="font-semibold text-zinc-400 text-[11px] uppercase tracking-wider px-1">
                Contas Bancárias
              </h5>
              <div className="divide-y divide-white/[0.06] border-t border-b border-white/[0.06]">
                {statement.contas.map((conta) => (
                  <div
                    key={conta.id}
                    className="flex items-center justify-between py-2 px-2.5 rounded-lg hover:bg-white/[0.03] text-[11px] transition-colors"
                  >
                    <div className="min-w-0 pr-2 flex items-center gap-2">
                      <span className="font-semibold text-white truncate">{conta.nomeBanco}</span>
                      <span className="text-[10px] text-zinc-400 shrink-0">
                        • {formatContaTipoLabel(conta.tipo)}
                      </span>
                    </div>
                    <span
                      className={`font-bold tabular-nums shrink-0 ${
                        conta.saldoDisponivel < 0 ? "text-red-400" : "text-[#4DE8B3]"
                      }`}
                    >
                      {formatCurrency(conta.saldoDisponivel)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tabela Completa de Movimentações */}
          <div className="space-y-1.5 pt-1">
            <h5 className="font-semibold text-zinc-400 text-[11px] uppercase tracking-wider px-1">
              Movimentações do Extrato ({statement.entries.length})
            </h5>

            {statement.entries.length === 0 ? (
              <div className="py-6 text-[11px] text-zinc-400 text-center border-t border-white/[0.06]">
                Nenhuma movimentação registrada neste período.
              </div>
            ) : (
              <div className="overflow-x-auto border-t border-white/[0.08]">
                <table className="w-full text-left text-[11px]">
                  <thead>
                    <tr className="border-b border-white/[0.08] text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                      <th className="py-2.5 px-2.5">Data</th>
                      <th className="py-2.5 px-2.5">Descrição</th>
                      <th className="py-2.5 px-2.5">Categoria / Módulo</th>
                      <th className="py-2.5 px-2.5">Origem / Meio</th>
                      <th className="py-2.5 px-2.5">Status</th>
                      <th className="py-2.5 px-2.5 text-right">Valor</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {statement.entries.map((entry) => (
                      <tr key={entry.id} className="hover:bg-white/[0.03] transition-colors">
                        <td className="py-2 px-2.5 whitespace-nowrap text-zinc-300 tabular-nums">
                          {entry.dateBr}
                        </td>
                        <td className="py-2 px-2.5 font-medium text-white">{entry.descricao}</td>
                        <td className="py-2 px-2.5 text-zinc-300">{entry.categoriaModulo}</td>
                        <td className="py-2 px-2.5 text-zinc-400">{entry.origemMeio}</td>
                        <td className="py-2 px-2.5 whitespace-nowrap text-zinc-400">
                          {entry.status}
                        </td>
                        <td
                          className={`py-2 px-2.5 text-right font-bold whitespace-nowrap tabular-nums ${
                            entry.tipo === "Entrada" ? "text-[#4DE8B3]" : "text-[#FF85A1]"
                          }`}
                        >
                          R$ {formatSignedBrAmount(entry.valorAssinado)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </GlassModal>

        {/* 6. MODAL: TODOS OS RELATÓRIOS DO HISTÓRICO */}
        <GlassModal
          isOpen={showAllReportsModal}
          onClose={() => setShowAllReportsModal(false)}
          title="Histórico Completo de Exportações"
          subtitle="Todos os demonstrativos gerados"
          maxWidthClass="max-w-2xl"
          zIndexClass="z-50"
          footer={
            <button
              type="button"
              onClick={() => setShowAllReportsModal(false)}
              className="glass-btn-secondary"
            >
              Fechar
            </button>
          }
        >
          {/* Filtros */}
          <div className="flex items-center gap-2">
            {(["all", "PDF", "CSV"] as const).map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setHistoryFilter(fmt)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                  historyFilter === fmt
                    ? "bg-[#34d399]/15 text-[#34d399] border-[#34d399]/35"
                    : "bg-white/[0.04] text-zinc-400 border-white/[0.08] hover:text-white hover:bg-white/[0.07]"
                }`}
              >
                {fmt === "all" ? "Todos os formatos" : fmt}
              </button>
            ))}
          </div>

          {/* Lista Flat com Divisores Finos */}
          <div className="divide-y divide-white/[0.06]">
            {reports
              .filter((r) => (historyFilter === "all" ? true : r.format === historyFilter))
              .map((r) => (
                <div
                  key={r.id}
                  className="py-2.5 px-2.5 rounded-lg hover:bg-white/[0.03] flex items-center justify-between text-xs transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        r.format === "PDF"
                          ? "bg-[#9D4EDD]/15 text-[#D6B2FF]"
                          : "bg-[#10E59B]/15 text-[#4DE8B3]"
                      }`}
                    >
                      {r.format === "PDF" ? <FileText size={16} /> : <FileSpreadsheet size={16} />}
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-semibold text-white truncate">{r.name}</h4>
                      <span className="text-[11px] text-zinc-400">
                        {r.period} • {r.size}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-[11px] text-zinc-400 hidden sm:inline tabular-nums">
                      {r.createdAt}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        if (r.format === "PDF") {
                          setShowAllReportsModal(false);
                          handleDownloadPdf(defaultPdfFilename);
                        } else {
                          handleDownloadCsv(defaultCsvFilename);
                        }
                      }}
                      className="glass-close-btn"
                      title="Baixar arquivo"
                    >
                      <Download size={14} />
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </GlassModal>
      </div>

      {/* DOCUMENTO DE IMPRESSÃO / PDF LIMPO (A4 • FUNDO BRANCO • VISÍVEL APENAS EM @media print) */}
      <div
        id="manns-print-statement"
        className="hidden print:block bg-white text-slate-900 p-2 space-y-5 text-xs"
      >
        {/* Cabeçalho do Extrato */}
        <div className="flex items-start justify-between border-b-2 border-slate-800 pb-3">
          <div>
            <h1 className="text-lg font-extrabold tracking-wide text-slate-900">
              MANNS FINANCE • EXTRATO BANCÁRIO
            </h1>
            <p className="text-xs font-semibold text-slate-800 mt-1">
              Titular: {user?.nome || "Estudante"}
              {user?.email ? ` (${user.email})` : ""}
            </p>
            {academicInfoParts.length > 0 && (
              <p className="text-[11px] text-slate-600 mt-0.5">
                {academicInfoParts.join(" • ")}
              </p>
            )}
          </div>
          <div className="text-right text-[11px] text-slate-700">
            <p className="font-bold text-slate-900">Extrato Unificado</p>
            <p>Período: {selectedPeriodLabel}</p>
            <p>Emissão: {emittedAtLabel}</p>
          </div>
        </div>

        {/* Resumo Financeiro Consolidado */}
        <div className="grid grid-cols-4 gap-3">
          <div className="border border-slate-300 rounded-lg p-3">
            <span className="text-[10px] uppercase font-semibold text-slate-500 block">
              Saldo Total em Contas
            </span>
            <span
              className={`text-sm font-bold block mt-0.5 ${
                statement.saldoTotalContas < 0 ? "text-red-700" : "text-slate-900"
              }`}
            >
              {formatCurrency(statement.saldoTotalContas)}
            </span>
          </div>
          <div className="border border-slate-300 rounded-lg p-3">
            <span className="text-[10px] uppercase font-semibold text-slate-500 block">
              Total de Entradas
            </span>
            <span className="text-sm font-bold text-emerald-700 block mt-0.5">
              + {formatCurrency(statement.totalEntradas)}
            </span>
          </div>
          <div className="border border-slate-300 rounded-lg p-3">
            <span className="text-[10px] uppercase font-semibold text-slate-500 block">
              Total de Saídas
            </span>
            <span className="text-sm font-bold text-red-700 block mt-0.5">
              - {formatCurrency(statement.totalSaidas)}
            </span>
          </div>
          <div className="border border-slate-300 rounded-lg p-3">
            <span className="text-[10px] uppercase font-semibold text-slate-500 block">
              Balanço do Período
            </span>
            <span
              className={`text-sm font-bold block mt-0.5 ${
                statement.balancoPeriodo >= 0 ? "text-emerald-700" : "text-red-700"
              }`}
            >
              {statement.balancoPeriodo >= 0 ? "+ " : "- "}
              {formatCurrency(Math.abs(statement.balancoPeriodo))}
            </span>
          </div>
        </div>

        {/* Lista de Contas */}
        {statement.contas.length > 0 && (
          <div className="border border-slate-300 rounded-lg p-3 space-y-1.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
              Posição por Conta Bancária
            </p>
            <div className="grid grid-cols-3 gap-2">
              {statement.contas.map((conta) => (
                <div
                  key={conta.id}
                  className="flex items-center justify-between border border-slate-200 rounded px-2.5 py-1.5 text-[11px]"
                >
                  <div>
                    <span className="font-semibold text-slate-900 block">
                      {conta.nomeBanco}
                    </span>
                    <span className="text-[10px] text-slate-500">
                      {formatContaTipoLabel(conta.tipo)}
                    </span>
                  </div>
                  <span
                    className={`font-bold ${
                      conta.saldoDisponivel < 0 ? "text-red-700" : "text-slate-900"
                    }`}
                  >
                    {formatCurrency(conta.saldoDisponivel)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tabela Completa de Movimentações */}
        <div className="space-y-1.5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
            Histórico Detalhado de Movimentações ({statement.entries.length})
          </p>
          <table className="w-full border-collapse text-[11px]">
            <thead>
              <tr className="border-y border-slate-400 bg-slate-100 text-slate-700 uppercase text-[10px]">
                <th className="py-2 px-2 text-left">Data</th>
                <th className="py-2 px-2 text-left">Descrição</th>
                <th className="py-2 px-2 text-left">Categoria / Módulo</th>
                <th className="py-2 px-2 text-left">Origem / Meio</th>
                <th className="py-2 px-2 text-left">Status</th>
                <th className="py-2 px-2 text-right">Valor</th>
              </tr>
            </thead>
            <tbody>
              {statement.entries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-4 px-2 text-center text-slate-500 border-b border-slate-200">
                    Nenhuma movimentação registrada neste período.
                  </td>
                </tr>
              ) : (
                statement.entries.map((entry) => (
                  <tr key={entry.id} className="border-b border-slate-200">
                    <td className="py-1.5 px-2 whitespace-nowrap text-slate-700">
                      {entry.dateBr}
                    </td>
                    <td className="py-1.5 px-2 font-medium text-slate-900">
                      {entry.descricao}
                    </td>
                    <td className="py-1.5 px-2 text-slate-700">
                      {entry.categoriaModulo}
                    </td>
                    <td className="py-1.5 px-2 text-slate-700">
                      {entry.origemMeio}
                    </td>
                    <td className="py-1.5 px-2 whitespace-nowrap text-slate-600">
                      {entry.status}
                    </td>
                    <td
                      className={`py-1.5 px-2 text-right font-bold whitespace-nowrap ${
                        entry.tipo === "Entrada" ? "text-emerald-700" : "text-red-700"
                      }`}
                    >
                      R$ {formatSignedBrAmount(entry.valorAssinado)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
