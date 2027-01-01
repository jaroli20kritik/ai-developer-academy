// Shared helpers: escaping, toast, code colouring, diagrams.
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const pct = (a, b) => b ? Math.round(100 * a / b) : 0;
export const bar = p => `<div class="bar" role="img" aria-label="${p}%"><i style="width:${p}%"></i></div>`;
export const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
let timer;
export function toast(text) { const t = document.getElementById('toast'); t.textContent = text; t.classList.add('on'); clearTimeout(timer); timer = setTimeout(() => t.classList.remove('on'), 2200); }
export const codeBox = (text, lang = 'csharp') => `<div class="code" data-lang="${lang}"><button data-act="copy">Copy</button><pre tabindex="0"><code>${esc(text)}</code></pre></div>`;

const CS = 'abstract|as|async|await|base|bool|break|case|catch|class|const|continue|decimal|default|do|double|else|false|finally|float|for|foreach|from|if|in|int|interface|internal|is|long|namespace|new|not|null|object|or|out|override|params|private|protected|public|readonly|record|ref|return|sealed|static|string|struct|switch|this|throw|true|try|using|var|virtual|void|when|where|while|yield';
const SQL = 'SELECT|FROM|WHERE|AND|OR|ORDER|BY|PARTITION|OVER|ROWS|BETWEEN|UNBOUNDED|PRECEDING|CURRENT|ROW|AS|WITH|EXISTS|IN|MAX|SUM|ROW_NUMBER|DESC|CREATE|TABLE|INDEX|ON|PRIMARY|KEY|NOT|NULL|REFERENCES|CHECK|IDENTITY|LIMIT|ANY';
export function paint(root) {
  for (const el of root.querySelectorAll('.code:not([data-done])')) {
    el.dataset.done = 1;
    const lang = el.dataset.lang; if (lang !== 'csharp' && lang !== 'sql') continue;
    const comment = lang === 'sql' ? '--[^\\n]*' : '//[^\\n]*';
    const str = lang === 'sql' ? "'[^'\\n]*'" : '[$@]*"(?:\\\\.|[^"\\\\\\n])*"';
    const re = new RegExp(`(${comment})|(${str})|\\b(${lang === 'sql' ? SQL : CS})\\b`, 'g');
    const code = el.querySelector('code');
    let out = '', last = 0; const src = code.textContent;
    for (const m of src.matchAll(re)) { out += esc(src.slice(last, m.index)) + `<span class="${m[1] ? 'c' : m[2] ? 's' : 'k'}">${esc(m[0])}</span>`; last = m.index + m[0].length; }
    code.innerHTML = out + esc(src.slice(last));
  }
}

let lib, n = 0;
const load = () => lib ??= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/mermaid@11.12.0/dist/mermaid.min.js'; s.onload = () => ok(window.mermaid); s.onerror = () => { lib = null; no(new Error('library')); }; document.head.append(s); });
export const isDark = () => getComputedStyle(document.body).colorScheme === 'dark' || (getComputedStyle(document.body).colorScheme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
export const diagram = code => `<div class="dia${code.startsWith('sequence') ? ' wide' : ''}" data-code="${esc(code)}"><p class="dim">Drawing the diagram</p></div>`;
export async function draw(root) {
  const todo = [...root.querySelectorAll('.dia[data-code]')]; if (!todo.length) return;
  let m;
  try { m = await load(); } catch { for (const d of todo) d.innerHTML = `<p>The diagram library could not be loaded. Here is the source.</p><pre>${esc(d.dataset.code)}</pre>`; return; }
  const dark = isDark();
  m.initialize({ startOnLoad: false, securityLevel: 'strict', theme: 'base', themeVariables: dark
    ? { darkMode: true, background: '#181d24', primaryColor: '#24406f', primaryTextColor: '#f1f3f5', primaryBorderColor: '#6ea0ff', lineColor: '#a5aeb8', clusterBkg: '#10151b', clusterBorder: '#4a5562', edgeLabelBackground: '#181d24', actorBkg: '#24406f', noteBkgColor: '#ffb400', noteTextColor: '#111', signalColor: '#f1f3f5', signalTextColor: '#f1f3f5', fontFamily: 'Figtree, sans-serif' }
    : { primaryColor: '#dfe9ff', primaryTextColor: '#111', primaryBorderColor: '#0a5cff', lineColor: '#111', clusterBkg: '#fff', clusterBorder: '#9aa3ad', edgeLabelBackground: '#f3f4f5', actorBkg: '#dfe9ff', noteBkgColor: '#ffb400', noteTextColor: '#111', fontFamily: 'Figtree, sans-serif' } });
  for (const d of todo) {
    if (!d.isConnected) continue;
    try { d.innerHTML = (await m.render('dia' + (++n), d.dataset.code)).svg; }
    catch { d.innerHTML = `<pre>${esc(d.dataset.code)}</pre>`; }
  }
}
