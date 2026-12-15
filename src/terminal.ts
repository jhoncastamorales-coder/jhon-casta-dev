import { commands, parseCommand, suggestCommands, type Command } from './commands';

function mountTerminal() {
  const form = document.querySelector('form');
  const input = document.querySelector<HTMLInputElement>('#command');
  const error = document.querySelector('#error');
  const output = document.querySelector<HTMLElement>('#output');
  const nav = document.querySelector('nav');
  const palette = document.querySelector<HTMLDialogElement>('#palette');
  const filter = document.querySelector<HTMLInputElement>('#filter');
  const suggestions = document.querySelector<HTMLElement>('#suggestions');
  const hint = document.querySelector('#hint');
  const historyList = document.querySelector('#history-list');
  const historyEmpty = document.querySelector<HTMLElement>('#history-empty');
  if (!form || !input || !error || !output || !nav || !palette || !filter || !suggestions || !hint || !historyList || !historyEmpty) return;
  const editor = input.parentElement!;
  const nativeBlock = CSS.supports('caret-shape', 'block');

  const history: Command[] = [];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const erase = document.querySelector<HTMLDetailsElement>('#erase-history')!;
  const errorHelp = document.querySelector<HTMLButtonElement>('#error-help')!;
  const githubLink = document.querySelector<HTMLAnchorElement>('.github-button')!;
  const entries = Array.from(palette.querySelectorAll<HTMLButtonElement>('[data-cmd]'));
  const options = document.getElementById('options');
  const motion = () => !reduced.matches && !document.body.classList.contains('paused');
  let cursor = 0;
  let current: Command | undefined;
  let transition: ViewTransition | undefined;
  let matches: string[] = [];

  const syncCaret = () => {
    if (nativeBlock) return;
    const end = input.value.length;
    const atEnd = !input.scrollLeft && input.selectionStart === end && input.selectionEnd === end;
    const cellWidth = Number.parseFloat(getComputedStyle(input).fontSize) * .65;
    const fits = (end + 1) * cellWidth < input.clientWidth;
    const showBlock = atEnd && fits && /^[\x20-\x7e]*$/.test(input.value);
    editor.classList.toggle('block-caret', showBlock);
    if (showBlock) editor.style.setProperty('--caret-offset', end + 'ch');
  };
  const showMatches = () => {
    syncCaret();
    errorHelp.hidden = true;
    error.textContent = '';
    matches = suggestCommands(input.value);
    suggestions.replaceChildren(...matches.map(cmd => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = cmd;
      button.dataset.cmd = cmd;
      return button;
    }));
    suggestions.hidden = !matches.length;
    hint.textContent = matches.length ? 'Sugerencias: ' + matches.join(', ') + (matches.length === 1 ? '. Tab para completar.' : '') : '';
  };
  const reset = () => {
    input.value = '';
    cursor = history.length;
    error.textContent = '';
    showMatches();
  };
  const resetScroll = () => {
    output.scrollTop = 0;
    output.parentElement!.scrollTop = 0;
  };
  const focusResult = () => {
    const heading = output.querySelector<HTMLElement>('section:not([hidden]) :is(h1,h2)') ?? output;
    heading.tabIndex = -1;
    heading.focus({preventScroll:true});
    resetScroll();
  };
  const render = (cmd: Command, animate: boolean, focus = false, typed = false) => {
    const target = cmd === 'whoami' ? 'perfil' : cmd;
    const update = () => {
      document.getElementById('notice')?.replaceChildren();
      document.getElementById('manual-copy')?.setAttribute('hidden','');
      githubLink.classList.toggle('duplicate', cmd === 'contact' || cmd === 'github');
      erase.open = false;
      output.querySelectorAll('section').forEach(section => {
        section.hidden = section.id !== target;
      });
      nav.querySelectorAll('button').forEach(button =>
        button.setAttribute('aria-pressed', String(button.dataset.cmd === cmd)));
      const visible = output.querySelector<HTMLElement>('section:not([hidden])');
      if (cmd === 'history') {
        erase.hidden = !history.length;
        historyEmpty.hidden = history.length > 0;
        historyList.replaceChildren(...history.toReversed().map(name => {
          const item = document.createElement('li');
          const button = document.createElement('button');
          button.type = 'button';
          button.dataset.cmd = name;
          button.textContent = name;
          item.append(button);
          return item;
        }));
      }
      if (visible && !visible.querySelector('.line')) {
        const line = document.createElement('div');
        line.className = 'line';
        line.textContent = 'jhon@portfolio:~$ ' + cmd;
        visible.prepend(line);
      }
      if (visible && animate && motion()) {
        visible.querySelector('.line')?.animate(
          [{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0)'}],
          {duration: 280, easing:'steps(28, end)'});
      }
      if (focus) {
        if (!visible || (typed && matchMedia('(pointer: fine)').matches)) input.focus({preventScroll:true});
        else focusResult();
        hint.textContent = commands[cmd] + (visible && typed ? '. Alt + flecha abajo para ir al resultado.' : '');
      }
      resetScroll();
    };
    transition?.skipTransition();
    const changed = current !== cmd;
    current = cmd;
    if (animate && changed && cmd !== 'clear' && motion() && document.startViewTransition) {
      transition = document.startViewTransition(() => { if (current === cmd) update(); });
      // Un segundo comando puede cancelar la animación antes de que esté lista.
      void transition.ready.catch(() => {});
    } else update();
  };

  document.getElementById('confirm-erase')?.addEventListener('click', () => {
    history.length = 0;
    reset();
    render('history', false, true);
    error.textContent = 'Historial borrado.';
  });
  const run = (raw: string, typed = false) => {
    const cmd = parseCommand(raw);
    if (!cmd) {
      error.textContent = 'Comando desconocido. Corrige el texto o consulta la ayuda.';
      errorHelp.hidden = false;
      input.focus();
      input.select();
      return;
    }
    reset();
    if (cmd !== 'clear' && cmd !== 'history' && history.at(-1) !== cmd) {
      history.push(cmd);
      if (history.length > 50) history.shift();
    }
    cursor = history.length;
    const hash = cmd === 'whoami' || cmd === 'clear' ? '' : '#' + cmd;
    if (location.hash !== hash || window.history.state?.cmd !== cmd) {
      window.history.pushState({cmd}, '', location.pathname + location.search + hash);
    }
    render(cmd, true, true, typed);
  };

  const readRoute = (focus: boolean) => {
    const hash = location.hash.slice(1);
    if (hash === 'privacy') return;
    const cmd = hash ? parseCommand(hash) : window.history.state?.cmd === 'clear' ? 'clear' : 'whoami';
    reset();
    render(cmd === 'clear' && hash ? 'whoami' : cmd ?? 'whoami', false, focus);
  };
  const search = () => {
    const term = filter.value.trim().toLowerCase();
    entries.forEach(button => {
      button.hidden = !button.textContent?.toLowerCase().includes(term);
    });
    document.getElementById('empty')!.hidden = entries.some(button => !button.hidden);
  };
  const launch = () => {
    filter.value = '';
    search();
    palette.showModal();
    filter.focus();
  };
  filter.oninput = search;
  palette.onkeydown = event => {
    const buttons = entries.filter(button => !button.hidden);
    if (event.key === 'Enter' && event.target === filter) {
      event.preventDefault();
      buttons[0]?.click();
    }
    if (!buttons.length || !['ArrowUp','ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
    const next = event.key === 'ArrowDown' ? index + 1 : (index < 0 ? -1 : index - 1);
    buttons[(next + buttons.length) % buttons.length].focus();
  };
  document.getElementById('launcher')?.addEventListener('click', launch);
  document.addEventListener('click', event => {
    const button = (event.target as Element).closest<HTMLButtonElement>('button');
    if (!button) return;
    if (button.hasAttribute('data-close')) button.closest('dialog')?.close();
    if (button.dataset.cmd) {
      if (palette.open) palette.close();
      if (options?.hidePopover) options.hidePopover();
      run(button.dataset.cmd);
    }
  });
  form.onsubmit = event => { event.preventDefault(); run(input.value, true); };
  input.oninput = showMatches;
  for (const event of ['focus', 'keyup', 'click', 'select', 'scroll']) {
    input.addEventListener(event, syncCaret);
  }
  document.addEventListener('keydown', event => {
    if (event.isComposing || document.querySelector('dialog[open]')) return;
    if (event.ctrlKey && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      if (!event.repeat) launch();
    }
  });
  input.onkeydown = event => {
    if (event.isComposing) return;
    const key = event.key.toLowerCase();
    if (event.altKey && event.key === 'ArrowDown') {
      event.preventDefault();
      if (current && current !== 'clear') focusResult();
      return;
    }
    if (event.ctrlKey && key === 'l') {
      event.preventDefault();
      if (!event.repeat) run('clear');
    }
    if (event.ctrlKey && key === 'c' && input.selectionStart === input.selectionEnd) {
      event.preventDefault();
      reset();
      error.textContent = 'Entrada cancelada.';
    }
    if (event.key === 'Enter' && event.repeat) event.preventDefault();
    if (event.key === 'Tab' && !event.shiftKey && matches.length === 1) {
      event.preventDefault();
      input.value = matches[0];
      showMatches();
    }
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      cursor = Math.max(0, Math.min(history.length, cursor + (event.key === 'ArrowUp' ? -1 : 1)));
      input.value = history[cursor] ?? '';
      showMatches();
    }
    if (event.key === 'Escape') run('whoami');
  };
  window.addEventListener('hashchange', () => readRoute(true));
  window.addEventListener('popstate', () => readRoute(true));
  render('whoami', false);
  if (location.hash && location.hash !== '#privacy') readRoute(false);
  form.hidden = nav.hidden = false;
}

mountTerminal();
