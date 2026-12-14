import { commands, parseCommand, type Command } from './commands';

function mountTerminal() {
  const form = document.querySelector('form');
  const input = document.querySelector<HTMLInputElement>('#command');
  const output = document.querySelector('#output');
  const error = document.querySelector('#error');
  const expand = document.querySelector<HTMLButtonElement>('#expand');
  const nav = document.querySelector('nav');
  if (!form || !input || !output || !error || !expand || !nav) return;

  const buttons = document.querySelectorAll<HTMLButtonElement>('[data-cmd]');
  const history: Command[] = [];
  let cursor = 0;
  const render = (cmd: Command) => {
    const target = cmd === 'whoami' ? 'perfil' : cmd;
    output.querySelectorAll('section').forEach(section => {
      section.hidden = section.id !== target;
    });
    nav.querySelectorAll('button').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.cmd === cmd));
    });
  };

  const run = (raw: string) => {
    const cmd = parseCommand(raw);
    input.value = '';
    cursor = history.length;
    if (!cmd) {
      error.textContent = 'Comando desconocido. Escribe help para ver las opciones.';
      input.focus();
      return;
    }
    if (cmd === 'clear') history.length = 0;
    else if (history.at(-1) !== cmd) {
      history.push(cmd);
      if (history.length > 50) history.shift();
    }
    cursor = history.length;
    error.textContent = cmd === 'clear' ? 'Historial borrado.' : '';
    render(cmd);
    if (matchMedia('(pointer: fine)').matches) input.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  };

  form.onsubmit = event => {
    event.preventDefault();
    run(input.value);
  };
  buttons.forEach(button => button.onclick = () => run(button.dataset.cmd ?? ''));
  input.onkeydown = event => {
    if (event.isComposing) return;
    if (event.key === 'Enter' && event.repeat) event.preventDefault();
    if (event.key === 'Tab' && !event.shiftKey && input.value) {
      const matches = Object.keys(commands).filter(cmd => cmd.startsWith(input.value.toLowerCase()));
      if (matches.length === 1 && matches[0] !== input.value) {
        event.preventDefault();
        input.value = matches[0];
      }
    }
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      cursor = Math.max(0, Math.min(history.length, cursor + (event.key === 'ArrowUp' ? -1 : 1)));
      input.value = history[cursor] ?? '';
    }
    if (event.key === 'Escape') run('whoami');
  };
  expand.onclick = () => {
    const wide = document.body.classList.toggle('wide');
    expand.setAttribute('aria-pressed', String(wide));
    const label = wide ? 'Restaurar tamaño' : 'Ampliar terminal';
    expand.setAttribute('aria-label', label);
    expand.title = label;
  };
  render('whoami');
  form.hidden = nav.hidden = expand.hidden = false;
}

mountTerminal();
