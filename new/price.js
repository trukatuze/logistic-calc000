/* Формули ціни. Ті самі, що в клієнтському режимі чинного калькулятора, крім позначених відмінностей. */
(function (root) {
'use strict';
// Збори аукціонів: m = верхня межа ставки, f = сума, p = частка ставки.
const cpS = [{m:49.99,f:1},{m:99.99,f:1},{m:199.99,f:25},{m:299.99,f:60},{m:349.99,f:85},{m:399.99,f:100},{m:449.99,f:125},{m:499.99,f:135},{m:549.99,f:145},{m:599.99,f:155},{m:699.99,f:170},{m:799.99,f:195},{m:899.99,f:215},{m:999.99,f:230},{m:1199.99,f:250},{m:1299.99,f:270},{m:1399.99,f:285},{m:1499.99,f:300},{m:1599.99,f:315},{m:1699.99,f:330},{m:1799.99,f:350},{m:1999.99,f:370},{m:2399.99,f:390},{m:2499.99,f:425},{m:2999.99,f:460},{m:3499.99,f:505},{m:3999.99,f:555},{m:4499.99,f:600},{m:4999.99,f:625},{m:5499.99,f:650},{m:5999.99,f:675},{m:6499.99,f:700},{m:6999.99,f:720},{m:7499.99,f:755},{m:7999.99,f:775},{m:8499.99,f:800},{m:8999.99,f:820},{m:9999.99,f:820},{m:10499.99,f:850},{m:10999.99,f:850},{m:11499.99,f:850},{m:11999.99,f:860},{m:12499.99,f:875},{m:14999.99,f:890},{m:Infinity,p:0.06}];
const cpM = [{m:49.99,f:30},{m:99.99,f:45},{m:199.99,f:70},{m:299.99,f:105},{m:349.99,f:130},{m:399.99,f:132.5},{m:449.99,f:145},{m:499.99,f:150},{m:549.99,f:165},{m:599.99,f:170},{m:699.99,f:190},{m:799.99,f:225},{m:899.99,f:250},{m:999.99,f:270},{m:1199.99,f:300},{m:1299.99,f:335},{m:1399.99,f:335},{m:1499.99,f:360},{m:1599.99,f:370},{m:1699.99,f:400},{m:1799.99,f:415},{m:1999.99,f:465},{m:2399.99,f:500},{m:2499.99,f:510},{m:2999.99,f:570},{m:3499.99,f:695},{m:3999.99,f:710},{m:4499.99,f:710},{m:4999.99,f:720},{m:5499.99,f:780},{m:5999.99,f:815},{m:6499.99,f:850},{m:6999.99,f:880},{m:7499.99,f:900},{m:7999.99,f:1020},{m:8999.99,f:1025},{m:9999.99,f:1050},{m:Infinity,p:0.105}];
const iaF = [{m:99.99,f:1},{m:199.99,f:25},{m:299.99,f:60},{m:349.99,f:85},{m:399.99,f:100},{m:449.99,f:125},{m:499.99,f:135},{m:549.99,f:145},{m:599.99,f:155},{m:699.99,f:170},{m:799.99,f:195},{m:899.99,f:215},{m:999.99,f:230},{m:1199.99,f:250},{m:1299.99,f:270},{m:1399.99,f:285},{m:1499.99,f:300},{m:1599.99,f:315},{m:1699.99,f:330},{m:1799.99,f:350},{m:1999.99,f:370},{m:2399.99,f:390},{m:2499.99,f:425},{m:2999.99,f:460},{m:3499.99,f:505},{m:3999.99,f:555},{m:4499.99,f:600},{m:4999.99,f:625},{m:5499.99,f:650},{m:5999.99,f:675},{m:6499.99,f:700},{m:6999.99,f:720},{m:7499.99,f:755},{m:7999.99,f:775},{m:8499.99,f:800},{m:8999.99,f:820},{m:9999.99,f:820},{m:11499.99,f:850},{m:11999.99,f:860},{m:12499.99,f:875},{m:14999.99,f:890},{m:Infinity,p:0.06}];

// Відмінність 1: доплата за "закритий" аукціон вмикається сама за штатом, а не перемикачем.
const CLOSED_STATES = ['Wisconsin', 'Michigan', 'Nevada', 'Utah', 'Alabama'];
const DESTINATIONS = {
  klaipeda: { name: 'Клайпеда', full: 'Клайпеда, Литва', price: 150 },
  zymna: { name: 'Зимна Вода', full: 'Зимна Вода, Львівська обл.', price: 1200 }
};
const isPickup = (type) => type === 'PickupStd' || type === 'Pickup';

/* Суша до порту. null = сталого тарифу немає.
   Відмінність 2: чинний калькулятор у такому разі показує $NaN або бере тариф легкового. */
function landPrice(tariff, type) {
  const base = type === 'PickupStd' ? tariff.Car : tariff[type];
  if (typeof base !== 'number') return null;
  return type === 'PickupStd' ? base + 100 : base; // пікап: легкове + $100
}

function seaPrice(rates, type) {
  if (type === 'PickupStd') return (rates.Car + 70) * 2; // пікап: як два легкових
  return rates[type] + 70;
}

function auctionFee(bid, place, type) {
  const table = place.auction === 'IAAI' ? iaF : (type === 'Motorcycle' ? cpM : cpS);
  const row = table.find((r) => bid <= r.m) || table[table.length - 1];
  return (row.p ? bid * row.p : row.f) + 300 + (place.auction === 'IAAI' ? 20 : 0);
}

/* car: {place, type, year, fuel, volume, bid, destination, firm, insurance, docSurcharge}
   nbu: {usd, eur}. Повертає null, якщо немає тарифу до порту. */
function quote(car, seaTable, nbu, thisYear) {
  const { place, type, fuel, bid, volume } = car;
  const land = landPrice(place.tariff, type);
  const seaRow = seaTable[place.tariff.port];
  if (land === null || !seaRow) return null;
  const sea = seaPrice(seaRow, type);
  const fee = auctionFee(bid, place, type);
  const closed = CLOSED_STATES.includes(place.state);
  const canTax = place.tariff.tax ? (bid + fee) * place.tariff.tax : 0;
  const canDoc = place.tariff.tax ? 170 : 0;
  const delivery = DESTINATIONS[car.destination].price + (isPickup(type) ? 100 : 0);
  const swift = (bid + fee + land + sea + canTax + canDoc) * 0.025 + (closed ? 100 : 70);
  const insurance = car.insurance ? Math.max(100, (bid + fee) * 0.015) : 0;
  const battery = fuel === 'electric' || fuel === 'hybrid' ? 200 : 0;

  const eurUsd = nbu.eur / nbu.usd;
  const base = bid + fee + (type === 'Motorcycle' ? 800 : 1600) + canTax;
  let duty = base * 0.10, excise;
  if (fuel === 'electric') {
    duty = 0;
    excise = volume * eurUsd;
  } else if (type === 'Motorcycle') {
    excise = volume * (volume <= 500 ? 0.062 : volume <= 800 ? 0.443 : 0.447) * eurUsd;
  } else {
    const age = Math.min(15, Math.max(1, thisYear - car.year - 1));
    const rate = fuel === 'diesel' ? (volume <= 3500 ? 75 : 150) : (volume <= 3000 ? 50 : 100);
    excise = rate * (volume / 1000) * age * eurUsd;
  }
  const vat = (base + duty + excise) * 0.20;
  const customs = (duty + excise + vat) * (car.firm ? 1.02 : 1);

  const service = 300 + 50 + ((bid + volume + delivery) % 49);
  const shipped = bid + fee + swift + land + sea + delivery + battery + service + canTax + canDoc +
    car.docSurcharge + (closed ? 300 : 0) + insurance + (car.firm ? 60 : 0);

  const baseUah = base * nbu.usd;
  const pension = fuel === 'electric' ? 0 : baseUah * (baseUah <= 499620 ? 0.03 : baseUah <= 878120 ? 0.04 : 0.05);
  const registration = (pension + 1500 + 8000) / nbu.usd + 200;

  // Округлюємо кожен рядок, щоб сума на екрані точно сходилася.
  const [a, b, c] = [shipped, customs, registration].map((n) => Math.ceil(n - 1e-6));
  return { shipped: a, customs: b, registration: c, total: a + b + c };
}

const api = { quote, landPrice, DESTINATIONS, CLOSED_STATES };
if (typeof module !== 'undefined') module.exports = api; else root.Price = api;
})(this);
