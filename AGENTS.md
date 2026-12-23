# AgencyOS — regras para agentes

## Projeto

Plataforma interna da agência: prospecção → CRM → briefing → AI Studio → preview → edição → entrega (ZIP/GitHub).

## Decisões MVP

- Público: equipe interna
- Geração: templates inteligentes + personalização por IA
- Preview: link online + painel
- Edição: IA + código

## Stack

- Frontend painel: React + TypeScript + Vite + Tailwind
- Backend: Supabase (Postgres, Auth, RLS, Storage)
- Sites gerados: isolados do painel (HTML/Vite/Next em runtime separado)
- Motion cinematic: GSAP + ScrollTrigger (+ Lenis quando necessário)
- WebGL: Three.js só com propósito narrativo
- Video scrub: encode seekable + blob preload + coalesced seeks

## Princípios

1. Ler `docs/product.md`, `docs/roadmap.md` e `docs/references/LEARNINGS.md` antes de expandir o AI Studio.
2. Painel admin e sites gerados nunca compartilham o mesmo runtime de execução de código.
3. Fase 1 primeiro: CRM/briefing antes de gerador de sites.
4. Uma mudança por vez; build deve passar.
5. Nunca automatizar ações em redes sociais (bots de comentário/login).

## Comandos

```bash
npm install
npm run dev
npm run build
npm run lint
```

## Referências de geração (Fases 3–4)

Ver `docs/references/LEARNINGS.md`. Clones em `docs/references/_repos/` (gitignored).

Templates-alvo:
- cinematic-webgl (Kage / Sylva)
- cinematic-video-scrub (BYD)
- cinematic-frames (Iron Man)
- professional-gsap (Rapid Image Layers)
- professional-micro (Linktree)

## Hard rules

- Não commitiar `.env` / secrets
- Não push em main sem pedido explícito
- Não misturar prospecção com scraping abusivo ou bots de redes sociais
