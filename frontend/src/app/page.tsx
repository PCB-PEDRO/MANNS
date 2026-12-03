"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "@/components/theme-provider";
import { useAuth } from "@/contexts/AuthContext";
import GlassModal from "@/components/GlassModal";
import CategoryPicker from "@/components/CategoryPicker";
import AccountDetailsModal from "@/components/AccountDetailsModal";
import AccountSettingsModal from "@/components/AccountSettingsModal";
import {
  ACCOUNT_COLOR_OPTIONS,
  downloadAccountStatementCsv,
  getAccountPrefs,
  loadAccountPrefsMap,
  parseBrlNumber,
  removeAccountPrefsFromMap,
  saveAccountPrefsMap,
  updateAccountPrefsInMap,
  type AccountMovementItem,
  type AccountPreferences,
} from "@/lib/accountPrefs";
import { parseIsoToLocalDateParts } from "@/lib/statement";
import {
  MESES_NOMES,
  bibliotecaApi,
  cartoesApi,
  categoriasApi,
  comprasParceladasApi,
  contasApi,
  dashboardApi,
  extractErrorInfo,
  faturasApi,
  orcamentosApi,
  ruApi,
  todayIsoDate,
  transacoesApi,
} from "@/lib/services";
import type {
  CartaoCreditoResponse,
  CategoriaResponse,
  ContaResponse,
  DashboardResponse,
  FaturaResumoDto,
  OrcamentoResponse,
  TransacaoResponse,
} from "@/types/api";
import {
  Bell,
  ArrowDown,
  ArrowUp,
  MoreHorizontal,
  ChevronRight,
  ChevronDown,
  X,
  Plus,
  CreditCard,
  CheckCircle2,
  SlidersHorizontal,
  Sparkles,
  Receipt,
  Trash2,
} from "lucide-react";

interface Account {
  id: string;
  badge: string;
  badgeColor: string;
  type: string;
  balance: number;
  bankName: string;
  footerRight: string;
  footerRightColor: string;
  glowColor: string;
}

interface CategoryExpense {
  id: string;
  name: string;
  amount: number;
  color: string;
}

interface BudgetItem {
  id: string;
  categoryId: string;
  initials: string;
  name: string;
  spent: number;
  limit: number;
  color: string;
}

interface CreditCardData {
  id: string;
  faturaId: string | null;
  faturaValor: number;
  faturaMes: number;
  faturaAno: number;
  name: string;
  bank: string;
  brand: string;
  color: string;
  accentColor: string;
  totalLimit: number;
  usedLimit: number;
  availableLimit: number;
  closingDayNum: number;
  dueDayNum: number;
  closingDay: string;
  dueDay: string;
  status: "aberta" | "fechada" | "paga";
}

interface ExpenseItem {
  id: string;
  categoryId: string;
  description: string;
  amount: number;
  date: string;
  paymentMethod: string;
  cardId?: string;
  installments?: number;
  totalPurchaseAmount?: number;
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Bom dia";
  if (hour < 18) return "Boa tarde";
  return "Boa noite";
}

function formatContaTipo(tipo: string): string {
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

function hexToGlow(hex: string): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return "rgba(77, 232, 179, 0.08)";
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, 0.08)`;
}

export default function VisaoGeralPage() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const isLight = theme === "light";

  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState(
    () => MESES_NOMES[now.getMonth()]
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const mes = Math.max(1, MESES_NOMES.indexOf(selectedMonth) + 1);
  const ano = now.getFullYear();

  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [rawContas, setRawContas] = useState<ContaResponse[]>([]);
  const [rawCartoes, setRawCartoes] = useState<CartaoCreditoResponse[]>([]);
  const [rawCategorias, setRawCategorias] = useState<CategoriaResponse[]>([]);
  const [rawTransacoes, setRawTransacoes] = useState<TransacaoResponse[]>([]);
  const [rawFaturas, setRawFaturas] = useState<FaturaResumoDto[]>([]);
  const [cardTxByCardId, setCardTxByCardId] = useState<
    Record<string, TransacaoResponse[]>
  >({});
  const [rawOrcamentos, setRawOrcamentos] = useState<OrcamentoResponse[]>([]);
  const [refreshTick, setRefreshTick] = useState(0);

  const triggerReload = () => {
    setRefreshTick((prev) => prev + 1);
  };

  useEffect(() => {
    let active = true;

    Promise.all([
      dashboardApi.buscar(mes, ano),
      contasApi.listar(),
      cartoesApi.listar(),
      categoriasApi.listar(),
      transacoesApi.listar({ mes, ano }),
      faturasApi.listar(),
      orcamentosApi.listar(mes, ano),
    ])
      .then(
        ([
          dashRes,
          contasRes,
          cartoesRes,
          categoriasRes,
          transacoesRes,
          faturasRes,
          orcamentosRes,
        ]) => {
          if (!active) return;
          setDashboard(dashRes);
          setRawContas(contasRes);
          setRawCartoes(cartoesRes);
          setRawCategorias(categoriasRes);
          setRawTransacoes(transacoesRes);
          setRawFaturas(faturasRes);
          setRawOrcamentos(orcamentosRes);
        }
      )
      .catch((err) => {
        if (!active) return;
        setToastMessage(extractErrorInfo(err).message);
      });

    return () => {
      active = false;
    };
  }, [mes, ano, refreshTick]);

  const accounts: Account[] = useMemo(
    () =>
      rawContas.map((c) => {
        const cor = c.corHex || "#4DE8B3";
        return {
          id: c.id,
          badge: c.nomeBanco.slice(0, 2).toUpperCase(),
          badgeColor: cor,
          type: formatContaTipo(c.tipo),
          balance: c.saldoDisponivel,
          bankName: c.nomeBanco,
          footerRight: c.tipo === "UNIVERSITARIA" ? "Universitária" : "Ativa",
          footerRightColor: cor,
          glowColor: hexToGlow(cor),
        };
      }),
    [rawContas]
  );

  const creditCards: CreditCardData[] = useMemo(() => {
    return rawCartoes.map((card) => {
      const cardFaturas = rawFaturas.filter((f) => f.cartaoId === card.id);
      const openWithBalance = cardFaturas
        .filter(
          (f) =>
            (f.status === "ABERTA" || f.status === "FECHADA") &&
            Number(f.valorTotal) > 0
        )
        .sort((a, b) => a.ano - b.ano || a.mes - b.mes);

      const faturaMesAtual = cardFaturas.find(
        (f) => f.mes === mes && f.ano === ano
      );
      const targetFatura =
        openWithBalance.find((f) => f.mes === mes && f.ano === ano) ??
        openWithBalance[0] ??
        faturaMesAtual;

      const totalLimit = Number(card.limiteTotal) || 0;
      const usedLimit = Number(card.limiteUtilizado) || 0;
      const availableLimit =
        Number(card.limiteDisponivel ?? totalLimit - usedLimit) || 0;

      const hasPayableFatura =
        !!targetFatura &&
        targetFatura.status !== "PAGA" &&
        Number(targetFatura.valorTotal) > 0;

      const faturaMes = targetFatura?.mes ?? mes;
      const faturaAno = targetFatura?.ano ?? ano;
      const targetShortMes = (
        MESES_NOMES[(faturaMes - 1 + 12) % 12] || MESES_NOMES[0]
      )
        .slice(0, 3)
        .toLowerCase();

      let statusNorm: "aberta" | "fechada" | "paga" = "aberta";
      if (openWithBalance.length > 0) {
        statusNorm = targetFatura?.status === "FECHADA" ? "fechada" : "aberta";
      } else if (faturaMesAtual?.status === "PAGA") {
        statusNorm = "paga";
      }

      const cor = card.corHex || "#9D4EDD";
      return {
        id: card.id,
        faturaId: hasPayableFatura ? targetFatura.id : null,
        faturaValor: hasPayableFatura ? Number(targetFatura.valorTotal) || 0 : 0,
        faturaMes,
        faturaAno,
        name: card.nomeCartao,
        bank: card.nomeCartao.split(" ")[0] || card.nomeCartao,
        brand: card.bandeira,
        color: cor,
        accentColor: "#D6B2FF",
        totalLimit,
        usedLimit,
        availableLimit,
        closingDayNum: card.diaFechamento,
        dueDayNum: card.diaVencimento,
        closingDay: `${String(card.diaFechamento).padStart(2, "0")} ${targetShortMes}.`,
        dueDay: `${String(card.diaVencimento).padStart(2, "0")} ${targetShortMes}.`,
        status: statusNorm,
      };
    });
  }, [rawCartoes, rawFaturas, mes, ano]);

  const { categories, categoryExpenses } = useMemo(() => {
    const despesasCats = rawCategorias.filter((c) => c.tipo === "DESPESA");
    const grouped: Record<string, ExpenseItem[]> = {};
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
        const dateStr =
          parts.length === 3
            ? `${parts[2]} de ${MESES_NOMES[Number(parts[1]) - 1]?.slice(0, 3).toLowerCase()}.`
            : tx.dataTransacao;
        const paymentMethod = tx.cartaoNome
          ? `Cartão ${tx.cartaoNome}${tx.numeroParcela && tx.totalParcelas
            ? ` (${tx.numeroParcela}/${tx.totalParcelas})`
            : ""
          }`
          : tx.contaNomeBanco
            ? `Conta ${tx.contaNomeBanco}`
            : "Conta";

        grouped[tx.categoriaId].push({
          id: tx.id,
          categoryId: tx.categoriaId,
          description: tx.descricao,
          amount: tx.valor,
          date: dateStr,
          paymentMethod,
          cardId: tx.cartaoCreditoId ?? undefined,
          installments: tx.totalParcelas ?? undefined,
        });
      });

    const catList: CategoryExpense[] = despesasCats
      .map((c) => ({
        id: c.id,
        name: c.nome,
        amount: totals[c.id] ?? 0,
        color: c.corHex || "#10E59B",
      }))
      .filter((c) => c.amount > 0);

    return { categories: catList, categoryExpenses: grouped };
  }, [rawCategorias, rawTransacoes]);

  const budgets: BudgetItem[] = useMemo(
    () =>
      rawOrcamentos.map((orc) => ({
        id: orc.id,
        categoryId: orc.categoriaId,
        initials: orc.categoriaNome.slice(0, 2).toUpperCase(),
        name: orc.categoriaNome,
        spent: orc.valorGasto,
        limit: orc.limiteMensal,
        color: orc.categoriaCorHex || "#10E59B",
      })),
    [rawOrcamentos]
  );

  // Estados de Interatividade da UI
  const [isMonthOpen, setIsMonthOpen] = useState(false);
  const [hoveredCategory, setHoveredCategory] = useState<CategoryExpense | null>(
    null
  );
  const [showNotifications, setShowNotifications] = useState(false);
  const [activeAccountSlide, setActiveAccountSlide] = useState(0);
  const accountsCarouselRef = useRef<HTMLDivElement>(null);

  const handleAccountsScroll = () => {
    const el = accountsCarouselRef.current;
    if (!el) return;
    const firstCard = el.firstElementChild as HTMLElement | null;
    if (!firstCard) return;
    const step = firstCard.offsetWidth + 16;
    const index = Math.round(el.scrollLeft / step);
    setActiveAccountSlide(
      Math.max(0, Math.min(accounts.length - 1, index))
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

  // Estado do Modal de Detalhes da Categoria
  const [selectedCategoryModalId, setSelectedCategoryModalId] = useState<
    string | null
  >(null);
  const [newCatExpenseDesc, setNewCatExpenseDesc] = useState("");
  const [newCatExpenseAmount, setNewCatExpenseAmount] = useState("");
  const [newCatExpensePaymentMethod, setNewCatExpensePaymentMethod] =
    useState("");
  const [newCatExpenseInstallments, setNewCatExpenseInstallments] =
    useState(1);

  // Estados dos Modais de Transação
  const [modalType, setModalType] = useState<"receita" | "despesa" | null>(null);
  const [amountInput, setAmountInput] = useState("");
  const [descriptionInput, setDescriptionInput] = useState("");
  const [selectedAccountId, setSelectedAccountId] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [installmentsCount, setInstallmentsCount] = useState<number>(1);

  // Estados de Pagamento, Detalhes e Ajustes de Cartão
  const [selectedCardForAction, setSelectedCardForAction] =
    useState<string>("");
  const [selectedCardDetailsId, setSelectedCardDetailsId] = useState<
    string | null
  >(null);
  const [showPayInvoiceModal, setShowPayInvoiceModal] = useState(false);
  const [payingAccount, setPayingAccount] = useState("");

  const [showAdjustLimitModal, setShowAdjustLimitModal] = useState(false);
  const [tempLimit, setTempLimit] = useState(1000);
  const [editCardName, setEditCardName] = useState("");
  const [editCardBrand, setEditCardBrand] = useState("Mastercard");
  const [editCardClosingDay, setEditCardClosingDay] = useState("");
  const [editCardDueDay, setEditCardDueDay] = useState("");

  const [showNewCardModal, setShowNewCardModal] = useState(false);
  const [newCardName, setNewCardName] = useState("");
  const [newCardLimit, setNewCardLimit] = useState("");

  // Estados de Detalhes, Configurações e Preferências de Contas Bancárias
  const [accountPrefsMap, setAccountPrefsMap] = useState<
    Record<string, AccountPreferences>
  >({});
  const [selectedAccountDetailsId, setSelectedAccountDetailsId] = useState<
    string | null
  >(null);
  const [settingsAccountId, setSettingsAccountId] = useState<string | null>(
    null
  );
  const [accountSubmitting, setAccountSubmitting] = useState(false);

  const [showAllAccountsModal, setShowAllAccountsModal] = useState(false);
  const [showNewAccountForm, setShowNewAccountForm] = useState(false);
  const [newAccountName, setNewAccountName] = useState("");
  const [newAccountType, setNewAccountType] = useState<
    "CORRENTE" | "POUPANCA" | "UNIVERSITARIA"
  >("CORRENTE");
  const [newAccountBalance, setNewAccountBalance] = useState("");
  const [newAccountColor, setNewAccountColor] = useState("#4DE8B3");

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) {
        setAccountPrefsMap(loadAccountPrefsMap());
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const allDespesaCategories = useMemo(
    () => rawCategorias.filter((c) => c.tipo === "DESPESA"),
    [rawCategorias]
  );
  const allReceitaCategories = useMemo(
    () => rawCategorias.filter((c) => c.tipo === "RECEITA"),
    [rawCategorias]
  );

  const selectedCategoryModal: CategoryExpense | null = useMemo(() => {
    if (!selectedCategoryModalId) return null;
    const activeCat = categories.find((c) => c.id === selectedCategoryModalId);
    if (activeCat) return activeCat;
    const rawCat = allDespesaCategories.find(
      (c) => c.id === selectedCategoryModalId
    );
    if (!rawCat) return null;
    return {
      id: rawCat.id,
      name: rawCat.nome,
      amount: 0,
      color: rawCat.corHex || "#10E59B",
    };
  }, [selectedCategoryModalId, categories, allDespesaCategories]);

  useEffect(() => {
    if (!selectedCardDetailsId) return;
    let active = true;
    const targetCardId = selectedCardDetailsId;

    transacoesApi
      .listar({ cartaoCreditoId: targetCardId })
      .then((txRes) => {
        if (!active) return;
        setCardTxByCardId((prev) => ({
          ...prev,
          [targetCardId]: txRes,
        }));
      })
      .catch((err) => {
        if (!active) return;
        setToastMessage(extractErrorInfo(err).message);
      });

    return () => {
      active = false;
    };
  }, [selectedCardDetailsId, refreshTick]);

  const visibleAccounts = useMemo(
    () =>
      accounts.filter(
        (acc) => !getAccountPrefs(accountPrefsMap, acc.id).archived
      ),
    [accounts, accountPrefsMap]
  );

  const defaultAccountId = useMemo(() => {
    const preferred = visibleAccounts.find(
      (acc) => getAccountPrefs(accountPrefsMap, acc.id).isDefault
    );
    return preferred?.id ?? visibleAccounts[0]?.id ?? accounts[0]?.id ?? "";
  }, [visibleAccounts, accounts, accountPrefsMap]);

  const effectiveTxSource = selectedAccountId || defaultAccountId;
  const effectiveCategoryId =
    selectedCategoryId ||
    (modalType === "receita"
      ? allReceitaCategories[0]?.id ?? ""
      : allDespesaCategories[0]?.id ?? "");
  const effectivePayingAccount = payingAccount || defaultAccountId;
  const effectiveCatPaymentSource =
    newCatExpensePaymentMethod ||
    (defaultAccountId ? `conta:${defaultAccountId}` : "");

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  }, []);

  // Cálculos dinâmicos
  const hasCustomTotalOrArchive = useMemo(
    () =>
      rawContas.some((c) => {
        const p = getAccountPrefs(accountPrefsMap, c.id);
        return p.archived || !p.includeInTotal;
      }),
    [rawContas, accountPrefsMap]
  );

  const totalAccountsBalance = hasCustomTotalOrArchive
    ? rawContas
      .filter((c) => {
        const p = getAccountPrefs(accountPrefsMap, c.id);
        return !p.archived && p.includeInTotal;
      })
      .reduce((acc, c) => acc + (Number(c.saldoDisponivel) || 0), 0)
    : dashboard?.saldoTotalContas ??
    accounts.reduce((acc, item) => acc + item.balance, 0);
  const totalSpent = categories.reduce((acc, item) => acc + item.amount, 0);
  const monthlyBudgetLimit = dashboard?.receitasMes || 1850;

  const totalUsedLimit = creditCards.reduce((acc, c) => acc + c.usedLimit, 0);
  const totalAvailableLimit = creditCards.reduce(
    (acc, c) => acc + Math.max(0, c.availableLimit),
    0
  );

  const activeCardForModal =
    creditCards.find((c) => c.id === selectedCardForAction) || creditCards[0];

  // Configuração do SVG do Gráfico de Rosca
  const radius = 78;
  const circumference = 2 * Math.PI * radius;

  const donutSegments = useMemo(() => {
    return categories.reduce<
      (CategoryExpense & {
        percent: number;
        arcLength: number;
        strokeDashoffset: number;
        acc: number;
      })[]
    >((list, cat) => {
      const prevAcc = list.length > 0 ? list[list.length - 1].acc : 0;
      const percent = totalSpent > 0 ? cat.amount / totalSpent : 0;
      const arcLength = percent * circumference;
      const strokeDashoffset = -prevAcc * circumference;
      list.push({
        ...cat,
        percent,
        arcLength,
        strokeDashoffset,
        acc: prevAcc + percent,
      });
      return list;
    }, []);
  }, [categories, totalSpent, circumference]);

  // Formatação de moeda
  const formatCurrency = (value: number, showDecimals = true) => {
    return value.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
      minimumFractionDigits: showDecimals ? 2 : 0,
      maximumFractionDigits: showDecimals ? 2 : 0,
    });
  };

  // Submissão do Modal de Receita / Despesa (API Real)
  const handleTransactionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericValue = parseFloat(amountInput.replace(",", "."));
    if (isNaN(numericValue) || numericValue <= 0) return;

    const isCreditCard = effectiveTxSource.startsWith("card:");
    const rawTargetId = effectiveTxSource.replace(/^(card:|conta:)/, "");

    if (!rawTargetId || !effectiveCategoryId) {
      showToast("Selecione uma conta/cartão e uma categoria válida.");
      return;
    }

    const baseDescription =
      descriptionInput.trim() ||
      rawCategorias.find((c) => c.id === effectiveCategoryId)?.nome ||
      (modalType === "receita" ? "Receita" : "Despesa");

    try {
      if (modalType === "receita") {
        await transacoesApi.criar({
          tipo: "RECEITA",
          contaId: rawTargetId,
          cartaoCreditoId: null,
          categoriaId: effectiveCategoryId,
          valor: numericValue,
          descricao: baseDescription,
          dataTransacao: todayIsoDate(),
          status: "PAGO",
        });
        showToast(`Receita de ${formatCurrency(numericValue)} adicionada com sucesso!`);
      } else if (modalType === "despesa") {
        const activeInstallments = isCreditCard ? Math.max(1, installmentsCount) : 1;
        if (isCreditCard && activeInstallments > 1) {
          await comprasParceladasApi.criar({
            cartaoCreditoId: rawTargetId,
            categoriaId: effectiveCategoryId,
            descricao: baseDescription,
            valorTotal: numericValue,
            totalParcelas: activeInstallments,
            dataCompra: todayIsoDate(),
          });
          showToast(
            `Compra parcelada em ${activeInstallments}x lançada no cartão!`
          );
        } else {
          await transacoesApi.criar({
            tipo: "DESPESA",
            contaId: isCreditCard ? null : rawTargetId,
            cartaoCreditoId: isCreditCard ? rawTargetId : null,
            categoriaId: effectiveCategoryId,
            valor: numericValue,
            descricao: baseDescription,
            dataTransacao: todayIsoDate(),
            status: isCreditCard ? "PENDENTE" : "PAGO",
          });
          showToast(
            isCreditCard
              ? `Despesa de ${formatCurrency(numericValue)} lançada no cartão!`
              : `Despesa de ${formatCurrency(numericValue)} registrada na conta!`
          );
        }
      }

      setAmountInput("");
      setDescriptionInput("");
      setInstallmentsCount(1);
      setModalType(null);
      triggerReload();
    } catch (err) {
      showToast(extractErrorInfo(err).message);
    }
  };

  // Pagamento da Fatura do Cartão Selecionado (API Real)
  const handlePayInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCardForModal?.faturaId) {
      showToast("Nenhuma fatura em aberto encontrada para este cartão.");
      return;
    }
    try {
      await faturasApi.pagar(activeCardForModal.faturaId, {
        contaId: effectivePayingAccount || null,
      });
      setShowPayInvoiceModal(false);
      showToast(
        `Fatura do ${activeCardForModal.name} paga com sucesso!`
      );
      triggerReload();
    } catch (err) {
      showToast(extractErrorInfo(err).message);
    }
  };

  // Ajuste dos Dados e Limite do Cartão Selecionado (API Real)
  const openCardSettingsModal = (card: CreditCardData) => {
    setSelectedCardForAction(card.id);
    setTempLimit(card.totalLimit);
    setEditCardName(card.name);
    setEditCardBrand(card.brand);
    setEditCardClosingDay(String(card.closingDayNum));
    setEditCardDueDay(String(card.dueDayNum));
    setShowAdjustLimitModal(true);
  };

  const handleSaveLimit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!activeCardForModal) return;

    const cleanedName = editCardName.trim() || activeCardForModal.name;
    const closingNum = Math.min(31, Math.max(1, parseInt(editCardClosingDay, 10) || activeCardForModal.closingDayNum));
    const dueNum = Math.min(31, Math.max(1, parseInt(editCardDueDay, 10) || activeCardForModal.dueDayNum));

    try {
      await cartoesApi.atualizar(activeCardForModal.id, {
        nomeCartao: cleanedName,
        bandeira: editCardBrand,
        limiteTotal: tempLimit,
        diaFechamento: closingNum,
        diaVencimento: dueNum,
        corHex: activeCardForModal.color,
      });
      setShowAdjustLimitModal(false);
      showToast(`Dados e limite do cartão "${cleanedName}" atualizados!`);
      triggerReload();
    } catch (err) {
      showToast(extractErrorInfo(err).message);
    }
  };

  // Criação de Novo Cartão (API Real)
  const handleAddNewCard = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericLimit = parseFloat(newCardLimit.replace(",", "."));
    if (!newCardName || isNaN(numericLimit) || numericLimit <= 0) return;

    try {
      const created = await cartoesApi.criar({
        nomeCartao: newCardName.trim(),
        bandeira: "Mastercard",
        limiteTotal: numericLimit,
        diaFechamento: 5,
        diaVencimento: 15,
        corHex: "#00E5FF",
      });
      setShowNewCardModal(false);
      setNewCardName("");
      setNewCardLimit("");
      showToast(`Cartão "${created.nomeCartao}" adicionado à lista!`);
      triggerReload();
    } catch (err) {
      showToast(extractErrorInfo(err).message);
    }
  };

  // Preferências locais, Exportação e Criação de Contas Bancárias
  const handleUpdateAccountPrefs = (
    accountId: string,
    patch: Partial<AccountPreferences>
  ) => {
    setAccountPrefsMap((prev) => {
      const next = updateAccountPrefsInMap(prev, accountId, patch);
      saveAccountPrefsMap(next);
      return next;
    });
  };

  const handleExportAccountCsv = useCallback(
    async (conta: ContaResponse) => {
      try {
        const [txList, ruRes, multasList] = await Promise.all([
          transacoesApi.listar({ contaId: conta.id }),
          ruApi.resumo().catch(() => null),
          bibliotecaApi.listarMultas("PAGA").catch(() => []),
        ]);

        const items: AccountMovementItem[] = [];
        for (const tx of txList) {
          const parts = parseIsoToLocalDateParts(tx.dataTransacao);
          const isIncome = tx.tipo === "RECEITA";
          const valor = Math.abs(Number(tx.valor) || 0);
          items.push({
            id: `tx-${tx.id}`,
            source: "transacao",
            transacaoId: tx.id,
            dateIso: parts.dateIso,
            dateBr: parts.dateBr,
            sortTimestamp: parts.timestamp,
            tipo: isIncome ? "ENTRADA" : "SAIDA",
            descricao: tx.descricao,
            categoriaModulo: tx.categoriaNome || "Geral",
            corHex: tx.categoriaCorHex || (isIncome ? "#4DE8B3" : "#FF85A1"),
            status: tx.status || "PAGO",
            valor,
            valorAssinado: isIncome ? valor : -valor,
          });
        }

        for (const r of ruRes?.recargas ?? []) {
          if (r.contaOrigemId !== conta.id) continue;
          const parts = parseIsoToLocalDateParts(r.dataRecarga);
          const valor = Math.abs(Number(r.valor) || 0);
          items.push({
            id: `ru-${r.id}`,
            source: "ru",
            dateIso: parts.dateIso,
            dateBr: parts.dateBr,
            sortTimestamp: parts.timestamp,
            tipo: "SAIDA",
            descricao: "Recarga de créditos no RU",
            categoriaModulo: "Restaurante Universitário",
            corHex: "#FFD166",
            status: "CONFIRMADA",
            valor,
            valorAssinado: -valor,
          });
        }

        for (const m of multasList) {
          if (m.contaPagamentoId !== conta.id) continue;
          const parts = parseIsoToLocalDateParts(m.dataPagamento);
          const valor = Math.abs(Number(m.valor) || 0);
          items.push({
            id: `multa-${m.id}`,
            source: "biblioteca",
            dateIso: parts.dateIso,
            dateBr: parts.dateBr,
            sortTimestamp: parts.timestamp,
            tipo: "SAIDA",
            descricao: m.livroTitulo
              ? `Multa Biblioteca — ${m.livroTitulo}`
              : m.justificativa || "Pagamento de multa da biblioteca",
            categoriaModulo: "Biblioteca",
            corHex: "#D6B2FF",
            status: "PAGA",
            valor,
            valorAssinado: -valor,
          });
        }

        items.sort((a, b) => b.sortTimestamp - a.sortTimestamp);
        downloadAccountStatementCsv(conta, items);
        showToast(`Extrato de "${conta.nomeBanco}" exportado em CSV.`);
      } catch (err) {
        showToast(extractErrorInfo(err).message);
      }
    },
    [showToast]
  );

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newAccountName.trim();
    if (!trimmedName || trimmedName.length > 50) {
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

    setAccountSubmitting(true);
    try {
      const created = await contasApi.criar({
        nomeBanco: trimmedName,
        tipo: newAccountType,
        saldoDisponivel: parsedBalance,
        corHex: newAccountColor,
      });
      setNewAccountName("");
      setNewAccountType("CORRENTE");
      setNewAccountBalance("");
      setNewAccountColor("#4DE8B3");
      setShowNewAccountForm(false);
      showToast(`Conta "${created.nomeBanco}" criada com sucesso!`);
      triggerReload();
    } catch (err) {
      showToast(extractErrorInfo(err).message);
    } finally {
      setAccountSubmitting(false);
    }
  };

  // Ações de Adicionar e Remover Gastos da Categoria (API Real)
  const handleAddExpenseToCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCategoryModal) return;
    const cleanAmount = parseFloat(newCatExpenseAmount.replace(",", "."));
    if (!newCatExpenseDesc.trim() || isNaN(cleanAmount) || cleanAmount <= 0) {
      showToast("Preencha a descrição e um valor válido para o gasto.");
      return;
    }

    const isCardMethod = effectiveCatPaymentSource.startsWith("card:");
    const targetId = effectiveCatPaymentSource.replace(/^(card:|conta:)/, "");
    if (!targetId) {
      showToast("Selecione uma conta ou cartão válido.");
      return;
    }

    const activeInstallments = isCardMethod
      ? Math.max(1, newCatExpenseInstallments)
      : 1;

    try {
      if (isCardMethod && activeInstallments > 1) {
        await comprasParceladasApi.criar({
          cartaoCreditoId: targetId,
          categoriaId: selectedCategoryModal.id,
          descricao: newCatExpenseDesc.trim(),
          valorTotal: cleanAmount,
          totalParcelas: activeInstallments,
          dataCompra: todayIsoDate(),
        });
      } else {
        await transacoesApi.criar({
          tipo: "DESPESA",
          contaId: isCardMethod ? null : targetId,
          cartaoCreditoId: isCardMethod ? targetId : null,
          categoriaId: selectedCategoryModal.id,
          valor: cleanAmount,
          descricao: newCatExpenseDesc.trim(),
          dataTransacao: todayIsoDate(),
          status: isCardMethod ? "PENDENTE" : "PAGO",
        });
      }

      setNewCatExpenseDesc("");
      setNewCatExpenseAmount("");
      setNewCatExpenseInstallments(1);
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

  const firstName = (user?.nome || "Estudante").trim().split(/\s+/)[0];
  const headerDateLabel = new Date()
    .toLocaleDateString("pt-BR", {
      weekday: "long",
      day: "2-digit",
      month: "long",
    })
    .toUpperCase();

  return (
    <div className="max-w-[1240px] mx-auto space-y-6 md:space-y-8 pb-6 md:pb-12 select-none relative">
      {/* TOAST FLUTUANTE DE FEEDBACK */}
      {toastMessage && (
        <div className="fixed bottom-20 md:bottom-6 left-4 right-4 md:left-auto md:right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl bg-[#1C1832] border border-[#4DE8B3]/40 text-white text-xs font-semibold shadow-2xl animate-in fade-in slide-in-from-bottom-3 duration-200">
          <Sparkles size={16} className="text-[#4DE8B3] shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* CABEÇALHO SUPERIOR */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-widest text-zinc-500 block mb-1">
              {headerDateLabel}
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              {getGreeting()}, {firstName}
            </h1>
          </div>

          {/* Botão de Notificações no Mobile (alinhado ao topo direito da saudação) */}
          <div className="md:hidden relative shrink-0">
            <button
              type="button"
              onClick={() => setShowNotifications(!showNotifications)}
              aria-label="Notificações"
              className="min-w-[44px] min-h-[44px] w-11 h-11 rounded-xl bg-[#131022] border border-white/10 flex items-center justify-center text-zinc-300 hover:text-white hover:border-white/20 transition-all relative cursor-pointer"
            >
              <Bell size={18} />
              <span className="w-2 h-2 rounded-full bg-[#4DE8B3] absolute top-2.5 right-2.5" />
            </button>
          </div>
        </div>

        {/* Ações do Topo */}
        <div className="flex items-center gap-2.5 sm:gap-3 relative w-full md:w-auto">
          <button
            type="button"
            onClick={() => setShowNotifications(!showNotifications)}
            aria-label="Notificações"
            className="hidden md:flex min-w-[44px] min-h-[44px] w-11 h-11 rounded-xl bg-[#131022] border border-white/10 items-center justify-center text-zinc-300 hover:text-white hover:border-white/20 transition-all relative cursor-pointer"
          >
            <Bell size={18} />
            <span className="w-2 h-2 rounded-full bg-[#4DE8B3] absolute top-2.5 right-2.5" />
          </button>

          {showNotifications && (
            <div className="fixed md:absolute left-4 right-4 md:left-auto md:right-0 top-36 md:top-14 md:w-80 rounded-2xl glass-popover p-4 z-40 space-y-2.5">
              <div className="flex items-center justify-between pb-2.5 glass-header">
                <span className="text-xs font-semibold text-white">
                  Notificações
                </span>
                <button
                  type="button"
                  onClick={() => setShowNotifications(false)}
                  aria-label="Fechar notificações"
                  className="glass-close-btn"
                >
                  <X size={15} />
                </button>
              </div>
              {creditCards.length === 0 ? (
                <p className="text-xs text-zinc-400">
                  Nenhuma fatura pendente no momento.
                </p>
              ) : (
                creditCards.slice(0, 2).map((card, i) => (
                  <p
                    key={card.id}
                    className={`text-xs leading-relaxed ${i > 0 ? "pt-1 border-t border-white/5 text-zinc-400" : "text-zinc-300"
                      }`}
                  >
                    A fatura do seu cartão{" "}
                    <strong className="text-white">{card.name}</strong> fecha dia{" "}
                    {card.closingDay} e vence dia {card.dueDay} (
                    {formatCurrency(card.usedLimit)}).
                  </p>
                ))
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => setModalType("receita")}
            className="flex-1 md:flex-initial min-h-[44px] flex items-center justify-center gap-2 px-4 sm:px-5 py-3 rounded-xl bg-[#131022] border border-white/10 text-xs font-semibold text-zinc-200 hover:text-white hover:bg-white/[0.04] hover:border-white/20 transition-all cursor-pointer"
          >
            <ArrowUp size={15} className="text-zinc-300 shrink-0" />
            <span>Adicionar Receita</span>
          </button>

          <button
            type="button"
            onClick={() => setModalType("despesa")}
            className="flex-1 md:flex-initial min-h-[44px] flex items-center justify-center gap-2 px-4 sm:px-5 py-3 rounded-xl bg-[#4DE8B3] text-[#090812] text-xs font-bold shadow-[0_0_25px_rgba(77,232,179,0.35)] hover:brightness-110 active:scale-[0.99] transition-all cursor-pointer"
          >

            <ArrowDown size={15} strokeWidth={2.5} className="shrink-0" />
            <span>Adicionar Despesa</span>
          </button>
        </div>
      </header>

      {/* SEÇÃO 1: MINHAS CONTAS (EXCLUSIVAMENTE CONTAS BANCÁRIAS COM SALDO DISPONÍVEL) */}
      <section className="space-y-3.5">
        <div className="flex items-end justify-between">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-widest text-zinc-400 block mb-0.5">
              MINHAS CONTAS
            </span>
            <div className="flex items-center gap-2 flex-wrap">
              <div
                className={`text-2xl font-bold tracking-tight ${totalAccountsBalance < 0 ? "text-red-400" : "text-white"
                  }`}
              >
                {formatCurrency(totalAccountsBalance)}
              </div>
              {totalAccountsBalance < 0 && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-red-500/15 border border-red-500/30 text-[10px] font-semibold text-red-400">
                  Saldo negativo
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setShowNewAccountForm(false);
              setShowAllAccountsModal(true);
            }}
            className="min-h-[44px] px-2 -mr-2 flex items-center gap-1 text-xs font-medium text-[#B583FF] hover:text-[#D6B2FF] transition-colors cursor-pointer"
          >
            <span>Ver todas</span>
            <ChevronRight size={14} />
          </button>
        </div>

        {/* Carrossel Horizontal no Mobile • Grid 3 Colunas no Desktop */}
        {visibleAccounts.length === 0 && accounts.length > 0 ? (
          <div className="rounded-2xl border border-white/[0.07] bg-[#131022] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-white">
                Todas as contas estão arquivadas
              </p>
              <p className="text-xs text-zinc-400 mt-0.5">
                Restaure uma conta em &ldquo;Ver todas&rdquo; para exibi-la aqui.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAllAccountsModal(true)}
              className="glass-btn-secondary text-xs shrink-0"
            >
              Ver todas as contas
            </button>
          </div>
        ) : (
          <div
            ref={accountsCarouselRef}
            onScroll={handleAccountsScroll}
            className="flex md:grid md:grid-cols-3 gap-4 md:gap-5 overflow-x-auto md:overflow-visible snap-x snap-mandatory scroll-smooth -mx-4 px-4 md:mx-0 md:px-0 pb-1 md:pb-0 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          >
            {visibleAccounts.map((acc) => {
              const accPrefs = getAccountPrefs(accountPrefsMap, acc.id);
              const isLowBalance =
                acc.balance >= 0 &&
                accPrefs.lowBalanceAlertEnabled &&
                acc.balance <= accPrefs.lowBalanceThreshold;
              return (
                <div
                  key={acc.id}
                  data-account-card
                  style={{
                    background: isLight
                      ? `radial-gradient(circle at 90% 90%, ${acc.glowColor}, transparent 60%), #FFFFFF`
                      : `radial-gradient(circle at 90% 90%, ${acc.glowColor}, transparent 60%), #131022`,
                  }}
                  className="account-card min-w-[84%] sm:min-w-[300px] md:min-w-0 shrink-0 snap-center rounded-2xl border border-white/[0.07] p-5 sm:p-6 flex flex-col justify-between min-h-[160px] md:min-h-[170px] hover:border-white/15 transition-all group"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="text-sm font-bold tracking-tight"
                        style={{
                          color: isLight
                            ? acc.bankName.toLowerCase().includes("brasil")
                              ? "#D97706"
                              : acc.bankName.toLowerCase().includes("nu")
                                ? "#7C3AED"
                                : "#0284C7"
                            : acc.badgeColor,
                        }}
                      >
                        {acc.badge}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedAccountDetailsId(acc.id)}
                      title={`Movimentação e ajustes de ${acc.bankName}`}
                      aria-label={`Abrir movimentação e configurações de ${acc.bankName}`}
                      className="min-w-[44px] min-h-[44px] -mr-2 -mt-2 flex items-center justify-center text-zinc-500 hover:text-zinc-300 transition-colors cursor-pointer"
                    >
                      <MoreHorizontal size={18} />
                    </button>
                  </div>

                  <div className="my-4">
                    <span className="text-xs text-zinc-400 block mb-1">
                      {acc.type}
                    </span>
                    <span
                      className={`text-2xl font-bold tracking-tight ${acc.balance < 0 && !accPrefs.hideBalanceOnCard
                          ? "text-red-400"
                          : "text-white"
                        }`}
                    >
                      {accPrefs.hideBalanceOnCard
                        ? "R$ •••••"
                        : formatCurrency(acc.balance)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="text-zinc-500 font-medium">{acc.bankName}</span>
                    {acc.balance < 0 ? (
                      <span className="px-2 py-0.5 rounded-md bg-red-500/15 border border-red-500/30 text-[10px] font-semibold text-red-400">
                        Saldo negativo
                      </span>
                    ) : isLowBalance ? (
                      <span className="px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/30 text-[10px] font-semibold text-amber-300">
                        Saldo baixo
                      </span>
                    ) : !accPrefs.includeInTotal ? (
                      <span className="text-zinc-400 font-medium">
                        Fora do total
                      </span>
                    ) : (
                      <span
                        className="font-semibold"
                        style={{
                          color: isLight ? "#059669" : acc.footerRightColor,
                        }}
                      >
                        {acc.footerRight}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Indicadores do Carrossel (Visíveis apenas no Mobile) */}
        <div className="flex md:hidden items-center justify-center gap-1.5 pt-1">
          {visibleAccounts.map((acc, idx) => {
            const isActive = activeAccountSlide === idx;
            return (
              <button
                key={acc.id}
                type="button"
                onClick={() => scrollToAccountSlide(idx)}
                aria-label={`Ir para conta ${acc.bankName}`}
                className="py-2 px-1 flex items-center justify-center cursor-pointer"
              >
                <span
                  className={`h-1.5 rounded-full transition-all duration-300 ${isActive
                    ? "w-6 bg-[#4DE8B3] shadow-[0_0_8px_#4DE8B3]"
                    : "w-1.5 bg-white/20"
                    }`}
                />
              </button>
            );
          })}
        </div>
      </section>

      {/* SEÇÃO 2: CARTÕES DE CRÉDITO (LISTA DISCRETA E MINIMALISTA, UM CARTÃO ABAIXO DO OUTRO) */}
      <section className="rounded-2xl bg-[#131022] border border-white/[0.07] p-4 sm:p-6 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-white/[0.06]">
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-bold uppercase tracking-wider text-white">
              Cartões de Crédito
            </span>
            <span className="text-[11px] text-zinc-500 font-normal">
              ({creditCards.length})
            </span>
          </div>

          <div className="flex items-center gap-4 text-xs">
            <div className="hidden sm:flex items-center gap-2 text-zinc-400">
              <span>
                Faturas: <strong className="text-white font-semibold">{formatCurrency(totalUsedLimit)}</strong>
              </span>
              <span className="text-zinc-600">•</span>
              <span>
                Livre: <strong className="text-[#4DE8B3] font-semibold">{formatCurrency(totalAvailableLimit)}</strong>
              </span>
            </div>

            <button
              type="button"
              onClick={() => setShowNewCardModal(true)}
              className="min-h-[44px] px-2.5 -mr-2 flex items-center gap-1 text-[11px] font-semibold text-[#D6B2FF] hover:text-white transition-colors cursor-pointer"
            >
              <Plus size={14} />
              <span>Adicionar cartão</span>
            </button>
          </div>
        </div>

        {/* Lista Minimalista: Um Cartão Abaixo do Outro (Clique abre todas as compras e opções) */}
        <div className="divide-y divide-white/[0.06]">
          {creditCards.map((card) => {
            const availLimit = card.availableLimit;
            const isLimitExceeded =
              card.usedLimit > card.totalLimit || availLimit < 0;
            const uPercent =
              card.totalLimit > 0
                ? Math.round((card.usedLimit / card.totalLimit) * 100)
                : 0;
            const barUsedPercent = isLimitExceeded
              ? 100
              : Math.min(100, Math.max(0, uPercent));
            const barAvailPercent = isLimitExceeded
              ? 0
              : Math.max(0, 100 - barUsedPercent);

            return (
              <div
                key={card.id}
                role="button"
                tabIndex={0}
                onClick={() => {
                  setSelectedCardForAction(card.id);
                  setSelectedCardDetailsId(card.id);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedCardForAction(card.id);
                    setSelectedCardDetailsId(card.id);
                  }
                }}
                className="py-3.5 first:pt-1 last:pb-1 flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-6 hover:bg-white/[0.03] -mx-2 px-3 rounded-xl transition-all cursor-pointer group"
              >
                {/* 1. Nome do Cartão e Status da Fatura */}
                <div className="flex items-center justify-between md:justify-start gap-3 min-w-[220px]">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border border-white/10 group-hover:scale-105 transition-transform"
                      style={{
                        backgroundColor: `${card.color}18`,
                        color: card.accentColor,
                      }}
                    >
                      <CreditCard size={16} />
                    </div>

                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-white group-hover:text-[#D6B2FF] transition-colors">
                          {card.name}
                        </span>
                        <span className="text-[11px] text-zinc-500">
                          {card.brand}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 text-[11px] mt-0.5">
                        <span className="flex items-center gap-1 text-[#FFD166] font-medium">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#FFD166] animate-pulse" />
                          {card.status === "paga" ? "Fatura paga" : "Fatura aberta"}
                        </span>
                        <span className="text-zinc-600">•</span>
                        <span className="text-zinc-400">Vence {card.dueDay}</span>
                      </div>
                    </div>
                  </div>

                  <ChevronRight
                    size={16}
                    className="md:hidden text-zinc-500 group-hover:text-white transition-colors"
                  />
                </div>

                {/* 2. Barra de Limite Usado e Disponível */}
                <div className="flex-1 max-w-lg w-full space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-zinc-400">
                      Usado:{" "}
                      <strong className="text-white font-semibold">
                        {formatCurrency(card.usedLimit)}
                      </strong>{" "}
                      <span
                        className={`text-[10px] ${isLimitExceeded
                          ? "text-red-400 font-semibold"
                          : "text-zinc-500"
                          }`}
                      >
                        ({uPercent}%)
                      </span>
                      {isLimitExceeded && (
                        <span className="ml-1.5 inline-flex items-center px-1.5 py-0.5 rounded-md bg-red-500/15 border border-red-500/30 text-[10px] font-semibold text-red-400">
                          Limite excedido
                        </span>
                      )}
                    </span>

                    <span className="text-zinc-400">
                      Disponível:{" "}
                      <strong
                        className={`font-semibold ${isLimitExceeded ? "text-red-400" : "text-[#4DE8B3]"
                          }`}
                      >
                        {formatCurrency(availLimit)}
                      </strong>{" "}
                      <span className="text-[10px] text-zinc-500">
                        (de {formatCurrency(card.totalLimit, false)})
                      </span>
                    </span>
                  </div>

                  {/* Barra Fina e Discreta */}
                  <div className="w-full h-2 rounded-full bg-[#1A162B] border border-white/5 overflow-hidden flex">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${isLimitExceeded ? "bg-red-500" : ""
                        }`}
                      style={{
                        width: `${barUsedPercent}%`,
                        ...(isLimitExceeded ? {} : { backgroundColor: card.color }),
                      }}
                      title={`Limite usado: ${formatCurrency(card.usedLimit)} (${uPercent}%)`}
                    />
                    {!isLimitExceeded && barAvailPercent > 0 && (
                      <div
                        className="h-full rounded-full transition-all duration-500 opacity-60 ml-0.5"
                        style={{
                          width: `${barAvailPercent}%`,
                          backgroundColor: "#4DE8B3",
                        }}
                        title={`Limite disponível: ${formatCurrency(availLimit)} (${barAvailPercent}%)`}
                      />
                    )}
                  </div>
                </div>

                {/* 3. Indicador Discreto para Ver Compras e Ajustes */}
                <div className="hidden md:flex items-center gap-1.5 text-xs text-zinc-400 group-hover:text-white shrink-0">
                  <span>Ver compras</span>
                  <ChevronRight
                    size={15}
                    className="group-hover:translate-x-0.5 transition-transform"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* SEÇÃO 3: OS DOIS GRÁFICOS (RESUMO MENSAL E ORÇAMENTO RESTANTE EM 2 COLUNAS) */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* GRÁFICO 1: DESPESAS POR CATEGORIA (GRÁFICO DE ROSCA EM SVG) */}
        <div className="rounded-2xl bg-[#131022] border border-white/[0.07] p-5 sm:p-7 flex flex-col justify-between hover:border-white/15 transition-all">
          <div className="flex items-start justify-between mb-6">
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400 block mb-1">
                RESUMO MENSAL
              </span>
              <h2 className="text-lg font-bold text-white">
                Despesas por Categoria
              </h2>
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setIsMonthOpen(!isMonthOpen)}
                className="min-h-[44px] flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#19152B] border border-white/10 text-xs text-zinc-300 hover:text-white transition-colors cursor-pointer"
              >
                <span>{selectedMonth}</span>
                <ChevronDown size={14} className="text-zinc-400" />
              </button>

              {isMonthOpen && (
                <div className="absolute right-0 mt-2 w-40 rounded-xl bg-[#19152B] border border-white/10 py-1.5 shadow-xl z-20 max-h-60 overflow-y-auto">
                  {MESES_NOMES.map((mesNome) => (
                    <button
                      key={mesNome}
                      type="button"
                      onClick={() => {
                        setSelectedMonth(mesNome);
                        setIsMonthOpen(false);
                      }}
                      className={`w-full min-h-[40px] flex items-center text-left px-4 py-2 text-xs transition-colors cursor-pointer ${selectedMonth === mesNome
                        ? "text-[#4DE8B3] font-semibold bg-white/5"
                        : "text-zinc-300 hover:bg-white/5"
                        }`}
                    >
                      {mesNome}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Donut Chart lado a lado com a Lista de Categorias */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-6 sm:gap-8 my-auto py-2">
            <div className="relative w-48 h-48 flex items-center justify-center shrink-0">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 200 200">
                <circle
                  cx="100"
                  cy="100"
                  r={radius}
                  fill="transparent"
                  stroke="#1C1830"
                  strokeWidth="20"
                />

                {donutSegments.map((seg) => {
                  const isHovered = hoveredCategory?.id === seg.id;
                  const isAnyHovered = hoveredCategory !== null;

                  return (
                    <circle
                      key={seg.id}
                      cx="100"
                      cy="100"
                      r={radius}
                      fill="transparent"
                      stroke={seg.color}
                      strokeWidth={isHovered ? "24" : "20"}
                      strokeDasharray={`${seg.arcLength} ${circumference}`}
                      strokeDashoffset={seg.strokeDashoffset}
                      strokeLinecap="butt"
                      onMouseEnter={() => setHoveredCategory(seg)}
                      onMouseLeave={() => setHoveredCategory(null)}
                      onClick={() => setSelectedCategoryModalId(seg.id)}
                      className="transition-all duration-300 cursor-pointer"
                      style={{
                        opacity: isAnyHovered && !isHovered ? 0.3 : 1,
                      }}
                    >
                      <title>{`Clique para abrir todos os gastos de ${seg.name}`}</title>
                    </circle>
                  );
                })}
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4 pointer-events-none">
                <span className="text-[11px] text-zinc-400">
                  {hoveredCategory ? hoveredCategory.name : "Total gasto"}
                </span>
                <span className="text-2xl font-bold text-white tracking-tight my-0.5">
                  {hoveredCategory
                    ? formatCurrency(hoveredCategory.amount, false)
                    : formatCurrency(totalSpent, false)}
                </span>
                <span className="text-[11px] text-zinc-500">
                  {hoveredCategory
                    ? `${totalSpent > 0 ? Math.round((hoveredCategory.amount / totalSpent) * 100) : 0}% do total`
                    : `da renda de ${formatCurrency(monthlyBudgetLimit, false)}`}
                </span>
              </div>
            </div>

            <div className="w-full flex flex-col divide-y divide-white/[0.06]">
              {categories.length === 0 ? (
                <p className="text-xs text-zinc-500 text-center py-4">
                  Nenhuma despesa registrada em {selectedMonth}.
                </p>
              ) : (
                categories.map((cat) => {
                  const percent = totalSpent > 0 ? Math.round((cat.amount / totalSpent) * 100) : 0;
                  const isHovered = hoveredCategory?.id === cat.id;

                  return (
                    <div
                      key={cat.id}
                      onMouseEnter={() => setHoveredCategory(cat)}
                      onMouseLeave={() => setHoveredCategory(null)}
                      onClick={() => setSelectedCategoryModalId(cat.id)}
                      className="min-h-[44px] flex items-center justify-between py-3 px-2.5 rounded-xl hover:bg-white/[0.04] transition-all cursor-pointer group"
                      title={`Clique para ver todos os gastos de ${cat.name}`}
                      style={{
                        opacity: hoveredCategory && !isHovered ? 0.4 : 1,
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0 transition-transform duration-200"
                          style={{
                            backgroundColor: cat.color,
                            transform: isHovered ? "scale(1.3)" : "scale(1)",
                          }}
                        />
                        <span
                          className={`text-xs transition-colors ${isHovered
                            ? "text-white font-semibold"
                            : "text-zinc-200 font-medium group-hover:text-white"
                            }`}
                        >
                          {cat.name}
                        </span>
                      </div>

                      <div className="flex items-center gap-3 text-xs">
                        <span className="font-bold text-white">
                          {formatCurrency(cat.amount, false)}
                        </span>
                        <span className="text-zinc-500 w-8 text-right font-medium">
                          {percent}%
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* GRÁFICO 2: ORÇAMENTO RESTANTE (BARRAS DE PROGRESSO) */}
        <div className="rounded-2xl bg-[#131022] border border-white/[0.07] p-5 sm:p-7 flex flex-col justify-between hover:border-white/15 transition-all">
          <div className="mb-6">
            <span className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400 block mb-1">
              CONTROLE SEUS GASTOS
            </span>
            <h2 className="text-lg font-bold text-white">Orçamento Restante</h2>
          </div>

          <div className="flex flex-col justify-between gap-5 my-auto">
            {budgets.length === 0 ? (
              <p className="text-xs text-zinc-500 text-center py-6">
                Nenhum orçamento cadastrado para {selectedMonth}.
              </p>
            ) : (
              budgets.map((item) => {
                const remaining = Math.max(0, item.limit - item.spent);
                const progress = item.limit > 0 ? Math.min((item.spent / item.limit) * 100, 100) : 0;

                return (
                  <div
                    key={item.id}
                    onClick={() => {
                      setSelectedCategoryModalId(item.categoryId);
                    }}
                    className="flex items-start gap-3.5 p-2 rounded-xl hover:bg-white/[0.03] transition-all cursor-pointer group"
                    title={`Clique para ver os gastos de ${item.name}`}
                  >
                    <div
                      className="w-11 h-11 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 group-hover:scale-105 transition-transform"
                      style={{
                        backgroundColor: `${item.color}15`,
                        color: item.color,
                      }}
                    >
                      {item.initials}
                    </div>

                    <div className="flex-1 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-white group-hover:text-[#4DE8B3] transition-colors">
                          {item.name}
                        </span>
                        <span className="text-xs text-zinc-400">
                          {formatCurrency(remaining, false)} restantes
                        </span>
                      </div>

                      <div className="w-full h-2 rounded-full bg-[#1E1A34] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${progress}%`,
                            backgroundColor: item.color,
                          }}
                        />
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-zinc-500">
                        <span>
                          {formatCurrency(item.spent, false)} gastos de{" "}
                          {formatCurrency(item.limit, false)}
                        </span>
                        <span className="text-[10px] text-zinc-500 group-hover:text-zinc-300 transition-colors">
                          Ver extrato →
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="pt-4 border-t border-white/5 mt-4 flex items-center justify-between text-xs">
            <span className="text-zinc-400">Meta mensal de gastos:</span>
            <span className="font-bold text-white">
              {formatCurrency(monthlyBudgetLimit, false)}
            </span>
          </div>
        </div>
      </section>



      {/* MODAL 1: ADICIONAR RECEITA OU DESPESA */}
      <GlassModal
        isOpen={Boolean(modalType)}
        onClose={() => setModalType(null)}
        title={
          modalType === "receita"
            ? "Adicionar Nova Receita"
            : "Adicionar Nova Despesa"
        }
        subtitle={
          modalType === "receita"
            ? "Registre uma entrada em suas contas bancárias"
            : "Registre um gasto em conta ou cartão de crédito"
        }
        onSubmit={handleTransactionSubmit}
        footer={
          <>
            <button
              type="button"
              onClick={() => setModalType(null)}
              className="glass-btn-secondary min-h-[42px] text-xs"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="glass-btn-primary min-h-[42px] flex items-center justify-center gap-1.5 text-xs"
            >
              <Plus size={14} strokeWidth={2.5} />
              <span>Confirmar</span>
            </button>
          </>
        }
      >
        {modalType === "despesa" && (
          <div>
            <label className="glass-label">
              Descrição da Compra (opcional)
            </label>
            <input
              type="text"
              placeholder="Ex: Fone Bluetooth, Livro de Cálculo..."
              value={descriptionInput}
              onChange={(e) => setDescriptionInput(e.target.value)}
              className="glass-input min-h-[44px]"
            />
          </div>
        )}

        <div>
          <label className="glass-label">
            {modalType === "despesa" && effectiveTxSource.startsWith("card:")
              ? "Valor Total da Compra (R$)"
              : "Valor (R$)"}
          </label>
          <input
            type="number"
            step="0.01"
            required
            placeholder="Ex: 150.00"
            value={amountInput}
            onChange={(e) => setAmountInput(e.target.value)}
            className="glass-input min-h-[44px] tabular-nums"
          />
        </div>

        <div>
          <label className="glass-label">
            {modalType === "receita" ? "Conta de Depósito" : "Forma de Pagamento"}
          </label>
          <select
            value={effectiveTxSource}
            onChange={(e) => {
              const nextId = e.target.value;
              setSelectedAccountId(nextId);
              if (!nextId.startsWith("card:")) {
                setInstallmentsCount(1);
              }
            }}
            className="glass-input min-h-[44px] cursor-pointer"
          >
            <optgroup label="Contas Bancárias">
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.bankName} - {acc.type} ({formatCurrency(acc.balance)})
                </option>
              ))}
            </optgroup>
            {modalType === "despesa" && (
              <optgroup label="Cartões de Crédito">
                {creditCards.map((card) => (
                  <option key={card.id} value={`card:${card.id}`}>
                    {card.name} (Fatura Atual: {formatCurrency(card.usedLimit)})
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        </div>

        {/* Opção de Parcelamento no Cartão de Crédito */}
        {modalType === "despesa" && effectiveTxSource.startsWith("card:") && (
          <div className="glass-summary p-4 rounded-xl space-y-2.5">
            <label className="glass-label mb-0 flex items-center gap-1.5 text-zinc-300">
              <CreditCard size={14} className="text-emerald-400" />
              <span>Número de Parcelas</span>
            </label>

            <input
              type="number"
              min="1"
              max="48"
              required
              value={installmentsCount}
              onChange={(e) =>
                setInstallmentsCount(
                  Math.max(1, parseInt(e.target.value, 10) || 1)
                )
              }
              placeholder="Ex: 1, 3, 10..."
              className="glass-input min-h-[44px] tabular-nums"
            />

            {(() => {
              const parsedTotal = parseFloat(amountInput.replace(",", "."));
              if (isNaN(parsedTotal) || parsedTotal <= 0) return null;
              const installmentValue = parsedTotal / installmentsCount;
              return (
                <div className="flex items-center justify-between text-[11px] pt-2 border-t border-white/[0.07] text-zinc-300">
                  <span>
                    {installmentsCount > 1
                      ? `${installmentsCount}x de ${formatCurrency(installmentValue)} (1ª parcela nesta fatura)`
                      : "Pagamento em 1x à vista na fatura"}
                  </span>
                  <strong className="text-emerald-400 font-semibold tabular-nums">
                    {formatCurrency(installmentValue)}
                  </strong>
                </div>
              );
            })()}
          </div>
        )}

        <div>
          <label className="glass-label">Categoria</label>
          <CategoryPicker
            categorias={rawCategorias}
            tipo={modalType === "receita" ? "RECEITA" : "DESPESA"}
            value={effectiveCategoryId}
            onChange={setSelectedCategoryId}
            onCategoryCreated={(nova) => {
              setRawCategorias((prev) =>
                prev.some((c) => c.id === nova.id) ? prev : [...prev, nova]
              );
              setSelectedCategoryId(nova.id);
              showToast(`Categoria "${nova.nome}" criada!`);
            }}
          />
        </div>
      </GlassModal>

      {/* MODAL DETALHES DO CARTÃO (COMPRAS DO CARTÃO + PAGAR FATURA E AJUSTES NO TOPO) */}
      {selectedCardDetailsId && (() => {
        const selectedCard =
          creditCards.find((c) => c.id === selectedCardDetailsId) ||
          creditCards[0];
        if (!selectedCard) return null;

        const availLimit = selectedCard.availableLimit;
        const isLimitExceeded =
          selectedCard.usedLimit > selectedCard.totalLimit || availLimit < 0;
        const uPercent =
          selectedCard.totalLimit > 0
            ? Math.round((selectedCard.usedLimit / selectedCard.totalLimit) * 100)
            : 0;
        const barUsedPercent = isLimitExceeded
          ? 100
          : Math.min(100, Math.max(0, uPercent));
        const barAvailPercent = isLimitExceeded
          ? 0
          : Math.max(0, 100 - barUsedPercent);

        // Reúne todas as compras em faturas não pagas vinculadas a este cartão
        const cardFaturasList = rawFaturas.filter(
          (f) => f.cartaoId === selectedCard.id
        );
        const cardFaturasMap = new Map(cardFaturasList.map((f) => [f.id, f]));
        const paidFaturaIds = new Set(
          cardFaturasList.filter((f) => f.status === "PAGA").map((f) => f.id)
        );
        const catMetaMap = new Map(
          allDespesaCategories.map((c) => [
            c.id,
            { name: c.nome, color: c.corHex || "#D6B2FF" },
          ])
        );
        const rawCardTx =
          cardTxByCardId[selectedCard.id] ??
          rawTransacoes.filter((tx) => tx.cartaoCreditoId === selectedCard.id);

        const cardPurchases = rawCardTx
          .filter(
            (tx) =>
              tx.tipo === "DESPESA" &&
              (!tx.faturaId || !paidFaturaIds.has(tx.faturaId))
          )
          .map((tx) => {
            const parts = tx.dataTransacao.slice(0, 10).split("-");
            const dateStr =
              parts.length === 3
                ? `${parts[2]} de ${MESES_NOMES[Number(parts[1]) - 1]?.slice(0, 3).toLowerCase()}.`
                : tx.dataTransacao;
            const catMeta = catMetaMap.get(tx.categoriaId);
            const fatura = tx.faturaId
              ? cardFaturasMap.get(tx.faturaId)
              : undefined;
            const invoiceLabel =
              fatura && (fatura.mes !== mes || fatura.ano !== ano)
                ? `Fatura ${String(fatura.mes).padStart(2, "0")}/${fatura.ano}`
                : undefined;

            return {
              id: tx.id,
              categoryId: tx.categoriaId,
              description: tx.descricao,
              amount: tx.valor,
              date: dateStr,
              categoryName: tx.categoriaNome || catMeta?.name || "Outros",
              categoryColor: tx.categoriaCorHex || catMeta?.color || "#D6B2FF",
              installments: tx.totalParcelas ?? undefined,
              numeroParcela: tx.numeroParcela ?? undefined,
              invoiceLabel,
            };
          });

        return (
          <GlassModal
            isOpen={true}
            onClose={() => setSelectedCardDetailsId(null)}
            maxWidthClass="max-w-lg"
            zIndexClass="z-[60]"
            icon={
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border border-white/10"
                style={{
                  backgroundColor: `${selectedCard.color}20`,
                  color: selectedCard.accentColor,
                }}
              >
                <CreditCard size={18} />
              </div>
            }
            title={selectedCard.name}
            subtitle={
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-400">
                <span>{selectedCard.brand}</span>
                <span>•</span>
                <span>Fecha {selectedCard.closingDay}</span>
                <span>•</span>
                <span className="text-[#FFD166] font-medium">
                  Vence {selectedCard.dueDay}
                </span>
              </div>
            }
            footer={
              <>
                <button
                  type="button"
                  onClick={() => openCardSettingsModal(selectedCard)}
                  className="glass-btn-secondary min-h-[40px] flex items-center justify-center gap-2 text-xs"
                >
                  <SlidersHorizontal size={14} className="text-zinc-300" />
                  <span>Ajustes e dados</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCardForAction(selectedCard.id);
                    setShowPayInvoiceModal(true);
                  }}
                  className="glass-btn-primary min-h-[40px] flex items-center justify-center gap-2 text-xs"
                >
                  <CheckCircle2 size={15} strokeWidth={2.5} />
                  <span>Pagar fatura</span>
                </button>
              </>
            }
          >
            {/* Resumo Único de Limite do Cartão */}
            <div className="glass-summary p-4 rounded-xl space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-zinc-400">
                  Fatura / Usado:{" "}
                  <strong className="text-white font-semibold tabular-nums">
                    {formatCurrency(selectedCard.usedLimit)}
                  </strong>{" "}
                  <span
                    className={`text-[10px] tabular-nums ${isLimitExceeded
                      ? "text-red-400 font-semibold"
                      : "text-zinc-400"
                      }`}
                  >
                    ({uPercent}%)
                  </span>
                  {isLimitExceeded && (
                    <span className="ml-1.5 inline-flex items-center px-1.5 py-0.5 rounded bg-red-500/15 border border-red-500/30 text-[10px] font-semibold text-red-400">
                      Limite excedido
                    </span>
                  )}
                </span>
                <span className="text-zinc-400">
                  Disponível:{" "}
                  <strong
                    className={`font-semibold tabular-nums ${isLimitExceeded ? "text-red-400" : "text-emerald-400"
                      }`}
                  >
                    {formatCurrency(availLimit)}
                  </strong>
                </span>
              </div>

              <div className="w-full h-1.5 rounded-full bg-white/[0.06] overflow-hidden flex">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${isLimitExceeded ? "bg-red-500" : ""
                    }`}
                  style={{
                    width: `${barUsedPercent}%`,
                    ...(isLimitExceeded
                      ? {}
                      : { backgroundColor: selectedCard.color }),
                  }}
                />
                {!isLimitExceeded && barAvailPercent > 0 && (
                  <div
                    className="h-full rounded-full transition-all duration-500 opacity-60 ml-0.5"
                    style={{
                      width: `${barAvailPercent}%`,
                      backgroundColor: "#34d399",
                    }}
                  />
                )}
              </div>

              <div className="flex items-center justify-between text-[11px] text-zinc-400 tabular-nums">
                <span>
                  Limite total: {formatCurrency(selectedCard.totalLimit)}
                </span>
                <span>{cardPurchases.length} compras registradas</span>
              </div>
            </div>

            {/* Lista Plana de Compras Neste Cartão */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Compras neste cartão
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedAccountId(`card:${selectedCard.id}`);
                    setSelectedCardDetailsId(null);
                    setModalType("despesa");
                  }}
                  className="text-[11px] font-semibold text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Plus size={13} />
                  <span>Nova compra</span>
                </button>
              </div>

              <div className="divide-y divide-white/[0.06] max-h-64 sm:max-h-72 overflow-y-auto glass-scroll pr-1">
                {cardPurchases.length === 0 ? (
                  <div className="text-center py-8 px-4 text-zinc-500 text-xs">
                    Nenhuma compra lançada neste cartão até o momento.
                  </div>
                ) : (
                  cardPurchases.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between py-2.5 px-2.5 rounded-lg hover:bg-white/[0.03] transition-colors group"
                    >
                      <div className="flex items-center gap-3 min-w-0 pr-2">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: item.categoryColor }}
                        />
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-medium text-white truncate">
                            {item.description}
                          </p>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[11px] text-zinc-400">
                            <span>{item.date}</span>
                            <span
                              className="px-1.5 py-0.5 rounded bg-white/[0.05] font-medium"
                              style={{ color: item.categoryColor }}
                            >
                              {item.categoryName}
                            </span>
                            {item.installments && item.installments > 1 && (
                              <span className="bg-white/[0.05] px-1.5 py-0.5 rounded text-zinc-300 tabular-nums">
                                {item.numeroParcela
                                  ? `${item.numeroParcela}/${item.installments}`
                                  : `${item.installments}x`}{" "}
                                (Total:{" "}
                                {formatCurrency(item.amount * item.installments)})
                              </span>
                            )}
                            {item.invoiceLabel && (
                              <span className="text-[11px] bg-white/[0.05] px-1.5 py-0.5 rounded text-zinc-300">
                                {item.invoiceLabel}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <div className="text-right tabular-nums">
                          <span className="text-xs sm:text-sm font-semibold text-white block">
                            {formatCurrency(item.amount)}
                          </span>
                          {item.installments && item.installments > 1 && (
                            <span className="text-[10px] text-zinc-500 block">
                              parcela do mês
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            handleRemoveCategoryExpense(
                              item.categoryId,
                              item.id
                            )
                          }
                          title="Remover compra"
                          aria-label={`Remover compra ${item.description}`}
                          className="min-w-[36px] min-h-[36px] -mr-1 flex items-center justify-center text-zinc-500 hover:text-red-400 rounded-lg transition-colors cursor-pointer"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </GlassModal>
        );
      })()}

      {/* MODAL 2: PAGAR FATURA DO CARTÃO */}
      <GlassModal
        isOpen={Boolean(showPayInvoiceModal && activeCardForModal)}
        onClose={() => setShowPayInvoiceModal(false)}
        zIndexClass="z-[70]"
        icon={
          activeCardForModal ? (
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center border border-white/10"
              style={{
                backgroundColor: `${activeCardForModal.color}20`,
                color: activeCardForModal.accentColor,
              }}
            >
              <CreditCard size={18} />
            </div>
          ) : null
        }
        title="Pagar Fatura"
        subtitle={
          activeCardForModal
            ? `${activeCardForModal.name} • ${activeCardForModal.brand}`
            : undefined
        }
        onSubmit={handlePayInvoice}
        footer={
          <>
            <button
              type="button"
              onClick={() => setShowPayInvoiceModal(false)}
              className="glass-btn-secondary min-h-[42px] text-xs"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={
                !activeCardForModal?.faturaId ||
                (activeCardForModal?.faturaValor ?? 0) <= 0
              }
              className="glass-btn-primary min-h-[42px] flex items-center justify-center gap-1.5 text-xs"
            >
              <CheckCircle2 size={14} />
              <span>Confirmar Pagamento</span>
            </button>
          </>
        }
      >
        {activeCardForModal && (
          <>
            <div className="glass-summary p-4 rounded-xl flex items-center justify-between">
              <div>
                <span className="text-xs text-zinc-400 block mb-0.5">
                  Fatura {String(activeCardForModal.faturaMes).padStart(2, "0")}/
                  {activeCardForModal.faturaAno}
                </span>
                <span className="text-2xl font-bold text-white tabular-nums">
                  {formatCurrency(activeCardForModal.faturaValor)}
                </span>
              </div>
              <span className="text-xs text-[#FFD166] bg-[#FFD166]/10 px-2.5 py-1 rounded-lg border border-[#FFD166]/20 font-medium">
                Vence em {activeCardForModal.dueDay}
              </span>
            </div>

            <div>
              <label className="glass-label">Debitar de qual conta?</label>
              <select
                value={effectivePayingAccount}
                onChange={(e) => setPayingAccount(e.target.value)}
                className="glass-input min-h-[44px] cursor-pointer"
              >
                <option value="">Sem débito em conta</option>
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.bankName} - Saldo: {formatCurrency(acc.balance)}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}
      </GlassModal>

      {/* MODAL 3: AJUSTES E EDIÇÃO DE DADOS DO CARTÃO */}
      <GlassModal
        isOpen={Boolean(showAdjustLimitModal && activeCardForModal)}
        onClose={() => setShowAdjustLimitModal(false)}
        zIndexClass="z-[70]"
        icon={
          activeCardForModal ? (
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center border border-white/10"
              style={{
                backgroundColor: `${activeCardForModal.color}20`,
                color: activeCardForModal.accentColor,
              }}
            >
              <SlidersHorizontal size={18} />
            </div>
          ) : null
        }
        title="Ajustes do Cartão"
        subtitle={
          activeCardForModal
            ? `Editar dados e limite • ${activeCardForModal.brand}`
            : undefined
        }
        onSubmit={handleSaveLimit}
        footer={
          <>
            <button
              type="button"
              onClick={() => setShowAdjustLimitModal(false)}
              className="glass-btn-secondary min-h-[42px] text-xs"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="glass-btn-primary min-h-[42px] text-xs"
            >
              Salvar Alterações
            </button>
          </>
        }
      >
        {activeCardForModal && (
          <>
            <div className="glass-summary space-y-3 p-4 rounded-xl">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-300 block">
                Dados do Cartão
              </span>

              <div>
                <label className="glass-label">Nome / Apelido do Cartão</label>
                <input
                  type="text"
                  required
                  value={editCardName}
                  onChange={(e) => setEditCardName(e.target.value)}
                  placeholder="Ex: Nubank Roxinho"
                  className="glass-input min-h-[42px]"
                />
              </div>

              <div>
                <label className="glass-label">Bandeira</label>
                <select
                  value={editCardBrand}
                  onChange={(e) => setEditCardBrand(e.target.value)}
                  className="glass-input min-h-[42px] cursor-pointer"
                >
                  <option value="Mastercard">Mastercard</option>
                  <option value="Visa">Visa</option>
                  <option value="Elo">Elo</option>
                  <option value="Hipercard">Hipercard</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="glass-label">Dia de fechamento</label>
                  <input
                    type="number"
                    min={1}
                    max={31}
                    required
                    value={editCardClosingDay}
                    onChange={(e) => setEditCardClosingDay(e.target.value)}
                    className="glass-input min-h-[42px] tabular-nums"
                  />
                </div>

                <div>
                  <label className="glass-label">Dia de vencimento</label>
                  <input
                    type="number"
                    min={1}
                    max={31}
                    required
                    value={editCardDueDay}
                    onChange={(e) => setEditCardDueDay(e.target.value)}
                    className="glass-input min-h-[42px] tabular-nums"
                  />
                </div>
              </div>
            </div>

            <div className="glass-summary text-center p-4 rounded-xl space-y-1">
              <span className="text-xs text-zinc-400">Limite total do cartão</span>
              <div className="text-2xl font-bold text-white tracking-tight tabular-nums">
                {formatCurrency(tempLimit, false)}
              </div>
              {(() => {
                const projectedAvail = tempLimit - activeCardForModal.usedLimit;
                const projectedExceeded = projectedAvail < 0;
                return (
                  <span
                    className={`text-[11px] block pt-0.5 tabular-nums ${projectedExceeded
                      ? "text-red-400 font-semibold"
                      : "text-emerald-400"
                      }`}
                  >
                    Limite disponível: {formatCurrency(projectedAvail, false)}
                    {projectedExceeded ? " • Limite excedido" : ""}
                  </span>
                );
              })()}

              <div className="space-y-1.5 pt-2">
                <div className="flex items-center justify-between text-[11px] text-zinc-400 tabular-nums">
                  <span>R$ 300</span>
                  <span>R$ 3.000</span>
                </div>
                <input
                  type="range"
                  min="300"
                  max="3000"
                  step="50"
                  value={tempLimit}
                  onChange={(e) => setTempLimit(Number(e.target.value))}
                  className="w-full h-6 accent-emerald-400 cursor-pointer"
                />
              </div>
            </div>
          </>
        )}
      </GlassModal>

      {/* MODAL 4: ADICIONAR NOVO CARTÃO */}
      <GlassModal
        isOpen={showNewCardModal}
        onClose={() => setShowNewCardModal(false)}
        title="Adicionar Cartão de Crédito"
        subtitle="Cadastre um novo cartão para acompanhar faturas e limite"
        onSubmit={handleAddNewCard}
        footer={
          <>
            <button
              type="button"
              onClick={() => setShowNewCardModal(false)}
              className="glass-btn-secondary min-h-[42px] text-xs"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="glass-btn-primary min-h-[42px] flex items-center justify-center gap-1.5 text-xs"
            >
              <Plus size={14} strokeWidth={2.5} />
              <span>Cadastrar Cartão</span>
            </button>
          </>
        }
      >
        <div>
          <label className="glass-label">Apelido / Banco do Cartão</label>
          <input
            type="text"
            required
            placeholder="Ex: Inter Gold, Caixa Universitário..."
            value={newCardName}
            onChange={(e) => setNewCardName(e.target.value)}
            className="glass-input min-h-[44px]"
          />
        </div>

        <div>
          <label className="glass-label">Limite Total Aprovado (R$)</label>
          <input
            type="number"
            step="50"
            required
            placeholder="Ex: 800.00"
            value={newCardLimit}
            onChange={(e) => setNewCardLimit(e.target.value)}
            className="glass-input min-h-[44px] tabular-nums"
          />
        </div>
      </GlassModal>

      {/* MODAL 5: DETALHES DE GASTOS DA CATEGORIA */}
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
        subtitle="Todos os gastos desta categoria no mês"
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
            {/* Bloco Único de Métricas da Categoria */}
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
                  {(categoryExpenses[selectedCategoryModal.id] || []).length} despesas
                </span>
              </div>
              <div className="pl-3">
                <span className="text-[10px] text-zinc-400 uppercase tracking-wider block">
                  Proporção
                </span>
                <span className="text-sm sm:text-base font-bold text-emerald-400 mt-0.5 block tabular-nums">
                  {Math.round(
                    ((categoryExpenses[selectedCategoryModal.id] || []).reduce(
                      (acc, curr) => acc + curr.amount,
                      0
                    ) /
                      (totalSpent || 1)) *
                    100
                  ) || 0}
                  % do total
                </span>
              </div>
            </div>

            {/* Lista Plana dos Gastos */}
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
                        aria-label={`Remover gasto ${item.description}`}
                        className="min-w-[36px] min-h-[36px] -mr-1 flex items-center justify-center md:opacity-0 md:group-hover:opacity-100 text-zinc-500 hover:text-red-400 rounded-lg transition-all cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Formulário Rápido de Adição */}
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
                  value={newCatExpenseDesc}
                  onChange={(e) => setNewCatExpenseDesc(e.target.value)}
                  className="sm:col-span-5 glass-input min-h-[42px] px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  placeholder="R$ 0,00"
                  value={newCatExpenseAmount}
                  onChange={(e) => setNewCatExpenseAmount(e.target.value)}
                  className="sm:col-span-3 glass-input min-h-[42px] px-3 py-2 text-xs tabular-nums"
                />
                <select
                  value={effectiveCatPaymentSource}
                  onChange={(e) => {
                    const val = e.target.value;
                    setNewCatExpensePaymentMethod(val);
                    if (!val.startsWith("card:")) {
                      setNewCatExpenseInstallments(1);
                    }
                  }}
                  className="sm:col-span-4 glass-input min-h-[42px] px-2.5 py-2 text-xs cursor-pointer"
                >
                  {accounts.map((acc) => (
                    <option key={acc.id} value={`conta:${acc.id}`}>
                      Conta {acc.bankName}
                    </option>
                  ))}
                  {creditCards.map((card) => (
                    <option key={card.id} value={`card:${card.id}`}>
                      Cartão {card.name}
                    </option>
                  ))}
                </select>
              </div>
              {effectiveCatPaymentSource.startsWith("card:") && (
                <div className="glass-summary flex items-center justify-between gap-2 px-3 py-2 rounded-xl">
                  <span className="text-[11px] font-medium text-zinc-300 flex items-center gap-1.5">
                    <CreditCard size={12} className="text-emerald-400" />
                    Número de parcelas:
                  </span>
                  <input
                    type="number"
                    min="1"
                    max="48"
                    value={newCatExpenseInstallments}
                    onChange={(e) =>
                      setNewCatExpenseInstallments(
                        Math.max(1, parseInt(e.target.value, 10) || 1)
                      )
                    }
                    className="w-20 glass-input min-h-[36px] px-2.5 py-1 text-xs text-center tabular-nums"
                  />
                </div>
              )}
              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  className="glass-btn-primary min-h-[40px] text-xs flex items-center gap-1.5"
                >
                  <Plus size={14} strokeWidth={2.5} />
                  <span>Adicionar</span>
                </button>
              </div>
            </form>
          </>
        )}
      </GlassModal>

      {/* MODAL 7: DETALHES E TODA MOVIMENTAÇÃO DA CONTA */}
      <AccountDetailsModal
        account={
          rawContas.find((c) => c.id === selectedAccountDetailsId) ?? null
        }
        prefs={getAccountPrefs(
          accountPrefsMap,
          selectedAccountDetailsId ?? ""
        )}
        linkedCards={rawCartoes.filter(
          (card) => card.contaDebito?.id === selectedAccountDetailsId
        )}
        refreshTick={refreshTick}
        onClose={() => setSelectedAccountDetailsId(null)}
        onOpenSettings={() => {
          if (selectedAccountDetailsId) {
            setSettingsAccountId(selectedAccountDetailsId);
          }
        }}
        onQuickTransaction={(type, accountId) => {
          setSelectedAccountDetailsId(null);
          setSelectedAccountId(accountId);
          setInstallmentsCount(1);
          setModalType(type);
        }}
        onDataChanged={triggerReload}
        onNotify={showToast}
      />

      {/* MODAL 8: CONFIGURAÇÕES ROBUSTAS DA CONTA (PFM) */}
      <AccountSettingsModal
        account={rawContas.find((c) => c.id === settingsAccountId) ?? null}
        prefs={getAccountPrefs(accountPrefsMap, settingsAccountId ?? "")}
        receitaCategories={allReceitaCategories}
        despesaCategories={allDespesaCategories}
        onClose={() => setSettingsAccountId(null)}
        onUpdatePrefs={handleUpdateAccountPrefs}
        onAccountUpdated={triggerReload}
        onAccountDeleted={(deletedId) => {
          setAccountPrefsMap((prev) => {
            const next = removeAccountPrefsFromMap(prev, deletedId);
            saveAccountPrefsMap(next);
            return next;
          });
          if (selectedAccountId === deletedId) setSelectedAccountId("");
          if (payingAccount === deletedId) setPayingAccount("");
          setSettingsAccountId(null);
          if (selectedAccountDetailsId === deletedId) {
            setSelectedAccountDetailsId(null);
          }
          triggerReload();
        }}
        onExportCsv={() => {
          const target = rawContas.find((c) => c.id === settingsAccountId);
          if (target) {
            void handleExportAccountCsv(target);
          }
        }}
        onNotify={showToast}
      />

      {/* MODAL 9: GERENCIAR MINHAS CONTAS (VER TODAS + NOVA CONTA) */}
      <GlassModal
        isOpen={showAllAccountsModal}
        onClose={() => {
          setShowNewAccountForm(false);
          setShowAllAccountsModal(false);
        }}
        zIndexClass="z-[55]"
        maxWidthClass="max-w-lg"
        title="Minhas Contas"
        subtitle={`${accounts.length} conta(s) bancária(s) cadastrada(s)`}
        footer={
          <button
            type="button"
            onClick={() => {
              setShowNewAccountForm(false);
              setShowAllAccountsModal(false);
            }}
            className="glass-btn-secondary min-h-[42px] text-xs"
          >
            Fechar
          </button>
        }
      >
        <div className="glass-summary p-4 rounded-xl flex items-center justify-between gap-3">
          <div>
            <span className="text-[11px] uppercase tracking-wider text-zinc-400 block">
              Saldo Consolidado
            </span>
            <span
              className={`text-lg sm:text-xl font-bold tabular-nums mt-0.5 block ${totalAccountsBalance < 0 ? "text-red-400" : "text-white"
                }`}
            >
              {formatCurrency(totalAccountsBalance)}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowNewAccountForm((prev) => !prev)}
            className="glass-btn-primary min-h-[40px] text-xs flex items-center gap-1.5 shrink-0"
          >
            <Plus size={14} strokeWidth={2.5} />
            <span>Nova Conta</span>
          </button>
        </div>

        {showNewAccountForm && (
          <form
            onSubmit={handleCreateAccount}
            className="glass-summary p-4 rounded-xl space-y-3"
          >
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-300 block">
              Cadastrar Nova Conta
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="glass-label">Nome do Banco</label>
                <input
                  type="text"
                  required
                  maxLength={50}
                  value={newAccountName}
                  onChange={(e) => setNewAccountName(e.target.value)}
                  placeholder="Ex: Itaú Universitário"
                  className="glass-input min-h-[40px] text-xs"
                />
              </div>

              <div>
                <label className="glass-label">Tipo</label>
                <select
                  value={newAccountType}
                  onChange={(e) =>
                    setNewAccountType(
                      e.target.value as "CORRENTE" | "POUPANCA" | "UNIVERSITARIA"
                    )
                  }
                  className="glass-input min-h-[40px] text-xs cursor-pointer"
                >
                  <option value="CORRENTE">Conta corrente</option>
                  <option value="POUPANCA">Reserva estudantil</option>
                  <option value="UNIVERSITARIA">Conta universitária</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
              <div>
                <label className="glass-label">Saldo Inicial (R$)</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={newAccountBalance}
                  onChange={(e) => setNewAccountBalance(e.target.value)}
                  placeholder="0,00"
                  className="glass-input min-h-[40px] text-xs tabular-nums"
                />
              </div>

              <div>
                <label className="glass-label">Cor</label>
                <div className="flex flex-wrap items-center gap-2 min-h-[40px]">
                  {ACCOUNT_COLOR_OPTIONS.map((hex) => {
                    const isSelected =
                      newAccountColor.toLowerCase() === hex.toLowerCase();
                    return (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setNewAccountColor(hex)}
                        aria-label={`Cor ${hex}`}
                        className={`w-6 h-6 rounded-full transition-all cursor-pointer border ${isSelected
                            ? "ring-2 ring-white ring-offset-2 ring-offset-[#13151f] scale-110 border-white/60"
                            : "border-white/20 opacity-80 hover:opacity-100"
                          }`}
                        style={{ backgroundColor: hex }}
                      />
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowNewAccountForm(false)}
                disabled={accountSubmitting}
                className="glass-btn-secondary min-h-[38px] text-xs"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={accountSubmitting}
                className="glass-btn-primary min-h-[38px] text-xs"
              >
                {accountSubmitting ? "Criando..." : "Criar Conta"}
              </button>
            </div>
          </form>
        )}

        <div className="divide-y divide-white/[0.06] max-h-64 overflow-y-auto glass-scroll pr-1">
          {accounts.length === 0 ? (
            <div className="text-center py-8 text-zinc-500 text-xs">
              Nenhuma conta bancária cadastrada ainda.
            </div>
          ) : (
            accounts.map((acc) => {
              const accPrefs = getAccountPrefs(accountPrefsMap, acc.id);
              return (
                <div
                  key={acc.id}
                  onClick={() => setSelectedAccountDetailsId(acc.id)}
                  className="flex items-center justify-between gap-3 py-2.5 px-2.5 rounded-lg hover:bg-white/[0.03] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 border border-white/10"
                      style={{
                        backgroundColor: `${acc.badgeColor}20`,
                        color: acc.badgeColor,
                      }}
                    >
                      {acc.badge}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className="text-xs sm:text-sm font-semibold text-white truncate">
                          {acc.bankName}
                        </p>
                        {accPrefs.archived && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-[10px] font-semibold text-amber-300">
                            Arquivada
                          </span>
                        )}
                        {accPrefs.isDefault && (
                          <span className="px-1.5 py-0.5 rounded bg-[#4DE8B3]/15 border border-[#4DE8B3]/30 text-[10px] font-semibold text-[#4DE8B3]">
                            Padrão
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-zinc-400 block">
                        {acc.type}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`text-xs sm:text-sm font-bold tabular-nums mr-1 ${acc.balance < 0 ? "text-red-400" : "text-white"
                        }`}
                    >
                      {formatCurrency(acc.balance)}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedAccountDetailsId(acc.id);
                      }}
                      className="glass-btn-secondary min-h-[34px] px-2.5 py-1 text-[11px] hidden sm:inline-flex items-center"
                    >
                      Extrato
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSettingsAccountId(acc.id);
                      }}
                      className="glass-btn-secondary min-h-[34px] px-2.5 py-1 text-[11px] inline-flex items-center gap-1"
                    >
                      <SlidersHorizontal size={12} />
                      <span>Ajustes</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </GlassModal>
    </div>
  );
}