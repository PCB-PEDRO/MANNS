import type {
  ContaResponse,
  MultaBibliotecaResponse,
  RuResumoResponse,
  TransacaoResponse,
  UsuarioResponse,
} from "@/types/api";

export type StatementPeriodMode = "all" | "month";

export interface StatementEntry {
  id: string;
  dateIso: string;
  sortTimestamp: number;
  dateBr: string;
  tipo: "Entrada" | "Saída";
  origemMeio: string;
  categoriaModulo: string;
  descricao: string;
  status: string;
  valorAssinado: number;
  valorAbsoluto: number;
}

export interface StatementSummary {
  entries: StatementEntry[];
  totalEntradas: number;
  totalSaidas: number;
  balancoPeriodo: number;
  saldoTotalContas: number;
  contas: ContaResponse[];
}

export interface BuildUnifiedStatementParams {
  transacoes: TransacaoResponse[];
  ruResumo: RuResumoResponse | null;
  multasPagas: MultaBibliotecaResponse[];
  contas: ContaResponse[];
  periodMode: StatementPeriodMode;
  mes: number;
  ano: number;
}

interface ParsedDateParts {
  dateIso: string;
  dateBr: string;
  mes: number;
  ano: number;
  timestamp: number;
}

export function parseIsoToLocalDateParts(
  iso: string | null | undefined
): ParsedDateParts {
  if (!iso) {
    const fallback = new Date();
    const y = fallback.getFullYear();
    const m = fallback.getMonth() + 1;
    const d = fallback.getDate();
    return {
      dateIso: `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
      dateBr: `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}/${y}`,
      mes: m,
      ano: y,
      timestamp: fallback.getTime(),
    };
  }

  // Trata datas puras YYYY-MM-DD sem deslocamento de fuso horário
  const pureDateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (pureDateMatch) {
    const ano = Number(pureDateMatch[1]);
    const mes = Number(pureDateMatch[2]);
    const dia = Number(pureDateMatch[3]);
    const localDate = new Date(ano, mes - 1, dia, 12, 0, 0);
    return {
      dateIso: `${pureDateMatch[1]}-${pureDateMatch[2]}-${pureDateMatch[3]}`,
      dateBr: `${pureDateMatch[3]}/${pureDateMatch[2]}/${pureDateMatch[1]}`,
      mes,
      ano,
      timestamp: localDate.getTime(),
    };
  }

  const parsed = new Date(iso);
  if (!Number.isNaN(parsed.getTime())) {
    const ano = parsed.getFullYear();
    const mes = parsed.getMonth() + 1;
    const dia = parsed.getDate();
    const mesPad = String(mes).padStart(2, "0");
    const diaPad = String(dia).padStart(2, "0");
    return {
      dateIso: `${ano}-${mesPad}-${diaPad}`,
      dateBr: `${diaPad}/${mesPad}/${ano}`,
      mes,
      ano,
      timestamp: parsed.getTime(),
    };
  }

  const datePart = iso.slice(0, 10);
  const parts = datePart.split("-");
  if (parts.length === 3) {
    return {
      dateIso: datePart,
      dateBr: `${parts[2]}/${parts[1]}/${parts[0]}`,
      mes: Number(parts[1]) || 1,
      ano: Number(parts[0]) || new Date().getFullYear(),
      timestamp: 0,
    };
  }

  return {
    dateIso: iso,
    dateBr: iso,
    mes: new Date().getMonth() + 1,
    ano: new Date().getFullYear(),
    timestamp: 0,
  };
}

export function formatSignedBrAmount(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  const sign = safe >= 0 ? "+" : "-";
  const formatted = Math.abs(safe).toFixed(2).replace(".", ",");
  return `${sign}${formatted}`;
}

export function formatRuItemLabel(tipoItem: string): string {
  const normalized = (tipoItem || "").trim().toUpperCase();
  if (normalized === "REFEICAO") return "Refeição";
  if (normalized === "TORTA") return "Torta";
  return tipoItem || "Consumo";
}

export function buildUnifiedStatement({
  transacoes,
  ruResumo,
  multasPagas,
  contas,
  periodMode,
  mes,
  ano,
}: BuildUnifiedStatementParams): StatementSummary {
  const entries: StatementEntry[] = [];

  const matchesSelectedPeriod = (parts: ParsedDateParts) =>
    periodMode === "all" || (parts.mes === mes && parts.ano === ano);

  // 1. Transações financeiras (contas e cartões)
  transacoes.forEach((tx) => {
    const parts = parseIsoToLocalDateParts(tx.dataTransacao);
    const createdTs = tx.criadoEm ? new Date(tx.criadoEm).getTime() : NaN;
    const sortTimestamp = Number.isFinite(createdTs) ? createdTs : parts.timestamp;

    const isEntrada = tx.tipo === "RECEITA";
    const valorAbsoluto = Math.abs(Number(tx.valor) || 0);
    const valorAssinado = isEntrada ? valorAbsoluto : -valorAbsoluto;

    const origemMeio = tx.contaNomeBanco
      ? `Conta ${tx.contaNomeBanco}`
      : tx.cartaoNome
        ? `Cartão ${tx.cartaoNome}`
        : "Não informado";

    const parcelaSufixo =
      tx.numeroParcela && tx.totalParcelas && tx.totalParcelas > 1
        ? `${tx.numeroParcela}/${tx.totalParcelas}`
        : null;

    const descricaoBase = (tx.descricao || tx.categoriaNome || "Movimentação").trim();
    const descricao =
      parcelaSufixo && !descricaoBase.includes(parcelaSufixo)
        ? `${descricaoBase} (${parcelaSufixo})`
        : descricaoBase;

    entries.push({
      id: `tx-${tx.id}`,
      dateIso: parts.dateIso,
      sortTimestamp,
      dateBr: parts.dateBr,
      tipo: isEntrada ? "Entrada" : "Saída",
      origemMeio,
      categoriaModulo: tx.categoriaNome || "Geral",
      descricao,
      status: tx.status || "PAGO",
      valorAssinado,
      valorAbsoluto,
    });
  });

  // 2. Recargas do RU (saída da conta bancária para a Carteirinha do RU)
  (ruResumo?.recargas ?? []).forEach((recarga) => {
    const parts = parseIsoToLocalDateParts(recarga.dataRecarga);
    if (!matchesSelectedPeriod(parts)) return;

    const valorAbsoluto = Math.abs(Number(recarga.valor) || 0);
    const origemMeio = recarga.contaOrigemNome
      ? `Conta ${recarga.contaOrigemNome} -> Carteirinha do RU`
      : "Conta Bancária -> Carteirinha do RU";
    const descricao = recarga.contaOrigemNome
      ? `Recarga Carteirinha do RU (via ${recarga.contaOrigemNome})`
      : "Recarga Carteirinha do RU";

    entries.push({
      id: `ru-rec-${recarga.id}`,
      dateIso: parts.dateIso,
      sortTimestamp: parts.timestamp,
      dateBr: parts.dateBr,
      tipo: "Saída",
      origemMeio,
      categoriaModulo: "Restaurante Universitário (RU)",
      descricao,
      status: "PAGO",
      valorAssinado: -valorAbsoluto,
      valorAbsoluto,
    });
  });

  // 3. Consumos do RU (saída na Carteirinha do RU)
  (ruResumo?.consumos ?? []).forEach((consumo) => {
    const parts = parseIsoToLocalDateParts(consumo.dataConsumo);
    if (!matchesSelectedPeriod(parts)) return;

    const valorAbsoluto = Math.abs(Number(consumo.valor) || 0);
    const itemLabel = formatRuItemLabel(consumo.tipoItem);

    entries.push({
      id: `ru-cons-${consumo.id}`,
      dateIso: parts.dateIso,
      sortTimestamp: parts.timestamp,
      dateBr: parts.dateBr,
      tipo: "Saída",
      origemMeio: "Carteirinha do RU",
      categoriaModulo: "Restaurante Universitário (RU)",
      descricao: `Consumo RU — ${itemLabel}`,
      status: "PAGO",
      valorAssinado: -valorAbsoluto,
      valorAbsoluto,
    });
  });

  // 4. Multas pagas da Biblioteca (saída da conta bancária de pagamento)
  multasPagas
    .filter((m) => m.status === "PAGA")
    .forEach((multa) => {
      const parts = parseIsoToLocalDateParts(multa.dataPagamento);
      if (!matchesSelectedPeriod(parts)) return;

      const valorAbsoluto = Math.abs(Number(multa.valor) || 0);
      const origemMeio = multa.contaPagamentoNome
        ? `Conta ${multa.contaPagamentoNome}`
        : "Conta Bancária";
      const motivo = multa.justificativa?.trim();
      const descricao = multa.livroTitulo
        ? motivo
          ? `Multa Biblioteca — ${multa.livroTitulo} (${motivo})`
          : `Multa Biblioteca — ${multa.livroTitulo}`
        : motivo
          ? `Multa Biblioteca — ${motivo}`
          : "Pagamento de Multa da Biblioteca";

      entries.push({
        id: `bib-multa-${multa.id}`,
        dateIso: parts.dateIso,
        sortTimestamp: parts.timestamp,
        dateBr: parts.dateBr,
        tipo: "Saída",
        origemMeio,
        categoriaModulo: "Biblioteca",
        descricao,
        status: multa.status || "PAGA",
        valorAssinado: -valorAbsoluto,
        valorAbsoluto,
      });
    });

  entries.sort((a, b) => {
    const byDate = b.dateIso.localeCompare(a.dateIso);
    if (byDate !== 0) return byDate;
    return b.sortTimestamp - a.sortTimestamp;
  });

  let totalEntradas = 0;
  let totalSaidas = 0;
  entries.forEach((entry) => {
    if (entry.tipo === "Entrada") {
      totalEntradas += entry.valorAbsoluto;
    } else {
      totalSaidas += entry.valorAbsoluto;
    }
  });

  const saldoTotalContas = contas.reduce(
    (acc, conta) => acc + (Number(conta.saldoDisponivel) || 0),
    0
  );

  return {
    entries,
    totalEntradas,
    totalSaidas,
    balancoPeriodo: totalEntradas - totalSaidas,
    saldoTotalContas,
    contas,
  };
}

function escapeCsvCell(raw: string): string {
  const sanitized = String(raw ?? "").replace(/\r?\n/g, " ");
  if (sanitized.includes(";") || sanitized.includes('"')) {
    return `"${sanitized.replace(/"/g, '""')}"`;
  }
  return sanitized;
}

export function generateStatementCsv({
  summary,
  user,
  periodLabel,
  emittedAtLabel,
}: {
  summary: StatementSummary;
  user: UsuarioResponse | null;
  periodLabel: string;
  emittedAtLabel: string;
}): string {
  const lines: string[] = [
    ["Extrato Bancário MANNS", ""].map(escapeCsvCell).join(";"),
    ["Titular", user?.nome || "Estudante"].map(escapeCsvCell).join(";"),
    ["E-mail", user?.email || "-"].map(escapeCsvCell).join(";"),
    ["Período", periodLabel].map(escapeCsvCell).join(";"),
    ["Data/Hora de Emissão", emittedAtLabel].map(escapeCsvCell).join(";"),
    ["Total de Entradas (R$)", formatSignedBrAmount(summary.totalEntradas)]
      .map(escapeCsvCell)
      .join(";"),
    ["Total de Saídas (R$)", formatSignedBrAmount(-summary.totalSaidas)]
      .map(escapeCsvCell)
      .join(";"),
    ["Saldo Atual em Contas (R$)", formatSignedBrAmount(summary.saldoTotalContas)]
      .map(escapeCsvCell)
      .join(";"),
    "",
    [
      "Data",
      "Tipo",
      "Origem/Meio",
      "Categoria/Módulo",
      "Descrição",
      "Status",
      "Valor (R$)",
    ]
      .map(escapeCsvCell)
      .join(";"),
  ];

  summary.entries.forEach((entry) => {
    lines.push(
      [
        entry.dateBr,
        entry.tipo,
        entry.origemMeio,
        entry.categoriaModulo,
        entry.descricao,
        entry.status,
        formatSignedBrAmount(entry.valorAssinado),
      ]
        .map(escapeCsvCell)
        .join(";")
    );
  });

  return "\uFEFF" + lines.join("\r\n") + "\r\n";
}
