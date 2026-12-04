import OpenAI from 'openai';

const GROQ_BASE_URL = 'https://api.groq.com/openai/v1';

export interface ChatProvider {
  apiKey: string;
  model: string;
}

/**
 * The assistant's own Groq key and model, or null when either is unset. The names are the
 * assistant's alone, so no other route can spend through its key. There is no default model: a
 * model can be called only once its price is in the policy table, so it is always named on purpose.
 */
export function chatProvider(env: Record<string, string | undefined> = process.env): ChatProvider | null {
  const apiKey = env.CHAT_GROQ_API_KEY?.trim();
  const model = env.CHAT_GROQ_MODEL?.trim();
  return apiKey && model ? { apiKey, model } : null;
}

export function createChatClient(provider: ChatProvider): OpenAI {
  // maxRetries is 0 because every call must be admitted by the ledger first: the SDK repeating a
  // call on its own would be a second, unadmitted call.
  return new OpenAI({ apiKey: provider.apiKey, baseURL: GROQ_BASE_URL, maxRetries: 0 });
}
