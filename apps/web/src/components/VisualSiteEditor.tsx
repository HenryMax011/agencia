import { Link2, MousePointer2, Type } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Button } from '@/components/ui'
import { restoreSiteScripts, withVisualEditorBridge } from '@/lib/visualEditorBridge'

type SelectionPayload = {
  tag: string
  text: string
  href: string
  color: string
  background: string
  fontSize: string
  path: string
}

type Props = {
  html: string
  onChange: (html: string) => void
  title?: string
}

function rgbToHex(input: string) {
  if (!input) return '#ffffff'
  if (input.startsWith('#')) return input
  const match = input.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i)
  if (!match) return '#ffffff'
  const toHex = (n: string) => Number(n).toString(16).padStart(2, '0')
  return `#${toHex(match[1])}${toHex(match[2])}${toHex(match[3])}`
}

export function VisualSiteEditor({ html, onChange, title = 'Editor visual' }: Props) {
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const lastFromVisual = useRef(html)
  const [srcDoc, setSrcDoc] = useState(() => withVisualEditorBridge(html))
  const [selected, setSelected] = useState<SelectionPayload | null>(null)
  const [draftText, setDraftText] = useState('')
  const [draftHref, setDraftHref] = useState('')
  const [draftColor, setDraftColor] = useState('#f4f5f7')
  const [draftBg, setDraftBg] = useState('#c8f531')
  const [draftSize, setDraftSize] = useState('16')

  // HTML veio de fora (código / IA / gerar) → recarrega iframe
  useEffect(() => {
    if (html === lastFromVisual.current) return
    lastFromVisual.current = html
    setSelected(null)
    setSrcDoc(withVisualEditorBridge(html))
  }, [html])

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const data = event.data
      if (!data || typeof data !== 'object') return

      if (data.type === 'agencyos-visual-html' && typeof data.html === 'string') {
        const restored = restoreSiteScripts(data.html)
        lastFromVisual.current = restored
        onChange(restored)
      }

      if (data.type === 'agencyos-visual-select') {
        const payload = (data.payload ?? null) as SelectionPayload | null
        setSelected(payload)
        if (payload) {
          setDraftText(payload.text)
          setDraftHref(payload.href)
          setDraftColor(rgbToHex(payload.color))
          setDraftBg(rgbToHex(payload.background === 'rgba(0, 0, 0, 0)' ? '#c8f531' : payload.background))
          setDraftSize(String(parseInt(payload.fontSize, 10) || 16))
        }
      }
    }

    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [onChange])

  const postApply = (patch: Record<string, string>) => {
    iframeRef.current?.contentWindow?.postMessage(
      { type: 'agencyos-visual-apply', ...patch },
      '*',
    )
  }

  const tagLabel = useMemo(() => {
    if (!selected) return null
    const map: Record<string, string> = {
      h1: 'Título',
      h2: 'Subtítulo',
      h3: 'Título menor',
      p: 'Parágrafo',
      a: 'Botão / link',
      button: 'Botão',
      li: 'Item de lista',
    }
    return map[selected.tag] ?? selected.tag.toUpperCase()
  }, [selected])

  return (
    <div className="visual-editor">
      <div className="visual-editor-canvas">
        <div className="visual-editor-bar">
          <MousePointer2 size={14} />
          <span>{title}</span>
          <em>Clique em textos, títulos e botões para editar</em>
        </div>
        <iframe
          ref={iframeRef}
          title="Editor visual do site"
          className="visual-editor-frame"
          srcDoc={srcDoc}
          sandbox="allow-scripts allow-same-origin"
        />
      </div>

      <aside className="visual-editor-side">
        <p className="visual-editor-side-kicker">Inspeção</p>
        {!selected ? (
          <div className="visual-editor-empty">
            <Type size={22} />
            <p>
              Selecione um elemento na prévia para editar como no WordPress: texto, cores e link do
              CTA.
            </p>
          </div>
        ) : (
          <div className="visual-editor-fields">
            <div className="visual-editor-chip">{tagLabel}</div>

            <label className="visual-editor-field">
              <span>Texto</span>
              <textarea
                className="field min-h-[96px]"
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                onBlur={() => postApply({ text: draftText })}
              />
            </label>

            {selected.tag === 'a' || selected.tag === 'button' ? (
              <label className="visual-editor-field">
                <span className="inline-flex items-center gap-1">
                  <Link2 size={12} /> Link / âncora
                </span>
                <input
                  className="field"
                  value={draftHref}
                  onChange={(e) => setDraftHref(e.target.value)}
                  onBlur={() => postApply({ href: draftHref })}
                  placeholder="#contato ou https://"
                />
              </label>
            ) : null}

            <div className="visual-editor-row">
              <label className="visual-editor-field">
                <span>Cor do texto</span>
                <input
                  type="color"
                  className="visual-editor-color"
                  value={draftColor}
                  onChange={(e) => {
                    setDraftColor(e.target.value)
                    postApply({ color: e.target.value })
                  }}
                />
              </label>
              <label className="visual-editor-field">
                <span>Fundo</span>
                <input
                  type="color"
                  className="visual-editor-color"
                  value={draftBg}
                  onChange={(e) => {
                    setDraftBg(e.target.value)
                    postApply({ background: e.target.value })
                  }}
                />
              </label>
            </div>

            <label className="visual-editor-field">
              <span>Tamanho (px)</span>
              <input
                className="field"
                type="number"
                min={10}
                max={120}
                value={draftSize}
                onChange={(e) => setDraftSize(e.target.value)}
                onBlur={() => postApply({ fontSize: `${draftSize}px` })}
              />
            </label>

            <Button
              variant="secondary"
              onClick={() => {
                postApply({
                  text: draftText,
                  href: draftHref,
                  color: draftColor,
                  background: draftBg,
                  fontSize: `${draftSize}px`,
                })
              }}
            >
              Aplicar no elemento
            </Button>
          </div>
        )}
      </aside>
    </div>
  )
}
