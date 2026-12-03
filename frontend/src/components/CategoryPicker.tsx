"use client";

import { useState, type KeyboardEvent } from "react";
import { Plus } from "lucide-react";
import { categoriasApi, extractErrorInfo } from "@/lib/services";
import type { CategoriaResponse } from "@/types/api";

export const CATEGORY_PALETTE = [
  "#10B981",
  "#3B82F6",
  "#8B5CF6",
  "#F59E0B",
  "#EF4444",
  "#EC4899",
  "#06B6D4",
  "#6366F1",
] as const;

export interface CategoryPickerProps {
  categorias: CategoriaResponse[];
  tipo: "DESPESA" | "RECEITA";
  value: string;
  onChange: (id: string) => void;
  onCategoryCreated: (novaCategoria: CategoriaResponse) => void;
  disabled?: boolean;
}

export default function CategoryPicker({
  categorias,
  tipo,
  value,
  onChange,
  onCategoryCreated,
  disabled = false,
}: CategoryPickerProps) {
  const [isCreating, setIsCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [selectedColor, setSelectedColor] = useState<string>(
    CATEGORY_PALETTE[0]
  );
  const [creating, setCreating] = useState(false);
  const [inlineError, setInlineError] = useState<string | null>(null);

  const filteredCategorias = categorias.filter((c) => c.tipo === tipo);

  const handleCloseInline = () => {
    setIsCreating(false);
    setNewName("");
    setInlineError(null);
  };

  const handleCreate = async () => {
    const trimmed = newName.trim();
    if (!trimmed) {
      setInlineError("Informe o nome da categoria.");
      return;
    }
    if (trimmed.length > 50) {
      setInlineError("O nome deve ter no máximo 50 caracteres.");
      return;
    }

    setCreating(true);
    setInlineError(null);
    try {
      const created = await categoriasApi.criar({
        nome: trimmed,
        tipo,
        corHex: selectedColor,
      });
      onCategoryCreated(created);
      onChange(created.id);
      handleCloseInline();
    } catch (err) {
      setInlineError(extractErrorInfo(err).message);
    } finally {
      setCreating(false);
    }
  };

  const handleNameKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      void handleCreate();
    } else if (e.key === "Escape") {
      e.preventDefault();
      handleCloseInline();
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto glass-scroll py-0.5">
        {filteredCategorias.map((cat) => {
          const isSelected = cat.id === value;
          return (
            <button
              key={cat.id}
              type="button"
              disabled={disabled}
              onClick={() => onChange(cat.id)}
              aria-pressed={isSelected}
              className={`rounded-full px-3 py-1.5 text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                isSelected ? "category-pill-selected" : "category-pill"
              }`}
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: cat.corHex || "#10B981" }}
              />
              <span>{cat.nome}</span>
            </button>
          );
        })}

        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            setInlineError(null);
            setIsCreating((prev) => !prev);
          }}
          className="category-pill-add rounded-full px-3 py-1.5 text-xs inline-flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Plus size={12} />
          <span>Nova</span>
        </button>
      </div>

      {isCreating && (
        <div className="glass-summary rounded-xl p-3 space-y-2.5 mt-2">
          <div>
            <label className="glass-label">Nome da categoria</label>
            <input
              type="text"
              maxLength={50}
              value={newName}
              onChange={(e) => {
                setNewName(e.target.value);
                if (inlineError) setInlineError(null);
              }}
              onKeyDown={handleNameKeyDown}
              placeholder={
                tipo === "DESPESA"
                  ? "Ex.: Saúde, Papelaria..."
                  : "Ex.: Freela, Monitoria..."
              }
              className="glass-input min-h-[38px] text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {CATEGORY_PALETTE.map((hex) => {
                const isSelected =
                  selectedColor.toLowerCase() === hex.toLowerCase();
                return (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setSelectedColor(hex)}
                    aria-label={`Selecionar cor ${hex}`}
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
                disabled={creating}
                onClick={handleCloseInline}
                className="glass-btn-secondary px-3 py-1.5 text-xs"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={creating}
                onClick={() => void handleCreate()}
                className="glass-btn-primary px-3 py-1.5 text-xs"
              >
                {creating ? "Criando..." : "Criar"}
              </button>
            </div>
          </div>

          {inlineError && (
            <p className="text-[11px] text-red-400 leading-snug">
              {inlineError}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
