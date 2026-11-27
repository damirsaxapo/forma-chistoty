const calculator = document.querySelector('#calculator');
const area = document.querySelector('#area');
const dialog = document.querySelector('#estimate-dialog');
const schedule = document.querySelector('#schedule');
const schedulePanel = document.querySelector('#schedule-panel');
const visitDate = document.querySelector('#visit-date');
const bookingStatus = document.querySelector('#booking-status');
const downloadButton = document.querySelector('#download-estimate');
let booking = null;
const formats = {
  regular: { name: 'Поддерживающая', rate: 80 },
  deep: { name: 'Генеральная', rate: 145 },
  renovation: { name: 'После ремонта', rate: 190 }
};
const extras = {
  oven: { name: 'Духовка внутри', price: 800 },
  fridge: { name: 'Холодильник внутри', price: 700 },
  windows: { name: 'Два стандартных окна', price: 1200 }
};
const money = value => value.toLocaleString('ru-RU') + ' ₽';
const scrollBehavior = () => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';

function currentEstimate() {
  const values = new FormData(calculator);
  const format = formats[values.get('format')];
  const surface = Number(area.value);
  const additions = values.getAll('extra').map(key => extras[key]);
  const extraTotal = additions.reduce((sum, item) => sum + item.price, 0);
  return { format, surface, additions, extraTotal, total: surface * format.rate + extraTotal };
}

function updateReceipt() {
  const { format, surface, extraTotal, total } = currentEstimate();
  document.querySelector('#area-value').textContent = surface + ' м²';
  area.setAttribute('aria-valuetext', surface + ' квадратных метров');
  document.querySelector('#price').textContent = money(total);
  document.querySelector('#summary-format').textContent = format.name;
  document.querySelector('#summary-area').textContent = surface + ' м²';
  document.querySelector('#summary-extra').textContent = money(extraTotal);
}
calculator.addEventListener('input', updateReceipt);
calculator.addEventListener('submit', event => event.preventDefault());
window.addEventListener('pageshow', updateReceipt);
updateReceipt();

for (const button of document.querySelectorAll('[data-choose]')) {
  button.addEventListener('click', () => {
    const radio = calculator.elements.format;
    radio.value = button.dataset.choose;
    updateReceipt();
    calculator.querySelector('input[name=format]:checked').focus({ preventScroll: true });
    document.querySelector('#estimate').scrollIntoView({ behavior: scrollBehavior() });
  });
}
const serviceDetails = [...document.querySelectorAll('.service-list details')];
for (const detail of serviceDetails) {
  detail.addEventListener('toggle', () => {
    if (detail.open) serviceDetails.filter(other => other !== detail).forEach(other => other.open = false);
  });
}

function estimateLines() {
  const { format, surface, additions } = currentEstimate();
  const lines = [
    ['Формат уборки', format.name],
    [surface + ' м² × ' + money(format.rate), money(surface * format.rate)]
  ];
  for (const item of additions) lines.push([item.name, money(item.price)]);
  return lines;
}
function clearBooking() {
  booking = null;
  bookingStatus.hidden = true;
  downloadButton.textContent = 'Сохранить смету';
}
function todayLocal() {
  const date = new Date();
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}
schedule.addEventListener('input', clearBooking);
schedule.addEventListener('submit', event => {
  event.preventDefault();
  visitDate.min = todayLocal();
  if (!schedule.reportValidity()) return;
  const date = new Date(visitDate.value + 'T12:00:00').toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
  booking = date + ', ' + document.querySelector('#visit-time').value;
  schedulePanel.open = false;
  bookingStatus.hidden = false;
  bookingStatus.textContent = 'Демозаявка готова. Уборка на ' + booking + '. Данные сохранены в смете до закрытия окна.';
  downloadButton.textContent = 'Сохранить демозаявку';
  downloadButton.focus();
});
document.querySelector('#show-estimate').addEventListener('click', () => {
  clearBooking();
  schedule.reset();
  schedulePanel.open = false;
  visitDate.min = todayLocal();
  const container = document.querySelector('#line-items');
  container.replaceChildren();
  for (const [label, amount] of estimateLines()) {
    const row = document.createElement('p');
    const name = document.createElement('span');
    const value = document.createElement('b');
    name.textContent = label;
    value.textContent = amount;
    row.append(name, value);
    container.append(row);
  }
  document.querySelector('#dialog-price').textContent = money(currentEstimate().total);
  dialog.showModal();
});
document.querySelector('#close-dialog').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const box = dialog.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
});
downloadButton.addEventListener('click', () => {
  const lines = ['Форма чистоты', 'Демонстрационная смета', '', ...estimateLines().map(pair => pair.join(' — ')), '', 'Итого — ' + money(currentEstimate().total)];
  if (booking) lines.push('', 'Желаемое время — ' + booking, 'Демонстрационная заявка. Бронирование условное.');
  const file = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = booking ? 'Форма-чистоты-демозаявка.txt' : 'Форма-чистоты-смета.txt';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
});

const hotspot = document.querySelector('.hotspot');
const material = document.querySelector('#material');
function setHotspot(open) {
  material.hidden = !open;
  hotspot.setAttribute('aria-expanded', String(open));
}
hotspot.addEventListener('click', () => setHotspot(material.hidden));
document.addEventListener('click', event => {
  if (!material.hidden && !material.contains(event.target) && !hotspot.contains(event.target)) setHotspot(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !material.hidden) {
    setHotspot(false);
    hotspot.focus({ preventScroll: true });
  }
});
