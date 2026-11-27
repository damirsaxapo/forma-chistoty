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
  regular: { name: 'Поддерживающая', rate: 80, hoursPerM2: .032 },
  deep: { name: 'Генеральная', rate: 145, hoursPerM2: .14 },
  renovation: { name: 'После ремонта', rate: 190, hoursPerM2: .22 }
};
const extras = {
  oven: { name: 'Духовка внутри', price: 800, hours: .5 },
  fridge: { name: 'Холодильник внутри', price: 700, hours: .5 },
  cabinet: { name: 'Шкафчик в ванной внутри', price: 550, hours: .5 },
  windows: { name: 'Два стандартных окна', price: 1200, hours: 1 }
};
const rooms = {
  kitchen: {
    name: 'Кухня',
    image: 'care.webp',
    alt: 'Клинер полирует смеситель на кухне',
    tasks: {
      regular: ['Протираем столешницу и фартук у плиты', 'Моем раковину, смеситель и плиту снаружи', 'Собираем крошки и моем пол'],
      deep: ['Выполняем всю поддерживающую уборку кухни', 'Обезжириваем фасады шкафов и фартук целиком', 'Очищаем решётки плиты и вытяжку снаружи'],
      renovation: ['Собираем строительную пыль с полок и фасадов', 'Убираем следы отделки со стойкой плитки', 'Промываем раковину, смеситель и пол']
    },
    extras: ['oven', 'fridge']
  },
  bathroom: {
    name: 'Ванная',
    image: 'bathroom.webp',
    alt: 'Светлая ванная с каменной столешницей и стеклянной душевой',
    tasks: {
      regular: ['Моем ванну, раковину и унитаз', 'Протираем зеркало и стекло душевой', 'Моем пол и доступные полки'],
      deep: ['Выполняем всю поддерживающую уборку ванной', 'Удаляем известковый налёт со смесителей и плитки', 'Очищаем межплиточные швы и экран ванны'],
      renovation: ['Обеспыливаем плитку, полки и фурнитуру', 'Убираем следы затирки со стойких поверхностей', 'Моем сантехнику, стекло и пол']
    },
    extras: ['cabinet']
  },
  living: {
    name: 'Комнаты',
    image: 'interior.webp',
    alt: 'Светлая гостиная с мягкой мебелью и дубовыми панелями',
    tasks: {
      regular: ['Собираем пыль с доступных поверхностей', 'Пылесосим мягкую мебель и ковры', 'Моем пол и протираем подоконники'],
      deep: ['Выполняем всю поддерживающую уборку комнат', 'Протираем двери, плинтусы и радиаторы', 'Очищаем труднодоступные места под мебелью'],
      renovation: ['Пылесосим стены и пол от мелкой строительной пыли', 'Протираем дверную фурнитуру и плинтусы', 'Выполняем финишное мытьё пола']
    },
    extras: ['windows']
  }
};
const money = value => value.toLocaleString('ru-RU') + ' ₽';
const tabs = [...document.querySelectorAll('[data-room]')];
function setupRooms() {
  const container = document.querySelector('#room-panels');
  for (const [key, room] of Object.entries(rooms)) {
    const panel = document.createElement('section');
    panel.id = 'panel-' + key;
    panel.dataset.roomPanel = key;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', 'room-' + key);
    panel.hidden = key !== 'kitchen';
    panel.innerHTML = `<figure class="care-photo"><img src="assets/${room.image}" alt="${room.alt}" width="1000" height="1250" loading="lazy"></figure>
      <div class="room-content"><p class="included-title">Входит в уборку</p><p class="included-format"></p>
      <ul class="included-list"></ul><fieldset class="extra-options"><legend>Добавить в смету</legend>
      ${room.extras.map(id => `<label><input type="checkbox" name="extra" value="${id}"><span>${extras[id].name}</span><small>+${money(extras[id].price)}</small></label>`).join('')}</fieldset></div>`;
    container.append(panel);
  }
}
function showRoom(selected, persist = true) {
  for (const tab of tabs) {
    const active = tab === selected;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
  }
  if (persist) saveSelection();
}
setupRooms();
tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => showRoom(tab));
  tab.addEventListener('keydown', event => {
    const destinations = { ArrowLeft: (index + tabs.length - 1) % tabs.length, ArrowRight: (index + 1) % tabs.length, Home: 0, End: tabs.length - 1 };
    if (!(event.key in destinations)) return;
    event.preventDefault();
    const target = tabs[destinations[event.key]];
    showRoom(target);
    target.focus();
  });
});
function effort(format, surface, additions = []) {
  const personHours = 1 + format.hoursPerM2 * surface;
  const people = Math.ceil(personHours / 7);
  const team = new Intl.PluralRules('ru-RU').select(people);
  const teamNames = { one: 'специалист', few: 'специалиста', many: 'специалистов' };
  const extraHours = additions.reduce((sum, item) => sum + item.hours, 0);
  const hours = Math.max(1, Math.floor(personHours / people)) + extraHours;
  return { duration: '≈ ' + hours.toLocaleString('ru-RU') + '–' + (hours + 1).toLocaleString('ru-RU') + ' ч', team: people + ' ' + teamNames[team] };
}

function currentEstimate() {
  const values = new FormData(calculator);
  const formatKey = values.get('format');
  const format = formats[formatKey];
  const surface = Number(area.value);
  const additions = values.getAll('extra').map(key => extras[key]);
  const extraTotal = additions.reduce((sum, item) => sum + item.price, 0);
  return { formatKey, format, surface, additions, extraTotal, total: surface * format.rate + extraTotal };
}

let displayedFormat;
function updateReceipt() {
  const { formatKey, format, surface, additions, extraTotal, total } = currentEstimate();
  document.querySelector('#area-value').textContent = surface + ' м²';
  area.setAttribute('aria-valuetext', surface + ' квадратных метров');
  document.querySelector('#price').textContent = money(total);
  document.querySelector('#summary-format').textContent = format.name;
  document.querySelector('#summary-area').textContent = surface + ' м²';
  document.querySelector('#summary-base').textContent = money(surface * format.rate);
  document.querySelector('#summary-extra').textContent = money(extraTotal);
  const job = effort(format, surface, additions);
  document.querySelector('#summary-duration').textContent = job.duration;
  document.querySelector('#summary-team').textContent = job.team;
  document.querySelector('#summary-items').innerHTML = additions.map(item => `<p><span>${item.name}</span><b>${money(item.price)}</b></p>`).join('');
  for (const [key, plan] of Object.entries(formats)) {
    document.querySelector('[data-plan-price="' + key + '"]').textContent = money(surface * plan.rate);
    const job = effort(plan, surface);
    document.querySelector('[data-duration="' + key + '"]').textContent = job.duration;
    document.querySelector('[data-team="' + key + '"]').textContent = job.team;
  }
  if (displayedFormat !== formatKey) {
    for (const [key, room] of Object.entries(rooms)) {
      const panel = document.querySelector('#panel-' + key);
      panel.querySelector('.included-format').textContent = format.name;
      panel.querySelector('.included-list').innerHTML = room.tasks[formatKey].map(task => '<li>' + task + '</li>').join('');
    }
    displayedFormat = formatKey;
  }
}
const storageKey = 'forma-chistoty-estimate-v1';
function saveSelection() {
  const values = new FormData(calculator);
  const state = { format: values.get('format'), area: area.value, extras: values.getAll('extra'), room: tabs.find(tab => tab.getAttribute('aria-selected') === 'true').dataset.room, date: visitDate.value, time: document.querySelector('#visit-time').value };
  try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch {}
}
function restoreSelection() {
  let state = {};
  try { state = JSON.parse(localStorage.getItem(storageKey)) || {}; } catch {}
  const params = new URLSearchParams(location.search);
  const selectedFormat = params.get('format') || state.format;
  if (Object.hasOwn(formats, selectedFormat)) calculator.elements.format.value = selectedFormat;
  const size = Number(params.get('area') || state.area);
  if (Number.isInteger(size) && size >= 20 && size <= 200) area.value = String(size);
  const additions = params.has('extras') ? params.get('extras').split(',') : state.extras;
  if (Array.isArray(additions)) calculator.querySelectorAll('input[name=extra]').forEach(input => { input.checked = additions.includes(input.value); });
  showRoom(tabs.find(tab => tab.dataset.room === state.room) || tabs[0], false);
  if (typeof state.date === 'string' && state.date >= todayLocal()) visitDate.value = state.date;
  const time = document.querySelector('#visit-time');
  if ([...time.options].some(option => option.value === state.time)) time.value = state.time;
  if (params.has('format') || params.has('area') || params.has('extras')) {
    saveSelection();
    try { history.replaceState(history.state, '', location.pathname + location.hash); } catch {}
  }
}
restoreSelection();
calculator.addEventListener('input', () => { updateReceipt(); saveSelection(); });
calculator.addEventListener('submit', event => event.preventDefault());
window.addEventListener('pageshow', event => {
  if (event.persisted) restoreSelection();
  updateReceipt();
});
updateReceipt();

function estimateLines() {
  const { format, surface, additions } = currentEstimate();
  const job = effort(format, surface, additions);
  const lines = [
    ['Формат уборки', format.name],
    ['По времени', job.duration],
    ['Команда', job.team],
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
schedule.addEventListener('input', () => { clearBooking(); saveSelection(); });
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
  lines.push('', 'Работы по комнатам');
  const { formatKey } = currentEstimate();
  for (const room of Object.values(rooms)) {
    lines.push('', room.name, ...room.tasks[formatKey].map(task => '• ' + task));
  }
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

