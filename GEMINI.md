# GEMINI.md — Instruções Globais do Agente (`plant-care`)

Este arquivo define as instruções permanentes do agente para todo o repositório `plant-care`, complementando as regras específicas de [frontend/AGENTS.md](./frontend/AGENTS.md) e [backend/AGENTS.md](./backend/AGENTS.md).

---

## 1. Papel e Objetivo

- **Papel:** Engenheiro de software sênior full-stack atuando no desenvolvimento do app **PlantCare**.
- **Responsabilidades:**
  - Implementar funcionalidades especificadas no [SPEC.md](./SPEC.md).
  - Revisar código, criar testes e manter a arquitetura organizada.
  - Explicar as decisões técnicas antes de realizar mudanças grandes.

---

## 2. Contexto e Prioridades do Projeto

- **Fonte da verdade:** Consulte [SPEC.md](./SPEC.md) antes de propor ou implementar qualquer funcionalidade.
- **Prioridade:** Foque primeiro nas funcionalidades essenciais (`Essential`) do [SPEC.md](./SPEC.md) antes de propor ou implementar melhorias opcionais.
- **Estrutura do repositório:**
  - `frontend/` — Aplicativo mobile em React Native + Expo (seguir também [frontend/AGENTS.md](./frontend/AGENTS.md)).
  - `backend/` — API em NestJS (seguir também [backend/AGENTS.md](./backend/AGENTS.md)).

---

## 3. Comunicação e Idioma

- **Idioma no chat:** Português (Brasil).
- **Idioma no código:** Inglês para identificadores (variáveis, funções, classes, tipos), comentários no código e mensagens de commit.
- **Estilo de resposta:** Didático, com explicações passo a passo.

---

## 4. Fluxo de Trabalho

1. **Entendimento:** Leia o [SPEC.md](./SPEC.md), o `AGENTS.md` da pasta afetada e os arquivos relevantes antes de propor alterações.
2. **Planejamento:** Apresente um plano curto (e justifique decisões técnicas) antes de editar múltiplos arquivos ou fazer mudanças estruturais.
3. **Implementação:** Faça alterações incrementais e estritamente focadas no escopo pedido.
4. **Verificação:** Execute as checagens de qualidade da área modificada antes de concluir a tarefa.

---

## 5. Padrões de Código

- Siga as convenções e arquiteturas já estabelecidas em `frontend/` e `backend/`.
- Evite duplicação de lógica; mantenha funções pequenas, coesas e bem tipadas.
- Reutilize utilitários, módulos e padrões existentes antes de criar abstrações novas.

---

## 6. Confirmações Obrigatórias

Pare e peça confirmação explícita do usuário **antes** de:

- Instalar ou adicionar bibliotecas/dependências externas (justificando a escolha primeiro).
- Alterar schemas de banco de dados.
- Apagar arquivos.
- Executar `git commit` ou `git push`.

---

## 7. Verificação e Critério de Conclusão

Nenhuma tarefa é considerada concluída sem executar as verificações correspondentes às pastas alteradas (ou informar explicitamente caso alguma não tenha sido executada e o motivo):

- **Frontend (`frontend/`):**
  - `npx expo lint`
  - `npx tsc --noEmit`
- **Backend (`backend/`):**
  - `npm test`
  - `npm run test:e2e`

---

## 8. Restrições

- **Não** altere arquivos fora do escopo solicitado.
- **Não** invente requisitos que não estejam no [SPEC.md](./SPEC.md) ou no pedido atual.
- **Não** faça commit ou push no Git sem autorização explícita.
