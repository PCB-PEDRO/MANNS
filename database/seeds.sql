-- Usuário inicial
INSERT INTO usuarios (id, nome, email, senha_hash, universidade, curso, semestre)
VALUES (
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    'Pedro Vinicius',
    'pedro@ufal.br',
    'hash_dev_temporario',
    'UFAL',
    'Ciência da Computação',
    '3º Período'
);

-- Contas Bancárias
INSERT INTO contas_bancarias (id, usuario_id, nome_banco, saldo_disponivel, tipo, ultimos_digitos)
VALUES
    ('b1eebc99-9c0b-4ef8-bb6d-6bb9bd380a22', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'Nubank', 1450.00, 'CORRENTE', '4821'),
    ('b2eebc99-9c0b-4ef8-bb6d-6bb9bd380a33', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'Inter', 3200.50, 'POUPANCA', '1092');

-- Categorias
INSERT INTO categorias (id, usuario_id, nome, tipo, cor_hex)
VALUES
    ('c1eebc99-9c0b-4ef8-bb6d-6bb9bd380a44', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'Alimentação', 'DESPESA', '#FF5C5C'),
    ('c2eebc99-9c0b-4ef8-bb6d-6bb9bd380a55', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'Estudos', 'DESPESA', '#00E5FF'),
    ('c3eebc99-9c0b-4ef8-bb6d-6bb9bd380a66', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'Transporte', 'DESPESA', '#F59E0B'),
    ('c4eebc99-9c0b-4ef8-bb6d-6bb9bd380a77', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'Bolsa / Estágio', 'RECEITA', '#4DE8B3');

-- Transações de exemplo
INSERT INTO transacoes (usuario_id, conta_id, categoria_id, tipo, valor, descricao, data_transacao, status)
VALUES
    ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b1eebc99-9c0b-4ef8-bb6d-6bb9bd380a22', 'c4eebc99-9c0b-4ef8-bb6d-6bb9bd380a77', 'RECEITA', 900.00, 'Bolsa Edge Academy', CURRENT_DATE, 'PAGO'),
    ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b1eebc99-9c0b-4ef8-bb6d-6bb9bd380a22', 'c1eebc99-9c0b-4ef8-bb6d-6bb9bd380a44', 'DESPESA', 42.50, 'Almoço e lanche', CURRENT_DATE, 'PAGO'),
    ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b1eebc99-9c0b-4ef8-bb6d-6bb9bd380a22', 'c3eebc99-9c0b-4ef8-bb6d-6bb9bd380a66', 'DESPESA', 65.00, 'Combustível / Passagens', CURRENT_DATE, 'PAGO');

-- Orçamento mensal
INSERT INTO orcamentos (usuario_id, categoria_id, mes, ano, limite_mensal)
VALUES
    ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'c1eebc99-9c0b-4ef8-bb6d-6bb9bd380a44', 11, 2026, 450.00);