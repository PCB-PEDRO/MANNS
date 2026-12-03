"use client";

import { useState, type FormEvent } from "react";
import {
  AlertTriangle,
  Archive,
  Bell,
  Download,
  RefreshCw,
  Scale,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import GlassModal from "@/components/GlassModal";
import {
  ACCOUNT_COLOR_OPTIONS,
  formatContaTipoLabel,
  parseBrlNumber,
  type AccountPreferences,
} from "@/lib/accountPrefs";
import {
  contasApi,
  extractErrorInfo,
  formatCurrency,
  todayIsoDate,
  transacoesApi,
} from "@/lib/services";
import type { CategoriaResponse, ContaResponse } from "@/types/api";

interface AccountSettingsModalProps {
  account: ContaResponse | null;
  prefs: AccountPreferences;
  receitaCategories: CategoriaResponse[];
  despesaCategories: CategoriaResponse[];
  onClose: () => void;
  onUpdatePrefs: (
    accountId: string,
    patch: Partial<AccountPreferences>
  ) => void;
  onAccountUpdated: () => void;
  onAccountDeleted: (deletedId: string) => void;
  onExportCsv: () => void;
  onNotify: (message: string) => void;
}

type SettingsTab = "geral" | "saldo" | "regras" | "perigo";
type BalanceMode = "direto" | "reconciliar";

function normalizeAccountType(
  tipo: string
): "CORRENTE" | "POUPANCA" | "UNIVERSITARIA" {
  if (tipo === "POUPANCA" || tipo === "UNIVERSITARIA") return tipo;
  return "CORRENTE";
}

function formatDecimalInput(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return safe.toFixed(2).replace(".", ",");
}

interface AccountSettingsContentProps {
  account: ContaResponse;
  prefs: AccountPreferences;
  receitaCategories: CategoriaResponse[];
  despesaCategories: CategoriaResponse[];
  onClose: () => void;
  onUpdatePrefs: (
    accountId: string,
    patch: Partial<AccountPreferences>
  ) => void;
  onAccountUpdated: () => void;
  onAccountDeleted: (deletedId: string) => void;
  onExportCsv: () => void;
  onNotify: (message: string) => void;
}

function AccountSettingsContent({
  account,
  prefs,
  receitaCategories,
  despesaCategories,
  onClose,
  onUpdatePrefs,
  onAccountUpdated,
  onAccountDeleted,
  onExportCsv,
  onNotify,
}: AccountSettingsContentProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>("geral");
  const [submitting, setSubmitting] = useState(false);

  // Aba Geral
  const [nomeBanco, setNomeBanco] = useState(account.nomeBanco);
  const [tipoConta, setTipoConta] = useState<
    "CORRENTE" | "POUPANCA" | "UNIVERSITARIA"
  >(normalizeAccountType(account.tipo));
  const [corHex, setCorHex] = useState(account.corHex || "#4DE8B3");
  const [notes, setNotes] = useState(prefs.notes);

  // Aba Saldo
  const [balanceMode, setBalanceMode] = useState<BalanceMode>("direto");
  const [directBalanceInput, setDirectBalanceInput] = useState(() =>
    formatDecimalInput(account.saldoDisponivel)
  );
  const [realBalanceInput, setRealBalanceInput] = useState(() =>
    formatDecimalInput(account.saldoDisponivel)
  );
  const [reconcileDesc, setReconcileDesc] = useState("Reconciliação de saldo");
  const [reconcileCategoryId, setReconcileCategoryId] = useState("");

  // Aba Regras & Alertas
  const [thresholdInput, setThresholdInput] = useState(() =>
    formatDecimalInput(prefs.lowBalanceThreshold)
  );

  // Aba Zona de Perigo
  const [confirmDelete, setConfirmDelete] = useState(false);

  const parsedRealBalance = parseBrlNumber(realBalanceInput);
  const reconcileDiff = Number.isFinite(parsedRealBalance)
    ? Number((parsedRealBalance - account.saldoDisponivel).toFixed(2))
    : 0;
  const activeReconcileCategories =
    reconcileDiff >= 0 ? receitaCategories : despesaCategories;
  const effectiveReconcileCatId = activeReconcileCategories.some(
    (c) => c.id === reconcileCategoryId
  )
    ? reconcileCategoryId
    : activeReconcileCategories[0]?.id ?? "";

  const handleInvertDirectSign = () => {
    const parsed = parseBrlNumber(directBalanceInput);
    if (!Number.isFinite(parsed)) {
      onNotify("Informe um valor numérico antes de inverter o sinal.");
      return;
    }
    const inverted = parsed === 0 ? 0 : -parsed;
    setDirectBalanceInput(formatDecimalInput(inverted));
  };

  const handleSaveGeral = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = nomeBanco.trim();
    if (!trimmed || trimmed.length > 50) {
      onNotify("Informe um nome válido para a conta (máx. 50 caracteres).");
      return;
    }

    setSubmitting(true);
    try {
      const updated = await contasApi.atualizar(account.id, {
        nomeBanco: trimmed,
        tipo: tipoConta,
        saldoDisponivel: account.saldoDisponivel,
        corHex,
      });
      onUpdatePrefs(account.id, { notes: notes.trim() });
      onNotify(`Configurações de "${updated.nomeBanco}" salvas!`);
      onAccountUpdated();
      onClose();
    } catch (err) {
      onNotify(extractErrorInfo(err).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleApplySaldo = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (balanceMode === "direto") {
      const parsed = parseBrlNumber(directBalanceInput);
      if (!Number.isFinite(parsed)) {
        onNotify("Informe um saldo numérico válido.");
        return;
      }

      setSubmitting(true);
      try {
        await contasApi.atualizar(account.id, {
          nomeBanco: account.nomeBanco,
          tipo: account.tipo,
          saldoDisponivel: parsed,
          corHex: account.corHex,
        });
        onNotify("Saldo da conta atualizado diretamente.");
        onAccountUpdated();
        onClose();
      } catch (err) {
        onNotify(extractErrorInfo(err).message);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // Modo reconciliar via extrato
    if (!Number.isFinite(parsedRealBalance)) {
      onNotify("Informe o saldo real no banco.");
      return;
    }
    if (Math.abs(reconcileDiff) < 0.01) {
      onNotify("O saldo já está reconciliado com o valor informado.");
      return;
    }
    if (!effectiveReconcileCatId) {
      onNotify("Nenhuma categoria disponível para lançar a reconciliação.");
      return;
    }

    setSubmitting(true);
    try {
      await transacoesApi.criar({
        tipo: reconcileDiff > 0 ? "RECEITA" : "DESPESA",
        contaId: account.id,
        categoriaId: effectiveReconcileCatId,
        valor: Math.abs(reconcileDiff),
        descricao: reconcileDesc.trim() || "Reconciliação de saldo",
        dataTransacao: todayIsoDate(),
        status: "PAGO",
      });
      onNotify("Reconciliação lançada no extrato com sucesso!");
      onAccountUpdated();
      onClose();
    } catch (err) {
      onNotify(extractErrorInfo(err).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleTogglePref = (
    key:
      | "isDefault"
      | "includeInTotal"
      | "hideBalanceOnCard"
      | "lowBalanceAlertEnabled",
    label: string
  ) => {
    const nextVal = !prefs[key];
    onUpdatePrefs(account.id, { [key]: nextVal });
    onNotify(
      `${label}: ${nextVal ? "ativado" : "desativado"} para ${account.nomeBanco}.`
    );
  };

  const handleSaveThreshold = () => {
    const parsed = parseBrlNumber(thresholdInput);
    if (!Number.isFinite(parsed) || parsed < 0) {
      onNotify("Informe um valor mínimo válido (maior ou igual a zero).");
      return;
    }
    onUpdatePrefs(account.id, {
      lowBalanceAlertEnabled: true,
      lowBalanceThreshold: parsed,
    });
    setThresholdInput(formatDecimalInput(parsed));
    onNotify(`Alerta de saldo baixo definido em ${formatCurrency(parsed)}.`);
  };

  const handleToggleArchive = () => {
    const nextArchived = !prefs.archived;
    onUpdatePrefs(account.id, { archived: nextArchived });
    onNotify(
      nextArchived
        ? `Conta "${account.nomeBanco}" arquivada. Você pode restaurá-la em "Ver todas".`
        : `Conta "${account.nomeBanco}" restaurada na tela inicial.`
    );
  };

  const handleDeleteAccount = async () => {
    setSubmitting(true);
    try {
      await contasApi.excluir(account.id);
      onNotify("Conta bancária excluída com sucesso!");
      onAccountDeleted(account.id);
    } catch (err) {
      onNotify(extractErrorInfo(err).message);
      setConfirmDelete(false);
    } finally {
      setSubmitting(false);
    }
  };

  const activeSubmit =
    activeTab === "geral"
      ? handleSaveGeral
      : activeTab === "saldo"
        ? handleApplySaldo
        : undefined;

  return (
    <GlassModal
      isOpen={true}
      onClose={onClose}
      zIndexClass="z-[70]"
      maxWidthClass="max-w-lg"
      icon={
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center border border-white/10"
          style={{
            backgroundColor: `${corHex}20`,
            color: corHex,
          }}
        >
          <SlidersHorizontal size={18} />
        </div>
      }
      title={`Configurações • ${account.nomeBanco}`}
      subtitle={`${formatContaTipoLabel(tipoConta)} • Personalização, saldo e regras`}
      onSubmit={activeSubmit}
      footer={
        activeTab === "geral" || activeTab === "saldo" ? (
          <>
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="glass-btn-secondary min-h-[40px] text-xs disabled:opacity-60"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="glass-btn-primary min-h-[40px] text-xs disabled:opacity-60"
            >
              {submitting
                ? "Processando..."
                : activeTab === "geral"
                  ? "Salvar Alterações"
                  : balanceMode === "direto"
                    ? "Aplicar Ajuste"
                    : "Reconciliar Saldo"}
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={onClose}
            className="glass-btn-secondary min-h-[40px] text-xs"
          >
            Fechar
          </button>
        )
      }
    >
      {/* Abas de Configuração */}
      <div className="grid grid-cols-4 gap-1.5 p-1 rounded-xl bg-white/[0.04] border border-white/[0.07]">
        {(
          [
            { id: "geral", label: "Geral", icon: SlidersHorizontal },
            { id: "saldo", label: "Saldo", icon: Scale },
            { id: "regras", label: "Regras", icon: Bell },
            { id: "perigo", label: "Perigo", icon: AlertTriangle },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[36px] px-2 py-1.5 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                active
                  ? tab.id === "perigo"
                    ? "bg-red-500/20 text-red-300 border border-red-500/35"
                    : "bg-white/[0.12] text-white border border-white/[0.15]"
                  : "text-zinc-400 hover:text-white border border-transparent"
              }`}
            >
              <Icon size={13} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ABA 1: GERAL */}
      {activeTab === "geral" && (
        <div className="glass-summary p-4 rounded-xl space-y-3.5">
          <div>
            <label className="glass-label">Nome / Apelido da Conta</label>
            <input
              type="text"
              required
              maxLength={50}
              value={nomeBanco}
              onChange={(e) => setNomeBanco(e.target.value)}
              placeholder="Ex: Nubank Principal"
              className="glass-input min-h-[42px]"
            />
          </div>

          <div>
            <label className="glass-label">Tipo / Classificação</label>
            <select
              value={tipoConta}
              onChange={(e) =>
                setTipoConta(
                  e.target.value as "CORRENTE" | "POUPANCA" | "UNIVERSITARIA"
                )
              }
              className="glass-input min-h-[42px] cursor-pointer"
            >
              <option value="CORRENTE">Conta corrente</option>
              <option value="POUPANCA">Reserva estudantil</option>
              <option value="UNIVERSITARIA">Conta universitária</option>
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="glass-label mb-0">Cor de Destaque</label>
              <span className="text-[11px] font-mono text-zinc-400 uppercase tabular-nums">
                {corHex}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {ACCOUNT_COLOR_OPTIONS.map((hex) => {
                  const isSelected = corHex.toLowerCase() === hex.toLowerCase();
                  return (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setCorHex(hex)}
                      aria-label={`Selecionar cor ${hex}`}
                      className={`w-7 h-7 rounded-full transition-all cursor-pointer border ${
                        isSelected
                          ? "ring-2 ring-white ring-offset-2 ring-offset-[#13151f] scale-110 border-white/60"
                          : "border-white/20 opacity-80 hover:opacity-100"
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  );
                })}
              </div>
              <div
                className="px-2.5 py-1 rounded-lg text-xs font-bold border border-white/10 shrink-0"
                style={{
                  backgroundColor: `${corHex}20`,
                  color: corHex,
                }}
              >
                {nomeBanco.trim().slice(0, 2).toUpperCase() || "MN"}
              </div>
            </div>
          </div>

          <div>
            <label className="glass-label">Anotações da Conta</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex: Conta da bolsa de estágio ou reserva semestral..."
              className="glass-input text-xs resize-none"
            />
          </div>
        </div>
      )}

      {/* ABA 2: SALDO E RECONCILIAÇÃO */}
      {activeTab === "saldo" && (
        <div className="space-y-3.5">
          <div className="glass-summary p-4 rounded-xl flex items-center justify-between">
            <div>
              <span className="text-[10px] uppercase tracking-wider text-zinc-400 block">
                Saldo Atual Registrado
              </span>
              <span
                className={`text-xl font-bold tabular-nums mt-0.5 block ${
                  account.saldoDisponivel < 0 ? "text-red-400" : "text-white"
                }`}
              >
                {formatCurrency(account.saldoDisponivel)}
              </span>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-lg bg-white/[0.04] border border-white/[0.08]">
              <button
                type="button"
                onClick={() => setBalanceMode("direto")}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                  balanceMode === "direto"
                    ? "bg-[#4DE8B3]/15 text-[#4DE8B3]"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                Ajuste Direto
              </button>
              <button
                type="button"
                onClick={() => setBalanceMode("reconciliar")}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                  balanceMode === "reconciliar"
                    ? "bg-[#4DE8B3]/15 text-[#4DE8B3]"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                Reconciliar
              </button>
            </div>
          </div>

          {balanceMode === "direto" ? (
            <div className="glass-summary p-4 rounded-xl space-y-3">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="glass-label mb-0">
                    Novo Saldo Direto (R$)
                  </label>
                  <button
                    type="button"
                    onClick={handleInvertDirectSign}
                    className="text-[11px] font-semibold text-[#00E5FF] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw size={11} />
                    <span>Inverter sinal (+/-)</span>
                  </button>
                </div>
                <input
                  type="text"
                  inputMode="decimal"
                  required
                  value={directBalanceInput}
                  onChange={(e) => setDirectBalanceInput(e.target.value)}
                  placeholder="0,00"
                  className="glass-input min-h-[42px] tabular-nums"
                />
              </div>
              <p className="text-[11px] text-zinc-400 leading-relaxed">
                Substitui o saldo atual diretamente sem registrar uma transação
                no extrato. Ideal para correções pontuais.
              </p>
            </div>
          ) : (
            <div className="glass-summary p-4 rounded-xl space-y-3">
              <div>
                <label className="glass-label">Saldo Real no Banco (R$)</label>
                <input
                  type="text"
                  inputMode="decimal"
                  required
                  value={realBalanceInput}
                  onChange={(e) => setRealBalanceInput(e.target.value)}
                  placeholder="0,00"
                  className="glass-input min-h-[42px] tabular-nums"
                />
              </div>

              <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.07] flex items-center justify-between text-xs">
                <span className="text-zinc-400">Ajuste calculado no extrato:</span>
                {Math.abs(reconcileDiff) < 0.01 ? (
                  <span className="text-zinc-300 font-semibold">
                    Saldo já conferido
                  </span>
                ) : (
                  <span
                    className={`font-bold tabular-nums ${
                      reconcileDiff > 0 ? "text-[#4DE8B3]" : "text-[#FF85A1]"
                    }`}
                  >
                    {reconcileDiff > 0 ? "+ " : "- "}
                    {formatCurrency(Math.abs(reconcileDiff))} (
                    {reconcileDiff > 0 ? "Receita" : "Despesa"})
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="glass-label">Descrição</label>
                  <input
                    type="text"
                    value={reconcileDesc}
                    onChange={(e) => setReconcileDesc(e.target.value)}
                    placeholder="Reconciliação de saldo"
                    className="glass-input min-h-[40px] text-xs"
                  />
                </div>
                <div>
                  <label className="glass-label">Categoria do Ajuste</label>
                  <select
                    value={effectiveReconcileCatId}
                    onChange={(e) => setReconcileCategoryId(e.target.value)}
                    className="glass-input min-h-[40px] text-xs cursor-pointer"
                  >
                    {activeReconcileCategories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.nome}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <p className="text-[11px] text-zinc-400 leading-relaxed">
                Lança uma transação automática pela diferença para manter seu
                extrato histórico consistente.
              </p>
            </div>
          )}
        </div>
      )}

      {/* ABA 3: REGRAS & ALERTAS */}
      {activeTab === "regras" && (
        <div className="space-y-3.5">
          <div className="glass-summary p-4 rounded-xl divide-y divide-white/[0.06]">
            {[
              {
                key: "isDefault" as const,
                title: "Conta padrão para lançamentos",
                desc: "Pré-seleciona esta conta ao abrir Nova Receita ou Nova Despesa.",
                checked: prefs.isDefault,
              },
              {
                key: "includeInTotal" as const,
                title: "Incluir no saldo total",
                desc: "Contabiliza este saldo na soma consolidada de Minhas Contas.",
                checked: prefs.includeInTotal,
              },
              {
                key: "hideBalanceOnCard" as const,
                title: "Ocultar saldo no card inicial",
                desc: "Substitui o valor por R$ ••••• para maior privacidade na tela inicial.",
                checked: prefs.hideBalanceOnCard,
              },
              {
                key: "lowBalanceAlertEnabled" as const,
                title: "Alerta de saldo baixo",
                desc: "Exibe aviso no card e nos detalhes quando atingir o limite mínimo.",
                checked: prefs.lowBalanceAlertEnabled,
              },
            ].map((item) => (
              <div
                key={item.key}
                className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white">
                    {item.title}
                  </p>
                  <p className="text-[11px] text-zinc-400 mt-0.5">
                    {item.desc}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={item.checked}
                  aria-label={item.title}
                  onClick={() => handleTogglePref(item.key, item.title)}
                  className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
                    item.checked ? "bg-[#34d399]" : "bg-white/15"
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                      item.checked ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>
            ))}
          </div>

          {prefs.lowBalanceAlertEnabled && (
            <div className="glass-summary p-4 rounded-xl space-y-2">
              <label className="glass-label">Valor Mínimo do Alerta (R$)</label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  inputMode="decimal"
                  value={thresholdInput}
                  onChange={(e) => setThresholdInput(e.target.value)}
                  placeholder="100,00"
                  className="glass-input min-h-[40px] text-xs tabular-nums flex-1"
                />
                <button
                  type="button"
                  onClick={handleSaveThreshold}
                  className="glass-btn-primary min-h-[40px] text-xs shrink-0"
                >
                  Salvar limite
                </button>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={onExportCsv}
            className="glass-btn-secondary w-full min-h-[42px] text-xs flex items-center justify-center gap-2"
          >
            <Download size={14} />
            <span>Exportar extrato desta conta (CSV)</span>
          </button>
        </div>
      )}

      {/* ABA 4: ZONA DE PERIGO */}
      {activeTab === "perigo" && (
        <div className="space-y-3.5">
          <div className="glass-summary p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <h4 className="text-xs font-semibold text-white flex items-center gap-1.5">
                <Archive size={14} className="text-amber-300" />
                <span>
                  {prefs.archived ? "Restaurar conta" : "Arquivar conta"}
                </span>
              </h4>
              <p className="text-[11px] text-zinc-400 leading-relaxed">
                {prefs.archived
                  ? "Volta a exibir esta conta no carrossel principal da Visão Geral."
                  : 'Oculta a conta da tela inicial preservando todo o histórico. Pode ser restaurada em "Ver todas".'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleToggleArchive}
              className="glass-btn-secondary min-h-[38px] text-xs shrink-0"
            >
              {prefs.archived ? "Restaurar" : "Arquivar"}
            </button>
          </div>

          <div className="bg-red-500/10 border border-red-500/25 rounded-xl p-4 space-y-3">
            <div className="space-y-1">
              <h4 className="text-xs font-semibold text-red-300 flex items-center gap-1.5">
                <Trash2 size={14} />
                <span>Excluir conta permanentemente</span>
              </h4>
              <p className="text-[11px] text-red-200/85 leading-relaxed">
                Esta ação remove definitivamente a conta. Por integridade
                contábil, a exclusão só é permitida se não houver transações,
                recargas do RU ou multas vinculadas.
              </p>
            </div>

            {!confirmDelete ? (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  disabled={submitting}
                  className="glass-btn-danger min-h-[38px] text-xs inline-flex items-center gap-1.5"
                >
                  <Trash2 size={13} />
                  <span>Excluir conta</span>
                </button>
              </div>
            ) : (
              <div className="pt-2 border-t border-red-500/20 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  disabled={submitting}
                  className="glass-btn-secondary min-h-[36px] px-3 py-1.5 text-xs"
                >
                  Voltar
                </button>
                <button
                  type="button"
                  onClick={handleDeleteAccount}
                  disabled={submitting}
                  className="glass-btn-danger min-h-[36px] px-3 py-1.5 text-xs"
                >
                  {submitting ? "Excluindo..." : "Confirmar Exclusão"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </GlassModal>
  );
}

export default function AccountSettingsModal(props: AccountSettingsModalProps) {
  if (!props.account) return null;
  return (
    <AccountSettingsContent
      key={props.account.id}
      {...props}
      account={props.account}
    />
  );
}
