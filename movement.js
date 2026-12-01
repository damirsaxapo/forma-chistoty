// Reading order stays intact when motion is disabled or the browser lacks observers.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (!('IntersectionObserver' in window)) return;
  const images = '.image-card .photo-frame,.editorial-photo,.case-preview,.service-index-row .photo-frame,.case-article .photo-frame,.gallery-photo,.specimen-crop';
  const headings = '.heading-row,.detail-work .task-rows article,.room-grid .receipt';
  const pending = new Set(document.querySelectorAll(images + ',' + headings));
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const element = entry.target;
      observer.unobserve(element);
      pending.delete(element);
      if (!reduced.matches) element.classList.add(element.matches(images) ? 'photo-reveal' : 'section-reveal');
    }
  }, { threshold: .12 });
  pending.forEach(element => observer.observe(element));

  const calculator = document.querySelector('#calculator');
  if (!calculator) return;
  const receipt = document.querySelector('.receipt');
  let release;
  calculator.addEventListener('change', () => {
    if (reduced.matches) return;
    receipt.classList.add('updated');
    clearTimeout(release);
    release = setTimeout(() => receipt.classList.remove('updated'), 280);
  });
  const editor = document.querySelector('.room-editor');
  const panels = [...editor.querySelectorAll('[data-room-panel]')];
  if (!panels.length) return;
  new MutationObserver(records => {
    if (reduced.matches) return;
    for (const { target } of records) target.querySelector('.care-photo').classList.toggle('tab-image-enter', !target.hidden);
  }).observe(editor, { subtree: true, attributes: true, attributeFilter: ['hidden'] });
})();
