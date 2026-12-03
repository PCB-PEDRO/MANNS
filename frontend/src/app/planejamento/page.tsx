"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import GlassModal from "@/components/GlassModal";
import CategoryPicker from "@/components/CategoryPicker";
import CategoryManagerModal from "@/components/CategoryManagerModal";
import {
  Search,
  Bell,
  Calendar,
  ChevronDown,
  ArrowRight,
  MoreHorizontal,
  Plus,
  Wallet,
  ArrowLeftRight,
  X,
  CheckCircle2,
  CalendarDays,
  TrendingUp,
  AlertCircle,
  FileSpreadsheet,
  Trash2,
  ChevronRight,
  ChevronLeft,
  Target,
  Receipt,
  CreditCard,
  Tag,
} from "lucide-react";
import {
  MESES_NOMES,
  cartoesApi,
  categoriasApi,
  contasApi,
  extractErrorInfo,
  orcamentosApi,
  todayIsoDate,
  transacoesApi,
  transacoesFixasApi,
} from "@/lib/services";
import type {
  CartaoCreditoResponse,
  CategoriaResponse,
  ContaResponse,
  OrcamentoResponse,
  TransacaoFixaResponse,
  TransacaoResponse,
} from "@/types/api";

// Tipos e Interfaces
interface CategoryExpenseItem {
  id: string;
  description: string;
  amount: number;
  date: string;
  paymentMethod: string;
}

interface FixedEntry {
  id: string;
  description: string;
  amount: number;
  dueDay: number;
  type: "income" | "expense";
}

interface Transaction {
  id: string;
  title: string;
  category: string;
  date: string;
  amount: number;
  type: "income" | "expense";
  color: string;
}

interface ForecastItem {
  id: string;
  title: string;
  category: string;
  dueDate: string;
  amount: number;
  type: "income" | "expense";
  status: "Confirmado" | "Estimado";
  dotColor: string;
}

interface CategorySpending {
  id: string;
  name: string;
  amount: number;
  percent: number;
  color: string;
}

interface CategoryEvolution {
  id: string;
  name: string;
  current: number;
  target: number;
  previous: number;
}

export default function PlanejamentoPage() {
  const now = useMemo(() => new Date(), []);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const monthOptions = useMemo(() => {
    const opts: { mes: number; ano: number; label: string }[] = [];
    for (let i = -2; i <= 3; i += 1) {
      const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
      opts.push({
        mes: d.getMonth() + 1,
        ano: d.getFullYear(),
        label: `${MESES_NOMES[d.getMonth()]} de ${d.getFullYear()}`,
      });
    }
    return opts;
  }, [now]);

  // 1. Estado do Cabeçalho e Filtros
  const [mes, setMes] = useState<number>(now.getMonth() + 1);
  const [ano, setAno] = useState<number>(now.getFullYear());
  const selectedMonth = `${MESES_NOMES[mes - 1]} de ${ano}`;

  const nextMonthInfo = useMemo(() => {
    const d = new Date(ano, mes, 1);
    return {
      mes: d.getMonth() + 1,
      ano: d.getFullYear(),
      label: `${MESES_NOMES[d.getMonth()]} de ${d.getFullYear()}`,
      shortMes: MESES_NOMES[d.getMonth()].slice(0, 3).toLowerCase(),
      mesNome: MESES_NOMES[d.getMonth()],
    };
  }, [mes, ano]);

  const prevMonthInfo = useMemo(() => {
    const d = new Date(ano, mes - 2, 1);
    return { mes: d.getMonth() + 1, ano: d.getFullYear() };
  }, [mes, ano]);

  const [isMonthDropdownOpen, setIsMonthDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(2);

  // Dados Reais da API
  const [rawFixas, setRawFixas] = useState<TransacaoFixaResponse[]>([]);
  const [rawTransacoes, setRawTransacoes] = useState<TransacaoResponse[]>([]);
  const [rawPrevTransacoes, setRawPrevTransacoes] = useState<TransacaoResponse[]>([]);
  const [rawOrcamentos, setRawOrcamentos] = useState<OrcamentoResponse[]>([]);
  const [rawCategorias, setRawCategorias] = useState<CategoriaResponse[]>([]);
  const [rawContas, setRawContas] = useState<ContaResponse[]>([]);
  const [rawCartoes, setRawCartoes] = useState<CartaoCreditoResponse[]>([]);
  const [forecastOverrides, setForecastOverrides] = useState<
    Record<string, "Confirmado" | "Estimado">
  >({});
  const [refreshTick, setRefreshTick] = useState(0);

  const triggerReload = () => {
    setRefreshTick((prev) => prev + 1);
  };

  useEffect(() => {
    let active = true;

    Promise.all([
      transacoesFixasApi.listar(),
      transacoesApi.listar({ mes, ano }),
      transacoesApi.listar({ mes: prevMonthInfo.mes, ano: prevMonthInfo.ano }),
      orcamentosApi.listar(mes, ano),
      categoriasApi.listar(),
      contasApi.listar(),
      cartoesApi.listar(),
    ])
      .then(
        ([
          fixasRes,
          txRes,
          prevTxRes,
          orcRes,
          catRes,
          contasRes,
          cartoesRes,
        ]) => {
          if (!active) return;
          setRawFixas(fixasRes);
          setRawTransacoes(txRes);
          setRawPrevTransacoes(prevTxRes);
          setRawOrcamentos(orcRes);
          setRawCategorias(catRes);
          setRawContas(contasRes);
          setRawCartoes(cartoesRes);
        }
      )
      .catch((err) => {
        if (!active) return;
        setToastMessage(extractErrorInfo(err).message);
      });

    return () => {
      active = false;
    };
  }, [mes, ano, prevMonthInfo.mes, prevMonthInfo.ano, refreshTick]);

  // 2. Notificações derivadas dos compromissos fixos/orçamentos
  const notifications = useMemo(() => {
    const items: { id: string; title: string; desc: string; time: string; read: boolean }[] = [];
    rawFixas
      .filter((f) => f.ativa && f.tipo === "DESPESA")
      .slice(0, 2)
      .forEach((f) => {
        items.push({
          id: `nf-${f.id}`,
          title: `Compromisso dia ${String(f.diaVencimento).padStart(2, "0")}`,
          desc: `${f.descricao} (${f.valorMensal.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })})`,
          time: f.categoriaNome,
          read: false,
        });
      });
    rawOrcamentos.slice(0, 2).forEach((o) => {
      items.push({
        id: `no-${o.id}`,
        title: `Meta de ${o.categoriaNome}`,
        desc: `Você utilizou ${o.percentualUtilizado.toFixed(0)}% do limite planejado.`,
        time: selectedMonth,
        read: false,
      });
    });
    return items;
  }, [rawFixas, rawOrcamentos, selectedMonth]);

  // 3. Receitas e Despesas Fixas mapeadas
  const fixedIncomes: FixedEntry[] = useMemo(
    () =>
      rawFixas
        .filter((f) => f.tipo === "RECEITA" && f.ativa)
        .map((f) => ({
          id: f.id,
          description: f.descricao,
          amount: f.valorMensal,
          dueDay: f.diaVencimento,
          type: "income",
        })),
    [rawFixas]
  );

  const fixedExpenses: FixedEntry[] = useMemo(
    () =>
      rawFixas
        .filter((f) => f.tipo === "DESPESA" && f.ativa)
        .map((f) => ({
          id: f.id,
          description: f.descricao,
          amount: f.valorMensal,
          dueDay: f.diaVencimento,
          type: "expense",
        })),
    [rawFixas]
  );

  // Formulário Rápido de Receita Fixa
  const [incomeDesc, setIncomeDesc] = useState("");
  const [incomeAmount, setIncomeAmount] = useState("");
  const [incomeDueDay, setIncomeDueDay] = useState("Dia 10");

  // Formulário Rápido de Despesa Fixa
  const [expenseDesc, setExpenseDesc] = useState("");
  const [expenseAmount, setExpenseAmount] = useState("");
  const [expenseDueDay, setExpenseDueDay] = useState("Dia 10");

  // Modal de Receita / Despesa Fixa (Versão Mobile)
  const [fixedModalType, setFixedModalType] = useState<"income" | "expense" | null>(null);
  const [incomeCategoryId, setIncomeCategoryId] = useState("");
  const [expenseCategoryId, setExpenseCategoryId] = useState("");

  // Carrossel Mobile de Transações do Mês vs Previsão do Próximo Mês
  const [activeTxSlide, setActiveTxSlide] = useState<number>(0);
  const txCarouselRef = useRef<HTMLDivElement | null>(null);

  const handleTxCarouselScroll = () => {
    if (!txCarouselRef.current) return;
    const { scrollLeft, clientWidth } = txCarouselRef.current;
    const idx = Math.round(scrollLeft / (clientWidth * 0.85));
    setActiveTxSlide(Math.min(1, Math.max(0, idx)));
  };

  const scrollToTxSlide = (index: number) => {
    if (!txCarouselRef.current) return;
    const cardWidth = txCarouselRef.current.clientWidth * 0.9;
    txCarouselRef.current.scrollTo({
      left: index * cardWidth,
      behavior: "smooth",
    });
    setActiveTxSlide(index);
  };

  // Carrossel de Metas Individuais (Barras Horizontais)
  const [activeMetaIndex, setActiveMetaIndex] = useState<number>(0);
  const metaCarouselRef = useRef<HTMLDivElement | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  };

  // 4. Transações do Mês Atual mapeadas da API
  const transactions: Transaction[] = useMemo(
    () =>
      rawTransacoes.map((tx) => {
        const isInc = tx.tipo === "RECEITA";
        const parts = tx.dataTransacao.slice(0, 10).split("-");
        const shortM =
          parts.length === 3
            ? MESES_NOMES[Number(parts[1]) - 1]?.slice(0, 3).toLowerCase() ?? ""
            : "";
        const formattedDate = parts.length === 3 ? `${parts[2]} ${shortM}.` : tx.dataTransacao;
        return {
          id: tx.id,
          title: tx.descricao,
          category: tx.categoriaNome,
          date: formattedDate,
          amount: isInc ? tx.valor : -Math.abs(tx.valor),
          type: isInc ? "income" : "expense",
          color: isInc ? "#4DE8B3" : "#FF85A1",
        };
      }),
    [rawTransacoes]
  );

  // 5. Previsão do Próximo Mês derivada das Transações Fixas Ativas
  const forecastItems: ForecastItem[] = useMemo(
    () =>
      rawFixas
        .filter((f) => f.ativa)
        .map((f) => {
          const isInc = f.tipo === "RECEITA";
          const defaultStatus: "Confirmado" | "Estimado" = isInc ? "Confirmado" : "Estimado";
          return {
            id: f.id,
            title: f.descricao,
            category: f.categoriaNome,
            dueDate: `${String(f.diaVencimento).padStart(2, "0")} ${nextMonthInfo.shortMes}.`,
            amount: f.valorMensal,
            type: isInc ? "income" : "expense",
            status: forecastOverrides[f.id] ?? defaultStatus,
            dotColor: isInc ? "#4DE8B3" : "#FF85A1",
          };
        }),
    [rawFixas, nextMonthInfo.shortMes, forecastOverrides]
  );

  // 6. Distribuição Mensal (Gastos por Subcategoria) e Lista detalhada por Categoria
  const { categoriesSpending, categoryExpenses } = useMemo(() => {
    const despesasCats = rawCategorias.filter((c) => c.tipo === "DESPESA");
    const grouped: Record<string, CategoryExpenseItem[]> = {};
    const totals: Record<string, number> = {};

    despesasCats.forEach((c) => {
      grouped[c.id] = [];
      totals[c.id] = 0;
    });

    rawTransacoes
      .filter((tx) => tx.tipo === "DESPESA")
      .forEach((tx) => {
        if (!grouped[tx.categoriaId]) {
          grouped[tx.categoriaId] = [];
          totals[tx.categoriaId] = 0;
        }
        totals[tx.categoriaId] += tx.valor;
        const parts = tx.dataTransacao.slice(0, 10).split("-");
        const shortM =
          parts.length === 3
            ? MESES_NOMES[Number(parts[1]) - 1]?.slice(0, 3).toLowerCase() ?? ""
            : "";
        grouped[tx.categoriaId].push({
          id: tx.id,
          description: tx.descricao,
          amount: tx.valor,
          date: parts.length === 3 ? `${parts[2]} ${shortM}.` : tx.dataTransacao,
          paymentMethod: tx.cartaoNome
            ? `Cartão ${tx.cartaoNome}`
            : tx.contaNomeBanco
              ? `Conta ${tx.contaNomeBanco}`
              : "Conta",
        });
      });

    const totalAll = Object.values(totals).reduce((a, b) => a + b, 0) || 1;
    const spending: CategorySpending[] = despesasCats
      .map((c) => {
        const amt = totals[c.id] ?? 0;
        return {
          id: c.id,
          name: c.nome,
          amount: amt,
          percent: Math.round((amt / totalAll) * 100),
          color: c.corHex || "#9D4EDD",
        };
      })
      .filter((c) => c.amount > 0);

    return { categoriesSpending: spending, categoryExpenses: grouped };
  }, [rawCategorias, rawTransacoes]);

  // 7. Evolução por Categoria (Orçamentos reais + Mês Anterior real)
  const evolutionData: CategoryEvolution[] = useMemo(() => {
    const prevTotals: Record<string, number> = {};
    rawPrevTransacoes
      .filter((tx) => tx.tipo === "DESPESA")
      .forEach((tx) => {
        prevTotals[tx.categoriaId] = (prevTotals[tx.categoriaId] ?? 0) + tx.valor;
      });

    return rawOrcamentos.map((orc) => ({
      id: orc.categoriaId,
      name: orc.categoriaNome,
      current: orc.valorGasto,
      target: orc.limiteMensal,
      previous: prevTotals[orc.categoriaId] ?? 0,
    }));
  }, [rawOrcamentos, rawPrevTransacoes]);

  const handleMetaCarouselScroll = () => {
    if (!metaCarouselRef.current) return;
    const { scrollLeft, clientWidth } = metaCarouselRef.current;
    if (clientWidth === 0) return;
    const idx = Math.round(scrollLeft / clientWidth);
    setActiveMetaIndex(Math.min(Math.max(0, evolutionData.length - 1), Math.max(0, idx)));
  };

  const scrollToMeta = (index: number) => {
    if (!metaCarouselRef.current) return;
    const width = metaCarouselRef.current.clientWidth;
    metaCarouselRef.current.scrollTo({
      left: index * width,
      behavior: "smooth",
    });
    setActiveMetaIndex(index);
  };

  // Modal de Cadastrar Nova Meta de Gastos e Gerenciador de Categorias
  const [showNewGoalModal, setShowNewGoalModal] = useState(false);
  const [goalCategoryId, setGoalCategoryId] = useState("");
  const [goalTargetAmount, setGoalTargetAmount] = useState("");
  const [goalCurrentAmount, setGoalCurrentAmount] = useState("");
  const [goalPreviousAmount, setGoalPreviousAmount] = useState("");
  const [categoryManagerState, setCategoryManagerState] = useState<{
    open: boolean;
    openCreate: boolean;
  }>({ open: false, openCreate: false });

  const firstReceitaCatId =
    rawCategorias.find((c) => c.tipo === "RECEITA")?.id ?? "";
  const firstDespesaCatId =
    rawCategorias.find((c) => c.tipo === "DESPESA")?.id ?? "";
  const effectiveIncomeCategoryId = rawCategorias.some(
    (c) => c.id === incomeCategoryId && c.tipo === "RECEITA"
  )
    ? incomeCategoryId
    : firstReceitaCatId;
  const effectiveExpenseCategoryId = rawCategorias.some(
    (c) => c.id === expenseCategoryId && c.tipo === "DESPESA"
  )
    ? expenseCategoryId
    : firstDespesaCatId;
  const effectiveGoalCategoryId = rawCategorias.some(
    (c) => c.id === goalCategoryId && c.tipo === "DESPESA"
  )
    ? goalCategoryId
    : firstDespesaCatId;

  // Totais Consolidados de Metas
  const totalEvolutionCurrent = useMemo(
    () => evolutionData.reduce((acc, curr) => acc + curr.current, 0),
    [evolutionData]
  );
  const totalEvolutionTarget = useMemo(
    () => evolutionData.reduce((acc, curr) => acc + curr.target, 0),
    [evolutionData]
  );
  const totalEvolutionPrevious = useMemo(
    () => evolutionData.reduce((acc, curr) => acc + curr.previous, 0),
    [evolutionData]
  );

  // Modais
  const [showAllTransactionsModal, setShowAllTransactionsModal] = useState(false);
  const [modalFilter, setModalFilter] = useState<"all" | "income" | "expense">("all");
  const [showCalendarModal, setShowCalendarModal] = useState(false);
  const [selectedCalendarDay, setSelectedCalendarDay] = useState<number | null>(10);
  const [showDistributionMenu, setShowDistributionMenu] = useState(false);

  // Modal de Detalhes da Categoria de Gastos
  const [selectedCategoryModalId, setSelectedCategoryModalId] = useState<string | null>(null);
  const selectedCategoryModal: CategorySpending | null = useMemo(() => {
    if (!selectedCategoryModalId) return null;
    const found = categoriesSpending.find((c) => c.id === selectedCategoryModalId);
    if (found) return found;
    const rawCat = rawCategorias.find((c) => c.id === selectedCategoryModalId);
    if (!rawCat) return null;
    return {
      id: rawCat.id,
      name: rawCat.nome,
      amount: 0,
      percent: 0,
      color: rawCat.corHex || "#9D4EDD",
    };
  }, [selectedCategoryModalId, categoriesSpending, rawCategorias]);
  const [newExpenseDesc, setNewExpenseDesc] = useState("");
  const [newExpenseAmount, setNewExpenseAmount] = useState("");
  const [newExpensePaymentMethod, setNewExpensePaymentMethod] = useState("");

  const effectiveCatPaymentSource =
    newExpensePaymentMethod ||
    (rawContas[0]
      ? `conta:${rawContas[0].id}`
      : rawCartoes[0]
        ? `card:${rawCartoes[0].id}`
        : "");

  // Ações sobre a lista de gastos da categoria (API Real)
  const handleAddExpenseToCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCategoryModal) return;
    const cleanAmount = parseFloat(newExpenseAmount.replace(",", "."));
    if (!newExpenseDesc.trim() || isNaN(cleanAmount) || cleanAmount <= 0) {
      showToast("Preencha a descrição e um valor válido para o gasto.");
      return;
    }

    const isCard = effectiveCatPaymentSource.startsWith("card:");
    const targetId = effectiveCatPaymentSource.replace(/^(conta:|card:)/, "");
    if (!targetId) {
      showToast("Cadastre uma conta ou cartão para registrar o gasto.");
      return;
    }

    try {
      await transacoesApi.criar({
        tipo: "DESPESA",
        contaId: isCard ? null : targetId,
        cartaoCreditoId: isCard ? targetId : null,
        categoriaId: selectedCategoryModal.id,
        valor: cleanAmount,
        descricao: newExpenseDesc.trim(),
        dataTransacao: todayIsoDate(),
        status: isCard ? "PENDENTE" : "PAGO",
      });
      setNewExpenseDesc("");
      setNewExpenseAmount("");
      showToast(`Gasto adicionado a ${selectedCategoryModal.name}!`);
      triggerReload();
    } catch (err) {
      showToast(extractErrorInfo(err).message);
    }
  };

  const handleRemoveCategoryExpense = async (catId: string, expenseId: string) => {
    try {
      await transacoesApi.excluir(expenseId);
      showToast("Gasto removido.");
      triggerReload();
    } catch (err) {
      showToast(extractErrorInfo(err).message);
    }
  };

  // Criação ou Atualização de Meta de Gastos (POST/PUT /api/orcamentos)
  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTarget = parseFloat(goalTargetAmount.replace(",", "."));
    const targetCat = rawCategorias.find(
      (c) => c.id === effectiveGoalCategoryId && c.tipo === "DESPESA"
    );
    if (!targetCat || isNaN(cleanTarget) || cleanTarget <= 0) {
      showToast("Por favor, selecione a categoria e informe um teto de meta válido.");
      return;
    }

    try {
      const existingOrc = rawOrcamentos.find(
        (o) => o.categoriaId === targetCat.id
      );

      if (existingOrc) {
        await orcamentosApi.atualizar(existingOrc.id, {
          categoriaId: targetCat.id,
          mes,
          ano,
          limiteMensal: cleanTarget,
        });
        showToast(
          `Meta para "${targetCat.nome}" atualizada para ${formatCurrency(cleanTarget, false)}!`
        );
      } else {
        await orcamentosApi.criar({
          categoriaId: targetCat.id,
          mes,
          ano,
          limiteMensal: cleanTarget,
        });
        showToast(`Meta para "${targetCat.nome}" cadastrada com sucesso!`);
      }

      setGoalTargetAmount("");
      setGoalCurrentAmount("");
      setGoalPreviousAmount("");
      setShowNewGoalModal(false);
      triggerReload();
    } catch (err) {
      showToast(extractErrorInfo(err).message);
    }
  };

  // Estados de Hover interativo nos gráficos
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);

  // Cálculos dinâmicos
  const totalFixedIncomes = useMemo(
    () => fixedIncomes.reduce((acc, curr) => acc + curr.amount, 0),
    [fixedIncomes]
  );

  const totalFixedExpenses = useMemo(
    () => fixedExpenses.reduce((acc, curr) => acc + curr.amount, 0),
    [fixedExpenses]
  );

  const totalSpentCategories = useMemo(
    () => categoriesSpending.reduce((acc, curr) => acc + curr.amount, 0),
    [categoriesSpending]
  );

  // Formatação em Moeda segura
  const formatCurrency = (val: number, decimals = true) => {
    if (typeof val !== "number" || isNaN(val)) return decimals ? "R$ 0,00" : "R$ 0";
    return val.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
      minimumFractionDigits: decimals ? 2 : 0,
      maximumFractionDigits: decimals ? 2 : 0,
    });
  };

  // Submissão de Receita Fixa (POST /api/transacoes-fixas)
  const handleAddFixedIncome = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanAmount = parseFloat(incomeAmount.replace(",", "."));
    if (!incomeDesc.trim() || isNaN(cleanAmount) || cleanAmount <= 0) {
      showToast("Por favor, preencha a descrição e um valor válido.");
      return;
    }

    if (!effectiveIncomeCategoryId) {
      showToast("Nenhuma categoria de receita disponível.");
      return;
    }

    const dayNum = parseInt(incomeDueDay.replace(/\D/g, ""), 10) || 10;
    try {
      const created = await transacoesFixasApi.criar({
        categoriaId: effectiveIncomeCategoryId,
        tipo: "RECEITA",
        descricao: incomeDesc.trim(),
        valorMensal: cleanAmount,
        diaVencimento: dayNum,
        ativa: true,
      });
      setIncomeDesc("");
      setIncomeAmount("");
      setFixedModalType(null);
      showToast(`Receita fixa "${created.descricao}" adicionada com sucesso!`);
      triggerReload();
    } catch (err) {
      showToast(extractErrorInfo(err).message);
    }
  };

  // Submissão de Despesa Fixa (POST /api/transacoes-fixas)
  const handleAddFixedExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanAmount = parseFloat(expenseAmount.replace(",", "."));
    if (!expenseDesc.trim() || isNaN(cleanAmount) || cleanAmount <= 0) {
      showToast("Por favor, preencha a descrição e um valor válido.");
      return;
    }

    if (!effectiveExpenseCategoryId) {
      showToast("Nenhuma categoria de despesa disponível.");
      return;
    }

    const dayNum = parseInt(expenseDueDay.replace(/\D/g, ""), 10) || 10;
    try {
      const created = await transacoesFixasApi.criar({
        categoriaId: effectiveExpenseCategoryId,
        tipo: "DESPESA",
        descricao: expenseDesc.trim(),
        valorMensal: cleanAmount,
        diaVencimento: dayNum,
        ativa: true,
      });
      setExpenseDesc("");
      setExpenseAmount("");
      setFixedModalType(null);
      showToast(`Despesa fixa "${created.descricao}" adicionada com sucesso!`);
      triggerReload();
    } catch (err) {
      showToast(extractErrorInfo(err).message);
    }
  };

  // Alternar Status da Previsão
  const toggleForecastStatus = (id: string) => {
    const fc = forecastItems.find((item) => item.id === id);
    if (!fc) return;
    const nextStatus = fc.status === "Confirmado" ? "Estimado" : "Confirmado";
    setForecastOverrides((prev) => ({ ...prev, [id]: nextStatus }));
    showToast(`Status de "${fc.title}" alterado para ${nextStatus}.`);
  };

  const handleDeleteFixedEntry = async (id: string, desc: string) => {
    try {
      await transacoesFixasApi.excluir(id);
      showToast(`"${desc}" removida.`);
      triggerReload();
    } catch (err) {
      showToast(extractErrorInfo(err).message);
    }
  };

  const handleDeleteTransaction = async (id: string, title: string) => {
    try {
      await transacoesApi.excluir(id);
      showToast(`Transação "${title}" removida.`);
      triggerReload();
    } catch (err) {
      showToast(extractErrorInfo(err).message);
    }
  };

  // Transações filtradas para a busca
  const filteredTransactions = useMemo(() => {
    if (!searchQuery.trim()) return transactions;
    const q = searchQuery.toLowerCase();
    return transactions.filter(
      (tx) => tx.title.toLowerCase().includes(q) || tx.category.toLowerCase().includes(q)
    );
  }, [transactions, searchQuery]);

  // Separação em Despesas (Esquerda) e Receitas (Direita) + Totais e Saldo Final
  const expenseTransactions = useMemo(
    () => filteredTransactions.filter((tx) => tx.type === "expense"),
    [filteredTransactions]
  );

  const incomeTransactions = useMemo(
    () => filteredTransactions.filter((tx) => tx.type === "income"),
    [filteredTransactions]
  );

  const totalMonthlyExpenses = useMemo(
    () =>
      transactions
        .filter((tx) => tx.type === "expense")
        .reduce((acc, curr) => acc + Math.abs(curr.amount), 0),
    [transactions]
  );

  const totalMonthlyIncomes = useMemo(
    () =>
      transactions
        .filter((tx) => tx.type === "income")
        .reduce((acc, curr) => acc + Math.abs(curr.amount), 0),
    [transactions]
  );

  const monthlyFinalBalance = totalMonthlyIncomes - totalMonthlyExpenses;

  // Previsões filtradas para a busca
  const filteredForecast = useMemo(() => {
    if (!searchQuery.trim()) return forecastItems;
    const q = searchQuery.toLowerCase();
    return forecastItems.filter(
      (item) => item.title.toLowerCase().includes(q) || item.category.toLowerCase().includes(q)
    );
  }, [forecastItems, searchQuery]);

  // Separação da Previsão em Despesas (Esquerda) e Receitas (Direita) + Totais e Saldo Previsto
  const expenseForecast = useMemo(
    () => filteredForecast.filter((fc) => fc.type === "expense"),
    [filteredForecast]
  );

  const incomeForecast = useMemo(
    () => filteredForecast.filter((fc) => fc.type === "income"),
    [filteredForecast]
  );

  const totalForecastExpenses = useMemo(
    () =>
      forecastItems
        .filter((fc) => fc.type === "expense")
        .reduce((acc, curr) => acc + Math.abs(curr.amount), 0),
    [forecastItems]
  );

  const totalForecastIncomes = useMemo(
    () =>
      forecastItems
        .filter((fc) => fc.type === "income")
        .reduce((acc, curr) => acc + Math.abs(curr.amount), 0),
    [forecastItems]
  );

  const forecastFinalBalance = totalForecastIncomes - totalForecastExpenses;

  // Gráfico Donut de Distribuição SVG
  const radius = 70;
  const strokeWidth = 18;
  const circumference = 2 * Math.PI * radius;

  const donutSegments = useMemo(() => {
    return categoriesSpending.reduce<
      (CategorySpending & {
        strokeDasharray: string;
        strokeDashoffset: number;
        acc: number;
      })[]
    >((list, cat) => {
      const prevAcc = list.length > 0 ? list[list.length - 1].acc : 0;
      const fraction = totalSpentCategories > 0 ? cat.amount / totalSpentCategories : 0;
      const strokeDasharray = `${fraction * circumference} ${circumference}`;
      const strokeDashoffset = -prevAcc * circumference;
      list.push({
        ...cat,
        strokeDasharray,
        strokeDashoffset,
        acc: prevAcc + fraction,
      });
      return list;
    }, []);
  }, [categoriesSpending, totalSpentCategories, circumference]);

  return (
    <div className="max-w-[1240px] w-full mx-auto space-y-6 md:space-y-7 pb-12 select-none relative overflow-x-hidden">
      {/* TOAST FLUTUANTE */}
      {toastMessage && (
        <div className="fixed bottom-20 md:bottom-6 left-4 right-4 md:left-auto md:right-6 z-50 flex items-center justify-between gap-3 bg-[#1A162B] border border-[#D6B2FF]/30 text-white px-4 py-3 rounded-xl shadow-2xl shadow-purple-950/60 transition-all">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 size={18} className="text-[#4DE8B3] shrink-0" />
            <span className="text-xs font-medium">{toastMessage}</span>
          </div>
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
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-widest text-zinc-500 block mb-1">
              {new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" }).toUpperCase()}
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight leading-tight">
              Planejamento Financeiro
            </h1>
          </div>

          {/* Botão de Notificações no Mobile (alinhado ao topo direito do título) */}
          <div className="md:hidden relative shrink-0">
            <button
              type="button"
              onClick={() => {
                setShowNotifications(!showNotifications);
                setUnreadNotifications(0);
              }}
              aria-label="Notificações"
              className="min-w-[44px] min-h-[44px] w-11 h-11 rounded-xl bg-[#131024] border border-white/10 flex items-center justify-center text-zinc-300 hover:text-white hover:border-white/20 transition-all relative cursor-pointer"
            >
              <Bell size={18} />
              {unreadNotifications > 0 && (
                <span className="w-2.5 h-2.5 rounded-full bg-[#4DE8B3] absolute top-2.5 right-2.5 ring-2 ring-[#131024]" />
              )}
            </button>
          </div>
        </div>

        {/* Ações da Direita (Busca Compacta + Notificações Desktop + Seletor de Mês) */}
        <div className="flex items-center gap-2 sm:gap-3 relative w-full md:w-auto">
          {/* Campo de Busca Compacto no Mobile para não gerar folga lateral */}
          <div className="relative flex-1 min-w-0 md:flex-initial">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar..."
              className="w-full md:w-48 lg:w-56 min-h-[44px] bg-[#131024] border border-white/10 rounded-xl pl-8 pr-7 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#D6B2FF]/50 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Botão de Notificações Desktop */}
          <div className="hidden md:block relative shrink-0">
            <button
              type="button"
              onClick={() => {
                setShowNotifications(!showNotifications);
                setUnreadNotifications(0);
              }}
              aria-label="Notificações"
              className="min-w-[44px] min-h-[44px] w-11 h-11 rounded-xl bg-[#131024] border border-white/10 flex items-center justify-center text-zinc-300 hover:text-white hover:border-white/20 transition-all relative cursor-pointer"
            >
              <Bell size={18} />
              {unreadNotifications > 0 && (
                <span className="w-2.5 h-2.5 rounded-full bg-[#4DE8B3] absolute top-2.5 right-2.5 ring-2 ring-[#131024]" />
              )}
            </button>
          </div>

          {/* Popover de Notificações */}
          {showNotifications && (
            <div className="fixed md:absolute left-4 right-4 md:left-auto md:right-0 top-36 md:top-13 md:w-80 glass-popover rounded-2xl p-4 z-40 space-y-3">
              <div className="flex items-center justify-between pb-2.5 glass-header">
                <h3 className="text-xs font-semibold text-white uppercase tracking-wider">
                  Alertas do Planejamento
                </h3>
                <button
                  type="button"
                  onClick={() => setShowNotifications(false)}
                  aria-label="Fechar alertas"
                  className="glass-close-btn"
                >
                  <X size={14} />
                </button>
              </div>
              <div className="divide-y divide-white/[0.06]">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className="py-2.5 px-2 rounded-lg hover:bg-white/[0.03] transition-colors space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#D6B2FF]">{n.title}</span>
                      <span className="text-[10px] text-zinc-500">{n.time}</span>
                    </div>
                    <p className="text-[11px] text-zinc-300 leading-snug">{n.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Seletor de Mês (Lilás conforme protótipo) */}
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setIsMonthDropdownOpen(!isMonthDropdownOpen)}
              className="min-h-[44px] bg-[#D6B2FF] text-[#0B0914] hover:bg-[#c79efc] px-3 sm:px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors shadow-sm"
            >
              <Calendar size={15} className="shrink-0" />
              <span className="truncate max-w-[110px] sm:max-w-none">{selectedMonth}</span>
              <ChevronDown
                size={15}
                className={`shrink-0 transition-transform duration-200 ${isMonthDropdownOpen ? "rotate-180" : ""
                  }`}
              />
            </button>

            {/* Menu Dropdown de Meses */}
            {isMonthDropdownOpen && (
              <div className="absolute right-0 top-12 w-48 bg-[#131024] border border-white/10 rounded-xl p-1.5 shadow-2xl z-40">
                {monthOptions.map((opt) => (
                  <button
                    key={opt.label}
                    onClick={() => {
                      setMes(opt.mes);
                      setAno(opt.ano);
                      setIsMonthDropdownOpen(false);
                      showToast(`Período alterado para ${opt.label}`);
                    }}
                    className={`w-full text-left px-3 py-2 text-xs rounded-lg transition-colors cursor-pointer ${selectedMonth === opt.label
                        ? "bg-[#D6B2FF] text-[#0B0914] font-semibold"
                        : "text-zinc-300 hover:bg-white/5"
                      }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* 2. ENTRADAS FIXAS RÁPIDAS (Linha 1) */}
      {/* Versão Mobile: Dois botões lado a lado que abrem um box/modal */}
      <div className="grid grid-cols-2 gap-3 md:hidden">
        <button
          type="button"
          onClick={() => setFixedModalType("income")}
          className="min-h-[76px] rounded-2xl border border-[#4DE8B3]/25 bg-[#131024] hover:bg-[#19152B] p-3.5 flex flex-col justify-between text-left transition-all active:scale-[0.98] cursor-pointer shadow-lg"
        >
          <div className="flex items-center justify-between w-full">
            <div className="w-8 h-8 rounded-xl bg-[#10E59B]/15 border border-[#10E59B]/30 flex items-center justify-center text-[#4DE8B3]">
              <Wallet size={16} />
            </div>
            <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#4DE8B3] bg-[#4DE8B3]/10 px-2 py-0.5 rounded-full">
              <Plus size={11} />
              Nova
            </span>
          </div>
          <div className="mt-2">
            <span className="text-[11px] font-medium text-zinc-400 block leading-tight">
              Receitas Fixas
            </span>
            <span className="text-sm font-bold text-[#4DE8B3] block mt-0.5">
              + {formatCurrency(totalFixedIncomes, false)}
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setFixedModalType("expense")}
          className="min-h-[76px] rounded-2xl border border-[#FF85A1]/25 bg-[#131024] hover:bg-[#19152B] p-3.5 flex flex-col justify-between text-left transition-all active:scale-[0.98] cursor-pointer shadow-lg"
        >
          <div className="flex items-center justify-between w-full">
            <div className="w-8 h-8 rounded-xl bg-[#FF85A1]/15 border border-[#FF85A1]/30 flex items-center justify-center text-[#FF85A1]">
              <ArrowLeftRight size={16} />
            </div>
            <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#FF85A1] bg-[#FF85A1]/10 px-2 py-0.5 rounded-full">
              <Plus size={11} />
              Nova
            </span>
          </div>
          <div className="mt-2">
            <span className="text-[11px] font-medium text-zinc-400 block leading-tight">
              Despesas Fixas
            </span>
            <span className="text-sm font-bold text-[#FF85A1] block mt-0.5">
              - {formatCurrency(totalFixedExpenses, false)}
            </span>
          </div>
        </button>
      </div>

      {/* Versão Desktop/Tablet: Cards completos com formulário inline */}
      <div className="hidden md:grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Card: Receitas Fixas */}
        <div className="rounded-2xl border border-white/5 bg-[#131024] p-5 shadow-lg relative overflow-hidden flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#10E59B]/10 border border-[#10E59B]/25 flex items-center justify-center text-[#4DE8B3]">
                <Wallet size={20} />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-white">Receitas Fixas</h2>
                <p className="text-xs text-zinc-400">Entradas recorrentes mensais</p>
              </div>
            </div>
            <div className="text-right">
              <span className="text-base sm:text-lg font-bold text-[#4DE8B3]">
                + {formatCurrency(totalFixedIncomes, false)}
              </span>
            </div>
          </div>

          {/* Formulário Inline de Receita */}
          <form
            onSubmit={handleAddFixedIncome}
            className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end pt-2 border-t border-white/5"
          >
            <div className="sm:col-span-4 space-y-1">
              <label className="text-[11px] text-zinc-400 font-medium block">Descrição</label>
              <input
                type="text"
                value={incomeDesc}
                onChange={(e) => setIncomeDesc(e.target.value)}
                placeholder="Ex.: Salário"
                className="w-full bg-[#19152B] border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#4DE8B3] transition-colors h-[38px]"
              />
            </div>
            <div className="sm:col-span-3 space-y-1">
              <label className="text-[11px] text-zinc-400 font-medium block">Valor mensal</label>
              <input
                type="text"
                value={incomeAmount}
                onChange={(e) => setIncomeAmount(e.target.value)}
                placeholder="R$ 0,00"
                className="w-full bg-[#19152B] border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#4DE8B3] transition-colors h-[38px]"
              />
            </div>
            <div className="sm:col-span-2 space-y-1">
              <label className="text-[11px] text-zinc-400 font-medium block">Vencimento</label>
              <select
                value={incomeDueDay}
                onChange={(e) => setIncomeDueDay(e.target.value)}
                className="w-full bg-[#19152B] border border-white/10 rounded-xl px-2 py-2 text-xs text-zinc-300 focus:outline-none focus:border-[#4DE8B3] transition-colors h-[38px] cursor-pointer"
              >
                <option value="Dia 01">Dia 01</option>
                <option value="Dia 05">Dia 05</option>
                <option value="Dia 10">Dia 10</option>
                <option value="Dia 15">Dia 15</option>
                <option value="Dia 20">Dia 20</option>
                <option value="Dia 25">Dia 25</option>
              </select>
            </div>
            <div className="sm:col-span-3">
              <button
                type="submit"
                className="w-full bg-[#4DE8B3] hover:bg-[#3cdca4] text-[#0B0914] font-semibold text-xs px-3 py-2 rounded-xl transition-all flex items-center justify-center gap-1 h-[38px] cursor-pointer shadow-sm active:scale-95"
              >
                <Plus size={15} />
                <span>Adicionar</span>
              </button>
            </div>
          </form>
        </div>

        {/* Card: Despesas Fixas */}
        <div className="rounded-2xl border border-white/5 bg-[#131024] p-5 shadow-lg relative overflow-hidden flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#FF85A1]/10 border border-[#FF85A1]/25 flex items-center justify-center text-[#FF85A1]">
                <ArrowLeftRight size={20} />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-white">Despesas Fixas</h2>
                <p className="text-xs text-zinc-400">Compromissos recorrentes mensais</p>
              </div>
            </div>
            <div className="text-right">
              <span className="text-base sm:text-lg font-bold text-[#FF85A1]">
                - {formatCurrency(totalFixedExpenses, false)}
              </span>
            </div>
          </div>



          {/* Formulário Inline de Despesa */}
          <form
            onSubmit={handleAddFixedExpense}
            className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end pt-2 border-t border-white/5"
          >
            <div className="sm:col-span-4 space-y-1">
              <label className="text-[11px] text-zinc-400 font-medium block">Descrição</label>
              <input
                type="text"
                value={expenseDesc}
                onChange={(e) => setExpenseDesc(e.target.value)}
                placeholder="Ex.: Aluguel"
                className="w-full bg-[#19152B] border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#FF85A1] transition-colors h-[38px]"
              />
            </div>
            <div className="sm:col-span-3 space-y-1">
              <label className="text-[11px] text-zinc-400 font-medium block">Valor mensal</label>
              <input
                type="text"
                value={expenseAmount}
                onChange={(e) => setExpenseAmount(e.target.value)}
                placeholder="R$ 0,00"
                className="w-full bg-[#19152B] border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#FF85A1] transition-colors h-[38px]"
              />
            </div>
            <div className="sm:col-span-2 space-y-1">
              <label className="text-[11px] text-zinc-400 font-medium block">Vencimento</label>
              <select
                value={expenseDueDay}
                onChange={(e) => setExpenseDueDay(e.target.value)}
                className="w-full bg-[#19152B] border border-white/10 rounded-xl px-2 py-2 text-xs text-zinc-300 focus:outline-none focus:border-[#FF85A1] transition-colors h-[38px] cursor-pointer"
              >
                <option value="Dia 01">Dia 01</option>
                <option value="Dia 05">Dia 05</option>
                <option value="Dia 10">Dia 10</option>
                <option value="Dia 15">Dia 15</option>
                <option value="Dia 20">Dia 20</option>
                <option value="Dia 25">Dia 25</option>
              </select>
            </div>
            <div className="sm:col-span-3">
              <button
                type="submit"
                className="w-full bg-[#FF85A1] hover:bg-[#ff7091] text-[#0B0914] font-semibold text-xs px-3 py-2 rounded-xl transition-all flex items-center justify-center gap-1 h-[38px] cursor-pointer shadow-sm active:scale-95"
              >
                <Plus size={15} />
                <span>Adicionar</span>
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* 3. TRANSAÇÕES DO MÊS E PREVISÃO FUTURA (Carrossel no Mobile / Grid no Desktop) */}
      <div className="space-y-2.5">
        <div
          ref={txCarouselRef}
          onScroll={handleTxCarouselScroll}
          className="flex lg:grid lg:grid-cols-2 gap-3.5 lg:gap-5 overflow-x-auto lg:overflow-visible snap-x snap-mandatory scroll-smooth [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
        >
        {/* Card: Transações do Mês Atual */}
        <div className="w-[92%] sm:w-[88%] lg:w-auto shrink-0 snap-center rounded-2xl border border-white/5 bg-[#131024] p-3.5 sm:p-5 shadow-lg flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div>
              <span className="text-[10px] font-semibold tracking-wider text-zinc-500 uppercase block">
                {selectedMonth}
              </span>
              <h3 className="text-base font-bold text-white tracking-tight">
                Transações do Mês Atual
              </h3>
            </div>
            <button
              onClick={() => setShowAllTransactionsModal(true)}
              className="text-xs font-semibold text-zinc-400 hover:text-white flex items-center gap-1 cursor-pointer transition-colors"
            >
              <span>Ver todas</span>
              <ArrowRight size={14} />
            </button>
          </div>

          {/* Barra de Saldo Final no Topo */}
          <div className="bg-[#19152B]/90 rounded-xl px-3 py-2 flex items-center justify-between gap-2 border border-white/[0.06] mb-2.5">
            <span className="text-xs font-medium text-zinc-400">Saldo final do mês</span>
            <div className="flex items-center gap-2">
              {monthlyFinalBalance < 0 && (
                <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-red-500/15 border border-red-500/30 text-[10px] font-semibold text-red-400">
                  Saldo negativo
                </span>
              )}
              <span
                className={`text-sm font-bold ${monthlyFinalBalance >= 0 ? "text-[#4DE8B3]" : "text-red-400"
                  }`}
              >
                {monthlyFinalBalance >= 0
                  ? `+ ${formatCurrency(monthlyFinalBalance)}`
                  : `- ${formatCurrency(Math.abs(monthlyFinalBalance))}`}
              </span>
            </div>
          </div>

          {/* Duas Tabelas Lado a Lado sem folga interna: Despesas (Esquerda) e Receitas (Direita) */}
          <div className="grid grid-cols-2 border border-white/[0.07] rounded-xl bg-[#19152B]/40 overflow-hidden divide-x divide-white/[0.07]">
            {/* LADO ESQUERDO: TABELA DE DESPESAS */}
            <div className="min-w-0 flex flex-col">
              {/* Total de Despesas em cima da tabela */}
              <div className="px-2.5 py-2 bg-[#FF85A1]/[0.08] border-b border-white/[0.07] flex items-center justify-between gap-1">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#FF85A1] shrink-0" />
                  <span className="text-[11px] sm:text-xs font-semibold text-zinc-200 truncate">
                    Despesas
                  </span>
                </div>
                <span className="text-[11px] sm:text-xs font-bold text-[#FF85A1] whitespace-nowrap shrink-0">
                  - {formatCurrency(totalMonthlyExpenses, false)}
                </span>
              </div>

              {/* Tabela de Despesas sem folga */}
              <table className="w-full table-fixed text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/[0.05] text-[9px] sm:text-[10px] uppercase tracking-wider text-zinc-500">
                    <th className="py-1.5 pl-2.5 pr-1 font-semibold w-[62%]">Descrição</th>
                    <th className="py-1.5 pl-1 pr-2.5 font-semibold text-right w-[38%]">Valor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.04]">
                  {expenseTransactions.map((tx) => (
                    <tr
                      key={tx.id}
                      onClick={() => {
                        const cat = categoriesSpending.find(
                          (c) =>
                            c.name.toLowerCase().includes(tx.category.toLowerCase()) ||
                            tx.category.toLowerCase().includes(c.name.toLowerCase()) ||
                            c.id.toLowerCase().includes(tx.category.toLowerCase())
                        );
                        if (cat) setSelectedCategoryModalId(cat.id);
                      }}
                      title={`Clique para ver os gastos de ${tx.category}`}
                      className="hover:bg-white/[0.04] transition-colors cursor-pointer group"
                    >
                      <td className="py-1.5 pl-2.5 pr-1 min-w-0">
                        <p className="text-[11px] sm:text-xs font-medium text-white truncate group-hover:text-[#FF85A1] transition-colors leading-tight">
                          {tx.title}
                        </p>
                        <span className="text-[9px] sm:text-[10px] text-zinc-500 block truncate leading-tight">
                          {tx.category}
                        </span>
                      </td>
                      <td className="py-1.5 pl-1 pr-2.5 text-right whitespace-nowrap align-middle">
                        <span className="text-[11px] sm:text-xs font-semibold text-[#FF85A1]">
                          -{formatCurrency(Math.abs(tx.amount), false)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* LADO DIREITO: TABELA DE RECEITAS */}
            <div className="min-w-0 flex flex-col">
              {/* Total de Receitas em cima da tabela */}
              <div className="px-2.5 py-2 bg-[#4DE8B3]/[0.08] border-b border-white/[0.07] flex items-center justify-between gap-1">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#4DE8B3] shrink-0" />
                  <span className="text-[11px] sm:text-xs font-semibold text-zinc-200 truncate">
                    Receitas
                  </span>
                </div>
                <span className="text-[11px] sm:text-xs font-bold text-[#4DE8B3] whitespace-nowrap shrink-0">
                  + {formatCurrency(totalMonthlyIncomes, false)}
                </span>
              </div>

              {/* Tabela de Receitas sem folga */}
              <table className="w-full table-fixed text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/[0.05] text-[9px] sm:text-[10px] uppercase tracking-wider text-zinc-500">
                    <th className="py-1.5 pl-2.5 pr-1 font-semibold w-[62%]">Descrição</th>
                    <th className="py-1.5 pl-1 pr-2.5 font-semibold text-right w-[38%]">Valor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.04]">
                  {incomeTransactions.map((tx) => (
                    <tr
                      key={tx.id}
                      onClick={() => setShowAllTransactionsModal(true)}
                      className="hover:bg-white/[0.04] transition-colors cursor-pointer group"
                    >
                      <td className="py-1.5 pl-2.5 pr-1 min-w-0">
                        <p className="text-[11px] sm:text-xs font-medium text-white truncate group-hover:text-[#4DE8B3] transition-colors leading-tight">
                          {tx.title}
                        </p>
                        <span className="text-[9px] sm:text-[10px] text-zinc-500 block truncate leading-tight">
                          {tx.category}
                        </span>
                      </td>
                      <td className="py-1.5 pl-1 pr-2.5 text-right whitespace-nowrap align-middle">
                        <span className="text-[11px] sm:text-xs font-semibold text-[#4DE8B3]">
                          +{formatCurrency(Math.abs(tx.amount), false)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Card: Previsão do Próximo Mês */}
        <div className="w-[92%] sm:w-[88%] lg:w-auto shrink-0 snap-center rounded-2xl border border-white/5 bg-[#131024] p-3.5 sm:p-5 shadow-lg flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div>
              <span className="text-[10px] font-semibold tracking-wider text-zinc-500 uppercase block">
                {nextMonthInfo.label}
              </span>
              <h3 className="text-base font-bold text-white tracking-tight">
                Previsão do Próximo Mês
              </h3>
            </div>
            <button
              onClick={() => setShowCalendarModal(true)}
              className="text-xs font-semibold text-zinc-400 hover:text-white flex items-center gap-1 cursor-pointer transition-colors"
            >
              <span>Ver calendário</span>
              <ArrowRight size={14} />
            </button>
          </div>

          {/* Barra de Saldo Final Previsto no Topo */}
          <div className="bg-[#19152B]/90 rounded-xl px-3 py-2 flex items-center justify-between gap-2 border border-white/[0.06] mb-2.5">
            <span className="text-xs font-medium text-zinc-400">Saldo final previsto</span>
            <div className="flex items-center gap-2">
              {forecastFinalBalance < 0 && (
                <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-red-500/15 border border-red-500/30 text-[10px] font-semibold text-red-400">
                  Saldo negativo
                </span>
              )}
              <span
                className={`text-sm font-bold ${
                  forecastFinalBalance >= 0 ? "text-[#4DE8B3]" : "text-red-400"
                }`}
              >
                {forecastFinalBalance >= 0
                  ? `+ ${formatCurrency(forecastFinalBalance)}`
                  : `- ${formatCurrency(Math.abs(forecastFinalBalance))}`}
              </span>
            </div>
          </div>

          {/* Duas Tabelas Lado a Lado sem folga interna: Despesas (Esquerda) e Receitas (Direita) */}
          <div className="grid grid-cols-2 border border-white/[0.07] rounded-xl bg-[#19152B]/40 overflow-hidden divide-x divide-white/[0.07]">
            {/* LADO ESQUERDO: TABELA DE DESPESAS PREVISTAS */}
            <div className="min-w-0 flex flex-col">
              {/* Total de Despesas em cima da tabela */}
              <div className="px-2.5 py-2 bg-[#FF85A1]/[0.08] border-b border-white/[0.07] flex items-center justify-between gap-1">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#FF85A1] shrink-0" />
                  <span className="text-[11px] sm:text-xs font-semibold text-zinc-200 truncate">
                    Despesas
                  </span>
                </div>
                <span className="text-[11px] sm:text-xs font-bold text-[#FF85A1] whitespace-nowrap shrink-0">
                  - {formatCurrency(totalForecastExpenses, false)}
                </span>
              </div>

              {/* Tabela de Despesas Previstas sem folga */}
              <table className="w-full table-fixed text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/[0.05] text-[9px] sm:text-[10px] uppercase tracking-wider text-zinc-500">
                    <th className="py-1.5 pl-2.5 pr-1 font-semibold w-[62%]">Descrição</th>
                    <th className="py-1.5 pl-1 pr-2.5 font-semibold text-right w-[38%]">Valor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.04]">
                  {expenseForecast.map((fc) => (
                    <tr
                      key={fc.id}
                      onClick={() => toggleForecastStatus(fc.id)}
                      title={`Status: ${fc.status} (clique para alternar)`}
                      className="hover:bg-white/[0.04] transition-colors cursor-pointer group"
                    >
                      <td className="py-1.5 pl-2.5 pr-1 min-w-0">
                        <p className="text-[11px] sm:text-xs font-medium text-white truncate group-hover:text-[#FF85A1] transition-colors leading-tight">
                          {fc.title}
                        </p>
                        <span className="text-[9px] sm:text-[10px] text-zinc-500 block truncate leading-tight">
                          {fc.dueDate} • {fc.status}
                        </span>
                      </td>
                      <td className="py-1.5 pl-1 pr-2.5 text-right whitespace-nowrap align-middle">
                        <span className="text-[11px] sm:text-xs font-semibold text-[#FF85A1]">
                          -{formatCurrency(Math.abs(fc.amount), false)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* LADO DIREITO: TABELA DE RECEITAS PREVISTAS */}
            <div className="min-w-0 flex flex-col">
              {/* Total de Receitas em cima da tabela */}
              <div className="px-2.5 py-2 bg-[#4DE8B3]/[0.08] border-b border-white/[0.07] flex items-center justify-between gap-1">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#4DE8B3] shrink-0" />
                  <span className="text-[11px] sm:text-xs font-semibold text-zinc-200 truncate">
                    Receitas
                  </span>
                </div>
                <span className="text-[11px] sm:text-xs font-bold text-[#4DE8B3] whitespace-nowrap shrink-0">
                  + {formatCurrency(totalForecastIncomes, false)}
                </span>
              </div>

              {/* Tabela de Receitas Previstas sem folga */}
              <table className="w-full table-fixed text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/[0.05] text-[9px] sm:text-[10px] uppercase tracking-wider text-zinc-500">
                    <th className="py-1.5 pl-2.5 pr-1 font-semibold w-[62%]">Descrição</th>
                    <th className="py-1.5 pl-1 pr-2.5 font-semibold text-right w-[38%]">Valor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.04]">
                  {incomeForecast.map((fc) => (
                    <tr
                      key={fc.id}
                      onClick={() => toggleForecastStatus(fc.id)}
                      title={`Status: ${fc.status} (clique para alternar)`}
                      className="hover:bg-white/[0.04] transition-colors cursor-pointer group"
                    >
                      <td className="py-1.5 pl-2.5 pr-1 min-w-0">
                        <p className="text-[11px] sm:text-xs font-medium text-white truncate group-hover:text-[#4DE8B3] transition-colors leading-tight">
                          {fc.title}
                        </p>
                        <span className="text-[9px] sm:text-[10px] text-zinc-500 block truncate leading-tight">
                          {fc.dueDate} • {fc.status}
                        </span>
                      </td>
                      <td className="py-1.5 pl-1 pr-2.5 text-right whitespace-nowrap align-middle">
                        <span className="text-[11px] sm:text-xs font-semibold text-[#4DE8B3]">
                          +{formatCurrency(Math.abs(fc.amount), false)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        </div>

        {/* Indicadores de Página do Carrossel (Exclusivo Mobile/Tablet) */}
        <div className="flex lg:hidden items-center justify-center gap-2 pt-0.5">
          {[
            { idx: 0, label: "Mês Atual" },
            { idx: 1, label: "Próximo Mês" },
          ].map((slide) => (
            <button
              key={slide.idx}
              type="button"
              onClick={() => scrollToTxSlide(slide.idx)}
              aria-label={`Ir para ${slide.label}`}
              className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                activeTxSlide === slide.idx
                  ? "w-6 bg-[#D6B2FF]"
                  : "w-1.5 bg-white/20 hover:bg-white/40"
              }`}
            />
          ))}
        </div>
      </div>

      {/* DIVISOR VISUAL ENTRE SEÇÃO DE TABELAS E SEÇÃO DE GRÁFICOS */}
      <div className="pt-2 pb-1 space-y-3">
        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-gradient-to-r from-transparent via-white/15 to-[#D6B2FF]/40" />
          <div className="flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#131024] border border-[#D6B2FF]/25 text-[10px] font-semibold uppercase tracking-widest text-[#D6B2FF] shadow-sm">
            <TrendingUp size={12} className="text-[#D6B2FF]" />
            <span>Análise & Gráficos</span>
          </div>
          <div className="h-px flex-1 bg-gradient-to-l from-transparent via-white/15 to-[#D6B2FF]/40" />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-1.5 h-5 rounded-full bg-[#D6B2FF]" />
            <div>
              <h2 className="text-sm sm:text-base font-bold text-white tracking-tight leading-tight">
                Distribuição e Evolução por Categoria
              </h2>
              <p className="text-[11px] text-zinc-400">
                Proporção dos seus gastos no mês e comparativo com suas metas
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setCategoryManagerState({ open: true, openCreate: false })
              }
              className="glass-btn-secondary min-h-[38px] px-3 py-1.5 text-xs inline-flex items-center gap-1.5"
            >
              <Tag size={13} className="text-[#D6B2FF]" />
              <span>Minhas Categorias</span>
            </button>
            <button
              type="button"
              onClick={() =>
                setCategoryManagerState({ open: true, openCreate: true })
              }
              className="glass-btn-primary min-h-[38px] px-3 py-1.5 text-xs inline-flex items-center gap-1"
            >
              <Plus size={14} strokeWidth={2.5} />
              <span>Nova Categoria</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4. DISTRIBUIÇÃO E EVOLUÇÃO COMPARATIVA (Linha 3) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Card: Gastos por Subcategoria (Donut Chart) */}
        <div className="lg:col-span-5 rounded-2xl border border-white/5 bg-[#131024] p-5 sm:p-6 shadow-lg flex flex-col justify-between relative">
          <div>
            <div className="flex items-center justify-between mb-5">
              <div>
                <span className="text-[10px] font-semibold tracking-wider text-zinc-500 uppercase block">
                  Distribuição Mensal
                </span>
                <h3 className="text-base font-bold text-white tracking-tight">
                  Gastos por Subcategoria
                </h3>
              </div>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowDistributionMenu(!showDistributionMenu)}
                  aria-label="Opções"
                  className="text-zinc-400 hover:text-white p-1 rounded-lg hover:bg-white/5 transition-colors cursor-pointer"
                >
                  <MoreHorizontal size={18} />
                </button>
                {showDistributionMenu && (
                  <div className="absolute right-0 top-8 w-44 bg-[#19152B] border border-white/10 rounded-xl p-1.5 shadow-2xl z-30">
                    <button
                      onClick={() => {
                        setShowDistributionMenu(false);
                        showToast("Dados exportados para CSV com sucesso!");
                      }}
                      className="w-full text-left px-3 py-2 text-xs text-zinc-300 hover:text-white hover:bg-white/5 rounded-lg flex items-center gap-2 cursor-pointer"
                    >
                      <FileSpreadsheet size={14} className="text-[#4DE8B3]" />
                      Exportar dados
                    </button>
                    <button
                      onClick={() => {
                        setShowDistributionMenu(false);
                        if (categoriesSpending[0]) {
                          setSelectedCategoryModalId(categoriesSpending[0].id);
                        }
                      }}
                      className="w-full text-left px-3 py-2 text-xs text-zinc-300 hover:text-white hover:bg-white/5 rounded-lg flex items-center gap-2 cursor-pointer"
                    >
                      <AlertCircle size={14} className="text-[#D6B2FF]" />
                      Ver detalhes de gastos
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Layout em 2 colunas: Donut e Legenda */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
              {/* Gráfico Donut SVG */}
              <div className="sm:col-span-5 flex justify-center items-center relative">
                <div className="relative w-44 h-44 flex items-center justify-center">
                  <svg className="w-full h-full -rotate-90" viewBox="0 0 180 180">
                    {/* Anel de fundo escuro */}
                    <circle
                      cx="90"
                      cy="90"
                      r={radius}
                      fill="none"
                      stroke="#1C1832"
                      strokeWidth={strokeWidth}
                    />

                    {/* Fatias das Categorias */}
                    {donutSegments.map((segment) => {
                      const isHovered = hoveredCategory === segment.id;
                      return (
                        <circle
                          key={segment.id}
                          cx="90"
                          cy="90"
                          r={radius}
                          fill="none"
                          stroke={segment.color}
                          strokeWidth={isHovered ? strokeWidth + 4 : strokeWidth}
                          strokeDasharray={segment.strokeDasharray}
                          strokeDashoffset={segment.strokeDashoffset}
                          className="transition-all duration-300 cursor-pointer"
                          style={{
                            opacity: hoveredCategory && !isHovered ? 0.35 : 1,
                            filter: isHovered ? `drop-shadow(0 0 8px ${segment.color})` : "none",
                          }}
                          onMouseEnter={() => setHoveredCategory(segment.id)}
                          onMouseLeave={() => setHoveredCategory(null)}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedCategoryModalId(segment.id);
                          }}
                        />
                      );
                    })}
                  </svg>

                  {/* Texto Central do Donut */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-[11px] text-zinc-400 font-medium">Total gasto</span>
                    <span className="text-xl font-bold text-white tracking-tight">
                      {hoveredCategory
                        ? formatCurrency(
                          categoriesSpending.find((c) => c.id === hoveredCategory)?.amount || 0,
                          false
                        )
                        : formatCurrency(totalSpentCategories, false)}
                    </span>
                    <span className="text-[10px] text-cyan-400 font-semibold mt-0.5">
                      {hoveredCategory
                        ? `${categoriesSpending.find((c) => c.id === hoveredCategory)?.percent ?? 0}% do total`
                        : `${totalMonthlyIncomes > 0 ? Math.round((totalSpentCategories / totalMonthlyIncomes) * 100) : 0}% da renda`}
                    </span>
                  </div>
                </div>
              </div>

              {/* Lista e Legenda de Categorias */}
              <div className="sm:col-span-7 space-y-2">
                {categoriesSpending.map((cat) => {
                  const isHovered = hoveredCategory === cat.id;
                  return (
                    <button
                      type="button"
                      key={cat.id}
                      onMouseEnter={() => setHoveredCategory(cat.id)}
                      onMouseLeave={() => setHoveredCategory(null)}
                      onClick={() => setSelectedCategoryModalId(cat.id)}
                      className={`w-full flex items-center justify-between p-2 rounded-xl transition-all cursor-pointer group select-none text-left ${isHovered ? "bg-white/[0.08] translate-x-1" : "hover:bg-white/[0.04]"
                        }`}
                      title={`Clique para ver todos os gastos em ${cat.name}`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{
                            backgroundColor: cat.color,
                            boxShadow: isHovered ? `0 0 8px ${cat.color}` : "none",
                          }}
                        />
                        <span
                          className={`text-xs transition-colors ${isHovered ? "text-white font-semibold" : "text-zinc-300 group-hover:text-white"
                            }`}
                        >
                          {cat.name}
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="text-xs font-semibold text-white">
                          {formatCurrency(cat.amount, false)}
                        </span>
                        <span className="text-[11px] text-zinc-500 w-7 text-right">
                          {cat.percent}%
                        </span>
                        <ChevronRight
                          size={14}
                          className="text-zinc-500 group-hover:text-white group-hover:translate-x-0.5 transition-all"
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Card: Coletânea de Gráficos de Barras Horizontais (Totais + Carrossel de Metas) */}
        <div className="lg:col-span-7 rounded-2xl border border-white/5 bg-[#131024] p-4 sm:p-6 shadow-lg flex flex-col justify-between relative space-y-4 sm:space-y-5">
          {/* Cabeçalho do Card */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-white/5">
            <div>
              <span className="text-[10px] font-semibold tracking-wider text-zinc-500 uppercase block">
                Evolução e Metas
              </span>
              <h3 className="text-base sm:text-lg font-bold text-white tracking-tight">
                Comparativo de Gastos e Metas
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Legenda Geral de Cores */}
              <div className="flex items-center gap-2.5 text-[11px] text-zinc-400">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#D6B2FF]" />
                  <span className="text-zinc-300">Atual</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#4DE8B3]" />
                  <span className="text-zinc-300">Meta</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#7B2CBF]" />
                  <span className="text-zinc-300">Anterior</span>
                </div>
              </div>

              {/* Botão Cadastrar Nova Meta */}
              <button
                type="button"
                onClick={() => setShowNewGoalModal(true)}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#D6B2FF] hover:bg-[#c79efc] text-[#0B0914] font-bold text-xs flex items-center gap-1.5 transition-all shadow-md shadow-purple-950/30 cursor-pointer active:scale-95 shrink-0"
              >
                <Plus size={15} strokeWidth={2.5} />
                <span>Nova Meta</span>
              </button>
            </div>
          </div>

          {/* 1. PRIMEIRO GRÁFICO: COMPARAÇÃO DOS TOTAIS GERAIS (Barras Horizontais) */}
          <div className="rounded-xl border border-white/10 bg-[#19152B]/80 p-3.5 sm:p-4 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#D6B2FF]/10 text-[#D6B2FF] flex items-center justify-center">
                  <Target size={15} />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-white leading-tight">
                    Comparação Geral dos Totais
                  </h4>
                  <p className="text-[10px] sm:text-[11px] text-zinc-400">
                    Soma consolidada de todas as metas
                  </p>
                </div>
              </div>

              {/* Badge de Status Geral */}
              <span
                className={`text-[10px] sm:text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                  totalEvolutionCurrent <= totalEvolutionTarget
                    ? "bg-[#10E59B]/15 text-[#10E59B] border border-[#10E59B]/30"
                    : "bg-[#FF85A1]/15 text-[#FF85A1] border border-[#FF85A1]/30"
                }`}
              >
                {totalEvolutionCurrent <= totalEvolutionTarget
                  ? `Dentro do teto (Sobram ${formatCurrency(totalEvolutionTarget - totalEvolutionCurrent, false)})`
                  : `Acima do teto (+${formatCurrency(totalEvolutionCurrent - totalEvolutionTarget, false)})`}
              </span>
            </div>

            {/* Barras Horizontais dos Totais */}
            {(() => {
              const maxTotal =
                Math.max(totalEvolutionCurrent, totalEvolutionTarget, totalEvolutionPrevious, 1) * 1.05;
              const currentPct = Math.min(100, (totalEvolutionCurrent / maxTotal) * 100);
              const targetPct = Math.min(100, (totalEvolutionTarget / maxTotal) * 100);
              const prevPct = Math.min(100, (totalEvolutionPrevious / maxTotal) * 100);

              return (
                <div className="space-y-2.5 pt-1">
                  {/* Barra 1: Gasto Atual Consolidado */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-zinc-300 flex items-center gap-1.5 font-medium">
                        <span className="w-2 h-2 rounded-full bg-[#D6B2FF]" />
                        Gasto atual total
                      </span>
                      <span className="font-bold text-white">
                        {formatCurrency(totalEvolutionCurrent)}
                      </span>
                    </div>
                    <div className="h-3 w-full bg-[#131024] rounded-full overflow-hidden p-0.5 border border-white/5">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#9D4EDD] to-[#D6B2FF] transition-all duration-500 shadow-[0_0_8px_rgba(214,178,255,0.4)]"
                        style={{ width: `${currentPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Barra 2: Meta Global Consolidada */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-zinc-300 flex items-center gap-1.5 font-medium">
                        <span className="w-2 h-2 rounded-full bg-[#4DE8B3]" />
                        Meta global planejada
                      </span>
                      <span className="font-bold text-[#4DE8B3]">
                        {formatCurrency(totalEvolutionTarget)}
                      </span>
                    </div>
                    <div className="h-3 w-full bg-[#131024] rounded-full overflow-hidden p-0.5 border border-white/5">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#10E59B] to-[#4DE8B3] transition-all duration-500 shadow-[0_0_8px_rgba(77,232,179,0.3)]"
                        style={{ width: `${targetPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Barra 3: Mês Anterior Consolidado */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-zinc-400 flex items-center gap-1.5 font-medium">
                        <span className="w-2 h-2 rounded-full bg-[#7B2CBF]" />
                        Total do mês anterior
                      </span>
                      <span className="font-semibold text-zinc-300">
                        {formatCurrency(totalEvolutionPrevious)}
                      </span>
                    </div>
                    <div className="h-3 w-full bg-[#131024] rounded-full overflow-hidden p-0.5 border border-white/5">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#3A2A5E] to-[#7B2CBF] transition-all duration-500"
                        style={{ width: `${prevPct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Rodapé do Bloco de Totais */}
            <div className="pt-2 border-t border-white/5 flex items-center justify-between text-[11px] text-zinc-400">
              <span>
                Consumido:{" "}
                <strong className="text-white">
                  {((totalEvolutionCurrent / (totalEvolutionTarget || 1)) * 100).toFixed(0)}%
                </strong>{" "}
                da meta geral
              </span>
              <span className="text-[#4DE8B3] font-medium">
                Economia de {formatCurrency(totalEvolutionTarget - totalEvolutionCurrent, false)}
              </span>
            </div>
          </div>

          {/* 2. SEGUNDO BLOCO: CARROSSEL DE BARRAS HORIZONTAIS POR META DEFINIDA */}
          <div className="space-y-2.5">
            {/* Cabeçalho do Carrossel com Navegação */}
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider block">
                  Metas por Categoria
                </span>
                <span className="text-xs font-bold text-white">
                  {evolutionData.length === 0 ? (
                    "Nenhuma meta cadastrada"
                  ) : (
                    <>
                      Meta {Math.min(activeMetaIndex + 1, evolutionData.length)} de {evolutionData.length}:{" "}
                      <span className="text-[#D6B2FF]">
                        {evolutionData[Math.min(activeMetaIndex, evolutionData.length - 1)]?.name}
                      </span>
                    </>
                  )}
                </span>
              </div>

              {/* Botões de Navegação Anterior / Próximo */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => scrollToMeta(Math.max(0, activeMetaIndex - 1))}
                  disabled={activeMetaIndex === 0}
                  aria-label="Meta anterior"
                  className="min-h-[44px] min-w-[44px] w-11 h-11 rounded-xl bg-[#19152B] border border-white/10 flex items-center justify-center text-zinc-300 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed hover:bg-white/5 transition-all cursor-pointer"
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    scrollToMeta(Math.min(evolutionData.length - 1, activeMetaIndex + 1))
                  }
                  disabled={evolutionData.length === 0 || activeMetaIndex >= evolutionData.length - 1}
                  aria-label="Próxima meta"
                  className="min-h-[44px] min-w-[44px] w-11 h-11 rounded-xl bg-[#19152B] border border-white/10 flex items-center justify-center text-zinc-300 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed hover:bg-white/5 transition-all cursor-pointer"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>

            {/* Pílulas de Acesso Rápido para Cada Categoria */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
              {evolutionData.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollToMeta(idx)}
                  className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeMetaIndex === idx
                      ? "bg-[#D6B2FF] text-[#0B0914] shadow-md shadow-purple-950/40"
                      : "bg-[#19152B] text-zinc-400 hover:text-white border border-white/5 hover:border-white/15"
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      activeMetaIndex === idx ? "bg-[#0B0914]" : "bg-[#D6B2FF]"
                    }`}
                  />
                  <span>{item.name}</span>
                </button>
              ))}

              {/* Botão Atalho Nova Meta nas Pílulas */}
              <button
                type="button"
                onClick={() => setShowNewGoalModal(true)}
                className="min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1 bg-[#D6B2FF]/10 text-[#D6B2FF] hover:bg-[#D6B2FF]/20 border border-[#D6B2FF]/30 active:scale-95 shrink-0"
                title="Cadastrar nova meta de gastos"
              >
                <Plus size={14} strokeWidth={2.5} />
                <span>Nova Meta</span>
              </button>
            </div>

            {/* Container do Carrossel Horizontal das Metas */}
            <div
              ref={metaCarouselRef}
              onScroll={handleMetaCarouselScroll}
              className="flex overflow-x-auto snap-x snap-mandatory scroll-smooth [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
            >
              {evolutionData.map((item) => {
                const maxVal = Math.max(item.current, item.target, item.previous, 1) * 1.08;
                const currentPct = Math.min(100, (item.current / maxVal) * 100);
                const targetPct = Math.min(100, (item.target / maxVal) * 100);
                const prevPct = Math.min(100, (item.previous / maxVal) * 100);
                const usedPct = ((item.current / (item.target || 1)) * 100).toFixed(0);
                const margin = item.target - item.current;

                return (
                  <div
                    key={item.id}
                    className="w-full shrink-0 snap-center rounded-xl border border-white/5 bg-[#19152B]/60 p-3.5 sm:p-4 space-y-3"
                  >
                    {/* Linha de Título da Categoria */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/5">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#D6B2FF] shrink-0" />
                        <h4 className="text-sm font-bold text-white">{item.name}</h4>
                        <span className="text-[11px] text-zinc-400">({usedPct}% da meta)</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span
                          className={`text-[10px] sm:text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                            item.current <= item.target
                              ? "bg-[#10E59B]/15 text-[#10E59B] border border-[#10E59B]/30"
                              : "bg-[#FF85A1]/15 text-[#FF85A1] border border-[#FF85A1]/30"
                          }`}
                        >
                          {item.current <= item.target
                            ? `Dentro da meta (${formatCurrency(margin, false)} livres)`
                            : `Acima da meta (+${formatCurrency(Math.abs(margin), false)})`}
                        </span>

                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCategoryModalId(item.id);
                          }}
                          className="min-h-[44px] px-2 text-[11px] font-medium text-[#D6B2FF] hover:underline cursor-pointer flex items-center"
                        >
                          Ver gastos →
                        </button>
                      </div>
                    </div>

                    {/* 3 Barras Horizontais da Categoria */}
                    <div className="space-y-2.5">
                      {/* Barra: Gasto Atual */}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-zinc-300 flex items-center gap-1.5 font-medium">
                            <span className="w-2 h-2 rounded-full bg-[#D6B2FF]" />
                            Gasto atual
                          </span>
                          <span className="font-bold text-white">
                            {formatCurrency(item.current)}
                          </span>
                        </div>
                        <div className="h-3 w-full bg-[#131024] rounded-full overflow-hidden p-0.5 border border-white/5">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#9D4EDD] to-[#D6B2FF] transition-all duration-500 shadow-[0_0_8px_rgba(214,178,255,0.4)]"
                            style={{ width: `${currentPct}%` }}
                          />
                        </div>
                      </div>

                      {/* Barra: Meta Estabelecida */}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-zinc-300 flex items-center gap-1.5 font-medium">
                            <span className="w-2 h-2 rounded-full bg-[#4DE8B3]" />
                            Meta estabelecida
                          </span>
                          <span className="font-bold text-[#4DE8B3]">
                            {formatCurrency(item.target)}
                          </span>
                        </div>
                        <div className="h-3 w-full bg-[#131024] rounded-full overflow-hidden p-0.5 border border-white/5">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#10E59B] to-[#4DE8B3] transition-all duration-500 shadow-[0_0_8px_rgba(77,232,179,0.3)]"
                            style={{ width: `${targetPct}%` }}
                          />
                        </div>
                      </div>

                      {/* Barra: Mês Anterior */}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-zinc-400 flex items-center gap-1.5 font-medium">
                            <span className="w-2 h-2 rounded-full bg-[#7B2CBF]" />
                            Mês anterior
                          </span>
                          <span className="font-semibold text-zinc-300">
                            {formatCurrency(item.previous)}
                          </span>
                        </div>
                        <div className="h-3 w-full bg-[#131024] rounded-full overflow-hidden p-0.5 border border-white/5">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#3A2A5E] to-[#7B2CBF] transition-all duration-500"
                            style={{ width: `${prevPct}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Rodapé Informativo da Categoria */}
                    <div className="pt-2 border-t border-white/5 flex flex-wrap items-center justify-between text-[11px] text-zinc-400 gap-2">
                      <span>
                        Margem disponível:{" "}
                        <strong
                          className={margin >= 0 ? "text-[#4DE8B3]" : "text-[#FF85A1]"}
                        >
                          {margin >= 0
                            ? formatCurrency(margin)
                            : `- ${formatCurrency(Math.abs(margin))}`}
                        </strong>
                      </span>
                      <span>
                        Comparativo:{" "}
                        <strong className="text-white">
                          {item.current === item.previous
                            ? "Igual ao mês anterior"
                            : item.current < item.previous
                            ? `${formatCurrency(item.previous - item.current, false)} a menos`
                            : `${formatCurrency(item.current - item.previous, false)} a mais`}
                        </strong>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Indicadores de Página do Carrossel de Metas */}
            <div className="flex items-center justify-center gap-1.5 pt-1">
              {evolutionData.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollToMeta(idx)}
                  aria-label={`Ir para meta de ${item.name}`}
                  className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                    activeMetaIndex === idx
                      ? "w-6 bg-[#D6B2FF]"
                      : "w-1.5 bg-white/20 hover:bg-white/40"
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 4.5. MODAL MOBILE: CADASTRAR RECEITA OU DESPESA FIXA */}
      <GlassModal
        isOpen={Boolean(fixedModalType)}
        onClose={() => setFixedModalType(null)}
        zIndexClass="z-[60]"
        icon={
          fixedModalType ? (
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center border ${
                fixedModalType === "income"
                  ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-400"
                  : "bg-rose-500/10 border-rose-500/25 text-[#FF85A1]"
              }`}
            >
              {fixedModalType === "income" ? (
                <Wallet size={18} />
              ) : (
                <ArrowLeftRight size={18} />
              )}
            </div>
          ) : null
        }
        title={fixedModalType === "income" ? "Receitas Fixas" : "Despesas Fixas"}
        subtitle={
          fixedModalType === "income"
            ? `Total atual: + ${formatCurrency(totalFixedIncomes)}`
            : `Total atual: - ${formatCurrency(totalFixedExpenses)}`
        }
        onSubmit={
          fixedModalType === "income"
            ? handleAddFixedIncome
            : handleAddFixedExpense
        }
        footer={
          <>
            <button
              type="button"
              onClick={() => setFixedModalType(null)}
              className="glass-btn-secondary min-h-[42px] text-xs"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="glass-btn-primary min-h-[42px] text-xs flex items-center gap-1.5"
            >
              <Plus size={15} strokeWidth={2.5} />
              <span>
                {fixedModalType === "income"
                  ? "Adicionar Receita"
                  : "Adicionar Despesa"}
              </span>
            </button>
          </>
        }
      >
        {fixedModalType && (
          <>
            <div className="divide-y divide-white/[0.06] max-h-40 overflow-y-auto glass-scroll pr-1">
              {(fixedModalType === "income" ? fixedIncomes : fixedExpenses).map(
                (entry) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-white/[0.03] text-xs"
                  >
                    <div>
                      <span className="font-medium text-white block">
                        {entry.description}
                      </span>
                      <span className="text-[10px] text-zinc-400">
                        Vencimento: Dia {entry.dueDay}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`font-semibold tabular-nums ${
                          fixedModalType === "income"
                            ? "text-emerald-400"
                            : "text-[#FF85A1]"
                        }`}
                      >
                        {fixedModalType === "income" ? "+" : "-"}{" "}
                        {formatCurrency(entry.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleDeleteFixedEntry(entry.id, entry.description)
                        }
                        aria-label={`Remover ${entry.description}`}
                        className="p-1 text-zinc-500 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                )
              )}
            </div>

            <div className="space-y-3.5 pt-3 border-t border-white/[0.07]">
              <div>
                <label className="glass-label">Descrição</label>
                <input
                  type="text"
                  required
                  value={fixedModalType === "income" ? incomeDesc : expenseDesc}
                  onChange={(e) =>
                    fixedModalType === "income"
                      ? setIncomeDesc(e.target.value)
                      : setExpenseDesc(e.target.value)
                  }
                  placeholder={
                    fixedModalType === "income"
                      ? "Ex.: Bolsa de estágio, Salário..."
                      : "Ex.: Aluguel, Internet..."
                  }
                  className="glass-input min-h-[44px]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="glass-label">Valor mensal (R$)</label>
                  <input
                    type="text"
                    required
                    value={
                      fixedModalType === "income" ? incomeAmount : expenseAmount
                    }
                    onChange={(e) =>
                      fixedModalType === "income"
                        ? setIncomeAmount(e.target.value)
                        : setExpenseAmount(e.target.value)
                    }
                    placeholder="R$ 0,00"
                    className="glass-input min-h-[44px] tabular-nums"
                  />
                </div>

                <div>
                  <label className="glass-label">Vencimento</label>
                  <select
                    value={
                      fixedModalType === "income" ? incomeDueDay : expenseDueDay
                    }
                    onChange={(e) =>
                      fixedModalType === "income"
                        ? setIncomeDueDay(e.target.value)
                        : setExpenseDueDay(e.target.value)
                    }
                    className="glass-input min-h-[44px] cursor-pointer"
                  >
                    <option value="Dia 01">Dia 01</option>
                    <option value="Dia 05">Dia 05</option>
                    <option value="Dia 10">Dia 10</option>
                    <option value="Dia 15">Dia 15</option>
                    <option value="Dia 20">Dia 20</option>
                    <option value="Dia 25">Dia 25</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="glass-label">Categoria</label>
                <CategoryPicker
                  categorias={rawCategorias}
                  tipo={fixedModalType === "income" ? "RECEITA" : "DESPESA"}
                  value={
                    fixedModalType === "income"
                      ? effectiveIncomeCategoryId
                      : effectiveExpenseCategoryId
                  }
                  onChange={(id) =>
                    fixedModalType === "income"
                      ? setIncomeCategoryId(id)
                      : setExpenseCategoryId(id)
                  }
                  onCategoryCreated={(nova) => {
                    setRawCategorias((prev) =>
                      prev.some((c) => c.id === nova.id) ? prev : [...prev, nova]
                    );
                    if (fixedModalType === "income") {
                      setIncomeCategoryId(nova.id);
                    } else {
                      setExpenseCategoryId(nova.id);
                    }
                    showToast(`Categoria "${nova.nome}" criada!`);
                  }}
                />
              </div>
            </div>
          </>
        )}
      </GlassModal>

      {/* 5. MODAL: TODAS AS TRANSAÇÕES */}
      <GlassModal
        isOpen={showAllTransactionsModal}
        onClose={() => setShowAllTransactionsModal(false)}
        maxWidthClass="max-w-2xl"
        zIndexClass="z-50"
        title={`Todas as Transações — ${selectedMonth}`}
        subtitle="Histórico completo de entradas e saídas registradas"
        footerLeft={
          <span className="text-xs text-zinc-400 tabular-nums">
            Mostrando{" "}
            {
              transactions.filter((tx) =>
                modalFilter === "all" ? true : tx.type === modalFilter
              ).length
            }{" "}
            itens
          </span>
        }
        footer={
          <button
            type="button"
            onClick={() => setShowAllTransactionsModal(false)}
            className="glass-btn-primary min-h-[40px] text-xs"
          >
            Concluir
          </button>
        }
      >
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setModalFilter("all")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              modalFilter === "all"
                ? "bg-emerald-400 text-[#061310]"
                : "bg-white/[0.05] text-zinc-400 hover:text-white"
            }`}
          >
            Todas ({transactions.length})
          </button>
          <button
            type="button"
            onClick={() => setModalFilter("income")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              modalFilter === "income"
                ? "bg-emerald-400 text-[#061310]"
                : "bg-white/[0.05] text-zinc-400 hover:text-white"
            }`}
          >
            Receitas ({transactions.filter((t) => t.type === "income").length})
          </button>
          <button
            type="button"
            onClick={() => setModalFilter("expense")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              modalFilter === "expense"
                ? "bg-emerald-400 text-[#061310]"
                : "bg-white/[0.05] text-zinc-400 hover:text-white"
            }`}
          >
            Despesas ({transactions.filter((t) => t.type === "expense").length})
          </button>
        </div>

        <div className="divide-y divide-white/[0.06] pr-1">
          {transactions
            .filter((tx) =>
              modalFilter === "all" ? true : tx.type === modalFilter
            )
            .map((tx) => (
              <div
                key={tx.id}
                onClick={() => {
                  const cat = categoriesSpending.find(
                    (c) =>
                      c.name.toLowerCase().includes(tx.category.toLowerCase()) ||
                      tx.category.toLowerCase().includes(c.name.toLowerCase()) ||
                      c.id.toLowerCase().includes(tx.category.toLowerCase())
                  );
                  if (cat) {
                    setShowAllTransactionsModal(false);
                    setSelectedCategoryModalId(cat.id);
                  }
                }}
                className="flex items-center justify-between py-2.5 px-2.5 rounded-lg hover:bg-white/[0.03] transition-colors cursor-pointer group"
                title={`Ver gastos de ${tx.category}`}
              >
                <div className="flex items-center gap-3 min-w-0 pr-2">
                  <div
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: tx.color }}
                  />
                  <div className="min-w-0">
                    <h4 className="text-xs sm:text-sm font-medium text-white truncate">
                      {tx.title}
                    </h4>
                    <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[11px] text-zinc-400">
                      <span className="bg-white/[0.05] px-1.5 py-0.5 rounded text-zinc-300 font-medium">
                        {tx.category}
                      </span>
                      <span>{tx.date}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span
                    className={`text-xs sm:text-sm font-semibold tabular-nums ${
                      tx.amount > 0 ? "text-emerald-400" : "text-[#FF85A1]"
                    }`}
                  >
                    {tx.amount > 0
                      ? `+ ${formatCurrency(tx.amount)}`
                      : `- ${formatCurrency(Math.abs(tx.amount))}`}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      void handleDeleteTransaction(tx.id, tx.title);
                    }}
                    title="Remover transação"
                    className="text-zinc-500 hover:text-red-400 p-1.5 rounded-lg transition-colors cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
        </div>
      </GlassModal>

      {/* 6. MODAL: CALENDÁRIO DE VENCIMENTOS */}
      <GlassModal
        isOpen={showCalendarModal}
        onClose={() => setShowCalendarModal(false)}
        maxWidthClass="max-w-xl"
        zIndexClass="z-50"
        icon={
          <div className="w-9 h-9 rounded-xl bg-white/[0.06] border border-white/[0.09] text-emerald-400 flex items-center justify-center">
            <CalendarDays size={18} />
          </div>
        }
        title={`Calendário de Vencimentos — ${nextMonthInfo.label}`}
        subtitle="Acompanhe as datas de compromissos mapeados"
        footer={
          <button
            type="button"
            onClick={() => setShowCalendarModal(false)}
            className="glass-btn-primary min-h-[40px] text-xs"
          >
            Fechar
          </button>
        }
      >
        <div className="glass-summary rounded-xl p-4">
          <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-zinc-500 mb-2">
            <span>DOM</span>
            <span>SEG</span>
            <span>TER</span>
            <span>QUA</span>
            <span>QUI</span>
            <span>SEX</span>
            <span>SÁB</span>
          </div>
          <div className="grid grid-cols-7 gap-1.5 text-center text-xs">
            {Array.from({ length: 31 }).map((_, i) => {
              const day = i + 1;
              const hasDue = rawFixas.some((f) => f.ativa && f.diaVencimento === day);
              const isSelected = selectedCalendarDay === day;

              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSelectedCalendarDay(day)}
                  className={`h-9 rounded-lg flex flex-col items-center justify-center font-medium transition-colors cursor-pointer relative tabular-nums ${
                    isSelected
                      ? "bg-emerald-400 text-[#061310] font-bold"
                      : hasDue
                        ? "bg-white/[0.08] text-white border border-white/15 hover:bg-white/[0.12]"
                        : "text-zinc-400 hover:bg-white/[0.04]"
                  }`}
                >
                  <span>{day}</span>
                  {hasDue && !isSelected && (
                    <span className="w-1 h-1 rounded-full bg-emerald-400 absolute bottom-1" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="glass-summary rounded-xl p-4 space-y-2">
          <h4 className="text-xs font-semibold text-zinc-300 uppercase tracking-wider">
            Eventos para o Dia {selectedCalendarDay} de {nextMonthInfo.mesNome}
          </h4>
          {(() => {
            const dayEvents = rawFixas.filter(
              (f) => f.ativa && f.diaVencimento === selectedCalendarDay
            );
            if (dayEvents.length === 0) {
              return (
                <p className="text-xs text-zinc-500">
                  Nenhum vencimento ou recebimento programado para este dia.
                </p>
              );
            }
            return (
              <div className="divide-y divide-white/[0.06]">
                {dayEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-center justify-between py-2 text-xs text-zinc-200"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{
                          backgroundColor:
                            ev.tipo === "RECEITA" ? "#34d399" : "#D6B2FF",
                        }}
                      />
                      <span>
                        {ev.descricao} ({ev.categoriaNome})
                      </span>
                    </div>
                    <span
                      className={`font-semibold tabular-nums ${
                        ev.tipo === "RECEITA" ? "text-emerald-400" : "text-white"
                      }`}
                    >
                      {ev.tipo === "RECEITA" ? "+ " : ""}
                      {formatCurrency(ev.valorMensal)}
                    </span>
                  </div>
                ))}
              </div>
            );
          })()}
        </div>
      </GlassModal>

      {/* 8. MODAL: DETALHES DE GASTOS DA CATEGORIA */}
      <GlassModal
        isOpen={Boolean(selectedCategoryModal)}
        onClose={() => setSelectedCategoryModalId(null)}
        maxWidthClass="max-w-lg"
        zIndexClass="z-[100]"
        icon={
          selectedCategoryModal ? (
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: `${selectedCategoryModal.color}20`,
                border: `1px solid ${selectedCategoryModal.color}40`,
              }}
            >
              <Receipt size={18} style={{ color: selectedCategoryModal.color }} />
            </div>
          ) : null
        }
        title={
          selectedCategoryModal ? (
            <span className="flex items-center gap-2">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: selectedCategoryModal.color }}
              />
              <span>{selectedCategoryModal.name}</span>
            </span>
          ) : (
            ""
          )
        }
        subtitle="Todos os gastos desta subcategoria no mês"
        footer={
          <button
            type="button"
            onClick={() => setSelectedCategoryModalId(null)}
            className="glass-btn-secondary min-h-[40px] text-xs"
          >
            Fechar
          </button>
        }
      >
        {selectedCategoryModal && (
          <>
            <div className="glass-summary rounded-xl p-4 grid grid-cols-3 gap-3 divide-x divide-white/[0.07]">
              <div>
                <span className="text-[10px] text-zinc-400 uppercase tracking-wider block">
                  Total Gasto
                </span>
                <span className="text-sm sm:text-base font-bold text-white mt-0.5 block tabular-nums">
                  {formatCurrency(
                    (categoryExpenses[selectedCategoryModal.id] || []).reduce(
                      (acc, curr) => acc + curr.amount,
                      0
                    )
                  )}
                </span>
              </div>
              <div className="pl-3">
                <span className="text-[10px] text-zinc-400 uppercase tracking-wider block">
                  Lançamentos
                </span>
                <span className="text-sm sm:text-base font-bold text-zinc-200 mt-0.5 block tabular-nums">
                  {(categoryExpenses[selectedCategoryModal.id] || []).length} compras
                </span>
              </div>
              <div className="pl-3">
                <span className="text-[10px] text-zinc-400 uppercase tracking-wider block">
                  Proporção
                </span>
                <span className="text-sm sm:text-base font-bold text-emerald-400 mt-0.5 block tabular-nums">
                  {selectedCategoryModal.percent}% do total
                </span>
              </div>
            </div>

            <div className="divide-y divide-white/[0.06] max-h-56 sm:max-h-64 overflow-y-auto glass-scroll pr-1">
              {(categoryExpenses[selectedCategoryModal.id] || []).length === 0 ? (
                <div className="text-center py-8 text-zinc-500 text-xs">
                  Nenhum gasto registrado nesta categoria ainda.
                </div>
              ) : (
                (categoryExpenses[selectedCategoryModal.id] || []).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between py-2.5 px-2.5 rounded-lg hover:bg-white/[0.03] transition-colors group"
                  >
                    <div className="flex items-center gap-3 min-w-0 pr-2">
                      <div
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: selectedCategoryModal.color }}
                      />
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-medium text-white truncate">
                          {item.description}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[11px] text-zinc-400">
                          <span>{item.date}</span>
                          <span className="inline-flex items-center gap-1 bg-white/[0.05] px-1.5 py-0.5 rounded text-zinc-300">
                            <CreditCard size={10} className="text-zinc-400" />
                            {item.paymentMethod}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs sm:text-sm font-semibold text-[#FF85A1] tabular-nums">
                        - {formatCurrency(item.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleRemoveCategoryExpense(
                            selectedCategoryModal.id,
                            item.id
                          )
                        }
                        title="Remover gasto"
                        className="md:opacity-0 md:group-hover:opacity-100 text-zinc-500 hover:text-red-400 p-1.5 rounded-lg transition-all cursor-pointer"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={handleAddExpenseToCategory}
              className="border-t border-white/[0.07] pt-3.5 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-zinc-300 flex items-center gap-1">
                  <Plus size={12} className="text-emerald-400" />
                  Adicionar novo gasto em {selectedCategoryModal.name}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <input
                  type="text"
                  placeholder="Ex: Compra na farmácia"
                  value={newExpenseDesc}
                  onChange={(e) => setNewExpenseDesc(e.target.value)}
                  className="sm:col-span-5 glass-input min-h-[40px] px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  placeholder="R$ 0,00"
                  value={newExpenseAmount}
                  onChange={(e) => setNewExpenseAmount(e.target.value)}
                  className="sm:col-span-3 glass-input min-h-[40px] px-3 py-2 text-xs tabular-nums"
                />
                <select
                  value={effectiveCatPaymentSource}
                  onChange={(e) => setNewExpensePaymentMethod(e.target.value)}
                  className="sm:col-span-4 glass-input min-h-[40px] px-2.5 py-2 text-xs cursor-pointer"
                >
                  {rawContas.map((c) => (
                    <option key={c.id} value={`conta:${c.id}`}>
                      Conta {c.nomeBanco}
                    </option>
                  ))}
                  {rawCartoes.map((card) => (
                    <option key={card.id} value={`card:${card.id}`}>
                      Cartão {card.nomeCartao}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  className="glass-btn-primary min-h-[40px] text-xs flex items-center gap-1.5"
                >
                  <Plus size={13} />
                  <span>Adicionar</span>
                </button>
              </div>
            </form>
          </>
        )}
      </GlassModal>

      {/* 8. MODAL CENTRALIZADO: CADASTRAR NOVA META DE GASTOS */}
      <GlassModal
        isOpen={showNewGoalModal}
        onClose={() => setShowNewGoalModal(false)}
        zIndexClass="z-[60]"
        icon={
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 flex items-center justify-center">
            <Target size={18} />
          </div>
        }
        title="Cadastrar Nova Meta de Gastos"
        subtitle="Defina o teto orçamentário mensal por categoria"
        onSubmit={handleCreateGoal}
        footer={
          <>
            <button
              type="button"
              onClick={() => setShowNewGoalModal(false)}
              className="glass-btn-secondary min-h-[42px] text-xs"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="glass-btn-primary min-h-[42px] text-xs flex items-center gap-1.5"
            >
              <Target size={15} strokeWidth={2.5} />
              <span>Cadastrar Meta</span>
            </button>
          </>
        }
      >
        <div>
          <label className="glass-label">
            Categoria de Despesa <span className="text-[#FF85A1]">*</span>
          </label>
          <CategoryPicker
            categorias={rawCategorias}
            tipo="DESPESA"
            value={effectiveGoalCategoryId}
            onChange={setGoalCategoryId}
            onCategoryCreated={(nova) => {
              setRawCategorias((prev) =>
                prev.some((c) => c.id === nova.id) ? prev : [...prev, nova]
              );
              setGoalCategoryId(nova.id);
              showToast(`Categoria "${nova.nome}" criada!`);
            }}
          />
        </div>

        <div>
          <label className="glass-label">
            Teto da Meta Mensal (R$) <span className="text-[#FF85A1]">*</span>
          </label>
          <input
            type="text"
            required
            value={goalTargetAmount}
            onChange={(e) => setGoalTargetAmount(e.target.value)}
            placeholder="R$ 0,00 (Ex: 250,00)"
            className="glass-input min-h-[44px] tabular-nums"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="glass-label">Gasto Atual (R$)</label>
            <input
              type="text"
              value={goalCurrentAmount}
              onChange={(e) => setGoalCurrentAmount(e.target.value)}
              placeholder="R$ 0,00 (Opcional)"
              className="glass-input min-h-[44px] tabular-nums"
            />
          </div>

          <div>
            <label className="glass-label">Mês Anterior (R$)</label>
            <input
              type="text"
              value={goalPreviousAmount}
              onChange={(e) => setGoalPreviousAmount(e.target.value)}
              placeholder="R$ 0,00 (Opcional)"
              className="glass-input min-h-[44px] tabular-nums"
            />
          </div>
        </div>

        <div className="glass-summary p-3.5 rounded-xl text-[11px] text-zinc-400 space-y-1">
          <span className="text-zinc-200 font-medium block">
            Como funciona a meta no MANNS:
          </span>
          <p>
            Sua nova meta será adicionada imediatamente ao carrossel comparativo com as 3
            barras horizontais (Gasto Atual vs Meta vs Mês Passado) e sincronizada com o teto
            global consolidado.
          </p>
        </div>
      </GlassModal>

      {/* 9. MODAL INDEPENDENTE: MINHAS CATEGORIAS */}
      <CategoryManagerModal
        isOpen={categoryManagerState.open}
        initialOpenCreate={categoryManagerState.openCreate}
        categorias={rawCategorias}
        onClose={() =>
          setCategoryManagerState((prev) => ({ ...prev, open: false }))
        }
        onCategoryCreated={(nova) => {
          setRawCategorias((prev) =>
            prev.some((c) => c.id === nova.id) ? prev : [...prev, nova]
          );
          triggerReload();
        }}
        onCategoryDeleted={(deletedId) => {
          setRawCategorias((prev) => prev.filter((c) => c.id !== deletedId));
          if (goalCategoryId === deletedId) setGoalCategoryId("");
          if (incomeCategoryId === deletedId) setIncomeCategoryId("");
          if (expenseCategoryId === deletedId) setExpenseCategoryId("");
          triggerReload();
        }}
        onNotify={showToast}
      />
    </div>
  );
}