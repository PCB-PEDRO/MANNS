import { formatSignedBrAmount } from "@/lib/statement";
import type { ContaResponse } from "@/types/api";

export const ACCOUNT_COLOR_OPTIONS = [
  "#4DE8B3",
  "#9D4EDD",
  "#00E5FF",
  "#FFD166",
  "#FF85A1",
  "#A8F45D",
  "#3B82F6",
  "#F97316",
] as const;

export interface AccountPreferences {
  notes: string;
  isDefault: boolean;
  includeInTotal: boolean;
  lowBalanceAlertEnabled: boolean;
  lowBalanceThreshold: number;
  hideBalanceOnCard: boolean;
  archived: boolean;
}

export const DEFAULT_ACCOUNT_PREFS: AccountPreferences = {
  notes: "",
  isDefault: false,
  includeInTotal: true,
  lowBalanceAlertEnabled: false,
  lowBalanceThreshold: 100,
  hideBalanceOnCard: false,
  archived: false,
};

export interface AccountMovementItem {
  id: string;
  source: "transacao" | "ru" | "biblioteca";
  transacaoId?: string;
  dateIso: string;
  dateBr: string;
  sortTimestamp: number;
  tipo: "ENTRADA" | "SAIDA";
  descricao: string;
  categoriaModulo: string;
  corHex: string;
  status: string;
  valor: number;
  valorAssinado: number;
}

const STORAGE_KEY = "manns-account-prefs-v1";

export function parseBrlNumber(raw: string): number {
  const cleaned = raw.replace(/\s+/g, "").replace(/^R\$/i, "");
  if (!cleaned) return Number.NaN;
  const normalized = cleaned.includes(",")
    ? cleaned.replace(/\./g, "").replace(",", ".")
    : cleaned;
  return Number(normalized);
}

export function formatContaTipoLabel(tipo: string): string {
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

export function getAccountPrefs(
  map: Record<string, AccountPreferences>,
  accountId: string
): AccountPreferences {
  const existing = map[accountId];
  if (!existing) return { ...DEFAULT_ACCOUNT_PREFS };
  return {
    ...DEFAULT_ACCOUNT_PREFS,
    ...existing,
  };
}

export function loadAccountPrefsMap(): Record<string, AccountPreferences> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }
    const result: Record<string, AccountPreferences> = {};
    for (const [id, value] of Object.entries(
      parsed as Record<string, Partial<AccountPreferences>>
    )) {
      if (value && typeof value === "object") {
        result[id] = {
          ...DEFAULT_ACCOUNT_PREFS,
          ...value,
          lowBalanceThreshold: Number.isFinite(Number(value.lowBalanceThreshold))
            ? Number(value.lowBalanceThreshold)
            : DEFAULT_ACCOUNT_PREFS.lowBalanceThreshold,
        };
      }
    }
    return result;
  } catch {
    return {};
  }
}

export function saveAccountPrefsMap(
  map: Record<string, AccountPreferences>
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function updateAccountPrefsInMap(
  map: Record<string, AccountPreferences>,
  accountId: string,
  patch: Partial<AccountPreferences>
): Record<string, AccountPreferences> {
  const next: Record<string, AccountPreferences> = {};
  for (const id of Object.keys(map)) {
    next[id] =
      patch.isDefault === true && id !== accountId
        ? { ...getAccountPrefs(map, id), isDefault: false }
        : { ...getAccountPrefs(map, id) };
  }
  next[accountId] = {
    ...getAccountPrefs(next, accountId),
    ...patch,
  };
  return next;
}

export function removeAccountPrefsFromMap(
  map: Record<string, AccountPreferences>,
  accountId: string
): Record<string, AccountPreferences> {
  const next = { ...map };
  delete next[accountId];
  return next;
}

function escapeCsvCell(value: string): string {
  const sanitized = value.replace(/\r?\n/g, " ").trim();
  if (sanitized.includes(";") || sanitized.includes('"')) {
    return `"${sanitized.replace(/"/g, '""')}"`;
  }
  return sanitized;
}

export function downloadAccountStatementCsv(
  conta: ContaResponse,
  movements: AccountMovementItem[]
): void {
  if (typeof window === "undefined") return;

  const header = [
    "Data",
    "Tipo",
    "Descrição",
    "Categoria / Módulo",
    "Status",
    "Valor (R$)",
  ];

  const rows = movements.map((item) => [
    escapeCsvCell(item.dateBr),
    escapeCsvCell(item.tipo === "ENTRADA" ? "Entrada" : "Saída"),
    escapeCsvCell(item.descricao),
    escapeCsvCell(item.categoriaModulo),
    escapeCsvCell(item.status),
    escapeCsvCell(formatSignedBrAmount(item.valorAssinado)),
  ]);

  const csvContent =
    "\uFEFF" + [header.join(";"), ...rows.map((r) => r.join(";"))].join("\r\n");

  const slug = conta.nomeBanco
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `extrato-conta-${slug || "manns"}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
