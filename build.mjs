// Turns content/ into docs/data/*.json. Fails when content is thin, duplicated or broken.
import fs from 'node:fs';
import crypto from 'node:crypto';
import * as C from './content/course.mjs';
const read = p => fs.readFileSync(p, 'utf8');
const errors = [];
const need = (ok, msg) => { if (!ok) errors.push(msg); };
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// --- small Markdown subset ---
const inline = s => esc(s)
  .replace(/`([^`]+)`/g, (_, c) => `<code>${c.replace(/\*/g, '&#42;').replace(/_/g, '&#95;')}</code>`)
  .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\*([^*]+)\*/g, '<em>$1</em>')
  .replace(/\[([^\]]+)\]\((https:[^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
const codeBlock = (code, lang = 'csharp') => `<div class="code" data-lang="${lang}"><button data-act="copy">Copy</button><pre><code>${esc(code.trimEnd())}</code></pre></div>`;
function md(text) {
  const out = [], lines = text.trim().split('\n');
  for (let i = 0; i < lines.length;) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    if (l.startsWith('```')) { const b = []; const [lang = 'text', run] = l.slice(3).trim().split(' '); i++; while (!lines[i].startsWith('```')) b.push(lines[i++]); i++; out.push(lang === 'out' ? `<p class="cap ok">Real output. This example was run before publishing.</p><pre class="out">${esc(b.join('\n'))}</pre>` : codeBlock(b.join('\n'), lang) + (/csharp|python/.test(lang) && !run ? '<p class="cap">Based on the official docs. Not run here, because it needs packages, a key or a service.</p>' : '')); continue; }
    if (l.startsWith('@out:')) { out.push(`<pre class="out">${esc(read(`labs/${l.slice(5)}.out`).trim())}</pre>`); i++; continue; }
    if (l.startsWith('|')) { const r = []; while (lines[i]?.startsWith('|')) r.push(lines[i++].slice(1, -1).split('|').map(c => inline(c.trim()))); out.push(`<table class="stack"><thead><tr>${r[0].map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${r.slice(2).map(x => `<tr>${x.map((c, j) => `<td data-l="${r[0][j]}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`); continue; }
    const kind = /^- /.test(l) ? 'ul' : /^\d+\. /.test(l) ? 'ol' : null;
    if (kind) { const re = kind === 'ul' ? /^- / : /^\d+\. /, b = []; while (lines[i] !== undefined && re.test(lines[i])) b.push(`<li>${inline(lines[i++].replace(re, ''))}</li>`); out.push(`<${kind}>${b.join('')}</${kind}>`); continue; }
    const b = []; while (lines[i]?.trim() && !/^(- |\d+\. |\||```|@out:)/.test(lines[i])) b.push(lines[i++]); out.push(`<p>${inline(b.join(' '))}</p>`);
  }
  return out.join('');
}

const LEVELS = { B: 'Beginner', I: 'Intermediate', A: 'Advanced', E: 'Experienced (3-5 years)', S: 'Senior' };
function questions(text, topic, prefix) {
  return text.trim().split(/\n(?=Q\[)/).map((block, i) => {
    const g = k => block.split('\n').filter(l => l.startsWith(k + ': ')).map(l => l.slice(3));
    const [, lv, q] = block.match(/^Q\[(\w)\]: (.*)/);
    need(g('A')[0] && g('X')[0] && g('F')[0] && g('E')[0], `${prefix} question ${i + 1} is missing a part`);
    return { id: `${prefix}-q${i + 1}`, topic, level: LEVELS[lv], q, a: inline(g('A')[0]), x: inline(g('X')[0]), f: inline(g('F')[0]), e: inline(g('E')[0]), code: g('C').length ? codeBlock(g('C').join('\n'), prefix === 'sc' ? 'sql' : 'csharp') : '' };
  });
}
function mcqs(text, topic, id) {
  return text.trim().split(/\n(?=Q: )/).map((block, i) => {
    const l = block.split('\n'), pick = c => l.filter(x => x.startsWith(c + ' ')).map(x => x.slice(2));
    need(pick('*').length === 1 && pick('-').length === 3 && pick('=').length === 1, `${id} MCQ ${i + 1} is malformed`);
    need(new Set([...pick('*'), ...pick('-')]).size === 4, `${id} MCQ ${i + 1} repeats an option`);
    return { id: `${id}-m${i + 1}`, topic, q: l[0].slice(3), options: [...pick('*'), ...pick('-')], why: inline(pick('=')[0]) };  // option 0 is correct; the app shuffles
  });
}

const PARTS = ['intro', 'why', 'hinglish', 'technical', 'analogy', 'diagram', 'steps', 'code', 'lines', 'usecase', 'mistakes', 'practices', 'iq', 'mcq', 'assignment', 'revision'];
const lessons = C.week1.map(([id]) => {
  const raw = read(`content/lessons/${id}.md`), [head, ...secs] = raw.split(/^## /m);
  const meta = Object.fromEntries(head.trim().split('\n').map(l => { const i = l.indexOf(':'); return [l.slice(0, i), l.slice(i + 1).trim()]; }));
  const s = Object.fromEntries(secs.map(x => { const i = x.indexOf('\n'); return [x.slice(0, i).trim(), x.slice(i + 1).trim()]; }));
  for (const p of PARTS) if (p !== 'code') need(s[p], `${id} lacks ${p}`);
  const iq = questions(s.iq, meta.title, id), mcq = mcqs(s.mcq, meta.title, id);
  need(iq.length >= 10, `${id}: ${iq.length} interview questions`); need(mcq.length >= 10, `${id}: ${mcq.length} MCQs`);
  const html = {}; for (const k of ['intro', 'why', 'hinglish', 'technical', 'analogy', 'steps', 'lines', 'usecase', 'mistakes', 'practices', 'assignment', 'revision', 'sources']) html[k] = md(s[k]);
  html.code = `<p>File: <code>labs/${meta.code}</code>. Run it with <code>dotnet run ${meta.code}</code> on the .NET 10 SDK. The <code>PublishAot=false</code> line skips the native compiler, so the file runs without downloading packages.</p>${codeBlock(read(`labs/${meta.code}`))}<p>Real output from .NET 10:</p><pre class="out">${esc(read(`labs/${meta.code.replace('.cs', '.out')}`).trim())}</pre>`;
  return { id, title: meta.title, module: +meta.module, mins: +meta.mins, diagram: s.diagram, html, iq, mcq };
});

// --- daily lessons: content/days/wN.md ---
const split = (text, mark) => text.split(new RegExp(`^${mark} `, 'm')).slice(1);
const examples = Object.fromEntries(split(read('content/days/w1-examples.md'), '@@').map(b => { const i = b.indexOf('\n'); return [b.slice(0, i).trim(), b.slice(i + 1)]; }));
for (const l of lessons) { need(examples[l.id], `${l.id} lacks a worked example`); l.html.example = md(examples[l.id]); l.day = lessons.indexOf(l) + 1; }
const DAY_PARTS = ['simple', 'hinglish', 'example', 'mistakes', 'remember', 'iq', 'mcq'];
const source = { 2: 'https://developers.openai.com/api/docs/guides/prompt-engineering|OpenAI: prompt engineering', 3: 'https://developers.openai.com/api/docs/guides/text|OpenAI: text generation;https://learn.microsoft.com/dotnet/ai/ichatclient|IChatClient in .NET', 4: 'https://github.com/pgvector/pgvector|pgvector;https://learn.microsoft.com/azure/search/vector-search-overview|Azure AI Search: vectors', 5: 'https://learn.microsoft.com/azure/search/retrieval-augmented-generation-overview|RAG overview, Microsoft;https://learn.microsoft.com/dotnet/ai/evaluation/libraries|.NET evaluation libraries', 6: 'https://learn.microsoft.com/agent-framework/|Microsoft Agent Framework;https://csharp.sdk.modelcontextprotocol.io/concepts/getting-started.html|MCP C# SDK: getting started', 7: 'https://learn.microsoft.com/azure/foundry/|Microsoft Foundry;https://learn.microsoft.com/dotnet/ai/azure-ai-services-authentication|Authenticating .NET AI apps', 8: 'https://docs.python.org/3/tutorial/|The Python tutorial' };
const topicLinks = [];
for (let w = 2; w <= 8; w++) for (const block of split(read(`content/days/w${w}.md`), '@@')) {
  const [head, ...rest] = block.split('\n'), [n, id, title] = head.split(' | ').map(s => s.trim());
  const body = rest.join('\n'), meta = k => body.match(new RegExp(`^${k}: ?(.*)$`, 'm'))?.[1].trim() || '';
  const s = Object.fromEntries(body.split(new RegExp(`^## (?=(?:${DAY_PARTS.join('|')})$)`, 'm')).slice(1).map(x => { const i = x.indexOf('\n'); return [x.slice(0, i).trim(), x.slice(i + 1).trim()]; }));
  for (const p of DAY_PARTS) need(s[p], `day ${n} lacks ${p}`);
  need(+n === lessons.length + 1, `day ${n} is out of order`);
  const iq = questions(s.iq, title, id), mcq = mcqs(s.mcq, title, id);
  need(iq.length >= 2 && mcq.length >= 3, `day ${n}: too few questions`);
  need(s.example.length > 700, `day ${n}: thin example`);
  const html = {}; for (const k of ['simple', 'hinglish', 'example', 'mistakes', 'remember']) html[k] = md(s[k]);
  html.sources = `<ul>${source[w].split(';').map(x => { const [u, t] = x.split('|'); return `<li><a href="${u}" target="_blank" rel="noopener">${t}</a></li>`; }).join('')}</ul>`;
  const topics = meta('topics') ? meta('topics').split(';').flatMap(g => { const [m, names] = [g.slice(0, g.indexOf(':')), g.slice(g.indexOf(':') + 1)]; return names.split(',').map(t => [+m, t.trim()]); }) : [];
  for (const t of topics) topicLinks.push([...t, id]);
  const dia = meta('diagram'); need(!dia || C.diagrams.some(d => d.id === dia), `day ${n}: no diagram ${dia}`);
  lessons.push({ id, day: +n, core: true, title, module: topics[0]?.[0] || [0, 2, 2, 4, 5, 6, 7, 10, 12][w], mins: 75, diagram: dia ? C.diagrams.find(d => d.id === dia).code : '', html, iq, mcq });
}
need(lessons.length === 56, `${lessons.length} lessons, expected 56`);
for (const [m, name, id] of topicLinks) { const t = C.modules.find(x => x.id === m)?.topics.find(t => t.name === name); need(t, `module ${m} has no topic "${name}"`); if (t && !t.lesson) t.lesson = id; }

const region = (file, tag) => { const m = read(`labs/${file}`).match(new RegExp(`(?://|--) <${tag}>\\n([\\s\\S]*?)(?://|--) </${tag}>`)); need(m, `no region ${tag}`); return m?.[1] ?? ''; };
const challenges = C.challenges.map(c => ({ ...c, problem: inline(c.problem), why: inline(c.why), solution: codeBlock(region(c.file, c.tag), c.file.endsWith('.sql') ? 'sql' : 'csharp'), source: read(`labs/${c.file}`) }));
const files = ['ai-chatbot/Program.cs', 'ai-chatbot/OpenAiClient.cs', 'ai-chatbot/ConversationStore.cs', 'ai-chatbot/OpenAiOptions.cs', 'ai-chatbot/appsettings.json', 'ai-chatbot/AiChatbot.csproj', 'ai-chatbot/wwwroot/index.html', 'ai-chatbot/Dockerfile', 'ai-chatbot/.dockerignore', 'ai-chatbot/README.md', 'ai-chatbot-tests/FakeOpenAi.cs', 'ai-chatbot-tests/smoke.sh'].map(p => ({ path: p, text: read('projects/' + p) }));
const guide = C.chatbotGuide.map(([title, text]) => ({ title, html: text === '@files' ? '' : md(text), files: text === '@files' }));
const glossary = read('content/glossary.txt').trim().split('\n').map(l => { const [term, def, hi, ex, rel] = l.split('|'); need(rel, `glossary: ${l}`); return { term, def, hi, ex, rel: rel.split(', ') }; });
const scenarios = questions(read('content/scenarios.md'), 'Scenarios', 'sc');

// cross checks
const all = [...lessons.flatMap(l => l.mcq), ...lessons.flatMap(l => l.iq), ...scenarios];
const seen = new Map(); for (const q of all) { const k = q.q.toLowerCase().replace(/\W+/g, ' '); need(!seen.has(k), `duplicate: ${q.q}`); seen.set(k, 1); }
need(new Set(glossary.map(g => g.term.toLowerCase())).size === glossary.length, 'duplicate glossary term');
for (const m of C.modules) for (const t of m.topics) if (t.lesson) need(lessons.some(l => l.id === t.lesson), `no lesson ${t.lesson}`);
for (const [l, c] of C.week1) need(challenges.some(x => x.id === c), `no challenge ${c}`);
const longest = lessons.flatMap(l => l.mcq).filter(q => q.options[0].length > Math.max(...q.options.slice(1).map(o => o.length))).length;
if (errors.length) { console.error('BUILD FAILED\n' + errors.join('\n')); process.exit(1); }

fs.mkdirSync('docs/data', { recursive: true });
const put = (n, d) => fs.writeFileSync(`docs/data/${n}.json`, JSON.stringify(d));
put('lessons', lessons);
put('course', { modules: C.modules, weeks: C.weeks, week1: C.week1.map(([lesson, exercise, task]) => ({ lesson, exercise, task })), later: C.later, diagrams: C.diagrams, projects: C.projects, guide, files, glossary, scenarios, challenges });
// Version stamp, so browsers never mix old and new files after an update.
const shell = ['index.html', 'app.js', 'views.js', 'ui.js', 'store.js', 'style.css'].map(f => [f, read(`docs/${f}`).replace(/\?v=[0-9a-f]{8}/g, '')]);
const stamp = crypto.createHash('sha256').update(shell.map(x => x[1]).join('') + read('docs/data/lessons.json') + read('docs/data/course.json')).digest('hex').slice(0, 8);
for (const [f, t] of shell) fs.writeFileSync(`docs/${f}`, f === 'index.html' ? t.replace(/"(app\.js|style\.css)"/g, `"$1?v=${stamp}"`) : t.replace(/from '(\.\/\w+\.js)'/g, `from '$1?v=${stamp}'`));
console.log({ lessons: lessons.length, mcq: lessons.flatMap(l => l.mcq).length, interview: lessons.flatMap(l => l.iq).length + scenarios.length, challenges: challenges.length, glossary: glossary.length, diagrams: C.diagrams.length + lessons.length, topics: C.modules.flatMap(m => m.topics).length, topicsReady: C.modules.flatMap(m => m.topics).filter(t => t.lesson).length, correctIsLongest: longest });
