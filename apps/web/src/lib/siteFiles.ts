export type SiteFileId = 'index.html' | 'styles.css' | 'main.js'

export type SiteFile = {
  id: SiteFileId
  name: string
  language: 'html' | 'css' | 'javascript'
  content: string
}

const STYLE_LINK = '<link rel="stylesheet" href="./styles.css" />'
const SCRIPT_TAG = '<script src="./main.js" defer></script>'

/** Divide o HTML monolítico em arquivos virtuais editáveis. */
export function splitSiteHtml(html: string): SiteFile[] {
  let css = ''
  let js = ''
  let doc = html

  doc = doc.replace(/<style\b[^>]*>([\s\S]*?)<\/style>/gi, (_full, body: string) => {
    css += `${body.trim()}\n\n`
    return ''
  })

  doc = doc.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, (full, attrs: string, body: string) => {
    // Ignora scripts externos ou do bridge do editor visual
    if (/\bsrc\s*=/i.test(attrs) || /id=["']aos-editor-script["']/i.test(attrs)) {
      return full.includes('aos-editor') ? '' : full
    }
    if (/id=["']aos-editor/i.test(attrs)) return ''
    js += `${body.trim()}\n\n`
    return ''
  })

  // Remove artefatos do bridge visual
  doc = doc
    .replace(/<style[^>]*id=["']aos-editor-style["'][^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<link[^>]*href=["']\.\/styles\.css["'][^>]*>/gi, '')
    .replace(/<script[^>]*src=["']\.\/main\.js["'][^>]*><\/script>/gi, '')

  // Garante referência aos arquivos no head/body
  if (/<\/head>/i.test(doc)) {
    if (!/href=["']\.\/styles\.css["']/i.test(doc)) {
      doc = doc.replace(/<\/head>/i, `  ${STYLE_LINK}\n</head>`)
    }
  } else {
    doc = `${STYLE_LINK}\n${doc}`
  }

  if (/<\/body>/i.test(doc)) {
    if (!/src=["']\.\/main\.js["']/i.test(doc)) {
      doc = doc.replace(/<\/body>/i, `  ${SCRIPT_TAG}\n</body>`)
    }
  } else if (js.trim()) {
    doc = `${doc}\n${SCRIPT_TAG}`
  }

  return [
    {
      id: 'index.html',
      name: 'index.html',
      language: 'html',
      content: tidy(doc),
    },
    {
      id: 'styles.css',
      name: 'styles.css',
      language: 'css',
      content: tidy(css) || defaultCss(),
    },
    {
      id: 'main.js',
      name: 'main.js',
      language: 'javascript',
      content: tidy(js) || defaultJs(),
    },
  ]
}

/** Monta de volta um HTML único (para prévia / visual / storage). */
export function mergeSiteFiles(files: SiteFile[]): string {
  const htmlFile = files.find((f) => f.id === 'index.html')
  const cssFile = files.find((f) => f.id === 'styles.css')
  const jsFile = files.find((f) => f.id === 'main.js')

  let html = htmlFile?.content ?? '<!DOCTYPE html><html><head></head><body></body></html>'
  const css = (cssFile?.content ?? '').trim()
  const js = (jsFile?.content ?? '').trim()

  html = html
    .replace(/<link[^>]*href=["']\.\/styles\.css["'][^>]*>\s*/gi, '')
    .replace(/<script[^>]*src=["']\.\/main\.js["'][^>]*><\/script>\s*/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<script\b(?![^>]*\bsrc=)[^>]*>[\s\S]*?<\/script>/gi, '')

  const styleBlock = css ? `<style>\n${css}\n</style>\n` : ''
  const scriptBlock = js ? `<script>\n${js}\n</script>\n` : ''

  if (/<\/head>/i.test(html)) {
    html = html.replace(/<\/head>/i, `${styleBlock}</head>`)
  } else {
    html = `${styleBlock}${html}`
  }

  if (/<\/body>/i.test(html)) {
    html = html.replace(/<\/body>/i, `${scriptBlock}</body>`)
  } else {
    html = `${html}\n${scriptBlock}`
  }

  return tidy(html)
}

export function updateSiteFile(
  files: SiteFile[],
  id: SiteFileId,
  content: string,
): SiteFile[] {
  return files.map((file) => (file.id === id ? { ...file, content } : file))
}

function tidy(value: string) {
  return value.replace(/\n{3,}/g, '\n\n').trim()
}

function defaultCss() {
  return `/* Estilos do site */
:root {
  color-scheme: dark;
  font-family: Syne, Sora, sans-serif;
}

body {
  margin: 0;
  background: #050505;
  color: #f4f5f7;
}`
}

function defaultJs() {
  return `// Interações do site
document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener('click', (event) => {
    const id = link.getAttribute('href');
    if (!id || id === '#') return;
    const target = document.querySelector(id);
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({ behavior: 'smooth' });
  });
});`
}
