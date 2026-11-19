CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Usuários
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

-- 2. Contas Bancárias
CREATE TABLE contas_bancarias (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    nome_banco VARCHAR(50) NOT NULL,
    saldo_disponivel NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    tipo VARCHAR(20) NOT NULL CHECK (tipo IN ('CORRENTE', 'POUPANCA', 'UNIVERSITARIA')),
    ultimos_digitos VARCHAR(4)
);

-- 3. Categorias
CREATE TABLE categorias (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id UUID REFERENCES usuarios(id) ON DELETE CASCADE,
    nome VARCHAR(50) NOT NULL,
    tipo VARCHAR(10) NOT NULL CHECK (tipo IN ('RECEITA', 'DESPESA')),
    cor_hex VARCHAR(7) NOT NULL DEFAULT '#4DE8B3'
);

-- 4. Transações (Fase 1: Movimentações diretas em conta)
CREATE TABLE transacoes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    conta_id UUID NOT NULL REFERENCES contas_bancarias(id) ON DELETE RESTRICT,
    categoria_id UUID NOT NULL REFERENCES categorias(id) ON DELETE RESTRICT,
    tipo VARCHAR(10) NOT NULL CHECK (tipo IN ('RECEITA', 'DESPESA')),
    valor NUMERIC(12, 2) NOT NULL CHECK (valor > 0),
    descricao VARCHAR(150) NOT NULL,
    data_transacao DATE NOT NULL DEFAULT CURRENT_DATE,
    status VARCHAR(15) NOT NULL DEFAULT 'PAGO' CHECK (status IN ('PAGO', 'PENDENTE', 'ESTIMADO')),
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. Orçamentos Mensais
CREATE TABLE orcamentos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    categoria_id UUID NOT NULL REFERENCES categorias(id) ON DELETE CASCADE,
    mes INT NOT NULL CHECK (mes BETWEEN 1 AND 12),
    ano INT NOT NULL CHECK (ano >= 2024),
    limite_mensal NUMERIC(12, 2) NOT NULL CHECK (limite_mensal > 0),
    UNIQUE (usuario_id, categoria_id, mes, ano)
);

-- Índices para performance
CREATE INDEX idx_contas_usuario ON contas_bancarias (usuario_id);
CREATE INDEX idx_transacoes_usuario_data ON transacoes (usuario_id, data_transacao);
CREATE INDEX idx_orcamentos_competencia ON orcamentos (usuario_id, ano, mes);