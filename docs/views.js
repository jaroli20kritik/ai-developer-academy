// One function per page. Each returns HTML; app.js handles events.
import * as S from './store.js?v=d7ecc8cc';
import { esc, pct, bar, codeBox, diagram } from './ui.js?v=d7ecc8cc';
export let D = {};                                   // course data
export const setData = d => { D = d; };
const COLORS = ['#e6261f', '#0a5cff', '#ffb400', '#00a05a', '#8a4bd6', '#00a3b4', '#e0559a', '#7a8794'];
export const lesson = id => D.lessons.find(l => l.id === id);
export const interview = () => [...D.lessons.flatMap(l => l.iq), ...D.scenarios];
export const mcqs = () => D.lessons.flatMap(l => l.mcq);
const link = (h, t, c = '') => `<a href="#${h}" class="${c}">${t}</a>`;
const marked = id => S.get('bm_' + id);
const bookmark = (id, label = 'Bookmark') => `<button data-act="bookmark" data-id="${id}" class="${marked(id) ? 'on' : ''}" aria-pressed="${!!marked(id)}">${marked(id) ? 'Bookmarked' : label}</button>`;

// ---------- progress figures ----------
export const dayItems = n => n <= 7
  ? [['lesson', 'Study the lesson and mark it complete'], ['mcq', 'Answer the 10 daily MCQs'], ['iq', 'Answer 5 interview questions aloud'], ['code', 'Finish the coding exercise'], ['task', 'Do the practical task'], ['rev', 'Go through the revision checklist']]
  : [['lesson', 'Study the lesson and mark it complete'], ['mcq', 'Answer the daily MCQs'], ['iq', 'Answer the interview questions aloud'], ['task', 'Do the practical task']];
export const dayDone = (n, k) => {
  if (k === 'lesson') return !!S.get('done_' + D.lessons[n - 1].id);
  if (n <= 7 && k === 'code') return !!S.get('code_' + D.week1[n - 1].exercise);
  return !!S.get(`day_${n}_${k}`);
};
export const dayComplete = n => dayItems(n).every(([k]) => dayDone(n, k));
export const quizzes = () => S.keys('quiz_').map(k => ({ key: k, ...S.get(k) })).sort((a, b) => b.at - a.at);
export function stats() {
  const topics = D.modules.flatMap(m => m.topics), done = t => t.lesson && S.get('done_' + t.lesson);
  const q = quizzes(), study = new Set(S.keys('study_').map(k => k.slice(6)));
  let streak = 0; const d = new Date(); if (!study.has(S.today(d))) d.setDate(d.getDate() - 1);
  while (study.has(S.today(d))) { streak++; d.setDate(d.getDate() - 1); }
  const by = {};
  for (const z of q) for (const [t, [r, n]] of Object.entries(z.topics || {})) { by[t] ??= [0, 0]; by[t][0] += r; by[t][1] += n; }
  const weak = Object.entries(by).map(([t, [r, n]]) => ({ t, p: pct(r, n), n })).filter(x => x.p < 70 && x.n >= 3).sort((a, b) => a.p - b.p);
  for (const l of D.lessons) { const low = l.iq.filter(x => S.get('conf_' + x.id) === 1).length; if (low >= 2 && !weak.some(w => w.t === l.title)) weak.push({ t: l.title, low }); }
  const topicsDone = topics.filter(done).length, next = Array.from({ length: 56 }, (_, i) => i + 1).find(n => !dayComplete(n)) || 56;
  return { topics: topics.length, topicsDone, overall: pct(topicsDone, topics.length), modules: D.modules.filter(m => m.topics.every(done)).length, streak,
    avg: q.length ? Math.round(q.reduce((s, z) => s + z.pct, 0) / q.length) : null, code: D.challenges.filter(c => S.get('code_' + c.id)).length,
    projects: D.guide.every((_, i) => S.get('proj_chatbot_' + i)) ? 1 : 0, next, weak, by };
}
const dayInfo = n => n <= 7 ? { focus: lesson(D.week1[n - 1].lesson).title, task: D.week1[n - 1].task } : { focus: D.lessons[n - 1].title, task: D.later[Math.floor((n - 8) / 7)][(n - 8) % 7].task };

function metro(next) {
  const W = 360, L = 30, R = 330, H = 50, step = (R - L) / 6; let svg = '';
  const x = (w, i) => w % 2 ? R - i * step : L + i * step, y = w => 34 + w * H;
  for (let w = 0; w < 8; w++) {
    const end = x(w, 6), side = w % 2 ? -1 : 1;
    svg += `<path d="M${x(w, 0)} ${y(w)}H${end}${w < 7 ? `l${side * 14} 14v${H - 28}l${-side * 14} 14` : ''}" fill="none" stroke="${COLORS[w]}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/>`;
  }
  for (let w = 0; w < 8; w++) {
    svg += `<text x="${L + 12}" y="${y(w) - 14}">Week ${w + 1}: ${esc(D.weeks[w].title)}</text>`;
    for (let i = 0; i < 7; i++) {
      const n = w * 7 + i + 1, cx = x(w, i), d = dayComplete(n), cur = n === next;
      svg += `<a href="#day-${n}" aria-label="Day ${n}: ${esc(dayInfo(n).focus)}${d ? ', complete' : ''}"><circle cx="${cx}" cy="${y(w)}" r="21" fill="transparent"/><circle cx="${cx}" cy="${y(w)}" r="${cur ? 11 : 7}" fill="${d ? 'var(--ink)' : 'var(--bg)'}" stroke="var(--ink)" stroke-width="${cur ? 4 : 2.5}"/>${cur ? `<text x="${cx}" y="${y(w) + 4}" text-anchor="middle">${n}</text>` : ''}</a>`;
    }
  }
  return `<div class="map"><svg viewBox="0 0 ${W} ${34 + 7 * H + 20}" role="group" aria-label="Course map, 56 days in 8 weeks">${svg}</svg></div>`;
}
const checklist = n => dayItems(n).map(([k, t]) => {
  const auto = k === 'lesson' || k === 'code', w = D.week1[n - 1], id = D.lessons[n - 1].id;
  const to = { lesson: link('lesson-' + id, 'Open'), mcq: `<button data-act="daily" data-id="${id}" data-day="${n}">Start</button>`, iq: link('lesson-' + id + '--iq', 'Open'), code: w ? link('code-' + w.exercise, 'Open') : '', task: '', rev: link('lesson-' + id + '--revision', 'Open') }[k];
  return `<label class="check"><input type="checkbox" ${dayDone(n, k) ? 'checked' : ''} ${auto ? 'disabled' : `data-act="day" data-key="day_${n}_${k}"`}><span>${t}${auto ? ' <small class="dim">(ticks when you mark it there)</small>' : ''}</span>${to}</label>`;
}).join('');

// ---------- pages ----------
export function dashboard() {
  const s = stats(), d = dayInfo(s.next), up = [s.next + 1, s.next + 2, s.next + 3].filter(n => n <= 56);
  return `<h1>Day ${s.next}: ${esc(d.focus)}</h1><div class="dash"><section>${metro(s.next)}
  <p class="small dim">Each station is one day of about two hours. A filled station is complete. Progress: ${S.sync}.</p></section>
  <section><h2 style="margin-top:0">Today's target</h2><p>${esc(d.task)}</p>${checklist(s.next)}<div class="row">${link('day-' + s.next, 'Open day ' + s.next, 'btn main')}${link('mock', 'Mock interview', 'btn')}</div></section></div>
  <h2>Your progress</h2><p>${s.overall}% of the full eight-week syllabus</p>${bar(s.overall)}
  <dl class="facts"><div><dt>Topics completed</dt><dd>${s.topicsDone} of ${s.topics}</dd></div><div><dt>Modules completed</dt><dd>${s.modules} of 12</dd></div><div><dt>Study streak</dt><dd>${s.streak} ${s.streak === 1 ? 'day' : 'days'}</dd></div><div><dt>Quiz average</dt><dd>${s.avg === null ? 'No quiz yet' : s.avg + '%'}</dd></div><div><dt>Coding exercises</dt><dd>${s.code} of ${D.challenges.length}</dd></div><div><dt>Projects completed</dt><dd>${s.projects} of 5</dd></div></dl>
  <div class="dash"><section><h2>Coming up</h2><ul class="list">${up.map(n => `<li>${link('day-' + n, 'Day ' + n)}: ${esc(dayInfo(n).focus)}</li>`).join('')}</ul></section>
  <section><h2>Needs revision</h2>${weakList(s)}</section></div>`;
}
const weakList = s => s.weak.length ? `<ul class="list">${s.weak.map(w => { const l = D.lessons.find(x => x.title === w.t); return `<li>${l ? link('lesson-' + l.id, esc(w.t)) : esc(w.t)} <span class="bad">${w.p !== undefined ? w.p + '% in quizzes' : w.low + ' weak interview answers'}</span></li>`; }).join('')}</ul>` : '<p>Nothing yet. Topics appear here when your quiz score is below 70%, or you rate two or more answers as weak.</p>';

export const roadmap = () => `<h1>Learning roadmap</h1><p>Eight weeks, about two hours a day. Every day has a lesson with a simple explanation, Hinglish and worked examples. Week 1 goes deepest. Weeks 2 to 8 have shorter core lessons, which will grow.</p>${metro(stats().next)}
  ${D.weeks.map((w, i) => `<h2>Week ${w.n}: ${esc(w.title)}</h2><p class="dim">${i ? 'Seven core lessons with examples and questions.' : 'Seven full lessons with C# labs.'}</p><ul class="list">${Array.from({ length: 7 }, (_, j) => i * 7 + j + 1).map(n => `<li>${link('day-' + n, 'Day ' + n)}: ${esc(dayInfo(n).focus)} ${dayComplete(n) ? '<span class="ok">Complete</span>' : ''}</li>`).join('')}</ul>`).join('')}`;

export function plan() { const s = stats(); return `<h1>Daily study plan</h1><p>You are on day ${s.next}. Work in order, or open any day.</p><div class="row">${link('day-' + s.next, 'Continue with day ' + s.next, 'btn main')}</div>${D.weeks.map((w, i) => `<details ${Math.floor((s.next - 1) / 7) === i ? 'open' : ''}><summary>Week ${w.n}: ${esc(w.title)}</summary><div><ul class="list">${Array.from({ length: 7 }, (_, j) => i * 7 + j + 1).map(n => `<li>${link('day-' + n, 'Day ' + n)}: ${esc(dayInfo(n).focus)} ${dayComplete(n) ? '<span class="ok">Complete</span>' : ''}</li>`).join('')}</ul></div></details>`).join('')}`; }

const recap = l => l.html.revision ?? l.html.remember;
export const weekOf = l => Math.ceil(l.day / 7);
export const weekMcqs = n => D.lessons.filter(l => weekOf(l) === n).flatMap(l => l.mcq);
const weekTest = w => `<h2>End of week ${w.n}</h2><p>The weekly test has ${Math.min(50, weekMcqs(w.n).length)} questions from this week. Aim for 80%, then revise every wrong answer.</p><div class="row"><button class="main" data-act="weekly" data-week="${w.n}">Start the week ${w.n} test</button>${link('revision', 'Revise weak areas', 'btn')}</div>`;
export function day(n) {
  if (!(n >= 1 && n <= 56)) return missing();
  const d = dayInfo(n), w = D.weeks[Math.floor((n - 1) / 7)], test = n % 7 ? '' : weekTest(w), nav = `<div class="row">${n > 1 ? link('day-' + (n - 1), 'Previous day', 'btn') : ''}${n < 56 ? link('day-' + (n + 1), 'Next day', 'btn') : ''}</div>`;
  if (n > 7) return `<p class="dim">Day ${n}, week ${w.n}</p><h1>${esc(d.focus)}</h1><div class="row">${link('lesson-' + D.lessons[n - 1].id, 'Open the lesson', 'btn main')}</div><h2>What you will remember</h2>${recap(D.lessons[n - 1])}<h2>Today's checklist</h2>${checklist(n)}<h2>Practical task</h2><p>${esc(d.task)}.</p>${test}${nav}`;
  const l = lesson(D.week1[n - 1].lesson), c = D.challenges.find(x => x.id === D.week1[n - 1].exercise);
  return `<p class="dim">Day ${n}, week 1. About ${l.mins + 45} minutes</p><h1>${esc(l.title)}</h1><h2>Learning objectives</h2><p>After today you can explain these points without notes.</p>${l.html.revision}
  <h2>Today's checklist</h2>${checklist(n)}<h2>Coding exercise</h2><p>${link('code-' + c.id, esc(c.title))}: ${c.problem}</p><h2>Practical task</h2><p>${esc(d.task)}</p>
  ${n === 7 ? `${test}<h3>Weekly coding challenge</h3><p>Combine <code>Chunk</code>, <code>Cosine</code> and <code>Fuse</code> in one console app. Load a text file, split it, score each chunk by shared words and by the cosine of its word counts, fuse the two rankings, and print the best three chunks for a question. You have built hybrid search without a model.</p>` : ''}${nav}`;
}

export const modules = () => `<h1>Study modules</h1><p>12 modules and ${stats().topics} topics. Linked topics are ready to study. The others are still to be written.</p><ul class="list">${D.modules.map(m => { const r = m.topics.filter(t => t.lesson).length, d = m.topics.filter(t => t.lesson && S.get('done_' + t.lesson)).length; return `<li><h3 style="margin-top:0">${link('module-' + m.id, `${m.id}. ${esc(m.title)}`)}</h3><p class="dim">${m.topics.length} topics, ${r ? `${r} ready, ${d} completed` : 'not written yet'}</p></li>`; }).join('')}</ul>`;
export function module(id) {
  const m = D.modules.find(x => x.id === +id); if (!m) return missing();
  return `<p>${link('modules', 'All modules')}</p><h1>${esc(m.title)}</h1><ul class="list">${m.topics.map(t => `<li>${t.lesson ? `${link('lesson-' + t.lesson, esc(t.name))} ${S.get('done_' + t.lesson) ? '<span class="ok">Complete</span>' : ''}<br><small class="dim">Lesson: ${esc(lesson(t.lesson).title)}</small>` : `${esc(t.name)}<br><small class="dim">Not written yet</small>`}</li>`).join('')}</ul>`;
}

export const question = (q, open) => `<details id="${q.id}" ${open ? 'open' : ''}><summary>${esc(q.q)}<br><span class="tag">${q.level}</span><span class="tag">${esc(q.topic)}</span>${S.get('conf_' + q.id) ? `<span class="tag">${['', 'Weak', 'Okay', 'Strong'][S.get('conf_' + q.id)]}</span>` : ''}</summary><div>${answer(q)}<div class="row" role="group" aria-label="Rate your answer">${rate(q.id)}${bookmark(q.id)}</div></div></details>`;
export const rate = id => ['Weak', 'Okay', 'Strong'].map((t, i) => `<button data-act="rate" data-id="${id}" data-v="${i + 1}" class="${S.get('conf_' + id) === i + 1 ? 'on' : ''}">${t}</button>`).join('');
export const answer = q => `<p>${q.a}</p>${q.code}<p><strong>Real-world example.</strong> ${q.x}</p><p><strong>Likely follow-ups.</strong> ${q.f}</p><p><strong>What the interviewer expects.</strong> ${q.e}</p>`;

const PARTS = [['intro', 'Introduction'], ['why', 'Why it matters'], ['hinglish', 'Simple Hinglish'], ['technical', 'Technical detail'], ['analogy', 'Analogy'], ['diagram', 'Diagram'], ['steps', 'Step by step'], ['example', 'Worked example'], ['code', 'C# lab'], ['lines', 'Code explained'], ['usecase', 'Project use case'], ['mistakes', 'Common mistakes'], ['practices', 'Best practices'], ['iq', 'Interview questions'], ['mcq', 'MCQs'], ['assignment', 'Assignment'], ['revision', 'Quick revision'], ['sources', 'Official sources']];
const CORE = [['simple', 'Simple explanation'], ['hinglish', 'Hinglish'], ['diagram', 'Diagram'], ['example', 'Worked examples'], ['mistakes', 'Common mistakes'], ['iq', 'Interview questions'], ['mcq', 'MCQs'], ['remember', 'Remember'], ['sources', 'Official sources']];
export function lessonPage(id) {
  const l = lesson(id); if (!l) return missing();
  const i = D.lessons.indexOf(l), parts = (l.core ? CORE : PARTS).filter(([k]) => k !== 'diagram' || l.diagram), done = S.get('done_' + id), best = quizzes().filter(z => z.topics?.[l.title]).map(z => pct(...z.topics[l.title]));
  const body = k => k === 'diagram' ? diagram(l.diagram) : k === 'hinglish' ? `<div class="hin" lang="hi-Latn">${l.html[k]}</div>` : k === 'iq' ? l.iq.map(q => question(q)).join('')
    : k === 'mcq' ? `<p>${l.mcq.length} questions, shown one at a time with explanations at the end.${best.length ? ` Your best score here is ${Math.max(...best)}%.` : ''}</p><button class="main" data-act="daily" data-id="${id}" data-day="${i + 1}">Start the MCQs</button>` : l.html[k];
  return `<p class="dim">${link('day-' + l.day, 'Day ' + l.day)}, ${link('module-' + l.module, `module ${l.module}`)}, about ${l.mins} minutes</p><h1>${esc(l.title)}</h1><div class="toc">${parts.map(([k, t]) => link(`lesson-${id}--${k}`, t)).join('')}</div>
  ${parts.map(([k, t]) => `<section id="part-${k}"><h2>${t}</h2>${body(k)}</section>`).join('')}
  <h2>Your notes</h2><textarea id="note" data-key="note_${id}" aria-label="Your notes" placeholder="Saved as you type">${esc(S.get('note_' + id) || '')}</textarea>
  <div class="row"><button class="${done ? 'on' : 'main'}" data-act="done" data-id="${id}">${done ? 'Completed. Undo' : 'Mark lesson complete'}</button>${bookmark(id)}${D.lessons[i + 1] ? link('lesson-' + D.lessons[i + 1].id, 'Next: ' + esc(D.lessons[i + 1].title), 'btn') : ''}</div>`;
}

export function interviewPage(f) {
  const all = interview(), uniq = k => [...new Set(all.map(q => q[k]))], words = f.text.toLowerCase().split(/\s+/).filter(Boolean);
  const hit = all.filter(q => (!f.level || q.level === f.level) && (!f.topic || q.topic === f.topic) && (!f.state || (f.state === 'bm' ? marked(q.id) : f.state === 'new' ? !S.get('conf_' + q.id) : S.get('conf_' + q.id) === 1)) && words.every(w => (q.q + q.a + q.topic).toLowerCase().includes(w)));
  const sel = (id, label, opts) => `<label>${label}<select id="${id}" data-act="filter">${opts.map(([v, t]) => `<option value="${esc(v)}" ${f[id] === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
  const rated = all.filter(q => S.get('conf_' + q.id)).length, strong = all.filter(q => S.get('conf_' + q.id) === 3).length;
  return `<h1>Interview questions</h1><p>${all.length} questions with full answers. You have rated ${rated}, and ${strong} are strong. Answer aloud before you open each one.</p>${bar(pct(strong, all.length))}<div class="row">${link('mock', 'Start a mock interview', 'btn main')}</div>
  <div class="filters"><label>Search<input id="text" data-act="filter" type="search" value="${esc(f.text)}"></label>${sel('level', 'Level', [['', 'All levels'], ...['Beginner', 'Intermediate', 'Advanced', 'Experienced (3-5 years)', 'Senior'].map(x => [x, x])])}${sel('topic', 'Topic', [['', 'All topics'], ...uniq('topic').map(x => [x, x])])}${sel('state', 'Show', [['', 'Everything'], ['new', 'Not rated yet'], ['weak', 'Rated weak'], ['bm', 'Bookmarked']])}</div>
  <p class="dim" role="status">${hit.length} ${hit.length === 1 ? 'question' : 'questions'}</p>${hit.map(q => question(q)).join('') || '<p>No question matches. Clear a filter to see more.</p>'}`;
}

// ---------- quiz ----------
export function quizHome() {
  const h = quizzes(), wrong = S.keys('wrong_').filter(k => S.get(k)).length;
  return `<h1>MCQ practice</h1><p>${mcqs().length} questions in the bank. Question and option order change each time.</p><form id="quizform"><h2>Build a quiz</h2><fieldset style="border:0;padding:0;margin:0"><legend class="dim">Weeks</legend>${D.weeks.map(w => `<label class="check"><input type="checkbox" name="t" value="${w.n}" ${w.n === Math.ceil(stats().next / 7) ? 'checked' : ''}><span>Week ${w.n}: ${esc(w.title)} (${weekMcqs(w.n).length})</span></label>`).join('')}</fieldset>
  <div class="filters"><label>Questions<select id="count"><option>10</option><option>20</option><option>50</option><option value="999">All chosen</option></select></label><label>Time limit<select id="mins"><option value="0">No limit</option><option value="10" selected>10 minutes</option><option value="25">25 minutes</option><option value="60">60 minutes</option></select></label></div><div class="row"><button class="main">Start quiz</button>${wrong ? `<button type="button" data-act="wrong">Revise ${wrong} wrong ${wrong === 1 ? 'answer' : 'answers'}</button>` : ''}</div></form>
  <h2>History</h2>${h.length ? `<ul class="list">${h.slice(0, 20).map(z => `<li><strong>${z.pct}%</strong> ${esc(z.title)}, ${z.right} of ${z.total}<br><small class="dim">${new Date(z.at).toLocaleString()}</small></li>`).join('')}</ul>` : '<p>Your results will be listed here.</p>'}`;
}
export function quizRun(z) {
  const it = z.items[z.i], q = mcqs().find(m => m.id === it.id), answered = z.items.filter(x => x.pick !== null).length;
  return `<div class="row" style="justify-content:space-between;margin-top:0"><strong>${esc(z.title)}</strong><strong id="clock" role="timer"></strong></div>${bar(pct(z.i + 1, z.items.length))}<p class="dim">Question ${z.i + 1} of ${z.items.length}, ${answered} answered</p>
  <fieldset style="border:0;padding:0;margin:0"><legend><h1 style="font-size:24px;line-height:1.3">${esc(q.q)}</h1></legend>${it.order.map(o => `<label class="opt"><input type="radio" name="o" data-act="pick" value="${o}" ${it.pick === o ? 'checked' : ''}><span>${esc(q.options[o])}</span></label>`).join('')}</fieldset>
  <div class="row"><button data-act="prev" ${z.i ? '' : 'disabled'}>Previous</button>${z.i < z.items.length - 1 ? '<button class="main" data-act="next">Next</button>' : ''}<button class="${z.i === z.items.length - 1 ? 'main' : ''}" data-act="submit">${z.confirm ? `Submit with ${z.items.length - answered} unanswered` : 'Submit test'}</button></div>`;
}
export function quizResult(z) {
  const r = z.result;
  return `<h1>${r.pct}%, ${r.right} of ${r.total} correct</h1><p>${z.timeout ? 'Time ran out, so the test was submitted. ' : ''}${r.pct >= 80 ? 'Above the 80% target.' : 'The target is 80%. Read the explanations, then retry the ones you missed.'}</p><div class="row">${r.pct < 100 ? '<button class="main" data-act="retrywrong">Retry wrong answers</button>' : ''}<button data-act="retake">Retake test</button><button data-act="quizhome">Back to practice</button></div>
  <h2>By topic</h2>${Object.entries(r.topics).map(([t, [a, n]]) => `<p style="margin:0">${esc(t)}: ${a} of ${n}</p>${bar(pct(a, n))}`).join('')}
  <h2>Review</h2>${[...z.items].sort((a, b) => (a.pick === 0) - (b.pick === 0)).map(it => { const q = mcqs().find(m => m.id === it.id), ok = it.pick === 0; return `<details ${ok ? '' : 'open'}><summary><span class="${ok ? 'ok' : 'bad'}">${ok ? 'Correct' : it.pick === null ? 'Not answered' : 'Wrong'}</span> ${esc(q.q)}</summary><div>${ok || it.pick === null ? '' : `<p>You chose: ${esc(q.options[it.pick])}</p>`}<p><strong>Correct answer:</strong> ${esc(q.options[0])}</p><p>${q.why}</p></div></details>`; }).join('')}`;
}

// ---------- coding ----------
export const coding = f => `<h1>Coding practice</h1><p>C# cannot run safely inside this page, so nothing here pretends to. Each challenge gives you a file with the tests inside. Run it on your machine, compare, then mark it done.</p><div class="filters"><label>Type<select id="kind" data-act="kind"><option value="">All types</option>${[...new Set(D.challenges.map(c => c.kind))].map(k => `<option ${f === k ? 'selected' : ''}>${k}</option>`).join('')}</select></label></div><ul class="list">${D.challenges.filter(c => !f || c.kind === f).map(c => `<li>${link('code-' + c.id, esc(c.title))} ${S.get('code_' + c.id) ? '<span class="ok">Done</span>' : ''}<br><span class="tag">${c.kind}</span><span class="tag">${c.level}</span></li>`).join('')}</ul>`;
export function code(id) {
  const c = D.challenges.find(x => x.id === id); if (!c) return missing();
  const sql = c.kind === 'SQL', done = S.get('code_' + id);
  return `<p>${link('coding', 'All challenges')}</p><h1>${esc(c.title)}</h1><p><span class="tag">${c.kind}</span><span class="tag">${c.level}</span></p><p>${c.problem}</p><h2>Examples and expected result</h2><pre class="out">${esc(c.io)}</pre>
  <h2>Your solution</h2><textarea id="sol" data-key="sol_${id}" spellcheck="false" autocapitalize="off" style="font-family:ui-monospace,monospace;min-height:220px" aria-label="Your solution" placeholder="Draft here. It is saved as you type.">${esc(S.get('sol_' + id) || '')}</textarea><div class="row"><button data-act="copysol">Copy my solution</button></div>
  <h2>Run it on your computer</h2>${sql ? '<ol><li>Create an empty PostgreSQL database.</li><li>Save the file below as <code>challenges.sql</code> and replace the marked query with yours.</li><li>Run <code>psql -d yourdb -f challenges.sql</code> and compare. For SQL Server, run the same statements in SSMS.</li></ol>' : `<ol><li>Install the .NET 10 SDK.</li><li>Save the file below as <code>${c.file}</code> and replace the part between the <code>${c.tag}</code> markers with yours.</li><li>Run <code>dotnet run ${c.file}</code>. ${c.file === 'Challenges.cs' ? 'Every line should begin with "ok".' : 'You should see 200, 429 and 200.'}</li></ol>`}
  <details><summary>Show the full test file (contains the solution)</summary><div>${codeBox(c.source, sql ? 'sql' : 'csharp')}<button data-act="save" data-src="challenge" data-id="${id}">Save file</button></div></details>
  <h2>Hints</h2>${c.hints.map((h, i) => `<details><summary>Hint ${i + 1}</summary><div>${esc(h)}</div></details>`).join('')}
  <h2>Solution</h2><details><summary>Show the solution and explanation</summary><div>${c.solution}<p>${c.why}</p><p><strong>Complexity.</strong> ${esc(c.big)}</p></div></details>
  <div class="row"><button class="${done ? 'on' : 'main'}" data-act="codedone" data-id="${id}">${done ? 'Done. Undo' : 'Mark as done'}</button></div>`;
}

// ---------- projects, diagrams, glossary ----------
export const projects = () => `<h1>Practical projects</h1><ul class="list">${D.projects.map(p => `<li><h3 style="margin-top:0">${link('project-' + p.id, `Project ${p.n}: ${esc(p.title)}`)}</h3><p class="dim">${p.ready ? `Full guide with tested code. ${D.guide.filter((_, i) => S.get('proj_chatbot_' + i)).length} of ${D.guide.length} sections done.` : 'Brief and design lesson. The full source is still to come.'}</p></li>`).join('')}</ul>`;
export function project(id) {
  const p = D.projects.find(x => x.id === id); if (!p) return missing();
  if (!p.ready) { const d = D.diagrams.find(x => x.id === p.diagram); return `<p>${link('projects', 'All projects')}</p><h1>${esc(p.title)}</h1><p>This is the brief. ${link('lesson-' + { pdf: 'chat-with-pdf', enterprise: 'agent-eval', agent: 'agent-eval', invoice: 'invoice-extraction' }[id], 'The lesson')} explains the design. The full source code and tests are still to come.</p><h2>What you will build</h2><ul>${p.brief.map(b => `<li>${esc(b)}</li>`).join('')}</ul><h2>Related architecture</h2><p>${esc(d.text)}</p>${diagram(d.code)}`; }
  return `<p>${link('projects', 'All projects')}</p><h1>${esc(p.title)}</h1><p>A streaming chatbot with no NuGet packages. Work through the sections and tick each one yourself.</p>${D.guide.map((g, i) => `<section><h2>${esc(g.title)}</h2>${g.title === 'Architecture' ? diagram(D.diagrams.find(d => d.id === 'openai').code) : ''}${g.files ? `<p>Type the files in this order, or save them. Keep the folder names.</p>${D.files.map((f, j) => `<details><summary>${esc(f.path)}</summary><div>${codeBox(f.text, f.path.endsWith('.cs') ? 'csharp' : 'text')}<button data-act="save" data-src="file" data-id="${j}">Save file</button></div></details>`).join('')}` : g.html}<label class="check"><input type="checkbox" data-act="day" data-key="proj_chatbot_${i}" ${S.get('proj_chatbot_' + i) ? 'checked' : ''}><span>I have finished this section</span></label></section>`).join('')}`;
}
export const diagrams = () => `<h1>Architecture diagrams</h1><p>Practise drawing these from memory. Interviewers often hand you a whiteboard.</p><div class="toc">${D.diagrams.map(d => link('diagrams--' + d.id, esc(d.title))).join('')}</div>${D.diagrams.map(d => `<section id="part-${d.id}"><h2>${esc(d.title)}</h2><p>${esc(d.text)}</p>${diagram(d.code)}</section>`).join('')}`;
export function glossary(t) {
  const w = t.toLowerCase(), hit = D.glossary.filter(g => (g.term + g.def).toLowerCase().includes(w));
  return `<h1>AI glossary</h1><p>${D.glossary.length} terms so far. The target is 200.</p><div class="filters"><label>Find a term<input id="gloss" data-act="gloss" type="search" value="${esc(t)}"></label></div><p class="dim" role="status">${hit.length} shown</p>${hit.map(g => `<details><summary>${esc(g.term)}</summary><div><p>${esc(g.def)}</p><p lang="hi-Latn"><strong>Hinglish.</strong> ${esc(g.hi)}</p><p><strong>Example.</strong> ${esc(g.ex)}</p><p class="dim">Related: ${g.rel.map(esc).join(', ')}</p></div></details>`).join('') || '<p>No term matches.</p>'}`;
}
export function revision() {
  const s = stats(), low = interview().filter(q => S.get('conf_' + q.id) === 1), bm = interview().filter(q => marked(q.id)), bl = D.lessons.filter(l => marked(l.id)), notes = D.lessons.filter(l => S.get('note_' + l.id)), wrong = S.keys('wrong_').filter(k => S.get(k)).length;
  return `<h1>Revision notes</h1><h2>Weak areas</h2>${weakList(s)}${wrong ? `<button class="main" data-act="wrong">Revise ${wrong} wrong ${wrong === 1 ? 'answer' : 'answers'}</button>` : ''}
  ${low.length ? `<h2>Questions you rated weak</h2>${low.map(q => question(q)).join('')}` : ''}${bm.length || bl.length ? `<h2>Bookmarks</h2>${bl.length ? `<ul class="list">${bl.map(l => `<li>${link('lesson-' + l.id, esc(l.title))}</li>`).join('')}</ul>` : ''}${bm.map(q => question(q)).join('')}` : ''}
  ${notes.length ? `<h2>Your notes</h2>${notes.map(l => `<h3>${link('lesson-' + l.id, esc(l.title))}</h3><p style="white-space:pre-wrap">${esc(S.get('note_' + l.id))}</p>`).join('')}` : ''}<h2>Revision by week</h2>${D.weeks.map(w => `<details><summary>Week ${w.n}: ${esc(w.title)}</summary><div>${D.lessons.filter(l => weekOf(l) === w.n).map(l => `<h3>${link('lesson-' + l.id, esc(l.title))}</h3>${recap(l)}`).join('')}</div></details>`).join('')}`;
}
export function progress() {
  const s = stats(), by = Object.entries(s.by);
  return `<h1>Progress tracker</h1><p>${s.topicsDone} of ${s.topics} topics, ${s.overall}% overall. Progress is ${S.sync}.</p>${D.modules.map(m => { const d = m.topics.filter(t => t.lesson && S.get('done_' + t.lesson)).length; return `<p style="margin:0">${link('module-' + m.id, esc(m.title))}: ${d} of ${m.topics.length}</p>${bar(pct(d, m.topics.length))}`; }).join('')}
  <h2>Quiz performance by topic</h2>${by.length ? by.map(([t, [a, n]]) => `<p style="margin:0">${esc(t)}: ${pct(a, n)}% of ${n} answers</p>${bar(pct(a, n))}`).join('') : '<p>Take a quiz to see this.</p>'}
  <h2>Mock interviews</h2>${S.keys('mock_').length ? `<ul class="list">${S.keys('mock_').sort().reverse().map(k => { const m = S.get(k); return `<li>${new Date(m.at).toLocaleDateString()}: ${m.n} questions, ${m.strong} strong, ${m.weak} weak</li>`; }).join('')}</ul>` : '<p>No mock interview yet.</p>'}
  <h2>Backup</h2><p>Copy your progress and keep it somewhere safe, or paste a backup to merge it. The newest value wins for each item.</p><div class="row"><button data-act="backup">Copy backup</button></div><label>Paste a backup<textarea id="restore"></textarea></label><div class="row"><button data-act="restore">Merge backup</button></div>`;
}

// ---------- mock interview ----------
export function mock(m) {
  if (!m) return `<h1>Mock interview</h1><p>Questions come one at a time with a three-minute clock. Speak your answer, or type the key points. Then compare it with the model answer and rate yourself honestly.</p><div class="filters"><label>Questions<select id="mn"><option>5</option><option>10</option><option>15</option></select></label><label>Focus<select id="mt"><option value="">Mixed</option><option value="Scenarios">Scenarios only</option><option value="weak">My weak questions</option></select></label><label>Level<select id="ml"><option value="">Beginner to senior</option><option value="up">Experienced and senior</option></select></label></div><button class="main" data-act="mockstart">Start interview</button>`;
  if (m.done) return `<h1>Interview finished</h1><p>${m.rates.filter(r => r === 3).length} strong, ${m.rates.filter(r => r === 2).length} okay, ${m.rates.filter(r => r === 1).length} weak. Weak questions are now in your revision notes.</p><div class="row"><button class="main" data-act="mocknew">New interview</button>${link('revision', 'Open revision notes', 'btn')}</div>`;
  const q = interview().find(x => x.id === m.ids[m.i]);
  return `<div class="row" style="justify-content:space-between;margin-top:0"><span class="dim">Question ${m.i + 1} of ${m.ids.length}</span><strong id="clock" role="timer"></strong></div><h1 style="font-size:28px">${esc(q.q)}</h1><p><span class="tag">${q.level}</span><span class="tag">${esc(q.topic)}</span></p><textarea id="mockans" aria-label="Your answer" placeholder="Key points of your answer">${esc(m.text || '')}</textarea>
  ${m.shown ? `<h2>Model answer</h2>${answer(q)}<h2>How was yours?</h2><div class="row">${['Weak', 'Okay', 'Strong'].map((t, i) => `<button data-act="mockrate" data-v="${i + 1}">${t}</button>`).join('')}</div>` : '<div class="row"><button class="main" data-act="mockshow">Show model answer</button><button data-act="mockquit">End interview</button></div>'}`;
}

// ---------- search ----------
const strip = h => h.replace(/<button.*?<\/button>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#42;/g, '*').replace(/&#95;/g, '_').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
let index;
export function search(term) {
  index ??= [...D.lessons.flatMap(l => (l.core ? CORE : PARTS).filter(([k]) => l.html[k]).map(([k, t]) => ({ h: `lesson-${l.id}--${k}`, t: l.title, k: t, b: strip(l.html[k]) }))), ...interview().map(q => ({ h: 'interview--' + q.id, t: q.q, k: 'Interview question', b: strip(q.a + ' ' + q.x + ' ' + q.f) })), ...D.glossary.map(g => ({ h: 'glossary', g: g.term, t: g.term, k: 'Glossary', b: g.def })), ...D.diagrams.map(d => ({ h: 'diagrams--' + d.id, t: d.title, k: 'Diagram', b: d.text })), ...D.challenges.map(c => ({ h: 'code-' + c.id, t: c.title, k: 'Coding challenge', b: strip(c.problem + ' ' + c.why) })), ...D.guide.filter(g => g.html).map(g => ({ h: 'project-chatbot', t: 'Project 1: ' + g.title, k: 'Project', b: strip(g.html) }))];
  const w = term.toLowerCase().split(/\s+/).filter(Boolean);
  const hits = w.length ? index.map(x => { const t = x.t.toLowerCase(), b = x.b.toLowerCase(); return w.every(y => t.includes(y) || b.includes(y)) ? { x, s: w.reduce((a, y) => a + (t.includes(y) ? 5 : 0) + Math.min(3, b.split(y).length - 1), 0) } : null; }).filter(Boolean).sort((a, b) => b.s - a.s) : [];
  return `<h1>Search</h1><p role="status">${w.length ? `${hits.length} results for "${esc(term)}"` : 'Type a word in the search box above.'}</p><ul class="list">${hits.slice(0, 40).map(({ x }) => { const p = Math.max(0, x.b.toLowerCase().indexOf(w[0]) - 60); return `<li><a href="#${x.h}" ${x.g ? `data-act="term" data-term="${esc(x.g)}"` : ''}>${esc(x.t)}</a> <span class="tag">${x.k}</span><br><span class="small dim">${p ? '…' : ''}${esc(x.b.slice(p, p + 170))}…</span></li>`; }).join('')}</ul>${hits.length > 40 ? '<p>Showing the best 40. Add a word to narrow it down.</p>' : ''}`;
}
export const missing = () => `<h1>Page not found</h1><p>That address does not match a page.</p>${link('dashboard', 'Go to the dashboard', 'btn main')}`;
