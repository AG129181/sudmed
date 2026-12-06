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
const blank = () => ({ v: 1, read: {}, attempts: [], q: {}, hardQ: {}, hardC: {}, cards: {}, plan: {}, recent: [], planStart: null, updated: 0, oral: {}, preps: {} });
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
      <p class="btns"><a class="btn primary" href="#/plan">Відкрити план на сьогодні</a>${S.recent[0] && byId(S.recent[0].t) ? `<a class="btn" href="${tLink(byId(S.recent[0].t), S.recent[0].s ? 'notes/' + S.recent[0].s : '')}">Продовжити з місця зупинки</a>` : ''}<a class="btn" href="#/ready">Чи готовий я відповідати?</a></p>
    </div>
    <div class="ring-box">
      <div class="ring" style="--p:${o}"><b>${o}%</b><small>загальний прогрес</small></div>
      <ul class="kv"><li><span>Тем у курсі</span><b>${T.length}</b></li><li><span>Спроб тестування</span><b>${S.attempts.length}</b></li><li><span>Завдань плану</span><b>${doneT}/${allT}</b></li><li><span>Питань засвоєно повністю</span><b>${[].concat(CQ.sm.map(q => 'sm-' + q.n), CQ.ml.map(q => 'ml-' + q.n)).filter(k => oralStatus(k) === 'full').length}/${CQ.sm.length + CQ.ml.length}</b></li><li><span>Препаратів опрацьовано</span><b>${PR.filter(x => (S.preps || {})[x.n]).length}/${PR.length}</b></li></ul>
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
    title: o.title, mode: o.mode, kind: o.kind, topics: o.topics, back: o.back || '#/tests', oralKey: o.oralKey || null, i: 0, done: false, ts: Date.now(),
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
  if (QZ.oralKey) { S.oral[QZ.oralKey] = Object.assign(S.oral[QZ.oralKey] || {}, { test: { right, total: QZ.items.length, ts: Date.now() } }); }
  QZ.done = true; save();
}
function recordQ(it) { const r = S.q[it.q.id] || { r: 0, w: 0 }; it.ok ? r.r++ : r.w++; r.last = it.ok ? 1 : 0; r.ts = Date.now(); S.q[it.q.id] = r; }
function vQuizResult() {
  const right = QZ.items.filter(x => x.ok).length, n = QZ.items.length, p = pct(right, n);
  const byT = {}; QZ.items.forEach(it => { const k = it.q.topic; byT[k] = byT[k] || [0, 0]; byT[k][1]++; if (it.ok) byT[k][0]++; });
  return `<div class="quiz">${head('Результат: ' + right + ' із ' + n + ' (' + p + '%)', esc(QZ.title) + ' · ' + (p >= 90 ? 'відмінний рівень' : p >= 70 ? 'достатній рівень' : 'тему варто повторити'))}
  ${bar(p)}
  ${Object.keys(byT).length > 1 ? `<table class="tbl"><tr><th>Тема</th><th>Результат</th></tr>${Object.keys(byT).filter(k => byId(k)).map(k => `<tr><td><a href="${tLink(byId(k))}">${tLabel(byId(k))}. ${esc(byId(k).short || byId(k).title)}</a></td><td>${byT[k][0]}/${byT[k][1]}</td></tr>`).join('')}</table>` : ''}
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
    <h2>Готовність до усної відповіді</h2>
    <div class="scroll"><table class="tbl"><tr><th>Блок</th><th>Повністю засвоєно</th><th>Потрібно повторити</th><th>Недостатньо</th><th>Не перевірено</th></tr>${['sm', 'ml'].map(b => { const c = { full: 0, rep: 0, low: 0, none: 0 }; CQ[b].forEach(q => c[oralStatus(cqKey(b, q.n))]++); return `<tr><td><a href="#/ready">${BL[b]}</a></td><td>${c.full}</td><td>${c.rep}</td><td>${c.low}</td><td>${c.none}</td></tr>`; }).join('')}</table></div>
    <p>Препаратів опрацьовано: <b>${PR.filter(x => (S.preps || {})[x.n]).length} із ${PR.length}</b>. <a href="#/preps">До препаратів</a></p>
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
  ['sm', 'ml'].forEach(b => CQ[b].forEach(q => { const t = byId(q.refs[0][0]); INDEX.push({ kind: 'Контрольне питання', title: BL[b] + ', питання ' + q.n + ': ' + q.q, text: q.parts.join('; '), href: '#/ready/' + cqKey(b, q.n), t }); }));
  PR.forEach(p => INDEX.push({ kind: 'Препарат', title: 'Препарат ' + p.n + ': ' + p.title, text: p.signs.join('; ') + ' ' + p.morph + ' ' + p.mech + ' ' + p.diff, href: '#/preps/' + p.n, t: byId(p.ref[0]) }));
  (SM.atlas || []).forEach(a => INDEX.push({ kind: 'Схема', title: a.title, text: a.see + ' ' + a.diff.join(' '), href: '#/atlas/' + a.id, t: byId(a.ref[0]) }));
  (SM.laws || []).forEach(a => INDEX.push({ kind: 'Нормативний акт', title: a.name, text: a.state + ' ' + a.arts + ' ' + a.note, href: '#/laws', t: T[0] }));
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
    `<div class="results">${shown.map(r => `<a class="res" href="${r.x.href}"><span class="tag">${r.x.kind}</span> <b>${esc(r.x.title)}</b><span class="muted">${['Контрольне питання', 'Нормативний акт'].includes(r.x.kind) ? '' : ' · ' + tLabel(r.x.t)}</span><p>${snip(r.x)}</p></a>`).join('')}</div>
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

/* ---------- Контрольні питання, матриця, режим усної відповіді ---------- */
const CQ = SM.cq || { sm: [], ml: [] };
const BL = { sm: 'Судова медицина', ml: 'Медичне право' };
const STN = { full: 'Повністю опрацьовано', part: 'Опрацьовано частково', none: 'Не опрацьовано', check: 'Потребує перевірки актуальності' };
const cqKey = (b, n) => b + '-' + n;
const cqGet = key => { const [b, n] = key.split('-'); return (CQ[b] || []).find(x => x.n === +n); };
const cqTests = q => allQ().filter(t => q.refs.some(r => r[0] === t.topic && r[1] === t.sec));
const cqPreps = q => (SM.preps || []).filter(p => q.refs.some(r => r[0] === p.ref[0] && r[1] === p.ref[1]));
const refLink = r => { const t = byId(r[0]); if (!t) return ''; const s = t.sections.find(x => x.id === r[1]); return `<a href="${tLink(t, 'notes/' + r[1])}">${tLabel(t)}: ${esc(s ? s.title : t.title)}</a>`; };
const RST = { full: ['Повністю засвоєно', 'ok'], rep: ['Потрібно повторити', 'warn'], low: ['Недостатньо засвоєно', 'no'], none: ['Не перевірено', ''] };
function oralStatus(key) {
  const q = cqGet(key), o = (S.oral || {})[key]; if (!o || !q) return 'none';
  const rated = q.parts.map((_, i) => (o.parts || {})[i]);
  if (rated.some(v => v === undefined) || !o.test) return 'none';
  const ps = rated.reduce((s, v) => s + v, 0) / (2 * q.parts.length), ts = o.test.total ? o.test.right / o.test.total : 0;
  if (rated.every(v => v === 2) && ts >= 0.85) return 'full';
  if (ps >= 0.5 && ts >= 0.6) return 'rep';
  return 'low';
}
const badge = (st) => `<span class="st st-${st}">${STN[st]}</span>`;
const rbadge = key => { const s = oralStatus(key); return `<span class="st r-${RST[s][1]}">${RST[s][0]}</span>`; };
function vMatrix(b) {
  b = b === 'ml' ? 'ml' : 'sm';
  const list = CQ[b], cnt = {}; list.forEach(q => cnt[q.st] = (cnt[q.st] || 0) + 1);
  return head('Матриця відповідності контрольним питанням', `Показує, де на сайті розкрито кожне з ${CQ.sm.length} питань із судової медицини та ${CQ.ml.length} питань із медичного права. Статус «повністю» ставиться лише тоді, коли кожен підпункт має розгорнутий виклад; інакше — «частково» з поясненням, чого бракує.`) +
    `<div class="chips"><a class="chip ${b === 'sm' ? 'on' : ''}" href="#/matrix/sm">Судова медицина · ${CQ.sm.length}</a><a class="chip ${b === 'ml' ? 'on' : ''}" href="#/matrix/ml">Медичне право · ${CQ.ml.length}</a><a class="chip" href="#/laws">Реєстр нормативних актів</a></div>
    <p class="meta">${Object.keys(STN).map(k => `<span>${STN[k]}: <b>${cnt[k] || 0}</b></span>`).join('')}</p>
    <div class="scroll"><table class="tbl mx"><tr><th>№</th><th>Питання і підпункти</th><th>Де розкрито</th><th>Статус матеріалу</th><th>Тести</th><th>Препарати</th><th>${b === 'ml' ? 'Нормативна база' : 'Ілюстрації'}</th><th>Моя готовність</th></tr>
    ${list.map(q => { const key = cqKey(b, q.n), ts = cqTests(q).length, pr = cqPreps(q);
      const hasFig = q.refs.some(r => { const t = byId(r[0]), s = t && t.sections.find(x => x.id === r[1]); return (s && /<svg|<figure|class="stepper"/.test(s.html)) || (SM.atlas || []).some(a => a.ref[0] === r[0] && a.ref[1] === r[1]); });
      const lawTxt = q.st === 'check' ? 'акт чинний; статті текстом не звірено' : q.refs.some(r => ['ml7', 'ml8', 'ml4', 'ml6'].includes(r[0])) ? 'ключові статті звірено ' + SM.lawCheck : 'чинність актів перевірено ' + SM.lawCheck;
      return `<tr><td>${q.n}</td><td><a href="#/ready/${key}"><b>${esc(q.q)}</b></a><ul class="small">${q.parts.map(p => `<li>${esc(p)}</li>`).join('')}</ul></td>
      <td class="small">${q.refs.map(refLink).join('<br>')}</td><td>${badge(q.st)}${q.note ? `<p class="small muted">${esc(q.note)}</p>` : ''}</td>
      <td>${ts || '<span class="muted">немає</span>'}</td><td>${pr.length ? pr.map(p => `<a href="#/preps/${p.n}">№ ${p.n}</a>`).join(', ') : '—'}</td>
      <td class="small">${b === 'ml' ? lawTxt : (hasFig ? 'є схема' : 'лише текст і таблиці')}</td><td>${rbadge(key)}</td></tr>`; }).join('')}</table></div>
    <p class="small muted">Колонка «Ілюстрації»: на сайті є лише власні схеми; фотографій препаратів немає. Колонка «Практичні завдання» не виділена окремо: ситуаційні задачі є в кожній темі на вкладці «Практика».</p>`;
}
function vReady(key) {
  if (key && cqGet(key)) return vReadyQ(key);
  const all = [].concat(CQ.sm.map(q => ['sm', q]), CQ.ml.map(q => ['ml', q]));
  const c = { full: 0, rep: 0, low: 0, none: 0 }; all.forEach(([b, q]) => c[oralStatus(cqKey(b, q.n))]++);
  const weak = all.filter(([b, q]) => ['rep', 'low'].includes(oralStatus(cqKey(b, q.n))));
  const gaps = []; weak.forEach(([b, q]) => { const o = S.oral[cqKey(b, q.n)] || {}; q.parts.forEach((p, i) => { if ((o.parts || {})[i] < 2) gaps.push({ b, q, p }); }); });
  return head('Чи готовий я відповідати викладачу?', 'Оберіть контрольне питання з офіційного переліку. Перевірка складається з двох частин: усна відповідь за підпунктами із самооцінкою за еталоном і всі тестові завдання, прив’язані до цього питання.') +
    `<div class="stats"><div><b>${c.full}</b><span>повністю засвоєно</span></div><div><b>${c.rep}</b><span>потрібно повторити</span></div><div><b>${c.low}</b><span>недостатньо засвоєно</span></div><div><b>${c.none}</b><span>не перевірено</span></div></div>
    <p class="note warn"><b>Межі цього режиму.</b> Сайт працює без сервера і без штучного інтелекту, тому вільну усну або письмову відповідь він <b>не оцінює автоматично</b>. Повноту відповіді за кожним підпунктом оцінюєте ви самі, звіряючись із конспектом; автоматично перевіряються лише тести й задачі. Щоб відповідь оцінювала програма, потрібне підключення мовної моделі через API — цього не реалізовано.</p>
    ${gaps.length ? `<div class="panel"><h3>Персональний список на повторення</h3><ul class="list small">${gaps.slice(0, 40).map(g => `<li><a href="#/ready/${cqKey(g.b, g.q.n)}">${BL[g.b]}, питання ${g.q.n}</a> — ${esc(g.p)} <span class="muted">· ${g.q.refs.map(refLink).join('; ')}</span></li>`).join('')}</ul></div>` : ''}
    ${['sm', 'ml'].map(b => `<h2>${BL[b]}</h2><ol class="cql">${CQ[b].map(q => `<li value="${q.n}"><a href="#/ready/${cqKey(b, q.n)}">${esc(q.q)}</a> ${rbadge(cqKey(b, q.n))}</li>`).join('')}</ol>`).join('')}
    <p class="btns"><a class="btn" href="#/matrix">Матриця відповідності</a></p>`;
}
function vReadyQ(key) {
  const [b] = key.split('-'), q = cqGet(key), o = S.oral[key] || {}, ts = cqTests(q), pr = cqPreps(q), st = oralStatus(key);
  const rated = q.parts.map((_, i) => (o.parts || {})[i]);
  const list = CQ[b], idx = list.indexOf(q), prev = list[idx - 1], next = list[idx + 1];
  return `<nav class="crumbs"><a href="#/ready">Усі питання</a> › ${BL[b]}</nav>
  <div class="phead"><p class="over">Контрольне питання ${q.n}</p><h1>${esc(q.q)}</h1><p>${rbadge(key)} ${badge(q.st)}</p>${q.note ? `<p class="small muted">${esc(q.note)}</p>` : ''}</div>
  <div class="panel"><h2>Крок 1. Усна відповідь</h2>
    <p>Уявіть, що викладач поставив це питання. Відповідайте вголос або запишіть тези, <b>не відкриваючи конспект</b>. Після основної відповіді викладач зазвичай ставить уточнювальні питання — нижче вони відповідають підпунктам. Пройдіть їх по черзі.</p>
    <textarea class="oralta" id="oralta" placeholder="Місце для тез відповіді (зберігається в цьому браузері)">${esc(o.note || '')}</textarea>
    <ol class="parts">${q.parts.map((p, i) => `<li><p><b>Уточнювальне питання:</b> розкрийте — «${esc(p)}». Поясніть механізм або норму, наведіть приклад.</p>
      <div class="rate">${[[2, 'Розкрив повністю, з механізмом і прикладом'], [1, 'Назвав основне, але з прогалинами'], [0, 'Не зміг розкрити']].map(([v, l]) => `<label class="chk"><input type="radio" name="p${i}" data-act="orate" data-key="${key}" data-i="${i}" value="${v}" ${rated[i] === v ? 'checked' : ''}> ${l}</label>`).join('')}</div></li>`).join('')}</ol>
    <details class="case"><summary>Звірити з конспектом (відкривайте після власної відповіді)</summary><div class="ans"><ul>${q.refs.map(r => `<li>${refLink(r)}</li>`).join('')}</ul></div></details>
  </div>
  <div class="panel"><h2>Крок 2. Тести і задачі до питання</h2>
    <p>До цього питання прив’язано завдань: <b>${ts.length}</b>${pr.length ? `; препаратів: ${pr.map(p => `<a href="#/preps/${p.n}">№ ${p.n}</a>`).join(', ')}` : ''}. Перевірка включає <b>всі</b> завдання, а не випадкову вибірку.</p>
    ${o.test ? `<p>Останній результат: <b>${o.test.right}/${o.test.total}</b> (${pct(o.test.right, o.test.total)}%) · ${fmtDate(o.test.ts)}</p>` : ''}
    <p class="btns"><button class="btn primary" data-act="otest" data-key="${key}" ${ts.length ? '' : 'disabled'}>Пройти завдання · ${ts.length}</button></p>
    ${ts.length ? '' : '<p class="small muted">Тестів саме до цього питання ще немає — статус готовності не може бути визначений автоматично.</p>'}
  </div>
  <div class="panel"><h2>Результат</h2>
    ${st === 'none' ? '<p class="muted">Оцініть усі підпункти і пройдіть завдання — тоді з’явиться статус.</p>' : `<p>${rbadge(key)}</p>`}
    <table class="tbl"><tr><th>Підпункт</th><th>Самооцінка</th><th>Де повторити</th></tr>${q.parts.map((p, i) => `<tr><td>${esc(p)}</td><td>${rated[i] === undefined ? '—' : ['не розкрив', 'частково', 'повністю'][rated[i]]}</td><td class="small">${rated[i] < 2 ? q.refs.map(refLink).join('<br>') : ''}</td></tr>`).join('')}</table>
    <p class="small muted">«Повністю засвоєно» — усі підпункти оцінено найвище і не менш як 85% завдань правильні. «Потрібно повторити» — не менш як половина балів за підпункти і 60% завдань. Інакше — «недостатньо засвоєно».</p>
  </div>
  <nav class="pn">${prev ? `<a href="#/ready/${cqKey(b, prev.n)}">← Питання ${prev.n}</a>` : '<span></span>'}${next ? `<a href="#/ready/${cqKey(b, next.n)}">Питання ${next.n} →</a>` : ''}</nav>`;
}

/* ---------- Навчальні препарати ---------- */
const PR = SM.preps || [];
function vPreps(n) {
  const p = PR.find(x => x.n === +n);
  if (p) {
    const t = byId(p.ref[0]), row = (h, v) => `<tr><th>${h}</th><td>${v}</td></tr>`, seen = (S.preps || {})[p.n];
    return `<nav class="crumbs"><a href="#/preps">Усі препарати</a> › ${esc(p.group)}</nav>
    <div class="phead"><p class="over">Препарат ${p.n} із ${PR.length}</p><h1>${esc(p.title)}</h1></div>
    <p class="note">Зображення реального препарату на сайті немає: картка описує, що саме треба знайти на препараті кафедри. Вивчайте її, тримаючи препарат або його фото з атласу перед очима.</p>
    <div class="scroll"><table class="tbl prep">
    ${row('Що зображено', esc(p.what))}
    ${row('Основні візуальні діагностичні ознаки', `<ul>${p.signs.map(s => `<li>${esc(s)}</li>`).join('')}</ul>`)}
    ${row('Морфологія', esc(p.morph))}${row('Механізм утворення', esc(p.mech))}${row('Травмувальний чинник', esc(p.factor))}
    ${row('Як відрізнити від схожого', esc(p.diff))}${row('Судово-медичне значення', esc(p.value))}
    ${row('Які висновки може зробити експерт', esc(p.can))}${row('Яких висновків робити не можна', esc(p.cannot))}
    ${row('Типові запитання викладача', `<ul>${p.ask.map(s => `<li>${esc(s)}</li>`).join('')}</ul>`)}
    </table></div>
    ${AT.filter(a => a.preps.includes(p.n)).map(atlasFig).join('')}
    <details class="case"><summary><b>Контрольне завдання.</b> ${esc(p.task.q)}</summary><div class="ans">${esc(p.task.a)}</div></details>
    <p class="btns"><label class="chk"><input type="checkbox" data-act="pseen" data-n="${p.n}" ${seen ? 'checked' : ''}> Препарат опрацьовано</label>${t ? `<a class="btn" href="${tLink(t, 'notes/' + p.ref[1])}">Розділ конспекту</a>` : ''}</p>
    <nav class="pn">${p.n > 1 ? `<a href="#/preps/${p.n - 1}">← Препарат ${p.n - 1}</a>` : '<span></span>'}${p.n < PR.length ? `<a href="#/preps/${p.n + 1}">Препарат ${p.n + 1} →</a>` : ''}</nav>`;
  }
  const groups = [...new Set(PR.map(x => x.group))], done = PR.filter(x => (S.preps || {})[x.n]).length;
  return head('Навчальні препарати', `Усі ${PR.length} позиції навчального банку для контролю навичок — кожна окремою карткою: ознаки, механізм, диференціація, допустимі й недопустимі висновки. Опрацьовано: ${done} із ${PR.length}.`) +
    `<p class="btns"><button class="btn primary" data-act="ptrain">Тренажер розпізнавання за ознаками · ${PR.length}</button><a class="btn" href="#/atlas">Порівняльні схеми · ${AT.length}</a></p>
    <p class="small muted">Тренажер показує діагностичні ознаки без назви і пропонує визначити препарат серед схожих. Розпізнавання за фотографією не реалізовано: зображень препаратів на сайті немає.</p>
    ${groups.map(g => `<h2>${esc(g)}</h2><ol class="cql">${PR.filter(x => x.group === g).map(x => `<li value="${x.n}"><a href="#/preps/${x.n}">${esc(x.title)}</a>${(S.preps || {})[x.n] ? ' <span class="st r-ok">опрацьовано</span>' : ''}</li>`).join('')}</ol>`).join('')}`;
}
function prepQuiz() {
  const qs = PR.map(p => {
    const same = shuffle(PR.filter(x => x.n !== p.n && x.group === p.group)), other = shuffle(PR.filter(x => x.n !== p.n && x.group !== p.group));
    const wrong = same.concat(other).slice(0, 3);
    return { id: 'prep-' + p.n, topic: p.ref[0], sec: p.ref[1], type: 'single', case: '<ul>' + p.signs.map(s => '<li>' + esc(s) + '</li>').join('') + '</ul>', q: 'За наведеними ознаками визначте препарат.',
      opts: [p.title].concat(wrong.map(x => x.title)), ans: 0, exp: 'Препарат № ' + p.n + '. ' + esc(p.diff) + ' <a href="#/preps/' + p.n + '" target="_blank" rel="noopener">Картка препарату</a>.' };
  });
  startQuiz(qs, { mode: 'train', kind: 'preps', title: 'Розпізнавання препаратів', topics: ['preps'], back: '#/preps' });
}

/* ---------- Порівняльні схеми ---------- */
const AT = SM.atlas || [];
const atlasFig = a => `<figure id="at-${a.id}"><h3>${esc(a.title)}</h3>${a.svg}<figcaption><b>Навчальна схема (реконструкція), не зображення реального препарату.</b> Автор: створено для цього сайту; вільне використання в навчальних цілях.<br><b>Що побачити:</b> ${esc(a.see)}</figcaption>
  <p class="small"><b>Діагностичні відмінності:</b></p><ul class="small">${a.diff.map(d => `<li>${esc(d)}</li>`).join('')}</ul>
  <p class="small">${byId(a.ref[0]) ? refLink(a.ref) : ''}${a.preps.length ? ' · препарати: ' + a.preps.map(n => `<a href="#/preps/${n}">№ ${n}</a>`).join(', ') : ''}</p></figure>`;
function vAtlas() {
  return head('Порівняльні схеми', `Оригінальні схеми для розрізнення схожих ознак — ${AT.length}. Це навчальні реконструкції: вони показують принцип, а не замінюють роботу з реальними препаратами й атласом кафедри.`) +
    `<div class="chips">${AT.map(a => `<a class="chip" href="#/atlas/${a.id}">${esc(a.title.split(':')[0].split(' — ')[0])}</a>`).join('')}</div><div class="article wide">${AT.map(atlasFig).join('')}</div>`;
}

/* ---------- Реєстр нормативних актів ---------- */
function vLaws() {
  const L = SM.laws || [];
  return head('Реєстр нормативно-правових актів', `Статус і дату чинної редакції кожного акта прочитано з картки документа в офіційній базі Верховної Ради України. Дата перевірки: <b>${SM.lawCheck}</b>. Якщо ви читаєте це значно пізніше, перевірте акт за посиланням.`) +
    `<p class="note law">Колонка «Примітка» чесно вказує глибину перевірки: «текстом звірено» означає, що формулювання статті прочитано в чинній редакції; «постатейно не звірявся» — перевірено лише чинність акта, а номери статей наведено за знаннями укладача.</p>
    <div class="scroll"><table class="tbl"><tr><th>Акт</th><th>Статус</th><th>Чинна редакція від</th><th>Статті, використані на сайті</th><th>Примітка</th></tr>
    ${L.map(a => `<tr class="${/Втрат/i.test(a.state) ? 'dead' : ''}"><td><a href="${esc(a.url)}" target="_blank" rel="noopener">${esc(a.name)}</a></td><td>${esc(a.state)}</td><td>${esc(a.ed || '—')}</td><td class="small">${esc(a.arts)}</td><td class="small">${esc(a.note)}</td></tr>`).join('')}</table></div>`;
}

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
  else if (r === 'matrix') html = vMatrix(p[1]);
  else if (r === 'ready') html = vReady(p[1]);
  else if (r === 'preps') html = vPreps(p[1]);
  else if (r === 'laws') html = vLaws();
  else if (r === 'atlas') html = vAtlas();
  else html = vNotFound();
  if (r !== 'search') $('#searchInput').value = '';
  app.innerHTML = html;
  $$('.nav a').forEach(a => a.classList.toggle('on', a.dataset.nav === (r === 't' ? 'topics' : r === 'quiz' ? 'tests' : r === 'study' ? 'cards' : r === 'matrix' ? 'ready' : r === 'laws' ? 'about' : r === 'atlas' ? 'preps' : r)));
  $('#nav').classList.remove('open');
  $$('figure.sensitive', app).forEach(f => { if (f.dataset.ready) return; f.dataset.ready = 1; f.classList.add('hidden'); const b = document.createElement('button'); b.className = 'btn sm'; b.textContent = 'Показати зображення (графічний вміст)'; b.onclick = () => { f.classList.toggle('hidden'); b.textContent = f.classList.contains('hidden') ? 'Показати зображення (графічний вміст)' : 'Приховати зображення'; }; f.prepend(b); });
  $$('.stepper', app).forEach(st => { if (st.dataset.ready) return; st.dataset.ready = 1; const lis = $$('ol > li', st), n = lis.length; let i = 0, all = false;
    const bar2 = document.createElement('div'); bar2.className = 'stbar'; st.prepend(bar2);
    const draw = () => { lis.forEach((li, k) => { li.hidden = !all && k !== i; li.classList.toggle('cur', !all && k === i); });
      bar2.innerHTML = `<b>${esc(st.dataset.title || 'Послідовність')}</b><span>${all ? 'усі кроки' : 'крок ' + (i + 1) + ' із ' + n}</span><span class="ob"><button type="button" data-s="-1" ${all || i === 0 ? 'disabled' : ''}>←</button><button type="button" data-s="1" ${all || i === n - 1 ? 'disabled' : ''}>→</button><button type="button" data-s="0">${all ? 'покроково' : 'показати все'}</button></span>`; };
    bar2.addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; const d = +b.dataset.s; if (d === 0) all = !all; else i = Math.max(0, Math.min(n - 1, i + d)); draw(); });
    draw(); });
  if (r === 'atlas' && p[1]) { const el = document.getElementById('at-' + p[1]); if (el) { el.scrollIntoView(); return; } }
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
  else if (a === 'otest') { const q = cqGet(d.key); startQuiz(cqTests(q), { mode: 'train', kind: 'oral', oralKey: d.key, title: 'Питання ' + q.n + ': ' + q.q.slice(0, 60) + '…', topics: [...new Set(q.refs.map(r => r[0]))], back: '#/ready/' + d.key }); }
  else if (a === 'ptrain') prepQuiz();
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
  else if (a === 'orate') { const o = S.oral[d.key] = S.oral[d.key] || {}; o.parts = o.parts || {}; o.parts[+d.i] = +el.value; const ta = $('#oralta'); if (ta) o.note = ta.value; save(); rerender(); }
  else if (a === 'pseen') { S.preps = S.preps || {}; el.checked ? S.preps[d.n] = Date.now() : delete S.preps[d.n]; save(); }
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
document.addEventListener('focusout', e => { if (e.target.id === 'oralta') { const k = location.hash.split('/')[2]; if (k && cqGet(k)) { (S.oral[k] = S.oral[k] || {}).note = e.target.value; save(); } } });
window.addEventListener('beforeunload', e => { if (QZ && !QZ.done && location.hash === '#/quiz') { e.preventDefault(); e.returnValue = ''; } });
route();
})();
