# PlantCare — Smart Plant Care Assistant

## 1. Título e Descrição

**PlantCare** é uma aplicação full-stack para gerenciamento de plantas, rotinas de cuidado (rega, poda, adubação), diário de evolução com fotos, acompanhamento climático e descoberta de floriculturas. O sistema resolve a dificuldade de manter cuidados recorrentes e personalizados para diferentes espécies em um único fluxo web e mobile, com API REST observável e deploy automatizado em containers.

---

## 2. Equipe

| Integrante | GitHub | Camada Principal |
| :--- | :--- | :--- |
| **Felipe Romero** | `@feliperasilva` | Backend (NestJS/Prisma/MySQL/Redis), Infraestrutura Docker/Nginx, CI/CD e Deploy |
| **Paulo Ricardo** | `@PauloRC0` | Frontend (React Native + Expo: tema, componentes de UI, telas de Auth e Home, EAS) |
| **Ryon Xavier** | `@Ryonxl` | Frontend (componentes, assets, tipagem web, documentação `frontend/AGENTS.md` e CI) |

---

## 3. Endereços em Produção

- **Aplicação Web (HTTPS):** https://nginx-production-a88abef9.up.railway.app
- **Healthcheck da API (HTTPS):** https://nginx-production-a88abef9.up.railway.app/api/health
- **Monitoramento (Prometheus / Grafana):** disponível no ambiente Docker Compose local (`http://localhost:9090` e `http://localhost:3001`) com coleta em `/api/metrics`.

---

## 4. Arquitetura

A aplicação é dividida em camadas isoladas por containers, com o **Nginx** atuando como **única porta pública** (proxy reverso) em produção:

```mermaid
flowchart LR
    User["Usuário / Browser (HTTPS)"] --> RailwayEdge["Railway Edge Proxy (TLS + Redirect HTTP -> HTTPS)"]
    RailwayEdge --> Nginx["Nginx (Proxy Reverso - Porta Pública Única)"]
    Nginx -->|"/ (Web)"| Frontend["Frontend (Expo Web Server :8081)"]
    Nginx -->|"/api/* (Balanceado)"| Backend1["Backend Réplica 1 (NestJS :3000)"]
    Nginx -->|"/api/* (Balanceado)"| Backend2["Backend Réplica 2 (NestJS :3000)"]
    Backend1 --> MySQL[("MySQL 8.4 (Volume mysql_data)")]
    Backend2 --> MySQL
    Backend1 --> Redis[("Redis 7 (Volume redis_data)")]
    Backend2 --> Redis
    Backend1 --> Uploads[("Volume backend_uploads")]
    Backend2 --> Uploads
    Prometheus["Prometheus (:9090)"] -->|"/api/metrics"| Backend1
    Grafana["Grafana (:3001)"] --> Prometheus
```

| Serviço | Função |
| :--- | :--- |
| **`nginx`** | Proxy reverso e única porta pública da stack; encaminha `/` para o frontend e `/api/` para o backend. |
| **`frontend`** | Aplicação React Native + Expo exportada para web (`output: "server"`) servida via `expo serve`. |
| **`backend`** | API REST em NestJS com autenticação JWT/Google, regras de negócio, Swagger (`/api/docs`), `/api/health` e `/api/metrics`. |
| **`mysql`** | Banco de dados relacional principal gerenciado via Prisma ORM, com persistência no volume `mysql_data`. |
| **`redis`** | Cache (ex.: previsão climática) e suporte à infraestrutura do backend, com volume `redis_data`. |
| **`mailpit`** *(dev)* | Servidor SMTP fake para captura e inspeção de e-mails em desenvolvimento e testes E2E. |
| **`prometheus`** *(desejável)* | Coleta periódica de métricas HTTP e de runtime expostas em `/api/metrics`. |
| **`grafana`** *(desejável)* | Painéis visuais pré-provisionados consumindo métricas do Prometheus. |

---

## 5. Tecnologias e Versões

| Camada | Tecnologia / Imagem | Versão |
| :--- | :--- | :--- |
| **Runtime** | Node.js / `node:24-alpine3.21` | `24` (Alpine `3.21`) |
| **Linguagem** | TypeScript | `^6.0.2` (backend) / `~6.0.3` (frontend) |
| **Backend** | NestJS (`@nestjs/core`) | `^12.0.1` |
| **ORM** | Prisma (`prisma` / `@prisma/client`) | `^7.10.1` |
| **Frontend** | Expo / React Native / React | `~58.1.1` / `0.88.1` / `19.3.0` |
| **Proxy Reverso** | `nginxinc/nginx-unprivileged` | `1.27-alpine` |
| **Banco de Dados** | `mysql` | `8.4` |
| **Cache** | `redis` | `7-alpine` |
| **E-mail (Dev/CI)** | `axllent/mailpit` | `v1.21.8` |
| **Monitoramento** | `prom/prometheus` / `grafana/grafana` | `v2.55.1` / `11.4.0` |

---

## 6. Pré-requisitos

Instale as ferramentas abaixo antes de executar o projeto localmente:

- **WSL2** (no Windows, recomendado Ubuntu)
- **Docker** e **Docker Compose** (v2+, integrado ao WSL2 ou Docker Desktop)
- **Git**
- *(Opcional para desenvolvimento híbrido fora do Docker)* **Node.js 24+** e **npm**

---

## 7. Como Rodar em Desenvolvimento

### Passo a passo com a stack completa em containers

1. **Clone o repositório:**
   ```bash
   git clone https://github.com/feliperasilva/plant-care.git
   cd plant-care
   ```

2. **Crie os arquivos `.env` a partir dos exemplos:**
   ```bash
   cp .env.example .env
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   ```

3. **Suba toda a stack com um único comando** (inclui `mysql`, `redis`, execução automática das migrations via `migrate`, `backend` escalável com `--scale backend=2`, `frontend`, `nginx`, `prometheus` e `grafana`):
   ```bash
   docker compose up -d --build
   ```
   *(Para subir com 2 réplicas do backend: `docker compose up -d --build --scale backend=2`. Para incluir o `mailpit` e expor portas locais de debug com o override de desenvolvimento:)*
   ```bash
   docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --build
   ```

4. **Verifique se os containers estão saudáveis (`healthy`):**
   ```bash
   docker compose ps
   ```

**O que esperar e onde acessar:**
- **Aplicação Web (via Nginx):** `http://localhost`
- **Healthcheck da API:** `http://localhost/api/health` (JSON com `status: "ok"`, `mysql: "up"`, `redis: "up"`)
- **Documentação Swagger:** `http://localhost/api/docs`
- **Mailpit (caixa de e-mails de dev):** `http://localhost:8025`
- **Prometheus:** `http://localhost:9090`
- **Grafana:** `http://localhost:3001` (usuário `admin` / senha `admin`)

> **Modo híbrido (sem Docker no código):** se preferir rodar NestJS e Expo com hot-reload na máquina, suba apenas `mysql`, `redis` e `mailpit` (`docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d mysql redis mailpit`) e rode `npm run start:dev` em `backend/` e `npm start` em `frontend/`.

---

## 8. Variáveis de Ambiente

Os arquivos `.env` ficam **fora do Git** (listados no `.gitignore`). Para configurá-los, copie cada `.env.example` correspondente:

- Raiz (Docker Compose): `cp .env.example .env`
- Backend local: `cp backend/.env.example backend/.env`
- Frontend local: `cp frontend/.env.example frontend/.env`

| Variável | Função | Exemplo (sem valores reais) |
| :--- | :--- | :--- |
| `NGINX_HTTP_PORT` | Porta HTTP pública do Nginx no host | `80` |
| `BACKEND_IMAGE` / `FRONTEND_IMAGE` / `NGINX_IMAGE` | Imagens do GHCR usadas no Compose de produção | `ghcr.io/<owner>/plant-care-backend:latest` |
| `NODE_ENV` | Ambiente de execução da API | `development` / `production` |
| `PORT` | Porta interna do serviço (Backend `3000`, Nginx `8080`) | `3000` |
| `CORS_ORIGIN` | Origens permitidas no CORS | `https://seu-dominio.up.railway.app` |
| `APP_BASE_URL` | URL base usada em links de e-mail e redirecionamentos | `https://seu-dominio.up.railway.app` |
| `EXPO_PUBLIC_API_URL` | URL base da API consumida pelo frontend | `/api` (container) ou `http://localhost:3000/api` |
| `MYSQL_ROOT_PASSWORD` | Senha do usuário root do MySQL | `change_me_root_password` |
| `MYSQL_DATABASE` | Nome do banco MySQL | `plant_care` |
| `MYSQL_USER` / `MYSQL_PASSWORD` | Credenciais da aplicação no MySQL | `plantcare` / `change_me_db_password` |
| `DATABASE_URL` | String de conexão Prisma/MySQL | `mysql://plantcare:pass@mysql:3306/plant_care` |
| `REDIS_URL` | String de conexão do Redis | `redis://redis:6379` |
| `JWT_ACCESS_SECRET` | Chave de assinatura dos tokens JWT (mín. 32 caracteres) | `change_me_min_32_characters_secret` |
| `JWT_ACCESS_EXPIRES_IN` / `REFRESH_TOKEN_TTL_DAYS` | Expiração do access token e refresh token | `15m` / `7` |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_SECURE` | Configuração de servidor SMTP (`mailpit` em dev) | `mailpit` / `1025` / `false` |
| `SMTP_USER` / `SMTP_PASS` / `SMTP_FROM` | Autenticação e remetente SMTP | `no-reply@plantcare.local` |
| `PLANTNET_API_KEY` | Chave opcional da API Pl@ntNet para identificação de plantas | `your_plantnet_api_key` |
| `GRAFANA_ADMIN_USER` / `GRAFANA_ADMIN_PASSWORD` | Credenciais de acesso ao painel Grafana | `admin` / `change_me_grafana_password` |

---

## 9. Como Rodar em Produção

Diferenças do ambiente de produção ([docker-compose.prod.yml](file:///wsl.localhost/Ubuntu-26.04/home/felipe_romero/plant-care/docker-compose.prod.yml)) em relação ao desenvolvimento ([docker-compose.dev.yml](file:///wsl.localhost/Ubuntu-26.04/home/felipe_romero/plant-care/docker-compose.dev.yml)):

- **Porta única:** apenas o `nginx` expõe portas no host; `mysql`, `redis`, `backend`, `frontend`, `prometheus` e `grafana` ficam isolados na rede interna `plantcare_net`.
- **Sem build local nem Mailpit:** consome imagens pré-construídas do GHCR (`BACKEND_IMAGE`, `FRONTEND_IMAGE`, `NGINX_IMAGE`) e não sobe o container `mailpit`.
- **Validação estrita de segredos:** variáveis críticas (`MYSQL_ROOT_PASSWORD`, `MYSQL_PASSWORD`, `JWT_ACCESS_SECRET`, `CORS_ORIGIN`, `APP_BASE_URL`, `GRAFANA_ADMIN_PASSWORD`, etc.) são obrigatórias — o Compose recusa iniciar sem elas.
- **Execução em produção:**
  ```bash
  docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d
  ```

---

## 10. Pipeline de CI/CD

O pipeline está definido em [.github/workflows/ci-cd.yml](file:///wsl.localhost/Ubuntu-26.04/home/felipe_romero/plant-care/.github/workflows/ci-cd.yml) e dispara em **Pull Requests** e **pushes na branch `main`** (além de execução manual via `workflow_dispatch`):

1. **`backend-test`:** instala dependências, gera Prisma Client, roda linter (`oxlint`), build (`nest build`) e testes unitários (`npm test`).
2. **`frontend-test`:** instala dependências, roda linter do Expo (`npx expo lint`) e verificação de tipos (`npx tsc --noEmit`).
3. **`integration-test`:** sobe `mysql:8.4`, `redis:7-alpine` e `axllent/mailpit:v1.21.8`, valida os arquivos `docker-compose` (`dev` e `prod`), aplica `prisma migrate deploy` e executa todas as suítes E2E (`npm run test:e2e`).
4. **`build-and-push`:** constrói as imagens Docker de `backend`, `frontend` e `nginx`; em PRs apenas valida o build e, em pushes na `main`, publica no **GHCR** (`ghcr.io/<owner>/plant-care-*`) com tags `latest` e `<sha>`.
5. **`deploy`:** (na `main`, quando `RAILWAY_DEPLOY_ENABLED=true`) usa a Railway CLI para acionar redeploy dos serviços `backend`, `frontend` e `nginx`.
6. **`post-deploy-test`:** aguarda o rollout e valida automaticamente o redirecionamento **HTTP → HTTPS** (`301`/`308`), o endpoint `/api/health` (`200`) e a raiz do frontend (`200`).

---

## 11. Testes

### Backend (`backend/`)
- **Testes unitários:** cobrem regras de serviços, configurações e controllers:
  ```bash
  cd backend && npm test
  ```
- **Testes de integração / E2E (11 suítes):** cobrem `/api/health`, `/api/metrics`, autenticação (incluindo fluxo SMTP com Mailpit e Google OAuth), plantas, cuidados, evolução, clima, home, perfil e descoberta de floriculturas. Requer `mysql`, `redis` e `mailpit` ativos:
  ```bash
  docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d mysql redis mailpit
  cd backend && npm run test:e2e
  ```

### Frontend (`frontend/`)
- **Lint e checagem de tipos TypeScript:**
  ```bash
  cd frontend && npx expo lint && npx tsc --noEmit
  ```

---

## 12. Deploy

- **Plataforma:** **Railway** (serviços em containers dentro do mesmo projeto conectados por rede privada `*.railway.internal`).
- **Isolamento e Rede:** `mysql` (com volume persistente), `redis`, `backend` (com volume em `/app/uploads`) e `frontend` operam apenas na rede privada sem domínio público. Apenas o serviço `nginx` possui domínio público habilitado.
- **HTTPS e Redirecionamento:** o edge proxy do Railway gerencia o certificado TLS/HTTPS automaticamente no domínio `*.up.railway.app` e redireciona requisições HTTP para HTTPS (`301`/`308`), repassando `X-Forwarded-Proto` ao Nginx.
- **Secrets e Variables no GitHub Actions:**
  - Secret: `RAILWAY_TOKEN`
  - Variables: `RAILWAY_DEPLOY_ENABLED`, `RAILWAY_PUBLIC_URL`
  - Token nativo usado para push no GHCR: `GITHUB_TOKEN`

---

## 13. Como Provocar as Falhas e Tabela de Falhas (Sistemas Distribuídos)

### Como provocar as falhas

Com a stack rodando via `docker compose up -d --build`:

1. Liste os containers em execução para identificar os nomes exatos das réplicas do `backend`:
   ```bash
   docker compose ps
   ```
2. Simule a queda de **uma réplica do backend** enquanto navega ou consulta `http://localhost/api/health`:
   ```bash
   docker stop <nome-da-replica-backend>
   ```
3. Simule a queda de **todas as réplicas do backend**:
   ```bash
   docker compose stop backend
   # Para religar:
   docker compose start backend
   ```
4. Simule a queda do **MySQL**, **Redis**, **Frontend** ou **Nginx**:
   ```bash
   docker compose stop mysql && docker compose start mysql
   docker compose stop redis && docker compose start redis
   docker compose stop frontend && docker compose start frontend
   docker compose stop nginx && docker compose start nginx
   ```

### Tabela de falhas

| Componente que cai | O usuário percebe? | Como o sistema reage | Dados perdidos | Como demonstramos |
| :--- | :--- | :--- | :--- | :--- |
| **Uma réplica do `backend`** | **Não** | O `nginx` encaminha as requisições para a outra réplica saudável (`proxy_next_upstream`); o Docker reinicia a réplica que caiu (`restart: unless-stopped`). | **Nenhum**, porque o backend é stateless (JWT + MySQL/Redis externos). | `docker stop <nome-da-replica>` enquanto alguém usa o app ou consulta `/api/health`. |
| **Todas as réplicas do `backend`** | **Sim:** requisições à API falham (`502`/`503`) e o frontend exibe mensagem amigável. | O `frontend` e o `nginx` continuam no ar; as réplicas do backend reiniciam automaticamente. | **Nenhum** (dados no `mysql` e arquivos no volume `backend_uploads`). | `docker compose stop backend`, testar o app e depois `docker compose start backend`. |
| **`frontend` (Expo Web)** | **Sim:** a interface web sai do ar (`502` no Nginx). | Ponto único de falha na camada web nesta arquitetura (declarado como limitação); `/api/*` continua respondendo. | **Nenhum** | `docker compose stop frontend` e explicar que múltiplas réplicas do frontend eliminariam esse ponto único. |
| **`nginx` (Proxy Reverso)** | **Sim:** toda a aplicação fica inacessível externamente. | Ponto único de falha na borda nesta arquitetura (declarado como limitação); containers internos continuam saudáveis. | **Nenhum** | `docker compose stop nginx` e explicar como um Load Balancer gerenciado/DNS redundante eliminaria esse ponto único. |
| **`mysql` (Banco de Dados)** | **Sim:** leituras e gravações falham; `/api/health` reporta `degraded` (`mysql: "down"`). | O backend responde erro controlado (HTTP 500/503) sem travar o processo e reconecta automaticamente quando o banco volta. | **Nenhum**, graças ao volume persistente `mysql_data`. | `docker compose stop mysql`, tentar uma operação, depois `docker compose start mysql` e mostrar os dados intactos. |
| **`redis` (Cache)** | **Não** (degradação graciosa) | O `RedisCacheService` captura falhas de conexão, registra warning nos logs e retorna cache miss (`null`), mantendo o backend operacional e reconectando quando o Redis volta; `/api/health` reporta `degraded`. | **Nenhum** (apenas cache temporário; persistência AOF no volume `redis_data`). | `docker compose stop redis`, usar o app normalmente e mostrar os logs + retorno automático com `docker compose start redis`. |

---

## 14. Monitoramento

- **O que é coletado:** o backend expõe métricas no formato Prometheus em `GET /api/metrics` (via `prom-client`), incluindo métricas padrão de runtime Node.js (CPU, memória, event loop) e métricas HTTP/aplicação.
- **Armazenamento e Visualização:**
  - **Prometheus (`prom/prometheus:v2.55.1`):** realiza scrape a cada 15s em `backend:3000/api/metrics` ([prometheus.yml](file:///wsl.localhost/Ubuntu-26.04/home/felipe_romero/plant-care/backend/monitoring/prometheus/prometheus.yml)).
  - **Grafana (`grafana/grafana:11.4.0`):** provisiona automaticamente o datasource Prometheus e dashboards em `backend/monitoring/grafana/`.
- **Como acessar localmente (dev):** `http://localhost:9090` (Prometheus) e `http://localhost:3001` (Grafana).

---

## 15. Decisões Técnicas

- **Imagens Alpine enxutas e versões fixadas (`node:24-alpine3.21`, `nginxinc/nginx-unprivileged:1.27-alpine`, `mysql:8.4`, `redis:7-alpine`):** reduzem superfície de ataque, evitam quebras por atualização automática (`latest`) e mantêm builds multi-stage leves com usuário não-root.
- **Compose único na raiz dividido em `base` + `dev` + `prod`:** permite que `nginx` atue como proxy reverso na mesma rede de `frontend` e `backend` sem duplicar definições comuns entre ambientes.
- **Nginx parametrizado via `templates/default.conf.template`:** permite usar a mesma imagem `nginx` tanto no Docker Compose local (`backend:3000`) quanto no Railway (`backend.railway.internal:3000` e `PORT` dinâmico).
- **O que faríamos diferente:** configurar um `resolver` dinâmico ou aguardar explicitamente a estabilização do backend antes do redeploy do Nginx no Railway para eliminar completamente o cache de IP em restarts parciais; além disso, separar o deploy de produção com um servidor SMTP dedicado já provisionado desde o início.

---

## 16. Problemas Encontrados e Soluções

1. **`frontend/.env` versionado no Git:**
   - *Problema:* `frontend/.gitignore` ignorava apenas `.env*.local`, fazendo com que `frontend/.env` fosse rastreado no repositório.
   - *Solução:* removido do índice com `git rm --cached frontend/.env`, atualizado [frontend/.gitignore](file:///wsl.localhost/Ubuntu-26.04/home/felipe_romero/plant-care/frontend/.gitignore) e criado [frontend/.env.example](file:///wsl.localhost/Ubuntu-26.04/home/felipe_romero/plant-care/frontend/.env.example).

2. **Falha no teste E2E de autenticação no CI (`connect ECONNREFUSED 127.0.0.1:8025`):**
   - *Problema:* o teste [auth.e2e-spec.ts](file:///wsl.localhost/Ubuntu-26.04/home/felipe_romero/plant-care/backend/test/auth.e2e-spec.ts) consulta a API HTTP do Mailpit na porta `8025` para validar o token enviado via SMTP, e o workflow só subia MySQL e Redis.
   - *Solução:* adicionado o serviço `mailpit` (`axllent/mailpit:v1.21.8`) na seção `services:` do job `integration-test` em [.github/workflows/ci-cd.yml](file:///wsl.localhost/Ubuntu-26.04/home/felipe_romero/plant-care/.github/workflows/ci-cd.yml).

3. **Timeout no Nginx ao acessar `/api/health` no Railway (`upstream timed out 110`):**
   - *Problema:* após atualizar variáveis de ambiente do `backend` no Railway, o container do backend recebeu um novo IP interno, mas o Nginx manteve o IP antigo em cache DNS.
   - *Solução:* realizado redeploy do serviço `nginx` após o `backend` e garantido no job `deploy` do pipeline que o `nginx` seja reiniciado após `backend` e `frontend`.

4. **Erro `P1001` ao rodar `prisma migrate deploy` localmente contra o Railway:**
   - *Problema:* tentativa de conexão usando `mysql.railway.internal` (DNS privado acessível apenas dentro do Railway) a partir da máquina local.
   - *Solução:* habilitado temporariamente o acesso público no MySQL do Railway para rodar as migrations via `MYSQL_PUBLIC_URL`, mantendo `MYSQL_URL` (rede privada) para o `backend`.

5. **Status `504` no `Post-Deploy Smoke Test` ao checar a raiz do frontend (`/`):**
   - *Problema:* no pipeline pós-deploy, a verificação de `/api/health` possuía retries, mas a checagem de `/` executava uma única requisição logo em seguida, falhando com `504` enquanto o container do `frontend` ainda finalizava o rollout no Railway.
   - *Solução:* adicionado `sleep 20` antes do redeploy do `nginx` no job `deploy` e reutilizada a função de retry (`wait_for_200`, até 18 tentativas a cada 10s) também para a verificação do frontend em [.github/workflows/ci-cd.yml](file:///wsl.localhost/Ubuntu-26.04/home/felipe_romero/plant-care/.github/workflows/ci-cd.yml).

---

## 17. Custos e Limpeza

- **O que consome recursos na nuvem (Railway):**
  - Os serviços ativos em execução contínua (`nginx`, `frontend`, `backend`, `mysql`, `redis`), os volumes persistentes (`MySQL` e `/app/uploads`) e eventual tráfego de saída público (`egress`, caso o Public Networking do MySQL seja mantido ativo).
- **Como desligar / limpar:**
  - **Localmente (Docker Compose):**
    ```bash
    docker compose -f docker-compose.yml -f docker-compose.dev.yml down       # para containers mantendo dados
    docker compose -f docker-compose.yml -f docker-compose.dev.yml down -v    # remove também os volumes
    ```
  - **No Railway:**
    - Desabilitar o Public Networking do MySQL após aplicar migrations (evita `egress` desnecessário).
    - Pausar ou remover os serviços/projeto em **Project Settings → Danger → Delete Project** quando encerrar a avaliação.

---

## 18. Contribuição de Cada Integrante

- **Felipe Romero (`@feliperasilva`):** arquitetura e implementação completa do backend em NestJS (módulos de autenticação, plantas, cuidados, evolução, clima, floriculturas, saúde e métricas), criação dos Dockerfiles (`backend`, `frontend`, `nginx`), configuração do Docker Compose (`dev` e `prod`), pipeline completo no GitHub Actions (testes, E2E, GHCR, deploy e smoke test), configuração no Railway e documentação.
- **Paulo Ricardo (`@PauloRC0`):** design system do frontend (`tokens` e componentes base de UI), implementação das telas responsivas de login/autenticação e dashboard Home, configuração de build EAS e revisões/merges de Pull Requests.
- **Ryonxl (`@Ryonxl`):** desenvolvimento e refatoração de componentes e assets do frontend (incluindo splash icon e tipagem CSS), atualização de dependências e documentação `frontend/AGENTS.md`, workflow inicial de CI do frontend e revisões/merges de Pull Requests.
