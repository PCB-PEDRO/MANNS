"use client";

import { useState, type FormEvent } from "react";
import { AlertCircle, Plus, Tag, Trash2 } from "lucide-react";
import GlassModal from "@/components/GlassModal";
import { CATEGORY_PALETTE } from "@/components/CategoryPicker";
import { categoriasApi, extractErrorInfo } from "@/lib/services";
import type { CategoriaResponse } from "@/types/api";

interface CategoryManagerModalProps {
  isOpen: boolean;
  initialOpenCreate?: boolean;
  initialTab?: "DESPESA" | "RECEITA";
  categorias: CategoriaResponse[];
  onClose: () => void;
  onCategoryCreated: (nova: CategoriaResponse) => void;
  onCategoryDeleted: (deletedId: string) => void;
  onNotify: (msg: string) => void;
}

interface CategoryManagerContentProps {
  initialOpenCreate: boolean;
  initialTab: "DESPESA" | "RECEITA";
  categorias: CategoriaResponse[];
  onClose: () => void;
  onCategoryCreated: (nova: CategoriaResponse) => void;
  onCategoryDeleted: (deletedId: string) => void;
  onNotify: (msg: string) => void;
}

function CategoryManagerContent({
  initialOpenCreate,
  initialTab,
  categorias,
  onClose,
  onCategoryCreated,
  onCategoryDeleted,
  onNotify,
}: CategoryManagerContentProps) {
  const [activeTab, setActiveTab] = useState<"DESPESA" | "RECEITA">(initialTab);
  const [showCreateForm, setShowCreateForm] = useState(initialOpenCreate);
  const [createType, setCreateType] = useState<"DESPESA" | "RECEITA">(
    initialTab
  );
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState<string>(CATEGORY_PALETTE[0]);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const despesaCount = categorias.filter((c) => c.tipo === "DESPESA").length;
  const receitaCount = categorias.filter((c) => c.tipo === "RECEITA").length;
  const filtered = categorias.filter((c) => c.tipo === activeTab);

  const padraoCount = filtered.filter((c) => c.padraoSistema).length;
  const customCount = filtered.length - padraoCount;

  const handleOpenCreate = () => {
    setCreateError(null);
    setCreateType(activeTab);
    setShowCreateForm((prev) => !prev);
  };

  const handleCreateSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) {
      setCreateError("Informe o nome da categoria.");
      return;
    }
    if (trimmed.length > 50) {
      setCreateError("O nome deve ter no máximo 50 caracteres.");
      return;
    }

    setSubmitting(true);
    setCreateError(null);
    setActionError(null);
    try {
      const created = await categoriasApi.criar({
        nome: trimmed,
        tipo: createType,
        corHex: newColor,
      });
      onCategoryCreated(created);
      onNotify(`Categoria "${created.nome}" criada com sucesso!`);
      setActiveTab(createType);
      setNewName("");
      setShowCreateForm(false);
    } catch (err) {
      setCreateError(extractErrorInfo(err).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (cat: CategoriaResponse) => {
    if (cat.padraoSistema) return;
    setDeletingId(cat.id);
    setActionError(null);
    try {
      await categoriasApi.excluir(cat.id);
      onCategoryDeleted(cat.id);
      onNotify(`Categoria "${cat.nome}" excluída.`);
    } catch (err) {
      const info = extractErrorInfo(err);
      setActionError(info.message);
      onNotify(info.message);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <GlassModal
      isOpen={true}
      onClose={onClose}
      zIndexClass="z-[65]"
      maxWidthClass="max-w-lg"
      icon={
        <div className="w-9 h-9 rounded-xl bg-white/[0.06] border border-white/[0.09] text-emerald-400 flex items-center justify-center">
          <Tag size={18} />
        </div>
      }
      title="Minhas Categorias"
      subtitle="Organize e personalize suas categorias de despesas e receitas"
      footerLeft={
        <span className="text-[11px] text-zinc-400 tabular-nums">
          {padraoCount} padrão • {customCount} personalizadas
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
      {/* Abas Despesas / Receitas + Botão Nova Categoria */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-white/[0.04] border border-white/[0.08]">
          {(
            [
              { id: "DESPESA", label: `Despesas (${despesaCount})` },
              { id: "RECEITA", label: `Receitas (${receitaCount})` },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setActionError(null);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-[#34d399]/15 text-[#34d399] border border-[#34d399]/35"
                    : "text-zinc-400 hover:text-white border border-transparent"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleOpenCreate}
          className="glass-btn-primary min-h-[38px] text-xs inline-flex items-center gap-1.5"
        >
          <Plus size={14} strokeWidth={2.5} />
          <span>Nova Categoria</span>
        </button>
      </div>

      {/* Formulário de Nova Categoria */}
      {showCreateForm && (
        <form
          onSubmit={handleCreateSubmit}
          className="glass-summary p-3.5 rounded-xl space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <div className="sm:col-span-7">
              <label className="glass-label">Nome da categoria</label>
              <input
                type="text"
                required
                maxLength={50}
                value={newName}
                onChange={(e) => {
                  setNewName(e.target.value);
                  if (createError) setCreateError(null);
                }}
                placeholder="Ex.: Saúde & Farmácia"
                className="glass-input min-h-[40px] text-xs"
              />
            </div>

            <div className="sm:col-span-5">
              <label className="glass-label">Tipo</label>
              <select
                value={createType}
                onChange={(e) =>
                  setCreateType(e.target.value as "DESPESA" | "RECEITA")
                }
                className="glass-input min-h-[40px] text-xs cursor-pointer"
              >
                <option value="DESPESA">Despesa</option>
                <option value="RECEITA">Receita</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {CATEGORY_PALETTE.map((hex) => {
                const isSelected =
                  newColor.toLowerCase() === hex.toLowerCase();
                return (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setNewColor(hex)}
                    aria-label={`Cor ${hex}`}
                    className={`w-6 h-6 rounded-full transition-transform cursor-pointer border ${
                      isSelected
                        ? "ring-2 ring-white ring-offset-2 ring-offset-[#11131c] scale-110 border-white/70"
                        : "border-white/20 opacity-80 hover:opacity-100"
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                );
              })}
            </div>

            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  setShowCreateForm(false);
                  setCreateError(null);
                }}
                className="glass-btn-secondary px-3 py-1.5 text-xs"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="glass-btn-primary px-3 py-1.5 text-xs"
              >
                {submitting ? "Criando..." : "Criar Categoria"}
              </button>
            </div>
          </div>

          {createError && (
            <p className="text-[11px] text-red-400 leading-snug">
              {createError}
            </p>
          )}
        </form>
      )}

      {/* Erro ao excluir (ex.: 422 categoria com vínculos) */}
      {actionError && (
        <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 flex items-start gap-2 text-xs text-red-300">
          <AlertCircle size={15} className="shrink-0 mt-0.5 text-red-400" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Lista de Categorias */}
      <div className="divide-y divide-white/[0.06] max-h-72 overflow-y-auto glass-scroll pr-1">
        {filtered.length === 0 ? (
          <div className="text-center py-8 text-zinc-400 text-xs">
            Nenhuma categoria de {activeTab === "DESPESA" ? "despesa" : "receita"} encontrada.
          </div>
        ) : (
          filtered.map((cat) => (
            <div
              key={cat.id}
              className="flex items-center justify-between gap-3 py-2.5 px-2.5 rounded-lg hover:bg-white/[0.03] transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: cat.corHex || "#10B981" }}
                />
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-medium text-white truncate">
                    {cat.nome}
                  </p>
                  <span className="text-[10px] text-zinc-400 uppercase tracking-wider">
                    {cat.tipo === "DESPESA" ? "Despesa" : "Receita"}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {cat.padraoSistema ? (
                  <span className="px-2 py-0.5 rounded-md bg-white/[0.06] border border-white/10 text-[10px] font-semibold text-zinc-400">
                    Padrão
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={deletingId === cat.id}
                    onClick={() => void handleDelete(cat)}
                    title={`Excluir categoria ${cat.nome}`}
                    aria-label={`Excluir categoria ${cat.nome}`}
                    className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer disabled:opacity-50"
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

export default function CategoryManagerModal(
  props: CategoryManagerModalProps
) {
  if (!props.isOpen) return null;
  const key = `${props.initialOpenCreate ? "create" : "list"}-${props.initialTab ?? "DESPESA"}`;
  return (
    <CategoryManagerContent
      key={key}
      initialOpenCreate={Boolean(props.initialOpenCreate)}
      initialTab={props.initialTab ?? "DESPESA"}
      categorias={props.categorias}
      onClose={props.onClose}
      onCategoryCreated={props.onCategoryCreated}
      onCategoryDeleted={props.onCategoryDeleted}
      onNotify={props.onNotify}
    />
  );
}
