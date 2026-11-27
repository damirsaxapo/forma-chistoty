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
