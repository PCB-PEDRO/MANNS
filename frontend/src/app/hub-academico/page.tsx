"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  BookCheck,
  BookOpen,
  Cake,
  CheckCircle2,
  CreditCard,
  GraduationCap,
  Pencil,
  Plus,
  Receipt,
  RefreshCw,
  Trash2,
  UtensilsCrossed,
  Wallet,
  X,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { ApiError } from "@/lib/api";
import {
  bibliotecaApi,
  contasApi,
  extractErrorInfo,
  formatCurrency,
  formatDateBr,
  formatDateTimeBr,
  ruApi,
  todayIsoDate,
} from "@/lib/services";
import type {
  ContaResponse,
  LivroBibliotecaResponse,
  MultaBibliotecaResponse,
  RuResumoResponse,
  StatusLivro,
} from "@/types/api";

export default function HubAcademicoPage() {
  const { user } = useAuth();

  const [ruData, setRuData] = useState<RuResumoResponse | null>(null);
  const [ruNotCreated, setRuNotCreated] = useState<boolean>(false);
  const [livros, setLivros] = useState<LivroBibliotecaResponse[]>([]);
  const [multas, setMultas] = useState<MultaBibliotecaResponse[]>([]);
  const [contas, setContas] = useState<ContaResponse[]>([]);

  const [filtroLivroStatus, setFiltroLivroStatus] = useState<string>("TODOS");
  const [filtroMultaStatus, setFiltroMultaStatus] = useState<string>("TODAS");

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  // Carteirinha RU creation (404 empty state)
  const [matriculaRuInput, setMatriculaRuInput] = useState<string>(
    user?.matriculaRa || ""
  );
  const [creatingRu, setCreatingRu] = useState<boolean>(false);
  const [ruActionLoading, setRuActionLoading] = useState<boolean>(false);

  // Modal Recarga RU
  const [recargaModalOpen, setRecargaModalOpen] = useState(false);
  const [recargaContaId, setRecargaContaId] = useState("");
  const [recargaValor, setRecargaValor] = useState("30");
  const [recargaError, setRecargaError] = useState<string | null>(null);
  const [recargaSaving, setRecargaSaving] = useState(false);

  // Modal Consumo Custom RU
  const [consumoModalOpen, setConsumoModalOpen] = useState(false);
  const [consumoTipoItem, setConsumoTipoItem] = useState("");
  const [consumoValor, setConsumoValor] = useState("");
  const [consumoError, setConsumoError] = useState<string | null>(null);
  const [consumoSaving, setConsumoSaving] = useState(false);

  // Modal Livro (Criar / Editar)
  const [livroModalOpen, setLivroModalOpen] = useState(false);
  const [editingLivro, setEditingLivro] = useState<LivroBibliotecaResponse | null>(
    null
  );
  const [livroTitulo, setLivroTitulo] = useState("");
  const [livroAutor, setLivroAutor] = useState("");
  const [livroCodigo, setLivroCodigo] = useState("");
  const [livroEmprestimo, setLivroEmprestimo] = useState(todayIsoDate());
  const [livroDevolucao, setLivroDevolucao] = useState(todayIsoDate());
  const [livroStatus, setLivroStatus] = useState<StatusLivro>("EMPRESTADO");
  const [livroError, setLivroError] = useState<string | null>(null);
  const [livroFieldErrors, setLivroFieldErrors] = useState<Record<string, string>>(
    {}
  );
  const [livroSaving, setLivroSaving] = useState(false);

  // Modal Nova Multa
  const [multaModalOpen, setMultaModalOpen] = useState(false);
  const [multaLivroId, setMultaLivroId] = useState("");
  const [multaValor, setMultaValor] = useState("");
  const [multaJustificativa, setMultaJustificativa] = useState("");
  const [multaError, setMultaError] = useState<string | null>(null);
  const [multaFieldErrors, setMultaFieldErrors] = useState<Record<string, string>>(
    {}
  );
  const [multaSaving, setMultaSaving] = useState(false);

  // Modal Pagar Multa
  const [pagarMultaModalOpen, setPagarMultaModalOpen] = useState(false);
  const [multaTarget, setMultaTarget] = useState<MultaBibliotecaResponse | null>(
    null
  );
  const [pagarMultaContaId, setPagarMultaContaId] = useState("");
  const [pagarMultaError, setPagarMultaError] = useState<string | null>(null);
  const [pagarMultaSaving, setPagarMultaSaving] = useState(false);

  const triggerReload = () => {
    setIsLoading(true);
    setLoadError(null);
    setRefreshTick((prev) => prev + 1);
  };

  useEffect(() => {
    let active = true;

    const fetchRuSafe = async (): Promise<{
      data: RuResumoResponse | null;
      notFound: boolean;
    }> => {
      try {
        const res = await ruApi.resumo();
        return { data: res, notFound: false };
      } catch (err) {
        if (err instanceof ApiError && err.status === 404) {
          return { data: null, notFound: true };
        }
        throw err;
      }
    };

    Promise.all([
      fetchRuSafe(),
      bibliotecaApi.listarLivros(),
      bibliotecaApi.listarMultas(),
      contasApi.listar(),
    ])
      .then(([ruRes, livrosRes, multasRes, contasRes]) => {
        if (!active) return;
        setRuData(ruRes.data);
        setRuNotCreated(ruRes.notFound);
        setLivros(livrosRes);
        setMultas(multasRes);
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

  // --- RU Handlers ---
  const handleCriarCarteirinha = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    if (!matriculaRuInput.trim()) {
      setBanner({ type: "error", text: "Informe sua matrícula do RU." });
      return;
    }

    setCreatingRu(true);
    try {
      await ruApi.criarCarteirinha({ matriculaRu: matriculaRuInput.trim() });
      setBanner({
        type: "success",
        text: "Carteirinha do RU ativada com sucesso!",
      });
      triggerReload();
    } catch (err) {
      const info = extractErrorInfo(err);
      setBanner({ type: "error", text: info.message });
    } finally {
      setCreatingRu(false);
    }
  };

  const handleQuickConsumoRu = async (tipoItem: string, valor: number) => {
    setBanner(null);
    setRuActionLoading(true);
    try {
      const res = await ruApi.consumir({ tipoItem, valor });
      setBanner({
        type: "success",
        text: `Consumo "${tipoItem}" (${formatCurrency(valor)}) registrado. Novo saldo: ${formatCurrency(res.saldoCarteirinhaAtual)}.`,
      });
      triggerReload();
    } catch (err) {
      const info = extractErrorInfo(err);
      setBanner({ type: "error", text: info.message });
    } finally {
      setRuActionLoading(false);
    }
  };

  const handleSaveCustomConsumo = async (e: React.FormEvent) => {
    e.preventDefault();
    setConsumoError(null);
    const valorNum = Number(consumoValor.replace(",", "."));
    if (!Number.isFinite(valorNum) || valorNum <= 0) {
      setConsumoError("Informe um valor maior que zero.");
      return;
    }
    setConsumoSaving(true);
    try {
      const res = await ruApi.consumir({
        tipoItem: consumoTipoItem.trim(),
        valor: valorNum,
      });
      setConsumoModalOpen(false);
      setBanner({
        type: "success",
        text: `Consumo registrado. Saldo atual: ${formatCurrency(res.saldoCarteirinhaAtual)}.`,
      });
      triggerReload();
    } catch (err) {
      const info = extractErrorInfo(err);
      setConsumoError(info.message);
    } finally {
      setConsumoSaving(false);
    }
  };

  const openRecargaModal = () => {
    setRecargaContaId(contas[0]?.id ?? "");
    setRecargaValor("30");
    setRecargaError(null);
    setRecargaModalOpen(true);
  };

  const handleConfirmRecarga = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecargaError(null);
    const valorNum = Number(recargaValor.replace(",", "."));
    if (!recargaContaId) {
      setRecargaError("Selecione uma conta bancária de origem.");
      return;
    }
    if (!Number.isFinite(valorNum) || valorNum <= 0) {
      setRecargaError("Informe um valor de recarga maior que zero.");
      return;
    }

    setRecargaSaving(true);
    try {
      const res = await ruApi.recarregar({
        contaOrigemId: recargaContaId,
        valor: valorNum,
      });
      setRecargaModalOpen(false);
      setBanner({
        type: "success",
        text: `Recarga de ${formatCurrency(valorNum)} via ${res.contaOrigemNome || "conta"} concluída!`,
      });
      triggerReload();
    } catch (err) {
      const info = extractErrorInfo(err);
      setRecargaError(info.message);
    } finally {
      setRecargaSaving(false);
    }
  };

  // --- Biblioteca: Livros Handlers ---
  const openLivroModal = (livro?: LivroBibliotecaResponse) => {
    setLivroError(null);
    setLivroFieldErrors({});
    if (livro) {
      setEditingLivro(livro);
      setLivroTitulo(livro.titulo);
      setLivroAutor(livro.autor);
      setLivroCodigo(livro.codigoExemplar);
      setLivroEmprestimo(livro.dataEmprestimo.slice(0, 10));
      setLivroDevolucao(livro.dataDevolucao.slice(0, 10));
      setLivroStatus((livro.status as StatusLivro) || "EMPRESTADO");
    } else {
      setEditingLivro(null);
      setLivroTitulo("");
      setLivroAutor("");
      setLivroCodigo("");
      setLivroEmprestimo(todayIsoDate());
      setLivroDevolucao(todayIsoDate());
      setLivroStatus("EMPRESTADO");
    }
    setLivroModalOpen(true);
  };

  const handleSaveLivro = async (e: React.FormEvent) => {
    e.preventDefault();
    setLivroError(null);
    setLivroFieldErrors({});
    setLivroSaving(true);
    try {
      const payload = {
        titulo: livroTitulo.trim(),
        autor: livroAutor.trim(),
        codigoExemplar: livroCodigo.trim(),
        dataEmprestimo: livroEmprestimo,
        dataDevolucao: livroDevolucao,
        status: livroStatus,
      };
      if (editingLivro) {
        await bibliotecaApi.atualizarLivro(editingLivro.id, payload);
        setBanner({ type: "success", text: "Empréstimo atualizado." });
      } else {
        await bibliotecaApi.criarLivro(payload);
        setBanner({ type: "success", text: "Livro registrado com sucesso." });
      }
      setLivroModalOpen(false);
      triggerReload();
    } catch (err) {
      const info = extractErrorInfo(err);
      setLivroError(info.message);
      setLivroFieldErrors(info.fieldErrors);
    } finally {
      setLivroSaving(false);
    }
  };

  const handleDevolverLivro = async (livro: LivroBibliotecaResponse) => {
    setBanner(null);
    try {
      await bibliotecaApi.devolverLivro(livro.id);
      setBanner({
        type: "success",
        text: `"${livro.titulo}" marcado como DEVOLVIDO.`,
      });
      triggerReload();
    } catch (err) {
      const info = extractErrorInfo(err);
      setBanner({ type: "error", text: info.message });
    }
  };

  const handleDeleteLivro = async (livro: LivroBibliotecaResponse) => {
    setBanner(null);
    try {
      await bibliotecaApi.excluirLivro(livro.id);
      setBanner({ type: "success", text: `Livro "${livro.titulo}" removido.` });
      triggerReload();
    } catch (err) {
      const info = extractErrorInfo(err);
      setBanner({ type: "error", text: info.message });
    }
  };

  // --- Biblioteca: Multas Handlers ---
  const openMultaModal = () => {
    setMultaLivroId("");
    setMultaValor("");
    setMultaJustificativa("");
    setMultaError(null);
    setMultaFieldErrors({});
    setMultaModalOpen(true);
  };

  const handleSaveMulta = async (e: React.FormEvent) => {
    e.preventDefault();
    setMultaError(null);
    setMultaFieldErrors({});
    const valorNum = Number(multaValor.replace(",", "."));
    if (!Number.isFinite(valorNum) || valorNum <= 0) {
      setMultaError("Informe um valor maior que zero.");
      return;
    }

    setMultaSaving(true);
    try {
      await bibliotecaApi.criarMulta({
        livroId: multaLivroId || null,
        valor: valorNum,
        justificativa: multaJustificativa.trim(),
      });
      setMultaModalOpen(false);
      setBanner({ type: "success", text: "Multa registrada." });
      triggerReload();
    } catch (err) {
      const info = extractErrorInfo(err);
      setMultaError(info.message);
      setMultaFieldErrors(info.fieldErrors);
    } finally {
      setMultaSaving(false);
    }
  };

  const openPagarMultaModal = (multa: MultaBibliotecaResponse) => {
    setMultaTarget(multa);
    setPagarMultaContaId(contas[0]?.id ?? "");
    setPagarMultaError(null);
    setPagarMultaModalOpen(true);
  };

  const handleConfirmPagarMulta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!multaTarget) return;
    if (!pagarMultaContaId) {
      setPagarMultaError("Selecione a conta bancária de pagamento.");
      return;
    }
    setPagarMultaError(null);
    setPagarMultaSaving(true);
    try {
      await bibliotecaApi.pagarMulta(multaTarget.id, {
        contaPagamentoId: pagarMultaContaId,
      });
      setPagarMultaModalOpen(false);
      setBanner({
        type: "success",
        text: `Multa de ${formatCurrency(multaTarget.valor)} paga com sucesso!`,
      });
      triggerReload();
    } catch (err) {
      const info = extractErrorInfo(err);
      setPagarMultaError(info.message);
    } finally {
      setPagarMultaSaving(false);
    }
  };

  const handleDeleteMulta = async (multa: MultaBibliotecaResponse) => {
    setBanner(null);
    try {
      await bibliotecaApi.excluirMulta(multa.id);
      setBanner({ type: "success", text: "Registro de multa removido." });
      triggerReload();
    } catch (err) {
      const info = extractErrorInfo(err);
      setBanner({ type: "error", text: info.message });
    }
  };

  const livrosFiltrados = livros.filter((l) =>
    filtroLivroStatus === "TODOS" ? true : l.status === filtroLivroStatus
  );

  const multasFiltradas = multas.filter((m) =>
    filtroMultaStatus === "TODAS" ? true : m.status === filtroMultaStatus
  );

  const totalMultasPendentes = multas
    .filter((m) => m.status === "PENDENTE")
    .reduce((acc, m) => acc + m.valor, 0);

  return (
    <div className="max-w-[1240px] mx-auto space-y-6 pb-10 select-none">
      {/* CABEÇALHO */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-widest text-[#FFD166] block mb-1">
            VIDA UNIVERSITÁRIA
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <GraduationCap size={28} className="text-[#FFD166]" />
            <span>Hub Acadêmico</span>
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            Gerencie sua carteirinha do Restaurante Universitário, livros emprestados e multas.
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
            className={isLoading ? "animate-spin text-[#FFD166]" : "text-[#FFD166]"}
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
                Erro ao carregar Hub Acadêmico
              </h2>
              <p className="text-xs text-zinc-400">{loadError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={triggerReload}
            className="min-h-[44px] px-5 rounded-xl bg-[#FFD166] text-[#090812] text-xs font-bold cursor-pointer"
          >
            Tentar novamente
          </button>
        </div>
      )}

      {/* SKELETON */}
      {isLoading && (
        <div className="space-y-6 animate-pulse">
          <div className="h-56 rounded-2xl bg-[#131022] border border-white/[0.06]" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 h-72 rounded-2xl bg-[#131022] border border-white/[0.06]" />
            <div className="lg:col-span-4 h-72 rounded-2xl bg-[#131022] border border-white/[0.06]" />
          </div>
        </div>
      )}

      {!isLoading && !loadError && (
        <>
          {/* SEÇÃO 1: RESTAURANTE UNIVERSITÁRIO (RU) */}
          <section className="rounded-2xl bg-[#131022] border border-white/[0.07] p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/[0.06]">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#FFD166]/15 text-[#FFD166] flex items-center justify-center">
                  <UtensilsCrossed size={20} />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white">
                    Restaurante Universitário (RU)
                  </h2>
                  <p className="text-xs text-zinc-400">
                    Controle de créditos, refeições (R$ 3,00), tortas (R$ 1,00) e recargas.
                  </p>
                </div>
              </div>

              {ruData && (
                <button
                  type="button"
                  onClick={openRecargaModal}
                  className="min-h-[44px] px-4 rounded-xl bg-[#FFD166] text-[#090812] text-xs font-bold hover:brightness-110 flex items-center gap-1.5 cursor-pointer"
                >
                  <Wallet size={15} />
                  <span>Recarregar Carteirinha</span>
                </button>
              )}
            </div>

            {ruNotCreated ? (
              <div className="rounded-2xl bg-[#19152B] border border-[#FFD166]/25 p-6 max-w-xl mx-auto text-center space-y-4">
                <CreditCard size={30} className="mx-auto text-[#FFD166]" />
                <div>
                  <h3 className="text-base font-bold text-white">
                    Crie sua Carteirinha do RU
                  </h3>
                  <p className="text-xs text-zinc-400 mt-1">
                    Você ainda não possui uma carteirinha vinculada. Informe seu número de matrícula do RU para começar a recarregar e registrar refeições.
                  </p>
                </div>

                <form
                  onSubmit={handleCriarCarteirinha}
                  className="flex flex-col sm:flex-row gap-2"
                >
                  <input
                    type="text"
                    required
                    maxLength={30}
                    value={matriculaRuInput}
                    onChange={(e) => setMatriculaRuInput(e.target.value)}
                    placeholder="Ex.: RU20250101"
                    className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#131022] border border-white/10 text-xs text-white focus:outline-none focus:border-[#FFD166]"
                  />
                  <button
                    type="submit"
                    disabled={creatingRu}
                    className="min-h-[44px] px-5 rounded-xl bg-[#FFD166] text-[#090812] text-xs font-bold hover:brightness-110 disabled:opacity-60 cursor-pointer shrink-0"
                  >
                    {creatingRu ? "Ativando..." : "Criar Carteirinha"}
                  </button>
                </form>
              </div>
            ) : (
              ruData && (
                <div className="space-y-6">
                  {/* Saldo + Ações Rápidas */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
                    <div className="lg:col-span-5 rounded-2xl bg-[#19152B] border border-white/5 p-5 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-zinc-400">
                          Matrícula:{" "}
                          <strong className="text-white">
                            {ruData.carteirinha.matriculaRu}
                          </strong>
                        </span>
                        <span className="text-[10px] text-zinc-500">
                          Atualizado:{" "}
                          {formatDateTimeBr(ruData.carteirinha.atualizadoEm)}
                        </span>
                      </div>

                      <div className="text-3xl font-bold text-[#FFD166] tracking-tight">
                        {formatCurrency(ruData.carteirinha.saldoAtual)}
                      </div>

                      <p className="text-xs text-zinc-400">
                        Equivale a{" "}
                        <strong className="text-white">
                          {Math.floor(ruData.carteirinha.saldoAtual / 3)} refeições
                        </strong>{" "}
                        ou{" "}
                        <strong className="text-white">
                          {Math.floor(ruData.carteirinha.saldoAtual)} tortas
                        </strong>
                      </p>
                    </div>

                    <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <button
                        type="button"
                        disabled={ruActionLoading}
                        onClick={() => handleQuickConsumoRu("REFEICAO", 3.0)}
                        className="min-h-[64px] px-4 py-3 rounded-xl bg-[#19152B] border border-[#FFD166]/30 hover:border-[#FFD166] text-left flex items-center gap-3 transition-all cursor-pointer disabled:opacity-60"
                      >
                        <UtensilsCrossed size={18} className="text-[#FFD166] shrink-0" />
                        <div>
                          <span className="text-xs font-bold text-white block">
                            1 Refeição
                          </span>
                          <span className="text-[11px] text-[#FFD166]">
                            - R$ 3,00
                          </span>
                        </div>
                      </button>

                      <button
                        type="button"
                        disabled={ruActionLoading}
                        onClick={() => handleQuickConsumoRu("TORTA", 1.0)}
                        className="min-h-[64px] px-4 py-3 rounded-xl bg-[#19152B] border border-[#4DE8B3]/30 hover:border-[#4DE8B3] text-left flex items-center gap-3 transition-all cursor-pointer disabled:opacity-60"
                      >
                        <Cake size={18} className="text-[#4DE8B3] shrink-0" />
                        <div>
                          <span className="text-xs font-bold text-white block">
                            1 Torta do RU
                          </span>
                          <span className="text-[11px] text-[#4DE8B3]">
                            - R$ 1,00
                          </span>
                        </div>
                      </button>

                      <button
                        type="button"
                        disabled={ruActionLoading}
                        onClick={() => {
                          setConsumoTipoItem("");
                          setConsumoValor("");
                          setConsumoError(null);
                          setConsumoModalOpen(true);
                        }}
                        className="min-h-[64px] px-4 py-3 rounded-xl bg-[#19152B] border border-white/10 hover:border-white/30 text-left flex items-center gap-3 transition-all cursor-pointer disabled:opacity-60"
                      >
                        <Plus size={18} className="text-[#D6B2FF] shrink-0" />
                        <div>
                          <span className="text-xs font-bold text-white block">
                            Outro Consumo
                          </span>
                          <span className="text-[11px] text-zinc-400">
                            Valor livre
                          </span>
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* Histórico Recente de Consumos e Recargas */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="rounded-xl bg-[#19152B] border border-white/5 p-4 space-y-3">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                        Últimos Consumos ({ruData.consumos.length})
                      </h3>
                      {ruData.consumos.length === 0 ? (
                        <p className="text-xs text-zinc-500 py-3">
                          Nenhum consumo registrado ainda.
                        </p>
                      ) : (
                        <div className="divide-y divide-white/[0.06] max-h-56 overflow-y-auto pr-1">
                          {ruData.consumos.map((c) => (
                            <div
                              key={c.id}
                              className="py-2.5 flex items-center justify-between text-xs"
                            >
                              <div>
                                <p className="font-semibold text-white">
                                  {c.tipoItem}
                                </p>
                                <p className="text-[10px] text-zinc-400">
                                  {formatDateTimeBr(c.dataConsumo)}
                                </p>
                              </div>
                              <span className="font-bold text-[#FF85A1]">
                                - {formatCurrency(c.valor)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="rounded-xl bg-[#19152B] border border-white/5 p-4 space-y-3">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                        Últimas Recargas ({ruData.recargas.length})
                      </h3>
                      {ruData.recargas.length === 0 ? (
                        <p className="text-xs text-zinc-500 py-3">
                          Nenhuma recarga realizada ainda.
                        </p>
                      ) : (
                        <div className="divide-y divide-white/[0.06] max-h-56 overflow-y-auto pr-1">
                          {ruData.recargas.map((r) => (
                            <div
                              key={r.id}
                              className="py-2.5 flex items-center justify-between text-xs"
                            >
                              <div>
                                <p className="font-semibold text-white">
                                  Origem: {r.contaOrigemNome || "Conta bancária"}
                                </p>
                                <p className="text-[10px] text-zinc-400">
                                  {formatDateTimeBr(r.dataRecarga)}
                                </p>
                              </div>
                              <span className="font-bold text-[#4DE8B3]">
                                + {formatCurrency(r.valor)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )
            )}
          </section>

          {/* SEÇÃO 2: BIBLIOTECA (LIVROS + MULTAS) */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Livros Emprestados */}
            <div className="lg:col-span-7 rounded-2xl bg-[#131022] border border-white/[0.07] p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/[0.06]">
                <div className="flex items-center gap-2">
                  <BookOpen size={18} className="text-[#00E5FF]" />
                  <h2 className="text-lg font-bold text-white">
                    Livros da Biblioteca ({livrosFiltrados.length})
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={filtroLivroStatus}
                    onChange={(e) => setFiltroLivroStatus(e.target.value)}
                    aria-label="Filtrar livros por status"
                    className="min-h-[40px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                  >
                    <option value="TODOS">Todos</option>
                    <option value="EMPRESTADO">Emprestados</option>
                    <option value="ATRASADO">Atrasados</option>
                    <option value="DEVOLVIDO">Devolvidos</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => openLivroModal()}
                    className="min-h-[44px] px-4 rounded-xl bg-[#FFD166] text-[#090812] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus size={15} />
                    <span>Novo Livro</span>
                  </button>
                </div>
              </div>

              {livrosFiltrados.length === 0 ? (
                <p className="text-xs text-zinc-400 py-8 text-center">
                  Nenhum livro encontrado neste filtro.
                </p>
              ) : (
                <div className="divide-y divide-white/[0.06]">
                  {livrosFiltrados.map((livro) => {
                    const statusBadge =
                      livro.status === "DEVOLVIDO"
                        ? "bg-[#4DE8B3]/15 text-[#4DE8B3]"
                        : livro.status === "ATRASADO"
                          ? "bg-[#FF85A1]/15 text-[#FF85A1]"
                          : "bg-[#FFD166]/15 text-[#FFD166]";

                    return (
                      <div
                        key={livro.id}
                        className="py-3.5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-white truncate">
                              {livro.titulo}
                            </span>
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${statusBadge}`}
                            >
                              {livro.status}
                            </span>
                          </div>
                          <p className="text-[11px] text-zinc-400">
                            {livro.autor} • Exemplar: {livro.codigoExemplar}
                          </p>
                          <p className="text-[11px] text-zinc-400">
                            Empréstimo: {formatDateBr(livro.dataEmprestimo)} • Devolução:{" "}
                            <strong className="text-white">
                              {formatDateBr(livro.dataDevolucao)}
                            </strong>
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          {livro.status !== "DEVOLVIDO" && (
                            <button
                              type="button"
                              onClick={() => handleDevolverLivro(livro)}
                              className="min-h-[38px] px-3 rounded-xl bg-[#4DE8B3]/15 border border-[#4DE8B3]/30 text-[11px] font-bold text-[#4DE8B3] hover:bg-[#4DE8B3]/25 flex items-center gap-1 cursor-pointer"
                            >
                              <BookCheck size={14} />
                              <span>Devolver</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => openLivroModal(livro)}
                            aria-label={`Editar ${livro.titulo}`}
                            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-white cursor-pointer"
                          >
                            <Pencil size={14} />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteLivro(livro)}
                            aria-label={`Excluir ${livro.titulo}`}
                            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Multas da Biblioteca */}
            <div className="lg:col-span-5 rounded-2xl bg-[#131022] border border-white/[0.07] p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/[0.06]">
                <div>
                  <div className="flex items-center gap-2">
                    <Receipt size={18} className="text-[#FF85A1]" />
                    <h2 className="text-lg font-bold text-white">Multas</h2>
                  </div>
                  <p className="text-xs text-zinc-400">
                    Pendente:{" "}
                    <strong className="text-[#FF85A1]">
                      {formatCurrency(totalMultasPendentes)}
                    </strong>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={filtroMultaStatus}
                    onChange={(e) => setFiltroMultaStatus(e.target.value)}
                    aria-label="Filtrar multas"
                    className="min-h-[40px] px-2.5 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                  >
                    <option value="TODAS">Todas</option>
                    <option value="PENDENTE">Pendentes</option>
                    <option value="PAGA">Pagas</option>
                  </select>

                  <button
                    type="button"
                    onClick={openMultaModal}
                    className="min-h-[40px] px-3 rounded-xl bg-[#FF85A1]/15 border border-[#FF85A1]/30 text-xs font-bold text-[#FF85A1] flex items-center gap-1 cursor-pointer"
                  >
                    <Plus size={14} />
                    <span>Nova</span>
                  </button>
                </div>
              </div>

              {multasFiltradas.length === 0 ? (
                <p className="text-xs text-zinc-400 py-8 text-center">
                  Nenhuma multa encontrada.
                </p>
              ) : (
                <div className="divide-y divide-white/[0.06]">
                  {multasFiltradas.map((multa) => {
                    const isPaga = multa.status === "PAGA";
                    return (
                      <div key={multa.id} className="py-3.5 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-white">
                                {multa.justificativa}
                              </span>
                              <span
                                className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                                  isPaga
                                    ? "bg-[#4DE8B3]/15 text-[#4DE8B3]"
                                    : "bg-[#FF85A1]/15 text-[#FF85A1]"
                                }`}
                              >
                                {multa.status}
                              </span>
                            </div>
                            {multa.livroTitulo && (
                              <p className="text-[11px] text-zinc-400 mt-0.5">
                                Livro: {multa.livroTitulo}
                              </p>
                            )}
                            {isPaga && (
                              <p className="text-[11px] text-[#4DE8B3] mt-0.5">
                                Paga via {multa.contaPagamentoNome || "conta"} em{" "}
                                {formatDateTimeBr(multa.dataPagamento)}
                              </p>
                            )}
                          </div>

                          <span className="text-sm font-bold text-white shrink-0">
                            {formatCurrency(multa.valor)}
                          </span>
                        </div>

                        <div className="flex items-center justify-end gap-2">
                          {!isPaga && (
                            <button
                              type="button"
                              onClick={() => openPagarMultaModal(multa)}
                              className="min-h-[38px] px-3.5 rounded-xl bg-[#4DE8B3] text-[#090812] text-xs font-bold hover:brightness-110 cursor-pointer"
                            >
                              Pagar Multa
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteMulta(multa)}
                            aria-label="Excluir multa"
                            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        </>
      )}

      {/* MODAL: RECARREGAR CARTEIRINHA RU */}
      {recargaModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#131024] border border-white/10 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">
                Recarregar Carteirinha do RU
              </h3>
              <button
                type="button"
                onClick={() => setRecargaModalOpen(false)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center text-zinc-400 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {recargaError && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-400">
                {recargaError}
              </div>
            )}

            <form onSubmit={handleConfirmRecarga} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300 block">
                  Conta Bancária de Origem
                </label>
                <select
                  value={recargaContaId}
                  onChange={(e) => setRecargaContaId(e.target.value)}
                  required
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                >
                  <option value="">Selecione uma conta...</option>
                  {contas.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nomeBanco} (Saldo: {formatCurrency(c.saldoDisponivel)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-zinc-300 block">
                  Valor da Recarga (R$)
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {["15", "30", "50", "100"].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setRecargaValor(val)}
                      className={`min-h-[40px] rounded-xl text-xs font-bold border cursor-pointer ${
                        recargaValor === val
                          ? "bg-[#FFD166]/20 border-[#FFD166] text-[#FFD166]"
                          : "bg-[#19152B] border-white/10 text-zinc-300"
                      }`}
                    >
                      R$ {val}
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={recargaValor}
                  onChange={(e) => setRecargaValor(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRecargaModalOpen(false)}
                  className="min-h-[44px] px-4 rounded-xl bg-white/5 text-xs font-semibold text-zinc-300 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={recargaSaving}
                  className="min-h-[44px] px-5 rounded-xl bg-[#FFD166] text-[#090812] text-xs font-bold cursor-pointer"
                >
                  {recargaSaving ? "Recarregando..." : "Confirmar Recarga"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: OUTRO CONSUMO RU */}
      {consumoModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#131024] border border-white/10 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">Registrar Consumo RU</h3>
              <button
                type="button"
                onClick={() => setConsumoModalOpen(false)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center text-zinc-400 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {consumoError && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-400">
                {consumoError}
              </div>
            )}

            <form onSubmit={handleSaveCustomConsumo} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300 block">
                  Item Consumido
                </label>
                <input
                  type="text"
                  required
                  maxLength={50}
                  value={consumoTipoItem}
                  onChange={(e) => setConsumoTipoItem(e.target.value)}
                  placeholder="Ex.: CAFÉ DA MANHÃ, SUCO..."
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300 block">
                  Valor (R$)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={consumoValor}
                  onChange={(e) => setConsumoValor(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setConsumoModalOpen(false)}
                  className="min-h-[44px] px-4 rounded-xl bg-white/5 text-xs font-semibold text-zinc-300 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={consumoSaving}
                  className="min-h-[44px] px-5 rounded-xl bg-[#FFD166] text-[#090812] text-xs font-bold cursor-pointer"
                >
                  {consumoSaving ? "Registrando..." : "Registrar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: NOVO / EDITAR LIVRO */}
      {livroModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-[#131024] border border-white/10 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">
                {editingLivro ? "Editar Empréstimo" : "Novo Empréstimo de Livro"}
              </h3>
              <button
                type="button"
                onClick={() => setLivroModalOpen(false)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center text-zinc-400 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {livroError && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-400">
                <p className="font-semibold">{livroError}</p>
                {Object.entries(livroFieldErrors).map(([k, v]) => (
                  <p key={k}>• {k}: {v}</p>
                ))}
              </div>
            )}

            <form onSubmit={handleSaveLivro} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300 block">
                  Título do Livro
                </label>
                <input
                  type="text"
                  required
                  maxLength={150}
                  value={livroTitulo}
                  onChange={(e) => setLivroTitulo(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 block">
                    Autor
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={livroAutor}
                    onChange={(e) => setLivroAutor(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 block">
                    Código do Exemplar
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={30}
                    value={livroCodigo}
                    onChange={(e) => setLivroCodigo(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 block">
                    Empréstimo
                  </label>
                  <input
                    type="date"
                    value={livroEmprestimo}
                    onChange={(e) => setLivroEmprestimo(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 block">
                    Devolução
                  </label>
                  <input
                    type="date"
                    required
                    value={livroDevolucao}
                    onChange={(e) => setLivroDevolucao(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 block">
                    Status
                  </label>
                  <select
                    value={livroStatus}
                    onChange={(e) => setLivroStatus(e.target.value as StatusLivro)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                  >
                    <option value="EMPRESTADO">EMPRESTADO</option>
                    <option value="ATRASADO">ATRASADO</option>
                    <option value="DEVOLVIDO">DEVOLVIDO</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setLivroModalOpen(false)}
                  className="min-h-[44px] px-4 rounded-xl bg-white/5 text-xs font-semibold text-zinc-300 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={livroSaving}
                  className="min-h-[44px] px-5 rounded-xl bg-[#FFD166] text-[#090812] text-xs font-bold cursor-pointer"
                >
                  {livroSaving ? "Salvando..." : "Salvar Livro"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: NOVA MULTA */}
      {multaModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#131024] border border-white/10 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">Nova Multa</h3>
              <button
                type="button"
                onClick={() => setMultaModalOpen(false)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center text-zinc-400 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {multaError && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-400">
                <p className="font-semibold">{multaError}</p>
                {Object.entries(multaFieldErrors).map(([k, v]) => (
                  <p key={k}>• {k}: {v}</p>
                ))}
              </div>
            )}

            <form onSubmit={handleSaveMulta} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300 block">
                  Livro Associado (opcional)
                </label>
                <select
                  value={multaLivroId}
                  onChange={(e) => setMultaLivroId(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                >
                  <option value="">Sem livro específico</option>
                  {livros.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.titulo} ({l.codigoExemplar})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300 block">
                  Valor (R$)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={multaValor}
                  onChange={(e) => setMultaValor(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300 block">
                  Justificativa
                </label>
                <input
                  type="text"
                  required
                  maxLength={150}
                  value={multaJustificativa}
                  onChange={(e) => setMultaJustificativa(e.target.value)}
                  placeholder="Ex.: Atraso de 3 dias na devolução"
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setMultaModalOpen(false)}
                  className="min-h-[44px] px-4 rounded-xl bg-white/5 text-xs font-semibold text-zinc-300 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={multaSaving}
                  className="min-h-[44px] px-5 rounded-xl bg-[#FF85A1] text-[#090812] text-xs font-bold cursor-pointer"
                >
                  {multaSaving ? "Salvando..." : "Registrar Multa"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: PAGAR MULTA */}
      {pagarMultaModalOpen && multaTarget && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#131024] border border-white/10 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-white">Pagar Multa</h3>
                <p className="text-xs text-zinc-400">
                  {multaTarget.justificativa} •{" "}
                  <strong className="text-[#FF85A1]">
                    {formatCurrency(multaTarget.valor)}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPagarMultaModalOpen(false)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center text-zinc-400 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {pagarMultaError && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-400">
                {pagarMultaError}
              </div>
            )}

            <form onSubmit={handleConfirmPagarMulta} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300 block">
                  Conta Bancária de Pagamento
                </label>
                <select
                  value={pagarMultaContaId}
                  onChange={(e) => setPagarMultaContaId(e.target.value)}
                  required
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                >
                  <option value="">Selecione uma conta...</option>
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
                  onClick={() => setPagarMultaModalOpen(false)}
                  className="min-h-[44px] px-4 rounded-xl bg-white/5 text-xs font-semibold text-zinc-300 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={pagarMultaSaving}
                  className="min-h-[44px] px-5 rounded-xl bg-[#4DE8B3] text-[#090812] text-xs font-bold cursor-pointer"
                >
                  {pagarMultaSaving ? "Pagando..." : "Confirmar Pagamento"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
