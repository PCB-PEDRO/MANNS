"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Landmark,
  Layers,
  Pencil,
  Plus,
  Receipt,
  RefreshCw,
  Trash2,
  TrendingDown,
  TrendingUp,
  UtensilsCrossed,
  Wallet,
  X,
} from "lucide-react";
import { useTheme } from "@/components/theme-provider";
import { useAuth } from "@/contexts/AuthContext";
import { ApiError } from "@/lib/api";
import {
  MESES_NOMES,
  cartoesApi,
  categoriasApi,
  contasApi,
  comprasParceladasApi,
  dashboardApi,
  extractErrorInfo,
  faturasApi,
  formatCurrency,
  formatDateBr,
  todayIsoDate,
  transacoesApi,
} from "@/lib/services";
import type {
  CartaoCreditoResponse,
  CategoriaResponse,
  ContaResumoDto,
  DashboardResponse,
  FaturaDetalheResponse,
  StatusTransacao,
  TipoCategoria,
  TipoConta,
} from "@/types/api";

const CONTA_CORES = ["#4DE8B3", "#9D4EDD", "#00E5FF", "#FFD166", "#FF85A1"];
const CARTAO_CORES = ["#9D4EDD", "#00E5FF", "#4DE8B3", "#FFD166", "#FF85A1"];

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
  const [cartoes, setCartoes] = useState<CartaoCreditoResponse[]>([]);
  const [categorias, setCategorias] = useState<CategoriaResponse[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [activeAccountSlide, setActiveAccountSlide] = useState(0);
  const accountsCarouselRef = useRef<HTMLDivElement>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  // Modal Transação rápida
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txTipo, setTxTipo] = useState<TipoCategoria>("DESPESA");
  const [txOrigem, setTxOrigem] = useState<"CONTA" | "CARTAO">("CONTA");
  const [txContaId, setTxContaId] = useState("");
  const [txCartaoId, setTxCartaoId] = useState("");
  const [txCategoriaId, setTxCategoriaId] = useState("");
  const [txDescricao, setTxDescricao] = useState("");
  const [txValor, setTxValor] = useState("");
  const [txData, setTxData] = useState(todayIsoDate());
  const [txStatus, setTxStatus] = useState<StatusTransacao>("PAGO");
  const [txError, setTxError] = useState<string | null>(null);
  const [txFieldErrors, setTxFieldErrors] = useState<Record<string, string>>({});
  const [txSaving, setTxSaving] = useState(false);

  // Modal Compra Parcelada
  const [parcelaModalOpen, setParcelaModalOpen] = useState(false);
  const [parcelaCartaoId, setParcelaCartaoId] = useState("");
  const [parcelaCategoriaId, setParcelaCategoriaId] = useState("");
  const [parcelaDescricao, setParcelaDescricao] = useState("");
  const [parcelaValorTotal, setParcelaValorTotal] = useState("");
  const [parcelaTotalParcelas, setParcelaTotalParcelas] = useState("2");
  const [parcelaDataCompra, setParcelaDataCompra] = useState(todayIsoDate());
  const [parcelaError, setParcelaError] = useState<string | null>(null);
  const [parcelaFieldErrors, setParcelaFieldErrors] = useState<Record<string, string>>({});
  const [parcelaSaving, setParcelaSaving] = useState(false);

  // Modal Conta Bancária (Criar / Editar)
  const [contaModalOpen, setContaModalOpen] = useState(false);
  const [editingConta, setEditingConta] = useState<ContaResumoDto | null>(null);
  const [contaNomeBanco, setContaNomeBanco] = useState("");
  const [contaTipo, setContaTipo] = useState<TipoConta>("CORRENTE");
  const [contaSaldo, setContaSaldo] = useState("0");
  const [contaCor, setContaCor] = useState(CONTA_CORES[0]);
  const [contaError, setContaError] = useState<string | null>(null);
  const [contaFieldErrors, setContaFieldErrors] = useState<Record<string, string>>({});
  const [contaSaving, setContaSaving] = useState(false);

  // Modal Cartão de Crédito (Criar / Editar)
  const [cartaoModalOpen, setCartaoModalOpen] = useState(false);
  const [editingCartao, setEditingCartao] = useState<CartaoCreditoResponse | null>(null);
  const [cartaoNome, setCartaoNome] = useState("");
  const [cartaoBandeira, setCartaoBandeira] = useState("Mastercard");
  const [cartaoLimite, setCartaoLimite] = useState("");
  const [cartaoFechamento, setCartaoFechamento] = useState("5");
  const [cartaoVencimento, setCartaoVencimento] = useState("15");
  const [cartaoContaDebitoId, setCartaoContaDebitoId] = useState("");
  const [cartaoCor, setCartaoCor] = useState(CARTAO_CORES[0]);
  const [cartaoError, setCartaoError] = useState<string | null>(null);
  const [cartaoFieldErrors, setCartaoFieldErrors] = useState<Record<string, string>>({});
  const [cartaoSaving, setCartaoSaving] = useState(false);

  // Modal Detalhes e Pagamento de Fatura
  const [faturaModalOpen, setFaturaModalOpen] = useState(false);
  const [faturaDetalhe, setFaturaDetalhe] = useState<FaturaDetalheResponse | null>(null);
  const [faturaLoading, setFaturaLoading] = useState(false);
  const [faturaPagarContaId, setFaturaPagarContaId] = useState("");
  const [faturaPaying, setFaturaPaying] = useState(false);
  const [faturaError, setFaturaError] = useState<string | null>(null);

  const triggerReload = () => {
    setIsLoading(true);
    setErrorMessage(null);
    setRefreshTick((prev) => prev + 1);
  };

  useEffect(() => {
    let active = true;

    Promise.all([
      dashboardApi.buscar(mes, ano),
      cartoesApi.listar(),
      categoriasApi.listar(),
    ])
      .then(([dashData, cartoesData, categoriasData]) => {
        if (!active) return;
        setDashboard(dashData);
        setCartoes(cartoesData);
        setCategorias(categoriasData);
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

  const openTxModal = (tipoInicial: TipoCategoria) => {
    const contasList = dashboard?.contas || [];
    const catsFiltradas = categorias.filter((c) => c.tipo === tipoInicial);
    setTxTipo(tipoInicial);
    setTxOrigem("CONTA");
    setTxContaId(contasList[0]?.id ?? "");
    setTxCartaoId(cartoes[0]?.id ?? "");
    setTxCategoriaId(catsFiltradas[0]?.id ?? "");
    setTxDescricao("");
    setTxValor("");
    setTxData(todayIsoDate());
    setTxStatus("PAGO");
    setTxError(null);
    setTxFieldErrors({});
    setTxModalOpen(true);
  };

  const handleTxTipoChange = (novoTipo: TipoCategoria) => {
    setTxTipo(novoTipo);
    if (novoTipo === "RECEITA") {
      setTxOrigem("CONTA");
    }
    const catsFiltradas = categorias.filter((c) => c.tipo === novoTipo);
    setTxCategoriaId(catsFiltradas[0]?.id ?? "");
  };

  const handleSaveTx = async (e: React.FormEvent) => {
    e.preventDefault();
    setTxError(null);
    setTxFieldErrors({});

    const valorNum = Number(txValor.replace(",", "."));
    if (!Number.isFinite(valorNum) || valorNum <= 0) {
      setTxError("Informe um valor maior que zero.");
      return;
    }
    if (!txCategoriaId) {
      setTxError("Selecione uma categoria.");
      return;
    }
    if (txOrigem === "CONTA" && !txContaId) {
      setTxError("Selecione uma conta bancária.");
      return;
    }
    if (txOrigem === "CARTAO" && !txCartaoId) {
      setTxError("Selecione um cartão de crédito.");
      return;
    }

    setTxSaving(true);
    try {
      await transacoesApi.criar({
        tipo: txTipo,
        contaId: txOrigem === "CONTA" ? txContaId : null,
        cartaoCreditoId: txTipo === "DESPESA" && txOrigem === "CARTAO" ? txCartaoId : null,
        categoriaId: txCategoriaId,
        descricao: txDescricao.trim(),
        valor: valorNum,
        dataTransacao: txData,
        status: txStatus,
      });
      setTxModalOpen(false);
      setFeedbackBanner({
        type: "success",
        text: `${txTipo === "RECEITA" ? "Receita" : "Despesa"} registrada com sucesso.`,
      });
      triggerReload();
    } catch (err) {
      const info = extractErrorInfo(err);
      setTxError(info.message);
      setTxFieldErrors(info.fieldErrors);
    } finally {
      setTxSaving(false);
    }
  };

  const openParcelaModal = () => {
    const catsDespesa = categorias.filter((c) => c.tipo === "DESPESA");
    setParcelaCartaoId(cartoes[0]?.id ?? "");
    setParcelaCategoriaId(catsDespesa[0]?.id ?? "");
    setParcelaDescricao("");
    setParcelaValorTotal("");
    setParcelaTotalParcelas("2");
    setParcelaDataCompra(todayIsoDate());
    setParcelaError(null);
    setParcelaFieldErrors({});
    setParcelaModalOpen(true);
  };

  const handleSaveParcela = async (e: React.FormEvent) => {
    e.preventDefault();
    setParcelaError(null);
    setParcelaFieldErrors({});

    const valorNum = Number(parcelaValorTotal.replace(",", "."));
    const numParcelas = Number(parcelaTotalParcelas);

    if (!parcelaCartaoId) {
      setParcelaError("Cadastre ou selecione um cartão de crédito.");
      return;
    }
    if (!parcelaCategoriaId) {
      setParcelaError("Selecione uma categoria de despesa.");
      return;
    }
    if (!Number.isFinite(valorNum) || valorNum <= 0) {
      setParcelaError("Informe um valor total maior que zero.");
      return;
    }
    if (!Number.isInteger(numParcelas) || numParcelas < 2) {
      setParcelaError("Uma compra parcelada deve ter pelo menos 2 parcelas.");
      return;
    }

    setParcelaSaving(true);
    try {
      await comprasParceladasApi.criar({
        cartaoCreditoId: parcelaCartaoId,
        categoriaId: parcelaCategoriaId,
        descricao: parcelaDescricao.trim(),
        valorTotal: valorNum,
        totalParcelas: numParcelas,
        dataCompra: parcelaDataCompra,
      });
      setParcelaModalOpen(false);
      setFeedbackBanner({
        type: "success",
        text: `Compra parcelada em ${numParcelas}x lançada com sucesso.`,
      });
      triggerReload();
    } catch (err) {
      const info = extractErrorInfo(err);
      setParcelaError(info.message);
      setParcelaFieldErrors(info.fieldErrors);
    } finally {
      setParcelaSaving(false);
    }
  };

  const openContaModal = (conta?: ContaResumoDto) => {
    setContaError(null);
    setContaFieldErrors({});
    if (conta) {
      setEditingConta(conta);
      setContaNomeBanco(conta.nomeBanco);
      setContaTipo((conta.tipo as TipoConta) || "CORRENTE");
      setContaSaldo(String(conta.saldoDisponivel));
      setContaCor(conta.corHex || CONTA_CORES[0]);
    } else {
      setEditingConta(null);
      setContaNomeBanco("");
      setContaTipo("CORRENTE");
      setContaSaldo("0");
      setContaCor(CONTA_CORES[0]);
    }
    setContaModalOpen(true);
  };

  const handleSaveConta = async (e: React.FormEvent) => {
    e.preventDefault();
    setContaError(null);
    setContaFieldErrors({});
    const saldoNum = Number(contaSaldo.replace(",", "."));
    if (!Number.isFinite(saldoNum)) {
      setContaError("Informe um saldo numérico válido.");
      return;
    }

    setContaSaving(true);
    try {
      const payload = {
        nomeBanco: contaNomeBanco.trim(),
        tipo: contaTipo,
        saldoDisponivel: saldoNum,
        corHex: contaCor,
      };
      if (editingConta) {
        await contasApi.atualizar(editingConta.id, payload);
        setFeedbackBanner({ type: "success", text: "Conta bancária atualizada." });
      } else {
        await contasApi.criar(payload);
        setFeedbackBanner({ type: "success", text: "Conta bancária criada com sucesso." });
      }
      setContaModalOpen(false);
      triggerReload();
    } catch (err) {
      const info = extractErrorInfo(err);
      setContaError(info.message);
      setContaFieldErrors(info.fieldErrors);
    } finally {
      setContaSaving(false);
    }
  };

  const handleDeleteConta = async (conta: ContaResumoDto) => {
    setFeedbackBanner(null);
    try {
      await contasApi.excluir(conta.id);
      setFeedbackBanner({
        type: "success",
        text: `Conta "${conta.nomeBanco}" removida.`,
      });
      triggerReload();
    } catch (err) {
      const info = extractErrorInfo(err);
      setFeedbackBanner({
        type: "error",
        text: info.message,
      });
    }
  };

  const openCartaoModal = (cartao?: CartaoCreditoResponse) => {
    setCartaoError(null);
    setCartaoFieldErrors({});
    if (cartao) {
      setEditingCartao(cartao);
      setCartaoNome(cartao.nomeCartao);
      setCartaoBandeira(cartao.bandeira);
      setCartaoLimite(String(cartao.limiteTotal));
      setCartaoFechamento(String(cartao.diaFechamento));
      setCartaoVencimento(String(cartao.diaVencimento));
      setCartaoContaDebitoId(cartao.contaDebito?.id ?? "");
      setCartaoCor(cartao.corHex || CARTAO_CORES[0]);
    } else {
      setEditingCartao(null);
      setCartaoNome("");
      setCartaoBandeira("Mastercard");
      setCartaoLimite("");
      setCartaoFechamento("5");
      setCartaoVencimento("15");
      setCartaoContaDebitoId(dashboard?.contas[0]?.id ?? "");
      setCartaoCor(CARTAO_CORES[0]);
    }
    setCartaoModalOpen(true);
  };

  const handleSaveCartao = async (e: React.FormEvent) => {
    e.preventDefault();
    setCartaoError(null);
    setCartaoFieldErrors({});

    const limiteNum = Number(cartaoLimite.replace(",", "."));
    const fechamentoNum = Number(cartaoFechamento);
    const vencimentoNum = Number(cartaoVencimento);

    if (!Number.isFinite(limiteNum) || limiteNum <= 0) {
      setCartaoError("Informe um limite total maior que zero.");
      return;
    }

    setCartaoSaving(true);
    try {
      const payload = {
        nomeCartao: cartaoNome.trim(),
        bandeira: cartaoBandeira.trim(),
        limiteTotal: limiteNum,
        diaFechamento: fechamentoNum,
        diaVencimento: vencimentoNum,
        contaDebitoId: cartaoContaDebitoId || null,
        corHex: cartaoCor,
      };
      if (editingCartao) {
        await cartoesApi.atualizar(editingCartao.id, payload);
        setFeedbackBanner({ type: "success", text: "Cartão atualizado com sucesso." });
      } else {
        await cartoesApi.criar(payload);
        setFeedbackBanner({ type: "success", text: "Cartão cadastrado com sucesso." });
      }
      setCartaoModalOpen(false);
      triggerReload();
    } catch (err) {
      const info = extractErrorInfo(err);
      setCartaoError(info.message);
      setCartaoFieldErrors(info.fieldErrors);
    } finally {
      setCartaoSaving(false);
    }
  };

  const handleDeleteCartao = async (cartao: CartaoCreditoResponse) => {
    setFeedbackBanner(null);
    try {
      await cartoesApi.excluir(cartao.id);
      setFeedbackBanner({
        type: "success",
        text: `Cartão "${cartao.nomeCartao}" removido.`,
      });
      triggerReload();
    } catch (err) {
      const info = extractErrorInfo(err);
      setFeedbackBanner({ type: "error", text: info.message });
    }
  };

  const openFaturaDetalhes = async (faturaId: string) => {
    setFaturaModalOpen(true);
    setFaturaDetalhe(null);
    setFaturaError(null);
    setFaturaLoading(true);
    setFaturaPagarContaId(dashboard?.contas[0]?.id ?? "");

    try {
      const detalhes = await faturasApi.buscarDetalhes(faturaId);
      setFaturaDetalhe(detalhes);
    } catch (err) {
      const info = extractErrorInfo(err);
      setFaturaError(info.message);
    } finally {
      setFaturaLoading(false);
    }
  };

  const handlePagarFatura = async () => {
    if (!faturaDetalhe) return;
    setFaturaError(null);
    setFaturaPaying(true);
    try {
      const updated = await faturasApi.pagar(faturaDetalhe.id, {
        contaId: faturaPagarContaId || null,
      });
      setFaturaDetalhe(updated);
      setFeedbackBanner({
        type: "success",
        text: `Fatura do cartão ${updated.nomeCartao} marcada como PAGA.`,
      });
      triggerReload();
    } catch (err) {
      const info = extractErrorInfo(err);
      setFaturaError(info.message);
    } finally {
      setFaturaPaying(false);
    }
  };

  const firstName = (user?.nome || "Estudante").trim().split(/\s+/)[0];
  const anosDisponiveis = Array.from(
    new Set([now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1, ano])
  ).sort((a, b) => a - b);

  const categoriasParaTx = categorias.filter((c) => c.tipo === txTipo);
  const categoriasDespesa = categorias.filter((c) => c.tipo === "DESPESA");

  const parcelaPreviewValor = (() => {
    const total = Number(parcelaValorTotal.replace(",", "."));
    const qtd = Number(parcelaTotalParcelas);
    if (!Number.isFinite(total) || total <= 0 || !Number.isInteger(qtd) || qtd < 2) {
      return null;
    }
    return total / qtd;
  })();

  return (
    <div className="max-w-[1240px] mx-auto space-y-6 md:space-y-8 pb-6 md:pb-12 select-none relative">
      {/* CABEÇALHO SUPERIOR */}
      <header className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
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

        {/* Ações Rápidas + Seletor de Competência */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openTxModal("RECEITA")}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#4DE8B3]/15 border border-[#4DE8B3]/30 text-xs font-bold text-[#4DE8B3] hover:bg-[#4DE8B3]/25 flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Plus size={15} />
            <span>Receita</span>
          </button>

          <button
            type="button"
            onClick={() => openTxModal("DESPESA")}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#FF85A1]/15 border border-[#FF85A1]/30 text-xs font-bold text-[#FF85A1] hover:bg-[#FF85A1]/25 flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Plus size={15} />
            <span>Despesa</span>
          </button>

          <button
            type="button"
            onClick={openParcelaModal}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#9D4EDD]/15 border border-[#9D4EDD]/35 text-xs font-bold text-[#D6B2FF] hover:bg-[#9D4EDD]/25 flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Layers size={15} />
            <span>Parcelada</span>
          </button>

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
            <RefreshCw
              size={15}
              className={isLoading ? "animate-spin text-[#4DE8B3]" : "text-[#4DE8B3]"}
            />
            <span>Atualizar</span>
          </button>
        </div>
      </header>

      {/* FEEDBACK BANNER DE AÇÕES */}
      {feedbackBanner && (
        <div
          role="status"
          className={`rounded-2xl border px-4 py-3 flex items-center justify-between gap-3 text-xs ${
            feedbackBanner.type === "success"
              ? "bg-[#4DE8B3]/10 border-[#4DE8B3]/30 text-[#4DE8B3]"
              : "bg-rose-500/10 border-rose-500/30 text-rose-400"
          }`}
        >
          <div className="flex items-center gap-2">
            {feedbackBanner.type === "success" ? (
              <CheckCircle2 size={16} className="shrink-0" />
            ) : (
              <AlertCircle size={16} className="shrink-0" />
            )}
            <span className="font-medium">{feedbackBanner.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackBanner(null)}
            aria-label="Fechar aviso"
            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg hover:bg-white/10 cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>
      )}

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
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-widest text-zinc-400 block mb-0.5">
                  MINHAS CONTAS
                </span>
                <div className="text-2xl font-bold text-white tracking-tight">
                  {formatCurrency(dashboard.saldoTotalContas)}
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-xs text-zinc-400">
                  {dashboard.contas.length}{" "}
                  {dashboard.contas.length === 1 ? "conta ativa" : "contas ativas"}
                </span>
                <button
                  type="button"
                  onClick={() => openContaModal()}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#131022] border border-white/10 text-xs font-semibold text-[#4DE8B3] hover:border-[#4DE8B3]/40 flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <Plus size={14} />
                  <span>Nova Conta</span>
                </button>
              </div>
            </div>

            {dashboard.contas.length === 0 ? (
              <div className="rounded-2xl bg-[#131022] border border-white/[0.07] p-6 text-center space-y-3">
                <Landmark size={24} className="mx-auto text-zinc-500" />
                <div>
                  <p className="text-sm font-semibold text-white">
                    Nenhuma conta bancária cadastrada
                  </p>
                  <p className="text-xs text-zinc-400 mt-1">
                    Adicione suas contas bancárias para acompanhar seu saldo disponível em tempo real.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openContaModal()}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#4DE8B3] text-[#090812] text-xs font-bold hover:brightness-110 transition-all cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Plus size={14} />
                  <span>Adicionar primeira conta</span>
                </button>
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
                        className="account-card min-w-[84%] sm:min-w-[300px] md:min-w-0 shrink-0 snap-center rounded-2xl border border-white/[0.07] p-5 sm:p-6 flex flex-col justify-between min-h-[165px] hover:border-white/15 transition-all"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold border border-white/10 shrink-0"
                              style={{
                                backgroundColor: `${accentColor}20`,
                                color: accentColor,
                              }}
                            >
                              {acc.nomeBanco.slice(0, 2).toUpperCase()}
                            </span>
                            <span className="text-sm font-bold text-white tracking-tight truncate">
                              {acc.nomeBanco}
                            </span>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => openContaModal(acc)}
                              aria-label={`Editar conta ${acc.nomeBanco}`}
                              className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                            >
                              <Pencil size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteConta(acc)}
                              aria-label={`Excluir conta ${acc.nomeBanco}`}
                              className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>

                        <div className="mt-4 flex items-end justify-between gap-2">
                          <div>
                            <span className="text-xs text-zinc-400 block mb-1">
                              {formatAccountType(acc.tipo)}
                            </span>
                            <span className="text-2xl font-bold text-white tracking-tight">
                              {formatCurrency(acc.saldoDisponivel)}
                            </span>
                          </div>

                          <span
                            className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full"
                            style={{
                              backgroundColor: `${accentColor}18`,
                              color: accentColor,
                            }}
                          >
                            {acc.tipo}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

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

          {/* SEÇÃO 3: CARTÕES DE CRÉDITO & FATURAS ABERTAS */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Cartões de Crédito */}
            <div className="rounded-2xl bg-[#131022] border border-white/[0.07] p-4 sm:p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-white/[0.06]">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-white">
                    Cartões de Crédito
                  </span>
                  <span className="text-[11px] text-zinc-500 ml-2">
                    ({cartoes.length})
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => openCartaoModal()}
                  className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#9D4EDD]/15 border border-[#9D4EDD]/30 text-xs font-semibold text-[#D6B2FF] hover:bg-[#9D4EDD]/25 flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <Plus size={14} />
                  <span>Novo Cartão</span>
                </button>
              </div>

              {cartoes.length === 0 ? (
                <p className="text-xs text-zinc-400 py-4 text-center">
                  Nenhum cartão de crédito cadastrado. Adicione um cartão para controlar faturas e parcelas.
                </p>
              ) : (
                <div className="divide-y divide-white/[0.06]">
                  {cartoes.map((card) => {
                    const pct =
                      card.limiteTotal > 0
                        ? Math.min(
                            100,
                            Math.round((card.limiteUtilizado / card.limiteTotal) * 100)
                          )
                        : 0;
                    const cor = card.corHex || "#9D4EDD";

                    return (
                      <div key={card.id} className="py-3.5 first:pt-1 last:pb-1 space-y-2.5">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border border-white/10"
                              style={{
                                backgroundColor: `${cor}20`,
                                color: cor,
                              }}
                            >
                              <CreditCard size={16} />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-bold text-white truncate">
                                  {card.nomeCartao}
                                </span>
                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/5 text-zinc-300">
                                  {card.bandeira}
                                </span>
                              </div>
                              <p className="text-[11px] text-zinc-400 mt-0.5">
                                Fecha dia {card.diaFechamento} • Vence dia {card.diaVencimento}
                                {card.contaDebito ? ` • Débito: ${card.contaDebito.nomeBanco}` : ""}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => openCartaoModal(card)}
                              aria-label={`Editar cartão ${card.nomeCartao}`}
                              className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
                            >
                              <Pencil size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteCartao(card)}
                              aria-label={`Excluir cartão ${card.nomeCartao}`}
                              className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>

                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-zinc-400">
                              Usado:{" "}
                              <strong className="text-white">
                                {formatCurrency(card.limiteUtilizado)}
                              </strong>{" "}
                              ({pct}%)
                            </span>
                            <span className="text-zinc-400">
                              Disponível:{" "}
                              <strong className="text-[#4DE8B3]">
                                {formatCurrency(card.limiteDisponivel)}
                              </strong>{" "}
                              / {formatCurrency(card.limiteTotal)}
                            </span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-[#1A162B] border border-white/5 overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-500"
                              style={{ width: `${pct}%`, backgroundColor: cor }}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Faturas Abertas */}
            <div className="rounded-2xl bg-[#131022] border border-white/[0.07] p-4 sm:p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-white/[0.06]">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-white">
                    Faturas Abertas ({MESES_NOMES[dashboard.mes - 1]} / {dashboard.ano})
                  </span>
                  <span className="text-[11px] text-zinc-500">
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
                <p className="text-xs text-zinc-400 py-4 text-center">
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

                    return (
                      <div
                        key={fatura.id}
                        className="py-3.5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: fatura.corHex || "#9D4EDD" }}
                            />
                            <span className="text-xs font-bold text-white truncate">
                              {fatura.nomeCartao}
                            </span>
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#FFD166]/15 text-[#FFD166] font-semibold">
                              {fatura.status}
                            </span>
                          </div>
                          <p className="text-[11px] text-zinc-400">
                            Valor:{" "}
                            <strong className="text-white">
                              {formatCurrency(fatura.valorTotal)}
                            </strong>{" "}
                            ({usedPct}% do limite) • Vence dia {fatura.diaVencimento}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => openFaturaDetalhes(fatura.id)}
                          className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#19152B] border border-white/10 text-xs font-semibold text-[#FFD166] hover:border-[#FFD166]/40 transition-all cursor-pointer shrink-0"
                        >
                          Ver / Pagar Fatura
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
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
                            <span>{formatDateBr(tx.dataTransacao)}</span>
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

      {/* MODAL 1: NOVA TRANSAÇÃO (RECEITA / DESPESA) */}
      {txModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-[#131024] border border-white/10 p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">
                Nova {txTipo === "RECEITA" ? "Receita" : "Despesa"}
              </h3>
              <button
                type="button"
                onClick={() => setTxModalOpen(false)}
                aria-label="Fechar modal"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {txError && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-400">
                <p className="font-semibold">{txError}</p>
                {Object.entries(txFieldErrors).map(([k, v]) => (
                  <p key={k} className="mt-0.5">
                    • {k}: {v}
                  </p>
                ))}
              </div>
            )}

            <form onSubmit={handleSaveTx} className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleTxTipoChange("RECEITA")}
                  className={`min-h-[44px] rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    txTipo === "RECEITA"
                      ? "bg-[#4DE8B3]/20 border-[#4DE8B3] text-[#4DE8B3]"
                      : "bg-[#19152B] border-white/10 text-zinc-400"
                  }`}
                >
                  Receita
                </button>
                <button
                  type="button"
                  onClick={() => handleTxTipoChange("DESPESA")}
                  className={`min-h-[44px] rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    txTipo === "DESPESA"
                      ? "bg-[#FF85A1]/20 border-[#FF85A1] text-[#FF85A1]"
                      : "bg-[#19152B] border-white/10 text-zinc-400"
                  }`}
                >
                  Despesa
                </button>
              </div>

              {txTipo === "DESPESA" && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 block">
                    Forma de Pagamento (Origem exclusiva)
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setTxOrigem("CONTA")}
                      className={`min-h-[44px] rounded-xl text-xs font-semibold border cursor-pointer ${
                        txOrigem === "CONTA"
                          ? "bg-[#4DE8B3]/15 border-[#4DE8B3] text-white"
                          : "bg-[#19152B] border-white/10 text-zinc-400"
                      }`}
                    >
                      Conta Bancária
                    </button>
                    <button
                      type="button"
                      onClick={() => setTxOrigem("CARTAO")}
                      className={`min-h-[44px] rounded-xl text-xs font-semibold border cursor-pointer ${
                        txOrigem === "CARTAO"
                          ? "bg-[#9D4EDD]/20 border-[#9D4EDD] text-white"
                          : "bg-[#19152B] border-white/10 text-zinc-400"
                      }`}
                    >
                      Cartão de Crédito
                    </button>
                  </div>
                </div>
              )}

              {txOrigem === "CONTA" || txTipo === "RECEITA" ? (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 block">
                    Conta Bancária
                  </label>
                  <select
                    value={txContaId}
                    onChange={(e) => setTxContaId(e.target.value)}
                    required
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white focus:outline-none focus:border-[#4DE8B3]"
                  >
                    <option value="">Selecione uma conta...</option>
                    {(dashboard?.contas || []).map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nomeBanco} ({formatCurrency(c.saldoDisponivel)})
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 block">
                    Cartão de Crédito
                  </label>
                  <select
                    value={txCartaoId}
                    onChange={(e) => setTxCartaoId(e.target.value)}
                    required
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white focus:outline-none focus:border-[#9D4EDD]"
                  >
                    <option value="">Selecione um cartão...</option>
                    {cartoes.map((card) => (
                      <option key={card.id} value={card.id}>
                        {card.nomeCartao} (Disponível:{" "}
                        {formatCurrency(card.limiteDisponivel)})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 block">
                    Categoria
                  </label>
                  <select
                    value={txCategoriaId}
                    onChange={(e) => setTxCategoriaId(e.target.value)}
                    required
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white focus:outline-none focus:border-[#4DE8B3]"
                  >
                    <option value="">Selecione...</option>
                    {categoriasParaTx.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.nome}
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
                    value={txValor}
                    onChange={(e) => setTxValor(e.target.value)}
                    placeholder="0,00"
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white focus:outline-none focus:border-[#4DE8B3]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300 block">
                  Descrição
                </label>
                <input
                  type="text"
                  required
                  maxLength={150}
                  value={txDescricao}
                  onChange={(e) => setTxDescricao(e.target.value)}
                  placeholder="Ex.: Bolsa PIBIC, Almoço campus, Mercado..."
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white focus:outline-none focus:border-[#4DE8B3]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 block">
                    Data
                  </label>
                  <input
                    type="date"
                    required
                    value={txData}
                    onChange={(e) => setTxData(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white focus:outline-none focus:border-[#4DE8B3]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 block">
                    Status
                  </label>
                  <select
                    value={txStatus}
                    onChange={(e) => setTxStatus(e.target.value as StatusTransacao)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white focus:outline-none focus:border-[#4DE8B3]"
                  >
                    <option value="PAGO">PAGO</option>
                    <option value="PENDENTE">PENDENTE</option>
                    <option value="ESTIMADO">ESTIMADO</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setTxModalOpen(false)}
                  className="min-h-[44px] px-4 rounded-xl bg-white/5 text-xs font-semibold text-zinc-300 hover:text-white cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={txSaving}
                  className="min-h-[44px] px-5 rounded-xl bg-[#4DE8B3] text-[#090812] text-xs font-bold hover:brightness-110 disabled:opacity-60 cursor-pointer"
                >
                  {txSaving ? "Salvando..." : "Salvar Transação"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: NOVA COMPRA PARCELADA */}
      {parcelaModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-[#131024] border border-white/10 p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">
                Nova Compra Parcelada
              </h3>
              <button
                type="button"
                onClick={() => setParcelaModalOpen(false)}
                aria-label="Fechar modal"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {parcelaError && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-400">
                <p className="font-semibold">{parcelaError}</p>
                {Object.entries(parcelaFieldErrors).map(([k, v]) => (
                  <p key={k} className="mt-0.5">
                    • {k}: {v}
                  </p>
                ))}
              </div>
            )}

            <form onSubmit={handleSaveParcela} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300 block">
                  Cartão de Crédito
                </label>
                <select
                  value={parcelaCartaoId}
                  onChange={(e) => setParcelaCartaoId(e.target.value)}
                  required
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white focus:outline-none focus:border-[#9D4EDD]"
                >
                  <option value="">Selecione um cartão...</option>
                  {cartoes.map((card) => (
                    <option key={card.id} value={card.id}>
                      {card.nomeCartao} (Disponível:{" "}
                      {formatCurrency(card.limiteDisponivel)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300 block">
                  Categoria de Despesa
                </label>
                <select
                  value={parcelaCategoriaId}
                  onChange={(e) => setParcelaCategoriaId(e.target.value)}
                  required
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white focus:outline-none focus:border-[#9D4EDD]"
                >
                  <option value="">Selecione...</option>
                  {categoriasDespesa.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.nome}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300 block">
                  Descrição da Compra
                </label>
                <input
                  type="text"
                  required
                  maxLength={150}
                  value={parcelaDescricao}
                  onChange={(e) => setParcelaDescricao(e.target.value)}
                  placeholder="Ex.: Notebook Dell, Livros técnicos..."
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white focus:outline-none focus:border-[#9D4EDD]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 block">
                    Valor Total (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={parcelaValorTotal}
                    onChange={(e) => setParcelaValorTotal(e.target.value)}
                    placeholder="0,00"
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white focus:outline-none focus:border-[#9D4EDD]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 block">
                    Parcelas (mín. 2)
                  </label>
                  <input
                    type="number"
                    min={2}
                    max={48}
                    required
                    value={parcelaTotalParcelas}
                    onChange={(e) => setParcelaTotalParcelas(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white focus:outline-none focus:border-[#9D4EDD]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 block">
                    Data da Compra
                  </label>
                  <input
                    type="date"
                    required
                    value={parcelaDataCompra}
                    onChange={(e) => setParcelaDataCompra(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white focus:outline-none focus:border-[#9D4EDD]"
                  />
                </div>
              </div>

              {parcelaPreviewValor !== null && (
                <div className="rounded-xl bg-[#9D4EDD]/10 border border-[#9D4EDD]/30 px-4 py-3 text-xs text-[#D6B2FF]">
                  Serão geradas <strong>{parcelaTotalParcelas}x</strong> de aproximadamente{" "}
                  <strong>{formatCurrency(parcelaPreviewValor)}</strong> nas faturas mensais.
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setParcelaModalOpen(false)}
                  className="min-h-[44px] px-4 rounded-xl bg-white/5 text-xs font-semibold text-zinc-300 hover:text-white cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={parcelaSaving}
                  className="min-h-[44px] px-5 rounded-xl bg-[#9D4EDD] text-white text-xs font-bold hover:brightness-110 disabled:opacity-60 cursor-pointer"
                >
                  {parcelaSaving ? "Lançando..." : "Confirmar Parcelamento"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: CONTA BANCÁRIA (CRIAR / EDITAR) */}
      {contaModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#131024] border border-white/10 p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">
                {editingConta ? "Editar Conta Bancária" : "Nova Conta Bancária"}
              </h3>
              <button
                type="button"
                onClick={() => setContaModalOpen(false)}
                aria-label="Fechar modal"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {contaError && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-400">
                <p className="font-semibold">{contaError}</p>
                {Object.entries(contaFieldErrors).map(([k, v]) => (
                  <p key={k} className="mt-0.5">
                    • {k}: {v}
                  </p>
                ))}
              </div>
            )}

            <form onSubmit={handleSaveConta} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300 block">
                  Nome do Banco / Instituição
                </label>
                <input
                  type="text"
                  required
                  maxLength={50}
                  value={contaNomeBanco}
                  onChange={(e) => setContaNomeBanco(e.target.value)}
                  placeholder="Ex.: Nubank, Banco do Brasil, Inter..."
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white focus:outline-none focus:border-[#4DE8B3]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 block">
                    Tipo de Conta
                  </label>
                  <select
                    value={contaTipo}
                    onChange={(e) => setContaTipo(e.target.value as TipoConta)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white focus:outline-none focus:border-[#4DE8B3]"
                  >
                    <option value="CORRENTE">CORRENTE</option>
                    <option value="POUPANCA">POUPANCA</option>
                    <option value="UNIVERSITARIA">UNIVERSITARIA</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 block">
                    Saldo Disponível (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={contaSaldo}
                    onChange={(e) => setContaSaldo(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white focus:outline-none focus:border-[#4DE8B3]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300 block">
                  Cor de Destaque
                </label>
                <div className="flex items-center gap-2">
                  {CONTA_CORES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setContaCor(hex)}
                      aria-label={`Selecionar cor ${hex}`}
                      className={`w-9 h-9 rounded-full border-2 cursor-pointer transition-transform ${
                        contaCor === hex ? "border-white scale-110" : "border-transparent"
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setContaModalOpen(false)}
                  className="min-h-[44px] px-4 rounded-xl bg-white/5 text-xs font-semibold text-zinc-300 hover:text-white cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={contaSaving}
                  className="min-h-[44px] px-5 rounded-xl bg-[#4DE8B3] text-[#090812] text-xs font-bold hover:brightness-110 disabled:opacity-60 cursor-pointer"
                >
                  {contaSaving ? "Salvando..." : "Salvar Conta"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: CARTÃO DE CRÉDITO (CRIAR / EDITAR) */}
      {cartaoModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-[#131024] border border-white/10 p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">
                {editingCartao ? "Editar Cartão de Crédito" : "Novo Cartão de Crédito"}
              </h3>
              <button
                type="button"
                onClick={() => setCartaoModalOpen(false)}
                aria-label="Fechar modal"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {cartaoError && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-400">
                <p className="font-semibold">{cartaoError}</p>
                {Object.entries(cartaoFieldErrors).map(([k, v]) => (
                  <p key={k} className="mt-0.5">
                    • {k}: {v}
                  </p>
                ))}
              </div>
            )}

            <form onSubmit={handleSaveCartao} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 block">
                    Nome / Apelido do Cartão
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={60}
                    value={cartaoNome}
                    onChange={(e) => setCartaoNome(e.target.value)}
                    placeholder="Ex.: Nubank Roxinho"
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white focus:outline-none focus:border-[#9D4EDD]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 block">
                    Bandeira
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={30}
                    value={cartaoBandeira}
                    onChange={(e) => setCartaoBandeira(e.target.value)}
                    placeholder="Mastercard, Visa, Elo..."
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white focus:outline-none focus:border-[#9D4EDD]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 block">
                    Limite Total (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={cartaoLimite}
                    onChange={(e) => setCartaoLimite(e.target.value)}
                    placeholder="1500.00"
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white focus:outline-none focus:border-[#9D4EDD]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 block">
                    Dia Fechamento
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={31}
                    required
                    value={cartaoFechamento}
                    onChange={(e) => setCartaoFechamento(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white focus:outline-none focus:border-[#9D4EDD]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 block">
                    Dia Vencimento
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={31}
                    required
                    value={cartaoVencimento}
                    onChange={(e) => setCartaoVencimento(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white focus:outline-none focus:border-[#9D4EDD]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300 block">
                  Conta para Débito Automático (opcional)
                </label>
                <select
                  value={cartaoContaDebitoId}
                  onChange={(e) => setCartaoContaDebitoId(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white focus:outline-none focus:border-[#9D4EDD]"
                >
                  <option value="">Sem conta vinculada</option>
                  {(dashboard?.contas || []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nomeBanco} ({formatCurrency(c.saldoDisponivel)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300 block">
                  Cor do Cartão
                </label>
                <div className="flex items-center gap-2">
                  {CARTAO_CORES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setCartaoCor(hex)}
                      aria-label={`Selecionar cor ${hex}`}
                      className={`w-9 h-9 rounded-full border-2 cursor-pointer transition-transform ${
                        cartaoCor === hex ? "border-white scale-110" : "border-transparent"
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCartaoModalOpen(false)}
                  className="min-h-[44px] px-4 rounded-xl bg-white/5 text-xs font-semibold text-zinc-300 hover:text-white cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={cartaoSaving}
                  className="min-h-[44px] px-5 rounded-xl bg-[#9D4EDD] text-white text-xs font-bold hover:brightness-110 disabled:opacity-60 cursor-pointer"
                >
                  {cartaoSaving ? "Salvando..." : "Salvar Cartão"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 5: DETALHES E PAGAMENTO DE FATURA */}
      {faturaModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-[#131024] border border-white/10 p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-white">
                  {faturaDetalhe
                    ? `Fatura ${faturaDetalhe.nomeCartao} — ${
                        MESES_NOMES[faturaDetalhe.mes - 1]
                      }/${faturaDetalhe.ano}`
                    : "Detalhes da Fatura"}
                </h3>
                {faturaDetalhe && (
                  <p className="text-xs text-zinc-400 mt-0.5">
                    {faturaDetalhe.bandeira} • Status: {faturaDetalhe.status} • Vence dia{" "}
                    {faturaDetalhe.diaVencimento}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setFaturaModalOpen(false)}
                aria-label="Fechar modal"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {faturaLoading && (
              <div className="py-10 text-center text-xs text-zinc-400">
                Carregando transações da fatura...
              </div>
            )}

            {faturaError && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-400">
                {faturaError}
              </div>
            )}

            {!faturaLoading && faturaDetalhe && (
              <>
                <div className="rounded-xl bg-[#19152B] border border-white/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <span className="text-[11px] uppercase tracking-wider text-zinc-400 block">
                      Total da Fatura
                    </span>
                    <span className="text-2xl font-bold text-[#FFD166]">
                      {formatCurrency(faturaDetalhe.valorTotal)}
                    </span>
                  </div>

                  {faturaDetalhe.status !== "PAGA" ? (
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                      <select
                        value={faturaPagarContaId}
                        onChange={(e) => setFaturaPagarContaId(e.target.value)}
                        aria-label="Conta para pagamento da fatura"
                        className="min-h-[44px] px-3 rounded-xl bg-[#131022] border border-white/10 text-xs text-white focus:outline-none focus:border-[#4DE8B3]"
                      >
                        <option value="">Sem débito em conta</option>
                        {(dashboard?.contas || []).map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.nomeBanco} ({formatCurrency(c.saldoDisponivel)})
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={handlePagarFatura}
                        disabled={faturaPaying}
                        className="min-h-[44px] px-4 rounded-xl bg-[#4DE8B3] text-[#090812] text-xs font-bold hover:brightness-110 disabled:opacity-60 cursor-pointer shrink-0"
                      >
                        {faturaPaying ? "Processando..." : "Pagar Fatura"}
                      </button>
                    </div>
                  ) : (
                    <span className="px-3 py-1.5 rounded-full bg-[#4DE8B3]/15 text-[#4DE8B3] text-xs font-bold">
                      Fatura Paga
                    </span>
                  )}
                </div>

                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                    Lançamentos na Fatura ({faturaDetalhe.transacoes.length})
                  </h4>

                  {faturaDetalhe.transacoes.length === 0 ? (
                    <p className="text-xs text-zinc-400 py-4 text-center">
                      Nenhuma compra lançada nesta fatura.
                    </p>
                  ) : (
                    <div className="divide-y divide-white/[0.06] rounded-xl bg-[#19152B] border border-white/5 px-4">
                      {faturaDetalhe.transacoes.map((item) => (
                        <div
                          key={item.id}
                          className="py-3 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-semibold text-white truncate">
                                {item.descricao}
                              </span>
                              {item.numeroParcela && item.totalParcelas && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-zinc-300">
                                  {item.numeroParcela}/{item.totalParcelas}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-zinc-400">
                              {item.categoriaNome} • {formatDateBr(item.dataTransacao)}
                            </p>
                          </div>
                          <span className="text-xs font-bold text-white shrink-0">
                            {formatCurrency(item.valor)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
