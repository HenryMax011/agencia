# AgencyOS

Plataforma interna da agência: prospecção, CRM, briefing, geração de sites com IA, prévia e entrega.

## Stack

- React + TypeScript + Vite
- Tailwind CSS
- Supabase (schema Phase 1 pronto; auth na próxima etapa)
- Monorepo npm workspaces

## Decisões MVP

- Uso interno da agência
- Templates inteligentes + personalização por IA
- Prévia por link + painel
- Edição com IA + código

## Como rodar

```bash
npm install
npm run dev
```

App em `http://localhost:5173`.

## Estrutura

```text
apps/web          # Painel
packages/shared   # Types e constantes
packages/db       # Helpers de schema
supabase/         # Migrations SQL
docs/             # Produto e roadmap
```

## Referências de design / cinematic

Síntese aplicada: [`docs/references/LEARNINGS.md`](docs/references/LEARNINGS.md)  
Regras para agentes: [`AGENTS.md`](AGENTS.md)

## Próximo passo

1. Criar projeto Supabase
2. Rodar `supabase/migrations/001_phase1_foundation.sql`
3. Preencher `.env` a partir de `.env.example`
4. Conectar auth e CRUD real de leads

