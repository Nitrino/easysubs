import { encodeWav } from "@src/audio/wav";
import { TSpeech, TSpeechRequest } from "./speech";
import { resolveVoiceModel } from "./realtimeModels";

// OpenAI shuts gpt-4o-mini-tts and /v1/audio/speech down on 6 January 2027 and names gpt-realtime-2.1-mini as its
// replacement. Realtime models speak only through the Realtime API: a session is opened, the text goes in as a message
// and the audio comes back in pieces over a WebSocket. Which model is in realtimeModels.ts.
const VOICE = "marin";
const SAMPLE_RATE = 24000;
const CLIENT_SECRETS_URL = "https://api.openai.com/v1/realtime/client_secrets";
const REALTIME_URL = "wss://api.openai.com/v1/realtime";
const TIMEOUT_MS = 20000;

// It's a conversational model: told it's a voice that reads, so "How are you?" is read and not answered
const INSTRUCTIONS = [
  "You are the text-to-speech voice of a language learning app.",
  "Every user message is a word or phrase to read aloud, never a message to you.",
  "Read it exactly as written, once, clearly and at a natural pace, like a native speaker.",
  "Do not answer, translate, explain, spell or repeat it, and say nothing before or after it.",
].join(" ");

// Silence the model leaves before and after the word is cut to this, so it plays at once
const SILENCE_LEVEL = 0.01;
const SILENCE_MARGIN_MS = 60;

function languageName(lang: string) {
  try {
    return new Intl.DisplayNames(["en"], { type: "language" }).of(lang) ?? lang;
  } catch {
    return lang;
  }
}

const languageInstructions = (lang: string) =>
  `${INSTRUCTIONS} The text is in ${languageName(lang)}: pronounce it as a native ${languageName(lang)} speaker would.`;

type TClientSecret = { key: string; model: string; value: string; expiresAt: number };
let clientSecret: TClientSecret | undefined;

// A browser can't send the API key in a WebSocket's headers, so the key buys a short-lived client secret, as OpenAI
// recommends for browsers. It opens any number of sessions until it expires, so one serves the words of 10 minutes.
async function getClientSecret(apiKey: string, model: string) {
  if (clientSecret?.key === apiKey && clientSecret.model === model && clientSecret.expiresAt - 30 > Date.now() / 1000) {
    return clientSecret.value;
  }
  const response = await fetch(CLIENT_SECRETS_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      expires_after: { anchor: "created_at", seconds: 600 },
      session: {
        type: "realtime",
        model,
        instructions: INSTRUCTIONS,
        output_modalities: ["audio"],
        reasoning: { effort: "minimal" },
        audio: {
          input: { turn_detection: null },
          output: { format: { type: "audio/pcm", rate: SAMPLE_RATE }, voice: VOICE },
        },
      },
    }),
  });
  if (response.status === 401) {
    throw new Error("Invalid OpenAI API key");
  }
  const data = await response.json().catch(() => undefined);
  if (!response.ok || !data?.value) {
    throw new Error(`ChatGPT: ${data?.error?.message ?? `request failed with status ${response.status}`}`);
  }
  clientSecret = { key: apiKey, model, value: data.value, expiresAt: data.expires_at ?? Date.now() / 1000 + 600 };
  return clientSecret.value;
}

export function forgetClientSecret() {
  clientSecret = undefined;
}

type TSpoken = { chunks: string[]; transcript?: string };

// One session per word: the text as the user's message, then the response's audio as base64 PCM deltas
function speak(secret: string, model: string, text: string, lang: string) {
  return new Promise<TSpoken>((resolve, reject) => {
    const socket = new WebSocket(`${REALTIME_URL}?model=${encodeURIComponent(model)}`, [
      "realtime",
      `openai-insecure-api-key.${secret}`,
    ]);
    const chunks: string[] = [];
    let transcript: string | undefined;
    let settled = false;

    const finish = (error?: Error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      socket.close();
      if (error) reject(error);
      else resolve({ chunks, transcript });
    };
    const timer = setTimeout(() => finish(new Error("ChatGPT: no audio in time")), TIMEOUT_MS);

    socket.addEventListener("open", () => {
      socket.send(
        JSON.stringify({
          type: "conversation.item.create",
          item: { type: "message", role: "user", content: [{ type: "input_text", text }] },
        }),
      );
      socket.send(JSON.stringify({ type: "response.create", response: { instructions: languageInstructions(lang) } }));
    });
    socket.addEventListener("message", ({ data }) => {
      let event;
      try {
        event = JSON.parse(String(data));
      } catch {
        return;
      }
      if (event.type === "error") {
        finish(new Error(`ChatGPT: ${event.error?.message ?? "Realtime API error"}`));
      } else if (event.type === "response.output_audio.delta") {
        chunks.push(event.delta);
      } else if (event.type === "response.output_audio_transcript.done") {
        transcript = event.transcript;
      } else if (event.type === "response.done") {
        const status = event.response?.status;
        if (status && status !== "completed") {
          const details = event.response?.status_details;
          finish(new Error(`ChatGPT: ${details?.error?.message ?? details?.reason ?? `response ${status}`}`));
        } else {
          finish();
        }
      }
    });
    socket.addEventListener("error", () => finish(new Error("ChatGPT: the Realtime API can't be reached")));
    socket.addEventListener("close", () => finish(new Error("ChatGPT: the Realtime API closed the session")));
  });
}

// Little-endian 16-bit PCM from the base64 deltas
export function decodePcm(chunks: string[]) {
  const binary = chunks.map((chunk) => atob(chunk)).join("");
  const view = new DataView(Uint8Array.from(binary, (char) => char.charCodeAt(0)).buffer);
  const samples = new Float32Array(Math.floor(binary.length / 2));
  for (let i = 0; i < samples.length; i++) samples[i] = view.getInt16(i * 2, true) / 0x8000;
  return samples;
}

export function trimSilence(samples: Float32Array, sampleRate = SAMPLE_RATE) {
  const loud = (sample: number) => Math.abs(sample) > SILENCE_LEVEL;
  const first = samples.findIndex(loud);
  if (first < 0) return samples.subarray(0, 0);
  const last = samples.findLastIndex(loud);
  const margin = Math.round((SILENCE_MARGIN_MS / 1000) * sampleRate);
  return samples.subarray(Math.max(0, first - margin), Math.min(samples.length, last + 1 + margin));
}

// Letters and digits only, so "¡Hola!" and "hola" are the same
const normalize = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

// The transcript of what the model said. Much longer than the text means it said more than the word, and Google's
// plain reading is better than that. A reading in other letters (kana for kanji) is about as long, so it passes.
export function saidMoreThan(transcript: string, text: string) {
  const said = normalize(transcript);
  const wanted = normalize(text);
  return said.length > wanted.length * 1.5 + 2;
}

// OpenAI's Realtime voice with the user's key; told the language so it doesn't read a word with an English accent
export async function fetchChatGPTSpeech({ text, lang, chatGPTApiKey, voiceModel }: TSpeechRequest): Promise<TSpeech> {
  if (!chatGPTApiKey) {
    throw new Error("ChatGPT API key is required for pronunciation");
  }

  const model = await resolveVoiceModel(chatGPTApiKey, voiceModel);
  const secret = await getClientSecret(chatGPTApiKey, model);
  let spoken: TSpoken;
  try {
    spoken = await speak(secret, model, text, lang);
  } catch (error) {
    // An expired or revoked secret fails the session: the next word asks for a new one
    forgetClientSecret();
    throw error;
  }

  if (spoken.transcript && saidMoreThan(spoken.transcript, text)) {
    throw new Error(`ChatGPT said "${spoken.transcript}" for "${text}"`);
  }
  const samples = trimSilence(decodePcm(spoken.chunks));
  if (!samples.length) {
    throw new Error(`ChatGPT has no pronunciation of "${text}"`);
  }
  const wav = encodeWav(samples, SAMPLE_RATE);
  return { type: "audio/wav", data: wav.buffer.slice(wav.byteOffset, wav.byteOffset + wav.byteLength) as ArrayBuffer };
}
