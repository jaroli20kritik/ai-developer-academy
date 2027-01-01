// Boot, routing and events.
import * as S from './store.js?v=d7ecc8cc';
import * as V from './views.js?v=d7ecc8cc';
import { esc, pct, shuffle, toast, paint, draw } from './ui.js?v=d7ecc8cc';
const $ = s => document.querySelector(s), main = $('#main');
const NAV = [['dashboard', 'Dashboard'], ['roadmap', 'Learning roadmap'], ['modules', 'Study modules'], ['plan', 'Daily study plan'], ['interview', 'Interview questions'], ['quiz', 'MCQ practice'], ['coding', 'Coding practice'], ['projects', 'Practical projects'], ['diagrams', 'Architecture diagrams'], ['glossary', 'AI glossary'], ['revision', 'Revision notes'], ['progress', 'Progress tracker'], ['mock', 'Mock interview']];
const PARENT = { lesson: 'modules', module: 'modules', day: 'plan', code: 'coding', project: 'projects' };
const local = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { return null; } };

let ready = false, quiz = local('aida-quiz'), mock = local('aida-mock'), term = '', gloss = '', kind = '', filter = { text: '', level: '', topic: '', state: '' }, downloads = null, current = '';
const saveQuiz = () => local('aida-quiz', quiz), saveMock = () => local('aida-mock', mock);

const PAGES = {
  dashboard: V.dashboard, roadmap: V.roadmap, modules: V.modules, plan: V.plan, projects: V.projects, diagrams: V.diagrams, revision: V.revision, progress: V.progress,
  interview: () => V.interviewPage(filter), coding: () => V.coding(kind), glossary: () => V.glossary(gloss), search: () => V.search(term), mock: () => V.mock(mock),
  quiz: () => !quiz ? V.quizHome() : quiz.result ? V.quizResult(quiz) : V.quizRun(quiz),
  lesson: V.lessonPage, module: V.module, day: n => V.day(+n), code: V.code, project: V.project
};
const route = () => { const [page, part] = (location.hash.slice(1) || 'dashboard').split('--'); const m = page.match(/^(lesson|module|day|code|project)-(.+)$/); return { name: m ? m[1] : page, arg: m?.[2], part, page }; };

function render(keep = false) {
  if (!ready) return;
  const r = route(), y = scrollY, open = keep ? [...main.querySelectorAll('details[open][id]')].map(d => d.id) : [], focus = keep ? document.activeElement : null;
  const at = focus && main.contains(focus) ? { id: focus.id, act: focus.dataset.act, v: focus.dataset.v, d: focus.dataset.id, s: focus.type === 'search' ? focus.selectionStart : null } : null;
  main.innerHTML = (Object.hasOwn(PAGES, r.name) ? PAGES[r.name] : V.missing)(r.arg);
  current = r.page;
  const tab = PARENT[r.name] || r.name;
  for (const a of document.querySelectorAll('#nav a')) a.hash === '#' + tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  document.title = `${main.querySelector('h1')?.textContent ?? ''} | AI developer academy`;
  paint(main); draw(main); tick();
  if (keep) {
    for (const id of open) document.getElementById(id)?.setAttribute('open', '');
    const el = at && (at.id ? document.getElementById(at.id) : at.act && [...main.querySelectorAll(`[data-act="${at.act}"]`)].find(b => b.dataset.v === at.v && b.dataset.id === at.d));
    if (el) { el.focus({ preventScroll: true }); if (at.s !== null) el.setSelectionRange(at.s, at.s); }
    scrollTo(0, y);
  } else { goPart(r.part); }
}
function goPart(part) {
  if (!part) return scrollTo(0, 0);
  const el = document.getElementById('part-' + part) || document.getElementById(part);
  if (el?.tagName === 'DETAILS') el.open = true;
  el?.scrollIntoView();
}
addEventListener('hashchange', () => { closeNav(); const r = route(); if (r.page === current && r.part) goPart(r.part); else { if (r.name === 'interview' && r.part) filter = { text: '', level: '', topic: '', state: '' }; render(); main.focus({ preventScroll: true }); } });

// ---------- timers ----------
function tick() {
  const c = $('#clock'); if (!c) return;
  const r = route().name; let left = null;
  if (r === 'quiz' && quiz && !quiz.result && quiz.end) left = quiz.end - Date.now();
  if (r === 'mock' && mock && !mock.done) left = mock.start + 180000 - Date.now();
  if (left === null) { c.textContent = 'No time limit'; return; }
  if (left <= 0 && r === 'quiz') return finish(true);
  const s = Math.max(0, Math.ceil(left / 1000)); c.textContent = s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : 'Time is up, finish your point'; c.classList.toggle('bad', s < 30);
}
setInterval(tick, 1000);

// ---------- quiz ----------
function start(title, ids, mins, day) {
  const byId = Object.fromEntries(V.mcqs().map(q => [q.id, q]));
  quiz = { title, mins, day, i: 0, end: mins ? Date.now() + mins * 60000 : 0, items: shuffle(ids.filter(id => byId[id])).map(id => ({ id, order: shuffle([0, 1, 2, 3]), pick: null })) };
  saveQuiz(); location.hash === '#quiz' ? render() : (location.hash = 'quiz');
}
function finish(timeout = false) {
  $('#toast').classList.remove('on');
  const topics = {}, bank = Object.fromEntries(V.mcqs().map(q => [q.id, q])); let right = 0;
  for (const it of quiz.items) {
    const t = topics[bank[it.id].topic] ??= [0, 0], ok = it.pick === 0; t[1]++; if (ok) { right++; t[0]++; }
    if (!ok) S.set('wrong_' + it.id, true); else if (S.get('wrong_' + it.id)) S.set('wrong_' + it.id, null);
  }
  quiz.timeout = timeout; quiz.result = { right, total: quiz.items.length, pct: pct(right, quiz.items.length), topics };
  S.set('quiz_' + Date.now(), { title: quiz.title, at: Date.now(), ...quiz.result }, true);
  if (quiz.day) S.set(`day_${quiz.day}_mcq`, true, true);
  saveQuiz(); render();
}

const copy = async (text, done = 'Copied') => { try { await navigator.clipboard.writeText(text); toast(done); } catch { toast('Copying is blocked here. Select the text instead.'); } };
async function saveFile(name, text) {
  if (!window.claude?.use) {                             // ordinary website, such as GitHub Pages
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([text])), download: name });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); return;
  }
  if (!downloads) return copy(text, 'Saving is not available here, so the file was copied');
  try { await downloads.save({ filename: name, data: text }); } catch { copy(text, 'Not saved. The file was copied instead'); }
}
const toggle = (k, studied) => { S.set(k, S.get(k) ? null : Date.now(), studied && !S.get(k)); render(true); };

const ACT = {
  copy: b => copy(b.parentElement.querySelector('code').textContent),
  copysol: () => copy($('#sol').value),
  save: b => { const f = b.dataset.src === 'file' ? V.D.files[b.dataset.id] : V.D.challenges.find(c => c.id === b.dataset.id); saveFile((f.path ?? f.file).split('/').pop(), f.text ?? f.source); },
  bookmark: b => toggle('bm_' + b.dataset.id), done: b => toggle('done_' + b.dataset.id, true), codedone: b => toggle('code_' + b.dataset.id, true),
  rate: b => { S.set('conf_' + b.dataset.id, +b.dataset.v, true); render(true); },
  daily: b => start(V.lesson(b.dataset.id).title, V.lesson(b.dataset.id).mcq.map(q => q.id), V.lesson(b.dataset.id).mcq.length > 5 ? 10 : 5, +b.dataset.day),
  weekly: b => { const q = shuffle(V.weekMcqs(+b.dataset.week)).slice(0, 50); start(`Week ${b.dataset.week} test`, q.map(x => x.id), q.length > 30 ? 60 : 25); },
  wrong: () => start('Revision of wrong answers', S.keys('wrong_').filter(k => S.get(k)).map(k => k.slice(6)), 0),
  prev: () => { quiz.i--; quiz.confirm = false; saveQuiz(); render(); }, next: () => { quiz.i++; quiz.confirm = false; saveQuiz(); render(); },
  submit: () => { if (!quiz.confirm && quiz.items.some(x => x.pick === null)) { quiz.confirm = true; const i = quiz.items.findIndex(x => x.pick === null); toast(`Question ${i + 1} has no answer. Press again to submit.`); render(true); } else finish(); },
  retake: () => start(quiz.title, quiz.items.map(x => x.id), quiz.mins, quiz.day), retrywrong: () => start('Retry: ' + quiz.title.replace(/^Retry: /, ''), quiz.items.filter(x => x.pick !== 0).map(x => x.id), 0),
  quizhome: () => { quiz = null; saveQuiz(); render(); },
  term: b => { gloss = b.dataset.term; },
  backup: () => copy(JSON.stringify(S.all()), 'Backup copied'),
  restore: () => { try { const ok = S.merge(JSON.parse($('#restore').value)); S.pushAll(); toast(ok ? 'Backup merged' : 'Nothing newer in that backup'); } catch { toast('That text is not a valid backup'); } },
  mockstart: () => {
    const focus = $('#mt').value, up = $('#ml').value; let pool = V.interview();
    if (focus === 'weak') pool = pool.filter(q => S.get('conf_' + q.id) === 1); else if (focus) pool = pool.filter(q => q.topic === focus);
    if (up) pool = pool.filter(q => /Senior|Experienced/.test(q.level));
    if (!pool.length) return toast('No questions match. Choose another focus or level.');
    mock = { ids: shuffle(pool).slice(0, +$('#mn').value).map(q => q.id), i: 0, start: Date.now(), rates: [], text: '', shown: false }; saveMock(); render();
  },
  mockshow: () => { mock.text = $('#mockans').value; mock.shown = true; saveMock(); render(true); },
  mockrate: b => { const v = +b.dataset.v; S.set('conf_' + mock.ids[mock.i], v, true); mock.rates.push(v); mock.i + 1 < mock.ids.length ? Object.assign(mock, { i: mock.i + 1, start: Date.now(), shown: false, text: '' }) : endMock(); saveMock(); render(); },
  mockquit: () => { mock.rates.length ? endMock() : mock = null; saveMock(); render(); }, mocknew: () => { mock = null; saveMock(); render(); }
};
function endMock() { mock.done = true; const c = v => mock.rates.filter(r => r === v).length; S.set('mock_' + Date.now(), { at: Date.now(), n: mock.rates.length, strong: c(3), weak: c(1) }, true); }

document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && /^(BUTTON|A)$/.test(b.tagName) && ACT[b.dataset.act]) ACT[b.dataset.act](b); });
document.addEventListener('change', e => {
  const t = e.target, a = t.dataset.act;
  if (a === 'day') { S.set(t.dataset.key, t.checked || null, t.checked); render(true); }
  if (a === 'pick') { quiz.items[quiz.i].pick = +t.value; quiz.confirm = false; saveQuiz(); }
  if (a === 'kind') { kind = t.value; render(true); }
  if (a === 'filter' && t.tagName === 'SELECT') { filter[t.id] = t.value; render(true); }
});
let wait;
document.addEventListener('input', e => {
  const t = e.target; clearTimeout(wait);
  if (t.dataset.key && t.tagName === 'TEXTAREA') { const k = t.dataset.key, v = t.value; S.set(k, v); }
  if (t.id === 'mockans' && mock) { mock.text = t.value; saveMock(); }
  if (t.id === 'text') { filter.text = t.value; wait = setTimeout(() => render(true), 200); }
  if (t.id === 'gloss') { gloss = t.value; wait = setTimeout(() => render(true), 150); }
  if (t.id === 'q') { term = t.value; wait = setTimeout(() => { if (route().name === 'search') render(true); else if (term.trim().length > 1) location.hash = 'search'; }, 250); }
});
document.addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.id === 'find') { term = $('#q').value; location.hash === '#search' ? render() : (location.hash = 'search'); $('#q').blur(); }
  if (e.target.id === 'quizform') {
    const ids = [...e.target.querySelectorAll('[name=t]:checked')].flatMap(c => V.weekMcqs(+c.value).map(q => q.id));
    if (!ids.length) return toast('Choose at least one week.');
    start('Practice quiz', shuffle(ids).slice(0, +$('#count').value), +$('#mins').value);
  }
});

// ---------- shell ----------
$('#nav').innerHTML = NAV.map(([h, t]) => `<a href="#${h}">${t}</a>`).join('') + '<button id="theme2" style="margin:14px 20px">Theme: auto</button>';
const closeNav = () => { $('#nav').classList.remove('open'); $('#menu').setAttribute('aria-expanded', 'false'); };
$('#menu').onclick = () => $('#menu').setAttribute('aria-expanded', String($('#nav').classList.toggle('open')));
$('#nav').addEventListener('click', e => { if (e.target.closest('a')) closeNav(); });
addEventListener('keydown', e => { if (e.key === 'Escape') closeNav(); });
function mode(m) { m === 'auto' ? delete document.body.dataset.mode : document.body.dataset.mode = m; for (const b of [$('#theme'), $('#theme2')]) b.textContent = 'Theme: ' + m; }
let theme = local('aida-theme') || 'auto'; mode(theme);
for (const b of [$('#theme'), $('#theme2')]) b.onclick = () => { theme = { auto: 'light', light: 'dark', dark: 'auto' }[theme]; local('aida-theme', theme); mode(theme); render(true); };

S.onChange(() => { const a = document.activeElement; if (!(a && /TEXTAREA|INPUT|SELECT/.test(a.tagName)) && !(route().name === 'quiz' && quiz) && !(route().name === 'mock' && mock)) render(true); });
try {
  const load = f => fetch(`data/${f}.json`, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
  const [lessons, course] = await Promise.all([load('lessons'), load('course')]);
  V.setData({ lessons, ...course }); ready = true; render();
} catch (err) { main.innerHTML = `<h1>The course did not load</h1><p>Check your connection and reload the page. (${esc(err.message)})</p>`; console.error(err); }
S.connect();
window.claude?.use?.('downloads').then(d => { downloads = d; }).catch(() => {});
