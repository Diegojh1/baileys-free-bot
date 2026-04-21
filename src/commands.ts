import { ask } from './ai.js';
import { config } from './config.js';

export interface CommandContext {
  from: string;
  body: string;
  args: string[];
}

export type CommandHandler = (ctx: CommandContext) => Promise<string>;

/**
 * Registro de comandos del bot. Añade los tuyos aquí siguiendo el patrón:
 *
 *   commands.set('miComando', async (ctx) => 'respuesta')
 */
export const commands = new Map<string, CommandHandler>();

commands.set('ping', async () => 'pong');

commands.set('help', async () => {
  const list = [...commands.keys()]
    .sort()
    .map((c) => `• ${config.commandPrefix}${c}`)
    .join('\n');
  return `Comandos disponibles:\n${list}`;
});

commands.set('ai', async ({ args }) => {
  if (args.length === 0) {
    return `Uso: ${config.commandPrefix}ai <tu pregunta>`;
  }
  return ask(args.join(' '));
});

commands.set('echo', async ({ args }) => args.join(' '));

/**
 * Intenta parsear un mensaje como comando. Retorna null si no lo es.
 */
export function parseCommand(
  body: string,
): { name: string; args: string[] } | null {
  if (!body.startsWith(config.commandPrefix)) return null;
  const trimmed = body.slice(config.commandPrefix.length).trim();
  if (!trimmed) return null;
  const [name, ...args] = trimmed.split(/\s+/);
  return { name: name.toLowerCase(), args };
}
