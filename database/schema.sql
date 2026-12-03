CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ==========================================
-- MÓDULO 1: USUÁRIOS E CONTAS
-- ==========================================

CREATE TABLE usuarios (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nome VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    senha_hash VARCHAR(255) NOT NULL,
    universidade VARCHAR(100),
    curso VARCHAR(100),
    semestre VARCHAR(30),
    matricula_ra VARCHAR(30),
    tema VARCHAR(10) NOT NULL DEFAULT 'DARK' CHECK (tema IN ('DARK', 'LIGHT')),
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE contas_bancarias (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    nome_banco VARCHAR(50) NOT NULL,
    saldo_disponivel NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    tipo VARCHAR(20) NOT NULL CHECK (tipo IN ('CORRENTE', 'POUPANCA', 'UNIVERSITARIA')),
    cor_hex VARCHAR(7) NOT NULL DEFAULT '#4DE8B3'
);

CREATE TABLE cartoes_credito (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    conta_debito_id UUID REFERENCES contas_bancarias(id) ON DELETE SET NULL,
    nome_cartao VARCHAR(60) NOT NULL,
    bandeira VARCHAR(30) NOT NULL,
    limite_total NUMERIC(12, 2) NOT NULL CHECK (limite_total > 0),
    dia_fechamento INT NOT NULL CHECK (dia_fechamento BETWEEN 1 AND 31),
    dia_vencimento INT NOT NULL CHECK (dia_vencimento BETWEEN 1 AND 31),
    cor_hex VARCHAR(7) NOT NULL DEFAULT '#820AD1'
);

CREATE TABLE faturas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cartao_credito_id UUID NOT NULL REFERENCES cartoes_credito(id) ON DELETE CASCADE,
    mes INT NOT NULL CHECK (mes BETWEEN 1 AND 12),
    ano INT NOT NULL CHECK (ano >= 2024),
    valor_total NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (valor_total >= 0),
    status VARCHAR(15) NOT NULL DEFAULT 'ABERTA' CHECK (status IN ('ABERTA', 'FECHADA', 'PAGA')),
    UNIQUE (cartao_credito_id, mes, ano)
);

-- ==========================================
-- MÓDULO 2: CATEGORIAS, TRANSAÇÕES E PARCELAS
-- ==========================================

CREATE TABLE categorias (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id UUID REFERENCES usuarios(id) ON DELETE CASCADE,
    nome VARCHAR(50) NOT NULL,
    tipo VARCHAR(10) NOT NULL CHECK (tipo IN ('RECEITA', 'DESPESA')),
    cor_hex VARCHAR(7) NOT NULL DEFAULT '#4DE8B3'
);

CREATE TABLE compras_parceladas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    cartao_credito_id UUID NOT NULL REFERENCES cartoes_credito(id) ON DELETE RESTRICT,
    categoria_id UUID NOT NULL REFERENCES categorias(id) ON DELETE RESTRICT,
    descricao VARCHAR(150) NOT NULL,
    valor_total NUMERIC(12, 2) NOT NULL CHECK (valor_total > 0),
    total_parcelas INT NOT NULL CHECK (total_parcelas >= 2),
    data_compra DATE NOT NULL DEFAULT CURRENT_DATE,
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE transacoes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    conta_id UUID REFERENCES contas_bancarias(id) ON DELETE RESTRICT,
    cartao_credito_id UUID REFERENCES cartoes_credito(id) ON DELETE RESTRICT,
    fatura_id UUID REFERENCES faturas(id) ON DELETE RESTRICT,
    categoria_id UUID NOT NULL REFERENCES categorias(id) ON DELETE RESTRICT,
    compra_parcelada_id UUID REFERENCES compras_parceladas(id) ON DELETE CASCADE,
    tipo VARCHAR(10) NOT NULL CHECK (tipo IN ('RECEITA', 'DESPESA')),
    valor NUMERIC(12, 2) NOT NULL CHECK (valor > 0),
    descricao VARCHAR(150) NOT NULL,
    numero_parcela INT,
    total_parcelas INT,
    data_transacao DATE NOT NULL DEFAULT CURRENT_DATE,
    status VARCHAR(15) NOT NULL DEFAULT 'PAGO' CHECK (status IN ('PAGO', 'PENDENTE', 'ESTIMADO')),
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT chk_origem_transacao CHECK (
        (conta_id IS NOT NULL AND cartao_credito_id IS NULL AND fatura_id IS NULL)
        OR
        (conta_id IS NULL AND cartao_credito_id IS NOT NULL)
    ),

    CONSTRAINT chk_parcelamento CHECK (
        (compra_parcelada_id IS NULL AND numero_parcela IS NULL AND total_parcelas IS NULL)
        OR
        (compra_parcelada_id IS NOT NULL AND numero_parcela >= 1 AND total_parcelas >= numero_parcela)
    )
);

CREATE TABLE transacoes_fixas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    categoria_id UUID NOT NULL REFERENCES categorias(id) ON DELETE RESTRICT,
    tipo VARCHAR(10) NOT NULL CHECK (tipo IN ('RECEITA', 'DESPESA')),
    descricao VARCHAR(150) NOT NULL,
    valor_mensal NUMERIC(12, 2) NOT NULL CHECK (valor_mensal > 0),
    dia_vencimento INT NOT NULL CHECK (dia_vencimento BETWEEN 1 AND 31),
    ativa BOOLEAN NOT NULL DEFAULT TRUE,
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ==========================================
-- MÓDULO 3: PLANEJAMENTO E INVESTIMENTOS
-- ==========================================

CREATE TABLE orcamentos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    categoria_id UUID NOT NULL REFERENCES categorias(id) ON DELETE CASCADE,
    mes INT NOT NULL CHECK (mes BETWEEN 1 AND 12),
    ano INT NOT NULL CHECK (ano >= 2024),
    limite_mensal NUMERIC(12, 2) NOT NULL CHECK (limite_mensal > 0),
    UNIQUE (usuario_id, categoria_id, mes, ano)
);

CREATE TABLE metas_financeiras (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    titulo VARCHAR(100) NOT NULL,
    valor_alvo NUMERIC(12, 2) NOT NULL CHECK (valor_alvo > 0),
    valor_atual NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (valor_atual >= 0),
    taxa_cdi_percentual NUMERIC(6, 2) DEFAULT 100.00 CHECK (taxa_cdi_percentual >= 0),
    data_limite DATE,
    cor_hex VARCHAR(7) NOT NULL DEFAULT '#4DE8B3'
);

CREATE TABLE ativos_bolsa (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    ticker VARCHAR(12) NOT NULL,
    nome_ativo VARCHAR(100) NOT NULL,
    tipo VARCHAR(10) NOT NULL CHECK (tipo IN ('ACAO', 'FII', 'ETF')),
    quantidade_cotas INT NOT NULL CHECK (quantidade_cotas >= 0),
    preco_medio_cota NUMERIC(12, 2) NOT NULL CHECK (preco_medio_cota >= 0),
    cotacao_atual NUMERIC(12, 2) NOT NULL CHECK (cotacao_atual >= 0),
    provento_mensal_cota NUMERIC(12, 4) NOT NULL DEFAULT 0.0000 CHECK (provento_mensal_cota >= 0),
    UNIQUE (usuario_id, ticker)
);

-- ==========================================
-- MÓDULO 4: ECOSSISTEMA UNIVERSITÁRIO (RU E BIBLIOTECA)
-- ==========================================

CREATE TABLE carteirinhas_ru (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    saldo_atual NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (saldo_atual >= 0),
    matricula_ru VARCHAR(30) NOT NULL,
    atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (usuario_id, matricula_ru)
);

CREATE TABLE consumos_ru (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    carteirinha_id UUID NOT NULL REFERENCES carteirinhas_ru(id) ON DELETE CASCADE,
    tipo_item VARCHAR(50) NOT NULL,
    valor NUMERIC(12, 2) NOT NULL CHECK (valor > 0),
    data_consumo TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE recargas_ru (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    carteirinha_id UUID NOT NULL REFERENCES carteirinhas_ru(id) ON DELETE CASCADE,
    conta_origem_id UUID NOT NULL REFERENCES contas_bancarias(id) ON DELETE RESTRICT,
    valor NUMERIC(12, 2) NOT NULL CHECK (valor > 0),
    data_recarga TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE livros_biblioteca (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    titulo VARCHAR(150) NOT NULL,
    autor VARCHAR(100) NOT NULL,
    codigo_exemplar VARCHAR(30) NOT NULL,
    data_emprestimo DATE NOT NULL DEFAULT CURRENT_DATE,
    data_devolucao DATE NOT NULL,
    status VARCHAR(15) NOT NULL DEFAULT 'EMPRESTADO' CHECK (status IN ('EMPRESTADO', 'DEVOLVIDO', 'ATRASADO')),
    CHECK (data_devolucao >= data_emprestimo)
);

CREATE TABLE multas_biblioteca (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    livro_id UUID REFERENCES livros_biblioteca(id) ON DELETE SET NULL,
    conta_pagamento_id UUID REFERENCES contas_bancarias(id) ON DELETE RESTRICT,
    valor NUMERIC(12, 2) NOT NULL CHECK (valor > 0),
    justificativa VARCHAR(150) NOT NULL,
    status VARCHAR(15) NOT NULL DEFAULT 'PENDENTE' CHECK (status IN ('PENDENTE', 'PAGA')),
    data_pagamento TIMESTAMP WITH TIME ZONE
);

-- ==========================================
-- ÍNDICES DE PERFORMANCE
-- ==========================================

CREATE INDEX idx_contas_usuario ON contas_bancarias (usuario_id);
CREATE INDEX idx_cartoes_usuario ON cartoes_credito (usuario_id);
CREATE INDEX idx_faturas_cartao_competencia ON faturas (cartao_credito_id, ano, mes);
CREATE INDEX idx_transacoes_usuario_data ON transacoes (usuario_id, data_transacao);
CREATE INDEX idx_transacoes_fatura ON transacoes (fatura_id);
CREATE INDEX idx_orcamentos_competencia ON orcamentos (usuario_id, ano, mes);
CREATE INDEX idx_ativos_usuario ON ativos_bolsa (usuario_id);
CREATE INDEX idx_consumos_ru_carteirinha ON consumos_ru (carteirinha_id, data_consumo);
CREATE INDEX idx_livros_usuario_status ON livros_biblioteca (usuario_id, status);