const portrait = document.querySelector('figure img');
function fallback() {
  if (portrait instanceof HTMLImageElement) portrait.hidden = true;
  document.getElementById('initials')?.removeAttribute('hidden');
}
if (portrait instanceof HTMLImageElement) {
  portrait.addEventListener('error', fallback, { once: true });
  if (portrait.complete && !portrait.naturalWidth) fallback();
}

function recover() {
  document.getElementById('recovery')?.removeAttribute('hidden');
  if (!document.querySelector('#output section:not([hidden])')) {
    document.getElementById('perfil')?.removeAttribute('hidden');
  }
}
window.addEventListener('error', event => {
  if (event.filename?.startsWith(location.origin + '/')) recover();
});
window.addEventListener('unhandledrejection', recover);
