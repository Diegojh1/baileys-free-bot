import { config } from './config.js';

/**
 * Capa única de IA. Escoge el proveedor según AI_PROVIDER.
 *
 * Cada proveedor se invoca vía `fetch` directo para evitar arrastrar
 * sus SDKs oficiales como dependencia. Si prefieres usar el SDK oficial
 * de un proveedor, reemplaza la función correspondiente.
 */
export async function ask(prompt: string): Promise<string> {
  switch (config.ai.provider) {
    case 'openai':
      return askOpenAI(prompt);
    case 'anthropic':
      return askAnthropic(prompt);
    case 'gemini':
      return askGemini(prompt);
    case 'none':
    default:
      return (
        'El comando !ai está desactivado. Configura AI_PROVIDER en tu .env ' +
        '(openai, anthropic o gemini) y añade la API key correspondiente.'
      );
  }
}

async function askOpenAI(prompt: string): Promise<string> {
  if (!config.ai.openai.apiKey) {
    return 'Falta OPENAI_API_KEY en .env.';
  }
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.ai.openai.apiKey}`,
    },
    body: JSON.stringify({
      model: config.ai.openai.model,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
    }),
  });
  if (!res.ok) return `OpenAI error ${res.status}: ${await res.text()}`;
  const data = (await res.json()) as {
    choices: { message: { content: string } }[];
  };
  return data.choices[0]?.message?.content ?? '(sin respuesta)';
}

async function askAnthropic(prompt: string): Promise<string> {
  if (!config.ai.anthropic.apiKey) {
    return 'Falta ANTHROPIC_API_KEY en .env.';
  }
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': config.ai.anthropic.apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: config.ai.anthropic.model,
      max_tokens: 1024,
      messages: [{ role: 'user', content: prompt }],
    }),
  });
  if (!res.ok) return `Anthropic error ${res.status}: ${await res.text()}`;
  const data = (await res.json()) as {
    content: { type: string; text: string }[];
  };
  return data.content.find((c) => c.type === 'text')?.text ?? '(sin respuesta)';
}

async function askGemini(prompt: string): Promise<string> {
  if (!config.ai.gemini.apiKey) {
    return 'Falta GEMINI_API_KEY en .env.';
  }
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${config.ai.gemini.model}:generateContent?key=${config.ai.gemini.apiKey}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
    }),
  });
  if (!res.ok) return `Gemini error ${res.status}: ${await res.text()}`;
  const data = (await res.json()) as {
    candidates?: { content: { parts: { text: string }[] } }[];
  };
  return data.candidates?.[0]?.content?.parts?.[0]?.text ?? '(sin respuesta)';
}
