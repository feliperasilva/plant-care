# AGENTS.md — Instruções do Frontend (`plant-care/frontend`)

Este arquivo define as instruções específicas para trabalhar no diretório `frontend/` do **PlantCare**, complementando as regras globais de [../GEMINI.md](../GEMINI.md) e a especificação de produto em [../SPEC.md](../SPEC.md).

---

## 1. Stack e Estado Atual do Projeto

- **Framework:** Expo (`~58.1.1`) com React Native (`0.88.1`), React (`19.3.0`) e Expo Router (`~58.0.34`).
- **Linguagem / Compilação:** TypeScript (`~6.0.3`) estendendo `expo/tsconfig.base` com `strict: true` e aliases configurados em `tsconfig.json`:
  - `@/*` → `./src/*`
  - `@/assets/*` → `./assets/*`
- **Navegação e Roteamento:** Expo Router (`main: "expo-router/entry"`), com `typedRoutes: true`, `reactCompiler: true` e `asyncRoutes` (web) habilitados em `app.json`.
- **UI, Animações e Mídia:** `@expo/ui`, `expo-image`, `expo-glass-effect`, `expo-symbols`, `react-native-reanimated`, `react-native-gesture-handler`, `react-native-safe-area-context` e `react-native-screens`.
- **Lint:** ESLint 9 (`eslint.config.js` com `eslint-config-expo/flat`), executado via `npx expo lint`.
- **Build e Distribuição:** EAS Build / Submit / Update (`eas.json`).
- **Ponto de entrada e documentação local:**
  - `src/app/_layout.tsx` define o layout raiz da navegação.
  - `docs/specs/` contém especificações detalhadas de telas e fluxos do frontend.

---

## 2. Documentação do Expo (Não Confiar Apenas na Memória)

O Expo introduz mudanças relevantes entre versões de SDK; APIs podem ser renomeadas, movidas ou removidas. Antes de implementar código que utilize APIs do Expo, EAS ou React Native:

1. Verifique a versão major do pacote `expo` em `package.json` (atualmente SDK **58**).
2. Consulte a documentação versionada correspondente: `https://docs.expo.dev/versions/v58.0.0/`.
3. Para qualquer outra dúvida, consulte o índice oficial em `https://docs.expo.dev/llms.txt` e siga os links para a página específica — nunca confie apenas na memória.

### Módulos e Dependências

- Prefira módulos oficiais do ecossistema Expo em vez de bibliotecas de terceiros quando houver suporte equivalente (`https://docs.expo.dev/versions/latest/index.md`).
- **Lembrete obrigatório ([../GEMINI.md](../GEMINI.md)):** antes de instalar qualquer biblioteca externa, **pare, justifique a escolha e peça confirmação explícita do usuário**.
- Após aprovação, sempre instale pacotes usando `npx expo install <package>` (nunca `npm install` direto), para garantir versões compatíveis com o SDK do Expo.

### Nativos, Expo Go e EAS

- **Continuous Native Generation (CNG):** caso `ios/` e `android/` não existam, eles são gerados automaticamente. **Nunca** crie ou edite `ios/` e `android/` manualmente — configure comportamentos nativos em `app.json` e config plugins.
- **Expo Go vs Development Build:** o Expo Go inclui apenas módulos nativos empacotados por padrão. Ao adicionar bibliotecas com código nativo customizado, é necessário gerar um development build (`npx expo run:ios|android` localmente ou `npx eas-cli@latest build --profile development`).
- **EAS:** utilize `npx eas-cli@latest <command>` (ou `bunx eas-cli <command>` caso `bun.lock` exista) para builds, submissões e updates OTA (`https://docs.expo.dev/eas/index.md`).

---

## 3. Arquitetura e Padrões de Código

### Organização de Pastas (`src/`)

Siga a estrutura já estabelecida no projeto:

- `src/app/`: exclusivamente rotas e layouts do **Expo Router** (`_layout.tsx` e telas). Não coloque componentes genéricos, hooks ou utilitários dentro de `src/app/`.
  - Use `Link`, `router` e `useLocalSearchParams` de `expo-router`.
  - Documentação: `https://docs.expo.dev/router/introduction.md`.
- `src/features/<feature>/`: módulos organizados por funcionalidade (ex.: `auth/`, `home/`, `reminder/`), agrupando a tela principal (`*Screen.tsx`), `components/` e `data/` específicos da feature.
- `src/components/`: componentes compartilhados entre features, com primitivas reutilizáveis em `src/components/ui/` (ex.: `Button.tsx`, `Card.tsx`, `Typography.tsx`).
- `src/theme/` e `src/constants/`: tokens visuais (`colors.ts`, `spacing.ts`, `radius.ts`, `typography.ts`) e temas centralizados.
- `src/hooks/`: hooks customizados reutilizáveis (incluindo variações por plataforma como `*.web.ts`).

### Clean Code e Boas Práticas React Native

- **Mobile-first e multiplataforma:** priorize performance, usabilidade mobile e compatibilidade entre Android, iOS e Web (incluindo variantes `.web.tsx`/`.web.ts` quando necessário).
- **Componentização e clareza:** mantenha componentes pequenos, coesos e com responsabilidades claras; extraia lógica reutilizável para hooks ou utilitários.
- **Tipagem estrita:** respeite `strict: true`; evite `any`, tipando props, estados, parâmetros de rota e respostas de API explicitamente.
- **Sem duplicação e sem código morto:** reutilize `src/components/ui/`, `src/theme/` e hooks existentes antes de criar novos.
- **Estilos e tokens:** utilize os tokens de `src/theme/` em vez de valores hardcoded de cores, espaçamentos e tipografia.
- **Segurança e configuração:** nunca armazene chaves privadas (como `PLANTNET_API_KEY`, que pertence exclusivamente ao backend) ou segredos no código do frontend; use variáveis públicas de ambiente (`EXPO_PUBLIC_*`) quando aplicável.
- **Idioma no código:** identificadores (componentes, hooks, tipos, variáveis, funções), comentários e mensagens de commit devem estar em **inglês** (conforme [../GEMINI.md](../GEMINI.md)).

---

## 4. Comandos e Verificações

Execute os comandos dentro de `frontend/` (ou use `bunx` caso `bun.lock` esteja presente):

```bash
npx expo start              # Inicia o servidor de desenvolvimento
npx expo lint               # Executa o ESLint (expo lint)
npx tsc --noEmit            # Verifica tipagem TypeScript
npx expo-doctor             # Diagnostica problemas de dependências e configuração
npx expo install <package>  # Instala pacote compatível com o SDK (exige confirmação prévia)
npx expo install --fix      # Corrige versões de pacotes incompatíveis
```

### Critério de Conclusão

Antes de considerar qualquer tarefa do frontend concluída, execute obrigatoriamente:

- `npx expo lint`
- `npx tsc --noEmit`

Caso alguma verificação não possa ser executada, informe explicitamente o motivo ao usuário.
