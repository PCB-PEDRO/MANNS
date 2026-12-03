"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  BarChart3,
  Calendar,
  CheckCircle2,
  Coins,
  Pencil,
  PiggyBank,
  Plus,
  RefreshCw,
  Target,
  Trash2,
  TrendingDown,
  TrendingUp,
  X,
} from "lucide-react";
import {
  contasApi,
  extractErrorInfo,
  formatCurrency,
  formatDateBr,
  investimentosApi,
  metasApi,
} from "@/lib/services";
import type {
  AtivoBolsaResponse,
  CarteiraInvestimentosResponse,
  ContaResponse,
  MetaFinanceiraResponse,
  TipoAtivo,
} from "@/types/api";

const META_CORES = ["#00E5FF", "#4DE8B3", "#9D4EDD", "#FFD166", "#FF85A1"];

export default function InvestimentosPage() {
  const [metas, setMetas] = useState<MetaFinanceiraResponse[]>([]);
  const [carteira, setCarteira] = useState<CarteiraInvestimentosResponse | null>(null);
  const [contas, setContas] = useState<ContaResponse[]>([]);
  const [filtroTipoAtivo, setFiltroTipoAtivo] = useState<string>("TODOS");

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  // Modal Meta (Criar / Editar)
  const [metaModalOpen, setMetaModalOpen] = useState(false);
  const [editingMeta, setEditingMeta] = useState<MetaFinanceiraResponse | null>(null);
  const [metaTitulo, setMetaTitulo] = useState("");
  const [metaAlvo, setMetaAlvo] = useState("");
  const [metaAtual, setMetaAtual] = useState("0");
  const [metaCdi, setMetaCdi] = useState("100");
  const [metaDataLimite, setMetaDataLimite] = useState("");
  const [metaCor, setMetaCor] = useState(META_CORES[0]);
  const [metaError, setMetaError] = useState<string | null>(null);
  const [metaFieldErrors, setMetaFieldErrors] = useState<Record<string, string>>({});
  const [metaSaving, setMetaSaving] = useState(false);

  // Modal Aporte em Meta
  const [aporteModalOpen, setAporteModalOpen] = useState(false);
  const [aporteTargetMeta, setAporteTargetMeta] =
    useState<MetaFinanceiraResponse | null>(null);
  const [aporteValor, setAporteValor] = useState("");
  const [aporteContaId, setAporteContaId] = useState("");
  const [aporteError, setAporteError] = useState<string | null>(null);
  const [aporteFieldErrors, setAporteFieldErrors] = useState<Record<string, string>>({});
  const [aporteSaving, setAporteSaving] = useState(false);

  // Modal Ativo Bolsa (Criar / Editar)
  const [ativoModalOpen, setAtivoModalOpen] = useState(false);
  const [editingAtivo, setEditingAtivo] = useState<AtivoBolsaResponse | null>(null);
  const [ativoTicker, setAtivoTicker] = useState("");
  const [ativoNome, setAtivoNome] = useState("");
  const [ativoTipo, setAtivoTipo] = useState<TipoAtivo>("FII");
  const [ativoQtd, setAtivoQtd] = useState("");
  const [ativoPrecoMedio, setAtivoPrecoMedio] = useState("");
  const [ativoCotacao, setAtivoCotacao] = useState("");
  const [ativoProvento, setAtivoProvento] = useState("0");
  const [ativoError, setAtivoError] = useState<string | null>(null);
  const [ativoFieldErrors, setAtivoFieldErrors] = useState<Record<string, string>>({});
  const [ativoSaving, setAtivoSaving] = useState(false);

  const triggerReload = () => {
    setIsLoading(true);
    setLoadError(null);
    setRefreshTick((prev) => prev + 1);
  };

  useEffect(() => {
    let active = true;

    Promise.all([metasApi.listar(), investimentosApi.listar(), contasApi.listar()])
      .then(([metasRes, carteiraRes, contasRes]) => {
        if (!active) return;
        setMetas(metasRes);
        setCarteira(carteiraRes);
        setContas(contasRes);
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
  }, [refreshTick]);

  // --- Handlers Metas ---
  const openMetaModal = (meta?: MetaFinanceiraResponse) => {
    setMetaError(null);
    setMetaFieldErrors({});
    if (meta) {
      setEditingMeta(meta);
      setMetaTitulo(meta.titulo);
      setMetaAlvo(String(meta.valorAlvo));
      setMetaAtual(String(meta.valorAtual));
      setMetaCdi(String(meta.taxaCdiPercentual));
      setMetaDataLimite(meta.dataLimite ? meta.dataLimite.slice(0, 10) : "");
      setMetaCor(meta.corHex || META_CORES[0]);
    } else {
      setEditingMeta(null);
      setMetaTitulo("");
      setMetaAlvo("");
      setMetaAtual("0");
      setMetaCdi("100");
      setMetaDataLimite("");
      setMetaCor(META_CORES[0]);
    }
    setMetaModalOpen(true);
  };

  const handleSaveMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    setMetaError(null);
    setMetaFieldErrors({});

    const alvoNum = Number(metaAlvo.replace(",", "."));
    const atualNum = Number(metaAtual.replace(",", "."));
    const cdiNum = Number(metaCdi.replace(",", "."));

    if (!Number.isFinite(alvoNum) || alvoNum <= 0) {
      setMetaError("Informe um valor alvo maior que zero.");
      return;
    }

    setMetaSaving(true);
    try {
      const payload = {
        titulo: metaTitulo.trim(),
        valorAlvo: alvoNum,
        valorAtual: Number.isFinite(atualNum) ? atualNum : 0,
        taxaCdiPercentual: Number.isFinite(cdiNum) ? cdiNum : 100,
        dataLimite: metaDataLimite ? metaDataLimite : null,
        corHex: metaCor,
      };
      if (editingMeta) {
        await metasApi.atualizar(editingMeta.id, payload);
        setBanner({ type: "success", text: "Meta financeira atualizada." });
      } else {
        await metasApi.criar(payload);
        setBanner({ type: "success", text: "Nova meta criada com sucesso." });
      }
      setMetaModalOpen(false);
      triggerReload();
    } catch (err) {
      const info = extractErrorInfo(err);
      setMetaError(info.message);
      setMetaFieldErrors(info.fieldErrors);
    } finally {
      setMetaSaving(false);
    }
  };

  const handleDeleteMeta = async (meta: MetaFinanceiraResponse) => {
    setBanner(null);
    try {
      await metasApi.excluir(meta.id);
      setBanner({ type: "success", text: `Meta "${meta.titulo}" removida.` });
      triggerReload();
    } catch (err) {
      const info = extractErrorInfo(err);
      setBanner({ type: "error", text: info.message });
    }
  };

  const openAporteModal = (meta: MetaFinanceiraResponse) => {
    setAporteTargetMeta(meta);
    setAporteValor("");
    setAporteContaId(contas[0]?.id ?? "");
    setAporteError(null);
    setAporteFieldErrors({});
    setAporteModalOpen(true);
  };

  const handleConfirmAporte = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aporteTargetMeta) return;
    setAporteError(null);
    setAporteFieldErrors({});

    const valorNum = Number(aporteValor.replace(",", "."));
    if (!Number.isFinite(valorNum) || valorNum <= 0) {
      setAporteError("Informe um valor de aporte maior que zero.");
      return;
    }

    setAporteSaving(true);
    try {
      await metasApi.aportar(aporteTargetMeta.id, {
        valor: valorNum,
        contaId: aporteContaId || null,
      });
      setAporteModalOpen(false);
      setBanner({
        type: "success",
        text: `Aporte de ${formatCurrency(valorNum)} registrado em "${aporteTargetMeta.titulo}".`,
      });
      triggerReload();
    } catch (err) {
      const info = extractErrorInfo(err);
      setAporteError(info.message);
      setAporteFieldErrors(info.fieldErrors);
    } finally {
      setAporteSaving(false);
    }
  };

  // --- Handlers Ativos da Bolsa ---
  const openAtivoModal = (ativo?: AtivoBolsaResponse) => {
    setAtivoError(null);
    setAtivoFieldErrors({});
    if (ativo) {
      setEditingAtivo(ativo);
      setAtivoTicker(ativo.ticker);
      setAtivoNome(ativo.nomeAtivo);
      setAtivoTipo((ativo.tipo as TipoAtivo) || "FII");
      setAtivoQtd(String(ativo.quantidadeCotas));
      setAtivoPrecoMedio(String(ativo.precoMedioCota));
      setAtivoCotacao(String(ativo.cotacaoAtual));
      setAtivoProvento(String(ativo.proventoMensalCota));
    } else {
      setEditingAtivo(null);
      setAtivoTicker("");
      setAtivoNome("");
      setAtivoTipo("FII");
      setAtivoQtd("");
      setAtivoPrecoMedio("");
      setAtivoCotacao("");
      setAtivoProvento("0");
    }
    setAtivoModalOpen(true);
  };

  const handleSaveAtivo = async (e: React.FormEvent) => {
    e.preventDefault();
    setAtivoError(null);
    setAtivoFieldErrors({});

    const qtdNum = Number(ativoQtd);
    const pmNum = Number(ativoPrecoMedio.replace(",", "."));
    const cotNum = Number(ativoCotacao.replace(",", "."));
    const provNum = Number(ativoProvento.replace(",", "."));

    if (!Number.isInteger(qtdNum) || qtdNum < 0) {
      setAtivoError("Informe uma quantidade de cotas inteira e não negativa.");
      return;
    }

    setAtivoSaving(true);
    try {
      const payload = {
        ticker: ativoTicker.trim().toUpperCase(),
        nomeAtivo: ativoNome.trim(),
        tipo: ativoTipo,
        quantidadeCotas: qtdNum,
        precoMedioCota: pmNum,
        cotacaoAtual: cotNum,
        proventoMensalCota: Number.isFinite(provNum) ? provNum : 0,
      };
      if (editingAtivo) {
        await investimentosApi.atualizar(editingAtivo.id, payload);
        setBanner({ type: "success", text: `Ativo ${payload.ticker} atualizado.` });
      } else {
        await investimentosApi.criar(payload);
        setBanner({ type: "success", text: `Ativo ${payload.ticker} adicionado à carteira.` });
      }
      setAtivoModalOpen(false);
      triggerReload();
    } catch (err) {
      const info = extractErrorInfo(err);
      setAtivoError(info.message);
      setAtivoFieldErrors(info.fieldErrors);
    } finally {
      setAtivoSaving(false);
    }
  };

  const handleDeleteAtivo = async (ativo: AtivoBolsaResponse) => {
    setBanner(null);
    try {
      await investimentosApi.excluir(ativo.id);
      setBanner({ type: "success", text: `Ativo ${ativo.ticker} removido.` });
      triggerReload();
    } catch (err) {
      const info = extractErrorInfo(err);
      setBanner({ type: "error", text: info.message });
    }
  };

  const totalGuardadoMetas = metas.reduce((acc, m) => acc + m.valorAtual, 0);
  const totalAlvoMetas = metas.reduce((acc, m) => acc + m.valorAlvo, 0);

  const ativosFiltrados = (carteira?.ativos || []).filter((a) =>
    filtroTipoAtivo === "TODOS" ? true : a.tipo === filtroTipoAtivo
  );

  return (
    <div className="max-w-[1240px] mx-auto space-y-6 pb-10 select-none">
      {/* CABEÇALHO */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-widest text-[#00E5FF] block mb-1">
            PATRIMÔNIO & METAS
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Seus Investimentos
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            Acompanhe seus cofrinhos com rendimento CDI, aportes e carteira na bolsa em tempo real.
          </p>
        </div>

        <button
          type="button"
          onClick={triggerReload}
          disabled={isLoading}
          className="min-h-[44px] px-4 rounded-xl bg-[#131022] border border-white/10 text-xs font-semibold text-zinc-200 hover:text-white flex items-center gap-2 self-start sm:self-auto cursor-pointer disabled:opacity-60"
        >
          <RefreshCw
            size={15}
            className={isLoading ? "animate-spin text-[#00E5FF]" : "text-[#00E5FF]"}
          />
          <span>Atualizar</span>
        </button>
      </header>

      {/* FEEDBACK BANNER */}
      {banner && (
        <div
          role="status"
          className={`rounded-2xl border px-4 py-3 flex items-center justify-between gap-3 text-xs ${
            banner.type === "success"
              ? "bg-[#4DE8B3]/10 border-[#4DE8B3]/30 text-[#4DE8B3]"
              : "bg-rose-500/10 border-rose-500/30 text-rose-400"
          }`}
        >
          <div className="flex items-center gap-2">
            {banner.type === "success" ? (
              <CheckCircle2 size={16} className="shrink-0" />
            ) : (
              <AlertCircle size={16} className="shrink-0" />
            )}
            <span className="font-medium">{banner.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setBanner(null)}
            aria-label="Fechar aviso"
            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg hover:bg-white/10 cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* ERRO */}
      {loadError && !isLoading && (
        <div className="rounded-2xl bg-[#131022] border border-rose-500/30 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <AlertCircle size={20} className="text-rose-400 shrink-0" />
            <div>
              <h2 className="text-sm font-bold text-white">
                Erro ao carregar investimentos
              </h2>
              <p className="text-xs text-zinc-400">{loadError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={triggerReload}
            className="min-h-[44px] px-5 rounded-xl bg-[#00E5FF] text-[#090812] text-xs font-bold cursor-pointer"
          >
            Tentar novamente
          </button>
        </div>
      )}

      {/* SKELETON */}
      {isLoading && (
        <div className="space-y-6 animate-pulse">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-28 rounded-2xl bg-[#131022] border border-white/[0.06]"
              />
            ))}
          </div>
          <div className="h-64 rounded-2xl bg-[#131022] border border-white/[0.06]" />
          <div className="h-64 rounded-2xl bg-[#131022] border border-white/[0.06]" />
        </div>
      )}

      {!isLoading && carteira && (
        <>
          {/* KPIs CONSOLIDADOS */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl bg-[#131022] border border-white/[0.07] p-5 flex items-center justify-between">
              <div>
                <span className="text-[11px] uppercase tracking-wider text-zinc-400 block mb-1">
                  Patrimônio em Bolsa
                </span>
                <span className="text-xl font-bold text-[#00E5FF]">
                  {formatCurrency(carteira.patrimonioAtual)}
                </span>
                <span className="text-[11px] text-zinc-400 block mt-0.5">
                  Investido: {formatCurrency(carteira.totalInvestido)}
                </span>
              </div>
              <div className="w-10 h-10 rounded-xl bg-[#00E5FF]/10 text-[#00E5FF] flex items-center justify-center shrink-0">
                <BarChart3 size={18} />
              </div>
            </div>

            <div className="rounded-2xl bg-[#131022] border border-white/[0.07] p-5 flex items-center justify-between">
              <div>
                <span className="text-[11px] uppercase tracking-wider text-zinc-400 block mb-1">
                  Lucro / Prejuízo Total
                </span>
                <span
                  className={`text-xl font-bold ${
                    carteira.lucroPrejuizoTotal >= 0
                      ? "text-[#4DE8B3]"
                      : "text-[#FF85A1]"
                  }`}
                >
                  {carteira.lucroPrejuizoTotal >= 0 ? "+ " : ""}
                  {formatCurrency(carteira.lucroPrejuizoTotal)}
                </span>
                <span className="text-[11px] text-zinc-400 block mt-0.5">
                  Rentabilidade:{" "}
                  {carteira.rentabilidadeTotalPercentual.toFixed(2)}%
                </span>
              </div>
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  carteira.lucroPrejuizoTotal >= 0
                    ? "bg-[#4DE8B3]/10 text-[#4DE8B3]"
                    : "bg-[#FF85A1]/10 text-[#FF85A1]"
                }`}
              >
                {carteira.lucroPrejuizoTotal >= 0 ? (
                  <TrendingUp size={18} />
                ) : (
                  <TrendingDown size={18} />
                )}
              </div>
            </div>

            <div className="rounded-2xl bg-[#131022] border border-white/[0.07] p-5 flex items-center justify-between">
              <div>
                <span className="text-[11px] uppercase tracking-wider text-zinc-400 block mb-1">
                  Provento Mensal Est.
                </span>
                <span className="text-xl font-bold text-[#4DE8B3]">
                  + {formatCurrency(carteira.proventoMensalTotal)}
                </span>
                <span className="text-[11px] text-zinc-400 block mt-0.5">
                  Renda passiva estimada/mês
                </span>
              </div>
              <div className="w-10 h-10 rounded-xl bg-[#4DE8B3]/10 text-[#4DE8B3] flex items-center justify-center shrink-0">
                <Coins size={18} />
              </div>
            </div>

            <div className="rounded-2xl bg-[#131022] border border-white/[0.07] p-5 flex items-center justify-between">
              <div>
                <span className="text-[11px] uppercase tracking-wider text-zinc-400 block mb-1">
                  Guardado em Metas
                </span>
                <span className="text-xl font-bold text-white">
                  {formatCurrency(totalGuardadoMetas)}
                </span>
                <span className="text-[11px] text-zinc-400 block mt-0.5">
                  Alvo total: {formatCurrency(totalAlvoMetas)}
                </span>
              </div>
              <div className="w-10 h-10 rounded-xl bg-[#9D4EDD]/15 text-[#D6B2FF] flex items-center justify-center shrink-0">
                <PiggyBank size={18} />
              </div>
            </div>
          </section>

          {/* SEÇÃO 1: METAS FINANCEIRAS / COFRINHOS */}
          <section className="rounded-2xl bg-[#131022] border border-white/[0.07] p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/[0.06]">
              <div>
                <div className="flex items-center gap-2">
                  <Target size={18} className="text-[#00E5FF]" />
                  <h2 className="text-lg font-bold text-white">
                    Metas Financeiras & Cofrinhos ({metas.length})
                  </h2>
                </div>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Organize sua reserva de emergência, notebook ou formatura e registre aportes.
                </p>
              </div>

              <button
                type="button"
                onClick={() => openMetaModal()}
                className="min-h-[44px] px-4 rounded-xl bg-[#00E5FF] text-[#090812] text-xs font-bold hover:brightness-110 flex items-center gap-1.5 cursor-pointer"
              >
                <Plus size={15} />
                <span>Nova Meta</span>
              </button>
            </div>

            {metas.length === 0 ? (
              <div className="py-8 text-center space-y-3">
                <PiggyBank size={28} className="mx-auto text-zinc-500" />
                <div>
                  <p className="text-sm font-semibold text-white">
                    Nenhuma meta financeira criada ainda
                  </p>
                  <p className="text-xs text-zinc-400 mt-1">
                    Crie seu primeiro cofrinho para acompanhar a evolução do seu objetivo.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openMetaModal()}
                  className="min-h-[44px] px-4 rounded-xl bg-[#00E5FF]/15 border border-[#00E5FF]/40 text-xs font-bold text-[#00E5FF] cursor-pointer"
                >
                  Criar primeira meta
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {metas.map((meta) => {
                  const pct = Math.min(100, Math.round(meta.percentualConcluido));
                  const cor = meta.corHex || "#00E5FF";

                  return (
                    <div
                      key={meta.id}
                      className="rounded-2xl bg-[#19152B] border border-white/5 p-4 flex flex-col justify-between space-y-4"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: cor }}
                              />
                              <h3 className="text-sm font-bold text-white truncate">
                                {meta.titulo}
                              </h3>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-400 mt-1">
                              <span className="px-2 py-0.5 rounded-full bg-white/5 text-[#4DE8B3] font-semibold">
                                {meta.taxaCdiPercentual}% CDI
                              </span>
                              {meta.dataLimite && (
                                <span className="flex items-center gap-1">
                                  <Calendar size={11} />
                                  {formatDateBr(meta.dataLimite)}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => openMetaModal(meta)}
                              aria-label={`Editar meta ${meta.titulo}`}
                              className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-white cursor-pointer"
                            >
                              <Pencil size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteMeta(meta)}
                              aria-label={`Excluir meta ${meta.titulo}`}
                              className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-rose-400 cursor-pointer"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex items-baseline justify-between text-xs">
                            <span className="font-bold text-white">
                              {formatCurrency(meta.valorAtual)}
                            </span>
                            <span className="text-zinc-400">
                              de {formatCurrency(meta.valorAlvo)}
                            </span>
                          </div>
                          <div className="w-full h-2.5 rounded-full bg-[#131022] overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-500"
                              style={{ width: `${pct}%`, backgroundColor: cor }}
                            />
                          </div>
                          <div className="flex items-center justify-between text-[11px] text-zinc-400">
                            <span>{meta.percentualConcluido.toFixed(1)}% concluído</span>
                            <span>
                              {meta.valorFaltante > 0
                                ? `Faltam ${formatCurrency(meta.valorFaltante)}`
                                : "Meta atingida!"}
                            </span>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => openAporteModal(meta)}
                        className="w-full min-h-[44px] rounded-xl bg-[#00E5FF]/15 border border-[#00E5FF]/35 text-xs font-bold text-[#00E5FF] hover:bg-[#00E5FF]/25 flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <ArrowUpRight size={14} />
                        <span>Fazer Aporte</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* SEÇÃO 2: BOLSA DE VALORES / ATIVOS */}
          <section className="rounded-2xl bg-[#131022] border border-white/[0.07] p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/[0.06]">
              <div>
                <div className="flex items-center gap-2">
                  <BarChart3 size={18} className="text-[#00E5FF]" />
                  <h2 className="text-lg font-bold text-white">
                    Bolsa de Valores ({carteira.ativos.length})
                  </h2>
                </div>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Ações, Fundos Imobiliários (FIIs) e ETFs com cálculo de rentabilidade e proventos.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(["TODOS", "ACAO", "FII", "ETF"] as const).map((tipo) => (
                  <button
                    key={tipo}
                    type="button"
                    onClick={() => setFiltroTipoAtivo(tipo)}
                    className={`min-h-[40px] px-3 rounded-xl text-xs font-bold border cursor-pointer ${
                      filtroTipoAtivo === tipo
                        ? "bg-[#00E5FF]/20 border-[#00E5FF] text-[#00E5FF]"
                        : "bg-[#19152B] border-white/10 text-zinc-400 hover:text-white"
                    }`}
                  >
                    {tipo}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => openAtivoModal()}
                  className="min-h-[44px] px-4 rounded-xl bg-[#00E5FF] text-[#090812] text-xs font-bold hover:brightness-110 flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus size={15} />
                  <span>Novo Ativo</span>
                </button>
              </div>
            </div>

            {ativosFiltrados.length === 0 ? (
              <div className="py-8 text-center space-y-2">
                <p className="text-sm font-semibold text-white">
                  Nenhum ativo encontrado na carteira
                </p>
                <p className="text-xs text-zinc-400">
                  Cadastre suas ações, FIIs ou ETFs para acompanhar cotações e proventos.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {ativosFiltrados.map((ativo) => {
                  const positivo = ativo.lucroPrejuizo >= 0;
                  return (
                    <div
                      key={ativo.id}
                      className="py-4 first:pt-1 last:pb-1 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div className="space-y-1 min-w-[220px]">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-[#00E5FF]">
                            {ativo.ticker}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-zinc-300 font-semibold">
                            {ativo.tipo}
                          </span>
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                              positivo
                                ? "bg-[#4DE8B3]/15 text-[#4DE8B3]"
                                : "bg-[#FF85A1]/15 text-[#FF85A1]"
                            }`}
                          >
                            {positivo ? "+" : ""}
                            {ativo.rentabilidadePercentual.toFixed(2)}%
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-white">
                          {ativo.nomeAtivo}
                        </p>
                        <p className="text-[11px] text-zinc-400">
                          {ativo.quantidadeCotas} cotas • PM:{" "}
                          {formatCurrency(ativo.precoMedioCota)} • Atual:{" "}
                          {formatCurrency(ativo.cotacaoAtual)}
                        </p>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs flex-1 max-w-xl">
                        <div>
                          <span className="text-[10px] uppercase text-zinc-400 block">
                            Posição Atual
                          </span>
                          <strong className="text-white text-sm">
                            {formatCurrency(ativo.valorAtual)}
                          </strong>
                          <span className="text-[10px] text-zinc-500 block">
                            Inv.: {formatCurrency(ativo.valorInvestido)}
                          </span>
                        </div>

                        <div>
                          <span className="text-[10px] uppercase text-zinc-400 block">
                            Resultado
                          </span>
                          <strong
                            className={`text-sm ${
                              positivo ? "text-[#4DE8B3]" : "text-[#FF85A1]"
                            }`}
                          >
                            {positivo ? "+ " : ""}
                            {formatCurrency(ativo.lucroPrejuizo)}
                          </strong>
                        </div>

                        <div>
                          <span className="text-[10px] uppercase text-zinc-400 block">
                            Provento/Mês
                          </span>
                          <strong className="text-[#4DE8B3] text-sm">
                            + {formatCurrency(ativo.proventoMensalEstimado)}
                          </strong>
                          <span className="text-[10px] text-zinc-500 block">
                            {formatCurrency(ativo.proventoMensalCota)}/cota
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openAtivoModal(ativo)}
                          aria-label={`Editar ${ativo.ticker}`}
                          className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteAtivo(ativo)}
                          aria-label={`Excluir ${ativo.ticker}`}
                          className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}

      {/* MODAL: NOVA / EDITAR META */}
      {metaModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#131024] border border-white/10 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">
                {editingMeta ? "Editar Meta" : "Nova Meta Financeira"}
              </h3>
              <button
                type="button"
                onClick={() => setMetaModalOpen(false)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center text-zinc-400 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {metaError && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-400">
                <p className="font-semibold">{metaError}</p>
                {Object.entries(metaFieldErrors).map(([k, v]) => (
                  <p key={k}>• {k}: {v}</p>
                ))}
              </div>
            )}

            <form onSubmit={handleSaveMeta} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300 block">
                  Título da Meta
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={metaTitulo}
                  onChange={(e) => setMetaTitulo(e.target.value)}
                  placeholder="Ex.: Reserva de Emergência, Notebook..."
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 block">
                    Valor Alvo (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={metaAlvo}
                    onChange={(e) => setMetaAlvo(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 block">
                    Valor Atual (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={metaAtual}
                    onChange={(e) => setMetaAtual(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 block">
                    Taxa CDI (%)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={metaCdi}
                    onChange={(e) => setMetaCdi(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 block">
                    Data Limite (opcional)
                  </label>
                  <input
                    type="date"
                    value={metaDataLimite}
                    onChange={(e) => setMetaDataLimite(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                {META_CORES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setMetaCor(hex)}
                    className={`w-8 h-8 rounded-full border-2 cursor-pointer ${
                      metaCor === hex ? "border-white scale-110" : "border-transparent"
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setMetaModalOpen(false)}
                  className="min-h-[44px] px-4 rounded-xl bg-white/5 text-xs font-semibold text-zinc-300 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={metaSaving}
                  className="min-h-[44px] px-5 rounded-xl bg-[#00E5FF] text-[#090812] text-xs font-bold cursor-pointer"
                >
                  {metaSaving ? "Salvando..." : "Salvar Meta"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: APORTE NA META */}
      {aporteModalOpen && aporteTargetMeta && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#131024] border border-white/10 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-white">Fazer Aporte</h3>
                <p className="text-xs text-zinc-400">
                  Meta: <strong className="text-white">{aporteTargetMeta.titulo}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAporteModalOpen(false)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center text-zinc-400 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {aporteError && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-400">
                <p className="font-semibold">{aporteError}</p>
                {Object.entries(aporteFieldErrors).map(([k, v]) => (
                  <p key={k}>• {k}: {v}</p>
                ))}
              </div>
            )}

            <form onSubmit={handleConfirmAporte} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300 block">
                  Valor do Aporte (R$)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={aporteValor}
                  onChange={(e) => setAporteValor(e.target.value)}
                  placeholder="100,00"
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300 block">
                  Debitar de Conta Bancária (opcional)
                </label>
                <select
                  value={aporteContaId}
                  onChange={(e) => setAporteContaId(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                >
                  <option value="">Aporte avulso (não debitar conta)</option>
                  {contas.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nomeBanco} (Saldo: {formatCurrency(c.saldoDisponivel)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAporteModalOpen(false)}
                  className="min-h-[44px] px-4 rounded-xl bg-white/5 text-xs font-semibold text-zinc-300 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={aporteSaving}
                  className="min-h-[44px] px-5 rounded-xl bg-[#00E5FF] text-[#090812] text-xs font-bold cursor-pointer"
                >
                  {aporteSaving ? "Aportando..." : "Confirmar Aporte"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: NOVO / EDITAR ATIVO DA BOLSA */}
      {ativoModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-[#131024] border border-white/10 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">
                {editingAtivo ? "Editar Ativo" : "Novo Ativo na Bolsa"}
              </h3>
              <button
                type="button"
                onClick={() => setAtivoModalOpen(false)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center text-zinc-400 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {ativoError && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-400">
                <p className="font-semibold">{ativoError}</p>
                {Object.entries(ativoFieldErrors).map(([k, v]) => (
                  <p key={k}>• {k}: {v}</p>
                ))}
              </div>
            )}

            <form onSubmit={handleSaveAtivo} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 block">
                    Ticker
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={12}
                    value={ativoTicker}
                    onChange={(e) => setAtivoTicker(e.target.value)}
                    placeholder="MXRF11"
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white uppercase"
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-xs font-semibold text-zinc-300 block">
                    Nome do Ativo
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={ativoNome}
                    onChange={(e) => setAtivoNome(e.target.value)}
                    placeholder="Maxi Renda FII"
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 block">
                    Tipo
                  </label>
                  <select
                    value={ativoTipo}
                    onChange={(e) => setAtivoTipo(e.target.value as TipoAtivo)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                  >
                    <option value="ACAO">ACAO</option>
                    <option value="FII">FII</option>
                    <option value="ETF">ETF</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 block">
                    Qtd. Cotas
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={ativoQtd}
                    onChange={(e) => setAtivoQtd(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 block">
                    Preço Médio (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={ativoPrecoMedio}
                    onChange={(e) => setAtivoPrecoMedio(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 block">
                    Cotação Atual (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={ativoCotacao}
                    onChange={(e) => setAtivoCotacao(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 block">
                    Provento/Cota (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={ativoProvento}
                    onChange={(e) => setAtivoProvento(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAtivoModalOpen(false)}
                  className="min-h-[44px] px-4 rounded-xl bg-white/5 text-xs font-semibold text-zinc-300 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={ativoSaving}
                  className="min-h-[44px] px-5 rounded-xl bg-[#00E5FF] text-[#090812] text-xs font-bold cursor-pointer"
                >
                  {ativoSaving ? "Salvando..." : "Salvar Ativo"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
