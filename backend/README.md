# PlantCare — Backend

API backend do aplicativo **PlantCare**, construída com **NestJS** e **TypeScript**, utilizando **MySQL**, **Prisma ORM**, **Redis** e **Docker**.

---

## Stack Tecnológica

- **Runtime:** Node.js (v20.19+ / v22.12+ / v24)
- **Framework:** [NestJS v12](https://nestjs.com/) (`@nestjs/platform-express`)
- **Linguagem:** TypeScript (`strict: true`)
- **Banco de Dados:** MySQL *(em definição/configuração inicial)*
- **ORM:** Prisma ORM *(em definição/configuração inicial)*
- **Cache / Mensageria:** Redis *(em definição/configuração inicial)*
- **Containerização:** Docker & Docker Compose *(em definição/configuração inicial)*
- **Lint e Formatação:** Oxlint (`--type-aware`) e Prettier
- **Testes:** Jest e Supertest

---

## Pré-requisitos

- **Node.js** (versão 20.19+, 22.12+ ou 24+) e **npm**
- **Docker** e **Docker Compose** (recomendado para subir **MySQL** e **Redis** localmente) ou instâncias locais desses serviços

---

## Configuração Inicial

1. Instale as dependências dentro de `backend/`:

```bash
npm install
```

2. Configure as variáveis de ambiente em um arquivo `.env` na raiz de `backend/` (quando a infraestrutura for configurada):

```env
PORT=3000
DATABASE_URL="mysql://USER:PASSWORD@localhost:3306/plant_care"
REDIS_URL="redis://localhost:6379"
```

3. *(Quando Docker estiver configurado)* Suba os containers de banco e cache (MySQL e Redis):

```bash
docker compose up -d
```

4. *(Quando o Prisma estiver configurado)* Gere o client e execute as migrations:

```bash
npx prisma generate
npx prisma migrate dev
```

---

## Executando o Projeto

```bash
# Desenvolvimento
npm run start

# Desenvolvimento com watch mode
npm run start:dev

# Modo debug com watch mode
npm run start:debug

# Produção (após npm run build)
npm run build
npm run start:prod
```

Por padrão, o servidor escuta na porta definida em `PORT` (ou `3000`).

---

## Qualidade de Código e Testes

O backend segue **Clean Code** e os princípios **SOLID** como padrões de engenharia e manutenibilidade (detalhados em [./AGENTS.md](./AGENTS.md)), apoiados pelas ferramentas abaixo:

```bash
# Lint (oxlint com checagem de tipos)
npm run lint

# Formatação automática (Prettier)
npm run format

# Build de produção
npm run build

# Testes unitários
npm test

# Testes end-to-end (e2e)
npm run test:e2e

# Cobertura de testes
npm run test:cov
```

---

## Estrutura Atual

```text
backend/
├── src/
│   ├── app.controller.ts
│   ├── app.controller.spec.ts
│   ├── app.module.ts
│   ├── app.service.ts
│   └── main.ts
├── test/
│   ├── app.e2e-spec.ts
│   └── jest-e2e.json
├── AGENTS.md
├── package.json
└── tsconfig.json
```

---

## Documentação Relacionada

- Especificação do projeto: [../SPEC.md](../SPEC.md)
- Regras globais do repositório: [../GEMINI.md](../GEMINI.md)
- Instruções do agente para o backend: [./AGENTS.md](./AGENTS.md)
