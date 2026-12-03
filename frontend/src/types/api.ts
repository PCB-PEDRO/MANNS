export type UserTheme = "DARK" | "LIGHT";

export interface ApiErrorResponse {
  status: number;
  error: string;
  message: string;
  fieldErrors: Record<string, string>;
  timestamp: string;
}

export interface LoginRequest {
  email: string;
  senha: string;
}

export interface RegisterRequest {
  nome: string;
  email: string;
  senha: string;
  universidade?: string | null;
  curso?: string | null;
  semestre?: string | null;
  matriculaRa?: string | null;
}

export interface UsuarioResponse {
  id: string;
  nome: string;
  email: string;
  universidade: string | null;
  curso: string | null;
  semestre: string | null;
  matriculaRa: string | null;
  tema: UserTheme;
  criadoEm: string | null;
}

export interface AuthResponse {
  token: string;
  usuario: UsuarioResponse;
}

export interface UpdateUsuarioRequest {
  nome: string;
  universidade?: string | null;
  curso?: string | null;
  semestre?: string | null;
  matriculaRa?: string | null;
  tema: UserTheme;
}

export interface ContaResumoDto {
  id: string;
  nomeBanco: string;
  saldoDisponivel: number;
  tipo: "CORRENTE" | "POUPANCA" | "UNIVERSITARIA" | string;
  corHex: string;
}

export interface FaturaResumoDto {
  id: string;
  cartaoId: string;
  nomeCartao: string;
  bandeira: string;
  corHex: string;
  limiteTotal: number;
  mes: number;
  ano: number;
  valorTotal: number;
  status: "ABERTA" | "FECHADA" | "PAGA" | string;
  diaFechamento: number;
  diaVencimento: number;
}

export interface OrcamentoResumoDto {
  id: string;
  categoriaId: string;
  categoriaNome: string;
  categoriaCorHex: string;
  mes: number;
  ano: number;
  limiteMensal: number;
  gastoReal: number;
  restante: number;
}

export interface BibliotecaResumoDto {
  livrosEmprestados: number;
  livrosAtrasados: number;
  totalLivrosAtivos: number;
  totalMultasPendentes: number;
}

export interface TransacaoResumoDto {
  id: string;
  tipo: "RECEITA" | "DESPESA" | string;
  valor: number;
  descricao: string;
  dataTransacao: string;
  status: "PAGO" | "PENDENTE" | "ESTIMADO" | string;
  categoriaNome: string;
  categoriaCorHex: string;
  numeroParcela: number | null;
  totalParcelas: number | null;
}

export interface DashboardResponse {
  mes: number;
  ano: number;
  saldoTotalContas: number;
  contas: ContaResumoDto[];
  receitasMes: number;
  despesasMes: number;
  balancoMes: number;
  faturasAbertasTotal: number;
  faturasAbertas: FaturaResumoDto[];
  orcamentosResumo: OrcamentoResumoDto[];
  saldoRu: number;
  bibliotecaResumo: BibliotecaResumoDto;
  ultimasTransacoes: TransacaoResumoDto[];
}
