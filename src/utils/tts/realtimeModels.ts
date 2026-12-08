// Which of OpenAI's Realtime models speaks the words. OpenAI retires them about once a year (gpt-4o-mini-tts and
// gpt-realtime-mini in January 2027), so by default the newest mini model the key can use is taken from the model
// list, and the user may pin another one in the settings.
export const LATEST_VOICE_MODEL = "latest";
// The replacement OpenAI named for gpt-4o-mini-tts, used while the model list can't be read
export const DEFAULT_VOICE_MODEL = "gpt-realtime-2.1-mini";

const MODELS_URL = "https://api.openai.com/v1/models";
const CACHE_MS = 24 * 60 * 60 * 1000;

type TModel = { id: string; created?: number };
export type TVoiceModels = { models: string[]; latest: string };

// Realtime models that talk: not the ones that only transcribe or translate speech
export const isVoiceModel = (id: string) => /realtime/.test(id) && !/transcri|translat|whisper/.test(id);

// "gpt-realtime-mini", "gpt-realtime-2.1-mini", a future "gpt-realtime-3-mini": not dated snapshots or previews
const isMiniAlias = (id: string) => /^gpt-realtime(-\d+(\.\d+)*)?-mini$/.test(id);

// The newest first, by when OpenAI made them
export function voiceModels(list: TModel[]): TVoiceModels {
  const models = list
    .filter(({ id }) => isVoiceModel(id))
    .sort((a, b) => (b.created ?? 0) - (a.created ?? 0) || b.id.localeCompare(a.id));
  return {
    models: models.map(({ id }) => id),
    latest: models.find(({ id }) => isMiniAlias(id))?.id ?? DEFAULT_VOICE_MODEL,
  };
}

let cached: { key: string; at: number; answer: TVoiceModels } | undefined;

export async function fetchVoiceModels(apiKey: string): Promise<TVoiceModels> {
  if (!apiKey) throw new Error("ChatGPT API key is required");
  if (cached?.key === apiKey && Date.now() - cached.at < CACHE_MS) return cached.answer;

  const response = await fetch(MODELS_URL, { headers: { Authorization: `Bearer ${apiKey}` } });
  if (response.status === 401) throw new Error("Invalid OpenAI API key");
  const data = await response.json().catch(() => undefined);
  if (!response.ok || !Array.isArray(data?.data)) {
    throw new Error(`ChatGPT: ${data?.error?.message ?? `request failed with status ${response.status}`}`);
  }
  const answer = voiceModels(data.data);
  cached = { key: apiKey, at: Date.now(), answer };
  return answer;
}

export function forgetVoiceModels() {
  cached = undefined;
}

// The model the user picked, or the newest mini one; the default when the list can't be read
export async function resolveVoiceModel(apiKey: string, picked?: string) {
  if (picked && picked !== LATEST_VOICE_MODEL) return picked;
  try {
    return (await fetchVoiceModels(apiKey)).latest;
  } catch {
    return DEFAULT_VOICE_MODEL;
  }
}
