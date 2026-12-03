"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import {
  Search,
  Bell,
  Zap,
  BarChart3,
  ShieldCheck,
  GraduationCap,
  CreditCard,
  TrendingUp,
  Coins,
  Bookmark,
  Clock,
  ChevronRight,
  X,
  CheckCircle2,
  BookOpen,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import GlassModal from "@/components/GlassModal";
import {
  ARTIGOS_EDUCACAO,
  CATEGORIAS_EDUCACAO,
  type ArtigoEducacao,
  type CategoriaArtigo,
} from "@/data/artigosEducacao";

type TabId = "todos" | "destaques" | "iniciantes" | "lidos" | "salvos";

function readStoredIdList(key: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
}

function saveStoredIdList(key: string, ids: string[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(ids));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

interface QuickStory {
  id: string;
  title: string;
  subtitle: string;
  color: string;
  borderColor: string;
  icon: "zap" | "chart" | "shield" | "cap" | "card" | "trending" | "coins";
  insight: string;
  action: string;
}

export default function EducacaoPage() {
  const { user } = useAuth();
  const userKey = user?.id || "guest";
  const readStorageKey = `manns-educacao-lidos:${userKey}`;
  const savedStorageKey = `manns-educacao-salvos:${userKey}`;

  // 1. Estados de Filtro e Busca
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTab, setSelectedTab] = useState<TabId>("todos");
  const [selectedCategory, setSelectedCategory] = useState<CategoriaArtigo | null>(
    null
  );

  // 2. Estado de Artigos Lidos e Salvos (persistido por usuário no localStorage)
  const [readArticleIds, setReadArticleIds] = useState<string[]>([]);
  const [savedArticleIds, setSavedArticleIds] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      setReadArticleIds(readStoredIdList(readStorageKey));
      setSavedArticleIds(readStoredIdList(savedStorageKey));
    });
    return () => {
      active = false;
    };
  }, [readStorageKey, savedStorageKey]);

  // 3. Notificações
  const [showNotifications, setShowNotifications] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(2);

  // 4. Modais
  const [readingArticle, setReadingArticle] = useState<ArtigoEducacao | null>(null);
  const [activeStory, setActiveStory] = useState<QuickStory | null>(null);
  const [showAllStoriesModal, setShowAllStoriesModal] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  };

  // Alternar Salvo / Favorito
  const toggleSaveArticle = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const isCurrentlySaved = savedArticleIds.includes(id);
    const next = isCurrentlySaved
      ? savedArticleIds.filter((item) => item !== id)
      : [...savedArticleIds, id];
    setSavedArticleIds(next);
    saveStoredIdList(savedStorageKey, next);
    showToast(
      isCurrentlySaved
        ? "Artigo removido dos seus salvos."
        : "Artigo salvo na sua biblioteca de estudos!"
    );
  };

  // Marcar / Desmarcar artigo como lido
  const toggleReadArticle = (id: string) => {
    const alreadyRead = readArticleIds.includes(id);
    const next = alreadyRead
      ? readArticleIds.filter((item) => item !== id)
      : [...readArticleIds, id];
    setReadArticleIds(next);
    saveStoredIdList(readStorageKey, next);
    showToast(
      alreadyRead
        ? "Artigo desmarcado como lido."
        : "Artigo marcado como lido! Progresso salvo."
    );
  };

  // 5. Dados das 7 Dicas Rápidas (Stories / Pílulas)
  const quickStories: QuickStory[] = [
    {
      id: "st-1",
      title: "Comece aqui",
      subtitle: "Seu guia",
      color: "#A8F45D",
      borderColor: "border-[#A8F45D]",
      icon: "zap",
      insight:
        "O primeiro passo para o controle financeiro acadêmico não é cortar tudo, mas saber exatamente para onde cada centavo da bolsa ou estágio está indo.",
      action: "Registre suas despesas fixas da semana no MANNS para mapear seu custo de vida real.",
    },
    {
      id: "st-2",
      title: "Regra 50/30/20",
      subtitle: "Organize",
      color: "#D6B2FF",
      borderColor: "border-[#9D4EDD]",
      icon: "chart",
      insight:
        "Estudos da Harvard Law School adaptados para universitários sugerem: 50% para necessidades (RU, aluguel, transporte), 30% para lazer consciente e 20% para reserva de formatura/futuro.",
      action: "Defina seus limites mensais nas abas de Planejamento do MANNS.",
    },
    {
      id: "st-3",
      title: "Reserva",
      subtitle: "Emergência",
      color: "#4DE8B3",
      borderColor: "border-[#10E59B]",
      icon: "shield",
      insight:
        "Pesquisas comportamentais mostram que estudantes com ao menos R$ 500 de reserva sofrem 62% menos estresse financeiro durante períodos de provas.",
      action: "Guarde R$ 20 por semana em um CDB com liquidez diária.",
    },
    {
      id: "st-4",
      title: "Vida no campus",
      subtitle: "Economize",
      color: "#FFD166",
      borderColor: "border-[#FFB703]",
      icon: "cap",
      insight:
        "Utilizar o Restaurante Universitário (RU) e a cota institucional de impressão reduz os custos cotidianos de um graduando em até 40% ao mês.",
      action: "Acompanhe seus créditos no Hub Acadêmico para evitar almoçar fora sem necessidade.",
    },
    {
      id: "st-5",
      title: "Sem dívidas",
      subtitle: "Crédito",
      color: "#FF85A1",
      borderColor: "border-[#FF5C8A]",
      icon: "card",
      insight:
        "O crédito rotativo possui juros médios superiores a 400% a.a. no Brasil. Pagar o valor integral da fatura é a decisão financeira de maior retorno garantido.",
      action: "Nunca parcele faturas de cartão de crédito se tiver reserva disponível.",
    },
    {
      id: "st-6",
      title: "Invista cedo",
      subtitle: "Futuro",
      color: "#00E5FF",
      borderColor: "border-[#00E5FF]",
      icon: "trending",
      insight:
        "R$ 100 investidos mensalmente aos 20 anos acumulam mais patrimônio aos 50 anos do que R$ 300 investidos a partir dos 35 anos devido ao efeito dos juros compostos.",
      action: "Acesse a aba de Investimentos e simule aportes no Tesouro Selic.",
    },
    {
      id: "st-7",
      title: "Desafio do mês",
      subtitle: "Participe",
      color: "#E9C46A",
      borderColor: "border-[#E9C46A]",
      icon: "coins",
      insight:
        "Desafio 'Zero Delivery por 10 Dias': economize em média R$ 120 preparando lanches na república ou utilizando a copa da universidade.",
      action: "Participe do desafio do mês e transfira a economia para sua meta de viagem.",
    },
  ];

  // Filtragem dos Artigos do Catálogo
  const filteredArticles = useMemo(() => {
    return ARTIGOS_EDUCACAO.filter((article) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = article.titulo.toLowerCase().includes(q);
        const matchSummary = article.resumo.toLowerCase().includes(q);
        const matchTag = article.tag.toLowerCase().includes(q);
        const matchCategory = article.categoriaLabel.toLowerCase().includes(q);
        const matchLevel = article.nivel.toLowerCase().includes(q);
        const matchSections = article.secoes.some(
          (s) =>
            s.titulo.toLowerCase().includes(q) ||
            s.paragrafos.some((p) => p.toLowerCase().includes(q))
        );
        const matchTips = article.dicasPraticas.some((d) =>
          d.toLowerCase().includes(q)
        );
        if (
          !matchTitle &&
          !matchSummary &&
          !matchTag &&
          !matchCategory &&
          !matchLevel &&
          !matchSections &&
          !matchTips
        ) {
          return false;
        }
      }

      if (selectedCategory && article.categoria !== selectedCategory) {
        return false;
      }

      if (selectedTab === "destaques") {
        return article.destaque;
      }
      if (selectedTab === "iniciantes") {
        return article.nivel === "Iniciante";
      }
      if (selectedTab === "lidos") {
        return readArticleIds.includes(article.id);
      }
      if (selectedTab === "salvos") {
        return savedArticleIds.includes(article.id);
      }

      return true;
    });
  }, [searchQuery, selectedCategory, selectedTab, savedArticleIds, readArticleIds]);

  return (
    <div className="max-w-[1240px] mx-auto space-y-8 pb-16 select-none relative">
      {/* TOAST FLUTUANTE */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 bg-[#1A162B] border border-[#A8F45D]/40 text-white px-4 py-3 rounded-xl shadow-2xl shadow-lime-950/60 transition-all animate-bounce">
          <CheckCircle2 size={18} className="text-[#A8F45D]" />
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
            Aprenda no seu ritmo
          </span>
          <h1 className="text-3xl font-bold text-white tracking-tight leading-tight">
            Educação financeira<span className="text-[#A8F45D]">.</span>
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            Conteúdo simples para decisões mais inteligentes.
          </p>
        </div>

        {/* Busca e Notificações (Alinhado à Direita no Mobile) */}
        <div className="flex items-center justify-between md:justify-end gap-3 relative w-full md:w-auto">
          <div className="relative flex-1 md:flex-initial">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar conteúdo..."
              className="bg-[#131024] border border-white/10 rounded-xl pl-9 pr-14 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#A8F45D] transition-colors w-full md:w-64"
            />
            <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-mono text-zinc-400 bg-[#19152B] border border-white/10 px-1.5 py-0.5 rounded">
              ⌘ K
            </span>
          </div>

          {/* Botão de Notificações */}
          <div className="relative ml-auto md:ml-0 shrink-0">
            <button
              type="button"
              onClick={() => {
                setShowNotifications(!showNotifications);
                setUnreadNotifications(0);
              }}
              aria-label="Avisos de Conteúdo"
              className="w-11 h-11 rounded-xl bg-[#131024] border border-white/10 flex items-center justify-center text-zinc-300 hover:text-white hover:border-white/20 transition-all cursor-pointer relative"
            >
              <Bell size={18} />
              {unreadNotifications > 0 && (
                <span className="w-2.5 h-2.5 rounded-full bg-[#A8F45D] absolute top-2.5 right-2.5 ring-2 ring-[#131024]" />
              )}
            </button>

            {/* Popover de Avisos */}
            {showNotifications && (
              <>
                <div
                  className="fixed inset-0 z-40 md:hidden glass-backdrop"
                  onClick={() => setShowNotifications(false)}
                />
                <div className="glass-popover fixed md:absolute left-4 right-4 md:left-auto md:right-0 top-36 md:top-13 md:w-80 rounded-2xl overflow-hidden z-50 animate-fadeIn">
                  <div className="glass-header flex items-center justify-between px-4 py-3">
                    <h3 className="text-xs font-semibold text-white uppercase tracking-wider">
                      Atualizações Acadêmicas
                    </h3>
                    <button
                      type="button"
                      onClick={() => setShowNotifications(false)}
                      className="glass-close-btn w-7 h-7"
                    >
                      <X size={14} />
                    </button>
                  </div>
                  <div className="divide-y divide-white/[0.06] px-2 py-1.5">
                    <div className="px-2.5 py-2.5 rounded-lg hover:bg-white/[0.03] space-y-1 transition-colors">
                      <span className="text-xs font-semibold text-[#A8F45D]">Novo Paper da FEA-USP</span>
                      <p className="text-[11px] text-zinc-300">
                        Estudo empírico sobre microeconomias em repúblicas universitárias adicionado ao feed.
                      </p>
                    </div>
                    <div className="px-2.5 py-2.5 rounded-lg hover:bg-white/[0.03] space-y-1 transition-colors">
                      <span className="text-xs font-semibold text-[#D6B2FF]">Desafio do Mês</span>
                      <p className="text-[11px] text-zinc-300">
                        Meta de Zero Delivery por 10 dias está com 480 alunos inscritos.
                      </p>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* 2. DICAS RÁPIDAS (CARROSSEL DE 7 CÍRCULOS ESTILIZADOS) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-white tracking-tight">Dicas rápidas</h2>
            <p className="text-xs text-zinc-400">
              Um minuto que pode mudar sua relação com dinheiro.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAllStoriesModal(true)}
            className="min-h-[44px] px-2 text-xs font-semibold text-zinc-400 hover:text-white flex items-center gap-1 cursor-pointer transition-colors"
          >
            <span>Ver todas</span>
            <ChevronRight size={14} />
          </button>
        </div>

        {/* Carrossel dos Círculos */}
        <div className="rounded-2xl border border-white/5 bg-[#131024] p-5 shadow-lg overflow-x-auto scrollbar-none">
          <div className="flex items-center justify-between gap-6 min-w-[680px]">
            {quickStories.map((story) => (
              <button
                key={story.id}
                type="button"
                onClick={() => setActiveStory(story)}
                className="flex flex-col items-center text-center group cursor-pointer focus:outline-none transition-transform hover:-translate-y-1 shrink-0"
              >
                {/* Círculo com Borda Iluminada */}
                <div
                  className={`w-14 h-14 rounded-full border-2 flex items-center justify-center transition-all ${story.borderColor} bg-white/[0.03] group-hover:bg-white/[0.08] shadow-lg`}
                  style={{
                    boxShadow: `0 0 12px ${story.color}25`,
                  }}
                >
                  {story.icon === "zap" && <Zap size={22} style={{ color: story.color }} />}
                  {story.icon === "chart" && <BarChart3 size={22} style={{ color: story.color }} />}
                  {story.icon === "shield" && <ShieldCheck size={22} style={{ color: story.color }} />}
                  {story.icon === "cap" && <GraduationCap size={22} style={{ color: story.color }} />}
                  {story.icon === "card" && <CreditCard size={22} style={{ color: story.color }} />}
                  {story.icon === "trending" && <TrendingUp size={22} style={{ color: story.color }} />}
                  {story.icon === "coins" && <Coins size={22} style={{ color: story.color }} />}
                </div>

                {/* Título e Subtítulo */}
                <span className="text-xs font-semibold text-white mt-2 block group-hover:text-[#A8F45D] transition-colors">
                  {story.title}
                </span>
                <span className="text-[10px] text-zinc-500 block">{story.subtitle}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 3. EXPLORE E APRENDA (FEED DE ARTIGOS ACADÊMICOS) */}
      <section className="space-y-4">
        {/* Cabeçalho da Seção com Abas de Filtros */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-[10px] font-semibold tracking-wider text-zinc-500 uppercase block mb-0.5">
              Feito Para Você
            </span>
            <h2 className="text-xl font-bold text-white tracking-tight">Explore e aprenda</h2>
          </div>

          {/* Abas de Navegação */}
          <div className="flex flex-wrap items-center gap-1.5 bg-[#131024] p-1 rounded-xl border border-white/5">
            {(
              [
                { id: "todos", label: "Todos" },
                { id: "destaques", label: "Destaques" },
                { id: "iniciantes", label: "Iniciantes" },
                { id: "lidos", label: `Lidos (${readArticleIds.length})` },
                { id: "salvos", label: `Salvos (${savedArticleIds.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedTab(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  selectedTab === tab.id
                    ? "bg-[#A8F45D] text-[#0B0914] shadow-sm font-bold"
                    : "text-zinc-400 hover:text-white hover:bg-white/5"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Filtro por Categoria */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory(null)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
              selectedCategory === null
                ? "bg-[#A8F45D]/15 text-[#A8F45D] border-[#A8F45D]/40"
                : "bg-[#131024] text-zinc-400 border-white/10 hover:text-white"
            }`}
          >
            Todas as categorias ({ARTIGOS_EDUCACAO.length})
          </button>
          {CATEGORIAS_EDUCACAO.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() =>
                  setSelectedCategory(active ? null : cat.id)
                }
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                  active
                    ? "bg-[#A8F45D]/15 text-[#A8F45D] border-[#A8F45D]/40"
                    : "bg-[#131024] text-zinc-400 border-white/10 hover:text-white"
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* FEED DE ROLAGEM COM OS ARTIGOS */}
        <div className="space-y-5">
          {filteredArticles.length === 0 ? (
            <div className="rounded-2xl border border-white/5 bg-[#131024] p-12 text-center space-y-3">
              <BookOpen size={36} className="mx-auto text-zinc-600" />
              <h3 className="text-base font-bold text-white">Nenhum artigo encontrado</h3>
              <p className="text-xs text-zinc-400 max-w-sm mx-auto">
                Tente ajustar seus termos de busca ou mudar a categoria selecionada.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedTab("todos");
                  setSelectedCategory(null);
                }}
                className="px-4 py-2 bg-[#A8F45D] text-[#0B0914] font-bold text-xs rounded-xl cursor-pointer"
              >
                Limpar Filtros
              </button>
            </div>
          ) : (
            filteredArticles.map((article) => {
              const isSaved = savedArticleIds.includes(article.id);
              const isRead = readArticleIds.includes(article.id);

              return (
                <div
                  key={article.id}
                  onClick={() => setReadingArticle(article)}
                  className="rounded-2xl border border-white/5 bg-[#131024] hover:border-white/10 hover:bg-[#161328] transition-all overflow-hidden shadow-lg cursor-pointer group flex flex-col justify-between"
                >
                  {/* Banner Superior do Artigo */}
                  {article.bannerType === "image" && article.imageUrl ? (
                    <div className="relative w-full h-48 sm:h-56 bg-zinc-900 overflow-hidden">
                      <Image
                        src={article.imageUrl}
                        alt={article.titulo}
                        fill
                        unoptimized
                        sizes="(max-width: 1200px) 100vw, 1200px"
                        className="object-cover group-hover:scale-102 transition-transform duration-500 opacity-80"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#131024] via-transparent to-black/40" />

                      {/* Tag Sobreposta */}
                      <div className="absolute bottom-3 left-4 flex flex-wrap items-center gap-2">
                        <span className="bg-[#19152B]/90 backdrop-blur-md border border-white/10 text-[10px] font-bold tracking-wider text-[#A8F45D] uppercase px-2.5 py-1 rounded-lg">
                          {article.tag}
                        </span>
                        {article.destaque && (
                          <span className="bg-[#A8F45D] text-[#0B0914] text-[10px] font-bold uppercase px-2 py-1 rounded-lg">
                            Destaque
                          </span>
                        )}
                      </div>

                      {/* Botão de Favoritar */}
                      <button
                        type="button"
                        onClick={(e) => toggleSaveArticle(e, article.id)}
                        className={`absolute top-3 right-4 w-9 h-9 rounded-xl flex items-center justify-center backdrop-blur-md border transition-all cursor-pointer ${
                          isSaved
                            ? "bg-[#A8F45D] text-[#0B0914] border-[#A8F45D]"
                            : "bg-[#19152B]/80 text-zinc-300 hover:text-white border-white/10"
                        }`}
                        title={isSaved ? "Salvo nos favoritos" : "Salvar artigo"}
                      >
                        <Bookmark size={16} fill={isSaved ? "currentColor" : "none"} />
                      </button>
                    </div>
                  ) : (
                    /* Banner Estilizado com Gradiente e Ícone */
                    <div
                      className={`relative w-full h-32 sm:h-36 bg-gradient-to-r ${article.bannerColor} p-5 flex items-center justify-between border-b border-white/5`}
                    >
                      <div className="flex items-center gap-4 min-w-0 pr-3">
                        <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center text-white backdrop-blur-md shadow-lg shrink-0">
                          {article.iconType === "shield" && (
                            <ShieldCheck size={24} className="text-[#4DE8B3]" />
                          )}
                          {article.iconType === "chart" && (
                            <BarChart3 size={24} className="text-[#D6B2FF]" />
                          )}
                          {article.iconType === "trending" && (
                            <TrendingUp size={24} className="text-[#10E59B]" />
                          )}
                          {article.iconType === "credit" && (
                            <CreditCard size={24} className="text-[#FF85A1]" />
                          )}
                          {article.iconType === "coins" && (
                            <Coins size={24} className="text-[#00E5FF]" />
                          )}
                          {article.iconType === "campus" && (
                            <GraduationCap size={24} className="text-[#FFD166]" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <span className="text-[10px] font-bold tracking-wider text-zinc-300 uppercase">
                              {article.tag}
                            </span>
                            {article.destaque && (
                              <span className="bg-[#A8F45D]/15 border border-[#A8F45D]/35 text-[#A8F45D] text-[10px] font-bold uppercase px-2 py-0.5 rounded-md">
                                Destaque
                              </span>
                            )}
                          </div>
                          <span className="text-xs text-zinc-400 font-medium block truncate">
                            {article.fonte}
                          </span>
                        </div>
                      </div>

                      {/* Botão de Favoritar */}
                      <button
                        type="button"
                        onClick={(e) => toggleSaveArticle(e, article.id)}
                        className={`w-9 h-9 rounded-xl flex items-center justify-center backdrop-blur-md border transition-all cursor-pointer shrink-0 ${
                          isSaved
                            ? "bg-[#A8F45D] text-[#0B0914] border-[#A8F45D]"
                            : "bg-[#19152B]/80 text-zinc-300 hover:text-white border-white/10"
                        }`}
                        title={isSaved ? "Salvo nos favoritos" : "Salvar artigo"}
                      >
                        <Bookmark size={16} fill={isSaved ? "currentColor" : "none"} />
                      </button>
                    </div>
                  )}

                  {/* Corpo do Card */}
                  <div className="p-5 sm:p-6 space-y-3">
                    <div>
                      <h3 className="text-base sm:text-lg font-bold text-white group-hover:text-[#A8F45D] transition-colors tracking-tight">
                        {article.titulo}
                      </h3>
                      <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                        {article.resumo}
                      </p>
                    </div>

                    {/* Metadados e Rodapé */}
                    <div className="pt-3 border-t border-white/5 flex items-center justify-between gap-3 text-xs text-zinc-400">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="flex items-center gap-1.5 text-zinc-400 font-medium text-[11px]">
                          <Clock size={13} className="text-[#A8F45D]" />
                          Leitura: {article.tempoLeitura}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-white/[0.05] border border-white/10 text-[10px] font-semibold text-zinc-300">
                          {article.nivel}
                        </span>
                        {isRead && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-semibold text-emerald-400">
                            <CheckCircle2 size={11} />
                            Lido
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        aria-label={`Ler artigo ${article.titulo}`}
                        className="w-8 h-8 rounded-full bg-[#19152B] group-hover:bg-[#A8F45D] text-zinc-400 group-hover:text-[#0B0914] border border-white/5 flex items-center justify-center transition-all shrink-0"
                      >
                        <ChevronRight size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* 4. MODAL: LEITOR COMPLETO DO ARTIGO (GLASS ELEVADO) */}
      <GlassModal
        isOpen={!!readingArticle}
        onClose={() => setReadingArticle(null)}
        title={readingArticle?.titulo ?? ""}
        subtitle={
          readingArticle
            ? `${readingArticle.categoriaLabel} • Nível ${readingArticle.nivel} • Leitura de ${readingArticle.tempoLeitura}`
            : undefined
        }
        icon={<BookOpen size={18} className="text-[#A8F45D]" />}
        maxWidthClass="max-w-2xl"
        zIndexClass="z-50"
        bodyClassName="text-xs text-zinc-300 leading-relaxed space-y-5"
        footerLeft={
          readingArticle && (
            <button
              type="button"
              onClick={(e) => toggleSaveArticle(e, readingArticle.id)}
              className="flex items-center gap-2 text-xs font-medium text-zinc-300 hover:text-white cursor-pointer"
            >
              <Bookmark
                size={15}
                fill={savedArticleIds.includes(readingArticle.id) ? "#A8F45D" : "none"}
                className={savedArticleIds.includes(readingArticle.id) ? "text-[#A8F45D]" : ""}
              />
              <span>
                {savedArticleIds.includes(readingArticle.id)
                  ? "Salvo na sua biblioteca"
                  : "Salvar para ler depois"}
              </span>
            </button>
          )
        }
        footer={
          readingArticle && (
            readArticleIds.includes(readingArticle.id) ? (
              <button
                type="button"
                onClick={() => toggleReadArticle(readingArticle.id)}
                className="glass-btn-secondary inline-flex items-center gap-1.5 text-xs"
              >
                <CheckCircle2 size={14} className="text-emerald-400" />
                <span>Lido</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => toggleReadArticle(readingArticle.id)}
                className="glass-btn-primary inline-flex items-center gap-1.5 text-xs"
              >
                <CheckCircle2 size={14} />
                <span>Marcar como lido</span>
              </button>
            )
          )
        }
      >
        {readingArticle && (
          <>
            {/* Resumo Executivo */}
            <div className="glass-summary p-4 rounded-xl space-y-1.5">
              <span className="text-[10px] font-bold text-[#A8F45D] uppercase tracking-wider block">
                {readingArticle.fonte}
              </span>
              <p className="text-[13px] text-zinc-200 leading-relaxed">
                {readingArticle.resumo}
              </p>
            </div>

            {/* Seções Completas do Artigo */}
            <div className="space-y-4">
              {readingArticle.secoes.map((secao, idx) => (
                <article key={idx} className="space-y-2">
                  <h4 className="text-sm font-semibold text-white tracking-tight">
                    {idx + 1}. {secao.titulo}
                  </h4>
                  <div className="space-y-2">
                    {secao.paragrafos.map((paragrafo, pIdx) => (
                      <p
                        key={pIdx}
                        className="text-[13px] text-zinc-200 leading-relaxed"
                      >
                        {paragrafo}
                      </p>
                    ))}
                  </div>
                </article>
              ))}
            </div>

            {/* Dicas Práticas */}
            <div className="space-y-2 pt-2 border-t border-white/[0.08]">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                <CheckCircle2 size={14} className="text-[#10E59B]" />
                Dicas Práticas para Aplicar Hoje
              </h4>
              <div className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
                {readingArticle.dicasPraticas.map((dica, idx) => (
                  <div key={idx} className="py-2.5 px-1 flex items-start gap-2.5">
                    <span className="text-[#10E59B] font-bold shrink-0 mt-0.5">
                      ✔
                    </span>
                    <p className="text-[13px] text-zinc-200 leading-relaxed">
                      {dica}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </GlassModal>

      {/* 5. MODAL: DICA RÁPIDA (STORY POPUP) */}
      <GlassModal
        isOpen={!!activeStory}
        onClose={() => setActiveStory(null)}
        title={activeStory?.title ?? ""}
        subtitle={activeStory?.subtitle}
        icon={
          activeStory ? (
            <Sparkles size={18} style={{ color: activeStory.color }} />
          ) : undefined
        }
        maxWidthClass="max-w-md"
        zIndexClass="z-50"
        footer={
          <button
            type="button"
            onClick={() => setActiveStory(null)}
            className="glass-btn-primary"
          >
            Entendi!
          </button>
        }
      >
        {activeStory && (
          <>
            <div className="glass-summary space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                Insight em 60 segundos
              </span>
              <p className="text-xs text-zinc-200 leading-relaxed">{activeStory.insight}</p>
            </div>

            <div className="space-y-1 pt-1 px-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#A8F45D] block">
                O que você pode fazer hoje
              </span>
              <p className="text-xs text-zinc-300 leading-relaxed">{activeStory.action}</p>
            </div>
          </>
        )}
      </GlassModal>

      {/* 6. MODAL: TODAS AS DICAS RÁPIDAS (TELA COMPLETA) */}
      <GlassModal
        isOpen={showAllStoriesModal}
        onClose={() => setShowAllStoriesModal(false)}
        icon={<Sparkles size={18} className="text-[#A8F45D]" />}
        title="Todas as Dicas Rápidas"
        subtitle="Guia prático de micro-aprendizados financeiros em 60 segundos"
        maxWidthClass="max-w-2xl"
        zIndexClass="z-50"
        footer={
          <button
            type="button"
            onClick={() => setShowAllStoriesModal(false)}
            className="glass-btn-secondary"
          >
            Fechar
          </button>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {quickStories.map((story) => (
            <div
              key={story.id}
              onClick={() => {
                setShowAllStoriesModal(false);
                setActiveStory(story);
              }}
              className="p-3.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.08] hover:border-white/[0.16] transition-all cursor-pointer space-y-2.5 group"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: `${story.color}20` }}
                  >
                    {story.icon === "zap" && <Zap size={18} style={{ color: story.color }} />}
                    {story.icon === "chart" && <BarChart3 size={18} style={{ color: story.color }} />}
                    {story.icon === "shield" && <ShieldCheck size={18} style={{ color: story.color }} />}
                    {story.icon === "cap" && <GraduationCap size={18} style={{ color: story.color }} />}
                    {story.icon === "card" && <CreditCard size={18} style={{ color: story.color }} />}
                    {story.icon === "trending" && <TrendingUp size={18} style={{ color: story.color }} />}
                    {story.icon === "coins" && <Coins size={18} style={{ color: story.color }} />}
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white group-hover:text-[#A8F45D] transition-colors">
                      {story.title}
                    </h4>
                    <span className="text-[10px] text-zinc-400 block">{story.subtitle}</span>
                  </div>
                </div>

                <span className="text-[10px] font-semibold text-zinc-500 group-hover:text-white flex items-center gap-0.5">
                  <span>Ler</span>
                  <ChevronRight size={12} />
                </span>
              </div>

              <p className="text-xs text-zinc-300 leading-relaxed line-clamp-3">
                {story.insight}
              </p>

              <div className="pt-2 border-t border-white/[0.06] flex items-center gap-1.5 text-[11px] text-zinc-400">
                <span className="font-semibold text-[#A8F45D] shrink-0">Ação:</span>
                <span className="truncate">{story.action}</span>
              </div>
            </div>
          ))}
        </div>
      </GlassModal>
    </div>
  );
}
