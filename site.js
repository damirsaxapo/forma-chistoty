if (document.body.dataset.page === 'index') {
  const destinations = { '#estimate': 'calculator.html#estimate', '#services': 'services.html', '#rooms': 'calculator.html#rooms', '#calculator': 'calculator.html', '#area': 'calculator.html#area' };
  function followOldLink() {
    const next = destinations[location.hash];
    if (next) location.replace(next);
  }
  followOldLink();
  window.addEventListener('hashchange', followOldLink);
}

const menuToggle = document.getElementById('menu-toggle');
const siteNav = document.getElementById('site-nav');
function setMenu(open) {
  menuToggle.setAttribute('aria-expanded', String(open));
  siteNav.classList.toggle('is-open', open);
}
menuToggle.addEventListener('click', () => setMenu(menuToggle.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('click', event => {
  if (!menuToggle.contains(event.target) && !siteNav.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menuToggle.focus();
  }
});
document.querySelector('.header').addEventListener('focusout', event => {
  if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setMenu(false);
});
matchMedia('(min-width: 821px)').addEventListener('change', () => setMenu(false));
window.addEventListener('pageshow', () => setMenu(false));

const gallery = document.getElementById('gallery-dialog');
if (gallery) {
  const image = document.getElementById('gallery-image');
  const caption = document.getElementById('gallery-caption');
  for (const button of document.querySelectorAll('[data-gallery]')) {
    button.addEventListener('click', () => {
      image.src = button.querySelector('img').src;
      image.alt = button.querySelector('img').alt;
      caption.textContent = button.dataset.caption;
      gallery.showModal();
    });
  }
  document.getElementById('close-gallery').addEventListener('click', () => gallery.close());
  gallery.addEventListener('click', event => {
    if (event.target !== gallery) return;
    const bounds = gallery.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) gallery.close();
  });
}
