"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Search,
  HelpCircle,
  Compass,
  CalendarCheck,
  TrendingUp,
  GraduationCap,
  BookOpen,
  FileText,
  ShieldCheck,
  ChevronDown,
  ThumbsUp,
  ThumbsDown,
  Copy,
  Check,
  MessageSquare,
  LifeBuoy,
  Send,
  X,
  ExternalLink,
  Sparkles,
  AlertCircle,
  Clock,
  ArrowRight,
  FileQuestion,
  CheckCircle2,
  ClipboardList,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import GlassModal from "@/components/GlassModal";

interface FaqItem {
  id: string;
  question: string;
  answer: string;
  category:
    | "geral"
    | "planejamento"
    | "investimentos"
    | "hub-academico"
    | "educacao"
    | "relatorios"
    | "seguranca";
  categoryLabel: string;
  categoryColor: string;
  routeLink: string;
  routeLabel: string;
  tags: string[];
}

interface SupportTicket {
  id: string;
  protocol: string;
  subject: string;
  category: string;
  priority: "baixa" | "normal" | "alta";
  message: string;
  senderName: string;
  senderEmail: string;
  createdAt: string;
}

function readTicketsFromStorage(key: string): SupportTicket[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as SupportTicket[]) : [];
  } catch {
    return [];
  }
}

function saveTicketsToStorage(key: string, tickets: SupportTicket[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(tickets));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

const FAQ_DATABASE: FaqItem[] = [
  // 1. Contas e Cartões (Visão Geral)
  {
    id: "contas-extrato-ajustes",
    question:
      "O que acontece ao clicar nos 3 pontinhos (...) de uma conta bancária?",
    answer:
      "Ao clicar no botão de três pontinhos de qualquer card em Minhas Contas, o MANNS abre o Extrato Unificado daquela conta (reunindo transações, recargas do RU e multas da biblioteca pagas por ela) com busca e filtros por entradas/saídas. No canto superior direito do modal, o botão Configurações dá acesso a ajuste direto de saldo, reconciliação automática via lançamento, escolha de conta padrão, alerta de saldo baixo, privacidade e arquivamento.",
    category: "geral",
    categoryLabel: "Contas & Cartões",
    categoryColor: "#4DE8B3",
    routeLink: "/",
    routeLabel: "Abrir Minhas Contas na Visão Geral",
    tags: [
      "contas",
      "3 pontinhos",
      "extrato",
      "reconciliação",
      "saldo baixo",
      "arquivar",
    ],
  },
  {
    id: "cartao-fechamento-parcelado",
    question:
      "Como funcionam fechamento, vencimento, compras parceladas e pagamento de fatura no cartão?",
    answer:
      "Cada cartão possui seu dia de fechamento e dia de vencimento configuráveis em Ajustes e dados. Compras feitas até o fechamento entram na fatura aberta do ciclo atual; compras após o fechamento avançam para o ciclo seguinte, e compras parceladas distribuem automaticamente as parcelas nas faturas futuras. Ao clicar em 'Pagar fatura', você escolhe a conta bancária de débito, atualizando o saldo da conta e liberando o limite utilizado.",
    category: "geral",
    categoryLabel: "Contas & Cartões",
    categoryColor: "#4DE8B3",
    routeLink: "/",
    routeLabel: "Ver Cartões na Visão Geral",
    tags: [
      "cartão",
      "fechamento",
      "vencimento",
      "fatura",
      "parcelamento",
      "pagar fatura",
    ],
  },
  {
    id: "alertas-saldo-limite",
    question:
      "Quando aparecem os alertas visuais de saldo negativo e limite excedido?",
    answer:
      "Seguindo o padrão PFM de visibilidade imediata, contas bancárias com saldo menor que R$ 0,00 exibem o valor em destaque vermelho com a tag 'Saldo negativo', assim como o saldo consolidado quando negativo. Nos cartões de crédito, caso a soma das faturas em aberto ultrapasse o limite total cadastrado, o painel e os detalhes do cartão sinalizam 'Limite excedido' em vermelho com o percentual real utilizado.",
    category: "geral",
    categoryLabel: "Contas & Cartões",
    categoryColor: "#4DE8B3",
    routeLink: "/",
    routeLabel: "Conferir na Visão Geral",
    tags: [
      "saldo negativo",
      "limite excedido",
      "alerta",
      "orçamento",
      "pfm",
    ],
  },

  // 2. Planejamento e Categorias
  {
    id: "categorias-hibridas",
    question:
      "Como criar, usar e gerenciar categorias personalizadas no MANNS?",
    answer:
      "Nos modais de Nova Transação, Transação Fixa e Nova Meta, o seletor exibe pílulas filtradas por Despesa ou Receita com o chip '+ Nova' para criar uma categoria na hora (escolhendo nome e cor) sem fechar o formulário. Além disso, na tela de Planejamento você encontra os botões 'Minhas Categorias' e '+ Nova Categoria' para gerenciar despesas e receitas de forma independente. Categorias marcadas como 'Padrão' são do sistema e não podem ser removidas; categorias personalizadas vinculadas a lançamentos existentes retornam aviso de integridade (HTTP 422) caso tente excluí-las antes de reclassificar as transações.",
    category: "planejamento",
    categoryLabel: "Planejamento & Categorias",
    categoryColor: "#D6B2FF",
    routeLink: "/planejamento",
    routeLabel: "Gerenciar Categorias no Planejamento",
    tags: [
      "categoria",
      "nova categoria",
      "padrão",
      "422",
      "despesa",
      "receita",
    ],
  },
  {
    id: "orcamentos-metas-horizontais",
    question:
      "Como funcionam os orçamentos mensais e o comparativo de metas por categoria?",
    answer:
      "Ao cadastrar uma meta mensal para uma categoria de despesa no Planejamento, o sistema passa a comparar três valores em barras horizontais: Gasto Atual do mês, Teto da Meta definida e Gasto do Mês Anterior. Você pode navegar por cada categoria individualmente pelo carrossel ou visualizar o consolidado global.",
    category: "planejamento",
    categoryLabel: "Planejamento & Categorias",
    categoryColor: "#D6B2FF",
    routeLink: "/planejamento",
    routeLabel: "Acessar Planejamento",
    tags: ["orçamento", "metas", "barras", "mês anterior", "limite"],
  },
  {
    id: "fixas-confirmado-estimado",
    question:
      "Qual a diferença entre Receitas/Despesas Fixas e a alternância Confirmado vs. Estimado?",
    answer:
      "Receitas e Despesas Fixas são recorrências mensais (como bolsa de estágio, aluguel ou internet) cadastradas com valor e dia de vencimento para alimentar sua previsão automática do próximo mês. Na tabela de Previsão do Próximo Mês, você pode clicar sobre qualquer item para alternar seu status entre 'Confirmado' e 'Estimado' conforme o planejamento do mês.",
    category: "planejamento",
    categoryLabel: "Planejamento & Categorias",
    categoryColor: "#D6B2FF",
    routeLink: "/planejamento",
    routeLabel: "Ver Previsão no Planejamento",
    tags: ["fixas", "confirmado", "estimado", "previsão", "vencimento"],
  },

  // 3. Hub Acadêmico
  {
    id: "bolsas-dinamicas",
    question:
      "Como funciona o card 'Dias para a Bolsa' no Hub Acadêmico?",
    answer:
      "O card 'Dias para a Bolsa' é alimentado pelas suas receitas fixas ativas cadastradas (priorizando descrições com bolsa, auxílio, estágio, pesquisa, extensão ou permanência). Ele calcula automaticamente quantos dias faltam até o próximo dia de repasse — avançando para o mês seguinte quando a data do mês atual já passou ou já teve depósito registrado. Clicando na contagem regressiva, você visualiza o cronograma anual real, pode editar ou criar bolsas e clicar em 'Registrar Recebimento' para creditar o valor direto em uma conta bancária.",
    category: "hub-academico",
    categoryLabel: "Hub Acadêmico",
    categoryColor: "#FFD166",
    routeLink: "/hub-academico",
    routeLabel: "Abrir Hub Acadêmico",
    tags: ["bolsa", "auxílio", "estágio", "receita fixa", "recebimento"],
  },
  {
    id: "ru-carteirinha-recarga",
    question:
      "Como ativar a Carteirinha do RU e registrar recargas e refeições?",
    answer:
      "Caso seja seu primeiro acesso, informe sua matrícula na seção do Restaurante Universitário para ativar a carteirinha. Com saldo ativo, você pode registrar rapidamente '1 Refeição (R$ 3)' ou '1 Torta (R$ 1)' — o sistema bloqueia o consumo automaticamente se o saldo for insuficiente. Na opção Recarregar, escolha o pacote em R$ e selecione de qual conta bancária sairá o débito.",
    category: "hub-academico",
    categoryLabel: "Hub Acadêmico",
    categoryColor: "#FFD166",
    routeLink: "/hub-academico",
    routeLabel: "Gerenciar RU no Hub",
    tags: ["ru", "carteirinha", "refeição", "torta", "recarga", "saldo"],
  },
  {
    id: "biblioteca-livros-multas",
    question:
      "Como controlar livros emprestados, renovações e multas da Biblioteca?",
    answer:
      "No Hub Acadêmico você cadastra seus exemplares com data de devolução prevista, renova o prazo com 1 clique (+7 dias) ou registra a devolução. Quando houver multa pendente, você pode editar o valor/justificativa ou clicar em 'Pagar Agora' selecionando a conta bancária utilizada, sincronizando o pagamento com seu saldo e extrato.",
    category: "hub-academico",
    categoryLabel: "Hub Acadêmico",
    categoryColor: "#FFD166",
    routeLink: "/hub-academico",
    routeLabel: "Ver Biblioteca no Hub",
    tags: ["biblioteca", "livros", "renovação", "devolução", "multa"],
  },

  // 4. Investimentos
  {
    id: "cofrinhos-carteira-simulador",
    question:
      "Como acompanhar Cofrinhos, Ações/FIIs e simular rendimentos no MANNS?",
    answer:
      "Na aba Investimentos você cria Cofrinhos com meta, percentual do CDI e realiza novos aportes vinculados à sua reserva. No bloco Bolsa de Valores, registra ativos (Ações, FIIs ou ETFs) com quantidade de cotas, preço médio, cotação e provento mensal por cota para calcular automaticamente seu rendimento estimado mensal. Os cartões de investimentos sugeridos abrem o Simulador comparando a projeção frente à poupança.",
    category: "investimentos",
    categoryLabel: "Investimentos",
    categoryColor: "#00E5FF",
    routeLink: "/investimentos",
    routeLabel: "Acessar Investimentos",
    tags: [
      "cofrinhos",
      "ações",
      "fiis",
      "dividendos",
      "proventos",
      "simulador",
      "cdi",
    ],
  },

  // 5. Relatórios
  {
    id: "extrato-unificado-csv-pdf",
    question:
      "O que entra no Extrato Bancário Unificado exportado em CSV e PDF?",
    answer:
      "Na Central de Relatórios, tanto o download em CSV (formatado em UTF-8 com separador ';' para abrir direto no Excel) quanto o demonstrativo em PDF/Impressão consolidam todas as movimentações do seu perfil em ordem cronológica: receitas e despesas de contas e cartões, recargas do Restaurante Universitário e multas pagas da Biblioteca. Você pode alternar entre todo o histórico disponível ou filtrar apenas o mês selecionado.",
    category: "relatorios",
    categoryLabel: "Relatórios & Exportação",
    categoryColor: "#FF85A1",
    routeLink: "/relatorios",
    routeLabel: "Ir para Relatórios",
    tags: ["extrato", "csv", "excel", "pdf", "impressão", "relatórios"],
  },

  // 6. Educação Financeira & Conta
  {
    id: "educacao-artigos-progresso",
    question:
      "Como funciona o progresso de leitura e salvos em Educação Financeira?",
    answer:
      "A página de Educação Financeira reúne dicas rápidas em 60 segundos e um catálogo completo de guias práticos para universitários (reserva de emergência, regra 50-30-20, cartão de crédito, renda fixa, Bolsa e custos no campus), com busca por texto e filtro por categoria. Ao abrir o leitor, suas marcações de 'Marcar como lido' e favoritos ficam salvas por conta no navegador.",
    category: "educacao",
    categoryLabel: "Educação Financeira",
    categoryColor: "#A8F45D",
    routeLink: "/educacao",
    routeLabel: "Explorar Educação Financeira",
    tags: ["artigos", "lido", "salvos", "educação", "reserva", "50-30-20"],
  },
  {
    id: "configuracoes-perfil-tema",
    question:
      "Como atualizar meus dados acadêmicos, alternar o tema e sair da conta?",
    answer:
      "Em Configurações você edita seu nome, universidade, curso, semestre e matrícula/RA sincronizados diretamente com o servidor, alterna entre Tema Escuro e Tema Claro com persistência na conta, gerencia preferências locais de visualização/alertas e encontra a opção segura de encerramento da sessão (JWT).",
    category: "seguranca",
    categoryLabel: "Conta & Segurança",
    categoryColor: "#A8F45D",
    routeLink: "/configuracoes",
    routeLabel: "Abrir Configurações",
    tags: ["perfil", "tema", "dark", "light", "sair", "logout", "lgpd"],
  },
];

const CATEGORIES = [
  { id: "todos", label: "Todas as Dúvidas", icon: HelpCircle, color: "#9D4EDD" },
  { id: "geral", label: "Contas & Cartões", icon: Compass, color: "#4DE8B3" },
  {
    id: "planejamento",
    label: "Planejamento & Categorias",
    icon: CalendarCheck,
    color: "#D6B2FF",
  },
  {
    id: "investimentos",
    label: "Investimentos",
    icon: TrendingUp,
    color: "#00E5FF",
  },
  {
    id: "hub-academico",
    label: "Hub Acadêmico",
    icon: GraduationCap,
    color: "#FFD166",
  },
  {
    id: "educacao",
    label: "Educação Financeira",
    icon: BookOpen,
    color: "#A8F45D",
  },
  {
    id: "relatorios",
    label: "Relatórios (CSV/PDF)",
    icon: FileText,
    color: "#FF85A1",
  },
  {
    id: "seguranca",
    label: "Conta & Segurança",
    icon: ShieldCheck,
    color: "#10E59B",
  },
];

const QUICK_TAGS = [
  "3 pontinhos",
  "Nova categoria",
  "Bolsa",
  "Recarga RU",
  "Biblioteca",
  "Parcelamento",
  "Extrato CSV",
  "Tema claro",
];

export default function AjudaPage() {
  const { user } = useAuth();
  const userKey = user?.id || "guest";
  const ticketsStorageKey = `manns-support-tickets:${userKey}`;

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("todos");
  const [openFaqId, setOpenFaqId] = useState<string | null>(
    "contas-extrato-ajustes"
  );
  const [feedbackVotes, setFeedbackVotes] = useState<
    Record<string, "yes" | "no">
  >({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Modais de suporte
  const [isTicketModalOpen, setIsTicketModalOpen] = useState(false);
  const [isTicketHistoryOpen, setIsTicketHistoryOpen] = useState(false);
  const [isChatModalOpen, setIsChatModalOpen] = useState(false);

  // Histórico real de chamados persistido por usuário no localStorage
  const [tickets, setTickets] = useState<SupportTicket[]>([]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      setTickets(readTicketsFromStorage(ticketsStorageKey));
    });
    return () => {
      active = false;
    };
  }, [ticketsStorageKey]);

  // Estado do formulário de Ticket
  const [ticketSubject, setTicketSubject] = useState("");
  const [ticketCategory, setTicketCategory] = useState("Contas & Cartões");
  const [ticketPriority, setTicketPriority] = useState<
    "baixa" | "normal" | "alta"
  >("normal");
  const [ticketMessage, setTicketMessage] = useState("");
  const [ticketFormError, setTicketFormError] = useState<string | null>(null);
  const [submittedTicket, setSubmittedTicket] = useState<SupportTicket | null>(
    null
  );

  // Estado do Chat Inteligente
  const nextMsgIdRef = useRef(3);
  const [chatMessages, setChatMessages] = useState<
    Array<{
      id: string;
      sender: "bot" | "user";
      text: string;
      time: string;
      link?: { url: string; label: string };
    }>
  >([
    {
      id: "msg-1",
      sender: "bot",
      text: "Olá! Sou o Assistente do MANNS. Como posso te ajudar com suas finanças ou rotina acadêmica hoje?",
      time: "Agora",
    },
    {
      id: "msg-2",
      sender: "bot",
      text: "Pergunte sobre contas, faturas, categorias personalizadas, bolsa dinâmica, recarga do RU, biblioteca ou extrato CSV/PDF.",
      time: "Agora",
    },
  ]);
  const [chatInput, setChatInput] = useState("");

  // Filtro de FAQs reativo
  const filteredFaqs = useMemo(() => {
    return FAQ_DATABASE.filter((item) => {
      const matchesCategory =
        selectedCategory === "todos" || item.category === selectedCategory;

      if (!matchesCategory) return false;
      if (!searchQuery.trim()) return true;

      const query = searchQuery.toLowerCase().trim();
      const inQuestion = item.question.toLowerCase().includes(query);
      const inAnswer = item.answer.toLowerCase().includes(query);
      const inTags = item.tags.some((tag) => tag.toLowerCase().includes(query));

      return inQuestion || inAnswer || inTags;
    });
  }, [searchQuery, selectedCategory]);

  const toggleAccordion = (id: string) => {
    setOpenFaqId(openFaqId === id ? null : id);
  };

  const handleVote = (id: string, vote: "yes" | "no") => {
    setFeedbackVotes((prev) => ({
      ...prev,
      [id]: vote,
    }));
  };

  const handleCopyLink = (id: string) => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(`${window.location.origin}/ajuda#${id}`);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  const handleSendTicket = (e: React.FormEvent) => {
    e.preventDefault();
    const subjectTrimmed = ticketSubject.trim();
    const messageTrimmed = ticketMessage.trim();

    if (!subjectTrimmed || subjectTrimmed.length < 4) {
      setTicketFormError("Informe um assunto com pelo menos 4 caracteres.");
      return;
    }
    if (!messageTrimmed || messageTrimmed.length < 10) {
      setTicketFormError(
        "Descreva sua solicitação com pelo menos 10 caracteres."
      );
      return;
    }

    const nowDate = new Date();
    const protocol = `MNS-${String(nowDate.getHours()).padStart(2, "0")}${String(
      nowDate.getMinutes()
    ).padStart(2, "0")}${String(nowDate.getSeconds()).padStart(2, "0")}-${String(
      tickets.length + 1
    ).padStart(2, "0")}`;

    const newTicket: SupportTicket = {
      id: `ticket-${tickets.length + 1}-${nowDate.getTime()}`,
      protocol,
      subject: subjectTrimmed,
      category: ticketCategory,
      priority: ticketPriority,
      message: messageTrimmed,
      senderName: user?.nome || "Estudante",
      senderEmail: user?.email || "Sem e-mail autenticado",
      createdAt: nowDate.toLocaleString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    const nextTickets = [newTicket, ...tickets];
    setTickets(nextTickets);
    saveTicketsToStorage(ticketsStorageKey, nextTickets);
    setTicketFormError(null);
    setSubmittedTicket(newTicket);
  };

  const handleResetTicketModal = () => {
    setTicketSubject("");
    setTicketMessage("");
    setTicketFormError(null);
    setSubmittedTicket(null);
    setIsTicketModalOpen(false);
  };

  const handleSendChatMessage = (
    e?: React.FormEvent,
    customText?: string
  ) => {
    if (e) e.preventDefault();
    const textToSend = customText || chatInput;
    if (!textToSend.trim()) return;

    const nowTime = new Date().toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
    });
    const userMsgId = `user-${nextMsgIdRef.current}`;
    nextMsgIdRef.current += 1;

    setChatMessages((prev) => [
      ...prev,
      {
        id: userMsgId,
        sender: "user",
        text: textToSend,
        time: nowTime,
      },
    ]);
    if (!customText) setChatInput("");

    setTimeout(() => {
      let botReply =
        "Entendido! Você pode consultar o passo a passo nas perguntas desta Central de Ajuda ou registrar um chamado em 'Abrir Ticket de Suporte'.";
      let botLink: { url: string; label: string } | undefined = undefined;

      const lower = textToSend.toLowerCase();

      if (
        lower.includes("ru") ||
        lower.includes("restaurante") ||
        lower.includes("torta") ||
        lower.includes("refei")
      ) {
        botReply =
          "No Hub Acadêmico você ativa sua carteirinha do RU pela matrícula, faz recargas debitando de uma conta bancária e registra refeições (R$ 3,00) ou tortas (R$ 1,00) com trava automática se faltar saldo.";
        botLink = { url: "/hub-academico", label: "Abrir Hub Acadêmico" };
      } else if (
        lower.includes("livro") ||
        lower.includes("biblioteca") ||
        lower.includes("multa") ||
        lower.includes("renov")
      ) {
        botReply =
          "Você gerencia seus empréstimos, renova por +7 dias, devolve exemplares e registra o pagamento de multas debitando da sua conta diretamente no Hub Acadêmico.";
        botLink = { url: "/hub-academico", label: "Ver Biblioteca no Hub" };
      } else if (
        lower.includes("bolsa") ||
        lower.includes("aux") ||
        lower.includes("estágio") ||
        lower.includes("estagio")
      ) {
        botReply =
          "O card 'Dias para a Bolsa' calcula a contagem regressiva a partir das suas receitas fixas ativas. Clique na contagem para configurar bolsas, ver o cronograma do ano ou registrar um recebimento.";
        botLink = { url: "/hub-academico", label: "Consultar Bolsa no Hub" };
      } else if (
        lower.includes("conta") ||
        lower.includes("cartão") ||
        lower.includes("cartao") ||
        lower.includes("fatura") ||
        lower.includes("pontinhos")
      ) {
        botReply =
          "Na Visão Geral, os 3 pontinhos (...) da conta abrem todo o extrato dela e o botão Configurações (com reconciliação, saldo baixo e privacidade). Nos cartões, você acompanha faturas, parcelas e realiza o pagamento debitando da conta.";
        botLink = { url: "/", label: "Ir para a Visão Geral" };
      } else if (
        lower.includes("categoria") ||
        lower.includes("meta") ||
        lower.includes("orçamento") ||
        lower.includes("orcamento")
      ) {
        botReply =
          "Você pode criar novas categorias na hora pelo chip '+ Nova' nos formulários ou gerenciar todas no botão 'Minhas Categorias' da tela de Planejamento.";
        botLink = { url: "/planejamento", label: "Abrir Planejamento" };
      } else if (
        lower.includes("relat") ||
        lower.includes("pdf") ||
        lower.includes("csv") ||
        lower.includes("extrato")
      ) {
        botReply =
          "Na Central de Relatórios você exporta seu Extrato Bancário Unificado completo em CSV (compatível com Excel) ou gera o demonstrativo pronto para impressão/PDF.";
        botLink = { url: "/relatorios", label: "Ir para Relatórios" };
      } else if (
        lower.includes("invest") ||
        lower.includes("cofrinho") ||
        lower.includes("fii") ||
        lower.includes("ação") ||
        lower.includes("acao")
      ) {
        botReply =
          "No módulo de Investimentos você acompanha Cofrinhos com rendimento CDI, carteira de Ações/FIIs/ETFs com estimativa de proventos e o simulador comparativo frente à poupança.";
        botLink = { url: "/investimentos", label: "Acessar Investimentos" };
      } else if (
        lower.includes("perfil") ||
        lower.includes("tema") ||
        lower.includes("senha") ||
        lower.includes("config")
      ) {
        botReply =
          "Em Configurações você atualiza seus dados cadastrais e acadêmicos, altera entre Tema Escuro e Tema Claro sincronizado com o servidor e encerra sua sessão com segurança.";
        botLink = { url: "/configuracoes", label: "Abrir Configurações" };
      }

      const botMsgId = `bot-${nextMsgIdRef.current}`;
      nextMsgIdRef.current += 1;

      setChatMessages((prev) => [
        ...prev,
        {
          id: botMsgId,
          sender: "bot",
          text: botReply,
          time: nowTime,
          link: botLink,
        },
      ]);
    }, 350);
  };

  return (
    <div className="space-y-8 pb-16">
      {/* 1. HERO SECTION & BUSCA INTELIGENTE */}
      <section className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-gradient-to-b from-[#1A162B] via-[#131024] to-[#0D0B18] p-6 sm:p-10 shadow-2xl">
        <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-[#9D4EDD]/15 blur-3xl pointer-events-none" />
        <div className="absolute -left-20 -bottom-20 h-72 w-72 rounded-full bg-[#00E5FF]/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl mx-auto text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-white/10 bg-white/5 backdrop-blur-md">
            <Sparkles className="w-4 h-4 text-[#D6B2FF]" />
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
              CENTRAL DE AJUDA & CONHECIMENTO MANNS
            </span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight">
            Como podemos te ajudar hoje?
          </h1>

          <p className="text-sm sm:text-base text-zinc-400 max-w-2xl mx-auto leading-relaxed">
            Tire dúvidas reais sobre contas, cartões, categorias personalizadas, planejamento,
            bolsas dinâmicas, RU, biblioteca, investimentos e exportação de extratos.
          </p>

          {/* Campo de Busca em Tempo Real */}
          <div className="pt-4">
            <div className="relative group max-w-2xl mx-auto">
              <div className="absolute inset-y-0 left-0 pl-4.5 flex items-center pointer-events-none text-zinc-500 group-focus-within:text-[#D6B2FF] transition-colors">
                <Search className="w-5 h-5" />
              </div>
              <input
                type="text"
                placeholder="Busque por '3 pontinhos', 'bolsa', 'recarga RU', 'categoria', 'CSV'..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-12 pr-12 py-4 bg-[#0B0914]/90 border border-white/10 group-focus-within:border-[#9D4EDD] focus:ring-4 focus:ring-[#9D4EDD]/20 rounded-2xl text-sm sm:text-base text-white placeholder-zinc-500 transition-all outline-none shadow-inner"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute inset-y-0 right-0 pr-4 flex items-center text-zinc-500 hover:text-white transition-colors cursor-pointer"
                  aria-label="Limpar busca"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>

            {/* Pílulas de Busca Rápida */}
            <div className="flex flex-wrap items-center justify-center gap-2 mt-4 pt-1">
              <span className="text-xs text-zinc-500 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" /> Dúvidas frequentes:
              </span>
              {QUICK_TAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => {
                    setSearchQuery(tag);
                    setSelectedCategory("todos");
                  }}
                  className="px-2.5 py-1 text-xs rounded-lg border border-white/5 bg-[#19152B] text-zinc-400 hover:text-white hover:border-[#D6B2FF]/40 hover:bg-[#1C1832] transition-all cursor-pointer"
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Indicador dos Módulos Disponíveis */}
        <div className="mt-8 pt-6 border-t border-white/5 flex flex-wrap items-center justify-between gap-4 text-xs text-zinc-400 max-w-4xl mx-auto">
          <div className="flex items-center gap-2.5">
            <span className="relative flex h-2.5 w-2.5">
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#10E59B]"></span>
            </span>
            <span className="font-medium text-zinc-300">
              Guia atualizado com todos os módulos do MANNS
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-zinc-500">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#4DE8B3]" /> Contas, Cartões & Categorias
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#FFD166]" /> Hub RU, Biblioteca & Bolsas
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#FF85A1]" /> Extrato Unificado CSV/PDF
            </span>
          </div>
        </div>
      </section>

      {/* 2. CANAIS DE ATENDIMENTO RÁPIDO (CARDS DE DESTAQUE) */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Card 1: Assistente Virtual */}
        <div className="rounded-2xl border border-white/5 bg-[#131024] p-5 hover:border-[#9D4EDD]/40 transition-all group flex flex-col justify-between">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-[#9D4EDD]/15 border border-[#9D4EDD]/30 flex items-center justify-center text-[#D6B2FF]">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-white flex items-center gap-2">
                Assistente MANNS
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#10E59B]/15 text-[#10E59B] border border-[#10E59B]/20">
                  ATIVO
                </span>
              </h3>
              <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                Tire dúvidas rápidas sobre telas, botões e fluxos com atalhos diretos para cada módulo.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsChatModalOpen(true)}
            className="mt-4 w-full py-2.5 px-4 rounded-xl bg-[#19152B] hover:bg-[#9D4EDD] text-zinc-200 hover:text-white text-xs font-semibold transition-all border border-white/5 flex items-center justify-center gap-2 cursor-pointer"
          >
            Iniciar conversa agora <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Card 2: Abrir Chamado Estudantil */}
        <div className="rounded-2xl border border-white/5 bg-[#131024] p-5 hover:border-[#00E5FF]/40 transition-all group flex flex-col justify-between">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-[#00E5FF]/15 border border-[#00E5FF]/30 flex items-center justify-center text-[#00E5FF]">
              <LifeBuoy className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-white">
                Abrir Ticket de Suporte
              </h3>
              <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                Registre uma dúvida ou ocorrência vinculada ao seu perfil com protocolo imediato.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsTicketModalOpen(true)}
            className="mt-4 w-full py-2.5 px-4 rounded-xl bg-[#19152B] hover:bg-[#00E5FF] hover:text-[#0B0914] text-zinc-200 text-xs font-semibold transition-all border border-white/5 flex items-center justify-center gap-2 cursor-pointer"
          >
            Criar novo chamado <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Card 3: Meus Chamados Salvos */}
        <div className="rounded-2xl border border-white/5 bg-[#131024] p-5 hover:border-[#FFD166]/40 transition-all group flex flex-col justify-between">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-[#FFD166]/15 border border-[#FFD166]/30 flex items-center justify-center text-[#FFD166]">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-white flex items-center justify-between gap-2">
                <span>Meus Chamados</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/10 text-zinc-200 tabular-nums">
                  {tickets.length}
                </span>
              </h3>
              <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                Consulte o histórico e os números de protocolo dos chamados registrados na sua conta.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsTicketHistoryOpen(true)}
            className="mt-4 w-full py-2.5 px-4 rounded-xl bg-[#19152B] hover:bg-[#FFD166] hover:text-[#0B0914] text-zinc-200 text-xs font-semibold transition-all border border-white/5 flex items-center justify-center gap-2 cursor-pointer"
          >
            Ver histórico ({tickets.length}) <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* 3. FILTRO POR CATEGORIA TEMÁTICA */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <FileQuestion className="w-5 h-5 text-[#D6B2FF]" /> Navegue por Áreas de Dúvidas
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Selecione o módulo para filtrar a base de respostas do sistema.
            </p>
          </div>
          <span className="text-xs text-zinc-500 font-medium tabular-nums">
            {filteredFaqs.length}{" "}
            {filteredFaqs.length === 1 ? "tópico encontrado" : "tópicos encontrados"}
          </span>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-white/10">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const isSelected = selectedCategory === cat.id;

            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-all border cursor-pointer ${
                  isSelected
                    ? "bg-[#1C1832] text-white border-white/20 shadow-md"
                    : "bg-[#131024] text-zinc-400 border-white/5 hover:border-white/10 hover:text-zinc-200"
                }`}
              >
                <Icon className="w-4 h-4" style={{ color: cat.color }} />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. LISTA DE FAQ (ACORDEÕES REATIVOS) */}
      <section className="space-y-3">
        {filteredFaqs.length === 0 ? (
          <div className="rounded-2xl border border-white/5 bg-[#131024] p-12 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-white/5 mx-auto flex items-center justify-center text-zinc-500">
              <Search className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                Nenhum resultado para &ldquo;{searchQuery}&rdquo;
              </h3>
              <p className="text-xs text-zinc-400 mt-1 max-w-md mx-auto">
                Não encontramos resposta correspondente à sua busca. Tente palavras mais gerais ou registre um chamado.
              </p>
            </div>
            <div className="flex justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCategory("todos");
                }}
                className="px-4 py-2 rounded-xl bg-[#19152B] border border-white/10 text-xs text-zinc-300 hover:text-white transition-colors cursor-pointer"
              >
                Limpar filtros
              </button>
              <button
                type="button"
                onClick={() => setIsTicketModalOpen(true)}
                className="px-4 py-2 rounded-xl bg-[#9D4EDD] hover:bg-[#8338EC] text-xs text-white font-semibold transition-colors cursor-pointer"
              >
                Abrir chamado agora
              </button>
            </div>
          </div>
        ) : (
          filteredFaqs.map((item) => {
            const isOpen = openFaqId === item.id;
            const currentVote = feedbackVotes[item.id];
            const isCopied = copiedId === item.id;

            return (
              <div
                key={item.id}
                id={item.id}
                className={`rounded-2xl border transition-all duration-200 overflow-hidden ${
                  isOpen
                    ? "border-[#9D4EDD]/40 bg-[#151226] shadow-lg shadow-[#9D4EDD]/5"
                    : "border-white/5 bg-[#131024] hover:border-white/10"
                }`}
              >
                {/* Pergunta (Cabeçalho do Acordeão) */}
                <button
                  type="button"
                  onClick={() => toggleAccordion(item.id)}
                  className="w-full p-5 text-left flex items-start justify-between gap-4 cursor-pointer"
                >
                  <div className="space-y-1.5 flex-1">
                    <div className="flex items-center gap-2">
                      <span
                        className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider"
                        style={{
                          backgroundColor: `${item.categoryColor}15`,
                          color: item.categoryColor,
                          border: `1px solid ${item.categoryColor}30`,
                        }}
                      >
                        {item.categoryLabel}
                      </span>
                    </div>
                    <h3 className="text-sm sm:text-base font-semibold text-white leading-snug">
                      {item.question}
                    </h3>
                  </div>

                  <div className="flex items-center gap-2 pt-1 text-zinc-400">
                    <ChevronDown
                      className={`w-5 h-5 transition-transform duration-300 ${
                        isOpen ? "rotate-180 text-[#D6B2FF]" : "text-zinc-500"
                      }`}
                    />
                  </div>
                </button>

                {/* Resposta Expandida */}
                {isOpen && (
                  <div className="px-5 pb-5 pt-1 space-y-4 border-t border-white/5 animate-fadeIn">
                    <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                      {item.answer}
                    </p>

                    <div className="pt-3 border-t border-white/5 flex flex-wrap items-center justify-between gap-4">
                      <Link
                        href={item.routeLink}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D6B2FF] hover:text-white transition-colors group"
                      >
                        <span>{item.routeLabel}</span>
                        <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                      </Link>

                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => handleCopyLink(item.id)}
                          className="flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200 transition-colors px-2 py-1 rounded-lg bg-white/5 hover:bg-white/10 cursor-pointer"
                          title="Copiar link desta dúvida"
                        >
                          {isCopied ? (
                            <>
                              <Check className="w-3 h-3 text-[#10E59B]" />
                              <span className="text-[#10E59B]">Copiado!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Copiar link</span>
                            </>
                          )}
                        </button>

                        <div className="flex items-center gap-1 text-xs text-zinc-400 bg-white/5 rounded-lg px-2 py-1">
                          <span className="text-[11px] text-zinc-500 mr-1">
                            Foi útil?
                          </span>
                          <button
                            type="button"
                            onClick={() => handleVote(item.id, "yes")}
                            className={`p-1 rounded hover:text-white transition-colors cursor-pointer ${
                              currentVote === "yes"
                                ? "text-[#10E59B] bg-[#10E59B]/15"
                                : ""
                            }`}
                            aria-label="Sim, foi útil"
                          >
                            <ThumbsUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleVote(item.id, "no")}
                            className={`p-1 rounded hover:text-white transition-colors cursor-pointer ${
                              currentVote === "no"
                                ? "text-[#FF85A1] bg-[#FF85A1]/15"
                                : ""
                            }`}
                            aria-label="Não foi útil"
                          >
                            <ThumbsDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </section>

      {/* 5. BANNER INFERIOR DE CONTATO & ATALHOS */}
      <section className="rounded-2xl border border-white/5 bg-gradient-to-r from-[#19152B] to-[#131024] p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="space-y-1.5 text-center sm:text-left">
          <h3 className="text-lg font-bold text-white flex items-center justify-center sm:justify-start gap-2">
            <AlertCircle className="w-5 h-5 text-[#D6B2FF]" /> Não encontrou a resposta para o seu caso?
          </h3>
          <p className="text-xs sm:text-sm text-zinc-400 max-w-xl">
            Abra um chamado vinculado ao seu e-mail cadastrado ou consulte o assistente interativo com atalhos diretos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setIsChatModalOpen(true)}
            className="px-4 py-2.5 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 text-xs font-semibold text-white transition-colors flex items-center gap-2 cursor-pointer"
          >
            <MessageSquare className="w-4 h-4 text-[#D6B2FF]" /> Abrir Assistente
          </button>
          <button
            type="button"
            onClick={() => setIsTicketModalOpen(true)}
            className="px-5 py-2.5 rounded-xl bg-[#9D4EDD] hover:bg-[#8338EC] text-xs font-semibold text-white transition-colors flex items-center gap-2 cursor-pointer"
          >
            <LifeBuoy className="w-4 h-4" /> Enviar Novo Ticket
          </button>
        </div>
      </section>

      {/* MODAL 1: ABRIR TICKET / CHAMADO DE SUPORTE (GLASS ELEVADO) */}
      <GlassModal
        isOpen={isTicketModalOpen}
        onClose={handleResetTicketModal}
        icon={
          submittedTicket ? (
            <CheckCircle2 className="w-5 h-5 text-[#10E59B]" />
          ) : (
            <LifeBuoy className="w-5 h-5 text-[#D6B2FF]" />
          )
        }
        title={
          submittedTicket
            ? "Chamado Registrado com Sucesso!"
            : "Abrir Chamado de Suporte"
        }
        subtitle={
          submittedTicket
            ? "Seu protocolo foi salvo no histórico da sua conta."
            : "Preencha os detalhes abaixo. O remetente é preenchido com seu perfil autenticado."
        }
        maxWidthClass="max-w-lg"
        zIndexClass="z-50"
        onSubmit={submittedTicket ? undefined : handleSendTicket}
        footer={
          submittedTicket ? (
            <button
              type="button"
              onClick={handleResetTicketModal}
              className="glass-btn-primary w-full"
            >
              Concluir e Voltar
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={handleResetTicketModal}
                className="glass-btn-secondary"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="glass-btn-primary inline-flex items-center gap-2"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Enviar Chamado</span>
              </button>
            </>
          )
        }
      >
        {submittedTicket ? (
          <div className="text-center py-3 space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[#10E59B]/15 border border-[#10E59B]/30 text-[#10E59B] mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div className="glass-summary max-w-sm mx-auto p-4 rounded-xl space-y-1.5">
              <span className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider block">
                Número de Protocolo
              </span>
              <div className="text-lg font-mono font-bold text-[#D6B2FF] tabular-nums">
                {submittedTicket.protocol}
              </div>
              <span className="text-[11px] text-zinc-300 block">
                Enviado em {submittedTicket.createdAt}
              </span>
              <span className="text-[11px] text-zinc-400 block">
                Remetente: {submittedTicket.senderName} ({submittedTicket.senderEmail})
              </span>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Dados reais do remetente preenchidos automaticamente */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="glass-label">Remetente</label>
                <input
                  type="text"
                  readOnly
                  value={user?.nome || "Estudante"}
                  className="glass-input text-xs opacity-80 cursor-not-allowed"
                />
              </div>
              <div>
                <label className="glass-label">E-mail da Conta</label>
                <input
                  type="email"
                  readOnly
                  value={user?.email || "Não identificado"}
                  className="glass-input text-xs opacity-80 cursor-not-allowed"
                />
              </div>
            </div>

            <div>
              <label className="glass-label">Assunto Resumido</label>
              <input
                type="text"
                placeholder="Ex: Dúvida sobre reconciliação de saldo ou recarga do RU"
                value={ticketSubject}
                onChange={(e) => {
                  setTicketSubject(e.target.value);
                  if (ticketFormError) setTicketFormError(null);
                }}
                required
                className="glass-input text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="glass-label">Módulo Envolvido</label>
                <select
                  value={ticketCategory}
                  onChange={(e) => setTicketCategory(e.target.value)}
                  className="glass-input text-xs cursor-pointer"
                >
                  <option value="Contas & Cartões">Contas & Cartões</option>
                  <option value="Planejamento & Categorias">
                    Planejamento & Categorias
                  </option>
                  <option value="Investimentos">Investimentos & Simulador</option>
                  <option value="Hub Acadêmico">Hub Acadêmico (RU/Livros/Bolsas)</option>
                  <option value="Relatórios">Relatórios & Extrato CSV/PDF</option>
                  <option value="Configurações">Perfil, Tema & Conta</option>
                </select>
              </div>

              <div>
                <label className="glass-label">Prioridade</label>
                <select
                  value={ticketPriority}
                  onChange={(e) =>
                    setTicketPriority(
                      e.target.value as "baixa" | "normal" | "alta"
                    )
                  }
                  className="glass-input text-xs cursor-pointer"
                >
                  <option value="baixa">Baixa (Dúvida simples)</option>
                  <option value="normal">Normal (Operação padrão)</option>
                  <option value="alta">Alta (Bloqueio ou erro)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="glass-label">Descrição Detalhada</label>
              <textarea
                rows={4}
                placeholder="Descreva o que aconteceu, em qual tela estava e qualquer detalhe relevante..."
                value={ticketMessage}
                onChange={(e) => {
                  setTicketMessage(e.target.value);
                  if (ticketFormError) setTicketFormError(null);
                }}
                required
                className="glass-input text-xs resize-none"
              />
            </div>

            {ticketFormError && (
              <p className="text-[11px] text-red-400">{ticketFormError}</p>
            )}
          </div>
        )}
      </GlassModal>

      {/* MODAL 2: HISTÓRICO REAL DE CHAMADOS DO USUÁRIO */}
      <GlassModal
        isOpen={isTicketHistoryOpen}
        onClose={() => setIsTicketHistoryOpen(false)}
        icon={<ClipboardList className="w-5 h-5 text-[#FFD166]" />}
        title="Meus Chamados Registrados"
        subtitle={`Histórico salvo para ${user?.nome || "sua conta"}`}
        maxWidthClass="max-w-lg"
        zIndexClass="z-50"
        footer={
          <>
            <button
              type="button"
              onClick={() => {
                setIsTicketHistoryOpen(false);
                setIsTicketModalOpen(true);
              }}
              className="glass-btn-primary text-xs"
            >
              Novo Chamado
            </button>
            <button
              type="button"
              onClick={() => setIsTicketHistoryOpen(false)}
              className="glass-btn-secondary text-xs"
            >
              Fechar
            </button>
          </>
        }
      >
        {tickets.length === 0 ? (
          <div className="text-center py-8 space-y-2">
            <p className="text-xs text-zinc-400">
              Você ainda não enviou nenhum chamado nesta conta.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.06] max-h-80 overflow-y-auto glass-scroll pr-1">
            {tickets.map((t) => (
              <div
                key={t.id}
                className="py-3 px-2 rounded-lg hover:bg-white/[0.03] space-y-1.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-[#D6B2FF] tabular-nums">
                    {t.protocol}
                  </span>
                  <span className="text-[11px] text-zinc-400 tabular-nums">
                    {t.createdAt}
                  </span>
                </div>
                <h4 className="text-xs font-semibold text-white">{t.subject}</h4>
                <div className="flex flex-wrap items-center gap-2 text-[10px]">
                  <span className="px-2 py-0.5 rounded bg-white/[0.06] text-zinc-300">
                    {t.category}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#FFD166]/15 text-[#FFD166] uppercase font-semibold">
                    Prioridade {t.priority}
                  </span>
                </div>
                <p className="text-[11px] text-zinc-400 leading-relaxed">
                  {t.message}
                </p>
              </div>
            ))}
          </div>
        )}
      </GlassModal>

      {/* MODAL 3: ASSISTENTE INTERATIVO */}
      <GlassModal
        isOpen={isChatModalOpen}
        onClose={() => setIsChatModalOpen(false)}
        icon={
          <div className="relative">
            <Sparkles className="w-4.5 h-4.5 text-[#D6B2FF]" />
            <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#10E59B] ring-2 ring-[#11131c]" />
          </div>
        }
        title="Assistente MANNS"
        subtitle="Atalhos e respostas rápidas dos módulos reais"
        maxWidthClass="max-w-lg"
        zIndexClass="z-50"
        bodyClassName="p-0 flex flex-col h-[410px] max-h-[70vh] space-y-0"
        footer={
          <form
            onSubmit={handleSendChatMessage}
            className="flex items-center gap-2 w-full"
          >
            <input
              type="text"
              placeholder="Digite sua dúvida aqui..."
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              className="glass-input text-xs flex-1"
            />
            <button
              type="submit"
              disabled={!chatInput.trim()}
              className="glass-btn-primary inline-flex items-center justify-center px-3.5 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        }
      >
        <div className="flex-1 p-4 overflow-y-auto space-y-3 glass-scroll">
          {chatMessages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${
                msg.sender === "user" ? "items-end" : "items-start"
              }`}
            >
              <div
                className={`max-w-[85%] rounded-2xl p-3 text-xs leading-relaxed ${
                  msg.sender === "user"
                    ? "bg-[#9D4EDD]/25 border border-[#9D4EDD]/35 text-white rounded-br-none"
                    : "bg-white/[0.04] text-zinc-200 border border-white/[0.08] rounded-bl-none"
                }`}
              >
                {msg.text}

                {msg.link && (
                  <div className="mt-2.5 pt-2 border-t border-white/10">
                    <Link
                      href={msg.link.url}
                      onClick={() => setIsChatModalOpen(false)}
                      className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#00E5FF] hover:underline"
                    >
                      {msg.link.label} <ExternalLink className="w-3 h-3" />
                    </Link>
                  </div>
                )}
              </div>
              <span className="text-[10px] text-zinc-500 mt-1 px-1 tabular-nums">
                {msg.time}
              </span>
            </div>
          ))}
        </div>

        <div className="px-4 py-2 border-t border-white/[0.07] bg-white/[0.02] flex items-center gap-2 overflow-x-auto scrollbar-none shrink-0">
          <span className="text-[10px] text-zinc-500 whitespace-nowrap">
            Sugestões:
          </span>
          <button
            type="button"
            onClick={() =>
              handleSendChatMessage(undefined, "Como funciona o botão de 3 pontinhos nas contas?")
            }
            className="text-[11px] px-2.5 py-1 rounded-full bg-white/[0.04] hover:bg-white/[0.08] text-zinc-300 whitespace-nowrap transition-colors border border-white/[0.08] cursor-pointer"
          >
            Extrato & Ajustes
          </button>
          <button
            type="button"
            onClick={() =>
              handleSendChatMessage(undefined, "Como recarregar o RU?")
            }
            className="text-[11px] px-2.5 py-1 rounded-full bg-white/[0.04] hover:bg-white/[0.08] text-zinc-300 whitespace-nowrap transition-colors border border-white/[0.08] cursor-pointer"
          >
            Recarregar RU
          </button>
          <button
            type="button"
            onClick={() =>
              handleSendChatMessage(undefined, "Como criar uma nova categoria?")
            }
            className="text-[11px] px-2.5 py-1 rounded-full bg-white/[0.04] hover:bg-white/[0.08] text-zinc-300 whitespace-nowrap transition-colors border border-white/[0.08] cursor-pointer"
          >
            Nova categoria
          </button>
          <button
            type="button"
            onClick={() =>
              handleSendChatMessage(undefined, "Como exportar meu extrato em CSV ou PDF?")
            }
            className="text-[11px] px-2.5 py-1 rounded-full bg-white/[0.04] hover:bg-white/[0.08] text-zinc-300 whitespace-nowrap transition-colors border border-white/[0.08] cursor-pointer"
          >
            Extrato CSV/PDF
          </button>
        </div>
      </GlassModal>
    </div>
  );
}
