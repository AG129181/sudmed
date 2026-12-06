/* Порівняльні навчальні схеми. Усі зображення — оригінальні схеми, створені для цього сайту (навчальна реконструкція),
   а не фотографії реальних препаратів. Поля: id, title, svg, see (що побачити), diff[] (діагностичні відмінності), preps[], ref[topic, section]. */
(function () {
const R = 'var(--no)', K = 'var(--ink)', S = 'var(--line)', A = 'var(--acc)', A2 = 'var(--acc2)', C = 'var(--card)', W = 'var(--warnbg)';
SM.atlas = [
{ id: 'livor-bruise', title: 'Трупна пляма і синець на розрізі шкіри', ref: ['sm2', 's3'], preps: [],
  svg: `<svg viewBox="0 0 720 250" role="img" aria-label="Схема: трупна пляма і синець на розрізі шкіри"><g font-size="12">
  <text x="170" y="20" text-anchor="middle" font-weight="600">Трупна пляма (гіпостаз)</text><text x="545" y="20" text-anchor="middle" font-weight="600">Синець</text>
  <g><rect x="20" y="40" width="300" height="22" fill="${W}" stroke="${K}"/><rect x="20" y="62" width="300" height="70" fill="${C}" stroke="${K}"/><rect x="20" y="132" width="300" height="60" fill="${A2}" stroke="${K}"/>
  <text x="26" y="55">епідерміс</text><text x="26" y="80">дерма</text><text x="26" y="150">підшкірна клітковина</text>
  <g fill="${R}"><ellipse cx="90" cy="105" rx="26" ry="6"/><ellipse cx="170" cy="112" rx="30" ry="6"/><ellipse cx="255" cy="104" rx="26" ry="6"/><ellipse cx="130" cy="168" rx="34" ry="7"/><ellipse cx="240" cy="172" rx="34" ry="7"/></g>
  <text x="170" y="212" text-anchor="middle">кров лише всередині розширених судин</text><text x="170" y="230" text-anchor="middle" class="m">на розрізі виступають краплі, змиваються водою</text></g>
  <g><rect x="395" y="40" width="300" height="22" fill="${W}" stroke="${K}"/><rect x="395" y="62" width="300" height="70" fill="${C}" stroke="${K}"/><rect x="395" y="132" width="300" height="60" fill="${A2}" stroke="${K}"/>
  <path d="M440 70 Q545 60 650 74 Q665 120 640 180 Q545 196 450 182 Q425 125 440 70Z" fill="${R}" opacity=".8"/>
  <path d="M520 100 l22 14 M500 150 l26 -10" stroke="${K}" stroke-width="2"/><text x="545" y="212" text-anchor="middle">кров вийшла з розірваних судин у тканини</text><text x="545" y="230" text-anchor="middle" class="m">згортки просочують тканину, водою не змиваються</text></g>
  </g></svg>`,
  see: 'Де саме розташована кров: у просвіті судин чи поза ними.',
  diff: ['Трупна пляма при натисканні зникає або блідне (у ранніх стадіях), синець — ні.', 'Трупна пляма розташована в нижчих відділах тіла, синець — у місці удару.', 'На розрізі плями — краплі крові з судин; на розрізі синця — згортки в тканинах.', 'Синець має набряк і «цвіте»; пляма кольору не змінює.', 'У стадії імбібіції відмінності стираються — тоді вирішує гістологія.'] },

{ id: 'livor-stages', title: 'Три стадії трупної плями: реакція на натискання', ref: ['sm2', 's3'], preps: [],
  svg: `<svg viewBox="0 0 720 220" role="img" aria-label="Схема: стадії трупної плями"><g font-size="12">
  ${[['Гіпостаз', 'зникає повністю', 'відновлюється за секунди — 1–2 хв', 'none'], ['Стаз', 'блідне, не зникає', 'відновлюється повільно, хвилини', '.45'], ['Імбібіція', 'не змінюється', 'не переміщується', '1']].map((d, i) => {
    const x = 30 + i * 235; return `<text x="${x + 95}" y="20" text-anchor="middle" font-weight="600">${d[0]}</text>
    <rect x="${x}" y="34" width="190" height="90" rx="8" fill="${R}" opacity=".55" stroke="${K}"/>
    <circle cx="${x + 95}" cy="79" r="26" fill="${C}" stroke="${K}" stroke-dasharray="4 3"/>
    ${d[3] === 'none' ? '' : `<circle cx="${x + 95}" cy="79" r="26" fill="${R}" opacity="${d[3] === '1' ? '.55' : '.25'}"/>`}
    <text x="${x + 95}" y="146" text-anchor="middle">${d[1]}</text><text x="${x + 95}" y="164" text-anchor="middle" class="m">${d[2]}</text>`; }).join('')}
  <text x="360" y="200" text-anchor="middle" class="m">пунктирне коло — місце натискання пальцем або динамометром</text></g></svg>`,
  see: 'Як змінюється колір плями в місці натискання в кожній стадії.',
  diff: ['Гіпостаз: кров рідка, у судинах — пляма зникає і переміщується при перевертанні тіла.', 'Стаз: плазма вийшла в тканини — пляма лише блідне, переміщується частково.', 'Імбібіція: тканини просочені гемолізованою кров’ю — пляма не реагує.', 'Час відновлення кольору фіксують у секундах — він потрібен для оцінки давності смерті.'] },

{ id: 'skull-fractures', title: 'Переломи склепіння черепа від тупих предметів', ref: ['sm4', 's5'], preps: [3, 4, 5, 6],
  svg: `<svg viewBox="0 0 720 230" role="img" aria-label="Схема: види переломів склепіння черепа"><g font-size="12">
  <g><text x="90" y="20" text-anchor="middle" font-weight="600">Лінійний</text><ellipse cx="90" cy="100" rx="70" ry="58" fill="${C}" stroke="${K}"/><path d="M40 78 L70 92 L96 88 L128 112 L150 110" fill="none" stroke="${K}" stroke-width="2.5"/><text x="90" y="182" text-anchor="middle" class="m">широка поверхня,</text><text x="90" y="198" text-anchor="middle" class="m">падіння на площину</text></g>
  <g><text x="270" y="20" text-anchor="middle" font-weight="600">Вдавлений (тераси)</text><ellipse cx="270" cy="100" rx="70" ry="58" fill="${C}" stroke="${K}"/><rect x="232" y="78" width="76" height="40" fill="${A2}" stroke="${K}"/><path d="M246 78 V118 M260 78 V118 M276 78 V118" stroke="${K}"/><path d="M222 98 H206 M210 94 l-6 4 l6 4" stroke="${A}" stroke-width="2" fill="none"/><text x="270" y="182" text-anchor="middle" class="m">ребро предмета під кутом;</text><text x="270" y="198" text-anchor="middle" class="m">тераси з боку дії сили</text></g>
  <g><text x="450" y="20" text-anchor="middle" font-weight="600">Від сферичної поверхні</text><ellipse cx="450" cy="100" rx="70" ry="58" fill="${C}" stroke="${K}"/><circle cx="450" cy="100" r="24" fill="${A2}" stroke="${K}"/><circle cx="450" cy="100" r="38" fill="none" stroke="${K}" stroke-dasharray="5 4"/><path d="M450 100 L450 62 M450 100 L484 84 M450 100 L478 128 M450 100 L420 130 M450 100 L414 86" stroke="${K}"/><text x="450" y="182" text-anchor="middle" class="m">радіальні й кільцеві тріщини,</text><text x="450" y="198" text-anchor="middle" class="m">чашоподібне вдавлення</text></g>
  <g><text x="630" y="20" text-anchor="middle" font-weight="600">Дірчастий</text><ellipse cx="630" cy="100" rx="70" ry="58" fill="${C}" stroke="${K}"/><rect x="608" y="80" width="42" height="40" fill="${K}" opacity=".75"/><path d="M608 80 l-12 -10 M650 120 l12 10" stroke="${K}"/><text x="630" y="182" text-anchor="middle" class="m">сильний удар, мала площа;</text><text x="630" y="198" text-anchor="middle" class="m">відбиток форми предмета</text></g>
  </g></svg>`,
  see: 'Форму ушкодження і те, чи збережений зв’язок уламків із кісткою.',
  diff: ['Лінійний — тріщина без зміщення; показує напрямок дії сили.', 'Вдавлений — уламки втиснуті, але пов’язані з кісткою; від ребра — східці (тераси).', 'Від сферичної поверхні — «павутина» радіальних і кільцевих тріщин.', 'Дірчастий — ділянка кістки вибита; на зовнішній пластинці відбиток форми предмета.', 'Від лінійного до дірчастого зростає сила удару і зменшується площа контакту.'] },

{ id: 'bumper', title: 'Бампер-перелом: як за клином визначити напрямок удару', ref: ['sm4', 's5'], preps: [1, 2],
  svg: `<svg viewBox="0 0 720 240" role="img" aria-label="Схема: бампер-перелом трубчастої кістки"><g font-size="12">
  <rect x="300" y="20" width="60" height="200" rx="14" fill="${C}" stroke="${K}"/>
  <path d="M300 86 L360 122 L300 158 Z" fill="${A2}" stroke="${K}" stroke-width="2"/>
  <path d="M360 122 H300" stroke="${K}" stroke-dasharray="3 3"/>
  <path d="M170 122 H286 M276 114 l12 8 l-12 8" stroke="${A}" stroke-width="3" fill="none"/><text x="225" y="108" text-anchor="middle" font-weight="600">удар</text>
  <rect x="120" y="100" width="46" height="44" rx="5" fill="${A}"/><text x="143" y="162" text-anchor="middle" class="m">бампер</text>
  <text x="270" y="78" text-anchor="end">основа клина —</text><text x="270" y="94" text-anchor="end">на боці удару (стиск)</text>
  <text x="372" y="118">вершина клина — у напрямку удару</text><text x="372" y="136">тут поперечна тріщина (розтяг)</text>
  <path d="M520 190 V60 M514 70 l6 -12 l6 12" stroke="${K}" fill="none"/><text x="532" y="196" class="m">висота перелому від підошви ≈ висота бампера</text>
  </g></svg>`,
  see: 'Клиноподібний уламок і його орієнтацію щодо осі кістки.',
  diff: ['Основа клина звернена до місця прикладання сили, вершина — у напрямку удару.', 'На боці удару кістка стискається (сколи, дрібні уламки), на протилежному — розтягується (рівна поперечна тріщина).', 'Гомілка — легковий автомобіль і дорослий пішохід; стегно — вищий бампер або нижчий зріст.', 'Якщо нога не була опорною, клин виражений слабко — перелом поперечно-косий.'] },

{ id: 'wounds', title: 'Рани: забита, різана, колото-різана, рубана — на поперечному розрізі', ref: ['sm4', 's6'], preps: [7, 10, 11, 13],
  svg: `<svg viewBox="0 0 720 240" role="img" aria-label="Схема: поперечний розріз ран"><g font-size="12">
  ${[['Забита', 'M40 60 L70 120 L100 60', 1, 0], ['Різана', 'M52 60 L70 96 L88 60', 0, 0], ['Колото-різана', 'M62 60 L70 170 L78 60', 0, 0], ['Рубана', 'M48 60 L70 150 L92 60', 0, 1]].map((d, i) => {
    const x = i * 178; return `<g transform="translate(${x},0)"><text x="70" y="20" text-anchor="middle" font-weight="600">${d[0]}</text>
    <rect x="0" y="40" width="140" height="20" fill="${W}" stroke="${K}"/><rect x="0" y="60" width="140" height="80" fill="${C}" stroke="${K}"/><rect x="0" y="140" width="140" height="22" fill="${A2}" stroke="${K}"/><text x="4" y="156" class="m" font-size="10">кістка</text>
    <path d="${d[1]}Z" fill="${R}" opacity=".7" stroke="${K}"/>
    ${d[2] ? `<path d="M52 84 H88 M58 98 H82" stroke="${K}" stroke-width="2"/><path d="M34 40 h14 M92 40 h14" stroke="${R}" stroke-width="5"/>` : ''}
    ${d[3] ? `<path d="M60 140 L70 158 L80 140" fill="${K}"/>` : ''}</g>`; }).join('')}
  <text x="70" y="196" text-anchor="middle" class="m">осаднені краї,</text><text x="70" y="212" text-anchor="middle" class="m">перемички в глибині</text>
  <text x="248" y="196" text-anchor="middle" class="m">рівні краї, неглибока,</text><text x="248" y="212" text-anchor="middle" class="m">довжина більша за глибину</text>
  <text x="426" y="196" text-anchor="middle" class="m">вузький глибокий канал,</text><text x="426" y="212" text-anchor="middle" class="m">глибина більша за довжину</text>
  <text x="604" y="196" text-anchor="middle" class="m">рівні краї, глибока,</text><text x="604" y="212" text-anchor="middle" class="m">вруб кістки</text>
  </g></svg>`,
  see: 'Профіль рани в глибину, стан країв і ушкодження кістки.',
  diff: ['Забита: краї осаднені (червоні смужки на поверхні), між стінками — тканинні перемички.', 'Різана: клин неглибокий і широкий; кістка не ушкоджена.', 'Колото-різана: вузький довгий канал із гладенькими стінками.', 'Рубана: глибокий клин із рівними стінками, що закінчується врубом у кістці.'] },

{ id: 'skull-gunshot', title: 'Вхідний і вихідний вогнепальні отвори на кістці черепа', ref: ['sm5', 's3'], preps: [15],
  svg: `<svg viewBox="0 0 720 230" role="img" aria-label="Схема: вогнепальні отвори в плоскій кістці"><g font-size="12">
  <text x="190" y="20" text-anchor="middle" font-weight="600">Вхідний отвір</text><text x="540" y="20" text-anchor="middle" font-weight="600">Вихідний отвір</text>
  <g><path d="M60 70 H168 L150 130 H60 Z" fill="${C}" stroke="${K}"/><path d="M212 70 H320 V130 H230 Z" fill="${C}" stroke="${K}"/>
  <text x="66" y="64" class="m">зовнішня пластинка</text><text x="66" y="148" class="m">внутрішня пластинка (скол)</text>
  <path d="M190 30 V60 M184 50 l6 12 l6 -12" stroke="${A}" stroke-width="3" fill="none"/><text x="204" y="44">куля</text>
  <path d="M168 70 H212" stroke="${R}" stroke-width="3"/><path d="M150 130 H230" stroke="${R}" stroke-width="3" stroke-dasharray="5 3"/>
  <text x="190" y="176" text-anchor="middle">конус розширюється досередини</text></g>
  <g><path d="M410 70 H500 L518 130 H410 Z" fill="${C}" stroke="${K}"/><path d="M580 70 H670 V130 H562 Z" fill="${C}" stroke="${K}"/>
  <text x="416" y="64" class="m">зовнішня пластинка (скол)</text><text x="416" y="148" class="m">внутрішня пластинка</text>
  <path d="M540 170 V140 M534 150 l6 -12 l6 12" stroke="${A}" stroke-width="3" fill="none"/><text x="554" y="166">куля</text>
  <path d="M500 70 H580" stroke="${R}" stroke-width="3" stroke-dasharray="5 3"/><path d="M518 130 H562" stroke="${R}" stroke-width="3"/>
  <text x="540" y="200" text-anchor="middle">конус розширюється назовні</text></g>
  <text x="360" y="222" text-anchor="middle" class="m">суцільна червона лінія — менший отвір з чітким краєм; пунктир — ширший скол</text>
  </g></svg>`,
  see: 'На якій пластинці отвір менший і з чітким краєм, а на якій — ширший кратероподібний скол.',
  diff: ['Отвір завжди має форму зрізаного конуса, що розширюється в напрямку польоту кулі.', 'Вхід: менший отвір на зовнішній пластинці, скол на внутрішній.', 'Вихід: менший отвір на внутрішній пластинці, скол на зовнішній.', 'Діаметр меншого отвору орієнтовно відповідає калібру кулі.', 'Тріщини від пізнішого пострілу не перетинають тріщини від ранішого.'] },

{ id: 'entry-distance', title: 'Вхідний отвір на шкірі: упор, близька і неблизька відстань', ref: ['sm5', 's4'], preps: [16, 17, 18, 19],
  svg: `<svg viewBox="0 0 720 240" role="img" aria-label="Схема: вхідні вогнепальні отвори залежно від дистанції"><g font-size="12">
  <g><text x="90" y="20" text-anchor="middle" font-weight="600">Упор</text><circle cx="90" cy="110" r="46" fill="none" stroke="${R}" stroke-width="6" opacity=".6"/><path d="M90 110 L90 70 M90 110 L126 96 M90 110 L118 142 M90 110 L62 142 M90 110 L54 96" stroke="${K}" stroke-width="3"/><circle cx="90" cy="110" r="9" fill="${K}"/><text x="90" y="184" text-anchor="middle" class="m">штанц-марка, розриви,</text><text x="90" y="200" text-anchor="middle" class="m">кіптява в рані</text></g>
  <g><text x="270" y="20" text-anchor="middle" font-weight="600">Близька відстань</text><circle cx="270" cy="110" r="52" fill="${K}" opacity=".18"/><circle cx="270" cy="110" r="30" fill="${K}" opacity=".3"/>${Array.from({ length: 26 }, (_, i) => { const a = i * 2.4, r = 26 + (i * 37 % 34); return `<circle cx="${(270 + Math.cos(a) * r).toFixed(1)}" cy="${(110 + Math.sin(a) * r).toFixed(1)}" r="1.8" fill="${K}"/>`; }).join('')}<circle cx="270" cy="110" r="9" fill="${K}"/><circle cx="270" cy="110" r="12" fill="none" stroke="${R}" stroke-width="2"/><text x="270" y="184" text-anchor="middle" class="m">кіптява, порошинки,</text><text x="270" y="200" text-anchor="middle" class="m">поясок осаднення</text></g>
  <g><text x="450" y="20" text-anchor="middle" font-weight="600">Неблизька відстань</text><circle cx="450" cy="110" r="9" fill="${K}"/><circle cx="450" cy="110" r="12" fill="none" stroke="${R}" stroke-width="2.5"/><circle cx="450" cy="110" r="15" fill="none" stroke="${K}" opacity=".5"/><text x="450" y="184" text-anchor="middle" class="m">дефект тканини, пояски</text><text x="450" y="200" text-anchor="middle" class="m">осаднення та обтирання</text></g>
  <g><text x="630" y="20" text-anchor="middle" font-weight="600">Вихідний отвір</text><path d="M606 96 L630 108 L654 92 L640 116 L658 128 L630 122 L608 132 L620 112 Z" fill="${R}" opacity=".7" stroke="${K}"/><text x="630" y="184" text-anchor="middle" class="m">краї назовні,</text><text x="630" y="200" text-anchor="middle" class="m">без дефекту і поясків</text></g>
  </g></svg>`,
  see: 'Що є навколо центрального отвору: відбиток, відкладення чи лише вузькі пояски.',
  diff: ['Упор: кільцеве садно (відбиток дульного зрізу) і розриви шкіри; на шкірі кіптяви мало — вона в каналі.', 'Близька відстань: кіптява і впроваджені порошинки навколо; що далі, то ширше і рідше.', 'Неблизька відстань: лише дефект тканини, поясок осаднення (червоний) і поясок обтирання.', 'Вихідний отвір: без дефекту, без поясків, краї вивернуті назовні.', 'Перший шар перешкоди — одяг: відкладення можуть залишитися на ньому, а не на шкірі.'] },

{ id: 'furrow', title: 'Странгуляційна борозна: повішення і задушення петлею', ref: ['sm5', 's8'], preps: [24, 25],
  svg: `<svg viewBox="0 0 720 250" role="img" aria-label="Схема: странгуляційна борозна при повішенні та задушенні петлею"><g font-size="12">
  ${[0, 1].map(i => { const x = i * 360; return `<g transform="translate(${x},0)"><text x="180" y="20" text-anchor="middle" font-weight="600">${i ? 'Задушення петлею' : 'Повішення'}</text>
    <ellipse cx="180" cy="78" rx="52" ry="46" fill="${C}" stroke="${K}"/><path d="M148 116 Q150 150 140 172 M212 116 Q210 150 222 172" fill="none" stroke="${K}"/><path d="M110 210 Q140 172 180 176 Q222 172 250 210" fill="none" stroke="${K}"/>
    <path d="M162 150 h36" stroke="${K}" opacity=".4"/><text x="258" y="154" class="m" font-size="10">щитоподібний хрящ</text><path d="M200 150 H254" stroke="${S}"/>
    ${i ? `<path d="M142 160 Q180 168 220 160" fill="none" stroke="${R}" stroke-width="6"/>` : `<path d="M150 136 Q178 144 206 128 Q222 116 232 96" fill="none" stroke="${R}" stroke-width="6"/><path d="M232 96 L244 70" stroke="${K}" stroke-width="2" stroke-dasharray="4 3"/><text x="250" y="68" class="m" font-size="10">до вузла</text>`}
    <text x="180" y="232" text-anchor="middle" class="m">${i ? 'на рівні хряща або нижче, горизонтальна, замкнена, рівномірна' : 'вище хряща, косовисхідна, незамкнена, нерівномірна'}</text></g>`; }).join('')}
  </g></svg>`,
  see: 'Рівень борозни щодо щитоподібного хряща і її напрямок.',
  diff: ['Рівень: при повішенні — вище щитоподібного хряща; при задушенні петлею — на його рівні або нижче.', 'Напрямок: косовисхідний до вузла проти горизонтального.', 'Замкненість: при повішенні борозна переривається в ділянці вузла; при задушенні — замкнена.', 'Глибина: при повішенні найбільша на боці, протилежному вузлу; при задушенні — однакова по колу.', 'Зажиттєвість доводять крововиливи в шкірі та м’яких тканинах шиї, а не сама борозна.'] },

{ id: 'tardieu-paltauf', title: 'Плями Тардьє і плями Пальтауфа на поверхні легені', ref: ['sm5', 's10'], preps: [26],
  svg: `<svg viewBox="0 0 720 230" role="img" aria-label="Схема: плями Тардьє і плями Пальтауфа"><defs><filter id="blur1"><feGaussianBlur stdDeviation="3.2"/></filter></defs><g font-size="12">
  <text x="180" y="20" text-anchor="middle" font-weight="600">Плями Тардьє</text><text x="540" y="20" text-anchor="middle" font-weight="600">Плями Пальтауфа</text>
  <path d="M100 50 Q180 20 250 60 Q280 130 240 190 Q170 210 110 180 Q80 120 100 50Z" fill="${A2}" stroke="${K}"/>
  ${[[140, 80], [190, 70], [220, 110], [160, 120], [200, 150], [135, 150], [175, 175], [230, 160]].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="3.2" fill="${R}"/>`).join('')}
  <path d="M440 44 Q545 6 640 56 Q680 132 630 198 Q540 220 452 190 Q416 120 440 44Z" fill="${A2}" stroke="${K}"/>
  <g filter="url(#blur1)">${[[490, 80, 13], [560, 70, 15], [610, 120, 14], [520, 130, 16], [580, 165, 14], [480, 165, 12]].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="${p[2]}" fill="${R}" opacity=".45"/>`).join('')}</g>
  <text x="180" y="224" text-anchor="middle" class="m">дрібні, темно-червоні, чіткі; легеня звичайного об’єму</text>
  <text x="540" y="224" text-anchor="middle" class="m">більші, блідо-червоні, розпливчасті; легеня здута</text>
  </g></svg>`,
  see: 'Розмір, колір і чіткість контурів крововиливів та об’єм легені.',
  diff: ['Плями Тардьє — ознака швидкої (асфіктичної) смерті будь-якого походження.', 'Плями Пальтауфа — ті самі крововиливи, розмиті гемолізом від води, що надійшла в кров; ознака утоплення аспіраційного типу.', 'При утопленні легеня збільшена, з відбитками ребер; при інших видах асфіксії — ні.', 'Жодна з цих плям не доводить діагноз сама: потрібні видові ознаки й лабораторне підтвердження.'] }
];
})();
