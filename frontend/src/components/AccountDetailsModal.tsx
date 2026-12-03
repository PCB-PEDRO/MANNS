"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  CreditCard,
  Download,
  Search,
  Settings,
  Trash2,
} from "lucide-react";
import GlassModal from "@/components/GlassModal";
import {
  downloadAccountStatementCsv,
  formatContaTipoLabel,
  type AccountMovementItem,
  type AccountPreferences,
} from "@/lib/accountPrefs";
import {
  bibliotecaApi,
  extractErrorInfo,
  formatCurrency,
  ruApi,
  transacoesApi,
} from "@/lib/services";
import { parseIsoToLocalDateParts } from "@/lib/statement";
import type {
  CartaoCreditoResponse,
  ContaResponse,
  MultaBibliotecaResponse,
  RuResumoResponse,
  TransacaoResponse,
} from "@/types/api";

interface AccountDetailsModalProps {
  account: ContaResponse | null;
  prefs: AccountPreferences;
  linkedCards: CartaoCreditoResponse[];
  refreshTick: number;
  onClose: () => void;
  onOpenSettings: () => void;
  onQuickTransaction: (type: "receita" | "despesa", accountId: string) => void;
  onDataChanged: () => void;
  onNotify: (message: string) => void;
}

type MovementFilterType = "ALL" | "ENTRADA" | "SAIDA";

export default function AccountDetailsModal({
  account,
  prefs,
  linkedCards,
  refreshTick,
  onClose,
  onOpenSettings,
  onQuickTransaction,
  onDataChanged,
  onNotify,
}: AccountDetailsModalProps) {
  const [filterType, setFilterType] = useState<MovementFilterType>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [loadedState, setLoadedState] = useState<{
    key: string;
    transacoes: TransacaoResponse[];
    ruResumo: RuResumoResponse | null;
    multasPagas: MultaBibliotecaResponse[];
  }>({
    key: "",
    transacoes: [],
    ruResumo: null,
    multasPagas: [],
  });
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const requestKey = account ? `${account.id}:${refreshTick}` : "";
  const targetAccountId = account?.id ?? null;
  const onNotifyRef = useRef(onNotify);
  useEffect(() => {
    onNotifyRef.current = onNotify;
  }, [onNotify]);

  useEffect(() => {
    if (!targetAccountId) return;
    let active = true;
    const currentKey = `${targetAccountId}:${refreshTick}`;

    Promise.all([
      transacoesApi.listar({ contaId: targetAccountId }),
      ruApi.resumo().catch(() => null),
      bibliotecaApi.listarMultas("PAGA").catch(() => []),
    ])
      .then(([txList, ruRes, multasList]) => {
        if (!active) return;
        setLoadedState({
          key: currentKey,
          transacoes: txList,
          ruResumo: ruRes,
          multasPagas: multasList,
        });
      })
      .catch((err) => {
        if (!active) return;
        onNotifyRef.current(extractErrorInfo(err).message);
        setLoadedState({
          key: currentKey,
          transacoes: [],
          ruResumo: null,
          multasPagas: [],
        });
      });

    return () => {
      active = false;
    };
  }, [targetAccountId, refreshTick]);

  const isLoading = Boolean(account) && loadedState.key !== requestKey;

  const movements: AccountMovementItem[] = useMemo(() => {
    if (!account || loadedState.key !== requestKey) return [];

    const items: AccountMovementItem[] = [];

    for (const tx of loadedState.transacoes) {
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

    const recargas = loadedState.ruResumo?.recargas ?? [];
    for (const r of recargas) {
      if (r.contaOrigemId !== account.id) continue;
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

    for (const m of loadedState.multasPagas) {
      if (m.contaPagamentoId !== account.id) continue;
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

    return items.sort((a, b) => b.sortTimestamp - a.sortTimestamp);
  }, [account, loadedState, requestKey]);

  const entradasCount = useMemo(
    () => movements.filter((m) => m.tipo === "ENTRADA").length,
    [movements]
  );
  const saidasCount = useMemo(
    () => movements.filter((m) => m.tipo === "SAIDA").length,
    [movements]
  );

  const totalEntradas = useMemo(
    () =>
      movements
        .filter((m) => m.tipo === "ENTRADA")
        .reduce((acc, m) => acc + m.valor, 0),
    [movements]
  );
  const totalSaidas = useMemo(
    () =>
      movements
        .filter((m) => m.tipo === "SAIDA")
        .reduce((acc, m) => acc + m.valor, 0),
    [movements]
  );
  const balancoExtrato = totalEntradas - totalSaidas;

  const filteredMovements = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return movements.filter((m) => {
      if (filterType !== "ALL" && m.tipo !== filterType) return false;
      if (!q) return true;
      return (
        m.descricao.toLowerCase().includes(q) ||
        m.categoriaModulo.toLowerCase().includes(q) ||
        m.dateBr.toLowerCase().includes(q)
      );
    });
  }, [movements, filterType, searchQuery]);

  const handleDeleteMovement = async (item: AccountMovementItem) => {
    if (item.source !== "transacao" || !item.transacaoId) return;
    setDeletingId(item.id);
    try {
      await transacoesApi.excluir(item.transacaoId);
      onNotify("Movimentação removida.");
      onDataChanged();
    } catch (err) {
      onNotify(extractErrorInfo(err).message);
    } finally {
      setDeletingId(null);
    }
  };

  if (!account) return null;

  const initials = account.nomeBanco.slice(0, 2).toUpperCase();
  const cor = account.corHex || "#4DE8B3";
  const isNegative = account.saldoDisponivel < 0;
  const isLowBalance =
    !isNegative &&
    prefs.lowBalanceAlertEnabled &&
    account.saldoDisponivel <= prefs.lowBalanceThreshold;

  return (
    <GlassModal
      isOpen={Boolean(account)}
      onClose={onClose}
      maxWidthClass="max-w-2xl"
      zIndexClass="z-[60]"
      icon={
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 border border-white/10"
          style={{
            backgroundColor: `${cor}20`,
            color: cor,
          }}
        >
          {initials}
        </div>
      }
      title={account.nomeBanco}
      subtitle={
        <div className="flex flex-wrap items-center gap-1.5">
          <span>{formatContaTipoLabel(account.tipo)}</span>
          {prefs.isDefault && (
            <span className="px-1.5 py-0.5 rounded bg-[#4DE8B3]/15 border border-[#4DE8B3]/30 text-[10px] font-semibold text-[#4DE8B3]">
              Conta padrão
            </span>
          )}
          {!prefs.includeInTotal && (
            <span className="px-1.5 py-0.5 rounded bg-white/[0.06] border border-white/10 text-[10px] font-medium text-zinc-300">
              Fora do total
            </span>
          )}
          {prefs.archived && (
            <span className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-[10px] font-semibold text-amber-300">
              Arquivada
            </span>
          )}
        </div>
      }
      headerActions={
        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Configurações da conta"
          title="Configurações da conta"
          className="glass-btn-secondary min-h-[34px] px-3 py-1.5 text-xs flex items-center gap-1.5"
        >
          <Settings size={14} />
          <span className="hidden sm:inline">Configurações</span>
        </button>
      }
      footerLeft={
        <span className="text-[11px] text-zinc-400 tabular-nums">
          Mostrando {filteredMovements.length} de {movements.length} movimentações
        </span>
      }
      footer={
        <button
          type="button"
          onClick={onClose}
          className="glass-btn-secondary min-h-[40px] text-xs"
        >
          Fechar
        </button>
      }
    >
      {/* Resumo Hero da Conta */}
      <div className="glass-summary p-4 rounded-xl space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-[11px] uppercase tracking-wider text-zinc-400 block">
              Saldo Disponível
            </span>
            <div className="flex flex-wrap items-center gap-2 mt-0.5">
              <span
                className={`text-2xl font-bold tracking-tight tabular-nums ${
                  isNegative ? "text-red-400" : "text-white"
                }`}
              >
                {formatCurrency(account.saldoDisponivel)}
              </span>
              {isNegative && (
                <span className="px-2 py-0.5 rounded-md bg-red-500/15 border border-red-500/30 text-[10px] font-semibold text-red-400">
                  Saldo negativo
                </span>
              )}
              {isLowBalance && (
                <span className="px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/30 text-[10px] font-semibold text-amber-300">
                  Abaixo do mínimo
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onQuickTransaction("receita", account.id)}
              className="glass-btn-primary min-h-[36px] px-3 py-1.5 text-xs inline-flex items-center gap-1"
            >
              <ArrowDown size={13} strokeWidth={2.5} />
              <span>Receita</span>
            </button>
            <button
              type="button"
              onClick={() => onQuickTransaction("despesa", account.id)}
              className="glass-btn-secondary min-h-[36px] px-3 py-1.5 text-xs inline-flex items-center gap-1"
            >
              <ArrowUp size={13} strokeWidth={2.5} className="text-[#FF85A1]" />
              <span>Despesa</span>
            </button>
            <button
              type="button"
              onClick={() => {
                downloadAccountStatementCsv(account, filteredMovements);
                onNotify(`Extrato de "${account.nomeBanco}" exportado em CSV.`);
              }}
              title="Exportar movimentações em CSV"
              className="glass-btn-secondary min-h-[36px] px-2.5 py-1.5 text-xs inline-flex items-center gap-1"
            >
              <Download size={13} />
              <span>CSV</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 divide-x divide-white/[0.06] pt-3 border-t border-white/[0.06]">
          <div className="pr-3">
            <span className="text-[10px] text-zinc-400 uppercase tracking-wider block">
              Entradas
            </span>
            <span className="text-sm font-bold text-[#4DE8B3] mt-0.5 block tabular-nums">
              + {formatCurrency(totalEntradas)}
            </span>
          </div>
          <div className="px-3">
            <span className="text-[10px] text-zinc-400 uppercase tracking-wider block">
              Saídas
            </span>
            <span className="text-sm font-bold text-[#FF85A1] mt-0.5 block tabular-nums">
              - {formatCurrency(totalSaidas)}
            </span>
          </div>
          <div className="pl-3">
            <span className="text-[10px] text-zinc-400 uppercase tracking-wider block">
              Balanço ({movements.length})
            </span>
            <span
              className={`text-sm font-bold mt-0.5 block tabular-nums ${
                balancoExtrato < 0 ? "text-red-400" : "text-white"
              }`}
            >
              {balancoExtrato >= 0 ? "+ " : "- "}
              {formatCurrency(Math.abs(balancoExtrato))}
            </span>
          </div>
        </div>

        {(linkedCards.length > 0 || prefs.notes.trim().length > 0) && (
          <div className="pt-2.5 border-t border-white/[0.06] space-y-1.5 text-[11px] text-zinc-300">
            {linkedCards.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <CreditCard size={12} className="text-zinc-400 shrink-0" />
                <span className="text-zinc-400">Débito vinculado:</span>
                {linkedCards.map((card) => (
                  <span
                    key={card.id}
                    className="px-2 py-0.5 rounded-md bg-white/[0.05] border border-white/[0.08] text-zinc-200 font-medium"
                  >
                    {card.nomeCartao}
                  </span>
                ))}
              </div>
            )}
            {prefs.notes.trim().length > 0 && (
              <p className="text-zinc-400 italic leading-relaxed">
                Nota: {prefs.notes}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Filtros e Busca do Extrato */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-1.5">
          {(
            [
              { id: "ALL", label: `Todas (${movements.length})` },
              { id: "ENTRADA", label: `Entradas (${entradasCount})` },
              { id: "SAIDA", label: `Saídas (${saidasCount})` },
            ] as const
          ).map((tab) => {
            const active = filterType === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterType(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  active
                    ? "bg-[#4DE8B3]/15 text-[#4DE8B3] border-[#4DE8B3]/35"
                    : "bg-white/[0.04] text-zinc-400 border-white/[0.08] hover:text-white hover:bg-white/[0.07]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative sm:w-56">
          <Search
            size={14}
            className="text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar movimentação..."
            className="glass-input min-h-[38px] pl-9 pr-3 py-1.5 text-xs"
          />
        </div>
      </div>

      {/* Lista Plana de Movimentações */}
      <div className="divide-y divide-white/[0.06] max-h-[320px] overflow-y-auto glass-scroll pr-1">
        {isLoading ? (
          <div className="space-y-2 py-2">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-12 rounded-lg bg-white/[0.03] animate-pulse"
              />
            ))}
          </div>
        ) : filteredMovements.length === 0 ? (
          <div className="text-center py-8 text-zinc-400 text-xs">
            {movements.length === 0
              ? "Nenhuma movimentação registrada nesta conta ainda."
              : "Nenhuma movimentação corresponde ao filtro selecionado."}
          </div>
        ) : (
          filteredMovements.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-3 py-2.5 px-2.5 rounded-lg hover:bg-white/[0.03] transition-colors group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: item.corHex }}
                />
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-medium text-white truncate">
                    {item.descricao}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[11px] text-zinc-400">
                    <span className="tabular-nums">{item.dateBr}</span>
                    <span>•</span>
                    <span className="px-1.5 py-0.5 rounded bg-white/[0.05] text-zinc-300">
                      {item.categoriaModulo}
                    </span>
                    <span className="text-[10px] uppercase tracking-wider text-zinc-500">
                      {item.status}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span
                  className={`text-xs sm:text-sm font-semibold tabular-nums ${
                    item.tipo === "ENTRADA" ? "text-[#4DE8B3]" : "text-[#FF85A1]"
                  }`}
                >
                  {item.tipo === "ENTRADA" ? "+ " : "- "}
                  {formatCurrency(item.valor)}
                </span>

                {item.source === "transacao" && (
                  <button
                    type="button"
                    disabled={deletingId === item.id}
                    onClick={() => handleDeleteMovement(item)}
                    title="Excluir lançamento"
                    aria-label={`Excluir lançamento ${item.descricao}`}
                    className="min-w-[34px] min-h-[34px] -mr-1 flex items-center justify-center md:opacity-0 md:group-hover:opacity-100 text-zinc-500 hover:text-red-400 rounded-lg transition-all cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </GlassModal>
  );
}
