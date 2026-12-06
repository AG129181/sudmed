/* Додаткові навчальні схеми для вставки в конспекти.
   Усі зображення — оригінальні схеми, створені для цього сайту (навчальна реконструкція).
   Не є фотографіями реальних препаратів. */
(function () {
  const R = 'var(--no)', K = 'var(--ink)', S = 'var(--line)', A = 'var(--acc)', A2 = 'var(--acc2)', C = 'var(--card)', W = 'var(--warnbg)', M = 'var(--mut)';

  // Допоміжна функція для швидкого створення фігури
  window.SM_ILL = {
    fig(title, svg, caption) {
      return `<figure class="scheme"><h4>${title}</h4>${svg}<figcaption><b>Навчальна схема (реконструкція).</b> ${caption || ''}</figcaption></figure>`;
    }
  };

  // 1. Стадії огляду місця події
  SM_ILL.sceneStages = SM_ILL.fig(
    'Стадії огляду місця події',
    `<svg viewBox="0 0 680 160" role="img" aria-label="Стадії огляду місця події">
      <defs><marker id="arr" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L8,3 L0,6 Z" fill="${K}"/></marker></defs>
      <g font-size="12" text-anchor="middle">
        <rect x="10" y="30" width="140" height="70" rx="8" fill="${C}" stroke="${K}"/>
        <text x="80" y="55" font-weight="600">1. Загальний огляд</text>
        <text x="80" y="75" class="m">орієнтування, межі</text>
        <text x="80" y="92" class="m">оглядова зйомка</text>
        <line x1="150" y1="65" x2="175" y2="65" stroke="${K}" marker-end="url(#arr)"/>
        <rect x="180" y="30" width="140" height="70" rx="8" fill="${C}" stroke="${K}"/>
        <text x="250" y="55" font-weight="600">2. Статична</text>
        <text x="250" y="75" class="m">нічого не переміщують</text>
        <text x="250" y="92" class="m">фото, схема, опис</text>
        <line x1="320" y1="65" x2="345" y2="65" stroke="${K}" marker-end="url(#arr)"/>
        <rect x="350" y="30" width="140" height="70" rx="8" fill="${C}" stroke="${K}"/>
        <text x="420" y="55" font-weight="600">3. Динамічна</text>
        <text x="420" y="75" class="m">предмети переміщують,</text>
        <text x="420" y="92" class="m">оглядають з усіх боків</text>
        <line x1="490" y1="65" x2="515" y2="65" stroke="${K}" marker-end="url(#arr)"/>
        <rect x="520" y="30" width="140" height="70" rx="8" fill="${A2}" stroke="${K}"/>
        <text x="590" y="55" font-weight="600">4. Заключна</text>
        <text x="590" y="75" class="m">вилучення, упаковка</text>
        <text x="590" y="92" class="m">протокол, схеми</text>
      </g>
    </svg>`,
    'Послідовність огляду місця події: до завершення статичної стадії нічого не переміщують.'
  );

  // 2. Рід смерті
  SM_ILL.deathKind = SM_ILL.fig(
    'Категорія і рід смерті',
    `<svg viewBox="0 0 680 200" role="img" aria-label="Рід смерті">
      <g font-size="13" text-anchor="middle">
        <rect x="240" y="10" width="200" height="40" rx="6" fill="${A}" stroke="${K}"/>
        <text x="340" y="35" fill="#fff" font-weight="600">Категорія смерті</text>
        <line x1="340" y1="50" x2="340" y2="70" stroke="${K}"/>
        <line x1="120" y1="70" x2="560" y2="70" stroke="${K}"/>
        <line x1="120" y1="70" x2="120" y2="85" stroke="${K}"/>
        <line x1="340" y1="70" x2="340" y2="85" stroke="${K}"/>
        <line x1="560" y1="70" x2="560" y2="85" stroke="${K}"/>
        <rect x="40" y="85" width="160" height="90" rx="6" fill="${C}" stroke="${K}"/>
        <text x="120" y="110" font-weight="600">Насильницька</text>
        <text x="120" y="130" class="m">рід: вбивство,</text>
        <text x="120" y="148" class="m">самогубство,</text>
        <text x="120" y="166" class="m">нещасний випадок</text>
        <rect x="260" y="85" width="160" height="90" rx="6" fill="${C}" stroke="${K}"/>
        <text x="340" y="110" font-weight="600">Ненасильницька</text>
        <text x="340" y="130" class="m">від захворювання</text>
        <text x="340" y="148" class="m">(раптова / нагла)</text>
        <text x="340" y="166" class="m">фізіологічна (старість)</text>
        <rect x="480" y="85" width="160" height="90" rx="6" fill="${W}" stroke="${K}"/>
        <text x="560" y="110" font-weight="600">Рід не встановлено</text>
        <text x="560" y="135" class="m">рід визначають</text>
        <text x="560" y="155" class="m">слідство і суд</text>
      </g>
    </svg>`,
    'Категорію і вид смерті (конкретну причину) визначає експерт; рід насильницької смерті встановлюють органи розслідування і суд.'
  );

  // 3. Стадії вмирання
  SM_ILL.dyingStages = SM_ILL.fig(
    'Стадії вмирання (танатогенез)',
    `<svg viewBox="0 0 700 140" role="img" aria-label="Стадії вмирання">
      <g font-size="12" text-anchor="middle">
        <rect x="10" y="25" width="120" height="80" rx="6" fill="${C}" stroke="${K}"/>
        <text x="70" y="50" font-weight="600">Преагонія</text>
        <text x="70" y="70" class="m">централізація</text>
        <text x="70" y="88" class="m">кровообігу</text>
        <text x="140" y="65" font-size="18">→</text>
        <rect x="160" y="25" width="120" height="80" rx="6" fill="${C}" stroke="${K}"/>
        <text x="220" y="50" font-weight="600">Термінальна</text>
        <text x="220" y="70" class="m">пауза</text>
        <text x="220" y="88" class="m">(секунди–хв)</text>
        <text x="290" y="65" font-size="18">→</text>
        <rect x="310" y="25" width="120" height="80" rx="6" fill="${W}" stroke="${K}"/>
        <text x="370" y="50" font-weight="600">Агонія</text>
        <text x="370" y="70" class="m">короткочасна</text>
        <text x="370" y="88" class="m">активація функцій</text>
        <text x="440" y="65" font-size="18">→</text>
        <rect x="460" y="25" width="120" height="80" rx="6" fill="${A2}" stroke="${K}"/>
        <text x="520" y="50" font-weight="600">Клінічна</text>
        <text x="520" y="70" class="m">смерть</text>
        <text x="520" y="88" class="m">5–6 хв</text>
        <text x="590" y="65" font-size="18">→</text>
        <rect x="610" y="25" width="80" height="80" rx="6" fill="${R}" stroke="${K}"/>
        <text x="650" y="55" fill="#fff" font-weight="600">Біологічна</text>
        <text x="650" y="75" fill="#fff" class="m">смерть</text>
      </g>
    </svg>`,
    'Клінічна смерть — потенційно оборотна. Біологічна — незворотна.'
  );

  // 4. Ранні трупні явища (заклякання)
  SM_ILL.rigor = SM_ILL.fig(
    'Трупне заклякання (rigor mortis)',
    `<svg viewBox="0 0 680 180" role="img" aria-label="Трупне заклякання">
      <g font-size="12">
        <text x="340" y="18" text-anchor="middle" font-weight="600">Часова динаміка заклякання (орієнтовно, при кімнатній температурі)</text>
        <rect x="40" y="40" width="600" height="30" rx="4" fill="${C}" stroke="${K}"/>
        <rect x="40" y="40" width="80" height="30" fill="${A2}" opacity=".6"/>
        <rect x="120" y="40" width="200" height="30" fill="${A}" opacity=".5"/>
        <rect x="320" y="40" width="200" height="30" fill="${W}"/>
        <rect x="520" y="40" width="120" height="30" fill="${R}" opacity=".4"/>
        <text x="80" y="60" text-anchor="middle">перші 1–3 год</text>
        <text x="220" y="60" text-anchor="middle">далі — наростання</text>
        <text x="420" y="60" text-anchor="middle">до кінця 1-ї доби</text>
        <text x="580" y="60" text-anchor="middle">після 1–2 діб</text>
        <text x="80" y="95" text-anchor="middle" class="m">перші ознаки</text>
        <text x="220" y="95" text-anchor="middle" class="m">(частіше згори донизу)</text>
        <text x="420" y="95" text-anchor="middle" class="m">повний розвиток</text>
        <text x="580" y="95" text-anchor="middle" class="m">зникає</text>
        <text x="340" y="130" text-anchor="middle">Низхідний тип: жувальні м’язи → шия → руки → тулуб → ноги; зникає в тій самій послідовності.</text>
        <text x="340" y="150" text-anchor="middle" class="m">Каталептичне заклякання — рідкісна миттєва фіксація пози в момент смерті.</text>
      </g>
    </svg>`,
    'Час залежить від температури, фізичного навантаження перед смертю, причини смерті.'
  );

  // 5. Пізні трупні явища
  SM_ILL.lateChanges = SM_ILL.fig(
    'Пізні трупні явища',
    `<svg viewBox="0 0 680 160" role="img" aria-label="Пізні трупні явища">
      <g font-size="12" text-anchor="middle">
        <rect x="20" y="20" width="150" height="110" rx="6" fill="${C}" stroke="${K}"/>
        <text x="95" y="45" font-weight="600">Гниття</text>
        <text x="95" y="70" class="m">гнильна емфізема</text>
        <text x="95" y="88" class="m">трупна зелень</text>
        <text x="95" y="106" class="m">гнильна венозна сітка</text>
        <rect x="185" y="20" width="150" height="110" rx="6" fill="${C}" stroke="${K}"/>
        <text x="260" y="45" font-weight="600">Муміфікація</text>
        <text x="260" y="70" class="m">висихання</text>
        <text x="260" y="88" class="m">шкіра як пергамент</text>
        <text x="260" y="106" class="m">сухе повітря</text>
        <rect x="350" y="20" width="150" height="110" rx="6" fill="${C}" stroke="${K}"/>
        <text x="425" y="45" font-weight="600">Жировіск</text>
        <text x="425" y="70" class="m">(сапоніфікація)</text>
        <text x="425" y="88" class="m">волога + відсутність</text>
        <text x="425" y="106" class="m">повітря</text>
        <rect x="515" y="20" width="150" height="110" rx="6" fill="${C}" stroke="${K}"/>
        <text x="590" y="45" font-weight="600">Торф’яне</text>
        <text x="590" y="65" font-weight="600">дублення</text>
        <text x="590" y="90" class="m">кисле середовище</text>
        <text x="590" y="108" class="m">торфовища</text>
      </g>
    </svg>`,
    'Консервуючі процеси зупиняють або сильно сповільнюють гниття.'
  );

  // 6. Види механічної асфіксії
  SM_ILL.asphyxia = SM_ILL.fig(
    'Види механічної асфіксії',
    `<svg viewBox="0 0 700 170" role="img" aria-label="Види механічної асфіксії">
      <g font-size="11" text-anchor="middle">
        <rect x="10" y="15" width="130" height="130" rx="6" fill="${C}" stroke="${K}"/>
        <text x="75" y="40" font-weight="600">Повішення</text>
        <text x="75" y="60" class="m">петля + вага тіла</text>
        <text x="75" y="80" class="m">коса борозна</text>
        <text x="75" y="100" class="m">незамкнена</text>
        <text x="75" y="120" class="m">висхідна</text>
        <rect x="150" y="15" width="130" height="130" rx="6" fill="${C}" stroke="${K}"/>
        <text x="215" y="40" font-weight="600">Задушення</text>
        <text x="215" y="55" font-weight="600">петлею</text>
        <text x="215" y="80" class="m">горизонтальна</text>
        <text x="215" y="100" class="m">замкнена</text>
        <text x="215" y="120" class="m">борозна</text>
        <rect x="290" y="15" width="130" height="130" rx="6" fill="${C}" stroke="${K}"/>
        <text x="355" y="40" font-weight="600">Задушення</text>
        <text x="355" y="55" font-weight="600">руками</text>
        <text x="355" y="80" class="m">садна, синці</text>
        <text x="355" y="100" class="m">на шиї</text>
        <text x="355" y="120" class="m">переломи хрящів</text>
        <rect x="430" y="15" width="130" height="130" rx="6" fill="${C}" stroke="${K}"/>
        <text x="495" y="40" font-weight="600">Закриття</text>
        <text x="495" y="55" font-weight="600">отворів</text>
        <text x="495" y="80" class="m">рота і носа</text>
        <text x="495" y="100" class="m">садна навколо</text>
        <text x="495" y="120" class="m">отворів</text>
        <rect x="570" y="15" width="120" height="130" rx="6" fill="${C}" stroke="${K}"/>
        <text x="630" y="40" font-weight="600">Обтурація, аспірація</text>
        <text x="630" y="60" class="m">стороннє тіло</text>
        <text x="630" y="80" class="m">блювотні маси</text>
        <text x="630" y="100" class="m">кров, вода</text>
        <text x="630" y="120" class="m">у дих. шляхах</text>
      </g>
    </svg>`,
    'Ключова диференціація — характер странгуляційної борозни та супутні ушкодження.'
  );

  // 7. Сліди крові
  SM_ILL.bloodTraces = SM_ILL.fig(
    'Основні види слідів крові',
    `<svg viewBox="0 0 680 150" role="img" aria-label="Сліди крові">
      <g font-size="12" text-anchor="middle">
        <circle cx="80" cy="70" r="35" fill="${R}" opacity=".7" stroke="${K}"/>
        <text x="80" y="120">Краплі</text>
        <text x="80" y="135" class="m">(вільне падіння)</text>
        <ellipse cx="220" cy="70" rx="50" ry="25" fill="${R}" opacity=".7" stroke="${K}" transform="rotate(-30 220 70)"/>
        <text x="220" y="120">Патьоки</text>
        <text x="220" y="135" class="m">(по поверхні)</text>
        <path d="M340 40 Q360 70 340 100 Q380 70 360 40" fill="${R}" opacity=".7" stroke="${K}"/>
        <text x="360" y="120">Бризки</text>
        <text x="360" y="135" class="m">(удар, фонтанування)</text>
        <rect x="450" y="40" width="60" height="60" rx="4" fill="${R}" opacity=".5" stroke="${K}"/>
        <text x="480" y="120">Калюжа</text>
        <text x="480" y="135" class="m">(об’ємна)</text>
        <path d="M580 50 l15 30 l-30 0 z" fill="${R}" opacity=".7" stroke="${K}"/>
        <text x="580" y="120">Мазок, помарка</text>
        <text x="580" y="135" class="m">(контактний)</text>
      </g>
    </svg>`,
    'Форма сліду дає інформацію про механізм утворення та положення тіла.'
  );

  // 8. Групи отрут (спрощено)
  SM_ILL.poisons = SM_ILL.fig(
    'Основні групи отрут за судово-медичною класифікацією',
    `<svg viewBox="0 0 700 160" role="img" aria-label="Групи отрут">
      <g font-size="11" text-anchor="middle">
        <rect x="10" y="20" width="130" height="110" rx="6" fill="${C}" stroke="${K}"/>
        <text x="75" y="45" font-weight="600">Їдкі</text>
        <text x="75" y="65" class="m">кислоти, луги</text>
        <text x="75" y="85" class="m">місцева дія</text>
        <text x="75" y="105" class="m">опік тканин</text>
        <rect x="150" y="20" width="130" height="110" rx="6" fill="${C}" stroke="${K}"/>
        <text x="215" y="45" font-weight="600">Деструктивні</text>
        <text x="215" y="65" class="m">Hg, As, P</text>
        <text x="215" y="85" class="m">некроз органів</text>
        <text x="215" y="105" class="m">(печінка, нирки)</text>
        <rect x="290" y="20" width="130" height="110" rx="6" fill="${C}" stroke="${K}"/>
        <text x="355" y="45" font-weight="600">Кров’яні</text>
        <text x="355" y="65" class="m">CO, нітрити</text>
        <text x="355" y="85" class="m">порушують</text>
        <text x="355" y="105" class="m">транспорт O₂</text>
        <rect x="430" y="20" width="130" height="110" rx="6" fill="${C}" stroke="${K}"/>
        <text x="495" y="45" font-weight="600">Функціональні</text>
        <text x="495" y="65" class="m">ціаніди, наркотики,</text>
        <text x="495" y="85" class="m">снодійні,</text>
        <text x="495" y="105" class="m">фосфорорг.</text>
        <rect x="570" y="20" width="120" height="110" rx="6" fill="${C}" stroke="${K}"/>
        <text x="630" y="45" font-weight="600">Харчові</text>
        <text x="630" y="65" class="m">бактеріальні</text>
        <text x="630" y="85" class="m">і небактеріальні</text>
        <text x="630" y="105" class="m">отруєння</text>
      </g>
    </svg>`,
    'Класифікація за переважною дією; багато отрут мають змішаний механізм. Харчові отруєння розглядають окремо.'
  );

  // 9. Дерево тяжкості тілесних ушкоджень (спрощене)
  SM_ILL.injurySeverity = SM_ILL.fig(
    'Тяжкість тілесних ушкоджень (логіка визначення)',
    `<svg viewBox="0 0 680 200" role="img" aria-label="Тяжкість тілесних ушкоджень">
      <g font-size="12" text-anchor="middle">
        <rect x="240" y="5" width="200" height="36" rx="6" fill="${A}" stroke="${K}"/>
        <text x="340" y="28" fill="#fff" font-weight="600">Тілесне ушкодження</text>
        <line x1="340" y1="41" x2="340" y2="55" stroke="${K}"/>
        <line x1="120" y1="55" x2="560" y2="55" stroke="${K}"/>
        <line x1="120" y1="55" x2="120" y2="70" stroke="${K}"/>
        <line x1="340" y1="55" x2="340" y2="70" stroke="${K}"/>
        <line x1="560" y1="55" x2="560" y2="70" stroke="${K}"/>
        <rect x="40" y="70" width="160" height="110" rx="6" fill="${R}" opacity=".15" stroke="${K}"/>
        <text x="120" y="95" font-weight="600">Тяжке</text>
        <text x="120" y="115" class="m">небезпека для життя</text>
        <text x="120" y="133" class="m">втрата органу/функції</text>
        <text x="120" y="151" class="m">стійка втрата</text>
        <text x="120" y="169" class="m">працездатності ≥ 1/3</text>
        <rect x="260" y="70" width="160" height="110" rx="6" fill="${W}" stroke="${K}"/>
        <text x="340" y="95" font-weight="600">Середньої тяжкості</text>
        <text x="340" y="120" class="m">тривалий розлад</text>
        <text x="340" y="140" class="m">здоров’я (>21 дня)</text>
        <text x="340" y="160" class="m">або стійка втрата</text>
        <text x="340" y="175" class="m">від 10% до 1/3</text>
        <rect x="480" y="70" width="160" height="110" rx="6" fill="${C}" stroke="${K}"/>
        <text x="560" y="95" font-weight="600">Легке</text>
        <text x="560" y="120" class="m">незначний</text>
        <text x="560" y="140" class="m">розлад здоров’я</text>
        <text x="560" y="160" class="m">(понад 6 до 21 дня)</text>
      </g>
    </svg>`,
    'Спрощено. Числові критерії (6 днів, 21 день, 10%, третина) однакові в Правилах 1995 р. (втратили чинність 13.11.2026) і в Стандарті 2026 р. (чинний з 01.01.2027); повний перелік ознак — у тексті підрозділу.'
  );

  // Експорт для зручного використання в конспектах
  SM.illustrations = SM_ILL;
})();
