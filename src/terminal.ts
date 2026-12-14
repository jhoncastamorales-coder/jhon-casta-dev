const form = document.querySelector('form')!;
const input = document.querySelector<HTMLInputElement>('#command')!;
const output = document.querySelector('#output')!;
const error = document.querySelector('#error')!;
const expand = document.querySelector('#expand')!;
const buttons = document.querySelectorAll<HTMLButtonElement>('[data-cmd]');
const commands = [...new Set(Array.from(buttons, button => button.dataset.cmd!))];
const aliases = new Map([
  ['ls ./stack', 'stack'], ['ls', 'help'], ['cat experiencia.md', 'experiencia'],
  ['perfil', 'whoami'], ['ayuda', 'help'], ['inicio', 'whoami'], ['ls ./stack/principal', 'whoami']
]);
const commandHistory: string[] = [];
let cursor = 0;
let draft = '';

function render(cmd: string) {
  output.querySelectorAll('section').forEach(section => {
    section.hidden = section.id !== (cmd === 'whoami' ? 'perfil' : cmd);
  });
  buttons.forEach(button => {
    if (button.closest('nav')) button.setAttribute('aria-pressed', String(button.dataset.cmd === cmd));
  });
}

function run(raw: string) {
  const value = raw.trim().toLowerCase().replace(/^\.\//, '').replace(/\s+/g, ' ') || 'help';
  const cmd = aliases.get(value) ?? value;
  commandHistory.push(value);
  cursor = commandHistory.length;
  draft = input.value = '';
  if (!commands.includes(cmd)) {
    error.textContent = 'Comando desconocido. Escribe help para ver las opciones.';
    input.focus();
    return;
  }
  error.textContent = '';
  render(cmd);
  if (matchMedia('(pointer: fine)').matches) input.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

form.onsubmit = event => {
  event.preventDefault();
  run(input.value);
};
buttons.forEach(button => button.onclick = () => run(button.dataset.cmd!));
input.onkeydown = event => {
  if (event.key === 'Tab' && !event.shiftKey && input.value) {
    const matches = commands.filter(cmd => cmd.startsWith(input.value.toLowerCase()));
    if (matches.length === 1 && matches[0] !== input.value) {
      event.preventDefault();
      input.value = matches[0];
    }
  }
  if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
    event.preventDefault();
    if (cursor === commandHistory.length) draft = input.value;
    cursor = Math.max(0, Math.min(commandHistory.length, cursor + (event.key === 'ArrowUp' ? -1 : 1)));
    input.value = commandHistory[cursor] ?? draft;
  }
};
expand.addEventListener('click', () => {
  const wide = document.body.classList.toggle('wide');
  expand.setAttribute('aria-pressed', String(wide));
  const label = wide ? 'Restaurar tamaño' : 'Ampliar terminal';
  expand.setAttribute('aria-label', label);
  expand.setAttribute('title', label);
});
form.hidden = document.querySelector('nav')!.hidden = false;
render('whoami');
