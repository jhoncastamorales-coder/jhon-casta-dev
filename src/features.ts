import { onCLS, onINP, onLCP, type Metric } from 'web-vitals';

const notice = document.querySelector<HTMLElement>('#notice')!;
const manual = document.querySelector<HTMLAnchorElement>('#manual-copy')!;
const options = document.querySelector<HTMLElement>('#options')!;
const tools = document.querySelector<HTMLButtonElement>('#tools')!;
const expand = document.querySelector<HTMLButtonElement>('#expand')!;
const motion = document.querySelector<HTMLButtonElement>('#motion')!;
const install = document.querySelector<HTMLButtonElement>('#install')!;
const nativePopover = typeof options.showPopover === 'function';
function closeOptions() {
  if (nativePopover) options.hidePopover();
  else {
    options.hidden = true;
    tools.setAttribute('aria-expanded','false');
  }
}
function say(message: string) {
  manual.hidden = true;
  notice.textContent = message;
}
if (!nativePopover) {
  closeOptions();
  tools.onclick = () => {
    options.hidden = !options.hidden;
    tools.setAttribute('aria-expanded',String(!options.hidden));
  };
  document.addEventListener('click', e => {
    if (!tools.contains(e.target as Node)) closeOptions();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !options.hidden) {
      closeOptions();
      tools.focus();
    }
  });
}
document.querySelectorAll<HTMLButtonElement>('[data-dialog]').forEach(button => {
  const modal = document.getElementById(button.dataset.dialog!) as HTMLDialogElement;
  if (!modal?.showModal) return;
  button.hidden = false;
  button.onclick = () => modal.showModal();
});
const publicLink = () => location.origin + location.pathname + location.hash;
async function copy(text: string, message: string) {
  const route = location.href;
  try {
    await navigator.clipboard.writeText(text);
    if (location.href === route) say(message);
  } catch {
    if (location.href !== route) return;
    say('Selecciona este enlace para copiarlo.');
    manual.href = manual.textContent = text;
    manual.hidden = false;
    manual.focus();
  }
}
document.querySelectorAll<HTMLButtonElement>('[data-copy],[data-share]').forEach(button => {
  button.hidden = false;
  button.onclick = async () => {
    closeOptions();
    const url = button.dataset.copy || publicLink();
    if (button.hasAttribute('data-share') && navigator.share) {
      try {
        await navigator.share({title:document.title,url});
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
      }
    }
    const message = button.dataset.copy ? 'Enlace de GitHub copiado.'
      : location.hash === '#contact' ? 'Enlace de Contacto copiado.' : 'Enlace de la sección copiado.';
    await copy(url, message);
  };
});

function syncSize(wide: boolean) {
  document.body.classList.toggle('wide',wide);
  expand.setAttribute('aria-pressed',String(wide));
  expand.title = wide ? 'Restaurar tamaño' : 'Pantalla completa';
  expand.setAttribute('aria-label',expand.title);
}
document.addEventListener('fullscreenchange', () => syncSize(!!document.fullscreenElement));
expand.onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (document.body.classList.contains('wide')) syncSize(false);
    else if (document.fullscreenEnabled) await document.documentElement.requestFullscreen();
    else syncSize(true);
  } catch { syncSize(!!document.fullscreenElement || !document.body.classList.contains('wide')); }
};

motion.onclick = () => {
  const paused = document.body.classList.toggle('paused');
  motion.setAttribute('aria-pressed',String(paused));
  motion.textContent = paused ? 'Reanudar animaciones' : 'Pausar animaciones';
};
const visibility = () => document.body.classList.toggle('inactive',document.hidden);
document.addEventListener('visibilitychange',visibility);
visibility();
document.querySelector('.toolbar')?.removeAttribute('hidden');

function report(metric: Metric) {
  const field = document.getElementById('metric-' + metric.name);
  if (field) field.textContent = metric.name === 'CLS'
    ? metric.value.toFixed(3) : Math.round(metric.value) + ' ms';
}
onLCP(report,{reportAllChanges:true});
onINP(report,{reportAllChanges:true});
onCLS(report,{reportAllChanges:true});

let promptInstall: (() => Promise<unknown>) | undefined;
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  promptInstall = () => (event as Event & {prompt():Promise<unknown>}).prompt();
});
install.hidden = matchMedia('(display-mode: standalone)').matches;
install.onclick = async () => {
  closeOptions();
  const prompt = promptInstall;
  promptInstall = undefined;
  if (prompt) {
    try { await prompt(); return; } catch { /* Mostrar las opciones del navegador. */ }
  }
  say('En el menú de tu navegador busca “Instalar aplicación” o “Compartir → Añadir a pantalla de inicio”, si está disponible.');
};
window.addEventListener('appinstalled', () => { install.hidden = true; say('Aplicación instalada.'); });
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {
    install.hidden = true;
  });
}
