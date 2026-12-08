# PlantCare Backend — Arquitetura e Decisões Técnicas

Este documento consolida as decisões arquiteturais, contratos internos (Ports & Adapters), políticas de cache, timezone, privacidade e tratamento de falhas do backend **PlantCare**.

---

## 1. Arquitetura Modular e Ports & Adapters

O backend segue arquitetura modular por domínio no NestJS (`src/modules/*`) com inversão de dependência via tokens de injeção (`Symbol`) para desacoplar regras de negócio de infraestrutura e serviços externos:

| Porta (Contrato) | Token | Implementação Atual | Localização |
| :--- | :--- | :--- | :--- |
| `CachePort` | `CACHE_PORT` | `RedisCacheService` | `src/common/contracts/cache.port.ts` |
| `EmailSenderPort` | `EMAIL_SENDER_PORT` | `SmtpEmailSenderService` | `src/common/contracts/email-sender.port.ts` |
| `FileStoragePort` | `FILE_STORAGE_PORT` | `LocalFileStorageService` | `src/common/contracts/file-storage.port.ts` |
| `PlantHealthEvaluatorPort` | `PLANT_HEALTH_EVALUATOR_PORT` | `ScheduleBasedPlantHealthEvaluatorService` | `src/modules/plants/contracts/plant-health-evaluator.port.ts` |
| `PlantIdentifierPort` | `PLANT_IDENTIFIER_PORT` | `PlantNetPlantIdentifierService` | `src/modules/plants/contracts/plant-identifier.port.ts` |
| `CareReminderNotificationPort` | `CARE_NOTIFICATION_PORT` | `NoopCareNotificationService` *(pendente infra push)* | `src/modules/care/contracts/care-notification.port.ts` |
| `WeatherProviderPort` | `WEATHER_PROVIDER_PORT` | `OpenMeteoWeatherService` | `src/modules/home/contracts/weather-provider.port.ts` |

---

## 2. Cuidados, Timezone, Recorrência e Notificações (Etapa 04)

- **Separação de domínios:** `CareLog` (cuidados já realizados) é mantido separado de `CareSchedule` (lembretes/agendamentos futuros) e de `EvolutionEntry` (diário de evolução).
- **Timezone e cálculo do dia (`care-date.util.ts`):**
  - Datas são persistidas em UTC no MySQL.
  - Consultas de tarefas do dia (`GET /api/care/today` e `GET /api/home`) recebem `tzOffsetMinutes` (padrão `-180`, equivalente a `America/Sao_Paulo` / UTC-3) para calcular o fim do dia local do usuário.
  - Tarefas `PENDING` com `scheduledAt <= endOfToday` entram na lista; itens com `scheduledAt < referenceNow` são marcados como `isOverdue: true` e separados no agregador da Home.
- **Recorrência sem duplicidade:**
  - Ao concluir um agendamento recorrente (`DAILY`, `WEEKLY`, `CUSTOM_DAYS`), a próxima ocorrência é calculada preservando o horário original e vinculada em `generatedNextScheduleId` (`@unique`), impedindo geração duplicada.
- **Pendência de notificações push:**
  - Não há serviço de push configurado no MVP. O `CareService` prepara o payload e aciona `CareReminderNotificationPort`, atualmente ligado ao `NoopCareNotificationService` respeitando `ClientPreferences.notificationsEnabled`.

---

## 3. Diário de Evolução e Armazenamento de Imagens (Etapa 05)

- **Ordenação padrão:** `GET /api/plants/:plantId/evolution-entries` ordena cronologicamente do **mais recente para o mais antigo** (`order=desc` por padrão, com opção `order=asc`).
- **Política de imagens (`image-upload.validator.ts`):**
  - Formatos aceitos: `JPG`, `PNG` e `WEBP` (validados por MIME type e assinatura binária / magic bytes).
  - Limite: **10 MB** (`MAX_IMAGE_SIZE_BYTES`).
  - Armazenamento: arquivos gravados fora do banco via `FileStoragePort` (`LocalFileStorageService` em `UPLOADS_DIR`).
  - Exclusão segura: ao excluir um registro (exigindo `?confirm=true`), a foto associada só é removida do disco se nenhuma outra referência a utilizar.

---

## 4. Cadastro de Floricultura em 2 Etapas e Descoberta (Etapas 06 e 07)

- **Rascunho sem expiração arbitrária:**
  - A Etapa 1 (`POST /api/auth/florists/step-1`) cria `Florist` com `registrationStep = 1` e retorna um `draftToken` opaco (persistido apenas como hash SHA-256 em `draftTokenHash`).
  - Retomada (`GET /api/auth/florists/:floristId`), edição da Etapa 1 (`PUT .../step-1`) e conclusão (`POST .../step-2`) exigem o cabeçalho `X-Florist-Draft-Token` validado em tempo constante (`timingSafeEqual`). Ao concluir, `draftTokenHash` é limpo (`null`) e `registrationStep` passa para `2`.
- **Visibilidade pública e privacidade:**
  - Apenas floriculturas com `registrationStep = 2` (e conta ativa não excluída) aparecem em `/api/florists`.
  - Respostas públicas nunca expõem `ownerAccountId`, `ownerFullName`, `ownerPhone`, `draftTokenHash` ou `cnpj`.
  - Seguir/deixar de seguir (`FloristFollow`) exige `AccountRole.CLIENT` e possui índice único `@@unique([clientAccountId, floristId])`.
- **Catálogo de produtos:** somente leitura (`GET /api/florists/:floristId/products`), com representação explícita de estado vazio (`isEmpty: true`).

---

## 5. Home Agregadora (Etapa 08)

- `GET /api/home` agrega dados reais de `ProfileService`, `PlantsService`, `CareService`, `DiscoveryService` e `WeatherProviderPort`.
- **Recomendação de produtos:** mantida explicitamente como `{ available: false, status: 'PENDING_RULE', item: null }` até definição da regra de negócio pela equipe.

---

## 6. Integração Pl@ntNet API v2 (Etapa 09)

- **Provedor escolhido:** **Pl@ntNet API v2** (`POST /v2/identify/{project}`), plano gratuito.
- **Endpoints:** `POST /api/plants/identify` e `POST /api/plants/:id/identify` (`multipart/form-data` com `photo`, `organ` e `lang`).
- **Contrato e limitações:**
  - A Pl@ntNet aceita apenas imagens **JPG** e **PNG** (até 10 MB no plant-care); envio de `WEBP` retorna `400 Bad Request`.
  - `PLANTNET_API_KEY` é enviada exclusivamente pelo backend via query string para a Pl@ntNet e nunca é exposta em respostas ou logs.
  - A Pl@ntNet retorna apenas classificação taxonômica (`popularName`, `commonNames`, `scientificName`, `family`, `genus`, `score`, `alternatives`); portanto `careGuidance` é retornado como `null` sem inventar orientações.
  - **Proteção contra sobrescrita:** a identificação apenas retorna sugestões; alterações no nome/espécie da planta exigem ação explícita do usuário via `PATCH /api/plants/:id`.
- **Tratamento de falhas:**
  - Chave ausente, falha de rede, `401`/`403` ou cota `429` -> `503 ServiceUnavailableException`.
  - Timeout (`PLANTNET_TIMEOUT_MS`, padrão `10000 ms`) -> `504 GatewayTimeoutException`.
  - Erro `5xx` ou JSON inválido -> `502 BadGatewayException`.
  - `404` da Pl@ntNet (espécie não reconhecida) -> retorna `200` com `identified: false`.

---

## 7. Integração Open-Meteo (Etapa 10)

- **Provedor escolhido:** **Open-Meteo** (`/v1/forecast` e `/v1/search` de geocoding), sem necessidade de API key.
- **Privacidade e seleção de origem:**
  - Coordenadas (`lat`/`lon`) só são utilizadas quando `ClientPreferences.locationEnabled === true`.
  - Sem permissão de localização, utiliza `city` informada manualmente via Geocoding.
  - Coordenadas precisas **não** são persistidas no banco de dados.
- **Cache e limites (Redis):**
  - Previsão: cache de **15 minutos** (`WEATHER_CACHE_TTL_SECONDS=900`), usando chave com coordenadas arredondadas para **2 casas decimais** (`~1,1 km` de precisão regional), unidade de temperatura e quantidade de dias.
  - Geocoding de cidade: cache de **24 horas** (`weather:geo:<cidade>`).
  - Caso o Redis esteja indisponível, o serviço segue consultando a Open-Meteo sem interromper o fluxo.
- **Tratamento de falhas:**
  - Timeout (`OPEN_METEO_TIMEOUT_MS`, padrão `8000 ms`), erro de rede, cidade não encontrada ou HTTP `!= 2xx` retornam estado alternativo normalizado (`available: false`, `status: 'UNAVAILABLE'`, `daily: []`), mantendo a Home e o endpoint `GET /api/weather` resilientes.
