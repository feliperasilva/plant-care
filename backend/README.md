# PlantCare — Backend

API REST do aplicativo **PlantCare**, construída com **NestJS v12** e **TypeScript**, utilizando **MySQL**, **Prisma ORM**, **Redis**, **Docker** e observabilidade com **Prometheus + Grafana**.

---

## Stack Tecnológica

- **Runtime:** Node.js (v24+ recomendado para suporte nativo a `require(esm)` no Jest)
- **Framework:** [NestJS v12](https://nestjs.com/) (`@nestjs/platform-express`)
- **Linguagem:** TypeScript (`strict: true`)
- **Banco de Dados & ORM:** MySQL 8.4 + Prisma ORM (`prisma/schema.prisma`)
- **Cache:** Redis 7 (`CachePort` / `RedisCacheService`)
- **Validação & Contratos:** Zod (`ZodValidationPipe`) + OpenAPI/Swagger (`/api/docs`)
- **Integrações Externas:**
  - **Pl@ntNet API v2** — identificação de plantas por foto (`PLANTNET_API_KEY`)
  - **Open-Meteo** — previsão meteorológica e geocoding (sem necessidade de API key)
- **Observabilidade:** `/api/health`, `/api/metrics` (Prometheus) e Grafana
- **Qualidade & Testes:** Oxlint (`--type-aware`), Prettier, Jest 30 e Supertest

---

## Pré-requisitos

- **Node.js** `>= 24.9` e **npm**
- **Docker** e **Docker Compose**

---

## Configuração Inicial

1. Instale as dependências dentro de `backend/`:

```bash
npm install
```

2. Copie `.env.example` para `.env` e ajuste as variáveis conforme necessário (por exemplo `PLANTNET_API_KEY` para identificação por foto):

```bash
cp .env.example .env
```

3. Suba os containers de infraestrutura via Docker Compose:

```bash
docker compose up -d
```

Serviços disponíveis localmente:
- **MySQL:** `localhost:13306`
- **Redis:** `localhost:6379`
- **Mailpit (SMTP / Web UI):** `localhost:1025` / `http://localhost:8025`
- **Prometheus:** `http://localhost:9090`
- **Grafana:** `http://localhost:3001`

4. Gere o Prisma Client e aplique as migrations:

```bash
npx prisma generate
npx prisma migrate dev
```

---

## Executando o Projeto

```bash
# Desenvolvimento (watch mode)
npm run start:dev

# Produção (após npm run build)
npm run build
npm run start:prod
```

- **Base URL da API:** `http://localhost:3000/api`
- **Swagger UI:** `http://localhost:3000/api/docs`

---

## Módulos e Endpoints Principais

| Módulo | Rota Base | Responsabilidade |
| :--- | :--- | :--- |
| `auth` | `/api/auth` | Registro/login de clientes, JWT + refresh token, recuperação de senha, verificação de e-mail e cadastro de floricultura em 2 etapas (`X-Florist-Draft-Token`) |
| `profile` | `/api/profile` | Perfil do cliente, preferências (`locationEnabled`, `notificationsEnabled`, `temperatureUnit`) e solicitação de exclusão de conta |
| `plants` | `/api/plants` | CRUD de plantas do cliente, status de saúde e identificação por imagem via **Pl@ntNet** (`POST /identify`, `POST /:id/identify`) |
| `care` | `/api/plants/:plantId/...`, `/api/care/...` | Histórico de cuidados realizados (`CareLog`), agendamentos recorrentes (`CareSchedule`) e tarefas de hoje + atrasadas |
| `evolution` | `/api/plants/:plantId/evolution-entries`, `/api/evolution-entries` | Diário cronológico de evolução com upload/remoção de foto (`JPG`, `PNG`, `WEBP` até 10 MB) |
| `discovery` | `/api/florists` | Descoberta pública paginada e alfabética, busca por nome, perfil público (WhatsApp + endereço para mapa), catálogo e seguir/deixar de seguir |
| `home` | `/api/home` | Agregador da tela inicial do cliente (saudação, resumo do jardim, tarefas de hoje/atrasadas, floriculturas, clima e recomendação pendente) |
| `weather` | `/api/weather` | Clima atual, previsão multi-dia e alerta de chuva via **Open-Meteo** |
| `health` | `/api/health` | Status da aplicação, MySQL e Redis |
| `metrics` | `/api/metrics` | Métricas HTTP e de runtime no formato Prometheus |

---

## Qualidade de Código e Testes

```bash
npm run format      # Formatação com Prettier
npm run lint        # Oxlint com checagem de tipos
npm run build       # Compilação TypeScript (nest build)
npm test            # Testes unitários (*.spec.ts)
npm run test:e2e    # Testes end-to-end (requer MySQL e Redis ativos)
npm run test:cov    # Cobertura de testes
```

---

## Estrutura de Pastas

```text
backend/
├── docs/
│   └── ARCHITECTURE.md       # Decisões técnicas, contratos, cache, timezone e integrações
├── monitoring/               # Configurações Prometheus e Grafana
├── prisma/
│   ├── migrations/           # Histórico de migrations MySQL
│   └── schema.prisma
├── src/
│   ├── common/               # Contratos (ports), filtros globais e pipes Zod
│   ├── config/               # Leitura tipada de variáveis de ambiente
│   ├── infrastructure/       # Adaptadores Prisma, Redis, SMTP (Mail) e Storage local
│   └── modules/              # auth, profile, plants, care, evolution, discovery, home, weather, health, metrics
├── test/                     # Suítes end-to-end (*.e2e-spec.ts)
├── .env.example
├── AGENTS.md
├── docker-compose.yml
└── README.md
```

---

## Documentação Relacionada

- **Arquitetura e Decisões Técnicas:** [./docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)
- **Especificação do Produto:** [../SPEC.md](../SPEC.md)
- **Regras do Backend (Agente):** [./AGENTS.md](./AGENTS.md)
- **Regras Globais:** [../GEMINI.md](../GEMINI.md)
