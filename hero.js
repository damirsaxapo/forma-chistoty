const stage = document.querySelector('#inspection-stage');
const photograph = document.querySelector('#inspection-photo');
const note = document.querySelector('#inspection-note');
const views = [...document.querySelectorAll('[data-view]')];
const points = [...document.querySelectorAll('[data-point]')];
const materials = {
  all: { x: .5, y: .53, zoom: 1, title: 'Осмотр интерьера', text: 'Выберите материал на снимке.' },
  fabric: { x: .16, y: .59, zoom: 2.15, title: 'Мягкая обивка', text: 'Мягкая насадка проходит по ворсу. Швы очищаем отдельно.' },
  stone: { x: .484, y: .605, zoom: 2.65, title: 'Травертин', text: 'Нейтральное средство сохраняет рисунок пористого камня.' },
  wood: { x: .438, y: .16, zoom: 2.15, title: 'Дубовые панели', text: 'Собираем пыль вдоль реек и сразу убираем остатки влаги.' }
};
let activeMaterial = 'all';
function positionCamera(animate = false) {
  stage.classList.toggle('camera-motion', animate);
  const box = stage.getBoundingClientRect();
  const width = box.width;
  const height = box.height;
  if (!width || !height) return;
  const scale = Math.max(width / 1536, height / 1024);
  const subject = materials[activeMaterial];
  const w = 1536 * scale * subject.zoom;
  const h = 1024 * scale * subject.zoom;
  const clampOffset = (center, frame, image) => Math.min(0, Math.max(frame - image, frame / 2 - center * image));
  const x = clampOffset(subject.x, width, w);
  const y = clampOffset(subject.y, height, h);
  photograph.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) scale(' + scale * subject.zoom + ')';
  for (const point of points) {
    const target = materials[point.dataset.point];
    point.style.left = Math.max(22,Math.min(width - 22,x + w * target.x)) + 'px';
    point.style.top = Math.max(22,Math.min(height - 22,y + h * target.y)) + 'px';
  }
  stage.dataset.ready = 'true';
}
function selectMaterial(key, moveFocus = false, animate = true) {
  activeMaterial = key;
  stage.dataset.material = key;
  const choice = document.querySelector('[data-view="' + key + '"]');
  stage.setAttribute('aria-labelledby', choice.id);
  for (const tab of views) {
    tab.setAttribute('aria-selected', String(tab === choice));
    tab.tabIndex = tab === choice ? 0 : -1;
  }
  if (moveFocus) choice.focus({ preventScroll: true });
  for (const point of points) point.hidden = key !== 'all';
  const subject = materials[key];
  note.querySelector('strong').textContent = subject.title;
  note.querySelector('p').textContent = subject.text;
  positionCamera(animate);
}
stage.setAttribute('role','tabpanel');
views.forEach((tab, index) => {
  tab.addEventListener('click', () => selectMaterial(tab.dataset.view));
  tab.addEventListener('keydown', event => {
    const keys = { ArrowRight:(index + 1) % views.length, ArrowLeft:(index - 1 + views.length) % views.length, Home:0, End:views.length - 1 };
    if (!(event.key in keys)) return;
    event.preventDefault();
    selectMaterial(views[keys[event.key]].dataset.view, true);
  });
});
for (const point of points) point.addEventListener('click', () => selectMaterial(point.dataset.point, true));
document.querySelector('#inspector').addEventListener('keydown', event => {
  if (event.key === 'Escape' && activeMaterial !== 'all') selectMaterial('all', true);
});
new ResizeObserver(() => positionCamera()).observe(stage);
selectMaterial('all', false, false);
