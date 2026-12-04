# AGENTS.md — Instruções do Backend (`plant-care/backend`)

Este arquivo define as instruções específicas para trabalhar no diretório `backend/` do **PlantCare**, complementando as regras globais de [../GEMINI.md](../GEMINI.md) e a especificação de produto em [../SPEC.md](../SPEC.md).

---

## 1. Stack e Estado Atual do Projeto

- **Framework:** NestJS v12 (`@nestjs/common`, `@nestjs/core`, `@nestjs/platform-express` `^12.0.1`).
- **Linguagem / Compilação:** TypeScript (`^6.0.2`) com `strict: true` (`strictPropertyInitialization: false`), `module: "nodenext"`, `moduleResolution: "nodenext"`, `target: "ES2023"`.
- **Banco de Dados e ORM (stack definida):** **MySQL** com **Prisma ORM** *(a ser instalado/configurado após confirmação do usuário)*.
- **Cache e Infraestrutura (stack definida):** **Redis** e **Docker** *(a serem configurados após confirmação do usuário)*.
- **Lint e Formatação:** `oxlint --type-aware src/ test/` (com `typescript/no-floating-promises: "error"` em `.oxlintrc.json`) e `prettier`.
- **Testes:** Jest 30 (`ts-jest`), com testes unitários (`*.spec.ts`) em `src/` e testes e2e (`*.e2e-spec.ts`) em `test/`.
- **Ponto de entrada:**
  - `src/main.ts` inicializa o `AppModule` e escuta em `process.env.PORT ?? 3000`.
  - `src/app.module.ts` é o módulo raiz que importa os demais módulos de domínio.

---

## 2. Documentação do NestJS v12 (Não Confiar Apenas na Memória)

Este projeto usa **NestJS 12**, que traz APIs e pacotes mais recentes do que versões anteriores. Antes de implementar recursos de infraestrutura, validação ou integrações usando APIs novas do NestJS, consulte a documentação oficial indexada em `https://docs.nestjs.com/llms.txt` (um arquivo Markdown por capítulo).

### Pacotes oficiais disponíveis no ecossistema NestJS

Antes de sugerir bibliotecas de terceiros ou criar implementações manuais, verifique os pacotes first-party do NestJS (**lembrando que instalar qualquer dependência exige justificativa e confirmação explícita do usuário, conforme [../GEMINI.md](../GEMINI.md)**):

- **Banco de dados / ORM:** A decisão definida para este projeto é **MySQL + Prisma ORM** ([receita oficial NestJS + Prisma](https://docs.nestjs.com/recipes/prisma.md)). **Não** proponha ou introduza outros ORMs/bancos (como TypeORM, Drizzle, Mongoose ou Sequelize).
- **Configuração e Cache:** [`@nestjs/config`](https://docs.nestjs.com/application/configuration.md) e [`@nestjs/cache-manager`](https://docs.nestjs.com/data/caching.md) (para integração com **Redis**, além de [`@nestjs/bullmq`](https://docs.nestjs.com/application/queues.md) caso haja filas no futuro).
- **Documentação e APIs:** [`@nestjs/swagger`](https://docs.nestjs.com/openapi/introduction.md), [`@nestjs/graphql`](https://docs.nestjs.com/graphql/quick-start.md), [`@nestjs/websockets`](https://docs.nestjs.com/websockets/gateways.md), [`@nestjs/microservices`](https://docs.nestjs.com/microservices/basics.md).
- **Segurança:** [`@nestjs/authentication`](https://docs.nestjs.com/security/authentication.md), [`@nestjs/authorization`](https://docs.nestjs.com/security/authorization.md), [`@nestjs/throttler`](https://docs.nestjs.com/security/rate-limiting.md).
- **Confiabilidade e Tarefas:** [`@nestjs/terminus`](https://docs.nestjs.com/reliability/terminus.md), [`@nestjs/resilience`](https://docs.nestjs.com/reliability/resilience.md), [`@nestjs/schedule`](https://docs.nestjs.com/application/task-scheduling.md), [`@nestjs/bullmq`](https://docs.nestjs.com/application/queues.md).
- **Eventos, Arquivos e I18n:** [`@nestjs/event-emitter`](https://docs.nestjs.com/application/events.md), [`@nestjs/storage`](https://docs.nestjs.com/application/file-storage.md), [`@nestjs/mail`](https://docs.nestjs.com/application/mail.md), [`@nestjs/i18n`](https://docs.nestjs.com/application/i18n.md).

### Recursos importantes do NestJS 12

- **Validação:** Suporta Zod, Valibot, ArkType ou qualquer biblioteca compatível com Standard Schema sem decorators/metadados via `StandardSchemaValidationPipe` (`@Body({ schema })` ou `@Param('id', { schema })` — [docs](https://docs.nestjs.com/application/validation.md)), além do `ValidationPipe` tradicional com `class-validator`.
- **Streaming:** Handlers de rota podem retornar `Response`, `ReadableStream` ou async generators ([docs](https://docs.nestjs.com/http/streaming-responses.md)).
- **ESM:** Os pacotes do NestJS são ESM-only (carregados em CommonJS via `require(esm)` em Node.js 20.19+ / 22.12+).

---

## 3. Arquitetura e Padrões de Código

### Clean Code e Princípios SOLID

Todo código do `backend/` deve seguir **Clean Code** e **SOLID** como padrão de qualidade:

- **Clean Code:**
  - Use nomes claros e autoexplicativos em inglês para classes, métodos, variáveis e DTOs (evite abreviações obscuras).
  - Mantenha funções e métodos pequenos, coesos, com aninhamento raso (prefira *early returns*) e sem duplicação de lógica ou código morto.
  - Evite números mágicos e literais repetidos; extraia constantes nomeadas ou configurações.
  - Comente apenas o **porquê** de decisões não óbvias, nunca o **o quê** que o próprio código já expressa.
- **SOLID aplicado ao NestJS:**
  - **S (Single Responsibility):** controllers apenas lidam com HTTP e validação de entrada; services concentram regras de negócio coesas (evite services "Deus"); infraestrutura (Prisma, Redis, clientes externos) fica isolada em módulos/serviços próprios.
  - **O (Open/Closed):** prefira polimorfismo, estratégias ou composição via DI do NestJS para novos comportamentos em vez de cadeias crescentes de `if/else` ou `switch`.
  - **L (Liskov Substitution):** implementações que compartilham uma mesma interface/contrato (ex.: provedores de clima ou camadas de persistência) devem honrar os mesmos retornos e semântica de erro.
  - **I (Interface Segregation):** defina interfaces pequenas e específicas para cada consumidor, evitando contratos genéricos inchados.
  - **D (Dependency Inversion):** faça regras de negócio dependerem de abstrações/contratos (usando tokens de injeção do NestJS com `@Inject(...)` quando apropriado) para desacoplar integrações externas/banco e facilitar testes unitários.

### Convenções do Projeto

- **Organização por módulo de domínio:** Estruture novos recursos em `src/modules/<feature>/` (ex.: `<feature>.module.ts`, `<feature>.controller.ts`, `<feature>.service.ts`, `dto/`, contratos/interfaces e `<feature>.service.spec.ts` / `<feature>.controller.spec.ts`), importando o módulo em `src/app.module.ts`.
- **Camadas transversais e infraestrutura:**
  - `src/common/`: contratos compartilhados (`contracts/`), filtros globais (`filters/`), pipes e utilitários transversais.
  - `src/config/`: leitura e validação centralizada de configurações e variáveis de ambiente.
  - `src/infrastructure/`: adaptadores e módulos de infraestrutura externa (`prisma/`, `redis/`).
- **Separação de responsabilidades:**
  - **Controllers:** Apenas definição de rotas HTTP, validação/extração de entrada (`@Body`, `@Param`, `@Query`) e retorno/status HTTP. Não coloque lógica de negócio em controllers.
  - **Services:** Toda lógica de negócio, orquestração e chamadas a APIs externas ou camada de persistência.
- **Validação e contratos:** Sempre valide entradas HTTP com DTOs/schemas explícitos e defina tipos claros para respostas e parâmetros públicos.
- **Promises e Async/Await:** O `oxlint` impõe `typescript/no-floating-promises: "error"`. Toda Promise deve ser aguardada (`await`), retornada ou tratada explicitamente.
- **Erros e integrações externas:**
  - Utilize as exceções HTTP padrão do NestJS (`BadRequestException`, `NotFoundException`, `ServiceUnavailableException`, etc.).
  - Trate falhas de rede, timeouts, limites de cota/rate-limit e respostas inválidas de serviços externos de forma resiliente, sem expor detalhes internos ou stack traces na resposta HTTP.
  - Integrações externas previstas no [../SPEC.md](../SPEC.md): **Open-Meteo** (previsão do tempo) e **PlantNet API** (`https://my.plantnet.org/pricing`, para identificação de espécies via foto — mantendo `PLANTNET_API_KEY` exclusivamente no backend).
- **Configuração:** Nunca deixe chaves de API (como `PLANTNET_API_KEY`), segredos, `DATABASE_URL`, credenciais do Redis ou URLs de ambiente fixos no código; use variáveis de ambiente (`process.env` ou `@nestjs/config`).
- **Banco de Dados e Prisma ORM:**
  - Centralize a conexão em um módulo dedicado (`src/infrastructure/prisma/prisma.module.ts` e `src/infrastructure/prisma/prisma.service.ts`) usando `PrismaClient`.
  - Nunca altere `prisma/schema.prisma` nem execute migrations sem confirmação explícita do usuário (regra de [../GEMINI.md](../GEMINI.md)).
  - Após alterações aprovadas no schema, garanta a atualização do Prisma Client (`npx prisma generate`).
  - Controle o mapeamento de saída nos controllers/services para não expor campos internos ou sensíveis diretamente de modelos do Prisma.
- **Cache e Redis:**
  - Centralize a configuração do cliente/cache Redis em módulo dedicado (`src/infrastructure/redis/`), implementando a abstração `CachePort` (`src/common/contracts/cache.port.ts`), utilizando prefixos de chave claros e TTL explícito para evitar dados obsoletos ou crescimento descontrolado de memória.
  - Trate indisponibilidade temporária do Redis de forma resiliente quando possível (sem derrubar fluxos que possam consultar a fonte primária).
- **Docker e Ambiente Local:**
  - Mantenha `Dockerfile`, `.dockerignore` e `docker-compose.yml` reproduzíveis, sem segredos hardcoded (referencie `.env` e forneça `.env.example` quando aplicável).
- **Idioma no código:** Identificadores, DTOs, tipos, comentários e mensagens de commit devem estar em **inglês** (conforme [../GEMINI.md](../GEMINI.md)).

---

## 4. Comandos e Verificações

Execute os comandos dentro de `backend/`:

```bash
npm run start:dev   # Servidor de desenvolvimento em watch mode
npm run lint        # oxlint --type-aware src/ test/
npm run format      # Formatação com Prettier em src/ e test/
npm run build       # Compilação (nest build)
npm test            # Testes unitários (*.spec.ts)
npm run test:e2e    # Testes end-to-end (test/*.e2e-spec.ts)
```

### Banco de Dados e Prisma (quando configurado)

```bash
npx prisma generate     # Atualiza o Prisma Client após mudanças no schema
npx prisma migrate dev  # Cria/aplica migration em desenvolvimento (exige confirmação prévia)
npx prisma studio       # Interface visual para inspecionar dados no MySQL
```

### Docker (quando configurado)

```bash
docker compose up -d      # Sobe os serviços locais (ex.: MySQL e Redis) em background
docker compose down       # Para e remove os containers do ambiente local
docker compose logs -f    # Acompanha os logs dos containers
```

### Estratégia de Testes e Critério de Conclusão

- **Localização:** Testes unitários ficam ao lado do código em `src/**/*.spec.ts`; testes e2e ficam em `test/*.e2e-spec.ts`.
- **Escopo:** Quando a tarefa especificar como testar, siga a instrução. Caso contrário, cubra o comportamento criado ou alterado com testes unitários focados (mockando dependências externas como APIs HTTP/banco), e adicione/atualize testes e2e quando houver novos endpoints ou fluxos relevantes.
- **Conclusão:** Antes de considerar qualquer tarefa do backend concluída, execute `npm run lint`, `npm test` e `npm run test:e2e` (e `npm run build` após mudanças estruturais ou de tipagem), ou informe explicitamente caso alguma verificação não tenha sido executada e o motivo.

---

## 5. Telemetria em Produção (Opcional — NestJS Observe)

- O template do projeto prevê suporte opcional ao [NestJS Observe](https://observe.nestjs.com) para traces, erros, logs e métricas.
- Caso o usuário solicite investigar erros de produção ou configurar telemetria posteriormente, `npx @nestjs/observe link` configura `@nestjs/observe` no `src/app.module.ts` e gera `OBSERVE_APP_KEY` / `OBSERVE_APP_SECRET` no `.env` (sempre pedir confirmação antes de instalar pacotes ou alterar arquivos de ambiente).
