const EDITOR_STYLE_ID = 'aos-editor-style'
const EDITOR_SCRIPT_ID = 'aos-editor-script'

const EDITOR_CSS = `
#${EDITOR_STYLE_ID} { display:none }
[data-aos-editable] { cursor: text; outline: 1px dashed transparent; outline-offset: 3px; transition: outline-color .12s ease; }
[data-aos-editable]:hover { outline-color: rgba(200,245,49,.35); }
[data-aos-selected] {
  outline: 2px solid #c8f531 !important;
  outline-offset: 4px;
  box-shadow: 0 0 0 4px rgba(200,245,49,.12);
}
body.aos-editing-mode { cursor: default; }
`

const EDITOR_JS = `
(function () {
  if (window.__aosVisualReady) return;
  window.__aosVisualReady = true;

  var SELECTOR = 'h1,h2,h3,h4,h5,h6,p,a,button,li,label,figcaption';
  var selected = null;

  function markEditables() {
    document.querySelectorAll(SELECTOR).forEach(function (el) {
      el.setAttribute('data-aos-editable', '1');
    });
  }

  function clearSelection() {
    document.querySelectorAll('[data-aos-selected]').forEach(function (el) {
      el.removeAttribute('data-aos-selected');
      el.removeAttribute('contenteditable');
    });
    selected = null;
  }

  function pathFor(el) {
    var parts = [];
    var node = el;
    while (node && node.nodeType === 1 && node !== document.documentElement) {
      var tag = node.tagName.toLowerCase();
      var parent = node.parentElement;
      if (parent) {
        var siblings = Array.prototype.filter.call(parent.children, function (c) {
          return c.tagName === node.tagName;
        });
        if (siblings.length > 1) {
          tag += ':nth-of-type(' + (siblings.indexOf(node) + 1) + ')';
        }
      }
      parts.unshift(tag);
      node = parent;
    }
    return parts.join(' > ');
  }

  function emitSelect(el) {
    if (!el) {
      parent.postMessage({ type: 'agencyos-visual-select', payload: null }, '*');
      return;
    }
    var cs = window.getComputedStyle(el);
    parent.postMessage({
      type: 'agencyos-visual-select',
      payload: {
        tag: el.tagName.toLowerCase(),
        text: el.innerText || '',
        href: el.getAttribute('href') || '',
        color: cs.color,
        background: cs.backgroundColor,
        fontSize: cs.fontSize,
        path: pathFor(el),
      },
    }, '*');
  }

  function serializeHtml() {
    var clone = document.documentElement.cloneNode(true);
    clone.querySelectorAll('[data-aos-selected]').forEach(function (el) {
      el.removeAttribute('data-aos-selected');
      el.removeAttribute('contenteditable');
    });
    clone.querySelectorAll('[data-aos-editable]').forEach(function (el) {
      el.removeAttribute('data-aos-editable');
      el.removeAttribute('contenteditable');
    });
    var style = clone.querySelector('#${EDITOR_STYLE_ID}');
    if (style) style.remove();
    var script = clone.querySelector('#${EDITOR_SCRIPT_ID}');
    if (script) script.remove();
    var noscriptReady = clone.querySelector('#aos-editor-boot');
    if (noscriptReady) noscriptReady.remove();
    return '<!DOCTYPE html>\\n' + clone.outerHTML;
  }

  function emitHtml() {
    parent.postMessage({ type: 'agencyos-visual-html', html: serializeHtml() }, '*');
  }

  function selectEl(el) {
    clearSelection();
    if (!el) {
      emitSelect(null);
      return;
    }
    selected = el;
    el.setAttribute('data-aos-selected', '1');
    el.setAttribute('contenteditable', 'true');
    el.focus();
    emitSelect(el);
  }

  document.addEventListener('click', function (e) {
    var el = e.target.closest(SELECTOR);
    if (!el || !document.body.contains(el)) {
      clearSelection();
      emitSelect(null);
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    selectEl(el);
  }, true);

  document.addEventListener('input', function () {
    if (!selected) return;
    emitSelect(selected);
    emitHtml();
  });

  document.addEventListener('blur', function (e) {
    if (e.target && e.target.getAttribute && e.target.getAttribute('contenteditable') === 'true') {
      emitHtml();
    }
  }, true);

  window.addEventListener('message', function (e) {
    var data = e.data || {};
    if (data.type === 'agencyos-visual-apply' && selected) {
      if (typeof data.text === 'string') selected.innerText = data.text;
      if (selected.tagName === 'A' && typeof data.href === 'string') {
        selected.setAttribute('href', data.href || '#');
      }
      if (typeof data.color === 'string' && data.color) selected.style.color = data.color;
      if (typeof data.background === 'string' && data.background) {
        selected.style.background = data.background;
      }
      if (typeof data.fontSize === 'string' && data.fontSize) {
        selected.style.fontSize = data.fontSize;
      }
      emitSelect(selected);
      emitHtml();
    }
    if (data.type === 'agencyos-visual-deselect') {
      clearSelection();
      emitSelect(null);
    }
  });

  document.body.classList.add('aos-editing-mode');
  markEditables();
  parent.postMessage({ type: 'agencyos-visual-ready' }, '*');
})();
`

const DISABLED_SCRIPT_TYPE = 'text/aos-disabled'

/**
 * Desliga os scripts do site durante a edição visual: o HTML salvo é serializado do DOM,
 * e animações (GSAP, Three.js) gravariam estados intermediários no código.
 */
function disableSiteScripts(html: string) {
  return html.replace(/<script\b([^>]*)>/gi, (full, attrs: string) => {
    if (/\bdata-aos-type=/i.test(attrs)) return full
    const type = attrs.match(/\stype\s*=\s*["']([^"']*)["']/i)?.[1] ?? ''
    const rest = attrs.replace(/\stype\s*=\s*["'][^"']*["']/i, '')
    return `<script type="${DISABLED_SCRIPT_TYPE}" data-aos-type="${type}"${rest}>`
  })
}

/** Reverte `disableSiteScripts` no HTML devolvido pelo editor visual. */
export function restoreSiteScripts(html: string) {
  return html.replace(/<script\b([^>]*)>/gi, (full, attrs: string) => {
    const type = attrs.match(/\sdata-aos-type="([^"]*)"/i)
    if (!type) return full
    const rest = attrs
      .replace(new RegExp(`\\stype="${DISABLED_SCRIPT_TYPE.replace('/', '\\/')}"`, 'i'), '')
      .replace(/\sdata-aos-type="[^"]*"/i, '')
    return type[1] ? `<script type="${type[1]}"${rest}>` : `<script${rest}>`
  })
}

/** Injeta bridge de edição visual no HTML do site (runtime isolado). */
export function withVisualEditorBridge(html: string) {
  const stripped = disableSiteScripts(stripVisualEditorBridge(html))
  const styleTag = `<style id="${EDITOR_STYLE_ID}">${EDITOR_CSS}</style>`
  const scriptTag = `<script id="${EDITOR_SCRIPT_ID}">${EDITOR_JS}</script>`

  if (/<\/head>/i.test(stripped)) {
    const withStyle = stripped.replace(/<\/head>/i, `${styleTag}</head>`)
    if (/<\/body>/i.test(withStyle)) {
      return withStyle.replace(/<\/body>/i, `${scriptTag}</body>`)
    }
    return `${withStyle}${scriptTag}`
  }

  return `${styleTag}${stripped}${scriptTag}`
}

export function stripVisualEditorBridge(html: string) {
  return html
    .replace(new RegExp(`<style[^>]*id=["']${EDITOR_STYLE_ID}["'][^>]*>[\\s\\S]*?<\\/style>`, 'i'), '')
    .replace(new RegExp(`<script[^>]*id=["']${EDITOR_SCRIPT_ID}["'][^>]*>[\\s\\S]*?<\\/script>`, 'i'), '')
    .replace(/\sdata-aos-editable="1"/g, '')
    .replace(/\sdata-aos-selected="1"/g, '')
    .replace(/\scontenteditable="true"/g, '')
}
