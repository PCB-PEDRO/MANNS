-- 1. Usuário
INSERT INTO usuarios (id, nome, email, senha_hash, universidade, curso, semestre, matricula_ra)
VALUES (
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    'Pedro Vinicius',
    'pedro@ufal.br',
    'hash_dev_temporario',
    'UFAL',
    'Ciência da Computação',
    '5º Semestre',
    '2024018492'
);

-- 2. Contas Bancárias (sem últimos dígitos)
INSERT INTO contas_bancarias (id, usuario_id, nome_banco, saldo_disponivel, tipo, cor_hex)
VALUES
    ('b1eebc99-9c0b-4ef8-bb6d-6bb9bd380a22', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'Nubank', 1450.00, 'CORRENTE', '#820AD1'),
    ('b2eebc99-9c0b-4ef8-bb6d-6bb9bd380a33', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'Inter', 3200.50, 'POUPANCA', '#FF7A00');

-- 3. Cartão de Crédito (sem últimos dígitos)
INSERT INTO cartoes_credito (id, usuario_id, conta_debito_id, nome_cartao, bandeira, limite_total, dia_fechamento, dia_vencimento, cor_hex)
VALUES (
    'd1eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    'b1eebc99-9c0b-4ef8-bb6d-6bb9bd380a22',
    'Nubank Roxinho',
    'Mastercard',
    2500.00,
    3,
    10,
    '#820AD1'
);

-- 4. Faturas
INSERT INTO faturas (id, cartao_credito_id, mes, ano, valor_total, status)
VALUES
    ('e1eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'd1eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 11, 2026, 200.00, 'ABERTA'),
    ('e2eebc99-9c0b-4ef8-bb6d-6bb9bd380a22', 'd1eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 12, 2026, 200.00, 'ABERTA');

-- 5. Categorias
INSERT INTO categorias (id, usuario_id, nome, tipo, cor_hex)
VALUES
    ('c1eebc99-9c0b-4ef8-bb6d-6bb9bd380a44', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'Alimentação', 'DESPESA', '#FF5C5C'),
    ('c2eebc99-9c0b-4ef8-bb6d-6bb9bd380a55', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'Estudos', 'DESPESA', '#00E5FF'),
    ('c3eebc99-9c0b-4ef8-bb6d-6bb9bd380a66', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'Transporte', 'DESPESA', '#F59E0B'),
    ('c4eebc99-9c0b-4ef8-bb6d-6bb9bd380a77', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'Bolsa / Estágio', 'RECEITA', '#4DE8B3'),
    ('c5eebc99-9c0b-4ef8-bb6d-6bb9bd380a88', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'Moradia', 'DESPESA', '#A855F7');

-- 6. Compra Parcelada
INSERT INTO compras_parceladas (id, usuario_id, cartao_credito_id, categoria_id, descricao, valor_total, total_parcelas, data_compra)
VALUES (
    'f1eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    'd1eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    'c2eebc99-9c0b-4ef8-bb6d-6bb9bd380a55',
    'Monitor Ultrawide para Estudos',
    1200.00,
    6,
    CURRENT_DATE
);

-- 7. Transações (em conta direta + parcelas no cartão)
INSERT INTO transacoes (usuario_id, conta_id, cartao_credito_id, fatura_id, categoria_id, compra_parcelada_id, tipo, valor, descricao, numero_parcela, total_parcelas, data_transacao, status)
VALUES
    ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b1eebc99-9c0b-4ef8-bb6d-6bb9bd380a22', NULL, NULL, 'c4eebc99-9c0b-4ef8-bb6d-6bb9bd380a77', NULL, 'RECEITA', 900.00, 'Bolsa Edge Academy', NULL, NULL, CURRENT_DATE, 'PAGO'),
    ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b1eebc99-9c0b-4ef8-bb6d-6bb9bd380a22', NULL, NULL, 'c1eebc99-9c0b-4ef8-bb6d-6bb9bd380a44', NULL, 'DESPESA', 42.50, 'Almoço e lanche', NULL, NULL, CURRENT_DATE, 'PAGO'),
    ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', NULL, 'd1eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'e1eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'c2eebc99-9c0b-4ef8-bb6d-6bb9bd380a55', 'f1eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'DESPESA', 200.00, 'Monitor Ultrawide (1/6)', 1, 6, CURRENT_DATE, 'PENDENTE'),
    ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', NULL, 'd1eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'e2eebc99-9c0b-4ef8-bb6d-6bb9bd380a22', 'c2eebc99-9c0b-4ef8-bb6d-6bb9bd380a55', 'f1eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'DESPESA', 200.00, 'Monitor Ultrawide (2/6)', 2, 6, CURRENT_DATE + INTERVAL '1 month', 'ESTIMADO');

-- 8. Transações Fixas
INSERT INTO transacoes_fixas (usuario_id, categoria_id, tipo, descricao, valor_mensal, dia_vencimento, ativa)
VALUES
    ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'c4eebc99-9c0b-4ef8-bb6d-6bb9bd380a77', 'RECEITA', 'Bolsa de Pesquisa', 900.00, 5, TRUE),
    ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'c5eebc99-9c0b-4ef8-bb6d-6bb9bd380a88', 'DESPESA', 'Internet Fibra', 99.90, 15, TRUE);

-- 9. Orçamento Mensal
INSERT INTO orcamentos (usuario_id, categoria_id, mes, ano, limite_mensal)
VALUES
    ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'c1eebc99-9c0b-4ef8-bb6d-6bb9bd380a44', 11, 2026, 450.00);

-- 10. Metas Financeiras
INSERT INTO metas_financeiras (usuario_id, titulo, valor_alvo, valor_atual, taxa_cdi_percentual, data_limite, cor_hex)
VALUES
    ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'Reserva de Emergência', 5000.00, 3200.50, 100.00, '2027-12-31', '#4DE8B3');

-- 11. Ativos da Bolsa
INSERT INTO ativos_bolsa (usuario_id, ticker, nome_ativo, tipo, quantidade_cotas, preco_medio_cota, cotacao_atual, provento_mensal_cota)
VALUES
    ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'MXRF11', 'Maxi Renda FII', 'FII', 50, 10.20, 10.45, 0.1000),
    ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'ITUB4', 'Itaú Unibanco PN', 'ACAO', 15, 32.50, 35.10, 0.0176);

-- 12. Carteirinha RU, Recarga e Consumo
INSERT INTO carteirinhas_ru (id, usuario_id, saldo_atual, matricula_ru)
VALUES ('11eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 27.00, 'RU-2024018492');

INSERT INTO recargas_ru (carteirinha_id, conta_origem_id, valor)
VALUES ('11eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b1eebc99-9c0b-4ef8-bb6d-6bb9bd380a22', 30.00);

INSERT INTO consumos_ru (carteirinha_id, tipo_item, valor)
VALUES ('11eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'REFEICAO_COMPLETA', 3.00);

-- 13. Biblioteca e Multas
INSERT INTO livros_biblioteca (id, usuario_id, titulo, autor, codigo_exemplar, data_emprestimo, data_devolucao, status)
VALUES (
    '22eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    'Algoritmos: Teoria e Prática',
    'Thomas H. Cormen',
    'BC-9042',
    CURRENT_DATE - INTERVAL '10 days',
    CURRENT_DATE - INTERVAL '2 days',
    'ATRASADO'
);

INSERT INTO multas_biblioteca (usuario_id, livro_id, conta_pagamento_id, valor, justificativa, status)
VALUES (
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    '22eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    NULL,
    4.00,
    'Atraso de 2 dias na devolução',
    'PENDENTE'
);