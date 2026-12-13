import 'server-only';

/* Accès à l'IA (Claude, API Anthropic) — partagé par l'assistant de surveillance (admin) et l'assistant des vendeurs Pro.
   Activé par la variable d'environnement ANTHROPIC_API_KEY ; modèle réglable par MONITOR_AI_MODEL. */

export const aiEnabled = () => Boolean(process.env.ANTHROPIC_API_KEY);
const MODEL = () => process.env.MONITOR_AI_MODEL || 'claude-sonnet-5-5';

export async function askClaude(prompt: string, maxTokens = 3000, system?: string): Promise<string> {
  if (!aiEnabled()) throw new Error('L’IA n’est pas encore activée sur la plateforme (clé API manquante).');
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST', signal: AbortSignal.timeout(60000),
    headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY!, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: MODEL(), max_tokens: maxTokens, ...(system ? { system } : {}), messages: [{ role: 'user', content: prompt }] }),
  });
  if (!res.ok) throw new Error(`API IA ${res.status} : ${(await res.text()).slice(0, 300)}`);
  const data = await res.json() as { content?: { type: string; text?: string }[] };
  return (data.content ?? []).filter((c) => c.type === 'text').map((c) => c.text).join('\n');
}

/** Conversation à plusieurs tours (assistant de l'administration). */
export async function chatClaude(messages: { role: 'user' | 'assistant'; content: string }[], system: string, maxTokens = 2000): Promise<string> {
  if (!aiEnabled()) throw new Error('L’IA n’est pas encore activée sur la plateforme (clé API manquante).');
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST', signal: AbortSignal.timeout(90000),
    headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY!, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: MODEL(), max_tokens: maxTokens, system, messages }),
  });
  if (!res.ok) throw new Error(`API IA ${res.status} : ${(await res.text()).slice(0, 300)}`);
  const data = await res.json() as { content?: { type: string; text?: string }[] };
  return (data.content ?? []).filter((c) => c.type === 'text').map((c) => c.text).join('\n');
}

/** Extrait le premier objet JSON d'une réponse. */
export function parseJsonObject<T = Record<string, unknown>>(text: string): T | null {
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) return null;
  try { return JSON.parse(m[0]) as T; } catch { return null; }
}
