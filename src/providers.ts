// Model calls. v0 supports OpenAI-compatible chat endpoints (OpenRouter, OpenAI, Novita,
// LiteLLM, Perplexity, Kimi). Providers without a configured baseUrl degrade to a helpful
// stub so the UI stays functional before every integration is wired.
import { MODEL_PROVIDERS } from './catalog.js';
import type { KeishaConfig } from './config.js';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface ChatResult {
  ok: boolean;
  reply: string;
  provider: string | null;
  stub?: boolean;
}

function firstReadyProvider(cfg: KeishaConfig) {
  for (const p of cfg.providers) {
    if (!p.enabled || !p.apiKey) continue;
    const meta = MODEL_PROVIDERS.find((m) => m.id === p.id);
    if (meta) return { meta, key: p.apiKey };
  }
  return null;
}

export async function chat(cfg: KeishaConfig, messages: ChatMessage[]): Promise<ChatResult> {
  const ready = firstReadyProvider(cfg);

  if (!ready || !ready.meta.baseUrl) {
    const name = ready?.meta.label ?? 'a provider';
    return {
      ok: true,
      stub: true,
      provider: ready?.meta.id ?? null,
      reply:
        `Keisha is running locally, but ${name} isn't fully wired for live chat in this build.\n` +
        `Add an OpenAI-compatible provider (OpenRouter, OpenAI, Novita, LiteLLM, Perplexity, or Kimi) ` +
        `in \`keisha setup\` to get real responses.`,
    };
  }

  const { meta, key } = ready;
  try {
    const res = await fetch(`${meta.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model: meta.defaultModel,
        messages,
        stream: false,
      }),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      return {
        ok: false,
        provider: meta.id,
        reply: `${meta.label} returned ${res.status}. ${text.slice(0, 300)}`,
      };
    }

    const data = (await res.json()) as any;
    const reply = data?.choices?.[0]?.message?.content ?? '(empty response)';
    return { ok: true, provider: meta.id, reply };
  } catch (err) {
    return {
      ok: false,
      provider: meta.id,
      reply: `Could not reach ${meta.label}: ${(err as Error).message}`,
    };
  }
}
