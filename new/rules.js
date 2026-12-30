/* Правила перевезення, версія 0.2 від 30.12.2026 (експедитор: Atlantic Express).
   Найгірший результат перемагає: no > check > ok. Невідоме = check.
   Щоб змінити висновок, досить змінити status у відповідному рядку. */
(function (root) {
'use strict';
const PAID_DOC = 'Авто зазвичай можна довезти за доплату $450. Документ треба перевірити до купівлі.';
const hasBattery = (c) => c.fuel === 'electric' || c.fuel === 'hybrid';
const batteryRisk = (c) => ['battery', 'flood', 'fire'].includes(c.damage);
const has = (c, flag) => c.flags.includes(flag);

const RULES = [
  // Документи
  { id: 'doc-title', status: 'ok', when: (c) => c.doc === 'title', text: 'Документ придатний для експорту.' },
  { id: 'doc-bos', status: 'check', surcharge: 450, when: (c) => c.doc === 'bill_of_sale', text: 'Замість title є лише договір продажу. Потрібні доплата $450 і перевірка до купівлі.' },
  { id: 'doc-parts', status: 'check', surcharge: 450, when: (c) => c.doc === 'parts_only', text: PAID_DOC },
  { id: 'doc-junk', status: 'check', surcharge: 450, when: (c) => c.doc === 'junk', text: PAID_DOC },
  { id: 'doc-cod', status: 'check', surcharge: 450, when: (c) => c.doc === 'destruction', text: PAID_DOC },
  { id: 'doc-nonrep', status: 'check', surcharge: 450, when: (c) => c.doc === 'non_repairable', text: PAID_DOC },
  { id: 'doc-unknown', status: 'check', when: (c) => c.doc === 'unknown', text: 'Ми не знаємо цей тип документа. Не робіть ставку, доки його не перевірять.' },
  { id: 'doc-lien', status: 'no', when: (c) => has(c, 'lien'), text: 'На авто висить незакритий борг. Без листа від кредитора його не випустять зі США.' },
  { id: 'doc-novin', status: 'no', when: (c) => has(c, 'novin'), text: 'VIN немає або його змінено. Експедитор таких авто не приймає.' },
  { id: 'doc-pending', status: 'check', when: (c) => has(c, 'pending'), text: 'Документ ще не надійшов. Експедитор забере авто з аукціону, але відправка затримається.' },
  // Батарея
  { id: 'ev-battery', status: 'no', when: (c) => hasBattery(c) && batteryRisk(c), text: 'Є ризик пошкодження батареї. Морська лінія таке авто не прийме через небезпеку пожежі.' },
  { id: 'ev-damaged', status: 'check', when: (c) => c.fuel === 'electric' && c.damage === 'body', text: 'Пошкоджений електромобіль лінія перевіряє окремо й може відмовити. Потрібні фото та підтвердження до ставки.' },
  { id: 'ev-intact', status: 'check', when: (c) => c.fuel === 'electric' && c.damage === 'none', text: 'Цілий електромобіль везуть як небезпечний вантаж. Місце треба підтвердити до ставки.' },
  { id: 'hybrid-damaged', status: 'check', when: (c) => c.fuel === 'hybrid' && c.damage === 'body', text: 'У гібрида теж велика батарея. Після аварії потрібні фото та підтвердження лінії.' },
  { id: 'hybrid-intact', status: 'check', when: (c) => c.fuel === 'hybrid' && c.damage === 'none', text: 'Цілий гібрид зазвичай можна везти, але не всі лінії приймають вживані гібриди на однакових умовах.' },
  // Стан
  { id: 'cond-unknown', status: 'check', when: (c) => c.damage === 'unknown', text: 'Стан авто невідомий. Перегляньте фото й опис лота до ставки.' },
  { id: 'cond-flood', status: 'check', when: (c) => !hasBattery(c) && c.fuel && c.damage === 'flood', text: 'Частина морських ліній не приймає затоплені авто. Потрібна лінія, яка погодиться письмово.' },
  { id: 'cond-fire', status: 'check', when: (c) => !hasBattery(c) && c.fuel && c.damage === 'fire', text: 'Згоріле авто можуть не прийняти на судно або визнати відходами.' },
  { id: 'cond-heavy', status: 'check', when: (c) => has(c, 'heavy'), text: 'Сильно розбите авто в Литві можуть визнати небезпечними відходами й повернути за ваш рахунок.' },
  { id: 'cond-leak', status: 'check', when: (c) => has(c, 'leak'), text: 'Лінія не прийме авто, з якого тече рідина. Спершу витік треба усунути.' },
  { id: 'cond-norun', status: 'check', when: (c) => has(c, 'norun'), text: 'Авто не заводиться. Потрібне завантаження технікою, можлива доплата на морі й на автовозі.' },
  { id: 'cond-recall', status: 'check', when: (c) => has(c, 'recall'), text: 'Цю модель відкликали через ризик пожежі. Не всі експедитори її беруть.' },
  { id: 'cond-oversize', status: 'check', when: (c) => c.type === 'Pickup', text: 'Велике авто може не вміститися в спільний контейнер або на автовоз. Потрібні розміри й вага.' },
  // Місце
  { id: 'loc-call', status: 'check', when: (c) => c.noTariff, text: 'Для цього майданчика немає сталої ціни доставки. Її треба дізнатися до ставки.' },
  { id: 'loc-offsite', status: 'check', when: (c) => c.place && /sublot|offsite/i.test(c.place.key), text: 'Авто стоїть не на основному майданчику. Можлива доплата приблизно $1 за милю, у ціні її немає.' },
  { id: 'loc-canada', status: 'check', when: (c) => c.place && c.place.country === 'CA', text: 'Канадський документ треба погодити з експедитором до ставки.' },
  { id: 'loc-bc-irreparable', status: 'no', when: (c) => c.place && c.place.state === 'British Columbia' && ['parts_only', 'non_repairable'].includes(c.doc), text: 'Такі авто в Британській Колумбії продають лише місцевим ліцензованим розбиранням.' },
  // Україна
  { id: 'ua-pickup', status: 'check', when: (c) => c.type === 'PickupStd' || c.type === 'Pickup', text: 'Якщо митниця визнає пікап вантажним, йому може знадобитися Євро-6. Митниця в розрахунку орієнтовна.' },
  { id: 'ua-old', status: 'check', when: (c) => c.year && c.year <= 2000 && c.type !== 'Motorcycle', text: 'Для вживаних легкових в Україні мінімум Євро-2. Старе авто може його не мати.' },
  { id: 'ua-rhd', status: 'check', when: (c) => has(c, 'rhd'), text: 'Авто з правим кермом можуть не зареєструвати в Україні.' }
];

/* Працює і з неповною анкетою: правила спрацьовують, щойно вистачає даних. */
function check(car) {
  const hits = RULES.filter((r) => r.when(car));
  const status = ['no', 'check'].find((s) => hits.some((r) => r.status === s)) || 'ok';
  const reasons = status === 'ok' ? hits : hits.filter((r) => r.status !== 'ok').sort((a, b) => (b.status === 'no') - (a.status === 'no'));
  return { status, reasons, surcharge: Math.max(0, ...hits.map((r) => r.surcharge || 0)) };
}

if (typeof module !== 'undefined') module.exports = { check, RULES }; else root.Rules = { check, RULES };
})(this);
