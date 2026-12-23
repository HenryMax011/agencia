import { FileCode2, FileJson2, FileType2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import {
  mergeSiteFiles,
  splitSiteHtml,
  updateSiteFile,
  type SiteFile,
  type SiteFileId,
} from '@/lib/siteFiles'

type Props = {
  html: string
  onChange: (html: string) => void
}

const FILE_ICONS: Record<SiteFileId, typeof FileCode2> = {
  'index.html': FileCode2,
  'styles.css': FileType2,
  'main.js': FileJson2,
}

export function SiteCodeEditor({ html, onChange }: Props) {
  const [files, setFiles] = useState<SiteFile[]>(() => splitSiteHtml(html))
  const [activeId, setActiveId] = useState<SiteFileId>('index.html')
  const [baselineHtml, setBaselineHtml] = useState(html)

  // HTML veio de fora (visual / IA) → re-sincroniza arquivos
  useEffect(() => {
    if (html === baselineHtml) return
    setFiles(splitSiteHtml(html))
    setBaselineHtml(html)
  }, [html, baselineHtml])

  const active = useMemo(
    () => files.find((file) => file.id === activeId) ?? files[0],
    [files, activeId],
  )

  const persist = (nextFiles: SiteFile[]) => {
    setFiles(nextFiles)
    const merged = mergeSiteFiles(nextFiles)
    setBaselineHtml(merged)
    onChange(merged)
  }

  const onEdit = (content: string) => {
    if (!active) return
    persist(updateSiteFile(files, active.id, content))
  }

  return (
    <div className="code-files">
      <aside className="code-files-tree" aria-label="Arquivos do site">
        <p className="code-files-kicker">Projeto</p>
        <div className="code-files-folder">
          <span className="code-files-folder-name">site/</span>
          <ul className="code-files-list">
            {files.map((file) => {
              const Icon = FILE_ICONS[file.id]
              return (
                <li key={file.id}>
                  <button
                    type="button"
                    className={`code-files-item ${activeId === file.id ? 'is-active' : ''}`}
                    onClick={() => setActiveId(file.id)}
                  >
                    <Icon size={14} />
                    <span>{file.name}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      </aside>

      <div className="code-files-pane">
        <div className="code-files-tabs">
          {files.map((file) => (
            <button
              key={file.id}
              type="button"
              className={`code-files-tab ${activeId === file.id ? 'is-active' : ''}`}
              onClick={() => setActiveId(file.id)}
            >
              {file.name}
            </button>
          ))}
        </div>
        <div className="code-files-meta">
          <span>{active?.name}</span>
          <em>{active?.language}</em>
        </div>
        <textarea
          className="code-files-editor"
          value={active?.content ?? ''}
          onChange={(e) => onEdit(e.target.value)}
          spellCheck={false}
          aria-label={`Editar ${active?.name ?? 'arquivo'}`}
        />
      </div>
    </div>
  )
}
