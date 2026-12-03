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

export type TipoConta = "CORRENTE" | "POUPANCA" | "UNIVERSITARIA";

export interface ContaRequest {
  nomeBanco: string;
  saldoDisponivel?: number;
  tipo: TipoConta | string;
  corHex?: string;
}

export interface ContaResponse {
  id: string;
  nomeBanco: string;
  saldoDisponivel: number;
  tipo: TipoConta | string;
  corHex: string;
}

export type TipoCategoria = "RECEITA" | "DESPESA";

export interface CategoriaRequest {
  nome: string;
  tipo: TipoCategoria | string;
  corHex?: string;
}

export interface CategoriaResponse {
  id: string;
  nome: string;
  tipo: TipoCategoria | string;
  corHex: string;
  padraoSistema: boolean;
}

export type StatusTransacao = "PAGO" | "PENDENTE" | "ESTIMADO";

export interface TransacaoRequest {
  contaId?: string | null;
  cartaoCreditoId?: string | null;
  categoriaId: string;
  tipo: TipoCategoria | string;
  valor: number;
  descricao: string;
  dataTransacao?: string;
  status?: StatusTransacao | string;
}

export interface TransacaoResponse {
  id: string;
  contaId: string | null;
  contaNomeBanco: string | null;
  cartaoCreditoId: string | null;
  cartaoNome: string | null;
  faturaId: string | null;
  categoriaId: string;
  categoriaNome: string;
  categoriaCorHex: string;
  compraParceladaId: string | null;
  tipo: TipoCategoria | string;
  valor: number;
  descricao: string;
  numeroParcela: number | null;
  totalParcelas: number | null;
  dataTransacao: string;
  status: StatusTransacao | string;
  criadoEm: string | null;
}

export interface TransacaoFilters {
  mes?: number;
  ano?: number;
  tipo?: string;
  contaId?: string;
  cartaoCreditoId?: string;
  categoriaId?: string;
}

export interface TransacaoFixaRequest {
  categoriaId: string;
  tipo: TipoCategoria | string;
  descricao: string;
  valorMensal: number;
  diaVencimento: number;
  ativa?: boolean;
}

export interface TransacaoFixaStatusRequest {
  ativa?: boolean;
}

export interface TransacaoFixaResponse {
  id: string;
  categoriaId: string;
  categoriaNome: string;
  categoriaCorHex: string;
  tipo: TipoCategoria | string;
  descricao: string;
  valorMensal: number;
  diaVencimento: number;
  ativa: boolean;
  criadoEm: string | null;
}

export interface CartaoCreditoRequest {
  contaDebitoId?: string | null;
  nomeCartao: string;
  bandeira: string;
  limiteTotal: number;
  diaFechamento: number;
  diaVencimento: number;
  corHex?: string;
}

export interface CartaoCreditoResponse {
  id: string;
  nomeCartao: string;
  bandeira: string;
  limiteTotal: number;
  limiteUtilizado: number;
  limiteDisponivel: number;
  diaFechamento: number;
  diaVencimento: number;
  corHex: string;
  contaDebito: ContaResumoDto | null;
}

export interface FaturaFilters {
  cartaoCreditoId?: string;
  mes?: number;
  ano?: number;
  status?: string;
}

export interface FaturaDetalheResponse {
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
  transacoes: TransacaoResponse[];
}

export interface PagarFaturaRequest {
  contaId?: string | null;
}

export interface CompraParceladaRequest {
  cartaoCreditoId: string;
  categoriaId: string;
  descricao: string;
  valorTotal: number;
  totalParcelas: number;
  dataCompra?: string;
}

export interface CompraParceladaResponse {
  id: string;
  cartaoCreditoId: string;
  cartaoNome: string;
  categoriaId: string;
  categoriaNome: string;
  categoriaCorHex: string;
  descricao: string;
  valorTotal: number;
  totalParcelas: number;
  dataCompra: string;
  criadoEm: string | null;
  parcelas: TransacaoResponse[];
}

export interface OrcamentoRequest {
  categoriaId: string;
  mes: number;
  ano: number;
  limiteMensal: number;
}

export interface OrcamentoResponse {
  id: string;
  categoriaId: string;
  categoriaNome: string;
  categoriaCorHex: string;
  mes: number;
  ano: number;
  limiteMensal: number;
  valorGasto: number;
  valorRestante: number;
  percentualUtilizado: number;
}

export interface MetaFinanceiraRequest {
  titulo: string;
  valorAlvo: number;
  valorAtual?: number;
  taxaCdiPercentual?: number;
  dataLimite?: string | null;
  corHex?: string;
}

export interface AporteMetaRequest {
  valor: number;
  contaId?: string | null;
}

export interface MetaFinanceiraResponse {
  id: string;
  titulo: string;
  valorAlvo: number;
  valorAtual: number;
  taxaCdiPercentual: number;
  dataLimite: string | null;
  corHex: string;
  percentualConcluido: number;
  valorFaltante: number;
}

export type TipoAtivo = "ACAO" | "FII" | "ETF";

export interface AtivoBolsaRequest {
  ticker: string;
  nomeAtivo: string;
  tipo: TipoAtivo | string;
  quantidadeCotas: number;
  precoMedioCota: number;
  cotacaoAtual: number;
  proventoMensalCota?: number;
}

export interface AtivoBolsaResponse {
  id: string;
  ticker: string;
  nomeAtivo: string;
  tipo: TipoAtivo | string;
  quantidadeCotas: number;
  precoMedioCota: number;
  cotacaoAtual: number;
  proventoMensalCota: number;
  valorInvestido: number;
  valorAtual: number;
  lucroPrejuizo: number;
  rentabilidadePercentual: number;
  proventoMensalEstimado: number;
}

export interface CarteiraInvestimentosResponse {
  ativos: AtivoBolsaResponse[];
  totalInvestido: number;
  patrimonioAtual: number;
  lucroPrejuizoTotal: number;
  rentabilidadeTotalPercentual: number;
  proventoMensalTotal: number;
}

export interface CriarCarteirinhaRuRequest {
  matriculaRu: string;
}

export interface CarteirinhaRuResponse {
  id: string;
  saldoAtual: number;
  matriculaRu: string;
  atualizadoEm: string | null;
}

export interface RecargaRuRequest {
  contaOrigemId: string;
  valor: number;
}

export interface RecargaRuResponse {
  id: string;
  carteirinhaId: string;
  contaOrigemId: string | null;
  contaOrigemNome: string | null;
  valor: number;
  dataRecarga: string;
  saldoCarteirinhaAtual: number;
}

export interface ConsumoRuRequest {
  tipoItem: string;
  valor: number;
}

export interface ConsumoRuResponse {
  id: string;
  carteirinhaId: string;
  tipoItem: string;
  valor: number;
  dataConsumo: string;
  saldoCarteirinhaAtual: number;
}

export interface RuResumoResponse {
  carteirinha: CarteirinhaRuResponse;
  consumos: ConsumoRuResponse[];
  recargas: RecargaRuResponse[];
}

export type StatusLivro = "EMPRESTADO" | "DEVOLVIDO" | "ATRASADO";

export interface LivroBibliotecaRequest {
  titulo: string;
  autor: string;
  codigoExemplar: string;
  dataEmprestimo?: string;
  dataDevolucao: string;
  status?: StatusLivro | string;
}

export interface LivroBibliotecaResponse {
  id: string;
  titulo: string;
  autor: string;
  codigoExemplar: string;
  dataEmprestimo: string;
  dataDevolucao: string;
  status: StatusLivro | string;
}

export interface MultaBibliotecaRequest {
  livroId?: string | null;
  valor: number;
  justificativa: string;
}

export interface PagarMultaRequest {
  contaPagamentoId: string;
}

export interface MultaBibliotecaResponse {
  id: string;
  livroId: string | null;
  livroTitulo: string | null;
  contaPagamentoId: string | null;
  contaPagamentoNome: string | null;
  valor: number;
  justificativa: string;
  status: "PENDENTE" | "PAGA" | string;
  dataPagamento: string | null;
}
