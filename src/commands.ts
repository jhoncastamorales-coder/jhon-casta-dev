export const commands = {
  whoami: 'Perfil y stack principal',
  stack: 'Stack completo',
  experiencia: 'Experiencia y enfoque técnico',
  github: 'Enlace a mi perfil',
  help: 'Mostrar esta ayuda',
  clear: 'Limpiar pantalla e historial',
};

export type Command = keyof typeof commands;
const aliases = new Map<string, Command>([
  ['ls ./stack', 'stack'], ['ls', 'help'], ['cat experiencia.md', 'experiencia'],
  ['perfil', 'whoami'], ['ayuda', 'help'], ['inicio', 'whoami'], ['ls ./stack/principal', 'whoami']
]);

export function parseCommand(raw: string): Command | undefined {
  if (raw.length > 100) return;
  const value = raw.normalize('NFKC').trim().toLowerCase().replace(/^\.\//, '').replace(/\s+/gu, ' ') || 'help';
  return Object.hasOwn(commands, value) ? value as Command : aliases.get(value);
}
