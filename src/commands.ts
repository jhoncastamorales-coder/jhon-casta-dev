export const commands = {
  whoami: 'Perfil y stack principal',
  stack: 'Stack completo',
  projects: 'Proyectos y código',
  experiencia: 'Experiencia y enfoque técnico',
  contact: 'Contacto y perfiles públicos',
  neofetch: 'Ficha del desarrollador',
  vitals: 'Rendimiento de esta visita',
  history: 'Historial de esta sesión',
  github: 'Enlace a mi perfil',
  help: 'Mostrar esta ayuda',
  clear: 'Limpiar solo la pantalla',
};

export type Command = keyof typeof commands;
const aliases = new Map<string, Command>([
  ['proyectos', 'projects'], ['contacto', 'contact'], ['ls ./projects', 'projects'],
  ['ls ./stack', 'stack'], ['ls', 'help'], ['cat experiencia.md', 'experiencia'],
  ['perfil', 'whoami'], ['ayuda', 'help'], ['inicio', 'whoami'], ['ls ./stack/principal', 'whoami']
]);

function normalize(raw: string) {
  return raw.normalize('NFKC').trim().toLowerCase().replace(/^\.\//, '').replace(/\s+/gu, ' ');
}

const completions = [...Object.keys(commands), ...aliases.keys()];

export function suggestCommands(raw: string): string[] {
  const prefix = normalize(raw);
  if (!prefix || Object.hasOwn(commands, prefix) || aliases.has(prefix)) return [];
  const results = new Map<Command, string>();
  for (const name of completions) {
    if (!name.startsWith(prefix)) continue;
    const cmd = parseCommand(name);
    if (cmd && !results.has(cmd)) results.set(cmd, name);
  }
  return [...results.values()];
}

export function parseCommand(raw: string): Command | undefined {
  if (raw.length > 100) return;
  const value = normalize(raw) || 'help';
  return Object.hasOwn(commands, value) ? value as Command : aliases.get(value);
}
