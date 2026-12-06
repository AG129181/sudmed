/*
 * Судмед: візуальний атлас до всіх тем і підтем.
 * Підключати після data/ill.js та всіх data/sm*.js / data/ml*.js,
 * але перед assets/app.js.
 * Зображення і схеми прив’язано до підрозділів вручну (таблиця PLACE),
 * щоб під темою не опинялася стороння картинка.
 * Фотографії та ілюстрації завантажуються з Wikimedia Commons.
 * Авторство й ліцензія кожного файлу показані під відповідним зображенням.
 */
(function () {
  'use strict';
  const SM = window.SM;
  if (!SM || !Array.isArray(SM.topics)) return;

  const LICENSES = {
    cc0: { label: 'CC0 1.0 — суспільне надбання', url: 'https://creativecommons.org/publicdomain/zero/1.0/' },
    ccby2: { label: 'CC BY 2.0', url: 'https://creativecommons.org/licenses/by/2.0/' },
    ccbysa2: { label: 'CC BY-SA 2.0', url: 'https://creativecommons.org/licenses/by-sa/2.0/' },
    ccbysa4: { label: 'CC BY-SA 4.0', url: 'https://creativecommons.org/licenses/by-sa/4.0/' },
    pdus: { label: 'Public Domain — робота федерального уряду США', url: 'https://www.usa.gov/government-works' },
    pdmark: { label: 'Public Domain Mark 1.0', url: 'https://creativecommons.org/publicdomain/mark/1.0/' }
  };

  const ASSETS = {
    forensicHeart: {
      file: 'Forensic medicine heart.jpg',
      title: 'Серце з наскрізним кульовим ушкодженням (препарат, 1937)',
      alt: 'Історичне фото препарату серця чоловіка 26 років, простреленого кулею',
      credit: 'New York City Medical Examiner / National Museum of Health and Medicine',
      license: 'pdus', sensitive: true,
      note: 'Серце чоловіка 26 років, прострелене кулею; Нью-Йорк, 1937 (за описом на Wikimedia Commons). Історичне фото препарату.'
    },
    gunshotModel: {
      file: 'Experimental gunshot entrance wound - dist to target 0 inch.jpg',
      title: 'Експериментальна модель вхідного ушкодження — контактна дистанція',
      alt: 'Експериментальна модель вхідного вогнепального отвору на керамічній пластині',
      credit: 'National Institutes of Health / U.S. Department of Health and Human Services',
      license: 'pdus', note: 'Керамічна навчальна модель (за пластинами Ф. Г. Лі, близько 1940 р.; револьвер .38, свинцева куля), не фотографія тіла.'
    },
    gunshotModel1: {
      file: 'Experimental gunshot entrance wound - dist to target 1 inch.jpg',
      title: 'Експериментальна модель вхідного ушкодження — дистанція 1 дюйм',
      alt: 'Керамічна навчальна модель вхідного вогнепального ушкодження',
      credit: 'National Institutes of Health / U.S. Department of Health and Human Services', license: 'pdus', note: 'Керамічна навчальна модель.'
    },
    gunshotModel3: {
      file: 'Experimental gunshot entrance wound - dist to target 3 inch.jpg',
      title: 'Експериментальна модель вхідного ушкодження — дистанція 3 дюйми',
      alt: 'Керамічна навчальна модель вхідного вогнепального ушкодження',
      credit: 'National Institutes of Health / U.S. Department of Health and Human Services', license: 'pdus', note: 'Керамічна навчальна модель.'
    },
    gunshotModel6: {
      file: 'Experimental gunshot entrance wound - dist to target 6 inch.jpg',
      title: 'Експериментальна модель вхідного ушкодження — дистанція 6 дюймів',
      alt: 'Керамічна навчальна модель вхідного вогнепального ушкодження',
      credit: 'National Institutes of Health / U.S. Department of Health and Human Services', license: 'pdus', note: 'Керамічна навчальна модель.'
    },
    gunshotModel25: {
      file: 'Experimental gunshot entrance wound - dist to target 25 inch.jpg',
      title: 'Експериментальна модель вхідного ушкодження — дистанція 25 дюймів',
      alt: 'Керамічна навчальна модель вхідного вогнепального ушкодження',
      credit: 'National Institutes of Health / U.S. Department of Health and Human Services', license: 'pdus', note: 'Керамічна навчальна модель.'
    },
    gunshotExit: {
      file: 'Experimental gunshot exit wound.jpg',
      title: 'Експериментальна модель вихідного ушкодження',
      alt: 'Керамічна навчальна модель вихідного вогнепального ушкодження',
      credit: 'National Institutes of Health / U.S. Department of Health and Human Services', license: 'pdus', note: 'Керамічна навчальна модель.'
    },
    decomposition: {
      file: 'Stages of Decomposition.jpg',
      title: 'Стадії розкладання (фотопослідовність)',
      alt: 'Фотографічна послідовність стадій розкладання',
      credit: 'Paytonsalter', license: 'ccbysa4', sensitive: true,
      note: 'Авторська добірка з Wikimedia Commons; об’єкт зйомки й умови на сторінці файлу не уточнено, тому строки за нею не визначайте.'
    },
    bloodSpatter: {
      file: 'Examples of Blood-Spatter and Droplet patterns.svg',
      title: 'Приклади форм і напрямків слідів крові',
      alt: 'Векторна схема різних форм бризок і крапель крові',
      credit: 'JJPMaster', license: 'ccbysa4', note: 'Векторна навчальна схема.'
    },
    skeleton: {
      file: 'Human-Skeleton.jpg',
      title: 'Кістковий скелет людини',
      alt: 'Експозиційний скелет людини в навчальному остеологічному просторі',
      credit: 'Sklmsta', license: 'cc0'
    },
    skullFracture: {
      file: 'Linear-skull-fracture.jpg',
      title: 'Лінійний перелом кісток черепа',
      alt: 'Чорно-біла ілюстрація лінійного перелому черепа',
      credit: 'Another-anon-artist-234', license: 'cc0', note: 'Малюнок-ілюстрація лінійного перелому, не фото препарату.'
    },
    dnaGel: {
      file: 'Gel electrophoresis.jpg',
      title: 'Гель-електрофорез: лабораторна ілюстрація методу',
      alt: 'Гель-електрофорез барвників; той самий принцип застосовують у ДНК-профілюванні',
      credit: 'David Shand', license: 'ccbysa2', note: 'Фото демонструє гель-електрофорез барвників, а не конкретний криміналістичний профіль ДНК.'
    },
    consultation: {
      file: 'Doctor consultation.jpg',
      title: 'Консультація лікаря та пацієнта',
      alt: 'Лікар проводить консультацію пацієнта',
      credit: 'ILO Asia-Pacific', license: 'ccbysa4'
    },
    stethoscope: {
      file: 'Stethoscope at General hospital.jpg',
      title: 'Стетоскоп у лікарняному середовищі',
      alt: 'Стетоскоп у приміщенні лікарні',
      credit: 'Bamjos', license: 'cc0'
    },
    frostbite: {
      file: 'Third-degree-frostbite.png',
      title: 'Обмороження III ступеня',
      alt: 'Медична ілюстрація кисті з ознаками обмороження третього ступеня',
      credit: 'Baedr-9439', license: 'cc0', sensitive: true,
      note: 'Малюнок-ілюстрація вираженого ушкодження холодом, не клінічне фото.'
    },
    brain: {
      file: 'Human brain.png',
      title: 'Головний мозок людини',
      alt: 'Анатомічне зображення головного мозку людини',
      credit: 'Автор не зазначений на сторінці Wikimedia Commons', license: 'pdmark'
    },
    doctorPatient: {
      file: 'Doctor Patient (NIH BioArt 130).svg',
      title: 'Взаємодія лікаря та пацієнта',
      alt: 'Векторна ілюстрація взаємодії лікаря та пацієнта',
      credit: 'Ryan Kissinger / National Institute of Allergy and Infectious Diseases (NIH)', license: 'pdus'
    },
    telemedicine: {
      file: 'Medical teleconsultation.jpg',
      title: 'Медична телеконсультація',
      alt: 'Медична консультація із застосуванням цифрового зв’язку',
      credit: 'Ceibos', license: 'ccbysa4'
    },
    hospital: {
      file: 'Hospital building A.jpg',
      title: 'Будівля закладу охорони здоров’я',
      alt: 'Фотографія лікарняної будівлі',
      credit: 'Bamjos', license: 'cc0'
    },
    microscope: {
      file: 'Laboratory Microscope.jpg',
      title: 'Мікроскопічне дослідження',
      alt: 'Студенти працюють із лабораторним мікроскопом',
      credit: 'Asamoah Daniel Kwame Oware', license: 'cc0'
    },
    childVisit: {
      file: 'Health worker examines a child during a visit at a clinic.jpg',
      title: 'Медичний огляд дитини',
      alt: 'Медичний працівник оглядає дитину в клініці',
      credit: 'Shixart1985', license: 'ccby2'
    },
    dnaChemist: {
      file: 'CBP chemist reads a DNA profile.jpg',
      title: 'Лабораторний аналіз профілю ДНК',
      alt: 'Хімік лабораторії аналізує профіль ДНК',
      credit: 'James Tourtellotte / U.S. Customs and Border Protection', license: 'pdus'
    },
    humanSkull: {
      file: 'Human skull.svg',
      title: 'Анатомія кісток черепа',
      alt: 'Векторна анатомічна ілюстрація людського черепа',
      credit: 'Mariana Ruiz Villarreal (LadyofHats)', license: 'pdmark'
    },
    superficialBurn: {
      file: 'Superficial-burn.png',
      title: 'Поверхневий опік',
      alt: 'Навчальна ілюстрація поверхневого опіку кисті',
      credit: 'Baedr-9439', license: 'cc0', sensitive: true, note: 'Малюнок-ілюстрація, не клінічне фото.'
    },
    fullBurn: {
      file: 'Full-thickness-burn.png',
      title: 'Опік на всю товщу шкіри',
      alt: 'Навчальна ілюстрація опіку на всю товщу шкіри кисті',
      credit: 'Baedr-9439', license: 'cc0', sensitive: true, note: 'Малюнок-ілюстрація, не клінічне фото.'
    },
    burnDegrees: {
      file: '1st, 2nd, and 3rd degree burns.jpg',
      title: 'Порівняння глибини опіків',
      alt: 'Схема глибини ураження шкіри при опіках різного ступеня',
      credit: 'BruceBlaus; публікація з підтвердженим дозволом Wikimedia VRT', license: 'ccbysa4'
    },
    palliative: {
      file: 'Palliative care.jpg',
      title: 'Паліативна допомога',
      alt: 'Фотографія, присвячена паліативній допомозі',
      credit: 'ASERRAR Imane', license: 'ccbysa4'
    }
  };

  const esc = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const filePage = (file) => 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(file).replace(/%20/g, '_');
  const fileImage = (file) => 'https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(file) + '?width=860';

  function addStyles() {
    if (document.getElementById('sudmed-visual-atlas-css')) return;
    const style = document.createElement('style');
    style.id = 'sudmed-visual-atlas-css';
    style.textContent = `
      .smv-block{margin:1.15rem 0 1.5rem;padding:13px;border:1px solid var(--line,#d8dee8);border-radius:13px;background:var(--card,#fff)}
      .smv-head{display:flex;align-items:center;gap:8px;margin:0 0 10px!important;font-size:.96rem!important;font-weight:700;color:var(--ink,#222)}
      .smv-head:before{content:"";display:block;width:4px;height:18px;border-radius:4px;background:var(--acc,#5476a4)}
      .smv-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;align-items:stretch}
      .smv-card{min-width:0;margin:0;padding:9px;border:1px solid var(--line,#d8dee8);border-radius:10px;background:var(--bg,#fafbfc);display:flex;flex-direction:column;gap:7px}
      .smv-card h4{margin:0;font-size:.88rem;line-height:1.35;color:var(--ink,#222)}
      .smv-card img{display:block;width:100%;height:190px;object-fit:contain;border-radius:6px;background:#fff}
      .smv-card.smv-photo img{object-fit:contain}
      .smv-card figcaption{font-size:.77rem;line-height:1.45;color:var(--mut,#667085)}
      .smv-card figcaption a{font-weight:600}
      .smv-license{display:block;margin-top:4px;font-size:.72rem}
      .smv-note{display:block;margin-top:4px;color:var(--mut,#667085);font-style:italic}
      .smv-diagram{grid-column:span 2}
      .smv-diagram svg{width:100%;height:auto;max-height:230px;display:block}
      .smv-original{border:1px solid var(--line,#d8dee8);border-radius:10px;padding:8px;background:var(--bg,#fafbfc);overflow-x:auto;min-width:0}
      .smv-original .scheme{margin:0!important;border:0!important;padding:0!important;background:transparent!important;overflow:visible!important}
      .smv-original .scheme h4{font-size:.88rem!important;margin:0 0 6px!important}
      .smv-original .scheme svg{max-width:100%;height:auto;display:block}
      .smv-original .scheme figcaption{font-size:.75rem}
      .smv-warning{font-size:.78rem;margin:0 0 8px;color:var(--mut,#667085)}
      .smv-sensitive summary{cursor:pointer;font-weight:650;font-size:.82rem;padding:8px;border-radius:7px;background:var(--warnbg,#fff7e6)}
      .smv-sensitive[open] summary{margin-bottom:7px}
      .smv-generated-label{font-size:.72rem;color:var(--mut,#667085);margin-top:auto}
      .smv-original svg text[fill="#fff"]{fill:#fff}
      .smv-original{grid-column:span 2}
      @media(max-width:640px){.smv-grid{grid-template-columns:1fr}.smv-diagram,.smv-original{grid-column:span 1}.smv-card img{height:210px}.smv-block{padding:10px}}
    `;
    document.head.appendChild(style);
  }

  function renderImage(id) {
    const item = ASSETS[id];
    if (!item) return '';
    const lic = LICENSES[item.license];
    const media = `<img src="${fileImage(item.file)}" alt="${esc(item.alt)}" loading="lazy" decoding="async" referrerpolicy="no-referrer">`;
    const caption = `<figcaption>${esc(item.note || item.title)}<span class="smv-license">Автор / джерело: ${esc(item.credit)}. Ліцензія: <a href="${lic.url}" target="_blank" rel="noopener">${esc(lic.label)}</a>. <a href="${filePage(item.file)}" target="_blank" rel="noopener">Сторінка файлу й атрибуція</a>.</span></figcaption>`;
    if (item.sensitive) {
      return `<figure class="smv-card smv-photo"><h4>${esc(item.title)}</h4><details class="smv-sensitive"><summary>Показати чутливе клінічне / судово-медичне зображення</summary>${media}${caption}</details></figure>`;
    }
    return `<figure class="smv-card smv-photo"><h4>${esc(item.title)}</h4><a href="${filePage(item.file)}" target="_blank" rel="noopener">${media}</a>${caption}</figure>`;
  }

  // Ручна прив’язка: 'тема/підрозділ' → схеми з data/ill.js (s) і зображення Commons (i).
  // Підрозділи, яких тут немає, блоку не отримують: доречного зображення для них не знайдено.
  const PLACE = {
    'sm1/s6': { i: ['microscope'] },
    'sm1/s7': { s: ['sceneStages'] },
    'sm2/s1': { s: ['deathKind'] },
    'sm2/s2': { s: ['dyingStages'] },
    'sm2/s3': { s: ['rigor'] },
    'sm2/s4': { s: ['lateChanges'], i: ['decomposition'] },
    'sm2/s11': { i: ['brain'] },
    'sm2/s12': { i: ['decomposition'] },
    'sm3/s2': { s: ['injurySeverity'] },
    'sm4/s5': { i: ['skullFracture', 'humanSkull', 'skeleton'] },
    'sm4/s9': { i: ['skullFracture', 'humanSkull'] },
    'sm5/s2': { i: ['forensicHeart'] },
    'sm5/s3': { i: ['gunshotModel', 'gunshotExit'] },
    'sm5/s4': { i: ['gunshotModel', 'gunshotModel1', 'gunshotModel3', 'gunshotModel6', 'gunshotModel25'] },
    'sm5/s6': { s: ['asphyxia'] },
    'sm6/s2': { s: ['bloodTraces'], i: ['bloodSpatter'] },
    'sm6/s6': { i: ['dnaChemist', 'dnaGel'] },
    'sm6/s7': { i: ['skeleton', 'humanSkull'] },
    'sm7/s1': { i: ['burnDegrees', 'superficialBurn', 'fullBurn'] },
    'sm7/s4': { i: ['frostbite'] },
    'sm8/s2': { s: ['poisons'] },
    'ml2/s3': { i: ['hospital'] },
    'ml3/s6': { i: ['telemedicine'] },
    'ml4/s3': { i: ['consultation'] },
    'ml6/s1': { i: ['doctorPatient'] },
    'ml7/s4': { i: ['palliative'] },
    'ml8/s5': { i: ['stethoscope'] },
    'ml8/s6': { i: ['childVisit'] }
  };

  function visualBlock(place) {
    const available = SM.illustrations || {};
    const schemes = (place.s || []).filter(k => typeof available[k] === 'string')
      .map(k => `<div class="smv-original">${available[k]}</div>`).join('');
    const images = (place.i || []).map(renderImage).join('');
    if (!schemes && !images) return '';
    return `<div class="smv-block"><h3 class="smv-head">Візуальні матеріали до підрозділу</h3><p class="smv-warning">Схеми — навчальні реконструкції для цього сайту. Зображення з Wikimedia Commons мають підпис із джерелом і ліцензією; вони ілюструють тему, але не є препаратами кафедри.</p><div class="smv-grid">${schemes}${images}</div></div>`;
  }

  addStyles();
  let inserted = 0;
  const used = new Set();
  SM.topics.forEach(topic => {
    (topic.sections || []).forEach(section => {
      const place = PLACE[topic.id + '/' + section.id];
      if (!place || section.__visualAtlasAdded) return;
      const html = visualBlock(place);
      if (!html) return;
      section.html = html + (section.html || '');
      section.__visualAtlasAdded = true;
      (place.i || []).forEach(id => used.add(id));
      inserted++;
    });
  });
  SM.visualAtlas = { version: '1.1.0', insertedSections: inserted, imageAssets: Object.keys(ASSETS).length, usedAssets: used.size };
})();
