<div align="center">
  <img src="frontend/public/logo.png" alt="MANNS Logo" width="100" />
  <h1>MANNS</h1>
  <p><strong>Plataforma Inteligente de Gestão Financeira e Acadêmica Universitária</strong></p>

  <p>
    <img src="https://img.shields.io/badge/Next.js_15-black?style=for-the-badge&logo=next.js&logoColor=white" alt="Next.js" />
    <img src="https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Tailwind_CSS_v4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white" alt="Tailwind" />
    <img src="https://img.shields.io/badge/PostgreSQL_16-316192?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL" />
    <img src="https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker" />
  </p>
</div>

---

## 📌 Visão Geral

O **MANNS** foi projetado para resolver os atritos financeiros e acadêmicos específicos da vida universitária. Diferente de gerenciadores financeiros convencionais, a plataforma integra:

- **Controle Orçamentário e Cartões:** Gestão visual de faturas, compras parceladas e tetos por categoria.
- **Gráficos Proporcionais em SVG Puro:** Donut chart nativo e interativo para leitura imediata da distribuição de despesas.
- **Ecossistema Universitário:** Controle de saldo e recargas de Carteirinha do RU (Restaurante Universitário) e prazos de devolução de livros da biblioteca.
- **Arquitetura Mobile-First:** Experiência otimizada para smartphones com Bottom Navigation Bar e navegação por drawers deslizantes.

---

## 🏗️ Arquitetura do Sistema

A aplicação segue uma arquitetura multicamadas orientada a microsserviços/módulos desacoplados:

\`\`\`
[ Web Client: Next.js 15 (Mobile-First / SSR) ]
                     │  (HTTP / REST API - JSON)
                     ▼
[ Core API: Backend (Business Logic & Auth) ]
                     │  (Connection Pool / SQL)
                     ▼
[ Relational Engine: PostgreSQL 16 (ACID & UUIDv4) ]
\`\`\`

### Diagrama Entidade-Relacionamento (MER)

O modelo relacional do banco de dados está documentado em formato Mermaid no diretório [`/database`](./database/README.md), garantindo integridade referencial rígida e suporte contábil a compras parceladas e faturas periódicas.

---

## 🚀 Como Executar Localmente

### Pré-requisitos
- [Git](https://git-scm.com/)
- [Node.js](https://nodejs.org/) (v20+)
- [Docker & Docker Compose](https://www.docker.com/)

### Passo a Passo

1. **Clone o repositório:**
   \`\`\`bash
   git clone https://github.com/seu-usuario/manns.git
   cd manns
   \`\`\`

2. **Inicie o banco de dados via Docker:**
   \`\`\`bash
   docker compose up -d
   \`\`\`
   *O PostgreSQL inicializará na porta `5432` já executando os scripts de DDL e seeds iniciais.*

3. **Inicie o Front-end:**
   \`\`\`bash
   cd frontend
   npm install
   npm run dev
   \`\`\`

4. **Acesse a aplicação:**
   Abra [http://localhost:3000](http://localhost:3000) no navegador (ou utilize a emulação mobile do DevTools).

---

## 💻 Stack Tecnológica

| Camada | Tecnologia | Propósito |
| :--- | :--- | :--- |
| **Front-end** | Next.js 15 (App Router) | Renderização híbrida e roteamento de alta performance |
| **Linguagem** | TypeScript | Tipagem estática estrita e consistência entre camadas |
| **Estilização** | Tailwind CSS v4 | Design system escuro, responsividade mobile-first |
| **Banco de Dados** | PostgreSQL 16 | Persistência transacional com tipos `NUMERIC` e chaves `UUID` |
| **Infraestrutura** | Docker Compose | Conteinerização e paridade entre ambientes de desenvolvimento e produção |

---

## 📄 Licença

Este projeto está sob a licença MIT. Consulte o arquivo [LICENSE](LICENSE) para obter detalhes.