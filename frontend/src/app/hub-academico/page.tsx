"use client";

import { useEffect, useMemo, useState } from "react";
import GlassModal from "@/components/GlassModal";
import {
  Calendar,
  ChevronDown,
  Bell,
  UtensilsCrossed,
  Plus,
  BookOpen,
  AlertTriangle,
  CheckCircle2,
  X,
  CreditCard,
  RefreshCw,
  Clock,
  ChevronRight,
  GraduationCap,
  Cake,
  Pencil,
  Trash2,
  Check,
  Landmark,
  Settings,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { ApiError } from "@/lib/api";
import { parseBrlNumber } from "@/lib/accountPrefs";
import {
  MESES_NOMES,
  bibliotecaApi,
  categoriasApi,
  contasApi,
  extractErrorInfo,
  formatDateBr,
  formatDateTimeBr,
  ruApi,
  todayIsoDate,
  transacoesApi,
  transacoesFixasApi,
} from "@/lib/services";
import type {
  CategoriaResponse,
  ContaResponse,
  LivroBibliotecaResponse,
  MultaBibliotecaResponse,
  RuResumoResponse,
  TransacaoFixaResponse,
  TransacaoResponse,
} from "@/types/api";

// Tipos e Interfaces
interface BorrowedBook {
  id: string;
  title: string;
  author: string;
  code: string;
  dueDate: string;
  rawDueDate: string;
  rawLoanDate: string;
  rawStatus: string;
  daysRemaining: number;
  percentageRemaining: number;
}

interface BankAccount {
  id: string;
  bankName: string;
  badge: string;
  badgeColor: string;
  type: string;
  balance: number;
}

function addDaysIso(isoDate: string, daysToAdd: number): string {
  const parts = isoDate.slice(0, 10).split("-");
  if (parts.length !== 3) return todayIsoDate();
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  d.setDate(d.getDate() + daysToAdd);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function calcDaysRemaining(dueIsoDate: string): number {
  const parts = dueIsoDate.slice(0, 10).split("-");
  if (parts.length !== 3) return 0;
  const due = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  const today = new Date();
  const todayMid = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const diffMs = due.getTime() - todayMid.getTime();
  return Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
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

const SCHOLARSHIP_KEYWORD_REGEX =
  /(bolsa|auxilio|auxílio|estagio|estágio|pesquisa|extensao|extensão|permanencia|permanência)/i;

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function clampDayToMonth(
  year: number,
  monthIndex0: number,
  day: number
): number {
  const maxDay = new Date(year, monthIndex0 + 1, 0).getDate();
  return Math.min(Math.max(1, day), maxDay);
}

function findMatchingReceiptForMonth(
  receitas: TransacaoResponse[],
  scholarship: TransacaoFixaResponse,
  year: number,
  month1To12: number
): TransacaoResponse | null {
  const targetPrefix = `${year}-${String(month1To12).padStart(2, "0")}`;
  const monthlyReceipts = receitas.filter(
    (tx) =>
      tx.tipo === "RECEITA" &&
      tx.dataTransacao.slice(0, 7) === targetPrefix
  );
  if (monthlyReceipts.length === 0) return null;

  const normScholarship = normalizeText(scholarship.descricao);
  const byDescription = monthlyReceipts.find((tx) => {
    const normTx = normalizeText(tx.descricao);
    return (
      normTx === normScholarship ||
      normTx.includes(normScholarship) ||
      normScholarship.includes(normTx)
    );
  });
  if (byDescription) return byDescription;

  const byCategoryAndValue = monthlyReceipts.find(
    (tx) =>
      tx.categoriaId === scholarship.categoriaId &&
      Math.abs(Number(tx.valor) - Number(scholarship.valorMensal)) <= 0.05
  );
  if (byCategoryAndValue) return byCategoryAndValue;

  const byKeywordAndCategory = monthlyReceipts.find(
    (tx) =>
      tx.categoriaId === scholarship.categoriaId &&
      SCHOLARSHIP_KEYWORD_REGEX.test(tx.descricao)
  );
  return byKeywordAndCategory ?? null;
}

function computeNextPayout(
  diaVencimento: number,
  currentMonthAlreadyPaid: boolean
) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const thisMonthDay = clampDayToMonth(
    today.getFullYear(),
    today.getMonth(),
    diaVencimento
  );
  let targetDate = new Date(today.getFullYear(), today.getMonth(), thisMonthDay);

  if (targetDate < today || currentMonthAlreadyPaid) {
    const nextMonthIndex = today.getMonth() + 1;
    const nextYear = today.getFullYear() + Math.floor(nextMonthIndex / 12);
    const normalizedMonth = nextMonthIndex % 12;
    const nextMonthDay = clampDayToMonth(nextYear, normalizedMonth, diaVencimento);
    targetDate = new Date(nextYear, normalizedMonth, nextMonthDay);
  }

  const daysUntil = Math.max(
    0,
    Math.round((targetDate.getTime() - today.getTime()) / 86400000)
  );
  const shortMonth = MESES_NOMES[targetDate.getMonth()]
    .slice(0, 3)
    .toLowerCase();
  const shortDateLabel = `${String(targetDate.getDate()).padStart(2, "0")} de ${shortMonth}.`;

  return {
    targetDate,
    daysUntil,
    shortDateLabel,
    paddedDays: String(daysUntil).padStart(2, "0"),
  };
}

export default function HubAcademicoPage() {
  const { user } = useAuth();

  const initials =
    (user?.nome || "Estudante")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || "")
      .join("") || "MN";

  const headerDateLabel = new Date()
    .toLocaleDateString("pt-BR", {
      weekday: "long",
      day: "2-digit",
      month: "long",
    })
    .toUpperCase();

  // 1. Estados de Navegação e Filtros
  const [selectedSemester, setSelectedSemester] = useState("1º semestre de 2025");
  const [isSemesterDropdownOpen, setIsSemesterDropdownOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [unreadCount, setUnreadCount] = useState(2);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // 2. Notificações do Campus
  const [campusNotifications] = useState([
    {
      id: "cn-1",
      title: "Devolução de Livro Próxima",
      desc: "Acompanhe os prazos dos seus exemplares e renove online antes do vencimento.",
      time: "Agora",
    },
    {
      id: "cn-2",
      title: "Bolsa de Permanência",
      desc: "Pagamento programado na conta cadastrada conforme calendário acadêmico.",
      time: "Hoje",
    },
    {
      id: "cn-3",
      title: "Cardápio Semanal do RU",
      desc: "Refeição completa R$ 3,00 e Torta do RU R$ 1,00 disponíveis.",
      time: "Campus",
    },
  ]);

  // 3. Estados Reais da API (RU, Biblioteca e Contas)
  const [ruData, setRuData] = useState<RuResumoResponse | null>(null);
  const [ruNotCreated, setRuNotCreated] = useState(false);
  const [matriculaRuInput, setMatriculaRuInput] = useState(
    () => user?.matriculaRa || ""
  );
  const [isCreatingRu, setIsCreatingRu] = useState(false);

  const [rawLivros, setRawLivros] = useState<LivroBibliotecaResponse[]>([]);
  const [rawMultas, setRawMultas] = useState<MultaBibliotecaResponse[]>([]);
  const [rawContas, setRawContas] = useState<ContaResponse[]>([]);
  const [rawTransacoesFixas, setRawTransacoesFixas] = useState<
    TransacaoFixaResponse[]
  >([]);
  const [rawReceitas, setRawReceitas] = useState<TransacaoResponse[]>([]);
  const [rawReceitaCategorias, setRawReceitaCategorias] = useState<
    CategoriaResponse[]
  >([]);
  const [refreshTick, setRefreshTick] = useState(0);

  const triggerReload = () => {
    setRefreshTick((prev) => prev + 1);
  };

  useEffect(() => {
    let active = true;

    const loadRu = async (): Promise<{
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
      loadRu(),
      bibliotecaApi.listarLivros(),
      bibliotecaApi.listarMultas(),
      contasApi.listar(),
      transacoesFixasApi.listar(),
      transacoesApi.listar({ tipo: "RECEITA" }),
      categoriasApi.listar("RECEITA"),
    ])
      .then(
        ([
          ruRes,
          livrosRes,
          multasRes,
          contasRes,
          fixasRes,
          receitasRes,
          receitaCatsRes,
        ]) => {
          if (!active) return;
          setRuData(ruRes.data);
          setRuNotCreated(ruRes.notFound);
          setRawLivros(livrosRes);
          setRawMultas(multasRes);
          setRawContas(contasRes);
          setRawTransacoesFixas(fixasRes);
          setRawReceitas(receitasRes);
          setRawReceitaCategorias(receitaCatsRes);
        }
      )
      .catch((err) => {
        if (!active) return;
        const info = extractErrorInfo(err);
        setToastMessage(info.message);
      });

    return () => {
      active = false;
    };
  }, [refreshTick]);

  const studentBankAccounts: BankAccount[] = useMemo(
    () =>
      rawContas.map((c) => ({
        id: c.id,
        bankName: c.nomeBanco,
        badge: c.nomeBanco.slice(0, 2).toUpperCase(),
        badgeColor: c.corHex || "#9D4EDD",
        type: formatContaTipo(c.tipo),
        balance: c.saldoDisponivel,
      })),
    [rawContas]
  );

  const ruBalance = ruData?.carteirinha.saldoAtual ?? 0;
  const lastConsumo = ruData?.consumos?.[0];
  const lastUsageText = lastConsumo
    ? `${formatDateTimeBr(lastConsumo.dataConsumo)} • ${lastConsumo.tipoItem} (${lastConsumo.valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })})`
    : "Nenhum consumo registrado ainda";

  // 4. Estados dos Empréstimos da Biblioteca (mapeados da API)
  const borrowedBooks: BorrowedBook[] = useMemo(
    () =>
      rawLivros
        .filter((l) => l.status !== "DEVOLVIDO")
        .map((l) => {
          const days = calcDaysRemaining(l.dataDevolucao);
          const pct = Math.min(100, Math.max(5, Math.round((days / 18) * 100)));
          return {
            id: l.id,
            title: l.titulo,
            author: l.autor,
            code: l.codigoExemplar,
            dueDate: formatDateBr(l.dataDevolucao),
            rawDueDate: l.dataDevolucao,
            rawLoanDate: l.dataEmprestimo,
            rawStatus: l.status,
            daysRemaining: days,
            percentageRemaining: pct,
          };
        }),
    [rawLivros]
  );

  // 5. Estado da Multa da Biblioteca (mapeada da API)
  const pendingMultas = useMemo(
    () => rawMultas.filter((m) => m.status === "PENDENTE"),
    [rawMultas]
  );
  const activeFine = pendingMultas[0] ?? null;
  const paidMultas = useMemo(
    () => rawMultas.filter((m) => m.status === "PAGA"),
    [rawMultas]
  );
  const lastPaidFine = paidMultas[0] ?? null;

  const hasLibraryFine = Boolean(activeFine);
  const fineAmount = activeFine?.valor ?? 0;
  const fineBookTitle = activeFine?.livroTitulo || "Exemplar da Biblioteca";
  const fineDescription = activeFine?.justificativa || "";
  const lastPaidFineInfo = lastPaidFine
    ? `${lastPaidFine.valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} (${lastPaidFine.contaPagamentoNome || "Conta bancária"})`
    : "Nenhum pagamento pendente";

  // Estados de Modais e Formulários Interativos
  const [showFinePaymentModal, setShowFinePaymentModal] = useState(false);
  const [showRuRechargeModal, setShowRuRechargeModal] = useState(false);
  const [showScholarshipModal, setShowScholarshipModal] = useState(false);

  // Estados Dinâmicos de Bolsas e Receitas Fixas
  const [selectedScholarshipId, setSelectedScholarshipId] = useState<string>("");
  const [scholarshipModalMode, setScholarshipModalMode] = useState<
    "extrato" | "configurar" | "receber"
  >("extrato");
  const [isCreatingScholarship, setIsCreatingScholarship] = useState(false);
  const [scholarshipFormName, setScholarshipFormName] = useState("");
  const [scholarshipFormAmount, setScholarshipFormAmount] = useState("");
  const [scholarshipFormDay, setScholarshipFormDay] = useState("5");
  const [scholarshipFormCategoryId, setScholarshipFormCategoryId] = useState("");
  const [receiveAccountId, setReceiveAccountId] = useState("");
  const [receiveAmount, setReceiveAmount] = useState("");
  const [receiveDate, setReceiveDate] = useState(() => todayIsoDate());
  const [scholarshipSubmitting, setScholarshipSubmitting] = useState(false);

  const availableScholarships = useMemo(() => {
    const activeFixedIncomes = rawTransacoesFixas.filter(
      (t) => t.tipo === "RECEITA" && t.ativa
    );
    const keywordMatches = activeFixedIncomes.filter(
      (t) =>
        SCHOLARSHIP_KEYWORD_REGEX.test(t.descricao) ||
        SCHOLARSHIP_KEYWORD_REGEX.test(t.categoriaNome)
    );
    return keywordMatches.length > 0 ? keywordMatches : activeFixedIncomes;
  }, [rawTransacoesFixas]);

  const activeScholarship = useMemo(
    () =>
      availableScholarships.find((s) => s.id === selectedScholarshipId) ??
      availableScholarships[0] ??
      null,
    [availableScholarships, selectedScholarshipId]
  );

  const nowSnapshot = new Date();
  const currentYearNum = nowSnapshot.getFullYear();
  const currentMonthNum = nowSnapshot.getMonth() + 1;

  const currentMonthPaidTx = useMemo(() => {
    if (!activeScholarship) return null;
    return findMatchingReceiptForMonth(
      rawReceitas,
      activeScholarship,
      currentYearNum,
      currentMonthNum
    );
  }, [activeScholarship, rawReceitas, currentYearNum, currentMonthNum]);

  const payoutInfo = useMemo(() => {
    if (!activeScholarship) return null;
    return computeNextPayout(
      activeScholarship.diaVencimento,
      Boolean(currentMonthPaidTx)
    );
  }, [activeScholarship, currentMonthPaidTx]);

  const scholarshipSchedule = useMemo(() => {
    if (!activeScholarship || !payoutInfo) return [];
    const targetYear = payoutInfo.targetDate.getFullYear();
    const targetMonth1To12 = payoutInfo.targetDate.getMonth() + 1;
    const rows: {
      key: string;
      monthLabel: string;
      dateLabel: string;
      amount: number;
      status: string;
      statusKind: "pago" | "programado" | "previsto" | "sem_registro";
      accountName?: string | null;
    }[] = [];

    for (let m = 1; m <= 12; m += 1) {
      const monthName = MESES_NOMES[m - 1];
      const paidTx = findMatchingReceiptForMonth(
        rawReceitas,
        activeScholarship,
        currentYearNum,
        m
      );
      const dayClamped = clampDayToMonth(
        currentYearNum,
        m - 1,
        activeScholarship.diaVencimento
      );
      const plannedDateStr = `${String(dayClamped).padStart(2, "0")}/${String(m).padStart(2, "0")}`;

      if (paidTx) {
        const txParts = paidTx.dataTransacao.slice(0, 10).split("-");
        const paidDateStr =
          txParts.length === 3 ? `${txParts[2]}/${txParts[1]}` : plannedDateStr;
        rows.push({
          key: `${currentYearNum}-${m}`,
          monthLabel: `${monthName} de ${currentYearNum}`,
          dateLabel: paidDateStr,
          amount: Number(paidTx.valor) || activeScholarship.valorMensal,
          status: "Pago",
          statusKind: "pago",
          accountName: paidTx.contaNomeBanco,
        });
      } else if (targetYear === currentYearNum && targetMonth1To12 === m) {
        const statusText =
          payoutInfo.daysUntil === 0
            ? "Programado (hoje)"
            : payoutInfo.daysUntil === 1
              ? "Programado (amanhã)"
              : `Programado (em ${payoutInfo.daysUntil} dias)`;
        rows.push({
          key: `${currentYearNum}-${m}`,
          monthLabel: `${monthName} de ${currentYearNum}`,
          dateLabel: plannedDateStr,
          amount: Number(activeScholarship.valorMensal) || 0,
          status: statusText,
          statusKind: "programado",
        });
      } else if (m > currentMonthNum) {
        rows.push({
          key: `${currentYearNum}-${m}`,
          monthLabel: `${monthName} de ${currentYearNum}`,
          dateLabel: plannedDateStr,
          amount: Number(activeScholarship.valorMensal) || 0,
          status: "Previsto",
          statusKind: "previsto",
        });
      } else {
        rows.push({
          key: `${currentYearNum}-${m}`,
          monthLabel: `${monthName} de ${currentYearNum}`,
          dateLabel: plannedDateStr,
          amount: Number(activeScholarship.valorMensal) || 0,
          status: "Sem registro",
          statusKind: "sem_registro",
        });
      }
    }

    if (targetYear > currentYearNum) {
      const m = targetMonth1To12;
      const dayClamped = clampDayToMonth(
        targetYear,
        m - 1,
        activeScholarship.diaVencimento
      );
      const plannedDateStr = `${String(dayClamped).padStart(2, "0")}/${String(m).padStart(2, "0")}`;
      const statusText =
        payoutInfo.daysUntil === 0
          ? "Programado (hoje)"
          : payoutInfo.daysUntil === 1
            ? "Programado (amanhã)"
            : `Programado (em ${payoutInfo.daysUntil} dias)`;
      rows.push({
        key: `${targetYear}-${m}`,
        monthLabel: `${MESES_NOMES[m - 1]} de ${targetYear}`,
        dateLabel: plannedDateStr,
        amount: Number(activeScholarship.valorMensal) || 0,
        status: statusText,
        statusKind: "programado",
      });
    }

    return rows;
  }, [activeScholarship, payoutInfo, rawReceitas, currentYearNum, currentMonthNum]);

  // Estados para Adicionar Livro
  const [showAddBookModal, setShowAddBookModal] = useState(false);
  const [newBookTitle, setNewBookTitle] = useState("");
  const [newBookAuthor, setNewBookAuthor] = useState("");
  const [newBookCode, setNewBookCode] = useState("");
  const [newBookDueDate, setNewBookDueDate] = useState(() => addDaysIso(todayIsoDate(), 14));

  // Estados para Adicionar / Editar Multa
  const [showEditFineModal, setShowEditFineModal] = useState(false);
  const [editFineAmount, setEditFineAmount] = useState("18.50");
  const [editFineLivroId, setEditFineLivroId] = useState("");
  const [editFineDescription, setEditFineDescription] = useState("");

  // Estados para Seleção de Contas Bancárias
  const [selectedFineAccount, setSelectedFineAccount] = useState("");
  const [selectedRuAccount, setSelectedRuAccount] = useState("");
  const [selectedRuPackage, setSelectedRuPackage] = useState(15.0);

  const effectiveFineAccountId =
    selectedFineAccount || studentBankAccounts[0]?.id || "";
  const effectiveRuAccountId =
    selectedRuAccount || studentBankAccounts[0]?.id || "";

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

  // Ações Reais da Bolsa / Auxílio
  const effectiveScholarshipCategoryId =
    scholarshipFormCategoryId || rawReceitaCategorias[0]?.id || "";
  const effectiveReceiveAccountId =
    receiveAccountId || studentBankAccounts[0]?.id || "";

  const openScholarshipModal = (
    mode: "extrato" | "configurar" | "receber" = "extrato",
    createNew = false
  ) => {
    const resolvedMode = !activeScholarship ? "configurar" : mode;
    const creating = createNew || !activeScholarship;
    setIsCreatingScholarship(creating);
    setScholarshipModalMode(resolvedMode);

    if (creating) {
      setScholarshipFormName("Bolsa de Permanência");
      setScholarshipFormAmount("850,00");
      setScholarshipFormDay("5");
      setScholarshipFormCategoryId(rawReceitaCategorias[0]?.id || "");
    } else if (activeScholarship) {
      setScholarshipFormName(activeScholarship.descricao);
      setScholarshipFormAmount(
        Number(activeScholarship.valorMensal || 0).toFixed(2).replace(".", ",")
      );
      setScholarshipFormDay(String(activeScholarship.diaVencimento));
      setScholarshipFormCategoryId(
        activeScholarship.categoriaId || rawReceitaCategorias[0]?.id || ""
      );
    }

    if (activeScholarship) {
      setReceiveAmount(
        Number(activeScholarship.valorMensal || 0).toFixed(2).replace(".", ",")
      );
    }
    setReceiveDate(todayIsoDate());
    setReceiveAccountId(studentBankAccounts[0]?.id || "");
    setShowScholarshipModal(true);
  };

  const handleSaveScholarship = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = scholarshipFormName.trim();
    const parsedAmount = parseBrlNumber(scholarshipFormAmount);
    const parsedDay = parseInt(scholarshipFormDay, 10);

    if (!trimmedName) {
      showToast("Informe o nome ou descrição da bolsa/auxílio.");
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      showToast("Informe um valor mensal válido maior que zero.");
      return;
    }
    if (!Number.isFinite(parsedDay) || parsedDay < 1 || parsedDay > 31) {
      showToast("Informe um dia de repasse entre 1 e 31.");
      return;
    }
    if (!effectiveScholarshipCategoryId) {
      showToast("Nenhuma categoria de receita disponível.");
      return;
    }

    setScholarshipSubmitting(true);
    try {
      const payload = {
        categoriaId: effectiveScholarshipCategoryId,
        tipo: "RECEITA" as const,
        descricao: trimmedName,
        valorMensal: parsedAmount,
        diaVencimento: parsedDay,
        ativa: true,
      };
      const saved =
        isCreatingScholarship || !activeScholarship
          ? await transacoesFixasApi.criar(payload)
          : await transacoesFixasApi.atualizar(activeScholarship.id, payload);
      setSelectedScholarshipId(saved.id);
      setIsCreatingScholarship(false);
      setScholarshipModalMode("extrato");
      showToast(
        isCreatingScholarship || !activeScholarship
          ? `Bolsa "${saved.descricao}" cadastrada!`
          : `Bolsa "${saved.descricao}" atualizada!`
      );
      triggerReload();
    } catch (err) {
      showToast(extractErrorInfo(err).message);
    } finally {
      setScholarshipSubmitting(false);
    }
  };

  const handleRegisterScholarshipReceipt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeScholarship) return;
    if (!effectiveReceiveAccountId) {
      showToast("Cadastre ou selecione uma conta bancária de destino!");
      return;
    }

    const parsedAmount = parseBrlNumber(receiveAmount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      showToast("Informe um valor de recebimento válido.");
      return;
    }

    setScholarshipSubmitting(true);
    try {
      await transacoesApi.criar({
        tipo: "RECEITA",
        contaId: effectiveReceiveAccountId,
        categoriaId: activeScholarship.categoriaId,
        valor: parsedAmount,
        descricao: activeScholarship.descricao,
        dataTransacao: receiveDate || todayIsoDate(),
        status: "PAGO",
      });
      setScholarshipModalMode("extrato");
      showToast(
        `Recebimento de ${formatCurrency(parsedAmount)} registrado na conta!`
      );
      triggerReload();
    } catch (err) {
      showToast(extractErrorInfo(err).message);
    } finally {
      setScholarshipSubmitting(false);
    }
  };

  // Criar Carteirinha RU (404)
  const handleCreateCarteirinha = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!matriculaRuInput.trim()) {
      showToast("Informe sua matrícula do RU!");
      return;
    }
    setIsCreatingRu(true);
    try {
      await ruApi.criarCarteirinha({ matriculaRu: matriculaRuInput.trim() });
      showToast("Carteirinha do RU ativada com sucesso!");
      triggerReload();
    } catch (err) {
      showToast(extractErrorInfo(err).message);
    } finally {
      setIsCreatingRu(false);
    }
  };

  // Ação de Renovação de Livro (+7 dias)
  const handleRenewBook = async (bookId: string) => {
    const book = borrowedBooks.find((b) => b.id === bookId);
    if (!book) return;
    const novaDevolucao = addDaysIso(book.rawDueDate, 7);
    try {
      await bibliotecaApi.atualizarLivro(book.id, {
        titulo: book.title,
        autor: book.author,
        codigoExemplar: book.code,
        dataEmprestimo: book.rawLoanDate,
        dataDevolucao: novaDevolucao,
        status: "EMPRESTADO",
      });
      showToast(`Livro "${book.title}" renovado com sucesso! (+7 dias)`);
      triggerReload();
    } catch (err) {
      showToast(extractErrorInfo(err).message);
    }
  };

  // Ação de Adicionar Novo Livro
  const handleAddBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBookTitle.trim() || !newBookAuthor.trim()) {
      showToast("Informe o título e o autor do livro!");
      return;
    }
    try {
      const created = await bibliotecaApi.criarLivro({
        titulo: newBookTitle.trim(),
        autor: newBookAuthor.trim(),
        codigoExemplar:
          newBookCode.trim() || `BIB-${Math.floor(1000 + Math.random() * 9000)}`,
        dataEmprestimo: todayIsoDate(),
        dataDevolucao: newBookDueDate || addDaysIso(todayIsoDate(), 14),
        status: "EMPRESTADO",
      });
      setShowAddBookModal(false);
      setNewBookTitle("");
      setNewBookAuthor("");
      setNewBookCode("");
      setNewBookDueDate(addDaysIso(todayIsoDate(), 14));
      showToast(`Livro "${created.titulo}" adicionado aos seus empréstimos!`);
      triggerReload();
    } catch (err) {
      showToast(extractErrorInfo(err).message);
    }
  };

  // Ação de Devolver Livro (dar baixa)
  const handleReturnBook = async (bookId: string) => {
    const book = borrowedBooks.find((b) => b.id === bookId);
    try {
      await bibliotecaApi.devolverLivro(bookId);
      showToast(`Livro "${book?.title || "Exemplar"}" devolvido à biblioteca!`);
      triggerReload();
    } catch (err) {
      showToast(extractErrorInfo(err).message);
    }
  };

  // Abrir Modal de Edição/Criação de Multa
  const handleOpenEditFine = () => {
    if (activeFine) {
      setEditFineAmount(activeFine.valor.toFixed(2));
      setEditFineLivroId(activeFine.livroId || "");
      setEditFineDescription(activeFine.justificativa);
    } else {
      setEditFineAmount("12.50");
      setEditFineLivroId(rawLivros[0]?.id || "");
      setEditFineDescription("3 dias de atraso na devolução");
    }
    setShowEditFineModal(true);
  };

  // Salvar Multa (Adicionar ou Editar)
  const handleSaveFine = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(editFineAmount.replace(",", "."));
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      showToast("Informe um valor válido maior que zero!");
      return;
    }
    try {
      if (activeFine) {
        await bibliotecaApi.excluirMulta(activeFine.id);
      }
      await bibliotecaApi.criarMulta({
        livroId: editFineLivroId || null,
        valor: parsedAmount,
        justificativa: editFineDescription.trim() || "Atraso na devolução",
      });
      setShowEditFineModal(false);
      showToast(`Multa da biblioteca salva (${formatCurrency(parsedAmount)})!`);
      triggerReload();
    } catch (err) {
      showToast(extractErrorInfo(err).message);
    }
  };

  // Remover/Zerar Multa
  const handleRemoveFine = async () => {
    if (!activeFine) return;
    try {
      await bibliotecaApi.excluirMulta(activeFine.id);
      setShowEditFineModal(false);
      showToast("Multa removida! Situação acadêmica regularizada.");
      triggerReload();
    } catch (err) {
      showToast(extractErrorInfo(err).message);
    }
  };

  // Ação de Quitação da Multa
  const handlePayFine = async () => {
    if (!activeFine || !effectiveFineAccountId) {
      showToast("Selecione uma conta bancária para pagamento!");
      return;
    }
    try {
      const paid = await bibliotecaApi.pagarMulta(activeFine.id, {
        contaPagamentoId: effectiveFineAccountId,
      });
      setShowFinePaymentModal(false);
      showToast(
        `Pagamento da multa de ${formatCurrency(paid.valor)} registrado via ${paid.contaPagamentoNome || "conta"}!`
      );
      triggerReload();
    } catch (err) {
      showToast(extractErrorInfo(err).message);
    }
  };

  // Ação de Informar Refeição Utilizada (R$ 3,00)
  const handleUseMeal = async () => {
    if (ruBalance < 3) {
      showToast("Saldo insuficiente para refeição completa (R$ 3,00)! Faça uma recarga.");
      setShowRuRechargeModal(true);
      return;
    }
    try {
      const res = await ruApi.consumir({ tipoItem: "REFEICAO", valor: 3.0 });
      const newBalance = res.saldoCarteirinhaAtual;
      const remainingMeals = Math.floor(newBalance / 3);
      const remainingPies = Math.floor(newBalance / 1);
      showToast(
        `Refeição registrada (-R$ 3,00)! Saldo: ${formatCurrency(newBalance)} (${remainingMeals} ref. ou ${remainingPies} tortas).`
      );
      triggerReload();
    } catch (err) {
      showToast(extractErrorInfo(err).message);
    }
  };

  // Ação de Informar Torta Utilizada (R$ 1,00)
  const handleBuyPie = async () => {
    if (ruBalance < 1) {
      showToast("Saldo insuficiente para comprar torta (R$ 1,00)! Faça uma recarga.");
      setShowRuRechargeModal(true);
      return;
    }
    try {
      const res = await ruApi.consumir({ tipoItem: "TORTA", valor: 1.0 });
      const newBalance = res.saldoCarteirinhaAtual;
      const remainingMeals = Math.floor(newBalance / 3);
      const remainingPies = Math.floor(newBalance / 1);
      showToast(
        `Torta do RU registrada (-R$ 1,00)! Saldo: ${formatCurrency(newBalance)} (${remainingMeals} ref. ou ${remainingPies} tortas).`
      );
      triggerReload();
    } catch (err) {
      showToast(extractErrorInfo(err).message);
    }
  };

  // Ação de Recarga do RU
  const handleRechargeRu = async (amountReais?: number) => {
    const amount = amountReais ?? selectedRuPackage;
    if (!effectiveRuAccountId) {
      showToast("Cadastre ou selecione uma conta bancária de origem!");
      return;
    }
    try {
      const res = await ruApi.recarregar({
        contaOrigemId: effectiveRuAccountId,
        valor: amount,
      });
      setShowRuRechargeModal(false);
      const mealsEquivalent = Math.floor(amount / 3);
      const piesEquivalent = Math.floor(amount / 1);
      showToast(
        `Recarga de ${formatCurrency(amount)} confirmada via ${res.contaOrigemNome || "conta"}! (+${mealsEquivalent} refeições ou +${piesEquivalent} tortas).`
      );
      triggerReload();
    } catch (err) {
      showToast(extractErrorInfo(err).message);
    }
  };

  return (
    <div className="max-w-[1240px] mx-auto space-y-7 pb-12 select-none relative">
      {/* TOAST FLUTUANTE */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 bg-[#1A162B] border border-[#FFD166]/30 text-white px-4 py-3 rounded-xl shadow-2xl shadow-amber-950/60 transition-all animate-bounce">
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
          <span className="text-[11px] font-semibold uppercase tracking-widest text-zinc-500 block mb-1">
            {headerDateLabel}
          </span>
          <h1 className="text-3xl font-bold text-white tracking-tight leading-tight">
            Hub Acadêmico
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            Tudo o que você precisa para organizar sua rotina no campus.
          </p>
        </div>

        {/* Controles da Direita */}
        <div className="flex items-center justify-between md:justify-end gap-3 relative w-full md:w-auto">
          {/* Seletor de Semestre */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsSemesterDropdownOpen(!isSemesterDropdownOpen)}
              className="bg-[#131024] border border-white/10 hover:border-white/20 text-zinc-200 px-3.5 sm:px-4 py-2.5 rounded-xl font-medium text-xs flex items-center gap-2 cursor-pointer transition-colors shadow-sm"
            >
              <Calendar size={15} className="text-zinc-400" />
              <span>{selectedSemester}</span>
              <ChevronDown
                size={14}
                className={`text-zinc-400 transition-transform duration-200 ${isSemesterDropdownOpen ? "rotate-180" : ""
                  }`}
              />
            </button>

            {isSemesterDropdownOpen && (
              <div className="absolute left-0 sm:left-auto sm:right-0 top-12 w-48 bg-[#131024] border border-white/10 rounded-xl p-1.5 shadow-2xl z-40">
                {[
                  "1º semestre de 2025",
                  "2º semestre de 2024",
                  "1º semestre de 2024",
                ].map((s) => (
                  <button
                    key={s}
                    onClick={() => {
                      setSelectedSemester(s);
                      setIsSemesterDropdownOpen(false);
                      showToast(`Exibindo dados do ${s}.`);
                    }}
                    className={`w-full text-left px-3 py-2 text-xs rounded-lg transition-colors cursor-pointer ${selectedSemester === s
                        ? "bg-[#D6B2FF] text-[#0B0914] font-semibold"
                        : "text-zinc-300 hover:bg-white/5"
                      }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Grupo de Ações do Usuário (Alinhado à Direita no Mobile) */}
          <div className="flex items-center gap-2.5 sm:gap-3 ml-auto md:ml-0">
            {/* Botão de Notificações */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowNotifications(!showNotifications);
                  setUnreadCount(0);
                }}
                aria-label="Notificações Acadêmicas"
                className="w-11 h-11 rounded-xl bg-[#131024] border border-white/10 flex items-center justify-center text-zinc-300 hover:text-white hover:border-white/20 transition-all cursor-pointer relative"
              >
                <Bell size={18} />
                {unreadCount > 0 && (
                  <span className="w-2.5 h-2.5 rounded-full bg-[#FFD166] absolute top-2.5 right-2.5 ring-2 ring-[#131024]" />
                )}
              </button>

              {/* Popover de Notificações */}
              {showNotifications && (
                <>
                  {/* Backdrop escuro transparente no mobile para fechar ao clicar fora */}
                  <div
                    className="fixed inset-0 z-40 md:hidden glass-backdrop"
                    onClick={() => setShowNotifications(false)}
                  />
                  <div className="fixed md:absolute left-4 right-4 md:left-auto md:right-0 top-36 md:top-13 md:w-80 glass-popover rounded-2xl p-4 z-50 space-y-3 animate-fadeIn">
                    <div className="flex items-center justify-between pb-2.5 glass-header">
                      <h3 className="text-xs font-semibold text-white uppercase tracking-wider">
                        Alertas do Campus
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
                      {campusNotifications.map((n) => (
                        <div
                          key={n.id}
                          className="py-2.5 px-2 rounded-lg hover:bg-white/[0.03] transition-colors space-y-1"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-[#FFD166]">{n.title}</span>
                            <span className="text-[10px] text-zinc-500">{n.time}</span>
                          </div>
                          <p className="text-[11px] text-zinc-300 leading-snug">{n.desc}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Avatar de Perfil Estudantil com Iniciais */}
            <div className="w-10 h-10 rounded-xl bg-[#00E5FF]/20 text-[#00E5FF] border border-[#00E5FF]/40 font-bold text-xs flex items-center justify-center shadow-sm shrink-0">
              <span>{initials}</span>
            </div>
          </div>
        </div>
      </header>

      {/* 2. LINHA SUPERIOR: BOLSA DE PERMANÊNCIA + RU + COTA */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Card Destaque: Dias para a Bolsa (Contagem Regressiva Dinâmica) */}
        <div className="lg:col-span-6 rounded-2xl border border-white/5 bg-[#131024] p-5 sm:p-6 shadow-lg flex flex-row items-center justify-between gap-4 sm:gap-6 relative overflow-hidden">
          {/* Efeito Glow Roxo no Fundo */}
          <div className="absolute -right-12 -top-12 w-48 h-48 bg-[#9D4EDD]/15 rounded-full blur-3xl pointer-events-none" />

          {activeScholarship && payoutInfo ? (
            <>
              {/* Lado Esquerdo: Textos e Métricas */}
              <div className="space-y-2 sm:space-y-3 z-10 min-w-0 flex-1">
                <span className="bg-[#10E59B]/10 border border-[#10E59B]/25 text-[#4DE8B3] text-[10px] font-bold px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full uppercase tracking-wider inline-block">
                  {payoutInfo.daysUntil === 0
                    ? "Repasse Hoje"
                    : "Próximo Pagamento"}
                </span>

                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                    Dias para a Bolsa
                  </h2>
                  <p className="text-xs text-zinc-400 mt-1 sm:mt-1.5 max-w-xs leading-relaxed line-clamp-2 sm:line-clamp-none">
                    <strong className="text-zinc-200 font-semibold">
                      {activeScholarship.descricao}
                    </strong>{" "}
                    • repasse mensal todo dia {activeScholarship.diaVencimento}.
                  </p>
                </div>

                <div className="flex items-center gap-4 sm:gap-6 pt-1 sm:pt-2">
                  <div>
                    <span className="text-[10px] text-zinc-500 uppercase block font-semibold">
                      Previsão
                    </span>
                    <span className="text-xs font-semibold text-white mt-0.5 block">
                      {payoutInfo.shortDateLabel}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] text-zinc-500 uppercase block font-semibold">
                      Valor previsto
                    </span>
                    <span className="text-xs font-bold text-white mt-0.5 block tabular-nums">
                      {formatCurrency(activeScholarship.valorMensal)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Lado Direito: Número Gigante Real e Status */}
              <div
                onClick={() => openScholarshipModal("extrato", false)}
                className="flex flex-col items-center justify-center shrink-0 z-10 cursor-pointer group text-center"
                title="Clique para ver cronograma, editar ou registrar recebimento"
              >
                <div className="relative flex flex-col items-center">
                  <span className="text-5xl sm:text-7xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-white via-purple-100 to-[#D6B2FF] drop-shadow-[0_0_25px_rgba(157,78,221,0.4)] leading-none tabular-nums">
                    {payoutInfo.paddedDays}
                  </span>
                  <span className="text-[10px] sm:text-[11px] font-extrabold tracking-widest text-[#D6B2FF] uppercase mt-1">
                    Dias
                  </span>
                  <span className="text-[10px] sm:text-xs text-zinc-400 mt-0.5 whitespace-nowrap">
                    {payoutInfo.daysUntil === 0
                      ? "É hoje!"
                      : payoutInfo.daysUntil <= 5
                        ? "Falta pouco!"
                        : "No prazo"}
                  </span>

                  {/* Dots Indicadores de Ciclo */}
                  <div className="flex items-center gap-1.5 mt-2">
                    {Array.from({ length: 6 }, (_, idx) => {
                      const litCount = Math.min(
                        6,
                        Math.max(
                          1,
                          Math.round(
                            ((30 - Math.min(30, payoutInfo.daysUntil)) / 30) * 6
                          )
                        )
                      );
                      const isLit = idx < litCount;
                      return (
                        <span
                          key={idx}
                          className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full ${
                            isLit
                              ? "bg-[#00E5FF] shadow-[0_0_6px_#00E5FF]"
                              : "bg-[#2A2345]"
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 w-full z-10">
              <div className="space-y-2 min-w-0">
                <span className="bg-[#9D4EDD]/15 border border-[#9D4EDD]/30 text-[#D6B2FF] text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider inline-block">
                  Sem Bolsa Configurada
                </span>
                <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                  Dias para a Bolsa
                </h2>
                <p className="text-xs text-zinc-400 max-w-sm leading-relaxed">
                  Cadastre sua bolsa de permanência, auxílio ou estágio para acompanhar a contagem regressiva e os recebimentos do ano.
                </p>
              </div>
              <button
                type="button"
                onClick={() => openScholarshipModal("configurar", true)}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#4DE8B3] hover:brightness-110 text-[#0B0914] font-bold text-xs inline-flex items-center justify-center gap-1.5 transition-all shrink-0 cursor-pointer"
              >
                <Plus size={15} strokeWidth={2.5} />
                <span>Cadastrar Bolsa / Auxílio</span>
              </button>
            </div>
          )}
        </div>

        {/* Card: Créditos do Restaurante Universitário (RU) */}
        <div className="lg:col-span-6 rounded-2xl border border-white/5 bg-[#131024] p-5 sm:p-6 shadow-lg flex flex-col justify-between hover:border-white/10 transition-all">
          {ruNotCreated ? (
            <div className="flex flex-col justify-between h-full space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#10E59B]/10 border border-[#10E59B]/20 text-[#4DE8B3] flex items-center justify-center">
                  <CreditCard size={17} />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    Ativar Carteirinha do RU
                  </h3>
                  <span className="text-[11px] text-zinc-400">
                    Informe sua matrícula para começar a controlar créditos e refeições
                  </span>
                </div>
              </div>

              <form onSubmit={handleCreateCarteirinha} className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  required
                  maxLength={30}
                  value={matriculaRuInput}
                  onChange={(e) => setMatriculaRuInput(e.target.value)}
                  placeholder="Ex.: RU20250101"
                  className="flex-1 min-h-[44px] bg-[#19152B] border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#4DE8B3]"
                />
                <button
                  type="submit"
                  disabled={isCreatingRu}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#4DE8B3] hover:brightness-110 text-[#0B0914] font-bold text-xs transition-all cursor-pointer disabled:opacity-60"
                >
                  {isCreatingRu ? "Ativando..." : "Criar Carteirinha"}
                </button>
              </form>

              <div className="pt-3 border-t border-white/5 flex items-center justify-between text-[11px] text-zinc-500">
                <span>Carteirinha ainda não vinculada</span>
                <span className="text-zinc-400">Refeição R$ 3,00 • Torta R$ 1,00</span>
              </div>
            </div>
          ) : (
            <>
              {/* Topo do Card */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#10E59B]/10 border border-[#10E59B]/20 text-[#4DE8B3] flex items-center justify-center">
                    <UtensilsCrossed size={17} />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white">
                      Créditos do RU
                    </h3>
                    <span className="text-[11px] text-zinc-400">
                      {ruData?.carteirinha.matriculaRu
                        ? `Matrícula ${ruData.carteirinha.matriculaRu}`
                        : "Restaurante Universitário"}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowRuRechargeModal(true)}
                  className="text-xs text-[#4DE8B3] hover:text-[#10E59B] transition-colors cursor-pointer flex items-center gap-1 min-h-[44px] px-2 -mr-2"
                >
                  <span>Recarregar</span>
                  <ChevronRight size={14} />
                </button>
              </div>

              {/* Métrica Central e Ações de Consumo */}
              <div className="flex flex-wrap items-center justify-between gap-3 my-4">
                <div className="min-w-0">
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl sm:text-4xl font-bold text-white tracking-tight whitespace-nowrap">
                      {formatCurrency(ruBalance)}
                    </span>
                    <span className="text-xs text-zinc-400 whitespace-nowrap">em saldo</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mt-1">
                    <span className="text-[11px] font-medium text-emerald-400/90 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20 whitespace-nowrap">
                      {Math.floor(ruBalance / 3)} refeições
                    </span>
                    <span className="text-zinc-600 text-[11px]">•</span>
                    <span className="text-[11px] font-medium text-amber-300/90 bg-amber-500/10 px-2 py-0.5 rounded-md border border-amber-500/20 whitespace-nowrap">
                      {Math.floor(ruBalance / 1)} tortas
                    </span>
                  </div>
                </div>

                {/* Botões de Ação Rápida */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleUseMeal}
                    disabled={ruBalance < 3}
                    className="shrink-0 min-h-[44px] px-3 py-2 rounded-xl bg-[#4DE8B3]/10 hover:bg-[#4DE8B3]/20 border border-[#4DE8B3]/25 text-xs font-semibold text-[#4DE8B3] transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-1.5"
                    title="Informar uso de 1 refeição completa (R$ 3,00)"
                  >
                    <UtensilsCrossed size={14} className="shrink-0" />
                    <span className="whitespace-nowrap">1 Refeição <span className="opacity-75 text-[11px] font-normal">(R$ 3)</span></span>
                  </button>

                  <button
                    type="button"
                    onClick={handleBuyPie}
                    disabled={ruBalance < 1}
                    className="shrink-0 min-h-[44px] px-3 py-2 rounded-xl bg-[#FFD166]/10 hover:bg-[#FFD166]/20 border border-[#FFD166]/25 text-xs font-semibold text-[#FFD166] transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-1.5"
                    title="Informar compra de 1 torta do RU (R$ 1,00)"
                  >
                    <Cake size={14} className="shrink-0" />
                    <span className="whitespace-nowrap">1 Torta <span className="opacity-75 text-[11px] font-normal">(R$ 1)</span></span>
                  </button>
                </div>
              </div>

              {/* Rodapé Limpo */}
              <div className="pt-3 border-t border-white/5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500">
                <span className="truncate">Último uso: {lastUsageText}</span>
                <span className="text-zinc-400">Refeição R$ 3,00 • Torta R$ 1,00</span>
              </div>
            </>
          )}
        </div>
      </div>

      {/* 3. LINHA INFERIOR: STATUS DA BIBLIOTECA & MULTA */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Card: Status da Biblioteca (Empréstimos Ativos) */}
        <div className="lg:col-span-8 rounded-2xl border border-white/5 bg-[#131024] p-5 sm:p-6 shadow-lg flex flex-col justify-between">
          <div>
            {/* Topo do Card */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
              <div>
                <span className="text-[10px] font-semibold tracking-wider text-zinc-500 uppercase block mb-1">
                  Empréstimos Ativos
                </span>
                <h2 className="text-xl font-bold text-white tracking-tight">
                  Status da Biblioteca
                </h2>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto">
                <span className="bg-[#19152B] border border-white/10 text-xs text-zinc-300 px-3 py-1.5 rounded-xl flex items-center gap-2">
                  <BookOpen size={14} className="text-[#D6B2FF]" />
                  <span>{borrowedBooks.length} {borrowedBooks.length === 1 ? "livro" : "livros"} com você</span>
                </span>

                <button
                  type="button"
                  onClick={() => setShowAddBookModal(true)}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#9D4EDD]/20 hover:bg-[#9D4EDD]/30 border border-[#9D4EDD]/40 text-xs font-semibold text-[#D6B2FF] flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 shadow-sm"
                  title="Cadastrar novo livro emprestado na biblioteca"
                >
                  <Plus size={15} />
                  <span>Adicionar Livro</span>
                </button>
              </div>
            </div>

            {/* Cabeçalho da Lista / Tabela (Visível apenas a partir de telas médias/grandes) */}
            <div className="hidden sm:grid grid-cols-12 text-[10px] font-semibold text-zinc-500 uppercase tracking-wider pb-2 border-b border-white/5 px-2.5">
              <span className="col-span-5">Livro</span>
              <span className="col-span-3 text-left">Data de Devolução</span>
              <span className="col-span-4 text-right">Prazo Restante</span>
            </div>

            {/* Lista de Livros ou Estado Vazio */}
            {borrowedBooks.length === 0 ? (
              <div className="py-10 text-center space-y-3">
                <div className="w-12 h-12 mx-auto rounded-2xl bg-white/5 text-zinc-500 flex items-center justify-center">
                  <BookOpen size={24} />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-white">Nenhum empréstimo ativo</p>
                  <p className="text-xs text-zinc-400">Você não possui livros da biblioteca retirados no momento.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddBookModal(true)}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#9D4EDD]/20 hover:bg-[#9D4EDD]/30 border border-[#9D4EDD]/40 text-xs font-semibold text-[#D6B2FF] inline-flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <Plus size={14} />
                  <span>Adicionar Livro Emprestado</span>
                </button>
              </div>
            ) : (
              <div className="pt-3">
                {/* 1. VERSÃO MOBILE: Cards individuais bem estruturados e alinhados */}
                <div className="space-y-3 sm:hidden">
                  {borrowedBooks.map((book) => {
                    const isUrgent = book.daysRemaining <= 3;

                    return (
                      <div
                        key={book.id}
                        className="p-3.5 rounded-xl bg-[#19152B]/70 border border-white/5 space-y-3"
                      >
                        {/* Linha 1: Título, Código e Badge de Devolução */}
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            <div className="w-9 h-9 rounded-xl bg-[#9D4EDD]/15 border border-[#9D4EDD]/25 text-[#D6B2FF] flex items-center justify-center shrink-0">
                              <BookOpen size={17} />
                            </div>
                            <div className="min-w-0 flex-1">
                              <h4 className="text-xs font-semibold text-white truncate">
                                {book.title}
                              </h4>
                              <span className="text-[10px] text-zinc-500 font-mono block">
                                {book.code}
                              </span>
                            </div>
                          </div>

                          <div className="bg-[#131024] border border-white/5 px-2.5 py-1 rounded-lg shrink-0 text-right">
                            <span className="text-[9px] text-zinc-500 block uppercase font-semibold">Devolução</span>
                            <span className="text-xs text-zinc-200 font-medium block">
                              {book.dueDate}
                            </span>
                          </div>
                        </div>

                        {/* Linha 2: Prazo restante e Barra de Progresso */}
                        <div className="space-y-1.5 pt-1 border-t border-white/5">
                          <div className="flex items-center justify-between text-[11px]">
                            <span
                              className={`font-semibold flex items-center gap-1 ${
                                isUrgent ? "text-[#FFB703]" : "text-[#4DE8B3]"
                              }`}
                            >
                              <Clock size={12} />
                              <span>{book.daysRemaining} {book.daysRemaining === 1 ? "dia restante" : "dias restantes"}</span>
                            </span>
                            <span className="text-[10px] text-zinc-400">
                              {book.percentageRemaining}% do prazo
                            </span>
                          </div>

                          <div className="w-full h-1.5 bg-[#131024] rounded-full overflow-hidden border border-white/5">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${
                                isUrgent ? "bg-[#FFB703]" : "bg-[#4DE8B3]"
                              }`}
                              style={{ width: `${book.percentageRemaining}%` }}
                            />
                          </div>
                        </div>

                        {/* Linha 3: Botões de Ação Ergonômicos */}
                        <div className="grid grid-cols-2 gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => handleRenewBook(book.id)}
                            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#9D4EDD]/15 hover:bg-[#9D4EDD]/25 border border-[#9D4EDD]/30 text-xs font-semibold text-[#D6B2FF] flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95"
                            title="Renovar empréstimo por mais 7 dias"
                          >
                            <RefreshCw size={12} />
                            <span>Renovar (+7d)</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleReturnBook(book.id)}
                            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 text-xs font-semibold text-emerald-400 flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95"
                            title="Informar devolução do livro na biblioteca"
                          >
                            <Check size={13} />
                            <span>Devolver</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* 2. VERSÃO DESKTOP: Tabela em 12 colunas limpa e espaçosa */}
                <div className="hidden sm:block space-y-3">
                  {borrowedBooks.map((book) => {
                    const isUrgent = book.daysRemaining <= 3;

                    return (
                      <div
                        key={book.id}
                        className="grid grid-cols-12 items-center gap-3 p-2.5 rounded-xl hover:bg-white/[0.02] transition-colors border border-transparent hover:border-white/5"
                      >
                        {/* Coluna 1: Livro & Código */}
                        <div className="col-span-5 flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-xl bg-[#9D4EDD]/15 border border-[#9D4EDD]/25 text-[#D6B2FF] flex items-center justify-center shrink-0">
                            <BookOpen size={18} />
                          </div>
                          <div className="min-w-0">
                            <h4 className="text-xs sm:text-sm font-semibold text-white truncate">
                              {book.title}
                            </h4>
                            <span className="text-[10px] text-zinc-500 block truncate font-mono">
                              {book.code}
                            </span>
                          </div>
                        </div>

                        {/* Coluna 2: Data de Devolução */}
                        <div className="col-span-3">
                          <span className="text-xs text-zinc-300 font-medium truncate block">
                            {book.dueDate}
                          </span>
                        </div>

                        {/* Coluna 3: Barra de Prazo e Ações */}
                        <div className="col-span-4 space-y-1.5">
                          <div className="flex items-center justify-between text-[11px]">
                            <span
                              className={`font-semibold ${
                                isUrgent ? "text-[#FFB703]" : "text-[#4DE8B3]"
                              }`}
                            >
                              {book.daysRemaining} {book.daysRemaining === 1 ? "dia restante" : "dias restantes"}
                            </span>
                            <span className="text-[10px] text-zinc-500">
                              {book.percentageRemaining}%
                            </span>
                          </div>

                          {/* Barra de Progresso */}
                          <div className="w-full h-1.5 bg-[#19152B] rounded-full overflow-hidden border border-white/5">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${
                                isUrgent ? "bg-[#FFB703]" : "bg-[#4DE8B3]"
                              }`}
                              style={{ width: `${book.percentageRemaining}%` }}
                            />
                          </div>

                          {/* Ações de Renovar e Devolver */}
                          <div className="flex items-center justify-end gap-2.5 pt-0.5">
                            <button
                              type="button"
                              onClick={() => handleRenewBook(book.id)}
                              className="text-[10px] font-semibold text-[#D6B2FF] hover:text-white flex items-center gap-1 cursor-pointer transition-colors"
                              title="Renovar empréstimo por mais 7 dias"
                            >
                              <RefreshCw size={10} />
                              <span>Renovar (+7d)</span>
                            </button>
                            <span className="text-zinc-600 text-[10px]">•</span>
                            <button
                              type="button"
                              onClick={() => handleReturnBook(book.id)}
                              className="text-[10px] font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 cursor-pointer transition-colors"
                              title="Informar devolução do livro na biblioteca"
                            >
                              <Check size={11} />
                              <span>Devolver</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Card: Multa da Biblioteca (Alerta de Pendência Financeira) */}
        <div
          className={`lg:col-span-4 rounded-2xl p-5 sm:p-6 shadow-lg flex flex-col justify-between transition-all ${hasLibraryFine
              ? "bg-[#131024] border border-orange-500/25 shadow-orange-950/20"
              : "bg-[#131024] border border-emerald-500/25 shadow-emerald-950/10"
            }`}
        >
          {hasLibraryFine ? (
            /* ESTADO 1: COM PENDÊNCIA */
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 rounded-xl bg-[#FFB703]/10 border border-[#FFB703]/25 text-[#FFB703] flex items-center justify-center">
                    <AlertTriangle size={20} />
                  </div>
                  <button
                    type="button"
                    onClick={handleOpenEditFine}
                    className="min-h-[36px] px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/5 text-xs text-zinc-300 hover:text-[#FFB703] flex items-center gap-1.5 transition-colors cursor-pointer"
                    title="Editar valor ou detalhes da multa"
                  >
                    <Pencil size={12} />
                    <span>Editar Multa</span>
                  </button>
                </div>

                <span className="bg-[#FFB703]/10 border border-[#FFB703]/20 text-[#FFB703] text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider inline-block">
                  Pendência Encontrada
                </span>

                <h3 className="text-xl font-bold text-white tracking-tight mt-2">
                  Multa da Biblioteca
                </h3>
                <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                  Há uma multa em aberto referente à devolução atrasada de um exemplar.
                </p>
              </div>

              <div>
                <span className="text-[10px] text-zinc-500 uppercase font-semibold block">
                  Valor total devido
                </span>
                <span className="text-3xl font-extrabold text-white mt-0.5 block tracking-tight">
                  {formatCurrency(fineAmount)}
                </span>
              </div>

              {/* Caixa de Detalhes do Exemplar em Atraso */}
              <div className="p-3 rounded-xl bg-[#19152B] border border-white/5 flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-white/5 text-zinc-400 flex items-center justify-center shrink-0">
                  <BookOpen size={16} />
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs font-semibold text-white truncate">{fineBookTitle}</h4>
                  <span className="text-[10px] text-zinc-400 block truncate">
                    {fineDescription}
                  </span>
                </div>
              </div>

              {/* Botão de Ação */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowFinePaymentModal(true)}
                  className="w-full min-h-[44px] bg-gradient-to-r from-[#FF9F43] to-[#FF6B6B] hover:from-[#ff912a] hover:to-[#ff5252] text-[#0B0914] font-bold text-xs py-3 rounded-xl flex items-center justify-center gap-1.5 transition-all shadow-lg active:scale-98 cursor-pointer"
                >
                  <span>Pagar Agora</span>
                  <ChevronRight size={15} />
                </button>
                <span className="text-[10px] text-zinc-500 text-center block mt-2">
                  Pagamento seguro pelo portal da universidade
                </span>
              </div>
            </div>
          ) : (
            /* ESTADO 2: SITUAÇÃO REGULARIZADA */
            <div className="space-y-4 text-center py-4 flex flex-col items-center justify-center">
              <div className="w-14 h-14 rounded-2xl bg-[#10E59B]/10 border border-[#10E59B]/30 text-[#4DE8B3] flex items-center justify-center mb-1">
                <CheckCircle2 size={32} />
              </div>

              <span className="bg-[#10E59B]/10 border border-[#10E59B]/25 text-[#4DE8B3] text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider inline-block">
                Situação Regular
              </span>

              <div>
                <h3 className="text-xl font-bold text-white tracking-tight">
                  Tudo em Dia!
                </h3>
                <p className="text-xs text-zinc-400 mt-1 max-w-xs leading-relaxed">
                  Você não possui nenhuma multa pendente na biblioteca universitária.
                </p>
              </div>

              <div className="w-full p-3 rounded-xl bg-[#19152B] border border-white/5 text-left text-xs space-y-1">
                <span className="text-[11px] text-zinc-400 block">Último pagamento registrado:</span>
                <span className="font-semibold text-white block">
                  {lastPaidFineInfo}
                </span>
              </div>

              {/* Botão para Adicionar / Registrar Nova Multa */}
              <div className="w-full pt-1">
                <button
                  type="button"
                  onClick={handleOpenEditFine}
                  className="w-full min-h-[44px] bg-[#19152B] hover:bg-[#201b38] border border-orange-500/30 text-orange-400 hover:text-orange-300 font-semibold text-xs py-2.5 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                  title="Cadastrar ou simular nova multa na biblioteca"
                >
                  <Plus size={15} />
                  <span>Adicionar Multa</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 4. MODAL: REGISTRAR PAGAMENTO DE MULTA (INFORMATIVO) */}
      <GlassModal
        isOpen={showFinePaymentModal}
        onClose={() => setShowFinePaymentModal(false)}
        zIndexClass="z-50"
        icon={
          <div className="w-9 h-9 rounded-xl bg-orange-500/10 border border-orange-500/20 text-orange-400 flex items-center justify-center">
            <Landmark size={18} />
          </div>
        }
        title="Registrar Pagamento de Multa"
        subtitle="Controle financeiro acadêmico"
        footer={
          <>
            <button
              type="button"
              onClick={() => setShowFinePaymentModal(false)}
              className="glass-btn-secondary min-h-[42px] text-xs"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handlePayFine}
              className="glass-btn-primary min-h-[42px] text-xs flex items-center justify-center gap-1.5"
            >
              <CheckCircle2 size={15} />
              <span>Confirmar (-{formatCurrency(fineAmount)})</span>
            </button>
          </>
        }
      >
        <div className="glass-summary p-4 rounded-xl space-y-2 text-center">
          <span className="text-xs text-zinc-400">Valor Pago da Multa</span>
          <span className="text-3xl font-bold text-white block tabular-nums">
            {formatCurrency(fineAmount)}
          </span>
          <span className="text-[11px] text-zinc-400 block truncate">
            Exemplar: {fineBookTitle} ({fineDescription})
          </span>
          <p className="text-[11px] text-zinc-400 pt-2 border-t border-white/[0.07] text-left leading-relaxed">
            Informe de qual conta saiu o valor pago na biblioteca para manter seu extrato sincronizado no MANNS.
          </p>
        </div>

        <div className="space-y-2">
          <span className="glass-label mb-0 text-zinc-300">
            De qual conta saiu o pagamento?
          </span>
          <div className="divide-y divide-white/[0.06]">
            {studentBankAccounts.map((acc) => {
              const isSelected = effectiveFineAccountId === acc.id;

              return (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => setSelectedFineAccount(acc.id)}
                  className={`w-full min-h-[48px] py-2.5 px-3 rounded-lg text-left flex items-center justify-between transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-emerald-500/10 ring-1 ring-emerald-400/50"
                      : "hover:bg-white/[0.03]"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold text-white shrink-0"
                      style={{ backgroundColor: acc.badgeColor }}
                    >
                      {acc.badge}
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-white">
                        {acc.bankName}
                      </h4>
                      <span className="text-[11px] text-zinc-400 block">
                        {acc.type}
                      </span>
                    </div>
                  </div>

                  <div className="text-right tabular-nums">
                    <span className="text-xs font-semibold text-white block">
                      {formatCurrency(acc.balance)}
                    </span>
                    <span className="text-[10px] text-zinc-500 block">
                      saldo disponível
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </GlassModal>

      {/* 5. MODAL: RECARGA DE CRÉDITOS DO RU */}
      <GlassModal
        isOpen={showRuRechargeModal}
        onClose={() => setShowRuRechargeModal(false)}
        zIndexClass="z-50"
        icon={
          <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center">
            <UtensilsCrossed size={18} />
          </div>
        }
        title="Recarga da Carteirinha do RU"
        subtitle="Restaurante Universitário"
        footer={
          <>
            <button
              type="button"
              onClick={() => setShowRuRechargeModal(false)}
              className="glass-btn-secondary min-h-[42px] text-xs"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => handleRechargeRu(selectedRuPackage)}
              className="glass-btn-primary min-h-[42px] text-xs flex items-center justify-center gap-1.5"
            >
              <CheckCircle2 size={15} />
              <span>Confirmar {formatCurrency(selectedRuPackage)}</span>
            </button>
          </>
        }
      >
        <div className="glass-summary rounded-xl p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs text-zinc-400 block">Saldo na Carteirinha</span>
              <span className="text-2xl font-bold text-white tabular-nums">
                {formatCurrency(ruBalance)}
              </span>
            </div>
            <div className="text-right space-y-0.5 tabular-nums">
              <span className="text-[11px] text-emerald-400 font-medium block">
                {Math.floor(ruBalance / 3)} refeições (R$ 3)
              </span>
              <span className="text-[11px] text-amber-300 font-medium block">
                {Math.floor(ruBalance / 1)} tortas (R$ 1)
              </span>
            </div>
          </div>

          <div className="pt-2 border-t border-white/[0.07] flex items-center justify-between text-[11px] text-zinc-400">
            <span className="flex items-center gap-1.5 text-zinc-300">
              <UtensilsCrossed size={13} className="text-emerald-400" /> Refeição:{" "}
              <strong className="text-white">R$ 3,00</strong>
            </span>
            <span className="flex items-center gap-1.5 text-zinc-300">
              <Cake size={13} className="text-[#FFD166]" /> Torta do RU:{" "}
              <strong className="text-white">R$ 1,00</strong>
            </span>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="glass-label mb-0 text-zinc-300">
            De qual conta sairá o dinheiro?
          </label>
          <div className="grid grid-cols-3 gap-2">
            {studentBankAccounts.map((acc) => {
              const isSelected = effectiveRuAccountId === acc.id;

              return (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => setSelectedRuAccount(acc.id)}
                  className={`min-h-[52px] p-2 rounded-[10px] border text-center transition-colors cursor-pointer flex flex-col items-center justify-center gap-1 ${
                    isSelected
                      ? "bg-emerald-400/10 border-emerald-400/60"
                      : "bg-white/[0.03] border-white/[0.08] hover:border-white/20"
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: acc.badgeColor }}
                    />
                    <span className="text-xs font-semibold text-white truncate">
                      {acc.bankName}
                    </span>
                  </div>
                  <span className="text-[10px] text-zinc-400 truncate tabular-nums">
                    {formatCurrency(acc.balance)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="glass-label mb-0 text-zinc-300">
            Escolha o pacote de recarga
          </label>
          <div className="grid grid-cols-2 gap-2">
            {[
              { price: 10.0, label: "R$ 10,00", desc: "3 refeições + 1 torta (ou 10 tortas)" },
              { price: 15.0, label: "R$ 15,00", desc: "5 refeições (ou 15 tortas)" },
              { price: 30.0, label: "R$ 30,00", desc: "10 refeições (ou 30 tortas)" },
              { price: 60.0, label: "R$ 60,00", desc: "20 refeições (ou 60 tortas)" },
            ].map((pkg) => {
              const isSelected = selectedRuPackage === pkg.price;

              return (
                <button
                  key={pkg.price}
                  type="button"
                  onClick={() => setSelectedRuPackage(pkg.price)}
                  className={`min-h-[52px] p-2.5 rounded-[10px] border text-left transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-emerald-400/10 border-emerald-400/60"
                      : "bg-white/[0.03] border-white/[0.08] hover:border-white/20"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-sm font-bold tabular-nums ${
                        isSelected ? "text-emerald-400" : "text-white"
                      }`}
                    >
                      {pkg.label}
                    </span>
                    {isSelected && (
                      <span className="w-2 h-2 rounded-full bg-emerald-400" />
                    )}
                  </div>
                  <span className="text-[10px] text-zinc-400 block line-clamp-1 mt-0.5">
                    {pkg.desc}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </GlassModal>

      {/* 6. MODAL: DETALHES, CONFIGURAÇÃO E RECEBIMENTO DA BOLSA / AUXÍLIO */}
      <GlassModal
        isOpen={showScholarshipModal}
        onClose={() => setShowScholarshipModal(false)}
        maxWidthClass="max-w-lg"
        zIndexClass="z-50"
        icon={
          <div className="w-9 h-9 rounded-xl bg-white/[0.06] border border-white/[0.09] text-emerald-400 flex items-center justify-center">
            <GraduationCap size={18} />
          </div>
        }
        title={
          scholarshipModalMode === "configurar"
            ? isCreatingScholarship || !activeScholarship
              ? "Cadastrar Bolsa / Auxílio"
              : "Configurar Bolsa"
            : scholarshipModalMode === "receber"
              ? "Registrar Recebimento"
              : `${activeScholarship?.descricao || "Bolsa"} — ${currentYearNum}`
        }
        subtitle={
          scholarshipModalMode === "configurar"
            ? "Salva como receita fixa recorrente no seu planejamento"
            : scholarshipModalMode === "receber"
              ? "Credita o depósito real na conta bancária escolhida"
              : "Cronograma real do ano e histórico de depósitos"
        }
        onSubmit={
          scholarshipModalMode === "configurar"
            ? handleSaveScholarship
            : scholarshipModalMode === "receber"
              ? handleRegisterScholarshipReceipt
              : undefined
        }
        footer={
          scholarshipModalMode === "extrato" ? (
            <button
              type="button"
              onClick={() => setShowScholarshipModal(false)}
              className="glass-btn-secondary min-h-[40px] text-xs"
            >
              Fechar
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  if (!activeScholarship) {
                    setShowScholarshipModal(false);
                  } else {
                    setScholarshipModalMode("extrato");
                  }
                }}
                disabled={scholarshipSubmitting}
                className="glass-btn-secondary min-h-[40px] text-xs disabled:opacity-60"
              >
                Voltar
              </button>
              <button
                type="submit"
                disabled={scholarshipSubmitting}
                className="glass-btn-primary min-h-[40px] text-xs disabled:opacity-60"
              >
                {scholarshipSubmitting
                  ? "Salvando..."
                  : scholarshipModalMode === "configurar"
                    ? isCreatingScholarship || !activeScholarship
                      ? "Salvar Bolsa"
                      : "Atualizar Bolsa"
                    : "Confirmar Depósito"}
              </button>
            </>
          )
        }
      >
        {scholarshipModalMode === "extrato" && activeScholarship && payoutInfo && (
          <>
            {availableScholarships.length > 1 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {availableScholarships.map((item) => {
                  const selected = item.id === activeScholarship.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedScholarshipId(item.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        selected
                          ? "bg-[#4DE8B3]/15 text-[#4DE8B3] border-[#4DE8B3]/35"
                          : "bg-white/[0.04] text-zinc-400 border-white/[0.08] hover:text-white"
                      }`}
                    >
                      {item.descricao}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="glass-summary p-4 rounded-xl space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-zinc-400 block">
                    Próximo repasse ({payoutInfo.shortDateLabel})
                  </span>
                  <span className="text-xl font-bold text-white tabular-nums mt-0.5 block">
                    {formatCurrency(activeScholarship.valorMensal)}
                  </span>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-[#FFD166]/10 border border-[#FFD166]/25 text-xs font-semibold text-[#FFD166] tabular-nums">
                  {payoutInfo.daysUntil === 0
                    ? "Hoje"
                    : payoutInfo.daysUntil === 1
                      ? "Em 1 dia"
                      : `Em ${payoutInfo.daysUntil} dias`}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/[0.07]">
                <button
                  type="button"
                  onClick={() => openScholarshipModal("configurar", false)}
                  className="glass-btn-secondary min-h-[36px] px-3 py-1.5 text-xs inline-flex items-center gap-1.5"
                >
                  <Settings size={13} />
                  <span>Configurar / Editar</span>
                </button>
                <button
                  type="button"
                  onClick={() => openScholarshipModal("configurar", true)}
                  className="glass-btn-secondary min-h-[36px] px-3 py-1.5 text-xs inline-flex items-center gap-1"
                >
                  <Plus size={13} />
                  <span>Nova Bolsa</span>
                </button>
                <button
                  type="button"
                  onClick={() => openScholarshipModal("receber", false)}
                  className="glass-btn-primary min-h-[36px] px-3 py-1.5 text-xs inline-flex items-center gap-1.5 ml-auto"
                >
                  <CheckCircle2 size={13} />
                  <span>Registrar Recebimento</span>
                </button>
              </div>
            </div>

            <div className="divide-y divide-white/[0.06] max-h-64 overflow-y-auto glass-scroll pr-1">
              {scholarshipSchedule.map((p) => (
                <div
                  key={p.key}
                  className="py-2.5 px-2 rounded-lg hover:bg-white/[0.03] flex items-center justify-between text-xs"
                >
                  <div>
                    <h4 className="font-semibold text-white">{p.monthLabel}</h4>
                    <span className="text-[11px] text-zinc-400">
                      Data: {p.dateLabel}
                      {p.accountName ? ` • ${p.accountName}` : ""}
                    </span>
                  </div>

                  <div className="text-right tabular-nums">
                    <span className="font-semibold text-white block">
                      {formatCurrency(p.amount)}
                    </span>
                    <span
                      className={`text-[10px] font-semibold ${
                        p.statusKind === "pago"
                          ? "text-emerald-400"
                          : p.statusKind === "programado"
                            ? "text-[#FFD166]"
                            : p.statusKind === "previsto"
                              ? "text-zinc-400"
                              : "text-zinc-500"
                      }`}
                    >
                      {p.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {scholarshipModalMode === "configurar" && (
          <div className="glass-summary p-4 rounded-xl space-y-3">
            <div>
              <label className="glass-label">Nome da Bolsa / Auxílio</label>
              <input
                type="text"
                required
                maxLength={100}
                value={scholarshipFormName}
                onChange={(e) => setScholarshipFormName(e.target.value)}
                placeholder="Ex: Bolsa de Permanência"
                className="glass-input min-h-[42px]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="glass-label">Valor Mensal (R$)</label>
                <input
                  type="text"
                  inputMode="decimal"
                  required
                  value={scholarshipFormAmount}
                  onChange={(e) => setScholarshipFormAmount(e.target.value)}
                  placeholder="850,00"
                  className="glass-input min-h-[42px] tabular-nums"
                />
              </div>

              <div>
                <label className="glass-label">Dia do Repasse (1 a 31)</label>
                <input
                  type="number"
                  min={1}
                  max={31}
                  required
                  value={scholarshipFormDay}
                  onChange={(e) => setScholarshipFormDay(e.target.value)}
                  className="glass-input min-h-[42px] tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="glass-label">Categoria da Receita</label>
              <select
                value={effectiveScholarshipCategoryId}
                onChange={(e) => setScholarshipFormCategoryId(e.target.value)}
                className="glass-input min-h-[42px] cursor-pointer"
              >
                {rawReceitaCategorias.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.nome}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {scholarshipModalMode === "receber" && activeScholarship && (
          <div className="glass-summary p-4 rounded-xl space-y-3">
            <div className="pb-2.5 border-b border-white/[0.07]">
              <span className="text-[10px] uppercase tracking-wider text-zinc-400 block">
                Receita Vinculada
              </span>
              <span className="text-sm font-semibold text-white block mt-0.5">
                {activeScholarship.descricao}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="glass-label">Valor Recebido (R$)</label>
                <input
                  type="text"
                  inputMode="decimal"
                  required
                  value={receiveAmount}
                  onChange={(e) => setReceiveAmount(e.target.value)}
                  className="glass-input min-h-[42px] tabular-nums"
                />
              </div>
              <div>
                <label className="glass-label">Data do Depósito</label>
                <input
                  type="date"
                  required
                  value={receiveDate}
                  onChange={(e) => setReceiveDate(e.target.value)}
                  className="glass-input min-h-[42px] tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="glass-label">Conta Bancária de Destino</label>
              {studentBankAccounts.length === 0 ? (
                <p className="text-xs text-amber-300 py-2">
                  Nenhuma conta bancária encontrada. Cadastre uma conta na Visão
                  Geral primeiro.
                </p>
              ) : (
                <select
                  value={effectiveReceiveAccountId}
                  onChange={(e) => setReceiveAccountId(e.target.value)}
                  className="glass-input min-h-[42px] cursor-pointer"
                >
                  {studentBankAccounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.bankName} — Saldo: {formatCurrency(acc.balance)}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>
        )}
      </GlassModal>

      {/* 7. MODAL: ADICIONAR LIVRO EMPRESTADO */}
      <GlassModal
        isOpen={showAddBookModal}
        onClose={() => setShowAddBookModal(false)}
        zIndexClass="z-50"
        icon={
          <div className="w-9 h-9 rounded-xl bg-white/[0.06] border border-white/[0.09] text-emerald-400 flex items-center justify-center">
            <BookOpen size={18} />
          </div>
        }
        title="Adicionar Livro Emprestado"
        subtitle="Biblioteca Universitária"
        onSubmit={handleAddBook}
        footer={
          <>
            <button
              type="button"
              onClick={() => setShowAddBookModal(false)}
              className="glass-btn-secondary min-h-[42px] text-xs"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="glass-btn-primary min-h-[42px] text-xs flex items-center gap-1.5"
            >
              <Plus size={15} />
              <span>Adicionar Livro</span>
            </button>
          </>
        }
      >
        <div>
          <label className="glass-label">
            Título da Obra <span className="text-[#FF85A1]">*</span>
          </label>
          <input
            type="text"
            required
            value={newBookTitle}
            onChange={(e) => setNewBookTitle(e.target.value)}
            placeholder="Ex: Inteligência Artificial: Uma Abordagem Moderna"
            className="glass-input min-h-[44px]"
          />
        </div>

        <div>
          <label className="glass-label">
            Autor <span className="text-[#FF85A1]">*</span>
          </label>
          <input
            type="text"
            required
            value={newBookAuthor}
            onChange={(e) => setNewBookAuthor(e.target.value)}
            placeholder="Ex: Stuart Russell & Peter Norvig"
            className="glass-input min-h-[44px]"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="glass-label">Código do Exemplar</label>
            <input
              type="text"
              value={newBookCode}
              onChange={(e) => setNewBookCode(e.target.value)}
              placeholder="Ex: BCC - 008912"
              className="glass-input min-h-[44px]"
            />
          </div>

          <div>
            <label className="glass-label">Data de Devolução</label>
            <input
              type="date"
              required
              value={newBookDueDate}
              onChange={(e) => setNewBookDueDate(e.target.value)}
              className="glass-input min-h-[44px]"
            />
          </div>
        </div>
      </GlassModal>

      {/* 8. MODAL: ADICIONAR OU EDITAR MULTA */}
      <GlassModal
        isOpen={showEditFineModal}
        onClose={() => setShowEditFineModal(false)}
        zIndexClass="z-50"
        icon={
          <div className="w-9 h-9 rounded-xl bg-orange-500/10 border border-orange-500/20 text-orange-400 flex items-center justify-center">
            <AlertTriangle size={18} />
          </div>
        }
        title={hasLibraryFine ? "Editar Multa da Biblioteca" : "Adicionar Nova Multa"}
        subtitle="Gestão de pendências da biblioteca"
        onSubmit={handleSaveFine}
        footerLeft={
          hasLibraryFine ? (
            <button
              type="button"
              onClick={handleRemoveFine}
              className="glass-btn-danger min-h-[42px] text-xs flex items-center gap-1.5"
              title="Remover ou regularizar multa"
            >
              <Trash2 size={14} />
              <span>Zerar Multa</span>
            </button>
          ) : undefined
        }
        footer={
          <>
            <button
              type="button"
              onClick={() => setShowEditFineModal(false)}
              className="glass-btn-secondary min-h-[42px] text-xs"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="glass-btn-primary min-h-[42px] text-xs flex items-center gap-1.5"
            >
              <Check size={15} />
              <span>{hasLibraryFine ? "Salvar Alterações" : "Adicionar Multa"}</span>
            </button>
          </>
        }
      >
        <div>
          <label className="glass-label">
            Valor da Multa (R$) <span className="text-[#FF85A1]">*</span>
          </label>
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs text-zinc-500 font-semibold pointer-events-none">
              R$
            </span>
            <input
              type="number"
              step="0.50"
              min="0.50"
              required
              value={editFineAmount}
              onChange={(e) => setEditFineAmount(e.target.value)}
              placeholder="18.50"
              className="glass-input min-h-[44px] pl-10 pr-3.5 tabular-nums"
            />
          </div>
        </div>

        <div>
          <label className="glass-label">
            Exemplar / Livro de Referência (Opcional)
          </label>
          <select
            value={editFineLivroId}
            onChange={(e) => setEditFineLivroId(e.target.value)}
            className="glass-input min-h-[44px] cursor-pointer"
          >
            <option value="">Sem livro vinculado</option>
            {rawLivros.map((l) => (
              <option key={l.id} value={l.id}>
                {l.titulo} ({l.codigoExemplar})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="glass-label">Motivo / Dias de Atraso</label>
          <input
            type="text"
            value={editFineDescription}
            onChange={(e) => setEditFineDescription(e.target.value)}
            placeholder="Ex: 5 dias de atraso • devolvido em 14/05"
            className="glass-input min-h-[44px]"
          />
        </div>
      </GlassModal>
    </div>
  );
}