type Clarity = ((...args: unknown[]) => void) & { q?: unknown[][] };
const client = window as Window & { clarity?: Clarity };
const storageKey = 'portfolio.analytics.v1';
const production = import.meta.env.PROD && location.origin === 'https://jhon-casta-dev.jhoncastamorales.workers.dev';
const choices = document.querySelector<HTMLElement>('#choices');
const status = document.querySelector('#analytics-status');

function readChoice() {
  try { return localStorage.getItem(storageKey); } catch { return null; }
}

function consent(granted: boolean) {
  client.clarity?.('consentv2', {
    ad_Storage: 'denied',
    analytics_Storage: granted ? 'granted' : 'denied',
  });
}

function start() {
  if (!production || document.getElementById('clarity-tag')) return;
  const queue: unknown[][] = [];
  client.clarity ??= Object.assign((...args: unknown[]) => { queue.push(args); }, { q: queue });
  consent(true);
  const tag = document.createElement('script');
  tag.id = 'clarity-tag';
  tag.async = true;
  tag.src = 'https://www.clarity.ms/tag/zt4izudtgx';
  tag.onerror = () => {
    if (status) status.textContent = 'Clarity no está disponible. Puedes seguir usando el portafolio.';
  };
  document.head.append(tag);
}

function stop() {
  try {
    if (document.getElementById('clarity-tag')) consent(false);
  } finally {
    for (const key of ['_clck', '_clsk']) {
      document.cookie = key + '=; Max-Age=0; Path=/; Secure; SameSite=Lax';
    }
    if (document.getElementById('clarity-tag')) location.reload();
  }
}

if (production && choices && status) {
  const apply = (enabled: boolean) => {
    status.textContent = enabled ? 'Analítica aceptada.' : 'Analítica desactivada.';
    choices.querySelectorAll('button').forEach(button =>
      button.setAttribute('aria-pressed', String(button.dataset.choice === (enabled ? 'yes' : 'no'))));
    if (enabled) start();
    else stop();
  };
  choices.hidden = false;
  choices.querySelectorAll('button').forEach(button => {
    button.onclick = () => {
      const choice = button.dataset.choice === 'yes' ? 'yes' : 'no';
      try { localStorage.setItem(storageKey, choice); }
      catch {
        status.textContent = 'No se pudo guardar la preferencia. La analítica permanece desactivada.';
        stop();
        return;
      }
      apply(choice === 'yes');
    };
  });
  window.addEventListener('storage', event => {
    if (!event.key || event.key === storageKey) apply(readChoice() === 'yes');
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) apply(readChoice() === 'yes');
  });
  if (readChoice()) apply(readChoice() === 'yes');
}

function openPreferences() {
  const panel = document.querySelector<HTMLDetailsElement>('#privacy');
  if (panel && location.hash === '#privacy') {
    panel.open = true;
    panel.scrollIntoView();
  }
}
openPreferences();
window.addEventListener('hashchange', openPreferences);
