export type CategoriaArtigo =
  | "reserva"
  | "planejamento"
  | "credito"
  | "investimentos"
  | "campus";

export type NivelArtigo = "Iniciante" | "Intermediário" | "Avançado";

export interface SecaoArtigo {
  titulo: string;
  paragrafos: string[];
}

export interface ArtigoEducacao {
  id: string;
  titulo: string;
  resumo: string;
  categoria: CategoriaArtigo;
  categoriaLabel: string;
  tag: string;
  tempoLeitura: string;
  tempoMinutos: number;
  nivel: NivelArtigo;
  destaque: boolean;
  fonte: string;
  bannerType: "image" | "gradient";
  imageUrl?: string;
  bannerColor?: string;
  iconType: "shield" | "chart" | "credit" | "trending" | "coins" | "campus";
  secoes: SecaoArtigo[];
  dicasPraticas: string[];
}

export const CATEGORIAS_EDUCACAO: {
  id: CategoriaArtigo;
  label: string;
}[] = [
  { id: "reserva", label: "Reserva de Emergência" },
  { id: "planejamento", label: "Planejamento" },
  { id: "credito", label: "Cartão de Crédito" },
  { id: "investimentos", label: "Investimentos" },
  { id: "campus", label: "Vida no Campus" },
];

export const ARTIGOS_EDUCACAO: ArtigoEducacao[] = [
  {
    id: "art-reserva",
    titulo:
      "Como montar sua reserva de emergência recebendo bolsa ou estágio",
    resumo:
      "Estratégia realista para construir seu colchão de segurança mesmo com renda estudantil limitada, evitando imprevistos acadêmicos.",
    categoria: "reserva",
    categoriaLabel: "Reserva de Emergência",
    tag: "RESERVA • SEGURANÇA FINANCEIRA",
    tempoLeitura: "5 min",
    tempoMinutos: 5,
    nivel: "Iniciante",
    destaque: true,
    fonte: "Guia MANNS de Finanças Estudantis",
    bannerType: "gradient",
    bannerColor: "from-[#0D3B2E] via-[#11312A] to-[#0D0B18]",
    iconType: "shield",
    secoes: [
      {
        titulo: "Por que a reserva vem antes de qualquer investimento",
        paragrafos: [
          "Quem depende de bolsa de permanência, iniciação científica ou salário de estágio convive com margem apertada no orçamento mensal. Um atraso de repasse, um notebook que precisa de manutenção antes da entrega do TCC ou uma passagem de emergência podem desorganizar todo o semestre se não houver liquidez imediata.",
          "A reserva de emergência não existe para multiplicar patrimônio rapidamente, mas para comprar tranquilidade. Ter o dinheiro separado impede que você recorra ao cheque especial, ao rotativo do cartão de crédito ou a empréstimos com familiares nos momentos críticos.",
        ],
      },
      {
        titulo: "Qual deve ser a meta para um estudante universitário",
        paragrafos: [
          "Enquanto profissionais CLT costumam mirar de 6 a 12 meses de custo de vida, para um universitário o objetivo inicial deve ser escalonado. Comece conquistando o primeiro marco de R$ 500,00 — valor suficiente para cobrir imprevistos cotidianos como consultas, reparos simples ou atrasos pontuais.",
          "Depois de atingir esse primeiro degrau, avance gradualmente para o equivalente a 3 meses das suas despesas essenciais reais (moradia, alimentação no RU, transporte e internet). Metas menores e alcançáveis evitam a frustração e mantêm a constância.",
        ],
      },
      {
        titulo: "Onde guardar e como automatizar os aportes",
        paragrafos: [
          "Sua reserva precisa cumprir duas regras absolutas: liquidez diária (você consegue resgatar no mesmo dia ou em até 1 dia útil) e baixíssimo risco. Boas opções são o Tesouro Selic, um CDB com liquidez diária que renda ao menos 100% do CDI em banco sólido ou cofrinhos com rendimento atrelado ao CDI.",
          "O segredo da consistência é inverter a ordem do mês: em vez de poupar apenas o que sobra no dia 28, transfira automaticamente entre 5% e 10% assim que a bolsa ou o estágio cair na conta. Mesmo R$ 40 ou R$ 80 por mês constroem o hábito e crescem com os juros compostos.",
        ],
      },
    ],
    dicasPraticas: [
      "Crie um cofrinho exclusivo chamado 'Reserva de Emergência' separado da sua conta de gastos do dia a dia.",
      "Defina uma mini-meta inicial de R$ 500 antes de pensar em objetivos maiores como troca de celular ou viagens.",
      "Programe a transferência para o mesmo dia em que sua bolsa ou bolsa-estágio é depositada.",
      "Jamais coloque a reserva de emergência em ações, fundos imobiliários ou criptomoedas por causa da volatilidade.",
    ],
  },
  {
    id: "art-50-30-20",
    titulo: "Regra 50-30-20 adaptada para a realidade universitária",
    resumo:
      "Como ajustar a divisão clássica do orçamento quando o aluguel da república ou o transporte consomem mais da metade da renda.",
    categoria: "planejamento",
    categoriaLabel: "Planejamento",
    tag: "PLANEJAMENTO • ORÇAMENTO PESSOAL",
    tempoLeitura: "6 min",
    tempoMinutos: 6,
    nivel: "Iniciante",
    destaque: true,
    fonte: "Núcleo de Educação Financeira Aplicada",
    bannerType: "gradient",
    bannerColor: "from-[#281645] via-[#1C1233] to-[#0D0B18]",
    iconType: "chart",
    secoes: [
      {
        titulo: "Entendendo o modelo tradicional e seus limites",
        paragrafos: [
          "Popularizada por Elizabeth Warren em estudos de orçamento doméstico, a regra 50-30-20 propõe dividir a renda líquida em três grandes blocos: 50% para necessidades básicas, 30% para desejos pessoais e estilo de vida, e 20% para metas financeiras, reserva ou quitação de dívidas.",
          "Na vida universitária brasileira, porém, é muito comum que moradia compartilhada, contas da casa e transporte já ocupem 60% ou até 65% da bolsa ou do estágio. Tentar seguir os 50% rigidamente gera culpa e faz muitos estudantes abandonarem o planejamento na segunda semana.",
        ],
      },
      {
        titulo: "Adaptando as fatias para 60-25-15 ou 70-20-10",
        paragrafos: [
          "O método continua valioso porque estabelece tetos proporcionais claros. Se seus custos fixos inevitáveis somam 65% da renda, recalibre temporariamente para 65-25-10 ou 70-20-10. O importante não é o número perfeito no papel, e sim preservar um percentual fixo destinado ao futuro.",
          "Dentro das necessidades entram aluguel/república, condomínio, energia, internet, transporte ao campus, créditos do RU e materiais obrigatórios. Já streaming compartilhado, cafés entre aulas, entregas por aplicativo e saídas no fim de semana pertencem ao bloco de estilo de vida.",
        ],
      },
      {
        titulo: "Revisão semanal em 5 minutos no planejamento",
        paragrafos: [
          "Em vez de olhar as contas apenas quando o saldo fica negativo, faça um check-in rápido toda sexta-feira antes do fim de semana. Olhar o quanto ainda resta no orçamento de lazer evita exageros por impulso e garante que a última semana do mês não vire aperto.",
          "Sempre que surgir um aumento na bolsa, um freela acadêmico ou reembolso, direcione ao menos metade do valor extra para o bloco dos 15%–20% de metas antes de elevar seu padrão de gastos.",
        ],
      },
    ],
    dicasPraticas: [
      "Mapeie primeiro todas as despesas fixas mensais na aba Planejamento para descobrir seu percentual real de necessidades.",
      "Se os custos essenciais passarem de 50%, adote a versão 65-25-10 até aumentar sua renda.",
      "Separe os gastos de fim de semana em um limite semanal para não gastar os 25%–30% nos primeiros dez dias do mês.",
      "Direcione bolsas extras, monitorias ou trabalhos pontuais prioritariamente para suas metas e reserva.",
    ],
  },
  {
    id: "art-cartao",
    titulo:
      "Cartão de crédito sem cair no rotativo: fechamento, vencimento e parcelamento",
    resumo:
      "Domine as datas do seu cartão, use a janela de compra a seu favor e entenda por que parcelar sem controle compromete os próximos semestres.",
    categoria: "credito",
    categoriaLabel: "Cartão de Crédito",
    tag: "CRÉDITO CONSCIENTE • GESTÃO DE FATURA",
    tempoLeitura: "7 min",
    tempoMinutos: 7,
    nivel: "Intermediário",
    destaque: false,
    fonte: "Observatório de Crédito Jovem",
    bannerType: "gradient",
    bannerColor: "from-[#3B1238] via-[#24102C] to-[#0D0B18]",
    iconType: "credit",
    secoes: [
      {
        titulo: "A diferença decisiva entre data de fechamento e vencimento",
        paragrafos: [
          "Muitos estudantes confundem o dia de fechamento com o dia de vencimento da fatura. O fechamento é a data em que o banco encerra a soma das compras do ciclo atual; todas as compras feitas a partir do dia seguinte entram automaticamente apenas na fatura do mês seguinte.",
          "O vencimento, por sua vez, é o prazo final para pagar a fatura já fechada. Comprar um livro técnico ou uma passagem logo após o dia de fechamento garante até 35 a 40 dias de fôlego antes que o dinheiro precise sair da conta — excelente ferramenta quando alinhada ao calendário da bolsa.",
        ],
      },
      {
        titulo: "Por que o rotativo e o parcelamento de fatura são armadilhas",
        paragrafos: [
          "Pagar apenas o mínimo da fatura ativa o crédito rotativo, uma das linhas de crédito mais caras do mercado financeiro brasileiro, com juros que ultrapassam facilmente 12% a 15% ao mês. Em poucos meses, uma fatura pequena dobra de tamanho.",
          "Mesmo com a regra que limita os juros totais do rotativo ao dobro do valor original da dívida, o estrago no seu fluxo mensal e no seu score de crédito continua severo. Se o orçamento apertar, é financeiramente muito melhor usar sua reserva de emergência para quitar 100% da fatura do que financiar o saldo.",
        ],
      },
      {
        titulo: "O efeito bola de neve das compras parceladas",
        paragrafos: [
          "Parcelar em 10x sem juros parece inofensivo porque a parcela isolada de R$ 45 cabe no mês atual. O risco acontece quando você empilha cinco ou seis parcelamentos diferentes: antes mesmo de o próximo mês começar, metade da sua renda já está comprometida.",
          "A boa prática universitária é somar todas as parcelas futuras já assumidas antes de confirmar qualquer novo parcelamento, mantendo o comprometimento total das faturas abaixo de 35% da sua renda líquida mensal.",
        ],
      },
      {
        titulo: "Como configurar o cartão para trabalhar a seu favor",
        paragrafos: [
          "Reduza manualmente o limite visível do aplicativo para um valor compatível com o que você realmente consegue pagar em um mês cheio, mesmo que o banco ofereça um teto muito mais alto. Isso neutraliza o chamado efeito ancoragem, que induz gastos maiores apenas por haver limite disponível.",
          "Sempre que possível, alinhe a data de vencimento do cartão para 2 a 5 dias após o depósito da sua renda principal ou bolsa, garantindo que o saldo esteja na conta antes do pagamento.",
        ],
      },
    ],
    dicasPraticas: [
      "Ajuste a data de vencimento do cartão para poucos dias depois do recebimento da bolsa ou salário.",
      "Concentre compras maiores nos dias imediatamente posteriores ao fechamento da fatura.",
      "Nunca acumule parcelas futuras cuja soma ultrapasse 35% da sua renda mensal.",
      "Pague sempre o valor integral da fatura; se faltar dinheiro, cubra com a reserva antes de entrar no rotativo.",
    ],
  },
  {
    id: "art-renda-fixa",
    titulo:
      "Renda Fixa na prática: Tesouro Selic, CDB 100% do CDI e Poupança",
    resumo:
      "Comparação objetiva entre as principais portas de entrada da renda fixa no Brasil, explicando liquidez, Imposto de Renda, IOF e proteção do FGC.",
    categoria: "investimentos",
    categoriaLabel: "Investimentos",
    tag: "RENDA FIXA • COMPARATIVO PRÁTICO",
    tempoLeitura: "6 min",
    tempoMinutos: 6,
    nivel: "Iniciante",
    destaque: true,
    fonte: "Cadernos de Gestão & Finanças",
    bannerType: "gradient",
    bannerColor: "from-[#0F3542] via-[#102436] to-[#0D0B18]",
    iconType: "trending",
    secoes: [
      {
        titulo: "Como funcionam CDI, Taxa Selic e a Caderneta de Poupança",
        paragrafos: [
          "A Taxa Selic é a taxa básica de juros da economia definida pelo Banco Central, enquanto o CDI acompanha a Selic de perto (geralmente cerca de 0,10 ponto percentual abaixo). Quando um título pós-fixado paga '100% do CDI', ele entrega praticamente a taxa básica atual.",
          "Já a poupança, sempre que a Selic está acima de 8,5% ao ano, rende apenas 0,5% ao mês mais a Taxa Referencial (TR) — ficando bem atrás de produtos simples que acompanham 100% do CDI mesmo após descontar impostos. Além disso, a poupança só credita rendimento na data de 'aniversário' mensal; se você sacar no 28º dia, perde todo o rendimento daquele ciclo.",
        ],
      },
      {
        titulo: "Tesouro Selic vs. CDB com liquidez diária",
        paragrafos: [
          "O Tesouro Selic é um título público emitido pelo Governo Federal, considerado o ativo de menor risco de crédito do país. Permite começar com valores acessíveis e acompanhar o rendimento diário com segurança soberana.",
          "O CDB (Certificado de Depósito Bancário) é emitido por bancos para captar recursos. CDBs de liquidez diária a 100% do CDI contam com proteção do FGC (Fundo Garantidor de Créditos) de até R$ 250 mil por CPF e instituição, e muitos bancos digitais permitem aplicar e resgatar a partir de R$ 1,00 a qualquer hora.",
        ],
      },
      {
        titulo: "Entendendo IOF e a tabela regressiva de Imposto de Renda",
        paragrafos: [
          "Nos primeiros 29 dias de qualquer aplicação em CDB ou Tesouro Direto incide o IOF sobre os rendimentos, começando alto no dia 1 e zerando completamente a partir do 30º dia. Já o Imposto de Renda recai exclusivamente sobre o lucro (nunca sobre o dinheiro que você depositou) seguindo alíquota regressiva: 22,5% até 180 dias, 20% até 360 dias, 17,5% até 720 dias e 15% acima de 720 dias.",
          "Mesmo pagando a alíquota máxima inicial de 22,5% sobre o lucro após o 30º dia, um CDB 100% do CDI ou Tesouro Selic já entrega rendimento líquido superior ao da poupança no mesmo período, tornando-os superiores tanto para reserva quanto para metas como troca de equipamento ou formatura.",
        ],
      },
    ],
    dicasPraticas: [
      "Troque a poupança por um CDB de liquidez diária >= 100% do CDI ou pelo Tesouro Selic para reserva e metas de curto prazo.",
      "Evite resgatar nos primeiros 30 dias sempre que possível para não pagar IOF sobre os juros.",
      "Confira antes de aplicar se o CDB possui resgate diário (D+0) e não vencimento travado em 2 ou 3 anos.",
      "Use o Simulador na aba Investimentos do MANNS para comparar o ganho real frente à poupança.",
    ],
  },
  {
    id: "art-bolsa",
    titulo:
      "Primeiros passos na Bolsa: FIIs, Ações e Dividendos para iniciantes",
    resumo:
      "O que realmente muda entre comprar cotas de fundos imobiliários e ações de empresas, como funciona a renda passiva mensal e os cuidados essenciais antes de investir.",
    categoria: "investimentos",
    categoriaLabel: "Investimentos",
    tag: "RENDA VARIÁVEL • BOLSA DE VALORES",
    tempoLeitura: "8 min",
    tempoMinutos: 8,
    nivel: "Intermediário",
    destaque: false,
    fonte: "Guia Acadêmico de Mercado de Capitais",
    bannerType: "gradient",
    bannerColor: "from-[#122B3E] via-[#131F36] to-[#0D0B18]",
    iconType: "coins",
    secoes: [
      {
        titulo: "O requisito obrigatório antes de entrar na Renda Variável",
        paragrafos: [
          "Antes de comprar sua primeira cota na B3, tenha sua reserva de emergência formada em renda fixa líquida. Na bolsa, o preço das cotas oscila diariamente conforme juros, resultados trimestrais e humor do mercado.",
          "Quem investe dinheiro de curto prazo em renda variável corre o risco de precisar sacar exatamente durante uma queda e transformar uma oscilação temporária em prejuízo definitivo. Renda variável é ferramenta para horizonte de longo prazo (acima de 3 a 5 anos).",
        ],
      },
      {
        titulo: "Fundos Imobiliários (FIIs) vs. Ações",
        paragrafos: [
          "Ao comprar cotas de um Fundo Imobiliário (FII), você se torna coproprietário de ativos como galpões logísticos, shoppings, lajes corporativas ou carteiras de títulos de crédito imobiliário (CRIs). Por lei, os FIIs distribuem ao menos 95% do lucro caixa semestral e, na prática, pagam proventos mensalmente — atualmente isentos de IR para pessoa física sob critérios legais vigentes.",
          "Ao comprar uma Ação, você passa a ser sócio de uma empresa real (bancos, elétricas, indústrias, varejo). Seu retorno vem da valorização da empresa no longo prazo e dos proventos distribuídos (dividendos e JCP), que costumam ter frequência trimestral, semestral ou anual.",
        ],
      },
      {
        titulo: "Como avaliar risco, diversificação e Dividend Yield",
        paragrafos: [
          "Muitos iniciantes escolhem ativos olhando apenas o maior Dividend Yield (percentual de provento pago em relação ao preço da cota). Um rendimento anormalmente alto muitas vezes sinaliza que a cota caiu forte por risco elevado, vacância de imóveis ou dívida excessiva da empresa.",
          "Diversificar significa não concentrar tudo em um único ticker ou setor. Combinar setores perenes (como energia elétrica, saneamento e bancos) com FIIs bem geridos e ETFs amplos reduz o impacto caso um ativo específico passe por dificuldades.",
        ],
      },
      {
        titulo: "Reinvestindo os primeiros proventos (efeito bola de neve)",
        paragrafos: [
          "No começo, receber R$ 1,50 ou R$ 12,00 por mês em proventos parece simbólico, mas marca uma virada psicológica importante: seu patrimônio começou a gerar fluxo próprio.",
          "Reinvestir integralmente cada dividendo recebido junto aos novos aportes mensais acelera o crescimento do número de cotas ao longo da graduação, criando uma base sólida para quando você ingressar no mercado de trabalho integral.",
        ],
      },
    ],
    dicasPraticas: [
      "Só invista na Bolsa dinheiro que você não precisará nos próximos anos e depois de montar sua reserva de emergência.",
      "Comece estudando empresas de setores previsíveis e FIIs com boa liquidez e histórico consistente.",
      "Nunca compre um ativo apenas porque o Dividend Yield atual parece muito alto; investigue os fundamentos.",
      "Acompanhe sua estimativa de proventos mensais na aba Investimentos do MANNS e reinvista os dividendos recebidos.",
    ],
  },
  {
    id: "art-custos-academicos",
    titulo:
      "Controle de custos acadêmicos: RU, transporte, xerox e livros sem estourar o mês",
    resumo:
      "Pequenas decisões cotidianas no campus representam até 40% do orçamento discente. Veja como gerenciar cada centavo da vida universitária.",
    categoria: "campus",
    categoriaLabel: "Vida no Campus",
    tag: "VIDA UNIVERSITÁRIA • ECONOMIA PRÁTICA",
    tempoLeitura: "5 min",
    tempoMinutos: 5,
    nivel: "Iniciante",
    destaque: false,
    fonte: "Revista Brasileira de Finanças (FEA-USP)",
    bannerType: "image",
    imageUrl:
      "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?q=80&w=1200&auto=format&fit=crop",
    iconType: "campus",
    secoes: [
      {
        titulo: "O ralo invisível dos microgastos entre as aulas",
        paragrafos: [
          "Raramente um estudante perde o controle do orçamento por uma única grande compra planejada; na maioria das vezes, o desequilíbrio vem de dezenas de pequenos gastos repetidos: um café na cantina de R$ 8, um lanche rápido de R$ 18, uma corrida por aplicativo em dia de chuva e cópias de última hora.",
          "Quando somados ao longo de 22 dias letivos, esses 'microgastos invisíveis' facilmente ultrapassam R$ 350 a R$ 450 por mês — valor que frequentemente equivale a quase metade de uma bolsa universitária.",
        ],
      },
      {
        titulo: "RU, bibliotecas e benefícios estudantis como alavanca",
        paragrafos: [
          "O Restaurante Universitário (RU) é uma das maiores políticas de economia direta para graduandos. Trocar apenas 4 refeições comerciais na semana pelo RU pode gerar uma economia superior a R$ 300 mensais, sem abrir mão de refeições completas e balanceadas.",
          "Antes de comprar um livro caro ou imprimir apostilas inteiras, verifique o acervo físico e digital da biblioteca da sua instituição, utilize a cota gratuita de impressão do departamento quando disponível e combine compras coletivas de materiais com colegas de turma.",
        ],
      },
      {
        titulo: "Planejamento de início de semestre e controle de prazos",
        paragrafos: [
          "Despesas acadêmicas têm sazonalidade previsível: março e agosto concentram matrículas, passagens, livros e materiais de laboratório. Separar uma pequena parcela mensal ao longo do semestre para essas despesas evita apertos na virada do período letivo.",
          "Acompanhar datas de devolução na biblioteca também protege o bolso: evitar multas por atraso e manter a carteirinha do RU recarregada com antecedência garante previsibilidade até o próximo depósito da bolsa.",
        ],
      },
    ],
    dicasPraticas: [
      "Recarregue sua carteirinha do RU no início do mês pelo Hub Acadêmico já contando as refeições das semanas de aula.",
      "Renove seus livros emprestados com pelo menos 2 dias de antecedência para zerar gastos com multas.",
      "Leve garrafa de água reutilizável e lanches práticos da república para evitar compras caras nas cantinas.",
      "Use repositórios institucionais e bibliotecas antes de comprar livros novos, priorizando edições usadas quando necessário.",
    ],
  },
];
