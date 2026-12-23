# Aprendizados dos repositórios de referência

Clones locais (gitignored): `docs/references/_repos/`.  
Este arquivo é a síntese aplicada ao **AgencyOS**.

---

## Mapa: repo → uso no AgencyOS

| Repositório | O que é | Onde entra no AgencyOS |
|---|---|---|
| [pro-skill](https://github.com/devinilabs/pro-skill) | 123 agent skills (Meng To) | Biblioteca de skills do AI Studio + qualidade Awwwards |
| [sylva-hero](https://github.com/devinilabs/sylva-hero) | Hero Three.js standalone (HTML) | Template cinematic / iframe host |
| [kage-optimise](https://github.com/devinilabs/kage-optimise) | Scroll-driven WebGL temple walk | Modo cinematic + PROMPT.md como brief de geração |
| [rapid-image-layers-animation](https://github.com/devinilabs/rapid-image-layers-animation) | Vite + GSAP hero/slideshow | Template profissional com motion GSAP |
| [claude-code-init](https://github.com/devinilabs/claude-code-init) | Setup `.claude/` + hooks | Padrão de regras/skills/hooks do projeto |
| [iron-man](https://github.com/devinilabs/iron-man) | Next.js + sequência de frames | Scrub de image-sequence no scroll |
| [byd-website](https://github.com/herbertcarnaubadesouza/byd-website) | Video scrub com GSAP | Núcleo do modo “video frames” |
| [webscrapping-python](https://github.com/herbertcarnaubadesouza/webscrapping-python) | Bot Playwright Instagram | **Não usar** (ver aviso) |
| [linktree-kiwify](https://github.com/KingOfSites/only-linktree-nextjs-for-templates-kiwify) | Página de links Next.js | Template leve / micro-landing |

---

## 1. pro-skill — sistema operacional de agentes

**Filosofia:** prompts são assets; specs > vibes; referências > parágrafos; skills = procedimentos.

**Contrato de skill:**
```text
agent-skills/<categoria>/<nome>/
  SKILL.md        # obrigatório
  REFERENCES.md   # só links
  ARTICLE.md      # opcional
  demo/           # index.html + PROMPT.md
```

**Skills prioritárias para o AgencyOS:**

| Skill | Para quê |
|---|---|
| `landing-page` | Estrutura de conversão (1 oferta → 1 CTA) |
| `build-awwwards-quality-sites` | Barra de qualidade do AI Studio |
| `cinematic-scroll-storytelling` | Lenis + GSAP + ScrollTrigger |
| `scroll-scrubbed-visual-sequence` | Video/frames scrub reversível |
| `gsap` / `gsap-scrolltrigger-storytelling` | Motion tokens e timelines |
| `threejs` | Quando WebGL justifica profundidade |
| `optimize-web-animations` | Performance pós-geração |
| `design-first-ui-prompting` | Brief → prompt de design |
| `video-to-superprompt` | Referência em vídeo → prompt de site |
| `html-to-interaction-prompts` | Site gerado → prompts de edição pontual |

**Workflow flagship (geração):**
1. Video → Super Prompt  
2. HTML → Interaction Prompts  
3. Stitched full-page capture  
4. Daily UI inspiration loop  

**Aplicação:** o AI Studio deve carregar skills como playbooks, não improvisar motion/layout do zero.

---

## 2. Sylva Hero — HTML cinematográfico em iframe

- O “componente React” do ThreeUI é só um **host de iframe**.
- Toda a experiência (layout, tipografia, Three.js) vive no HTML autorado.
- Stack: Three.js r149, assets locais, sem build step.
- Deve ser servido via HTTP (não `file://`).

**Aplicação AgencyOS:**
- Template `cinematic/sylva-like` = HTML estático gerado + preview em iframe.
- Painel React nunca executa WebGL do cliente no mesmo bundle do CRM.
- Isolamento: painel admin ≠ runtime do site gerado.

---

## 3. Kage — brief cinematográfico completo

Do `PROMPT.md`:
- Canvas Three.js fixo full-viewport como camada ambiental.
- Câmera contínua dirigida pelo scroll (capítulos = takes, não hard cuts).
- Paleta restrita; tipografia editorial + labels técnicos.
- Foreground WebP com alpha: entram opacos, pinam, saem com fade/blur.
- `prefers-reduced-motion` preserva leitura.
- Sem frameworks no runtime cinematic; assets locais.

**Aplicação:** o gerador cinematic deve emitir um **PROMPT estruturado** (experiência, layout, motion, qualidade) antes do código — igual ao Kage.

---

## 4. Rapid Image Layers — pipeline de prompts por seção

Pipeline comprovado (5 prompts):
1. Scaffold (Vite vanilla + tokens + loader)  
2. Hero (camadas GSAP)  
3. Slideshow (Observer + IntersectionObserver gating)  
4. Nav curved (timeline pause/play/reverse)  
5. Polish (a11y, mobile, console limpo)  

Regras técnicas:
- Um sistema de scroll suave só.
- Selectors escopados por seção (`#slideshow`).
- Cooldown ao engajar/liberar scroll takeover (evita judder).
- Uma timeline pausada para open/close (zero código duplicado).

**Aplicação:** AI Studio gera sites **seção a seção**, valida no preview, depois avança — nunca “one-shot” monolítico.

---

## 5. BYD — video scrub (modo video frames)

Padrão de ouro para o Modo Cinematic com vídeo:

1. **Re-encode seekable** (ffmpeg): keyframe a cada 5 frames, sem B-frames, `+faststart`.
2. **Blob preload** (`useFilmSource`): seek nunca toca a rede.
3. **Scrubber** (`useVideoScrubber`):
   - quantiza em grid de FPS
   - só 1 seek in-flight
   - coalescing no `seeked`
   - zero React state durante scroll
4. **GSAP context** revertido no unmount.
5. Progresso 0–1 = única fonte de verdade (reversível).

**Aplicação:** checklist obrigatória no Code Engine antes de publicar preview cinematic com vídeo.

---

## 6. Iron Man — image-sequence scrub

- 169 frames JPG nomeados (`frame_0001.jpg` …).
- `BEATS` mapeiam `show/hide` em progresso 0–1 → overlays de copy.
- Smooth scroll provider + seções cinematic/hero.

**Aplicação:** alternativa ao vídeo quando frames art-directed importam; mesmo contrato de progresso normalizado da skill `scroll-scrubbed-visual-sequence`.

---

## 7. claude-code-init — disciplina de agente

Camadas:
| Camada | Função |
|---|---|
| CLAUDE.md / rules | O que o agente deve saber |
| Skills | Workflows invocáveis |
| Hooks | Automação determinística |
| Agents | Workers isolados |
| Settings | Liga tudo |

Hooks úteis:
- SessionStart → contexto do branch/regras  
- PostToolUse (edit) → format/lint  
- PreToolUse (deploy) → testes antes de ship  

**Aplicação:** criar `AGENTS.md` / regras Cursor do AgencyOS com stack, fases e hard rules (não misturar CRM com runtime de sites gerados).

---

## 8. Linktree Kiwify — template leve

- Next.js App Router, SCSS modules.
- Composição por blocos: Course, Cost, Youtube, TikTok.
- Query params propagados para CTAs (afiliado / oferta).

**Aplicação:** template `professional/micro-links` no AI Studio para ofertas simples (não institucional).

---

## 9. webscrapping-python — aviso

Script Playwright + stealth para **comentar no Instagram** (sessão persistente, autofill).

**Não entra no AgencyOS.**
- Viola ToS típicos de redes sociais.
- Não é prospecção B2B ética.
- Prospecção do AgencyOS deve usar fontes públicas de negócio (diretórios, APIs oficiais, análise de site informado pelo usuário), com aprovação humana.

---

## Princípios unificados para o AI Studio

1. **Dois ambientes:** painel (React) ≠ site gerado (HTML/Vite/Next isolado).
2. **Progresso 0–1** dirige vídeo, frames e WebGL — nunca wheel delta.
3. **Skills > vibes:** carregar playbook certo antes de gerar.
4. **Pipeline por seção:** scaffold → hero → body → nav → polish.
5. **Reduced motion:** estados finais sem scrub/WebGL.
6. **Encode seekable** obrigatório para video scrub.
7. **Preview em iframe/deploy temporário**, nunca no servidor principal.
8. **Templates + IA** (decisão MVP): partir de Sylva/Kage/GSAP/Linktree patterns, personalizar com briefing.

---

## Próximos artefatos a extrair (quando chegar a Fase 3–4)

- [ ] Copiar skills críticas para `docs/references/skills/` (sem clonar o mono inteiro)
- [ ] Catalogar templates: `cinematic-webgl`, `cinematic-video-scrub`, `cinematic-frames`, `professional-gsap`, `professional-micro`
- [ ] Schema de `generation_brief` inspirado no PROMPT.md do Kage
- [ ] Módulo de encode ffmpeg no Code Engine (BYD recipe)
