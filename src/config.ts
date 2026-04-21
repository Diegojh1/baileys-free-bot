import 'dotenv/config';

type AiProvider = 'none' | 'openai' | 'anthropic' | 'gemini';

function parseAllowed(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export const config = {
  authDir: process.env.AUTH_DIR || './auth',
  commandPrefix: process.env.COMMAND_PREFIX || '!',
  logLevel: (process.env.LOG_LEVEL || 'info') as
    | 'fatal'
    | 'error'
    | 'warn'
    | 'info'
    | 'debug'
    | 'trace',
  allowedNumbers: parseAllowed(process.env.ALLOWED_NUMBERS),
  ai: {
    provider: (process.env.AI_PROVIDER || 'none') as AiProvider,
    openai: {
      apiKey: process.env.OPENAI_API_KEY || '',
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
    },
    anthropic: {
      apiKey: process.env.ANTHROPIC_API_KEY || '',
      model: process.env.ANTHROPIC_MODEL || 'claude-haiku-4-5-20251001',
    },
    gemini: {
      apiKey: process.env.GEMINI_API_KEY || '',
      model: process.env.GEMINI_MODEL || 'gemini-2.0-flash',
    },
  },
} as const;
