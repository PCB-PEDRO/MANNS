"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CreditCard,
  Filter,
  Landmark,
  Layers,
  PauseCircle,
  Pencil,
  PieChart,
  PlayCircle,
  Plus,
  Receipt,
  RefreshCw,
  Repeat,
  Search,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import {
  MESES_NOMES,
  cartoesApi,
  categoriasApi,
  comprasParceladasApi,
  contasApi,
  extractErrorInfo,
  faturasApi,
  formatCurrency,
  formatDateBr,
  orcamentosApi,
  todayIsoDate,
  transacoesApi,
  transacoesFixasApi,
} from "@/lib/services";
import type {
  CartaoCreditoResponse,
  CategoriaResponse,
  CompraParceladaResponse,
  ContaResponse,
  FaturaDetalheResponse,
  FaturaResumoDto,
  OrcamentoResponse,
  StatusTransacao,
  TipoCategoria,
  TipoConta,
  TransacaoFixaResponse,
  TransacaoResponse,
} from "@/types/api";

type PlanningTab =
  | "transacoes"
  | "fixas"
  | "orcamentos"
  | "cartoes"
  | "contas-categorias";

const CORES_PALETA = [
  "#D6B2FF",
  "#4DE8B3",
  "#00E5FF",
  "#FFD166",
  "#FF85A1",
  "#9D4EDD",
];

export default function PlanejamentoPage() {
  const now = new Date();
  const [mes, setMes] = useState<number>(now.getMonth() + 1);
  const [ano, setAno] = useState<number>(now.getFullYear());
  const [activeTab, setActiveTab] = useState<PlanningTab>("transacoes");

  // Dados reais da API
  const [contas, setContas] = useState<ContaResponse[]>([]);
  const [categorias, setCategorias] = useState<CategoriaResponse[]>([]);
  const [cartoes, setCartoes] = useState<CartaoCreditoResponse[]>([]);
  const [transacoes, setTransacoes] = useState<TransacaoResponse[]>([]);
  const [fixas, setFixas] = useState<TransacaoFixaResponse[]>([]);
  const [orcamentos, setOrcamentos] = useState<OrcamentoResponse[]>([]);
  const [faturas, setFaturas] = useState<FaturaResumoDto[]>([]);
  const [parcelamentos, setParcelamentos] = useState<CompraParceladaResponse[]>([]);

  // Filtros de Transações e Faturas
  const [filtroTipo, setFiltroTipo] = useState<string>("");
  const [filtroContaId, setFiltroContaId] = useState<string>("");
  const [filtroCartaoId, setFiltroCartaoId] = useState<string>("");
  const [filtroCategoriaId, setFiltroCategoriaId] = useState<string>("");
  const [buscaTexto, setBuscaTexto] = useState<string>("");
  const [filtroFaturaCartaoId, setFiltroFaturaCartaoId] = useState<string>("");
  const [filtroFaturaStatus, setFiltroFaturaStatus] = useState<string>("");
  const [filtroCatTipo, setFiltroCatTipo] = useState<string>("");

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  // Expansão de parcelas na aba Cartões
  const [expandedParcelaId, setExpandedParcelaId] = useState<string | null>(null);

  // Modal Transação (Criar / Editar)
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<TransacaoResponse | null>(null);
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

  // Modal Transação Fixa (Criar / Editar)
  const [fixaModalOpen, setFixaModalOpen] = useState(false);
  const [editingFixa, setEditingFixa] = useState<TransacaoFixaResponse | null>(null);
  const [fixaTipo, setFixaTipo] = useState<TipoCategoria>("DESPESA");
  const [fixaCategoriaId, setFixaCategoriaId] = useState("");
  const [fixaDescricao, setFixaDescricao] = useState("");
  const [fixaValor, setFixaValor] = useState("");
  const [fixaDia, setFixaDia] = useState("10");
  const [fixaAtiva, setFixaAtiva] = useState(true);
  const [fixaError, setFixaError] = useState<string | null>(null);
  const [fixaFieldErrors, setFixaFieldErrors] = useState<Record<string, string>>({});
  const [fixaSaving, setFixaSaving] = useState(false);

  // Modal Orçamento (Criar / Editar)
  const [orcModalOpen, setOrcModalOpen] = useState(false);
  const [editingOrc, setEditingOrc] = useState<OrcamentoResponse | null>(null);
  const [orcCategoriaId, setOrcCategoriaId] = useState("");
  const [orcLimite, setOrcLimite] = useState("");
  const [orcError, setOrcError] = useState<string | null>(null);
  const [orcFieldErrors, setOrcFieldErrors] = useState<Record<string, string>>({});
  const [orcSaving, setOrcSaving] = useState(false);

  // Modal Cartão (Criar / Editar)
  const [cartaoModalOpen, setCartaoModalOpen] = useState(false);
  const [editingCartao, setEditingCartao] = useState<CartaoCreditoResponse | null>(null);
  const [cartaoNome, setCartaoNome] = useState("");
  const [cartaoBandeira, setCartaoBandeira] = useState("Mastercard");
  const [cartaoLimite, setCartaoLimite] = useState("");
  const [cartaoFechamento, setCartaoFechamento] = useState("5");
  const [cartaoVencimento, setCartaoVencimento] = useState("15");
  const [cartaoContaDebitoId, setCartaoContaDebitoId] = useState("");
  const [cartaoCor, setCartaoCor] = useState(CORES_PALETA[5]);
  const [cartaoError, setCartaoError] = useState<string | null>(null);
  const [cartaoFieldErrors, setCartaoFieldErrors] = useState<Record<string, string>>({});
  const [cartaoSaving, setCartaoSaving] = useState(false);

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

  // Modal Detalhe & Pagar Fatura
  const [faturaModalOpen, setFaturaModalOpen] = useState(false);
  const [faturaDetalhe, setFaturaDetalhe] = useState<FaturaDetalheResponse | null>(null);
  const [faturaLoading, setFaturaLoading] = useState(false);
  const [faturaPagarContaId, setFaturaPagarContaId] = useState("");
  const [faturaPaying, setFaturaPaying] = useState(false);
  const [faturaError, setFaturaError] = useState<string | null>(null);

  // Modal Conta Bancária (Criar / Editar)
  const [contaModalOpen, setContaModalOpen] = useState(false);
  const [editingConta, setEditingConta] = useState<ContaResponse | null>(null);
  const [contaNomeBanco, setContaNomeBanco] = useState("");
  const [contaTipo, setContaTipo] = useState<TipoConta>("CORRENTE");
  const [contaSaldo, setContaSaldo] = useState("0");
  const [contaCor, setContaCor] = useState(CORES_PALETA[1]);
  const [contaError, setContaError] = useState<string | null>(null);
  const [contaFieldErrors, setContaFieldErrors] = useState<Record<string, string>>({});
  const [contaSaving, setContaSaving] = useState(false);

  // Modal Categoria (Criar / Editar)
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<CategoriaResponse | null>(null);
  const [catNome, setCatNome] = useState("");
  const [catTipo, setCatTipo] = useState<TipoCategoria>("DESPESA");
  const [catCor, setCatCor] = useState(CORES_PALETA[0]);
  const [catError, setCatError] = useState<string | null>(null);
  const [catFieldErrors, setCatFieldErrors] = useState<Record<string, string>>({});
  const [catSaving, setCatSaving] = useState(false);

  const triggerReload = () => {
    setIsLoading(true);
    setLoadError(null);
    setRefreshTick((prev) => prev + 1);
  };

  useEffect(() => {
    let active = true;

    Promise.all([
      contasApi.listar(),
      categoriasApi.listar(),
      cartoesApi.listar(),
      transacoesApi.listar({
        mes,
        ano,
        tipo: filtroTipo || undefined,
        contaId: filtroContaId || undefined,
        cartaoCreditoId: filtroCartaoId || undefined,
        categoriaId: filtroCategoriaId || undefined,
      }),
      transacoesFixasApi.listar(),
      orcamentosApi.listar(mes, ano),
      faturasApi.listar({
        mes,
        ano,
        cartaoCreditoId: filtroFaturaCartaoId || undefined,
        status: filtroFaturaStatus || undefined,
      }),
      comprasParceladasApi.listar(),
    ])
      .then(
        ([
          contasRes,
          categoriasRes,
          cartoesRes,
          transacoesRes,
          fixasRes,
          orcamentosRes,
          faturasRes,
          parcelamentosRes,
        ]) => {
          if (!active) return;
          setContas(contasRes);
          setCategorias(categoriasRes);
          setCartoes(cartoesRes);
          setTransacoes(transacoesRes);
          setFixas(fixasRes);
          setOrcamentos(orcamentosRes);
          setFaturas(faturasRes);
          setParcelamentos(parcelamentosRes);
          setLoadError(null);
        }
      )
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
  }, [
    mes,
    ano,
    filtroTipo,
    filtroContaId,
    filtroCartaoId,
    filtroCategoriaId,
    filtroFaturaCartaoId,
    filtroFaturaStatus,
    refreshTick,
  ]);

  const handlePreviousMonth = () => {
    setIsLoading(true);
    setLoadError(null);
    if (mes === 1) {
      setMes(12);
      setAno((prev) => prev - 1);
    } else {
      setMes((prev) => prev - 1);
    }
  };

  const handleNextMonth = () => {
    setIsLoading(true);
    setLoadError(null);
    if (mes === 12) {
      setMes(1);
      setAno((prev) => prev + 1);
    } else {
      setMes((prev) => prev + 1);
    }
  };

  // --- Handlers Transações ---
  const openTxModal = (tx?: TransacaoResponse) => {
    setTxError(null);
    setTxFieldErrors({});
    if (tx) {
      setEditingTx(tx);
      const t = (tx.tipo as TipoCategoria) || "DESPESA";
      setTxTipo(t);
      setTxOrigem(tx.cartaoCreditoId ? "CARTAO" : "CONTA");
      setTxContaId(tx.contaId ?? contas[0]?.id ?? "");
      setTxCartaoId(tx.cartaoCreditoId ?? cartoes[0]?.id ?? "");
      setTxCategoriaId(tx.categoriaId);
      setTxDescricao(tx.descricao);
      setTxValor(String(tx.valor));
      setTxData(tx.dataTransacao.slice(0, 10));
      setTxStatus((tx.status as StatusTransacao) || "PAGO");
    } else {
      setEditingTx(null);
      setTxTipo("DESPESA");
      setTxOrigem("CONTA");
      setTxContaId(contas[0]?.id ?? "");
      setTxCartaoId(cartoes[0]?.id ?? "");
      const catsDesp = categorias.filter((c) => c.tipo === "DESPESA");
      setTxCategoriaId(catsDesp[0]?.id ?? "");
      setTxDescricao("");
      setTxValor("");
      setTxData(todayIsoDate());
      setTxStatus("PAGO");
    }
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

    const useCartao = txTipo === "DESPESA" && txOrigem === "CARTAO";
    if (!useCartao && !txContaId) {
      setTxError("Selecione uma conta bancária.");
      return;
    }
    if (useCartao && !txCartaoId) {
      setTxError("Selecione um cartão de crédito.");
      return;
    }

    setTxSaving(true);
    try {
      const payload = {
        tipo: txTipo,
        contaId: useCartao ? null : txContaId,
        cartaoCreditoId: useCartao ? txCartaoId : null,
        categoriaId: txCategoriaId,
        descricao: txDescricao.trim(),
        valor: valorNum,
        dataTransacao: txData,
        status: txStatus,
      };
      if (editingTx) {
        await transacoesApi.atualizar(editingTx.id, payload);
        setBanner({ type: "success", text: "Transação atualizada." });
      } else {
        await transacoesApi.criar(payload);
        setBanner({ type: "success", text: "Transação criada com sucesso." });
      }
      setTxModalOpen(false);
      triggerReload();
    } catch (err) {
      const info = extractErrorInfo(err);
      setTxError(info.message);
      setTxFieldErrors(info.fieldErrors);
    } finally {
      setTxSaving(false);
    }
  };

  const handleDeleteTx = async (tx: TransacaoResponse) => {
    setBanner(null);
    try {
      await transacoesApi.excluir(tx.id);
      setBanner({ type: "success", text: `Transação "${tx.descricao}" removida.` });
      triggerReload();
    } catch (err) {
      const info = extractErrorInfo(err);
      setBanner({ type: "error", text: info.message });
    }
  };

  // --- Handlers Fixas ---
  const openFixaModal = (item?: TransacaoFixaResponse) => {
    setFixaError(null);
    setFixaFieldErrors({});
    if (item) {
      setEditingFixa(item);
      setFixaTipo((item.tipo as TipoCategoria) || "DESPESA");
      setFixaCategoriaId(item.categoriaId);
      setFixaDescricao(item.descricao);
      setFixaValor(String(item.valorMensal));
      setFixaDia(String(item.diaVencimento));
      setFixaAtiva(item.ativa);
    } else {
      setEditingFixa(null);
      setFixaTipo("DESPESA");
      const catsDesp = categorias.filter((c) => c.tipo === "DESPESA");
      setFixaCategoriaId(catsDesp[0]?.id ?? "");
      setFixaDescricao("");
      setFixaValor("");
      setFixaDia("10");
      setFixaAtiva(true);
    }
    setFixaModalOpen(true);
  };

  const handleSaveFixa = async (e: React.FormEvent) => {
    e.preventDefault();
    setFixaError(null);
    setFixaFieldErrors({});
    const valorNum = Number(fixaValor.replace(",", "."));
    const diaNum = Number(fixaDia);
    if (!Number.isFinite(valorNum) || valorNum <= 0) {
      setFixaError("Informe um valor mensal maior que zero.");
      return;
    }

    setFixaSaving(true);
    try {
      const payload = {
        categoriaId: fixaCategoriaId,
        tipo: fixaTipo,
        descricao: fixaDescricao.trim(),
        valorMensal: valorNum,
        diaVencimento: diaNum,
        ativa: fixaAtiva,
      };
      if (editingFixa) {
        await transacoesFixasApi.atualizar(editingFixa.id, payload);
        setBanner({ type: "success", text: "Transação fixa atualizada." });
      } else {
        await transacoesFixasApi.criar(payload);
        setBanner({ type: "success", text: "Transação fixa criada." });
      }
      setFixaModalOpen(false);
      triggerReload();
    } catch (err) {
      const info = extractErrorInfo(err);
      setFixaError(info.message);
      setFixaFieldErrors(info.fieldErrors);
    } finally {
      setFixaSaving(false);
    }
  };

  const handleToggleFixaStatus = async (item: TransacaoFixaResponse) => {
    setBanner(null);
    try {
      await transacoesFixasApi.alterarStatus(item.id, !item.ativa);
      setBanner({
        type: "success",
        text: `"${item.descricao}" ${!item.ativa ? "ativada" : "pausada"}.`,
      });
      triggerReload();
    } catch (err) {
      const info = extractErrorInfo(err);
      setBanner({ type: "error", text: info.message });
    }
  };

  const handleDeleteFixa = async (item: TransacaoFixaResponse) => {
    setBanner(null);
    try {
      await transacoesFixasApi.excluir(item.id);
      setBanner({ type: "success", text: `Transação fixa "${item.descricao}" excluída.` });
      triggerReload();
    } catch (err) {
      const info = extractErrorInfo(err);
      setBanner({ type: "error", text: info.message });
    }
  };

  // --- Handlers Orçamentos ---
  const openOrcModal = (orc?: OrcamentoResponse) => {
    setOrcError(null);
    setOrcFieldErrors({});
    if (orc) {
      setEditingOrc(orc);
      setOrcCategoriaId(orc.categoriaId);
      setOrcLimite(String(orc.limiteMensal));
    } else {
      setEditingOrc(null);
      const catsDesp = categorias.filter((c) => c.tipo === "DESPESA");
      setOrcCategoriaId(catsDesp[0]?.id ?? "");
      setOrcLimite("");
    }
    setOrcModalOpen(true);
  };

  const handleSaveOrc = async (e: React.FormEvent) => {
    e.preventDefault();
    setOrcError(null);
    setOrcFieldErrors({});
    const limiteNum = Number(orcLimite.replace(",", "."));
    if (!Number.isFinite(limiteNum) || limiteNum <= 0) {
      setOrcError("Informe um limite mensal maior que zero.");
      return;
    }

    setOrcSaving(true);
    try {
      const payload = {
        categoriaId: orcCategoriaId,
        mes,
        ano,
        limiteMensal: limiteNum,
      };
      if (editingOrc) {
        await orcamentosApi.atualizar(editingOrc.id, payload);
        setBanner({ type: "success", text: "Orçamento atualizado." });
      } else {
        await orcamentosApi.criar(payload);
        setBanner({ type: "success", text: "Orçamento cadastrado para a competência." });
      }
      setOrcModalOpen(false);
      triggerReload();
    } catch (err) {
      const info = extractErrorInfo(err);
      setOrcError(info.message);
      setOrcFieldErrors(info.fieldErrors);
    } finally {
      setOrcSaving(false);
    }
  };

  const handleDeleteOrc = async (orc: OrcamentoResponse) => {
    setBanner(null);
    try {
      await orcamentosApi.excluir(orc.id);
      setBanner({
        type: "success",
        text: `Orçamento de "${orc.categoriaNome}" removido.`,
      });
      triggerReload();
    } catch (err) {
      const info = extractErrorInfo(err);
      setBanner({ type: "error", text: info.message });
    }
  };

  // --- Handlers Cartões, Faturas e Parcelamentos ---
  const openCartaoModal = (card?: CartaoCreditoResponse) => {
    setCartaoError(null);
    setCartaoFieldErrors({});
    if (card) {
      setEditingCartao(card);
      setCartaoNome(card.nomeCartao);
      setCartaoBandeira(card.bandeira);
      setCartaoLimite(String(card.limiteTotal));
      setCartaoFechamento(String(card.diaFechamento));
      setCartaoVencimento(String(card.diaVencimento));
      setCartaoContaDebitoId(card.contaDebito?.id ?? "");
      setCartaoCor(card.corHex || CORES_PALETA[5]);
    } else {
      setEditingCartao(null);
      setCartaoNome("");
      setCartaoBandeira("Mastercard");
      setCartaoLimite("");
      setCartaoFechamento("5");
      setCartaoVencimento("15");
      setCartaoContaDebitoId(contas[0]?.id ?? "");
      setCartaoCor(CORES_PALETA[5]);
    }
    setCartaoModalOpen(true);
  };

  const handleSaveCartao = async (e: React.FormEvent) => {
    e.preventDefault();
    setCartaoError(null);
    setCartaoFieldErrors({});
    const limiteNum = Number(cartaoLimite.replace(",", "."));
    if (!Number.isFinite(limiteNum) || limiteNum <= 0) {
      setCartaoError("Informe um limite maior que zero.");
      return;
    }

    setCartaoSaving(true);
    try {
      const payload = {
        nomeCartao: cartaoNome.trim(),
        bandeira: cartaoBandeira.trim(),
        limiteTotal: limiteNum,
        diaFechamento: Number(cartaoFechamento),
        diaVencimento: Number(cartaoVencimento),
        contaDebitoId: cartaoContaDebitoId || null,
        corHex: cartaoCor,
      };
      if (editingCartao) {
        await cartoesApi.atualizar(editingCartao.id, payload);
        setBanner({ type: "success", text: "Cartão atualizado." });
      } else {
        await cartoesApi.criar(payload);
        setBanner({ type: "success", text: "Cartão cadastrado." });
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

  const handleDeleteCartao = async (card: CartaoCreditoResponse) => {
    setBanner(null);
    try {
      await cartoesApi.excluir(card.id);
      setBanner({ type: "success", text: `Cartão "${card.nomeCartao}" excluído.` });
      triggerReload();
    } catch (err) {
      const info = extractErrorInfo(err);
      setBanner({ type: "error", text: info.message });
    }
  };

  const openParcelaModal = () => {
    const catsDesp = categorias.filter((c) => c.tipo === "DESPESA");
    setParcelaCartaoId(cartoes[0]?.id ?? "");
    setParcelaCategoriaId(catsDesp[0]?.id ?? "");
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
    const qtdNum = Number(parcelaTotalParcelas);

    if (!Number.isFinite(valorNum) || valorNum <= 0) {
      setParcelaError("Informe um valor total maior que zero.");
      return;
    }
    if (!Number.isInteger(qtdNum) || qtdNum < 2) {
      setParcelaError("Uma compra parcelada precisa de pelo menos 2 parcelas.");
      return;
    }

    setParcelaSaving(true);
    try {
      await comprasParceladasApi.criar({
        cartaoCreditoId: parcelaCartaoId,
        categoriaId: parcelaCategoriaId,
        descricao: parcelaDescricao.trim(),
        valorTotal: valorNum,
        totalParcelas: qtdNum,
        dataCompra: parcelaDataCompra,
      });
      setParcelaModalOpen(false);
      setBanner({
        type: "success",
        text: `Compra parcelada em ${qtdNum}x registrada.`,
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

  const openFaturaDetalhes = async (faturaId: string) => {
    setFaturaModalOpen(true);
    setFaturaDetalhe(null);
    setFaturaError(null);
    setFaturaLoading(true);
    setFaturaPagarContaId(contas[0]?.id ?? "");
    try {
      const res = await faturasApi.buscarDetalhes(faturaId);
      setFaturaDetalhe(res);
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
      setBanner({
        type: "success",
        text: `Fatura do cartão ${updated.nomeCartao} paga com sucesso.`,
      });
      triggerReload();
    } catch (err) {
      const info = extractErrorInfo(err);
      setFaturaError(info.message);
    } finally {
      setFaturaPaying(false);
    }
  };

  // --- Handlers Contas & Categorias ---
  const openContaModal = (conta?: ContaResponse) => {
    setContaError(null);
    setContaFieldErrors({});
    if (conta) {
      setEditingConta(conta);
      setContaNomeBanco(conta.nomeBanco);
      setContaTipo((conta.tipo as TipoConta) || "CORRENTE");
      setContaSaldo(String(conta.saldoDisponivel));
      setContaCor(conta.corHex || CORES_PALETA[1]);
    } else {
      setEditingConta(null);
      setContaNomeBanco("");
      setContaTipo("CORRENTE");
      setContaSaldo("0");
      setContaCor(CORES_PALETA[1]);
    }
    setContaModalOpen(true);
  };

  const handleSaveConta = async (e: React.FormEvent) => {
    e.preventDefault();
    setContaError(null);
    setContaFieldErrors({});
    const saldoNum = Number(contaSaldo.replace(",", "."));
    if (!Number.isFinite(saldoNum)) {
      setContaError("Informe um saldo válido.");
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
        setBanner({ type: "success", text: "Conta bancária atualizada." });
      } else {
        await contasApi.criar(payload);
        setBanner({ type: "success", text: "Conta bancária criada." });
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

  const handleDeleteConta = async (conta: ContaResponse) => {
    setBanner(null);
    try {
      await contasApi.excluir(conta.id);
      setBanner({ type: "success", text: `Conta "${conta.nomeBanco}" removida.` });
      triggerReload();
    } catch (err) {
      const info = extractErrorInfo(err);
      setBanner({ type: "error", text: info.message });
    }
  };

  const openCatModal = (cat?: CategoriaResponse) => {
    setCatError(null);
    setCatFieldErrors({});
    if (cat) {
      setEditingCat(cat);
      setCatNome(cat.nome);
      setCatTipo((cat.tipo as TipoCategoria) || "DESPESA");
      setCatCor(cat.corHex || CORES_PALETA[0]);
    } else {
      setEditingCat(null);
      setCatNome("");
      setCatTipo("DESPESA");
      setCatCor(CORES_PALETA[0]);
    }
    setCatModalOpen(true);
  };

  const handleSaveCat = async (e: React.FormEvent) => {
    e.preventDefault();
    setCatError(null);
    setCatFieldErrors({});
    setCatSaving(true);
    try {
      const payload = {
        nome: catNome.trim(),
        tipo: catTipo,
        corHex: catCor,
      };
      if (editingCat) {
        await categoriasApi.atualizar(editingCat.id, payload);
        setBanner({ type: "success", text: "Categoria atualizada." });
      } else {
        await categoriasApi.criar(payload);
        setBanner({ type: "success", text: "Categoria criada." });
      }
      setCatModalOpen(false);
      triggerReload();
    } catch (err) {
      const info = extractErrorInfo(err);
      setCatError(info.message);
      setCatFieldErrors(info.fieldErrors);
    } finally {
      setCatSaving(false);
    }
  };

  const handleDeleteCat = async (cat: CategoriaResponse) => {
    setBanner(null);
    try {
      await categoriasApi.excluir(cat.id);
      setBanner({ type: "success", text: `Categoria "${cat.nome}" excluída.` });
      triggerReload();
    } catch (err) {
      const info = extractErrorInfo(err);
      setBanner({ type: "error", text: info.message });
    }
  };

  // --- Derivações ---
  const anosDisponiveis = Array.from(
    new Set([now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1, ano])
  ).sort((a, b) => a - b);

  const transacoesFiltradas = transacoes.filter((tx) => {
    if (!buscaTexto.trim()) return true;
    const q = buscaTexto.toLowerCase();
    return (
      tx.descricao.toLowerCase().includes(q) ||
      tx.categoriaNome.toLowerCase().includes(q) ||
      (tx.contaNomeBanco || "").toLowerCase().includes(q) ||
      (tx.cartaoNome || "").toLowerCase().includes(q)
    );
  });

  const resumoExtrato = transacoesFiltradas.reduce(
    (acc, tx) => {
      if (tx.tipo === "RECEITA") acc.receitas += tx.valor;
      else acc.despesas += tx.valor;
      return acc;
    },
    { receitas: 0, despesas: 0 }
  );

  const fixasReceitas = fixas.filter((f) => f.tipo === "RECEITA");
  const fixasDespesas = fixas.filter((f) => f.tipo === "DESPESA");
  const totalFixasReceitasAtivas = fixasReceitas
    .filter((f) => f.ativa)
    .reduce((sum, f) => sum + f.valorMensal, 0);
  const totalFixasDespesasAtivas = fixasDespesas
    .filter((f) => f.ativa)
    .reduce((sum, f) => sum + f.valorMensal, 0);

  const categoriasFiltradasLista = categorias.filter((c) =>
    filtroCatTipo ? c.tipo === filtroCatTipo : true
  );

  const categoriasDespesa = categorias.filter((c) => c.tipo === "DESPESA");
  const categoriasParaTx = categorias.filter((c) => c.tipo === txTipo);
  const categoriasParaFixa = categorias.filter((c) => c.tipo === fixaTipo);

  const tabs: { id: PlanningTab; label: string; icon: React.ReactNode }[] = [
    { id: "transacoes", label: "Transações", icon: <Receipt size={15} /> },
    { id: "fixas", label: "Fixas", icon: <Repeat size={15} /> },
    { id: "orcamentos", label: "Orçamentos", icon: <PieChart size={15} /> },
    { id: "cartoes", label: "Cartões e Faturas", icon: <CreditCard size={15} /> },
    { id: "contas-categorias", label: "Contas e Categorias", icon: <Tag size={15} /> },
  ];

  return (
    <div className="max-w-[1240px] mx-auto space-y-6 pb-8 select-none">
      {/* CABEÇALHO */}
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-widest text-[#D6B2FF] block mb-1">
            PLANEJAMENTO & EXTRATO
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Organize hoje. Respire amanhã.
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            Gerencie transações, contas fixas, orçamentos, faturas e categorias em tempo real.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-[#131022] border border-white/10 rounded-xl p-1 gap-1">
            <button
              type="button"
              onClick={handlePreviousMonth}
              aria-label="Mês anterior"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.05] cursor-pointer"
            >
              <ChevronLeft size={16} />
            </button>

            <div className="flex items-center gap-1.5 px-1.5">
              <Calendar size={14} className="text-[#D6B2FF] shrink-0" />
              <select
                aria-label="Mês"
                value={mes}
                onChange={(e) => {
                  setIsLoading(true);
                  setMes(Number(e.target.value));
                }}
                className="min-h-[36px] bg-transparent text-xs font-semibold text-white focus:outline-none cursor-pointer"
              >
                {MESES_NOMES.map((m, idx) => (
                  <option key={m} value={idx + 1}>
                    {m}
                  </option>
                ))}
              </select>
              <select
                aria-label="Ano"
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
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.05] cursor-pointer"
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
              className={isLoading ? "animate-spin text-[#D6B2FF]" : "text-[#D6B2FF]"}
            />
            <span>Atualizar</span>
          </button>
        </div>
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

      {/* NAVEGAÇÃO POR ABAS */}
      <nav
        aria-label="Abas de planejamento"
        className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 shrink-0 border transition-all cursor-pointer ${
                isActive
                  ? "bg-[#9D4EDD]/20 border-[#D6B2FF]/50 text-[#D6B2FF]"
                  : "bg-[#131022] border-white/[0.07] text-zinc-400 hover:text-white"
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* ERRO DE CARREGAMENTO */}
      {loadError && !isLoading && (
        <div className="rounded-2xl bg-[#131022] border border-rose-500/30 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <AlertCircle size={20} className="text-rose-400 shrink-0" />
            <div>
              <h2 className="text-sm font-bold text-white">Erro ao carregar dados</h2>
              <p className="text-xs text-zinc-400">{loadError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={triggerReload}
            className="min-h-[44px] px-5 rounded-xl bg-[#D6B2FF] text-[#090812] text-xs font-bold cursor-pointer"
          >
            Tentar novamente
          </button>
        </div>
      )}

      {/* SKELETON */}
      {isLoading && (
        <div className="space-y-4 animate-pulse">
          <div className="h-24 rounded-2xl bg-[#131022] border border-white/[0.06]" />
          <div className="h-72 rounded-2xl bg-[#131022] border border-white/[0.06]" />
        </div>
      )}

      {/* ABA 1: TRANSAÇÕES */}
      {!isLoading && activeTab === "transacoes" && (
        <section className="space-y-5">
          {/* Resumo do Extrato */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-2xl bg-[#131022] border border-white/[0.07] p-4 flex items-center justify-between">
              <div>
                <span className="text-[11px] uppercase tracking-wider text-zinc-400 block">
                  Receitas Filtradas
                </span>
                <span className="text-lg font-bold text-[#4DE8B3]">
                  {formatCurrency(resumoExtrato.receitas)}
                </span>
              </div>
              <ArrowUpRight size={18} className="text-[#4DE8B3]" />
            </div>

            <div className="rounded-2xl bg-[#131022] border border-white/[0.07] p-4 flex items-center justify-between">
              <div>
                <span className="text-[11px] uppercase tracking-wider text-zinc-400 block">
                  Despesas Filtradas
                </span>
                <span className="text-lg font-bold text-[#FF85A1]">
                  {formatCurrency(resumoExtrato.despesas)}
                </span>
              </div>
              <ArrowDownLeft size={18} className="text-[#FF85A1]" />
            </div>

            <div className="rounded-2xl bg-[#131022] border border-white/[0.07] p-4 flex items-center justify-between">
              <div>
                <span className="text-[11px] uppercase tracking-wider text-zinc-400 block">
                  Saldo do Extrato
                </span>
                <span className="text-lg font-bold text-white">
                  {formatCurrency(resumoExtrato.receitas - resumoExtrato.despesas)}
                </span>
              </div>
              <Receipt size={18} className="text-[#D6B2FF]" />
            </div>
          </div>

          {/* Barra de Filtros + Nova Transação */}
          <div className="rounded-2xl bg-[#131022] border border-white/[0.07] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-bold text-white">
                <Filter size={15} className="text-[#D6B2FF]" />
                <span>Filtros do Extrato</span>
              </div>

              <button
                type="button"
                onClick={() => openTxModal()}
                className="min-h-[44px] px-4 rounded-xl bg-[#9D4EDD] text-white text-xs font-bold hover:brightness-110 flex items-center gap-1.5 cursor-pointer"
              >
                <Plus size={15} />
                <span>Nova Transação</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              <div className="relative">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
                />
                <input
                  type="text"
                  value={buscaTexto}
                  onChange={(e) => setBuscaTexto(e.target.value)}
                  placeholder="Buscar descrição..."
                  className="w-full min-h-[44px] pl-9 pr-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white focus:outline-none focus:border-[#D6B2FF]"
                />
              </div>

              <select
                value={filtroTipo}
                onChange={(e) => {
                  setIsLoading(true);
                  setFiltroTipo(e.target.value);
                }}
                aria-label="Filtrar por tipo"
                className="min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white focus:outline-none"
              >
                <option value="">Todos os tipos</option>
                <option value="RECEITA">Receitas</option>
                <option value="DESPESA">Despesas</option>
              </select>

              <select
                value={filtroCategoriaId}
                onChange={(e) => {
                  setIsLoading(true);
                  setFiltroCategoriaId(e.target.value);
                }}
                aria-label="Filtrar por categoria"
                className="min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white focus:outline-none"
              >
                <option value="">Todas as categorias</option>
                {categorias.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome} ({c.tipo})
                  </option>
                ))}
              </select>

              <select
                value={filtroContaId}
                onChange={(e) => {
                  setIsLoading(true);
                  setFiltroContaId(e.target.value);
                }}
                aria-label="Filtrar por conta"
                className="min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white focus:outline-none"
              >
                <option value="">Todas as contas</option>
                {contas.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nomeBanco}
                  </option>
                ))}
              </select>

              <select
                value={filtroCartaoId}
                onChange={(e) => {
                  setIsLoading(true);
                  setFiltroCartaoId(e.target.value);
                }}
                aria-label="Filtrar por cartão"
                className="min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white focus:outline-none"
              >
                <option value="">Todos os cartões</option>
                {cartoes.map((card) => (
                  <option key={card.id} value={card.id}>
                    {card.nomeCartao}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Lista de Transações */}
          <div className="rounded-2xl bg-[#131022] border border-white/[0.07] p-4 sm:p-6">
            {transacoesFiltradas.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <Receipt size={26} className="mx-auto text-zinc-500" />
                <p className="text-sm font-semibold text-white">
                  Nenhuma transação encontrada neste filtro
                </p>
                <p className="text-xs text-zinc-400">
                  Ajuste os filtros ou clique em &quot;Nova Transação&quot; para lançar.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {transacoesFiltradas.map((tx) => {
                  const isRec = tx.tipo === "RECEITA";
                  const origemNome = tx.contaNomeBanco
                    ? `Conta: ${tx.contaNomeBanco}`
                    : tx.cartaoNome
                      ? `Cartão: ${tx.cartaoNome}`
                      : "Sem origem";

                  return (
                    <div
                      key={tx.id}
                      className="py-3.5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                            isRec
                              ? "bg-[#4DE8B3]/10 text-[#4DE8B3]"
                              : "bg-[#FF85A1]/10 text-[#FF85A1]"
                          }`}
                        >
                          {isRec ? <ArrowUpRight size={16} /> : <ArrowDownLeft size={16} />}
                        </div>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs sm:text-sm font-semibold text-white truncate">
                              {tx.descricao}
                            </span>
                            {tx.numeroParcela && tx.totalParcelas && (
                              <span className="text-[10px] px-2 py-0.5 rounded bg-[#9D4EDD]/20 text-[#D6B2FF]">
                                Parcela {tx.numeroParcela}/{tx.totalParcelas}
                              </span>
                            )}
                            <span className="text-[10px] px-2 py-0.5 rounded bg-white/5 text-zinc-300">
                              {tx.status}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-400 mt-1">
                            <span className="flex items-center gap-1.5">
                              <span
                                className="w-2 h-2 rounded-full"
                                style={{ backgroundColor: tx.categoriaCorHex }}
                              />
                              {tx.categoriaNome}
                            </span>
                            <span>•</span>
                            <span>{origemNome}</span>
                            <span>•</span>
                            <span>{formatDateBr(tx.dataTransacao)}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                        <span
                          className={`text-sm font-bold ${
                            isRec ? "text-[#4DE8B3]" : "text-white"
                          }`}
                        >
                          {isRec ? "+ " : "- "}
                          {formatCurrency(tx.valor)}
                        </span>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openTxModal(tx)}
                            aria-label={`Editar ${tx.descricao}`}
                            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteTx(tx)}
                            aria-label={`Excluir ${tx.descricao}`}
                            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {/* ABA 2: TRANSAÇÕES FIXAS */}
      {!isLoading && activeTab === "fixas" && (
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-white">
                Receitas e Despesas Fixas Mensais
              </h2>
              <p className="text-xs text-zinc-400">
                Receitas ativas:{" "}
                <strong className="text-[#4DE8B3]">
                  {formatCurrency(totalFixasReceitasAtivas)}
                </strong>{" "}
                • Despesas ativas:{" "}
                <strong className="text-[#FF85A1]">
                  {formatCurrency(totalFixasDespesasAtivas)}
                </strong>
              </p>
            </div>

            <button
              type="button"
              onClick={() => openFixaModal()}
              className="min-h-[44px] px-4 rounded-xl bg-[#9D4EDD] text-white text-xs font-bold hover:brightness-110 flex items-center gap-1.5 cursor-pointer"
            >
              <Plus size={15} />
              <span>Nova Transação Fixa</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Receitas Fixas */}
            <div className="rounded-2xl bg-[#131022] border border-white/[0.07] p-5 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-white/[0.06]">
                <span className="text-xs font-bold uppercase tracking-wider text-[#4DE8B3]">
                  Receitas Fixas ({fixasReceitas.length})
                </span>
                <span className="text-sm font-bold text-[#4DE8B3]">
                  + {formatCurrency(totalFixasReceitasAtivas)}
                </span>
              </div>

              {fixasReceitas.length === 0 ? (
                <p className="text-xs text-zinc-400 py-4 text-center">
                  Nenhuma receita fixa cadastrada.
                </p>
              ) : (
                <div className="divide-y divide-white/[0.06]">
                  {fixasReceitas.map((item) => (
                    <div
                      key={item.id}
                      className={`py-3 flex items-center justify-between gap-3 ${
                        item.ativa ? "" : "opacity-55"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white truncate">
                          {item.descricao}
                        </p>
                        <p className="text-[11px] text-zinc-400">
                          {item.categoriaNome} • Dia {item.diaVencimento} •{" "}
                          {item.ativa ? "Ativa" : "Pausada"}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-bold text-[#4DE8B3]">
                          {formatCurrency(item.valorMensal)}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleToggleFixaStatus(item)}
                          title={item.ativa ? "Pausar" : "Ativar"}
                          className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
                        >
                          {item.ativa ? (
                            <PauseCircle size={15} />
                          ) : (
                            <PlayCircle size={15} className="text-[#4DE8B3]" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => openFixaModal(item)}
                          aria-label={`Editar ${item.descricao}`}
                          className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteFixa(item)}
                          aria-label={`Excluir ${item.descricao}`}
                          className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Despesas Fixas */}
            <div className="rounded-2xl bg-[#131022] border border-white/[0.07] p-5 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-white/[0.06]">
                <span className="text-xs font-bold uppercase tracking-wider text-[#FF85A1]">
                  Despesas Fixas ({fixasDespesas.length})
                </span>
                <span className="text-sm font-bold text-[#FF85A1]">
                  - {formatCurrency(totalFixasDespesasAtivas)}
                </span>
              </div>

              {fixasDespesas.length === 0 ? (
                <p className="text-xs text-zinc-400 py-4 text-center">
                  Nenhuma despesa fixa cadastrada.
                </p>
              ) : (
                <div className="divide-y divide-white/[0.06]">
                  {fixasDespesas.map((item) => (
                    <div
                      key={item.id}
                      className={`py-3 flex items-center justify-between gap-3 ${
                        item.ativa ? "" : "opacity-55"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white truncate">
                          {item.descricao}
                        </p>
                        <p className="text-[11px] text-zinc-400">
                          {item.categoriaNome} • Dia {item.diaVencimento} •{" "}
                          {item.ativa ? "Ativa" : "Pausada"}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-bold text-white">
                          {formatCurrency(item.valorMensal)}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleToggleFixaStatus(item)}
                          title={item.ativa ? "Pausar" : "Ativar"}
                          className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
                        >
                          {item.ativa ? (
                            <PauseCircle size={15} />
                          ) : (
                            <PlayCircle size={15} className="text-[#4DE8B3]" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => openFixaModal(item)}
                          aria-label={`Editar ${item.descricao}`}
                          className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteFixa(item)}
                          aria-label={`Excluir ${item.descricao}`}
                          className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* ABA 3: ORÇAMENTOS */}
      {!isLoading && activeTab === "orcamentos" && (
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-white">
                Orçamentos de {MESES_NOMES[mes - 1]} / {ano}
              </h2>
              <p className="text-xs text-zinc-400">
                Defina tetos de gastos mensais por categoria e acompanhe o consumo em tempo real.
              </p>
            </div>

            <button
              type="button"
              onClick={() => openOrcModal()}
              className="min-h-[44px] px-4 rounded-xl bg-[#9D4EDD] text-white text-xs font-bold hover:brightness-110 flex items-center gap-1.5 cursor-pointer"
            >
              <Plus size={15} />
              <span>Novo Orçamento</span>
            </button>
          </div>

          {orcamentos.length === 0 ? (
            <div className="rounded-2xl bg-[#131022] border border-white/[0.07] p-8 text-center space-y-3">
              <PieChart size={28} className="mx-auto text-[#D6B2FF]" />
              <p className="text-sm font-semibold text-white">
                Nenhum orçamento cadastrado para {MESES_NOMES[mes - 1]}/{ano}
              </p>
              <button
                type="button"
                onClick={() => openOrcModal()}
                className="min-h-[44px] px-5 rounded-xl bg-[#D6B2FF] text-[#090812] text-xs font-bold cursor-pointer"
              >
                Definir primeiro orçamento
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {orcamentos.map((orc) => {
                const pct = Math.min(100, Math.round(orc.percentualUtilizado));
                const barColor =
                  orc.percentualUtilizado >= 100
                    ? "#FF85A1"
                    : orc.percentualUtilizado >= 75
                      ? "#FFD166"
                      : "#4DE8B3";

                return (
                  <div
                    key={orc.id}
                    className="rounded-2xl bg-[#131022] border border-white/[0.07] p-5 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: orc.categoriaCorHex }}
                        />
                        <span className="text-sm font-bold text-white truncate">
                          {orc.categoriaNome}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openOrcModal(orc)}
                          aria-label={`Editar orçamento ${orc.categoriaNome}`}
                          className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteOrc(orc)}
                          aria-label={`Excluir orçamento ${orc.categoriaNome}`}
                          className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-baseline justify-between text-xs">
                      <span className="text-zinc-400">
                        Gasto:{" "}
                        <strong className="text-white">
                          {formatCurrency(orc.valorGasto)}
                        </strong>
                      </span>
                      <span className="text-zinc-400">
                        Teto:{" "}
                        <strong className="text-white">
                          {formatCurrency(orc.limiteMensal)}
                        </strong>
                      </span>
                    </div>

                    <div className="w-full h-2.5 rounded-full bg-[#1A162B] border border-white/5 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${pct}%`, backgroundColor: barColor }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-zinc-400">
                        {orc.percentualUtilizado.toFixed(1)}% utilizado
                      </span>
                      <span
                        className={
                          orc.valorRestante < 0
                            ? "text-[#FF85A1] font-semibold"
                            : "text-[#4DE8B3]"
                        }
                      >
                        {orc.valorRestante < 0
                          ? `Excedido em ${formatCurrency(Math.abs(orc.valorRestante))}`
                          : `Restam ${formatCurrency(orc.valorRestante)}`}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* ABA 4: CARTÕES, FATURAS E COMPRAS PARCELADAS */}
      {!isLoading && activeTab === "cartoes" && (
        <section className="space-y-6">
          {/* Cartões */}
          <div className="rounded-2xl bg-[#131022] border border-white/[0.07] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/[0.06]">
              <div>
                <h2 className="text-base font-bold text-white">
                  Cartões de Crédito ({cartoes.length})
                </h2>
                <p className="text-xs text-zinc-400">
                  Limites atualizados automaticamente conforme faturas e parcelas.
                </p>
              </div>
              <button
                type="button"
                onClick={() => openCartaoModal()}
                className="min-h-[44px] px-4 rounded-xl bg-[#9D4EDD] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Plus size={15} />
                <span>Novo Cartão</span>
              </button>
            </div>

            {cartoes.length === 0 ? (
              <p className="text-xs text-zinc-400 py-4 text-center">
                Nenhum cartão cadastrado ainda.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {cartoes.map((card) => {
                  const pct =
                    card.limiteTotal > 0
                      ? Math.min(
                          100,
                          Math.round((card.limiteUtilizado / card.limiteTotal) * 100)
                        )
                      : 0;
                  return (
                    <div
                      key={card.id}
                      className="rounded-xl bg-[#19152B] border border-white/5 p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <span
                              className="w-2.5 h-2.5 rounded-full"
                              style={{ backgroundColor: card.corHex }}
                            />
                            <span className="text-sm font-bold text-white">
                              {card.nomeCartao}
                            </span>
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-zinc-300">
                              {card.bandeira}
                            </span>
                          </div>
                          <p className="text-[11px] text-zinc-400 mt-0.5">
                            Fecha dia {card.diaFechamento} • Vence dia {card.diaVencimento}
                            {card.contaDebito ? ` • Débito: ${card.contaDebito.nomeBanco}` : ""}
                          </p>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openCartaoModal(card)}
                            aria-label={`Editar ${card.nomeCartao}`}
                            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-white cursor-pointer"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCartao(card)}
                            aria-label={`Excluir ${card.nomeCartao}`}
                            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px]">
                          <span className="text-zinc-400">
                            Usado:{" "}
                            <strong className="text-white">
                              {formatCurrency(card.limiteUtilizado)}
                            </strong>
                          </span>
                          <span className="text-zinc-400">
                            Disponível:{" "}
                            <strong className="text-[#4DE8B3]">
                              {formatCurrency(card.limiteDisponivel)}
                            </strong>{" "}
                            / {formatCurrency(card.limiteTotal)}
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-[#131022] overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${pct}%`, backgroundColor: card.corHex }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Faturas */}
          <div className="rounded-2xl bg-[#131022] border border-white/[0.07] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/[0.06]">
              <h2 className="text-base font-bold text-white">
                Faturas ({MESES_NOMES[mes - 1]} / {ano})
              </h2>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={filtroFaturaCartaoId}
                  onChange={(e) => {
                    setIsLoading(true);
                    setFiltroFaturaCartaoId(e.target.value);
                  }}
                  aria-label="Filtrar faturas por cartão"
                  className="min-h-[40px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                >
                  <option value="">Todos os cartões</option>
                  {cartoes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nomeCartao}
                    </option>
                  ))}
                </select>

                <select
                  value={filtroFaturaStatus}
                  onChange={(e) => {
                    setIsLoading(true);
                    setFiltroFaturaStatus(e.target.value);
                  }}
                  aria-label="Filtrar faturas por status"
                  className="min-h-[40px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                >
                  <option value="">Todos status</option>
                  <option value="ABERTA">ABERTA</option>
                  <option value="FECHADA">FECHADA</option>
                  <option value="PAGA">PAGA</option>
                </select>
              </div>
            </div>

            {faturas.length === 0 ? (
              <p className="text-xs text-zinc-400 py-4 text-center">
                Nenhuma fatura encontrada para estes critérios.
              </p>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {faturas.map((fat) => (
                  <div
                    key={fat.id}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-white">
                          {fat.nomeCartao}
                        </span>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                            fat.status === "PAGA"
                              ? "bg-[#4DE8B3]/15 text-[#4DE8B3]"
                              : "bg-[#FFD166]/15 text-[#FFD166]"
                          }`}
                        >
                          {fat.status}
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-0.5">
                        Valor:{" "}
                        <strong className="text-white">
                          {formatCurrency(fat.valorTotal)}
                        </strong>{" "}
                        • Vence dia {fat.diaVencimento}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => openFaturaDetalhes(fat.id)}
                      className="min-h-[40px] px-4 rounded-xl bg-[#19152B] border border-white/10 text-xs font-semibold text-[#D6B2FF] hover:border-[#D6B2FF]/40 cursor-pointer"
                    >
                      {fat.status === "PAGA" ? "Ver Detalhes" : "Ver / Pagar Fatura"}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Compras Parceladas */}
          <div className="rounded-2xl bg-[#131022] border border-white/[0.07] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/[0.06]">
              <div>
                <h2 className="text-base font-bold text-white">
                  Compras Parceladas ({parcelamentos.length})
                </h2>
                <p className="text-xs text-zinc-400">
                  Parcelamentos distribuídos automaticamente nas faturas futuras.
                </p>
              </div>
              <button
                type="button"
                onClick={openParcelaModal}
                className="min-h-[44px] px-4 rounded-xl bg-[#9D4EDD] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Layers size={15} />
                <span>Nova Compra Parcelada</span>
              </button>
            </div>

            {parcelamentos.length === 0 ? (
              <p className="text-xs text-zinc-400 py-4 text-center">
                Nenhuma compra parcelada registrada.
              </p>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {parcelamentos.map((cp) => {
                  const isOpen = expandedParcelaId === cp.id;
                  return (
                    <div key={cp.id} className="py-3 space-y-2">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-white">
                              {cp.descricao}
                            </span>
                            <span className="text-[10px] px-2 py-0.5 rounded bg-[#9D4EDD]/20 text-[#D6B2FF]">
                              {cp.totalParcelas}x
                            </span>
                          </div>
                          <p className="text-[11px] text-zinc-400">
                            {cp.cartaoNome} • {cp.categoriaNome} • Compra em{" "}
                            {formatDateBr(cp.dataCompra)}
                          </p>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="text-xs font-bold text-white">
                            {formatCurrency(cp.valorTotal)}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedParcelaId(isOpen ? null : cp.id)
                            }
                            className="min-h-[36px] px-3 rounded-lg bg-[#19152B] text-[11px] text-zinc-300 hover:text-white flex items-center gap-1 cursor-pointer"
                          >
                            <span>Parcelas</span>
                            {isOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                          </button>
                        </div>
                      </div>

                      {isOpen && cp.parcelas.length > 0 && (
                        <div className="rounded-xl bg-[#19152B] p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                          {cp.parcelas.map((p) => (
                            <div
                              key={p.id}
                              className="flex items-center justify-between text-[11px] px-2.5 py-1.5 rounded-lg bg-[#131022]"
                            >
                              <span className="text-zinc-300">
                                {p.numeroParcela}/{p.totalParcelas} •{" "}
                                {formatDateBr(p.dataTransacao)}
                              </span>
                              <span className="font-semibold text-white">
                                {formatCurrency(p.valor)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {/* ABA 5: CONTAS E CATEGORIAS */}
      {!isLoading && activeTab === "contas-categorias" && (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Contas Bancárias */}
          <div className="rounded-2xl bg-[#131022] border border-white/[0.07] p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.06]">
              <div className="flex items-center gap-2">
                <Landmark size={16} className="text-[#4DE8B3]" />
                <h2 className="text-base font-bold text-white">
                  Contas Bancárias ({contas.length})
                </h2>
              </div>

              <button
                type="button"
                onClick={() => openContaModal()}
                className="min-h-[40px] px-3 rounded-xl bg-[#4DE8B3]/15 border border-[#4DE8B3]/30 text-xs font-bold text-[#4DE8B3] flex items-center gap-1 cursor-pointer"
              >
                <Plus size={14} />
                <span>Nova Conta</span>
              </button>
            </div>

            {contas.length === 0 ? (
              <p className="text-xs text-zinc-400 py-4 text-center">
                Nenhuma conta cadastrada.
              </p>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {contas.map((conta) => (
                  <div
                    key={conta.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: conta.corHex }}
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white truncate">
                          {conta.nomeBanco}
                        </p>
                        <p className="text-[11px] text-zinc-400">{conta.tipo}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-bold text-white">
                        {formatCurrency(conta.saldoDisponivel)}
                      </span>
                      <button
                        type="button"
                        onClick={() => openContaModal(conta)}
                        aria-label={`Editar ${conta.nomeBanco}`}
                        className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-white cursor-pointer"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteConta(conta)}
                        aria-label={`Excluir ${conta.nomeBanco}`}
                        className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Categorias */}
          <div className="rounded-2xl bg-[#131022] border border-white/[0.07] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/[0.06]">
              <div className="flex items-center gap-2">
                <Tag size={16} className="text-[#D6B2FF]" />
                <h2 className="text-base font-bold text-white">
                  Categorias ({categoriasFiltradasLista.length})
                </h2>
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={filtroCatTipo}
                  onChange={(e) => setFiltroCatTipo(e.target.value)}
                  aria-label="Filtrar categorias por tipo"
                  className="min-h-[40px] px-2.5 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                >
                  <option value="">Todas</option>
                  <option value="DESPESA">Despesas</option>
                  <option value="RECEITA">Receitas</option>
                </select>

                <button
                  type="button"
                  onClick={() => openCatModal()}
                  className="min-h-[40px] px-3 rounded-xl bg-[#9D4EDD]/20 border border-[#D6B2FF]/40 text-xs font-bold text-[#D6B2FF] flex items-center gap-1 cursor-pointer"
                >
                  <Plus size={14} />
                  <span>Nova</span>
                </button>
              </div>
            </div>

            <div className="divide-y divide-white/[0.06] max-h-[460px] overflow-y-auto pr-1">
              {categoriasFiltradasLista.map((cat) => (
                <div
                  key={cat.id}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: cat.corHex }}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-white truncate">
                          {cat.nome}
                        </span>
                        {cat.padraoSistema && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-zinc-300">
                            Padrão
                          </span>
                        )}
                      </div>
                      <span
                        className={`text-[10px] font-semibold ${
                          cat.tipo === "RECEITA" ? "text-[#4DE8B3]" : "text-[#FF85A1]"
                        }`}
                      >
                        {cat.tipo}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openCatModal(cat)}
                      aria-label={`Editar ${cat.nome}`}
                      className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-white cursor-pointer"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCat(cat)}
                      aria-label={`Excluir ${cat.nome}`}
                      className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* MODAL: TRANSAÇÃO (CRIAR / EDITAR) */}
      {txModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-[#131024] border border-white/10 p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">
                {editingTx ? "Editar Transação" : "Nova Transação"}
              </h3>
              <button
                type="button"
                onClick={() => setTxModalOpen(false)}
                aria-label="Fechar"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-zinc-400 hover:text-white cursor-pointer"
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
                  className={`min-h-[44px] rounded-xl text-xs font-bold border cursor-pointer ${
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
                  className={`min-h-[44px] rounded-xl text-xs font-bold border cursor-pointer ${
                    txTipo === "DESPESA"
                      ? "bg-[#FF85A1]/20 border-[#FF85A1] text-[#FF85A1]"
                      : "bg-[#19152B] border-white/10 text-zinc-400"
                  }`}
                >
                  Despesa
                </button>
              </div>

              {txTipo === "DESPESA" && (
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
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                  >
                    <option value="">Selecione uma conta...</option>
                    {contas.map((c) => (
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
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                  >
                    <option value="">Selecione um cartão...</option>
                    {cartoes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nomeCartao} (Disp.: {formatCurrency(c.limiteDisponivel)})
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
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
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
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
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
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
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
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 block">
                    Status
                  </label>
                  <select
                    value={txStatus}
                    onChange={(e) => setTxStatus(e.target.value as StatusTransacao)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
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
                  className="min-h-[44px] px-4 rounded-xl bg-white/5 text-xs font-semibold text-zinc-300 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={txSaving}
                  className="min-h-[44px] px-5 rounded-xl bg-[#9D4EDD] text-white text-xs font-bold disabled:opacity-60 cursor-pointer"
                >
                  {txSaving ? "Salvando..." : "Salvar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: TRANSAÇÃO FIXA */}
      {fixaModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#131024] border border-white/10 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">
                {editingFixa ? "Editar Transação Fixa" : "Nova Transação Fixa"}
              </h3>
              <button
                type="button"
                onClick={() => setFixaModalOpen(false)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center text-zinc-400 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {fixaError && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-400">
                <p className="font-semibold">{fixaError}</p>
                {Object.entries(fixaFieldErrors).map(([k, v]) => (
                  <p key={k}>• {k}: {v}</p>
                ))}
              </div>
            )}

            <form onSubmit={handleSaveFixa} className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setFixaTipo("RECEITA");
                    const list = categorias.filter((c) => c.tipo === "RECEITA");
                    setFixaCategoriaId(list[0]?.id ?? "");
                  }}
                  className={`min-h-[44px] rounded-xl text-xs font-bold border cursor-pointer ${
                    fixaTipo === "RECEITA"
                      ? "bg-[#4DE8B3]/20 border-[#4DE8B3] text-[#4DE8B3]"
                      : "bg-[#19152B] border-white/10 text-zinc-400"
                  }`}
                >
                  Receita Fixa
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFixaTipo("DESPESA");
                    const list = categorias.filter((c) => c.tipo === "DESPESA");
                    setFixaCategoriaId(list[0]?.id ?? "");
                  }}
                  className={`min-h-[44px] rounded-xl text-xs font-bold border cursor-pointer ${
                    fixaTipo === "DESPESA"
                      ? "bg-[#FF85A1]/20 border-[#FF85A1] text-[#FF85A1]"
                      : "bg-[#19152B] border-white/10 text-zinc-400"
                  }`}
                >
                  Despesa Fixa
                </button>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300 block">
                  Categoria
                </label>
                <select
                  value={fixaCategoriaId}
                  onChange={(e) => setFixaCategoriaId(e.target.value)}
                  required
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                >
                  <option value="">Selecione...</option>
                  {categoriasParaFixa.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nome}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300 block">
                  Descrição
                </label>
                <input
                  type="text"
                  required
                  maxLength={150}
                  value={fixaDescricao}
                  onChange={(e) => setFixaDescricao(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 block">
                    Valor Mensal (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={fixaValor}
                    onChange={(e) => setFixaValor(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 block">
                    Dia do Mês (1-31)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={31}
                    required
                    value={fixaDia}
                    onChange={(e) => setFixaDia(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setFixaModalOpen(false)}
                  className="min-h-[44px] px-4 rounded-xl bg-white/5 text-xs font-semibold text-zinc-300 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={fixaSaving}
                  className="min-h-[44px] px-5 rounded-xl bg-[#9D4EDD] text-white text-xs font-bold disabled:opacity-60 cursor-pointer"
                >
                  {fixaSaving ? "Salvando..." : "Salvar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ORÇAMENTO */}
      {orcModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#131024] border border-white/10 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">
                {editingOrc ? "Editar Orçamento" : "Novo Orçamento"} ({MESES_NOMES[mes - 1]}/{ano})
              </h3>
              <button
                type="button"
                onClick={() => setOrcModalOpen(false)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center text-zinc-400 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {orcError && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-400">
                <p className="font-semibold">{orcError}</p>
                {Object.entries(orcFieldErrors).map(([k, v]) => (
                  <p key={k}>• {k}: {v}</p>
                ))}
              </div>
            )}

            <form onSubmit={handleSaveOrc} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300 block">
                  Categoria de Despesa
                </label>
                <select
                  value={orcCategoriaId}
                  onChange={(e) => setOrcCategoriaId(e.target.value)}
                  required
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                >
                  <option value="">Selecione...</option>
                  {categoriasDespesa.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nome}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300 block">
                  Limite Mensal (R$)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={orcLimite}
                  onChange={(e) => setOrcLimite(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setOrcModalOpen(false)}
                  className="min-h-[44px] px-4 rounded-xl bg-white/5 text-xs font-semibold text-zinc-300 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={orcSaving}
                  className="min-h-[44px] px-5 rounded-xl bg-[#9D4EDD] text-white text-xs font-bold disabled:opacity-60 cursor-pointer"
                >
                  {orcSaving ? "Salvando..." : "Salvar Orçamento"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CARTÃO DE CRÉDITO */}
      {cartaoModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-[#131024] border border-white/10 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">
                {editingCartao ? "Editar Cartão" : "Novo Cartão de Crédito"}
              </h3>
              <button
                type="button"
                onClick={() => setCartaoModalOpen(false)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center text-zinc-400 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {cartaoError && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-400">
                <p className="font-semibold">{cartaoError}</p>
                {Object.entries(cartaoFieldErrors).map(([k, v]) => (
                  <p key={k}>• {k}: {v}</p>
                ))}
              </div>
            )}

            <form onSubmit={handleSaveCartao} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 block">
                    Nome do Cartão
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={60}
                    value={cartaoNome}
                    onChange={(e) => setCartaoNome(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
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
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 block">
                    Limite (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={cartaoLimite}
                    onChange={(e) => setCartaoLimite(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 block">
                    Fechamento
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={31}
                    required
                    value={cartaoFechamento}
                    onChange={(e) => setCartaoFechamento(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 block">
                    Vencimento
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={31}
                    required
                    value={cartaoVencimento}
                    onChange={(e) => setCartaoVencimento(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300 block">
                  Conta de Débito (opcional)
                </label>
                <select
                  value={cartaoContaDebitoId}
                  onChange={(e) => setCartaoContaDebitoId(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                >
                  <option value="">Sem conta vinculada</option>
                  {contas.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nomeBanco}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                {CORES_PALETA.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setCartaoCor(hex)}
                    className={`w-8 h-8 rounded-full border-2 cursor-pointer ${
                      cartaoCor === hex ? "border-white scale-110" : "border-transparent"
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCartaoModalOpen(false)}
                  className="min-h-[44px] px-4 rounded-xl bg-white/5 text-xs font-semibold text-zinc-300 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={cartaoSaving}
                  className="min-h-[44px] px-5 rounded-xl bg-[#9D4EDD] text-white text-xs font-bold disabled:opacity-60 cursor-pointer"
                >
                  {cartaoSaving ? "Salvando..." : "Salvar Cartão"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: COMPRA PARCELADA */}
      {parcelaModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-[#131024] border border-white/10 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">Nova Compra Parcelada</h3>
              <button
                type="button"
                onClick={() => setParcelaModalOpen(false)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center text-zinc-400 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {parcelaError && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-400">
                <p className="font-semibold">{parcelaError}</p>
                {Object.entries(parcelaFieldErrors).map(([k, v]) => (
                  <p key={k}>• {k}: {v}</p>
                ))}
              </div>
            )}

            <form onSubmit={handleSaveParcela} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 block">
                    Cartão
                  </label>
                  <select
                    value={parcelaCartaoId}
                    onChange={(e) => setParcelaCartaoId(e.target.value)}
                    required
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                  >
                    <option value="">Selecione...</option>
                    {cartoes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nomeCartao}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 block">
                    Categoria
                  </label>
                  <select
                    value={parcelaCategoriaId}
                    onChange={(e) => setParcelaCategoriaId(e.target.value)}
                    required
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                  >
                    <option value="">Selecione...</option>
                    {categoriasDespesa.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nome}
                      </option>
                    ))}
                  </select>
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
                  value={parcelaDescricao}
                  onChange={(e) => setParcelaDescricao(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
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
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 block">
                    Parcelas
                  </label>
                  <input
                    type="number"
                    min={2}
                    max={48}
                    required
                    value={parcelaTotalParcelas}
                    onChange={(e) => setParcelaTotalParcelas(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 block">
                    Data Compra
                  </label>
                  <input
                    type="date"
                    required
                    value={parcelaDataCompra}
                    onChange={(e) => setParcelaDataCompra(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setParcelaModalOpen(false)}
                  className="min-h-[44px] px-4 rounded-xl bg-white/5 text-xs font-semibold text-zinc-300 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={parcelaSaving}
                  className="min-h-[44px] px-5 rounded-xl bg-[#9D4EDD] text-white text-xs font-bold disabled:opacity-60 cursor-pointer"
                >
                  {parcelaSaving ? "Lançando..." : "Salvar Parcelamento"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: DETALHES E PAGAMENTO DE FATURA */}
      {faturaModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-[#131024] border border-white/10 p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">
                {faturaDetalhe
                  ? `Fatura ${faturaDetalhe.nomeCartao} — ${
                      MESES_NOMES[faturaDetalhe.mes - 1]
                    }/${faturaDetalhe.ano}`
                  : "Detalhes da Fatura"}
              </h3>
              <button
                type="button"
                onClick={() => setFaturaModalOpen(false)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center text-zinc-400 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {faturaLoading && (
              <p className="text-xs text-zinc-400 py-8 text-center">Carregando...</p>
            )}
            {faturaError && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-400">
                {faturaError}
              </div>
            )}

            {!faturaLoading && faturaDetalhe && (
              <>
                <div className="rounded-xl bg-[#19152B] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-[11px] text-zinc-400 block">Total</span>
                    <span className="text-xl font-bold text-[#FFD166]">
                      {formatCurrency(faturaDetalhe.valorTotal)}
                    </span>
                  </div>

                  {faturaDetalhe.status !== "PAGA" ? (
                    <div className="flex flex-col sm:flex-row gap-2">
                      <select
                        value={faturaPagarContaId}
                        onChange={(e) => setFaturaPagarContaId(e.target.value)}
                        className="min-h-[44px] px-3 rounded-xl bg-[#131022] border border-white/10 text-xs text-white"
                      >
                        <option value="">Sem débito em conta</option>
                        {contas.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.nomeBanco} ({formatCurrency(c.saldoDisponivel)})
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={handlePagarFatura}
                        disabled={faturaPaying}
                        className="min-h-[44px] px-4 rounded-xl bg-[#4DE8B3] text-[#090812] text-xs font-bold cursor-pointer"
                      >
                        {faturaPaying ? "Pagando..." : "Pagar Fatura"}
                      </button>
                    </div>
                  ) : (
                    <span className="px-3 py-1 rounded-full bg-[#4DE8B3]/15 text-[#4DE8B3] text-xs font-bold">
                      Fatura Paga
                    </span>
                  )}
                </div>

                <div className="divide-y divide-white/[0.06] rounded-xl bg-[#19152B] px-4">
                  {faturaDetalhe.transacoes.length === 0 ? (
                    <p className="text-xs text-zinc-400 py-4 text-center">
                      Nenhuma compra nesta fatura.
                    </p>
                  ) : (
                    faturaDetalhe.transacoes.map((t) => (
                      <div key={t.id} className="py-3 flex justify-between text-xs">
                        <div>
                          <p className="font-semibold text-white">{t.descricao}</p>
                          <p className="text-[11px] text-zinc-400">
                            {t.categoriaNome} • {formatDateBr(t.dataTransacao)}
                          </p>
                        </div>
                        <span className="font-bold text-white">
                          {formatCurrency(t.valor)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* MODAL: CONTA BANCÁRIA */}
      {contaModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#131024] border border-white/10 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">
                {editingConta ? "Editar Conta" : "Nova Conta Bancária"}
              </h3>
              <button
                type="button"
                onClick={() => setContaModalOpen(false)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center text-zinc-400 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {contaError && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-400">
                <p className="font-semibold">{contaError}</p>
                {Object.entries(contaFieldErrors).map(([k, v]) => (
                  <p key={k}>• {k}: {v}</p>
                ))}
              </div>
            )}

            <form onSubmit={handleSaveConta} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300 block">
                  Nome do Banco
                </label>
                <input
                  type="text"
                  required
                  maxLength={50}
                  value={contaNomeBanco}
                  onChange={(e) => setContaNomeBanco(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 block">
                    Tipo
                  </label>
                  <select
                    value={contaTipo}
                    onChange={(e) => setContaTipo(e.target.value as TipoConta)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                  >
                    <option value="CORRENTE">CORRENTE</option>
                    <option value="POUPANCA">POUPANCA</option>
                    <option value="UNIVERSITARIA">UNIVERSITARIA</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 block">
                    Saldo (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={contaSaldo}
                    onChange={(e) => setContaSaldo(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                {CORES_PALETA.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setContaCor(hex)}
                    className={`w-8 h-8 rounded-full border-2 cursor-pointer ${
                      contaCor === hex ? "border-white scale-110" : "border-transparent"
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setContaModalOpen(false)}
                  className="min-h-[44px] px-4 rounded-xl bg-white/5 text-xs font-semibold text-zinc-300 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={contaSaving}
                  className="min-h-[44px] px-5 rounded-xl bg-[#4DE8B3] text-[#090812] text-xs font-bold cursor-pointer"
                >
                  {contaSaving ? "Salvando..." : "Salvar Conta"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CATEGORIA */}
      {catModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#131024] border border-white/10 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">
                {editingCat ? "Editar Categoria" : "Nova Categoria"}
              </h3>
              <button
                type="button"
                onClick={() => setCatModalOpen(false)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center text-zinc-400 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {catError && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-400">
                <p className="font-semibold">{catError}</p>
                {Object.entries(catFieldErrors).map(([k, v]) => (
                  <p key={k}>• {k}: {v}</p>
                ))}
              </div>
            )}

            <form onSubmit={handleSaveCat} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300 block">
                  Nome da Categoria
                </label>
                <input
                  type="text"
                  required
                  maxLength={50}
                  value={catNome}
                  onChange={(e) => setCatNome(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300 block">
                  Tipo
                </label>
                <select
                  value={catTipo}
                  onChange={(e) => setCatTipo(e.target.value as TipoCategoria)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#19152B] border border-white/10 text-xs text-white"
                >
                  <option value="DESPESA">DESPESA</option>
                  <option value="RECEITA">RECEITA</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                {CORES_PALETA.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setCatCor(hex)}
                    className={`w-8 h-8 rounded-full border-2 cursor-pointer ${
                      catCor === hex ? "border-white scale-110" : "border-transparent"
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCatModalOpen(false)}
                  className="min-h-[44px] px-4 rounded-xl bg-white/5 text-xs font-semibold text-zinc-300 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={catSaving}
                  className="min-h-[44px] px-5 rounded-xl bg-[#9D4EDD] text-white text-xs font-bold cursor-pointer"
                >
                  {catSaving ? "Salvando..." : "Salvar Categoria"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
