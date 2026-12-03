import { api, ApiError } from "@/lib/api";
import type {
  AporteMetaRequest,
  AtivoBolsaRequest,
  AtivoBolsaResponse,
  CartaoCreditoRequest,
  CartaoCreditoResponse,
  CarteiraInvestimentosResponse,
  CarteirinhaRuResponse,
  CategoriaRequest,
  CategoriaResponse,
  CompraParceladaRequest,
  CompraParceladaResponse,
  ConsumoRuRequest,
  ConsumoRuResponse,
  ContaRequest,
  ContaResponse,
  CriarCarteirinhaRuRequest,
  DashboardResponse,
  FaturaDetalheResponse,
  FaturaFilters,
  FaturaResumoDto,
  LivroBibliotecaRequest,
  LivroBibliotecaResponse,
  MetaFinanceiraRequest,
  MetaFinanceiraResponse,
  MultaBibliotecaRequest,
  MultaBibliotecaResponse,
  OrcamentoRequest,
  OrcamentoResponse,
  PagarFaturaRequest,
  PagarMultaRequest,
  RecargaRuRequest,
  RecargaRuResponse,
  RuResumoResponse,
  TransacaoFilters,
  TransacaoFixaRequest,
  TransacaoFixaResponse,
  TransacaoRequest,
  TransacaoResponse,
} from "@/types/api";

export const MESES_NOMES = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

export function formatCurrency(value: number): string {
  const safeValue = Number.isFinite(value) ? value : 0;
  return safeValue.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function formatDateBr(isoDate: string | null | undefined): string {
  if (!isoDate) return "—";
  const datePart = isoDate.slice(0, 10);
  const parts = datePart.split("-");
  if (parts.length !== 3) return isoDate;
  const [year, month, day] = parts;
  return `${day}/${month}/${year}`;
}

export function formatDateTimeBr(isoDateTime: string | null | undefined): string {
  if (!isoDateTime) return "—";
  const parsed = new Date(isoDateTime);
  if (Number.isNaN(parsed.getTime())) return isoDateTime;
  return parsed.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function extractErrorInfo(err: unknown): {
  message: string;
  fieldErrors: Record<string, string>;
  status: number;
} {
  if (err instanceof ApiError) {
    return {
      message: err.message || "Erro ao processar a requisição.",
      fieldErrors: err.fieldErrors || {},
      status: err.status,
    };
  }
  if (err instanceof Error) {
    return {
      message: err.message,
      fieldErrors: {},
      status: 0,
    };
  }
  return {
    message: "Erro inesperado ao comunicar com a API.",
    fieldErrors: {},
    status: 0,
  };
}

export function buildQueryString(
  params: Record<string, string | number | undefined | null>
): string {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      sp.set(key, String(value));
    }
  });
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

export const dashboardApi = {
  buscar: (mes?: number, ano?: number) =>
    api.get<DashboardResponse>(`/api/dashboard${buildQueryString({ mes, ano })}`),
};

export const contasApi = {
  listar: () => api.get<ContaResponse[]>("/api/contas"),
  buscar: (id: string) => api.get<ContaResponse>(`/api/contas/${id}`),
  criar: (req: ContaRequest) => api.post<ContaResponse>("/api/contas", req),
  atualizar: (id: string, req: ContaRequest) =>
    api.put<ContaResponse>(`/api/contas/${id}`, req),
  excluir: (id: string) => api.delete<void>(`/api/contas/${id}`),
};

export const categoriasApi = {
  listar: (tipo?: string) =>
    api.get<CategoriaResponse[]>(`/api/categorias${buildQueryString({ tipo })}`),
  criar: (req: CategoriaRequest) =>
    api.post<CategoriaResponse>("/api/categorias", req),
  atualizar: (id: string, req: CategoriaRequest) =>
    api.put<CategoriaResponse>(`/api/categorias/${id}`, req),
  excluir: (id: string) => api.delete<void>(`/api/categorias/${id}`),
};

export const transacoesApi = {
  listar: (filters: TransacaoFilters = {}) =>
    api.get<TransacaoResponse[]>(
      `/api/transacoes${buildQueryString({
        mes: filters.mes,
        ano: filters.ano,
        tipo: filters.tipo,
        contaId: filters.contaId,
        cartaoCreditoId: filters.cartaoCreditoId,
        categoriaId: filters.categoriaId,
      })}`
    ),
  criar: (req: TransacaoRequest) =>
    api.post<TransacaoResponse>("/api/transacoes", req),
  atualizar: (id: string, req: TransacaoRequest) =>
    api.put<TransacaoResponse>(`/api/transacoes/${id}`, req),
  excluir: (id: string) => api.delete<void>(`/api/transacoes/${id}`),
};

export const transacoesFixasApi = {
  listar: () => api.get<TransacaoFixaResponse[]>("/api/transacoes-fixas"),
  criar: (req: TransacaoFixaRequest) =>
    api.post<TransacaoFixaResponse>("/api/transacoes-fixas", req),
  atualizar: (id: string, req: TransacaoFixaRequest) =>
    api.put<TransacaoFixaResponse>(`/api/transacoes-fixas/${id}`, req),
  alterarStatus: (id: string, ativa: boolean) =>
    api.patch<TransacaoFixaResponse>(`/api/transacoes-fixas/${id}/status`, {
      ativa,
    }),
  excluir: (id: string) => api.delete<void>(`/api/transacoes-fixas/${id}`),
};

export const cartoesApi = {
  listar: () => api.get<CartaoCreditoResponse[]>("/api/cartoes"),
  buscar: (id: string) => api.get<CartaoCreditoResponse>(`/api/cartoes/${id}`),
  criar: (req: CartaoCreditoRequest) =>
    api.post<CartaoCreditoResponse>("/api/cartoes", req),
  atualizar: (id: string, req: CartaoCreditoRequest) =>
    api.put<CartaoCreditoResponse>(`/api/cartoes/${id}`, req),
  excluir: (id: string) => api.delete<void>(`/api/cartoes/${id}`),
};

export const faturasApi = {
  listar: (filters: FaturaFilters = {}) =>
    api.get<FaturaResumoDto[]>(
      `/api/faturas${buildQueryString({
        cartaoCreditoId: filters.cartaoCreditoId,
        mes: filters.mes,
        ano: filters.ano,
        status: filters.status,
      })}`
    ),
  buscarDetalhes: (id: string) =>
    api.get<FaturaDetalheResponse>(`/api/faturas/${id}`),
  pagar: (id: string, req: PagarFaturaRequest) =>
    api.post<FaturaDetalheResponse>(`/api/faturas/${id}/pagar`, req),
};

export const comprasParceladasApi = {
  listar: () => api.get<CompraParceladaResponse[]>("/api/compras-parceladas"),
  criar: (req: CompraParceladaRequest) =>
    api.post<CompraParceladaResponse>("/api/compras-parceladas", req),
};

export const orcamentosApi = {
  listar: (mes?: number, ano?: number) =>
    api.get<OrcamentoResponse[]>(`/api/orcamentos${buildQueryString({ mes, ano })}`),
  criar: (req: OrcamentoRequest) =>
    api.post<OrcamentoResponse>("/api/orcamentos", req),
  atualizar: (id: string, req: OrcamentoRequest) =>
    api.put<OrcamentoResponse>(`/api/orcamentos/${id}`, req),
  excluir: (id: string) => api.delete<void>(`/api/orcamentos/${id}`),
};

export const metasApi = {
  listar: () => api.get<MetaFinanceiraResponse[]>("/api/metas"),
  criar: (req: MetaFinanceiraRequest) =>
    api.post<MetaFinanceiraResponse>("/api/metas", req),
  atualizar: (id: string, req: MetaFinanceiraRequest) =>
    api.put<MetaFinanceiraResponse>(`/api/metas/${id}`, req),
  aportar: (id: string, req: AporteMetaRequest) =>
    api.patch<MetaFinanceiraResponse>(`/api/metas/${id}/aporte`, req),
  excluir: (id: string) => api.delete<void>(`/api/metas/${id}`),
};

export const investimentosApi = {
  listar: () => api.get<CarteiraInvestimentosResponse>("/api/investimentos"),
  criar: (req: AtivoBolsaRequest) =>
    api.post<AtivoBolsaResponse>("/api/investimentos", req),
  atualizar: (id: string, req: AtivoBolsaRequest) =>
    api.put<AtivoBolsaResponse>(`/api/investimentos/${id}`, req),
  excluir: (id: string) => api.delete<void>(`/api/investimentos/${id}`),
};

export const ruApi = {
  resumo: () => api.get<RuResumoResponse>("/api/ru"),
  criarCarteirinha: (req: CriarCarteirinhaRuRequest) =>
    api.post<CarteirinhaRuResponse>("/api/ru/carteirinha", req),
  recarregar: (req: RecargaRuRequest) =>
    api.post<RecargaRuResponse>("/api/ru/recargas", req),
  consumir: (req: ConsumoRuRequest) =>
    api.post<ConsumoRuResponse>("/api/ru/consumos", req),
};

export const bibliotecaApi = {
  listarLivros: (status?: string) =>
    api.get<LivroBibliotecaResponse[]>(
      `/api/biblioteca/livros${buildQueryString({ status })}`
    ),
  criarLivro: (req: LivroBibliotecaRequest) =>
    api.post<LivroBibliotecaResponse>("/api/biblioteca/livros", req),
  atualizarLivro: (id: string, req: LivroBibliotecaRequest) =>
    api.put<LivroBibliotecaResponse>(`/api/biblioteca/livros/${id}`, req),
  devolverLivro: (id: string) =>
    api.patch<LivroBibliotecaResponse>(`/api/biblioteca/livros/${id}/devolver`),
  excluirLivro: (id: string) => api.delete<void>(`/api/biblioteca/livros/${id}`),
  listarMultas: (status?: string) =>
    api.get<MultaBibliotecaResponse[]>(
      `/api/biblioteca/multas${buildQueryString({ status })}`
    ),
  criarMulta: (req: MultaBibliotecaRequest) =>
    api.post<MultaBibliotecaResponse>("/api/biblioteca/multas", req),
  pagarMulta: (id: string, req: PagarMultaRequest) =>
    api.post<MultaBibliotecaResponse>(`/api/biblioteca/multas/${id}/pagar`, req),
  excluirMulta: (id: string) => api.delete<void>(`/api/biblioteca/multas/${id}`),
};
