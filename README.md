# PlantCare — Smart Plant Care Assistant

Aplicativo para gerenciamento de plantas, rotinas de cuidado, diário de evolução, acompanhamento climático e descoberta de floriculturas.

---

## Estrutura do Repositório

```text
plant-care/
├── backend/     # API REST em NestJS + TypeScript + Prisma + MySQL + Redis
├── frontend/    # Aplicativo mobile em React Native + Expo
├── SPEC.md      # Especificação técnica geral do produto
├── GEMINI.md    # Regras e padrões globais do repositório
└── README.md
```

---

## Como Começar

### Backend (`backend/`)
Consulte o guia completo em [backend/README.md](./backend/README.md) para subir MySQL, Redis, Mailpit, Prometheus e Grafana via Docker e rodar a API (`http://localhost:3000/api`) com documentação Swagger em `http://localhost:3000/api/docs`.

### Frontend (`frontend/`)
Consulte [frontend/README.md](./frontend/README.md) e [frontend/AGENTS.md](./frontend/AGENTS.md) para executar o aplicativo Expo.

---

## Documentação de Referência

- **Especificação do Produto:** [SPEC.md](./SPEC.md)
- **Requisitos Funcionais:** [REQUIREMENTS.md](./REQUIREMENTS.md)
- **Guia do Backend:** [backend/README.md](./backend/README.md)
- **Arquitetura e Decisões Técnicas (Backend):** [backend/docs/ARCHITECTURE.md](./backend/docs/ARCHITECTURE.md)
