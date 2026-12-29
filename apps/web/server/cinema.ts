import { readFile } from 'node:fs/promises'
import {
  CINEMA_GRADES,
  CINEMA_HEROES,
  CINEMA_MATERIALS,
  CINEMA_PARTICLES,
  CINEMA_PRESETS,
  type BusinessInfo,
  type CinemaScene,
  type SiteConcept,
} from '../../../packages/shared/src/siteGeneration.ts'

export const THREE_CDN = 'https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js'

const KIT_BLOCK = /\/\*! AgencyOS Cinema Kit v1 \*\/[\s\S]*?\/\*! \/AgencyOS Cinema Kit \*\/;?/
const KIT_PLACEHOLDER = '/*! AgencyOS Cinema Kit (omitido: reinserido automaticamente) */'
const HEX = /^#[0-9a-f]{6}$/i

/** Lido a cada uso para que ajustes no runtime valham sem reiniciar o servidor. */
export async function loadCinemaKit(kitPath: string) {
  return (await readFile(kitPath, 'utf8')).trim()
}

function option<T extends string>(value: unknown, options: Record<T, string>, fallback: T): T {
  return typeof value === 'string' && value in options ? (value as T) : fallback
}

function hex(value: unknown, fallback: string) {
  return typeof value === 'string' && HEX.test(value.trim()) ? value.trim() : fallback
}

function range(value: unknown, min: number, max: number, fallback: number) {
  const number = Number(value)
  return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback
}

export function sanitizeScene(raw: unknown, concept: Pick<SiteConcept, 'palette'>): CinemaScene {
  const scene = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  return {
    preset: option(scene.preset, CINEMA_PRESETS, 'water'),
    hero: option(scene.hero, CINEMA_HEROES, 'monolith'),
    material: option(scene.material, CINEMA_MATERIALS, 'stone'),
    particles: option(scene.particles, CINEMA_PARTICLES, 'dust'),
    grade: option(scene.grade, CINEMA_GRADES, 'warm'),
    sun_elevation: range(scene.sun_elevation, 2, 45, 8),
    sun_azimuth: range(scene.sun_azimuth, 140, 220, 180),
    sun_color: hex(scene.sun_color, '#ffd2a1'),
    sky_zenith: hex(scene.sky_zenith, '#1f3354'),
    sky_horizon: hex(scene.sky_horizon, '#e9b98a'),
    object_color: hex(scene.object_color, concept.palette?.surface ?? '#c9b9a6'),
    ground_color: hex(scene.ground_color, '#4a4038'),
    mood: typeof scene.mood === 'string' ? scene.mood.slice(0, 200) : '',
  }
}

const GRADE_VALUES: Record<CinemaScene['grade'], Record<string, number | string>> = {
  warm: {
    warmth: 0.3,
    saturation: 1.05,
    contrast: 1.12,
    shadowTint: '#2a3550',
    highlightTint: '#ffe2bd',
    tintStrength: 0.18,
    vignette: 0.32,
    grain: 0.035,
  },
  cool: {
    warmth: -0.3,
    saturation: 1,
    contrast: 1.1,
    shadowTint: '#1b2a44',
    highlightTint: '#dce9ff',
    tintStrength: 0.18,
    vignette: 0.34,
    grain: 0.035,
  },
  neutral: {
    warmth: 0,
    saturation: 1,
    contrast: 1.08,
    shadowTint: '#808080',
    highlightTint: '#808080',
    tintStrength: 0,
    vignette: 0.28,
    grain: 0.03,
  },
  noir: {
    warmth: 0,
    saturation: 0.3,
    contrast: 1.22,
    shadowTint: '#20242c',
    highlightTint: '#f2ede4',
    tintStrength: 0.1,
    vignette: 0.45,
    grain: 0.05,
  },
}

export function cinemaInitScript(scene: CinemaScene, concept: SiteConcept, business: BusinessInfo) {
  const config = {
    preset: scene.preset,
    hero: scene.hero,
    material: scene.material,
    particles: scene.particles,
    seed: business.company_name,
    background: concept.palette.background,
    sky: { zenith: scene.sky_zenith, horizon: scene.sky_horizon, ground: scene.ground_color },
    sun: { elevation: scene.sun_elevation, azimuth: scene.sun_azimuth, color: scene.sun_color },
    objectColor: scene.object_color,
    groundColor: scene.ground_color,
    grade: GRADE_VALUES[scene.grade],
  }
  // "<" escapado: o JSON vai dentro de <script> e não pode fechar a tag.
  const json = JSON.stringify(config, null, 2).replace(/</g, '\\u003c')
  return `(function () {\n  if (!window.AOSCinema) return;\n  window.AOSCinema.mount(${json.replace(/\n/g, '\n  ')});\n})();`
}

/** Remove cenas WebGL improvisadas e instala canvas + Three.js + Cinema Kit + configuração. */
export function installCinema(html: string, kit: string, init: string) {
  let doc = html
    .replace(/<script\b[^>]*\bsrc=["'][^"']*three[^"']*["'][^>]*>\s*<\/script>\s*/gi, '')
    .replace(/<script\b[^>]*\bid=["']aos-cinema-(?:kit|init)["'][^>]*>[\s\S]*?<\/script>\s*/gi, '')

  if (!/<canvas\b[^>]*\bid=["']aos-cinema["']/i.test(doc)) {
    doc = doc.replace(/<body\b[^>]*>/i, (tag) => `${tag}\n<canvas id="aos-cinema" aria-hidden="true"></canvas>`)
  }

  const block = [
    `<script src="${THREE_CDN}"></script>`,
    `<script id="aos-cinema-kit">\n${kit}\n</script>`,
    `<script id="aos-cinema-init">\n${init}\n</script>`,
    '',
  ].join('\n')
  return /<\/body>/i.test(doc)
    ? doc.replace(/<\/body>/i, (tag) => `${block}${tag}`)
    : `${doc}\n${block}`
}

/** Troca o código do kit por um marcador curto antes de mandar o HTML para a IA. */
export function compactCinema(html: string) {
  return html.replace(KIT_BLOCK, () => KIT_PLACEHOLDER)
}

/** Reverte `compactCinema` e repõe o kit se a IA o tiver removido. */
export function restoreCinema(html: string, kit: string) {
  if (html.includes(KIT_PLACEHOLDER)) return html.replace(KIT_PLACEHOLDER, () => kit)
  if (KIT_BLOCK.test(html) || !/AOSCinema\s*\.\s*mount/.test(html)) return html

  let doc = html
  const scripts = [`<script id="aos-cinema-kit">\n${kit}\n</script>`]
  if (!/<script\b[^>]*\bsrc=["'][^"']*three[^"']*["']/i.test(doc)) {
    scripts.unshift(`<script src="${THREE_CDN}"></script>`)
  }
  doc = doc.replace(/<body\b[^>]*>/i, (tag) => `${tag}\n${scripts.join('\n')}`)
  return doc
}

export function hasCinema(html: string) {
  return html.includes(KIT_PLACEHOLDER) || KIT_BLOCK.test(html) || /AOSCinema\s*\.\s*mount/.test(html)
}

const list = (options: Record<string, string>) =>
  Object.entries(options)
    .map(([id, label]) => `${id} (${label})`)
    .join(', ')

export const CINEMA_SCENE_PROMPT = `Como o estilo é cinematográfico realista, cada conceito inclui "scene": a cena 3D renderizada pelo AgencyOS Cinema Kit (céu HDR, reflexo planar, sombras suaves, luz volumétrica, partículas, desfoque de movimento e correção de cor). Escolha uma metáfora visual ligada ao negócio, diferente em cada conceito:
- preset: ${list(CINEMA_PRESETS)}
- hero: ${list(CINEMA_HEROES)}
- material: ${list(CINEMA_MATERIALS)}
- particles: ${list(CINEMA_PARTICLES)}
- grade: ${list(CINEMA_GRADES)}
- sun_elevation: 2 a 45 graus (2–10 = pôr do sol dramático com raios de luz; 25–45 = luz de dia)
- sun_azimuth: 140 a 220 (180 = sol de frente para a câmera, atrás do objeto principal)
- sun_color, sky_zenith, sky_horizon, object_color, ground_color: cores #hex coerentes com a paleta do conceito
- mood: a cena em uma frase, explicando a ligação com o negócio
Exemplos de raciocínio: advocacia/contabilidade → colunata de pedra, neutral ou noir; clínica/spa/estética → lago espelhado, cerâmica, cool; restaurante/pizzaria/churrascaria → rochas e brasas, warm; tecnologia/agência → estúdio, metal, anéis; arquitetura/imobiliária → monólitos em vale; joalheria/moda → esferas de metal em estúdio.`

export const CINEMA_LAYOUT_RULES = `Regras da cena 3D (estilo cinematográfico realista):
- A cena é renderizada pelo AgencyOS Cinema Kit, injetado automaticamente. NÃO escreva código Three.js/WebGL, não crie outro <canvas> e não carregue three.js.
- O primeiro filho do <body> é <canvas id="aos-cinema" aria-hidden="true"></canvas>; não o estilize.
- html e body podem ter background var(--color-bg) (o kit os deixa transparentes quando a cena roda; se o WebGL falhar, o fundo continua).
- As <section> em si são SEMPRE transparentes e sem backdrop-filter (a cena precisa aparecer nítida). O hero não tem painel nenhum: texto direto sobre a cena.
- Nas demais seções, o conteúdo fica dentro de cards/painéis translúcidos (ex.: .panel { background: color-mix(in srgb, var(--color-bg) 70%, transparent); backdrop-filter: blur(14px); border-radius }) que ocupam só a área do conteúdo, para manter contraste AA.
- O cabeçalho fixo tem fundo translúcido com blur desde o topo da página (o céu atrás pode ser claro), com links em var(--color-text).
- Texto sobre a cena com text-shadow suave. Deixe respiros (espaços altos com pouco conteúdo) entre capítulos para a cena aparecer: a câmera percorre a cena conforme o scroll da página inteira.`

export const CINEMA_EDIT_RULES = `Este site tem a cena 3D do AgencyOS Cinema Kit. Para mudar a cena, edite só o objeto passado para AOSCinema.mount (no script #aos-cinema-init), com estas opções: preset (${Object.keys(CINEMA_PRESETS).join('|')}), hero (${Object.keys(CINEMA_HEROES).join('|')}), material (${Object.keys(CINEMA_MATERIALS).join('|')}), particles (${Object.keys(CINEMA_PARTICLES).join('|')}), sun.elevation (2–45), sun.azimuth (140–220), sun.color, sky.zenith, sky.horizon, sky.ground, objectColor, groundColor, fog.density (0–0.05), rays (0–2), motionBlur (0–1.5), grade.exposure, grade.contrast, grade.saturation, grade.warmth (-1 a 1), grade.vignette, grade.grain. Mantenha o comentário "${KIT_PLACEHOLDER}" exatamente como está e não escreva outro código WebGL.`
