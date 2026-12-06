(function () {
'use strict';
const SM = window.SM, T = SM.topics, $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
const app = $('#app');
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const strip = s => String(s || '').replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const byId = id => T.find(t => t.id === id);
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
const fmtDate = ts => new Date(ts).toLocaleString('uk-UA', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const DAY = 864e5;

/* ---------- Нормалізація вмісту ---------- */
T.forEach(t => {
  t.sections = t.sections || []; t.tests = t.tests || []; t.cards = t.cards || []; t.glossary = t.glossary || [];
  t.tests.forEach((q, i) => { q.id = q.id || t.id + '-q' + (i + 1); q.topic = t.id; q.type = q.type || 'single'; });
  t.cards.forEach((c, i) => { c.id = t.id + '-c' + (i + 1); c.topic = t.id; c.kind = 'card'; });
  t.gcards = t.glossary.map((g, i) => ({ id: t.id + '-g' + (i + 1), topic: t.id, kind: 'term', q: g.t + (g.lat ? ' (' + g.lat + ')' : ''), a: g.d }));
  t.videos = SM.videos[t.id] || [];
});
const allQ = () => T.flatMap(t => t.tests);
const qById = id => allQ().find(q => q.id === id);
const allCards = () => T.flatMap(t => t.cards.concat(t.gcards));

/* ---------- Збереження прогресу: localStorage + резервна копія в IndexedDB ---------- */
const KEY = 'sudmed.progress.v1';
const blank = () => ({ v: 1, read: {}, attempts: [], q: {}, hardQ: {}, hardC: {}, cards: {}, plan: {}, recent: [], planStart: null, updated: 0 });
let S = blank(), lsOk = true, idb = null;
try { const raw = localStorage.getItem(KEY); if (raw) S = Object.assign(blank(), JSON.parse(raw)); } catch (e) { lsOk = false; }
function idbOpen() {
  return new Promise(res => {
    try {
      const r = indexedDB.open('sudmed', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => res(r.result); r.onerror = () => res(null);
    } catch (e) { res(null); }
  });
}
function idbPut() { if (!idb) return; try { idb.transaction('kv', 'readwrite').objectStore('kv').put(JSON.stringify(S), 'progress'); } catch (e) { } }
function idbGet() {
  return new Promise(res => {
    if (!idb) return res(null);
    try { const r = idb.transaction('kv').objectStore('kv').get('progress'); r.onsuccess = () => res(r.result || null); r.onerror = () => res(null); } catch (e) { res(null); }
  });
}
function save() {
  S.updated = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(S)); lsOk = true; } catch (e) { lsOk = false; }
  idbPut();
}
idbOpen().then(async db => {
  idb = db; if (!db) return;
  const raw = await idbGet();
  if (raw) { try { const b = JSON.parse(raw); if ((b.updated || 0) > (S.updated || 0)) { S = Object.assign(blank(), b); try { localStorage.setItem(KEY, raw); } catch (e) { } route(); } } catch (e) { } }
  else if (S.updated) idbPut();
});

/* ---------- Показники ---------- */
const readCount = t => t.sections.filter(s => S.read[t.id] && S.read[t.id][s.id]).length;
function bestScore(tid) {
  let b = null;
  S.attempts.forEach(a => { if (a.kind === 'topic' && a.topics[0] === tid && a.total >= 5) { const v = a.right / a.total; if (b === null || v > b) b = v; } });
  return b;
}
const cardsKnown = t => t.cards.concat(t.gcards).filter(c => (S.cards[c.id] || {}).box >= 1).length;
function topicProg(t) {
  const r = t.sections.length ? readCount(t) / t.sections.length : 0;
  const b = bestScore(t.id) || 0;
  const nc = t.cards.length + t.gcards.length, c = nc ? cardsKnown(t) / nc : 0;
  return Math.round((r * 0.5 + b * 0.35 + c * 0.15) * 100);
}
const overall = () => T.length ? Math.round(T.reduce((s, t) => s + topicProg(t), 0) / T.length) : 0;
const errorsOf = tid => allQ().filter(q => (!tid || q.topic === tid) && S.q[q.id] && S.q[q.id].last === 0);
const hardQOf = tid => allQ().filter(q => (!tid || q.topic === tid) && S.hardQ[q.id]);
const hardCOf = tid => allCards().filter(c => (!tid || c.topic === tid) && S.hardC[c.id]);
function needReview() {
  return T.map(t => {
    const why = [], b = bestScore(t.id), e = errorsOf(t.id).length, h = hardQOf(t.id).length + hardCOf(t.id).length;
    if (b !== null && b < 0.7) why.push('найкращий результат тесту ' + Math.round(b * 100) + '%');
    if (e) why.push('помилок у питаннях: ' + e);
    if (h) why.push('позначено складними: ' + h);
    return { t, why };
  }).filter(x => x.why.length);
}
function touch(tid, sec) {
  S.recent = S.recent.filter(r => !(r.t === tid && r.s === (sec || '')));
  S.recent.unshift({ t: tid, s: sec || '', ts: Date.now() }); S.recent = S.recent.slice(0, 8); save();
}

/* ---------- Дрібні шаблони ---------- */
const bar = (p, cls) => `<div class="bar ${cls || ''}" role="progressbar" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100"><i style="width:${p}%"></i></div>`;
const tLabel = t => `${SM.blocks[t.block].title.split(' ')[0] === 'Судова' ? 'СМ' : 'МП'} ${t.num}`;
const tLink = (t, tab) => `#/t/${t.id}${tab ? '/' + tab : ''}`;
const srcList = keys => (keys || []).map(k => `<li>${esc(SM.sources[k] || k)}</li>`).join('');
function head(title, sub, crumbs) {
  return `${crumbs ? `<nav class="crumbs">${crumbs}</nav>` : ''}<div class="phead"><h1>${title}</h1>${sub ? `<p class="lead">${sub}</p>` : ''}</div>`;
}
function topicCard(t) {
  const p = topicProg(t), b = bestScore(t.id);
  return `<a class="tcard" href="${tLink(t)}">
    <span class="tag ${t.block}">${tLabel(t)}${t.extra ? ' · самостійна робота' : ''}</span>
    <h3>${esc(t.title)}</h3>
    <p class="muted">${esc(t.lesson || '')}</p>
    ${bar(p)}
    <p class="meta"><span>${p}%</span><span>конспект ${readCount(t)}/${t.sections.length}</span><span>тест ${b === null ? '—' : Math.round(b * 100) + '%'}</span></p>
  </a>`;
}

/* ---------- Головна ---------- */
function vHome() {
  const o = overall(), nr = needReview(), day = planToday(), pl = SM.plan;
  const doneT = pl ? pl.days.reduce((s, d) => s + d.tasks.filter(k => S.plan[k.id]).length, 0) : 0, allT = pl ? pl.days.reduce((s, d) => s + d.tasks.length, 0) : 0;
  const recent = S.recent.map(r => { const t = byId(r.t); if (!t) return ''; const s = t.sections.find(x => x.id === r.s); return `<li><a href="${tLink(t, s ? 'notes/' + s.id : '')}">${esc(s ? s.title : t.title)}</a><span class="muted"> · ${tLabel(t)} · ${fmtDate(r.ts)}</span></li>`; }).join('');
  return `<section class="hero">
    <div>
      <p class="over">Навчальна платформа · цикл 7 днів</p>
      <h1>Судова медицина.<br>Медичне право України</h1>
      <p class="lead">Конспекти за силабусом і рекомендованими підручниками, тести з поясненнями, флешкартки, відеотека та план підготовки до заліку.</p>
      <p class="btns"><a class="btn primary" href="#/plan">Відкрити план на сьогодні</a><a class="btn" href="#/tests">Перевірити знання</a></p>
    </div>
    <div class="ring-box">
      <div class="ring" style="--p:${o}"><b>${o}%</b><small>загальний прогрес</small></div>
      <ul class="kv"><li><span>Тем у курсі</span><b>${T.length}</b></li><li><span>Спроб тестування</span><b>${S.attempts.length}</b></li><li><span>Завдань плану</span><b>${doneT}/${allT}</b></li></ul>
    </div>
  </section>
  ${!lsOk ? '<p class="note warn">Браузер не дозволяє зберігати дані сайту (приватний режим або заборона сховища). Прогрес діятиме лише до закриття вкладки — скористайтеся експортом у розділі «Про курс».</p>' : ''}
  <section class="grid2">
    <div class="panel">
      <h2>Семиденний план</h2>
      <ol class="days">${pl.days.map(d => { const dn = d.tasks.filter(k => S.plan[k.id]).length; return `<li class="${day === d.n ? 'cur' : ''}"><a href="#/plan/${d.n}"><b>День ${d.n}</b><span>${esc(d.title)}</span><em>${dn}/${d.tasks.length}</em></a>${bar(pct(dn, d.tasks.length), 'thin')}</li>`; }).join('')}</ol>
    </div>
    <div class="panel">
      <h2>Швидке тестування</h2>
      <p class="muted">У базі ${allQ().length} питань п’яти форматів. Режим контролю приховує відповіді до завершення.</p>
      <p class="btns col">
        <button class="btn" data-act="quick" data-kind="mix" data-n="15">Змішаний тест · 15 питань</button>
        <button class="btn" data-act="quick" data-kind="errors" ${errorsOf().length ? '' : 'disabled'}>Робота над помилками · ${errorsOf().length}</button>
        <button class="btn" data-act="quick" data-kind="final">Підсумковий контроль · 40 питань</button>
      </p>
      <h2 class="mt">Потребують повторення</h2>
      ${nr.length ? `<ul class="list">${nr.map(x => `<li><a href="${tLink(x.t)}">${tLabel(x.t)}. ${esc(x.t.short || x.t.title)}</a><span class="muted"> — ${esc(x.why.join('; '))}</span></li>`).join('')}</ul>` : '<p class="muted">Поки що немає. Тут з’являться теми з результатом тесту нижче 70%, з помилками або позначені складними.</p>'}
      <h2 class="mt">Останні опрацьовані матеріали</h2>
      ${recent ? `<ul class="list">${recent}</ul>` : '<p class="muted">Ви ще не відкривали жодного розділу.</p>'}
    </div>
  </section>
  ${Object.keys(SM.blocks).map(b => `<section><h2>${SM.blocks[b].title}</h2><p class="muted">${SM.blocks[b].note}</p><div class="tgrid">${T.filter(t => t.block === b).map(topicCard).join('')}</div></section>`).join('')}`;
}

/* ---------- Список тем ---------- */
function vTopics(f) {
  f = f || 'all';
  const ok = t => f === 'all' || t.block === f || (f === 'todo' && topicProg(t) < 100 && topicProg(t) > 0) || (f === 'new' && topicProg(t) === 0) || (f === 'review' && needReview().some(x => x.t === t));
  const fl = [['all', 'Усі'], ['sm', 'Судова медицина'], ['ml', 'Медичне право'], ['new', 'Не розпочаті'], ['todo', 'У процесі'], ['review', 'Потребують повторення']];
  const list = T.filter(ok);
  return head('Навчальні теми', 'Перелік відповідає силабусу. Теми, винесені силабусом на самостійну роботу, позначено окремо.') +
    `<div class="chips">${fl.map(x => `<a class="chip ${f === x[0] ? 'on' : ''}" href="#/topics/${x[0]}">${x[1]}</a>`).join('')}</div>
    <div class="tgrid">${list.map(topicCard).join('') || '<p class="muted">Немає тем за цим фільтром.</p>'}</div>`;
}

/* ---------- Сторінка теми ---------- */
const TABS = [['passport', 'Паспорт'], ['notes', 'Конспект'], ['glossary', 'Словник'], ['practice', 'Практика'], ['review', 'Повторення'], ['video', 'Відео'], ['test', 'Тест'], ['cards', 'Картки']];
function vTopic(id, tab, arg) {
  const t = byId(id); if (!t) return vNotFound();
  tab = tab || 'passport';
  const i = T.indexOf(t), prev = T[i - 1], next = T[i + 1];
  let body = '';
  if (tab === 'passport') body = tPassport(t);
  else if (tab === 'notes') body = tNotes(t, arg);
  else if (tab === 'glossary') body = tGlossary(t);
  else if (tab === 'practice') body = tPractice(t);
  else if (tab === 'review') body = tReview(t);
  else if (tab === 'video') body = tVideo(t);
  else if (tab === 'test') body = tTest(t);
  else if (tab === 'cards') body = tCards(t);
  return `<nav class="crumbs"><a href="#/topics">Теми</a> › <span>${SM.blocks[t.block].title}</span></nav>
  <div class="phead"><p class="over">${tLabel(t)}${t.extra ? ' · самостійна робота за силабусом' : ''}</p><h1>${esc(t.title)}</h1>
  <div class="tprog">${bar(topicProg(t))}<span>${topicProg(t)}%</span></div></div>
  <div class="tabs" role="tablist">${TABS.map(x => `<a role="tab" class="${tab === x[0] ? 'on' : ''}" href="${tLink(t, x[0])}">${x[1]}</a>`).join('')}</div>
  <div class="tbody">${body}</div>
  <nav class="pn">${prev ? `<a href="${tLink(prev)}">← ${tLabel(prev)}. ${esc(prev.short || prev.title)}</a>` : '<span></span>'}${next ? `<a href="${tLink(next)}">${tLabel(next)}. ${esc(next.short || next.title)} →</a>` : ''}</nav>`;
}
const ul = (a, cls) => a && a.length ? `<ul class="${cls || ''}">${a.map(x => `<li>${x}</li>`).join('')}</ul>` : '';
function tPassport(t) {
  return `<div class="cols">
    <div>
      <h2>Місце теми в програмі</h2><p>${t.place || ''}</p>
      <h2>Питання, які потрібно опрацювати</h2><ol>${(t.questions || []).map(x => `<li>${x}</li>`).join('')}</ol>
      <h2>Навчальні цілі</h2>${ul(t.goals)}
    </div>
    <div>
      <div class="panel"><h3>Після теми студент повинен знати</h3>${ul((t.outcomes || {}).know)}<h3>…і вміти</h3>${ul((t.outcomes || {}).can)}</div>
      <div class="panel"><h3>Джерела до теми</h3><ul class="small">${srcList(t.sources)}</ul>${t.srcNote ? `<p class="small muted">${t.srcNote}</p>` : ''}</div>
      <p class="btns"><a class="btn primary" href="${tLink(t, 'notes')}">Перейти до конспекту</a></p>
    </div></div>`;
}
function tNotes(t, sec) {
  const rd = S.read[t.id] || {};
  return `<div class="notes">
    <aside class="toc"><h3>Зміст</h3><ol>${t.sections.map(s => `<li class="${rd[s.id] ? 'done' : ''}"><a href="${tLink(t, 'notes/' + s.id)}">${esc(s.title)}</a></li>`).join('')}</ol>
    <p class="small muted">Опрацьовано ${readCount(t)} із ${t.sections.length}</p></aside>
    <div class="article">${t.sections.map(s => {
      const mq = t.tests.filter(q => q.sec === s.id);
      return `<section class="sec" id="sec-${s.id}"><h2>${esc(s.title)}</h2>${s.html}
      <div class="secbar">
        <label class="chk"><input type="checkbox" data-act="read" data-t="${t.id}" data-s="${s.id}" ${rd[s.id] ? 'checked' : ''}> Підрозділ опрацьовано</label>
        ${mq.length ? `<button class="btn sm" data-act="mini" data-t="${t.id}" data-s="${s.id}">Мінітест до підрозділу · ${mq.length}</button>` : ''}
      </div></section>`;
    }).join('')}
    ${t.mnemonics && t.mnemonics.length ? `<section class="sec"><h2>Мнемонічні підказки</h2>${ul(t.mnemonics, 'mn')}</section>` : ''}
    </div></div>`;
}
function tGlossary(t) {
  return `<p class="muted">Терміни цієї теми автоматично додаються до колоди флешкарток «Терміни».</p>
  <dl class="gloss">${t.glossary.map(g => `<div><dt>${esc(g.t)}${g.lat ? ` <i>${esc(g.lat)}</i>` : ''}</dt><dd>${g.d}</dd></div>`).join('')}</dl>`;
}
function tPractice(t) {
  const p = t.practice || {};
  return `<h2>Типові питання викладача</h2><ol>${(p.teacher || []).map(x => `<li>${x}</li>`).join('')}</ol>
  <h2>Практичні алгоритми</h2>${(p.algorithms || []).map(a => `<div class="algo"><h3>${a.title}</h3><ol>${a.steps.map(x => `<li>${x}</li>`).join('')}</ol></div>`).join('')}
  <h2>Ситуаційні задачі з розбором</h2>${(p.cases || []).map((c, i) => `<details class="case"><summary><b>Задача ${i + 1}.</b> ${c.q}</summary><div class="ans"><b>Розбір.</b> ${c.a}</div></details>`).join('')}
  <h2>Типові помилки студентів</h2>${ul(p.mistakes, 'bad')}
  ${p.interpret && p.interpret.length ? `<h2>Особливості інтерпретації результатів</h2>${ul(p.interpret)}` : ''}`;
}
function tReview(t) {
  const r = t.review || {};
  const blk = (h, a) => a && a.length ? `<div class="panel"><h3>${h}</h3>${ul(a)}</div>` : '';
  return `<div class="rgrid">${blk('Обов’язково запам’ятати', r.remember)}${blk('Ключові визначення', r.defs)}${blk('Основні класифікації', r.classes)}${blk('Найважливіші відмінності', r.diffs)}</div>
  <h2>Питання для самоперевірки</h2>${(r.self || []).map(x => `<details class="case"><summary>${x.q}</summary><div class="ans">${x.a}</div></details>`).join('')}
  <p class="btns"><a class="btn primary" href="${tLink(t, 'test')}">Пройти тест теми</a><a class="btn" href="${tLink(t, 'cards')}">Повторити картки</a></p>`;
}
const LANG = { uk: 'Українською', en: 'Англійською', ru: 'Російською' }, LVL = { base: 'базовий', deep: 'поглиблений', extra: 'додатковий' };
function videoItem(v, showTopic) {
  const t = byId(v.topic);
  return `<article class="vid"><h4><a href="${esc(v.url)}" target="_blank" rel="noopener">${esc(v.title)}</a></h4>
  <p class="meta"><span>${LANG[v.lang]}</span><span>${esc(v.channel)}</span>${v.dur ? `<span>${esc(v.dur)}</span>` : ''}<span>рівень: ${LVL[v.level] || v.level}</span>${showTopic && t ? `<span>${tLabel(t)}</span>` : ''}</p>
  <p>${v.desc}</p>${v.covers ? `<p class="small"><b>Питання теми:</b> ${v.covers}</p>` : ''}
  <p class="small muted">${v.check || ''}</p></article>`;
}
function ytSearch(q) { return 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q); }
function tVideo(t) {
  const groups = ['uk', 'en', 'ru'].map(l => { const vs = t.videos.filter(v => v.lang === l); return `<h2>${LANG[l]}</h2>${vs.length ? vs.map(v => videoItem(v)).join('') : '<p class="muted">Перевіреного якісного відео цією мовою для теми не підібрано.</p>'}`; }).join('');
  return `${groups}
  <div class="panel"><h3>Самостійний пошук на YouTube</h3><p class="small muted">Посилання відкривають пошукову видачу YouTube; ці результати не перевірялися.</p>
  <p class="chips">${(t.ytq || []).map(q => `<a class="chip" target="_blank" rel="noopener" href="${ytSearch(q)}">${esc(q)}</a>`).join('')}</p></div>`;
}
function tTest(t) {
  const at = S.attempts.filter(a => a.topics[0] === t.id && a.topics.length === 1).slice(-6).reverse();
  const kinds = {}; t.tests.forEach(q => { const k = q.case ? 'case' : q.type; kinds[k] = (kinds[k] || 0) + 1; });
  const KN = { single: 'одна відповідь', multi: 'кілька відповідей', match: 'відповідність', order: 'послідовність', case: 'ситуаційні задачі' };
  return `<div class="cols"><div>
    <h2>Тест теми</h2>
    <p>Питань у темі: <b>${t.tests.length}</b> (${Object.keys(kinds).map(k => KN[k] + ' — ' + kinds[k]).join(', ')}).</p>
    <p class="btns col">
      <button class="btn primary" data-act="tstart" data-t="${t.id}" data-mode="train">Навчальний режим — пояснення після кожної відповіді</button>
      <button class="btn" data-act="tstart" data-t="${t.id}" data-mode="exam">Режим контролю — відповіді лише наприкінці</button>
      <button class="btn" data-act="tstart" data-t="${t.id}" data-mode="train" data-only="errors" ${errorsOf(t.id).length ? '' : 'disabled'}>Лише мої помилки · ${errorsOf(t.id).length}</button>
      <button class="btn" data-act="tstart" data-t="${t.id}" data-mode="train" data-only="hard" ${hardQOf(t.id).length ? '' : 'disabled'}>Лише складні · ${hardQOf(t.id).length}</button>
    </p></div>
    <div class="panel"><h3>Останні спроби</h3>${at.length ? `<table class="tbl"><tr><th>Дата</th><th>Режим</th><th>Результат</th></tr>${at.map(a => `<tr><td>${fmtDate(a.ts)}</td><td>${a.mode === 'exam' ? 'контроль' : 'навчальний'}${a.kind === 'mini' ? ', мінітест' : ''}</td><td>${a.right}/${a.total} (${pct(a.right, a.total)}%)</td></tr>`).join('')}</table>` : '<p class="muted">Спроб ще не було.</p>'}</div></div>`;
}
function tCards(t) {
  const n = t.cards.length, g = t.gcards.length, due = t.cards.concat(t.gcards).filter(cardDue).length;
  return `<h2>Флешкартки теми</h2><p>Карток: ${n}, термінів зі словника: ${g}. Опановано: ${cardsKnown(t)} із ${n + g}.</p>
  <p class="btns col">
    <button class="btn primary" data-act="cstart" data-t="${t.id}" data-deck="all">Усі картки теми · ${n + g}</button>
    <button class="btn" data-act="cstart" data-t="${t.id}" data-deck="due" ${due ? '' : 'disabled'}>На повторення сьогодні · ${due}</button>
    <button class="btn" data-act="cstart" data-t="${t.id}" data-deck="term" ${g ? '' : 'disabled'}>Лише терміни · ${g}</button>
    <button class="btn" data-act="cstart" data-t="${t.id}" data-deck="hard" ${hardCOf(t.id).length ? '' : 'disabled'}>Лише складні · ${hardCOf(t.id).length}</button>
  </p>`;
}

/* ---------- Тестування ---------- */
let QZ = null;
function vTests() {
  const sel = t => `<label class="chk"><input type="checkbox" name="qt" value="${t.id}" checked> ${tLabel(t)}. ${esc(t.short || t.title)} <span class="muted">(${t.tests.length})</span></label>`;
  return head('Тестування', `Усього ${allQ().length} питань: одна відповідь, кілька відповідей, відповідність, послідовність, ситуаційні задачі.`) +
    `<form id="qform" class="cols">
    <div class="panel"><h3>Теми</h3>
      <p class="small"><a href="#" data-act="selall" data-v="1">Вибрати всі</a> · <a href="#" data-act="selall" data-v="0">Зняти всі</a></p>
      ${Object.keys(SM.blocks).map(b => `<h4>${SM.blocks[b].title}</h4>${T.filter(t => t.block === b).map(sel).join('')}`).join('')}
    </div>
    <div>
      <div class="panel"><h3>Режим</h3>
        <label class="chk"><input type="radio" name="mode" value="train" checked> Навчальний: правильна відповідь і пояснення одразу</label>
        <label class="chk"><input type="radio" name="mode" value="exam"> Контроль: без підказок, результат наприкінці</label>
        <h3>Набір питань</h3>
        <label class="chk"><input type="radio" name="only" value="" checked> Усі питання вибраних тем</label>
        <label class="chk"><input type="radio" name="only" value="errors"> Лише ті, де остання відповідь була помилковою (${errorsOf().length})</label>
        <label class="chk"><input type="radio" name="only" value="hard"> Лише позначені складними (${hardQOf().length})</label>
        <label class="chk"><input type="radio" name="only" value="new"> Лише ті, на які я ще не відповідав</label>
        <h3>Кількість</h3>
        <select name="n"><option>10</option><option selected>20</option><option>40</option><option value="0">усі</option></select>
        <p class="btns"><button class="btn primary" type="submit">Почати</button></p>
      </div>
    </div></form>
    <h2>Історія спроб</h2>${attemptsTable(S.attempts.slice(-15).reverse())}`;
}
function attemptsTable(a) {
  return a.length ? `<div class="scroll"><table class="tbl"><tr><th>Дата</th><th>Тест</th><th>Режим</th><th>Результат</th></tr>${a.map(x => `<tr><td>${fmtDate(x.ts)}</td><td>${esc(x.title)}</td><td>${x.mode === 'exam' ? 'контроль' : 'навчальний'}</td><td>${x.right}/${x.total} (${pct(x.right, x.total)}%)</td></tr>`).join('')}</table></div>` : '<p class="muted">Спроб ще не було.</p>';
}
function startQuiz(qs, o) {
  if (!qs.length) { alert('За цими умовами питань немає.'); return; }
  qs = shuffle(qs); if (o.n) qs = qs.slice(0, o.n);
  QZ = {
    title: o.title, mode: o.mode, kind: o.kind, topics: o.topics, back: o.back || '#/tests', i: 0, done: false, ts: Date.now(),
    items: qs.map(q => {
      const it = { q, a: null, checked: false, ok: null };
      if (q.type === 'single' || q.type === 'multi') it.perm = shuffle(q.opts.map((_, i) => i));
      if (q.type === 'match') { it.perm = shuffle(q.right.map((_, i) => i)); it.a = q.left.map(() => -1); }
      if (q.type === 'order') { let p; do { p = shuffle(q.items.map((_, i) => i)); } while (q.items.length > 1 && p.every((v, i) => v === i)); it.a = p; }
      return it;
    })
  };
  location.hash = '#/quiz';
  if (location.hash === '#/quiz') route();
}
function isRight(it) {
  const q = it.q, a = it.a;
  if (q.type === 'single') return a === q.ans;
  if (q.type === 'multi') return Array.isArray(a) && a.length === q.ans.length && q.ans.every(x => a.includes(x));
  if (q.type === 'match') return a.every((v, i) => v === i);
  if (q.type === 'order') return a.every((v, i) => v === i);
  return false;
}
const answered = it => it.q.type === 'single' ? it.a !== null : it.q.type === 'multi' ? (it.a || []).length > 0 : it.q.type === 'match' ? it.a.every(v => v >= 0) : true;
function qBody(it, reveal, idx) {
  const q = it.q, dis = reveal ? 'disabled' : '';
  let h = '';
  if (q.type === 'single' || q.type === 'multi') {
    const multi = q.type === 'multi', sel = multi ? (it.a || []) : [it.a], right = multi ? q.ans : [q.ans];
    h = `<div class="opts">${it.perm.map(oi => {
      const on = sel.includes(oi), r = right.includes(oi);
      const cls = reveal ? (r ? 'right' : on ? 'wrong' : '') : (on ? 'on' : '');
      const why = reveal && q.why && q.why[oi] ? `<small class="why">${q.why[oi]}</small>` : '';
      return `<label class="opt ${cls}"><input type="${multi ? 'checkbox' : 'radio'}" name="o${idx}" data-act="pick" data-i="${idx}" value="${oi}" ${on ? 'checked' : ''} ${dis}><span>${q.opts[oi]}${why}</span></label>`;
    }).join('')}</div>`;
  } else if (q.type === 'match') {
    h = `<div class="match">${q.left.map((l, li) => {
      const cls = reveal ? (it.a[li] === li ? 'right' : 'wrong') : '';
      return `<div class="mrow ${cls}"><span>${l}</span><select data-act="mpick" data-i="${idx}" data-l="${li}" ${dis}><option value="-1">— оберіть —</option>${it.perm.map(ri => `<option value="${ri}" ${it.a[li] === ri ? 'selected' : ''}>${esc(strip(q.right[ri]))}</option>`).join('')}</select>${reveal && it.a[li] !== li ? `<small class="why">Правильно: ${q.right[li]}</small>` : ''}</div>`;
    }).join('')}</div>`;
  } else if (q.type === 'order') {
    h = `<ol class="order">${it.a.map((oi, pos) => `<li class="${reveal ? (oi === pos ? 'right' : 'wrong') : ''}"><span>${q.items[oi]}</span>${reveal ? '' : `<span class="ob"><button type="button" data-act="omove" data-i="${idx}" data-p="${pos}" data-d="-1" ${pos === 0 ? 'disabled' : ''} aria-label="Вище">↑</button><button type="button" data-act="omove" data-i="${idx}" data-p="${pos}" data-d="1" ${pos === it.a.length - 1 ? 'disabled' : ''} aria-label="Нижче">↓</button></span>`}</li>`).join('')}</ol>
    ${reveal && !it.ok ? `<div class="why"><b>Правильна послідовність:</b><ol>${q.items.map(x => `<li>${x}</li>`).join('')}</ol></div>` : ''}`;
  }
  return h;
}
const QTYPE = { single: 'Одна правильна відповідь', multi: 'Кілька правильних відповідей', match: 'Встановіть відповідність', order: 'Розташуйте в правильній послідовності' };
function qFeedback(it) {
  const q = it.q, t = byId(q.topic), s = t.sections.find(x => x.id === q.sec);
  return `<div class="fb ${it.ok ? 'ok' : 'no'}"><p><b>${it.ok ? 'Правильно.' : 'Неправильно.'}</b> ${q.exp || ''}</p>
  <p class="small"><a href="${tLink(t, 'notes' + (s ? '/' + s.id : ''))}" target="_blank" rel="noopener">Розділ конспекту: ${tLabel(t)} — ${esc(s ? s.title : t.title)}</a></p></div>`;
}
function vQuiz() {
  if (!QZ) return head('Тест не розпочато', '') + '<p><a class="btn" href="#/tests">До вибору тесту</a></p>';
  if (QZ.done) return vQuizResult();
  const it = QZ.items[QZ.i], q = it.q, n = QZ.items.length, exam = QZ.mode === 'exam', reveal = !exam && it.checked;
  const last = QZ.i === n - 1;
  return `<div class="quiz">
    <div class="qtop"><span>${esc(QZ.title)} · ${exam ? 'режим контролю' : 'навчальний режим'}</span><span>${QZ.i + 1} / ${n}</span></div>
    ${bar(pct(QZ.i + (it.checked || exam && answered(it) ? 1 : 0), n), 'thin')}
    <p class="qtype">${q.case ? 'Ситуаційна задача · ' : ''}${QTYPE[q.type]} <span class="muted">· ${tLabel(byId(q.topic))}</span></p>
    ${q.case ? `<blockquote class="stem">${q.case}</blockquote>` : ''}
    <h2 class="qtext">${q.q}</h2>
    ${qBody(it, reveal, QZ.i)}
    ${reveal ? qFeedback(it) : ''}
    <div class="qnav">
      <button class="btn" data-act="qprev" ${QZ.i ? '' : 'disabled'}>← Назад</button>
      <label class="chk"><input type="checkbox" data-act="hardq" data-q="${q.id}" ${S.hardQ[q.id] ? 'checked' : ''}> Складне питання</label>
      ${exam ? (last ? '<button class="btn primary" data-act="qfinish">Завершити тест</button>' : '<button class="btn primary" data-act="qnext">Далі →</button>')
        : (!it.checked ? '<button class="btn primary" data-act="qcheck">Перевірити</button>' : last ? '<button class="btn primary" data-act="qfinish">Результат</button>' : '<button class="btn primary" data-act="qnext">Далі →</button>')}
    </div>
    ${exam ? `<div class="qmap">${QZ.items.map((x, i) => `<button data-act="qgo" data-i="${i}" class="${i === QZ.i ? 'cur' : ''} ${answered(x) && x.q.type !== 'order' ? 'ans' : ''}">${i + 1}</button>`).join('')}</div>` : ''}
    <p class="small"><a href="#" data-act="qquit">Перервати тест</a></p></div>`;
}
function finishQuiz() {
  QZ.items.forEach(it => {
    if (!it.checked) { it.ok = answered(it) && isRight(it); it.checked = true; recordQ(it); }
  });
  const right = QZ.items.filter(x => x.ok).length;
  S.attempts.push({ ts: Date.now(), title: QZ.title, mode: QZ.mode, kind: QZ.kind, topics: QZ.topics, right, total: QZ.items.length });
  if (S.attempts.length > 300) S.attempts = S.attempts.slice(-300);
  QZ.done = true; save();
}
function recordQ(it) { const r = S.q[it.q.id] || { r: 0, w: 0 }; it.ok ? r.r++ : r.w++; r.last = it.ok ? 1 : 0; r.ts = Date.now(); S.q[it.q.id] = r; }
function vQuizResult() {
  const right = QZ.items.filter(x => x.ok).length, n = QZ.items.length, p = pct(right, n);
  const byT = {}; QZ.items.forEach(it => { const k = it.q.topic; byT[k] = byT[k] || [0, 0]; byT[k][1]++; if (it.ok) byT[k][0]++; });
  return `<div class="quiz">${head('Результат: ' + right + ' із ' + n + ' (' + p + '%)', esc(QZ.title) + ' · ' + (p >= 90 ? 'відмінний рівень' : p >= 70 ? 'достатній рівень' : 'тему варто повторити'))}
  ${bar(p)}
  ${Object.keys(byT).length > 1 ? `<table class="tbl"><tr><th>Тема</th><th>Результат</th></tr>${Object.keys(byT).map(k => `<tr><td><a href="${tLink(byId(k))}">${tLabel(byId(k))}. ${esc(byId(k).short || byId(k).title)}</a></td><td>${byT[k][0]}/${byT[k][1]}</td></tr>`).join('')}</table>` : ''}
  <p class="btns"><a class="btn primary" href="${QZ.back}">Готово</a><button class="btn" data-act="qretry">Повторити помилкові (${n - right})</button></p>
  <h2>Розбір відповідей</h2>
  ${QZ.items.map((it, i) => `<details class="case rev ${it.ok ? 'ok' : 'no'}" ${it.ok ? '' : 'open'}><summary><b>${i + 1}.</b> ${strip(it.q.q)} — <em>${it.ok ? 'правильно' : 'помилка'}</em></summary>
  ${it.q.case ? `<blockquote class="stem">${it.q.case}</blockquote>` : ''}${qBody(it, true, i)}${qFeedback(it)}</details>`).join('')}</div>`;
}

/* ---------- Флешкартки (інтервальне повторення за Лейтнером) ---------- */
const BOX = [0, 1, 2, 4, 7];
const cardDue = c => { const s = S.cards[c.id]; return !s || (s.due || 0) <= Date.now(); };
let CS = null;
function vCards() {
  const all = allCards(), due = all.filter(cardDue), hard = hardCOf();
  return head('Флешкартки', `Усього ${all.length}: ${all.filter(c => c.kind === 'card').length} карток і ${all.filter(c => c.kind === 'term').length} термінів зі словників. «Знаю» переносить картку на рівень вище й відкладає повторення (1, 2, 4, 7 днів), «Повторити» повертає на початок.`) +
    `<p class="btns"><button class="btn primary" data-act="cstart" data-deck="due" ${due.length ? '' : 'disabled'}>На повторення сьогодні · ${due.length}</button>
    <button class="btn" data-act="cstart" data-deck="hard" ${hard.length ? '' : 'disabled'}>Складні · ${hard.length}</button>
    <button class="btn" data-act="cstart" data-deck="all">Усі поспіль</button></p>
    <div class="scroll"><table class="tbl"><tr><th>Тема</th><th>Карток</th><th>Опановано</th><th>До повторення</th><th></th></tr>
    ${T.map(t => { const cs = t.cards.concat(t.gcards); return `<tr><td>${tLabel(t)}. ${esc(t.short || t.title)}</td><td>${cs.length}</td><td>${cardsKnown(t)}</td><td>${cs.filter(cardDue).length}</td><td><button class="btn sm" data-act="cstart" data-t="${t.id}" data-deck="all">Повторити</button></td></tr>`; }).join('')}</table></div>`;
}
function startCards(tid, deck) {
  let cs = tid ? byId(tid).cards.concat(byId(tid).gcards) : allCards();
  if (deck === 'due') cs = cs.filter(cardDue); else if (deck === 'hard') cs = cs.filter(c => S.hardC[c.id]); else if (deck === 'term') cs = cs.filter(c => c.kind === 'term');
  if (!cs.length) { alert('У цій колоді зараз немає карток.'); return; }
  CS = { list: shuffle(cs), i: 0, flip: false, know: 0, again: 0, back: tid ? tLink(byId(tid), 'cards') : '#/cards' };
  location.hash = '#/study'; if (location.hash === '#/study') route();
}
function vStudy() {
  if (!CS) return head('Колоду не вибрано', '') + '<p><a class="btn" href="#/cards">До карток</a></p>';
  if (CS.i >= CS.list.length) return head('Колоду пройдено', `Знаю: ${CS.know}. На повторення: ${CS.again}.`) + `<p class="btns"><a class="btn primary" href="${CS.back}">Готово</a></p>`;
  const c = CS.list[CS.i], t = byId(c.topic), st = S.cards[c.id] || { box: 0 };
  return `<div class="study"><div class="qtop"><span>${tLabel(t)} · ${c.kind === 'term' ? 'термін' : 'картка'} · рівень ${st.box || 0}/4</span><span>${CS.i + 1} / ${CS.list.length}</span></div>
  ${bar(pct(CS.i, CS.list.length), 'thin')}
  <div class="fcard ${CS.flip ? 'flip' : ''}" role="button" tabindex="0" data-act="flip" aria-live="polite"><span class="side">${CS.flip ? 'Відповідь' : 'Питання'}</span><div>${CS.flip ? c.a : c.q}</div>${CS.flip ? '' : '<span class="hint">Натисніть, щоб побачити відповідь</span>'}</div>
  <div class="qnav">${CS.flip ? '<button class="btn" data-act="cans" data-v="0">Повторити</button><button class="btn primary" data-act="cans" data-v="1">Знаю</button>' : '<button class="btn primary" data-act="flip">Показати відповідь</button>'}
  <label class="chk"><input type="checkbox" data-act="hardc" data-c="${c.id}" ${S.hardC[c.id] ? 'checked' : ''}> Складна картка</label></div>
  <p class="small"><a href="${CS.back}">Завершити</a></p></div>`;
}

/* ---------- План на 7 днів ---------- */
function planToday() { if (!S.planStart) return 0; const d = Math.floor((Date.now() - S.planStart) / DAY) + 1; return d >= 1 && d <= 7 ? d : 0; }
const KIND = { study: 'Вивчення', video: 'Відео', test: 'Перевірка', review: 'Повторення', practice: 'Практика' };
function vPlan(n) {
  const pl = SM.plan, cur = planToday(); n = +n || cur || 1;
  const d = pl.days.find(x => x.n === n) || pl.days[0];
  const mins = d.tasks.reduce((s, k) => s + k.min, 0), done = d.tasks.filter(k => S.plan[k.id]).length;
  return head('План підготовки на 7 днів', pl.intro) +
    `<div class="panel planset"><span>${S.planStart ? 'Початок циклу: <b>' + new Date(S.planStart).toLocaleDateString('uk-UA') + '</b>' + (cur ? ` · сьогодні день ${cur}` : ' · цикл поза межами 7 днів') : 'Дата початку не задана — дні можна проходити у власному темпі.'}</span>
    <span><button class="btn sm" data-act="pstart">Почати цикл сьогодні</button> ${S.planStart ? '<button class="btn sm" data-act="pclear">Скинути дату</button>' : ''}</span></div>
    <div class="chips">${pl.days.map(x => `<a class="chip ${x.n === d.n ? 'on' : ''}" href="#/plan/${x.n}">День ${x.n}${cur === x.n ? ' · сьогодні' : ''}</a>`).join('')}</div>
    <div class="phead"><h2>День ${d.n}. ${esc(d.title)}</h2><p class="lead">${d.focus}</p>
    <p class="meta"><span>Орієнтовно ${Math.floor(mins / 60)} год ${mins % 60 ? mins % 60 + ' хв' : ''}</span><span>Виконано ${done}/${d.tasks.length}</span></p>${bar(pct(done, d.tasks.length))}</div>
    <ol class="tasks">${d.tasks.map(k => { const t = k.topic && byId(k.topic); return `<li class="${S.plan[k.id] ? 'done' : ''}"><label><input type="checkbox" data-act="ptask" data-id="${k.id}" ${S.plan[k.id] ? 'checked' : ''}>
      <span class="tk"><span class="tag k-${k.kind}">${KIND[k.kind]}</span> <b>${k.min} хв</b>${k.prio ? ' <span class="tag prio">пріоритет</span>' : ''}</span>
      <span class="tx">${k.text}</span></label>
      ${k.link ? `<a class="btn sm" href="${k.link}">${k.go || 'Відкрити'}</a>` : t ? `<a class="btn sm" href="${tLink(t, k.tab || 'notes')}">${k.go || 'Відкрити'}</a>` : ''}</li>`; }).join('')}</ol>
    <div class="panel"><h3>Пріоритетність тем</h3>${pl.priority}</div>`;
}

/* ---------- Прогрес ---------- */
function vProgress() {
  const o = overall(), nr = needReview(), hq = hardQOf(), hc = hardCOf(), er = errorsOf();
  const pl = SM.plan, doneT = pl.days.reduce((s, d) => s + d.tasks.filter(k => S.plan[k.id]).length, 0), allT = pl.days.reduce((s, d) => s + d.tasks.length, 0);
  const ansd = Object.keys(S.q).length, avg = S.attempts.length ? Math.round(S.attempts.reduce((s, a) => s + a.right / a.total, 0) / S.attempts.length * 100) : 0;
  return head('Особистий прогрес', 'Прогрес теми = 50% опрацьовані підрозділи конспекту + 35% найкращий результат тесту теми + 15% опановані картки.') +
    `<div class="stats"><div><b>${o}%</b><span>матеріалу опрацьовано</span></div><div><b>${S.attempts.length}</b><span>пройдено тестів</span></div><div><b>${avg}%</b><span>середній результат</span></div><div><b>${ansd}/${allQ().length}</b><span>питань бачили</span></div><div><b>${doneT}/${allT}</b><span>завдань плану</span></div></div>
    <h2>За темами</h2><div class="scroll"><table class="tbl"><tr><th>Тема</th><th>Прогрес</th><th>Конспект</th><th>Найкращий тест</th><th>Картки</th><th>Помилки</th></tr>
    ${T.map(t => { const b = bestScore(t.id); return `<tr><td><a href="${tLink(t)}">${tLabel(t)}. ${esc(t.short || t.title)}</a></td><td class="pc">${bar(topicProg(t), 'thin')}${topicProg(t)}%</td><td>${readCount(t)}/${t.sections.length}</td><td>${b === null ? '—' : Math.round(b * 100) + '%'}</td><td>${cardsKnown(t)}/${t.cards.length + t.gcards.length}</td><td>${errorsOf(t.id).length}</td></tr>`; }).join('')}</table></div>
    <div class="cols">
      <div><h2>Теми, які потребують повторення</h2>${nr.length ? `<ul class="list">${nr.map(x => `<li><a href="${tLink(x.t, 'review')}">${tLabel(x.t)}. ${esc(x.t.short || x.t.title)}</a> — ${esc(x.why.join('; '))}</li>`).join('')}</ul>` : '<p class="muted">Немає.</p>'}
      <h2>Виконання плану</h2><ul class="list">${pl.days.map(d => { const dn = d.tasks.filter(k => S.plan[k.id]).length; return `<li><a href="#/plan/${d.n}">День ${d.n}. ${esc(d.title)}</a> — ${dn}/${d.tasks.length}</li>`; }).join('')}</ul></div>
      <div><h2>Складні питання</h2>
      ${hq.length || er.length ? `<p class="btns"><button class="btn sm" data-act="quick" data-kind="hard" ${hq.length ? '' : 'disabled'}>Тест зі складних · ${hq.length}</button><button class="btn sm" data-act="quick" data-kind="errors" ${er.length ? '' : 'disabled'}>Тест із помилок · ${er.length}</button></p>
      <ul class="list small">${hq.concat(er.filter(q => !S.hardQ[q.id])).slice(0, 25).map(q => `<li>${strip(q.q)} <span class="muted">· ${tLabel(byId(q.topic))}${S.hardQ[q.id] ? ' · складне' : ''}${S.q[q.id] && S.q[q.id].last === 0 ? ' · помилка' : ''}</span></li>`).join('')}</ul>` : '<p class="muted">Немає позначених питань і помилок.</p>'}
      <h2>Складні картки</h2>${hc.length ? `<p class="btns"><button class="btn sm" data-act="cstart" data-deck="hard">Повторити · ${hc.length}</button></p>` : '<p class="muted">Немає.</p>'}</div>
    </div>
    <h2>Історія тестування</h2>${attemptsTable(S.attempts.slice().reverse().slice(0, 30))}`;
}

/* ---------- Відеотека ---------- */
function vVideos(ft, fl, fv) {
  ft = ft || 'all'; fl = fl || 'all'; fv = fv || 'all';
  const all = T.flatMap(t => t.videos.map(v => Object.assign({ topic: t.id }, v)));
  const list = all.filter(v => (ft === 'all' || v.topic === ft) && (fl === 'all' || v.lang === fl) && (fv === 'all' || v.level === fv));
  const opt = (v, l, c) => `<option value="${v}" ${c === v ? 'selected' : ''}>${l}</option>`;
  return head('Відеотека', `Відео на YouTube, згруповані за темами й мовами. У базі ${all.length}. Для кожного відео назву й канал звірено з даними YouTube; спосіб перевірки змісту вказано в описі.`) +
    `<form class="filters" id="vform"><label>Тема <select name="t">${opt('all', 'усі теми', ft)}${T.map(t => opt(t.id, tLabel(t) + '. ' + (t.short || t.title), ft)).join('')}</select></label>
    <label>Мова <select name="l">${opt('all', 'усі', fl)}${Object.keys(LANG).map(l => opt(l, LANG[l], fl)).join('')}</select></label>
    <label>Рівень <select name="v">${opt('all', 'усі', fv)}${Object.keys(LVL).map(l => opt(l, LVL[l], fv)).join('')}</select></label></form>
    ${T.filter(t => ft === 'all' || t.id === ft).map(t => { const vs = list.filter(v => v.topic === t.id); return vs.length ? `<h2><a href="${tLink(t, 'video')}">${tLabel(t)}. ${esc(t.title)}</a></h2>${vs.map(v => videoItem(v)).join('')}` : ''; }).join('') || ''}
    ${list.length ? '' : '<p class="muted">За цими фільтрами перевірених відео немає.</p>'}`;
}

/* ---------- Пошук ---------- */
let INDEX = null;
function buildIndex() {
  INDEX = [];
  T.forEach(t => {
    INDEX.push({ kind: 'Тема', title: t.title, text: (t.questions || []).map(strip).join(' '), href: tLink(t), t });
    t.sections.forEach(s => INDEX.push({ kind: 'Конспект', title: s.title, text: strip(s.html), href: tLink(t, 'notes/' + s.id), t }));
    t.glossary.forEach(g => INDEX.push({ kind: 'Термін', title: g.t + (g.lat ? ' — ' + g.lat : ''), text: strip(g.d), href: tLink(t, 'glossary'), t }));
    const p = t.practice || {};
    (p.cases || []).forEach((c, i) => INDEX.push({ kind: 'Задача', title: 'Ситуаційна задача ' + (i + 1), text: strip(c.q + ' ' + c.a), href: tLink(t, 'practice'), t }));
    (p.algorithms || []).forEach(a => INDEX.push({ kind: 'Алгоритм', title: strip(a.title), text: a.steps.map(strip).join(' '), href: tLink(t, 'practice'), t }));
    t.videos.forEach(v => INDEX.push({ kind: 'Відео', title: v.title, text: strip(v.desc + ' ' + v.channel), href: tLink(t, 'video'), t }));
  });
  INDEX.forEach(x => { x.lt = x.title.toLowerCase(); x.lx = x.text.toLowerCase(); });
}
function vSearch(q, kind) {
  q = decodeURIComponent(q || '').trim(); kind = decodeURIComponent(kind || 'all');
  if (!INDEX) buildIndex();
  $('#searchInput').value = q;
  const words = q.toLowerCase().split(/\s+/).filter(w => w.length > 1);
  let res = [];
  if (words.length) {
    res = INDEX.map(x => {
      let sc = 0; for (const w of words) { const a = x.lt.includes(w), b = x.lx.includes(w); if (!a && !b) return null; sc += (a ? 5 : 0) + (b ? 1 : 0); }
      if (x.kind === 'Термін') sc += 2; return { x, sc };
    }).filter(Boolean).sort((a, b) => b.sc - a.sc);
  }
  const kinds = ['all', ...new Set(res.map(r => r.x.kind))];
  const shown = res.filter(r => kind === 'all' || r.x.kind === kind).slice(0, 60);
  const snip = x => { const i = x.lx.indexOf(words[0]); const s = Math.max(0, i - 70); let tx = esc(x.text.slice(s, s + 230)); words.forEach(w => { tx = tx.replace(new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), m => '<mark>' + m + '</mark>'); }); return (s ? '…' : '') + tx + '…'; };
  return head('Пошук', q ? `За запитом «${esc(q)}» знайдено: ${res.length}` : 'Введіть слово або термін у полі пошуку.') +
    (res.length ? `<div class="chips">${kinds.map(k => `<a class="chip ${kind === k ? 'on' : ''}" href="#/search/${encodeURIComponent(q)}/${encodeURIComponent(k)}">${k === 'all' ? 'Усе' : k}</a>`).join('')}</div>` : '') +
    `<div class="results">${shown.map(r => `<a class="res" href="${r.x.href}"><span class="tag">${r.x.kind}</span> <b>${esc(r.x.title)}</b><span class="muted"> · ${tLabel(r.x.t)}</span><p>${snip(r.x)}</p></a>`).join('')}</div>
    ${q && !res.length ? '<p class="muted">Нічого не знайдено. Спробуйте коротше слово або іншу форму терміна.</p>' : ''}`;
}

/* ---------- Про курс ---------- */
function vAbout() {
  const A = SM.about || {};
  return head('Про курс і платформу', 'Аналіз навчальної програми, джерела, виявлені розбіжності, обмеження та керування даними.') +
    `<div class="article wide">${A.html || ''}
    <h2>Джерела</h2><ul>${Object.keys(SM.sources).map(k => `<li>${esc(SM.sources[k])}</li>`).join('')}</ul>
    <h2>Збереження прогресу та резервна копія</h2>
    <p>Прогрес зберігається у вашому браузері двома незалежними способами: у <code>localStorage</code> і в базі <code>IndexedDB</code>. Якщо одне зі сховищ буде очищено, дані відновляться з іншого. Дані не передаються на сервер, тому на іншому пристрої чи в іншому браузері прогрес не з’явиться сам — перенесіть його файлом.</p>
    <p class="btns"><button class="btn" data-act="export">Експортувати прогрес у файл</button><label class="btn">Імпортувати з файлу<input type="file" id="imp" accept="application/json,.json" hidden></label><button class="btn danger" data-act="reset">Скинути весь прогрес</button></p>
    <p class="small muted">Стан сховища: localStorage — ${lsOk ? 'доступне' : 'недоступне'}; IndexedDB — ${idb ? 'доступна' : 'недоступна або ще відкривається'}. Останнє збереження: ${S.updated ? fmtDate(S.updated) : 'ще не було'}.</p>
    <h2>Як додати нові матеріали</h2>
    <p>Кожна тема — окремий файл у теці <code>data/</code> з викликом <code>SM.topic({...})</code>. Щоб додати тему, скопіюйте будь-який наявний файл, змініть <code>id</code> і вміст та підключіть файл у <code>index.html</code>. Відео додаються в <code>data/videos.js</code>, завдання плану — в <code>data/plan.js</code>. Тести, картки, пошук і прогрес підхоплюють нову тему автоматично.</p>
    <p>Зображення з чутливим вмістом розміщуйте в конспекті як <code>&lt;figure class="sensitive"&gt;</code> — платформа приховає їх за попередженням із кнопкою показу. У поточній версії фотографій із судово-медичної практики немає: використано лише власні схеми, оскільки фотографії з підручників захищені авторським правом.</p></div>`;
}
const vNotFound = () => head('Сторінку не знайдено', '') + '<p><a class="btn" href="#/">На головну</a></p>';

/* ---------- Маршрутизація ---------- */
function route() {
  const p = location.hash.replace(/^#\/?/, '').split('/'), r = p[0] || 'home';
  let html;
  if (r === 'home') html = vHome();
  else if (r === 'topics') html = vTopics(p[1]);
  else if (r === 't') html = vTopic(p[1], p[2], p[3]);
  else if (r === 'tests') html = vTests();
  else if (r === 'quiz') html = vQuiz();
  else if (r === 'cards') html = vCards();
  else if (r === 'study') html = vStudy();
  else if (r === 'plan') html = vPlan(p[1]);
  else if (r === 'progress') html = vProgress();
  else if (r === 'videos') html = vVideos(p[1], p[2], p[3]);
  else if (r === 'search') html = vSearch(p[1], p[2]);
  else if (r === 'about') html = vAbout();
  else html = vNotFound();
  if (r !== 'search') $('#searchInput').value = '';
  app.innerHTML = html;
  $$('.nav a').forEach(a => a.classList.toggle('on', a.dataset.nav === (r === 't' ? 'topics' : r === 'quiz' ? 'tests' : r === 'study' ? 'cards' : r)));
  $('#nav').classList.remove('open');
  $$('figure.sensitive', app).forEach(f => { if (f.dataset.ready) return; f.dataset.ready = 1; f.classList.add('hidden'); const b = document.createElement('button'); b.className = 'btn sm'; b.textContent = 'Показати зображення (графічний вміст)'; b.onclick = () => { f.classList.toggle('hidden'); b.textContent = f.classList.contains('hidden') ? 'Показати зображення (графічний вміст)' : 'Приховати зображення'; }; f.prepend(b); });
  if (r === 't' && p[2] === 'notes' && p[3]) { const el = document.getElementById('sec-' + p[3]); if (el) { el.scrollIntoView(); return; } }
  if (r === 't' && p[1] && byId(p[1]) && (!p[2] || p[2] === 'passport')) touch(p[1]);
  if (!keepScroll) window.scrollTo(0, 0);
  keepScroll = false;
}
let keepScroll = false;
const rerender = () => { keepScroll = true; const y = window.scrollY; route(); window.scrollTo(0, y); };
window.addEventListener('hashchange', route);

/* ---------- Події ---------- */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const a = el.dataset.act, d = el.dataset;
  if (el.tagName === 'INPUT' || el.tagName === 'SELECT') return;
  if (el.tagName === 'A') e.preventDefault();
  if (a === 'menu') { const o = $('#nav').classList.toggle('open'); el.setAttribute('aria-expanded', o); }
  else if (a === 'quick') {
    if (d.kind === 'mix') startQuiz(allQ(), { n: +d.n, mode: 'train', kind: 'mix', title: 'Змішаний тест', topics: T.map(t => t.id), back: '#/' });
    else if (d.kind === 'errors') startQuiz(errorsOf(), { mode: 'train', kind: 'mix', title: 'Робота над помилками', topics: T.map(t => t.id), back: '#/progress' });
    else if (d.kind === 'hard') startQuiz(hardQOf(), { mode: 'train', kind: 'mix', title: 'Складні питання', topics: T.map(t => t.id), back: '#/progress' });
    else if (d.kind === 'final') {
      let qs = []; T.forEach(t => { qs = qs.concat(shuffle(t.tests).slice(0, Math.max(2, Math.round(40 * t.tests.length / allQ().length)))); });
      startQuiz(qs, { n: 40, mode: 'exam', kind: 'final', title: 'Підсумковий контроль', topics: T.map(t => t.id), back: '#/progress' });
    }
  }
  else if (a === 'tstart') {
    const t = byId(d.t); let qs = t.tests;
    if (d.only === 'errors') qs = errorsOf(t.id); if (d.only === 'hard') qs = hardQOf(t.id);
    startQuiz(qs, { mode: d.mode, kind: d.only ? 'part' : 'topic', title: tLabel(t) + '. ' + (t.short || t.title), topics: [t.id], back: tLink(t, 'test') });
  }
  else if (a === 'mini') { const t = byId(d.t), s = t.sections.find(x => x.id === d.s); startQuiz(t.tests.filter(q => q.sec === d.s), { mode: 'train', kind: 'mini', title: 'Мінітест: ' + s.title, topics: [t.id], back: tLink(t, 'notes/' + d.s) }); }
  else if (a === 'selall') { $$('input[name=qt]').forEach(i => i.checked = d.v === '1'); }
  else if (a === 'qcheck') { const it = QZ.items[QZ.i]; if (!answered(it)) { alert('Спершу дайте відповідь.'); return; } it.ok = isRight(it); it.checked = true; recordQ(it); save(); rerender(); }
  else if (a === 'qnext') { QZ.i = Math.min(QZ.i + 1, QZ.items.length - 1); route(); }
  else if (a === 'qprev') { QZ.i = Math.max(QZ.i - 1, 0); route(); }
  else if (a === 'qgo') { QZ.i = +d.i; route(); }
  else if (a === 'qfinish') {
    if (QZ.mode === 'exam') { const un = QZ.items.filter(x => !answered(x)).length; if (un && !confirm('Без відповіді залишилось питань: ' + un + '. Завершити тест?')) return; }
    finishQuiz(); route();
  }
  else if (a === 'qquit') { if (confirm('Перервати тест? Результат не буде збережено.')) { const b = QZ.back; QZ = null; location.hash = b; } }
  else if (a === 'qretry') { const qs = QZ.items.filter(x => !x.ok).map(x => x.q); if (!qs.length) { alert('Помилок немає.'); return; } startQuiz(qs, { mode: 'train', kind: 'part', title: QZ.title + ' — помилки', topics: QZ.topics, back: QZ.back }); }
  else if (a === 'omove') { const it = QZ.items[+d.i], p = +d.p, n = p + +d.d; [it.a[p], it.a[n]] = [it.a[n], it.a[p]]; rerender(); }
  else if (a === 'cstart') startCards(d.t, d.deck);
  else if (a === 'flip') { CS.flip = !CS.flip; rerender(); }
  else if (a === 'cans') {
    const c = CS.list[CS.i], st = S.cards[c.id] || { box: 0 };
    if (d.v === '1') { st.box = Math.min((st.box || 0) + 1, 4); CS.know++; } else { st.box = 0; CS.again++; }
    st.due = Date.now() + BOX[st.box] * DAY; st.ts = Date.now(); S.cards[c.id] = st; save();
    CS.i++; CS.flip = false; rerender();
  }
  else if (a === 'pstart') { const d0 = new Date(); d0.setHours(0, 0, 0, 0); S.planStart = d0.getTime(); save(); rerender(); }
  else if (a === 'pclear') { S.planStart = null; save(); rerender(); }
  else if (a === 'export') {
    const blob = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' }), u = URL.createObjectURL(blob), l = document.createElement('a');
    l.href = u; l.download = 'sudmed-progress-' + new Date().toISOString().slice(0, 10) + '.json'; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 500);
  }
  else if (a === 'reset') { if (confirm('Видалити весь прогрес на цьому пристрої? Дію неможливо скасувати.')) { S = blank(); save(); route(); } }
});
document.addEventListener('change', e => {
  const el = e.target, d = el.dataset, a = d.act;
  if (el.id === 'imp') {
    const f = el.files[0]; if (!f) return;
    f.text().then(tx => { try { const o = JSON.parse(tx); if (o.v !== 1 || typeof o.read !== 'object' || !Array.isArray(o.attempts)) throw 0; if (!confirm('Замінити поточний прогрес даними з файлу?')) return; S = Object.assign(blank(), o); save(); route(); alert('Прогрес відновлено.'); } catch (x) { alert('Файл не схожий на резервну копію цієї платформи.'); } });
    return;
  }
  if (el.closest('#vform')) { const f = el.closest('#vform'); location.hash = `#/videos/${f.t.value}/${f.l.value}/${f.v.value}`; return; }
  if (!a) return;
  if (a === 'read') { S.read[d.t] = S.read[d.t] || {}; if (el.checked) { S.read[d.t][d.s] = Date.now(); touch(d.t, d.s); } else delete S.read[d.t][d.s]; save(); rerender(); }
  else if (a === 'pick') { const it = QZ.items[+d.i], v = +el.value; if (it.q.type === 'single') it.a = v; else { it.a = it.a || []; el.checked ? it.a.push(v) : it.a = it.a.filter(x => x !== v); } $$('.opt', el.closest('.opts')).forEach(o => o.classList.toggle('on', o.querySelector('input').checked)); }
  else if (a === 'mpick') { QZ.items[+d.i].a[+d.l] = +el.value; }
  else if (a === 'hardq') { el.checked ? S.hardQ[d.q] = 1 : delete S.hardQ[d.q]; save(); }
  else if (a === 'hardc') { el.checked ? S.hardC[d.c] = 1 : delete S.hardC[d.c]; save(); }
  else if (a === 'ptask') { el.checked ? S.plan[d.id] = Date.now() : delete S.plan[d.id]; save(); rerender(); }
});
document.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target;
  if (f.id === 'searchForm') { const q = $('#searchInput').value.trim(); if (q) location.hash = '#/search/' + encodeURIComponent(q); }
  else if (f.id === 'qform') {
    const ids = $$('input[name=qt]:checked', f).map(i => i.value); if (!ids.length) { alert('Виберіть хоча б одну тему.'); return; }
    let qs = allQ().filter(q => ids.includes(q.topic)); const only = f.only.value;
    if (only === 'errors') qs = qs.filter(q => S.q[q.id] && S.q[q.id].last === 0); if (only === 'hard') qs = qs.filter(q => S.hardQ[q.id]); if (only === 'new') qs = qs.filter(q => !S.q[q.id]);
    const one = ids.length === 1 && !only && +f.n.value === 0;
    startQuiz(qs, { n: +f.n.value, mode: f.mode.value, kind: one ? 'topic' : 'mix', title: ids.length === 1 ? tLabel(byId(ids[0])) + '. ' + (byId(ids[0]).short || byId(ids[0]).title) : 'Тест за вибраними темами (' + ids.length + ')', topics: ids });
  }
});
document.addEventListener('keydown', e => {
  if (location.hash === '#/study' && CS && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) {
    if (e.key === ' ' || e.key === 'Enter') { if (e.target.closest('button')) return; e.preventDefault(); CS.flip = !CS.flip; rerender(); }
  }
});
window.addEventListener('beforeunload', e => { if (QZ && !QZ.done && location.hash === '#/quiz') { e.preventDefault(); e.returnValue = ''; } });
route();
})();
