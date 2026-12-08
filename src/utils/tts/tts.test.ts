import { beforeEach, describe, expect, it } from "vitest";
import { audio, json, stubFetch } from "@root/test/fetch";
import { stubWebSocket } from "@root/test/websocket";
import { fetchGoogleSpeech } from "./google";
import { fetchYoudaoSpeech } from "./youdao";
import { fetchWiktionarySpeech, rankRecording } from "./wiktionary";
import { decodePcm, fetchChatGPTSpeech, forgetClientSecret, saidMoreThan, trimSilence } from "./chatgpt";
import { fetchVoiceModels, forgetVoiceModels, resolveVoiceModel, voiceModels } from "./realtimeModels";
import { fetchSpeech, toDataUrl } from ".";

const WIKTIONARY_API = "https://en.wiktionary.org/w/api.php";
const UPLOADS = "https://upload.wikimedia.org/wikipedia/commons";

// The images of a Wiktionary page as the API lists them, recordings and pictures alike
const wiktionaryFiles = (...titles: string[]) =>
  json({
    batchcomplete: true,
    query: {
      pages: titles.map((title) => ({
        title: `File:${title}`,
        imageinfo: [{ url: `${UPLOADS}/${encodeURIComponent(title)}`, mime: "application/ogg" }],
      })),
    },
  });

describe("Google pronunciation", () => {
  it("asks Google Translate's speech for the text in the language", async () => {
    const fetchMock = stubFetch({ "https://translate.google.com/translate_tts": () => audio([1, 2]) });

    const speech = await fetchGoogleSpeech({ text: "give up", lang: "en" });

    expect(speech.type).toBe("audio/mpeg");
    expect([...new Uint8Array(speech.data)]).toEqual([1, 2]);
    const url = new URL(String(fetchMock.mock.calls[0][0]));
    expect(Object.fromEntries(url.searchParams)).toEqual({ ie: "UTF-8", client: "tw-ob", tl: "en", q: "give up" });
  });

  it("doesn't take a page for audio", async () => {
    stubFetch({
      "https://translate.google.com/translate_tts": () =>
        new Response("<html>Sorry</html>", { headers: { "content-type": "text/html" } }),
    });

    await expect(fetchGoogleSpeech({ text: "keys", lang: "en" })).rejects.toThrow(
      'Google has no pronunciation of "keys"',
    );
  });
});

describe("Youdao pronunciation", () => {
  it.each([
    ["en", { audio: "keys", type: "2" }],
    ["en-GB", { audio: "keys", type: "2" }],
    ["es", { audio: "keys", le: "es" }],
    ["ja", { audio: "keys", le: "ja" }],
  ])("asks for %s in the dictionary's voice", async (lang, params) => {
    const fetchMock = stubFetch({ "https://dict.youdao.com/dictvoice": () => audio([1]) });

    await fetchYoudaoSpeech({ text: "keys", lang });

    expect(Object.fromEntries(new URL(String(fetchMock.mock.calls[0][0])).searchParams)).toEqual(params);
  });

  it("fails for a language Youdao has no voice for", async () => {
    stubFetch({ "https://dict.youdao.com/dictvoice": () => json({ code: 500, msg: "error" }, 500) });

    await expect(fetchYoudaoSpeech({ text: "casa", lang: "pt" })).rejects.toThrow(
      'Youdao has no pronunciation of "casa"',
    );
  });
});

describe("Wiktionary recordings", () => {
  it.each([
    ["File:En-us-keys.ogg", "keys", "en", 0],
    ["File:En-uk-keys.ogg", "keys", "en", 1],
    ["File:EN-AU ck1 gobsmacked.ogg", "gobsmacked", "en", 1],
    ["File:LL-Q1860 (eng)-Back ache-keys.wav", "keys", "en", 2],
    ["File:Es-hola.oga", "hola", "es", 1],
    ["File:LL-Q7737 (rus)-Tatiana Kerbush-привет.wav", "привет", "ru", 2],
    ["File:De-Häuser.ogg", "Haus", "de", 4],
  ])("ranks %s for %s in %s as %s", (file, text, lang, rank) => {
    expect(rankRecording(file, text, lang)).toBe(rank);
  });

  it.each([
    ["File:Nl-hola.ogg", "hola", "es"],
    ["File:LL-Q7026 (cat)-Unjoanqualsevol-hola.wav", "hola", "es"],
    ["File:Hola.ogg", "hola", "es"],
    ["File:Keys on a ring.jpg", "keys", "en"],
  ])("skips %s for %s in %s", (file, text, lang) => {
    expect(rankRecording(file, text, lang)).toBeUndefined();
  });

  it("downloads the best recording on the word's page", async () => {
    const fetchMock = stubFetch({
      [WIKTIONARY_API]: () => wiktionaryFiles("Keys.jpg", "En-uk-keys.ogg", "En-us-keys.ogg"),
      [UPLOADS]: () => audio([7], "application/ogg"),
    });

    const speech = await fetchWiktionarySpeech({ text: "Keys", lang: "en" });

    expect(speech.type).toBe("application/ogg");
    const [apiUrl, apiInit] = fetchMock.mock.calls[0];
    expect(new URL(String(apiUrl)).searchParams.get("titles")).toBe("Keys|keys");
    expect(apiInit.headers).toMatchObject({ "Api-User-Agent": expect.stringContaining("EasySubs") });
    expect(fetchMock.mock.calls[1][0]).toBe(`${UPLOADS}/En-us-keys.ogg`);
  });

  it("looks up German nouns capitalized", async () => {
    const fetchMock = stubFetch({
      [WIKTIONARY_API]: () => wiktionaryFiles("De-Haus.ogg"),
      [UPLOADS]: () => audio([7], "application/ogg"),
    });

    await fetchWiktionarySpeech({ text: "haus", lang: "de" });

    expect(new URL(String(fetchMock.mock.calls[0][0])).searchParams.get("titles")).toBe("haus|Haus");
  });

  it.each([
    ["only has recordings in other languages", wiktionaryFiles("Nl-hola.ogg")],
    ["has no files", json({ batchcomplete: true })],
  ])("fails when the page %s", async (_, answer) => {
    stubFetch({ [WIKTIONARY_API]: () => answer });

    await expect(fetchWiktionarySpeech({ text: "hola", lang: "es" })).rejects.toThrow(
      'Wiktionary has no pronunciation of "hola"',
    );
  });
});

const CLIENT_SECRETS = "https://api.openai.com/v1/realtime/client_secrets";

// 16-bit PCM of the samples as one base64 delta, like the Realtime API sends
const pcm = (samples: number[]) => {
  const view = new DataView(new ArrayBuffer(samples.length * 2));
  samples.forEach((sample, i) => view.setInt16(i * 2, Math.round(sample * 0x7fff), true));
  return Buffer.from(view.buffer).toString("base64");
};

// A second of silence, the word, half a second of silence
const WORD = [...Array(24000).fill(0), ...Array(2400).fill(0.5), ...Array(12000).fill(0)];

// The client secrets bought, leaving out the reads of the model list
const secretRequests = (fetchMock: { mock: { calls: unknown[][] } }) =>
  fetchMock.mock.calls.filter(([url]) => String(url) === CLIENT_SECRETS);

const secretFor =
  (value = "ek_test") =>
  () =>
    json({ value, expires_at: Date.now() / 1000 + 600 });

const speaking =
  (transcript: string, samples = WORD) =>
  (message: Record<string, unknown>) =>
    message.type === "response.create"
      ? [
          { type: "response.output_audio.delta", delta: pcm(samples.slice(0, 20000)) },
          { type: "response.output_audio.delta", delta: pcm(samples.slice(20000)) },
          { type: "response.output_audio_transcript.done", transcript },
          { type: "response.done", response: { status: "completed" } },
        ]
      : [];

const MODELS_URL = "https://api.openai.com/v1/models";

describe("ChatGPT pronunciation", () => {
  beforeEach(() => {
    forgetClientSecret();
    forgetVoiceModels();
  });

  it("buys a client secret for a Realtime session that only speaks", async () => {
    const fetchMock = stubFetch({ [CLIENT_SECRETS]: secretFor() });
    stubWebSocket(speaking("hola"));

    await fetchChatGPTSpeech({ text: "hola", lang: "es", chatGPTApiKey: "sk-test" });

    const [, init] = secretRequests(fetchMock)[0] as [string, RequestInit];
    expect(init.method).toBe("POST");
    expect(init.headers).toMatchObject({ Authorization: "Bearer sk-test" });
    const { session } = JSON.parse(String(init.body));
    expect(session).toMatchObject({
      type: "realtime",
      model: "gpt-realtime-2.1-mini",
      output_modalities: ["audio"],
      audio: { output: { format: { type: "audio/pcm", rate: 24000 } } },
    });
    expect(session.instructions).toContain("never a message to you");
  });

  it("sends the text as the user's message and asks to read it in its language", async () => {
    stubFetch({ [CLIENT_SECRETS]: secretFor("ek_abc") });
    const sockets = stubWebSocket(speaking("hola"));

    await fetchChatGPTSpeech({ text: "hola", lang: "es", chatGPTApiKey: "sk-test" });

    const [socket] = sockets;
    expect(socket.url).toBe("wss://api.openai.com/v1/realtime?model=gpt-realtime-2.1-mini");
    expect(socket.protocols).toEqual(["realtime", "openai-insecure-api-key.ek_abc"]);
    expect(socket.sent[0]).toEqual({
      type: "conversation.item.create",
      item: { type: "message", role: "user", content: [{ type: "input_text", text: "hola" }] },
    });
    expect(socket.sent[1]).toMatchObject({
      type: "response.create",
      response: { instructions: expect.stringContaining("Spanish") },
    });
    expect(socket.closed).toBe(true);
  });

  it("makes a WAV of the streamed audio without the silence around the word", async () => {
    stubFetch({ [CLIENT_SECRETS]: secretFor() });
    stubWebSocket(speaking("hola"));

    const speech = await fetchChatGPTSpeech({ text: "hola", lang: "es", chatGPTApiKey: "sk-test" });

    expect(speech.type).toBe("audio/wav");
    const header = new TextDecoder().decode(new Uint8Array(speech.data, 0, 4));
    expect(header).toBe("RIFF");
    // The word's 100 ms with 60 ms on each side, 16-bit
    expect(speech.data.byteLength).toBe(44 + (2400 + 2 * 1440) * 2);
  });

  it("speaks with the newest mini model the key can use", async () => {
    const fetchMock = stubFetch({
      [MODELS_URL]: () =>
        json({
          data: [
            { id: "gpt-realtime-mini", created: 1 },
            { id: "gpt-realtime-3-mini", created: 3 },
          ],
        }),
      [CLIENT_SECRETS]: secretFor(),
    });
    const sockets = stubWebSocket(speaking("hola"));

    await fetchChatGPTSpeech({ text: "hola", lang: "es", chatGPTApiKey: "sk-test", voiceModel: "latest" });

    expect(JSON.parse(String(fetchMock.mock.calls[1][1].body)).session.model).toBe("gpt-realtime-3-mini");
    expect(sockets[0].url).toBe("wss://api.openai.com/v1/realtime?model=gpt-realtime-3-mini");
  });

  it("speaks with the model picked in the settings without reading the list", async () => {
    const fetchMock = stubFetch({ [CLIENT_SECRETS]: secretFor() });
    const sockets = stubWebSocket(speaking("hola"));

    await fetchChatGPTSpeech({ text: "hola", lang: "es", chatGPTApiKey: "sk-test", voiceModel: "gpt-realtime-2.1" });

    expect(fetchMock).toHaveBeenCalledOnce();
    expect(sockets[0].url).toBe("wss://api.openai.com/v1/realtime?model=gpt-realtime-2.1");
  });

  it("buys a new client secret for another model", async () => {
    const fetchMock = stubFetch({ [CLIENT_SECRETS]: secretFor() });
    stubWebSocket(speaking("hola"));

    await fetchChatGPTSpeech({ text: "hola", lang: "es", chatGPTApiKey: "sk-test", voiceModel: "gpt-realtime-2.1" });
    await fetchChatGPTSpeech({ text: "hola", lang: "es", chatGPTApiKey: "sk-test", voiceModel: "gpt-realtime-2" });

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("keeps the client secret for the next words", async () => {
    const fetchMock = stubFetch({ [CLIENT_SECRETS]: secretFor() });
    const sockets = stubWebSocket(speaking("hola"));

    await fetchChatGPTSpeech({ text: "hola", lang: "es", chatGPTApiKey: "sk-test" });
    await fetchChatGPTSpeech({ text: "hola", lang: "es", chatGPTApiKey: "sk-test" });

    expect(secretRequests(fetchMock)).toHaveLength(1);
    expect(sockets).toHaveLength(2);
  });

  it("refuses an answer in place of the word", async () => {
    stubFetch({ [CLIENT_SECRETS]: secretFor() });
    stubWebSocket(speaking("¡Hola! ¿Cómo estás hoy?"));

    await expect(fetchChatGPTSpeech({ text: "hola", lang: "es", chatGPTApiKey: "sk-test" })).rejects.toThrow(
      'ChatGPT said "¡Hola! ¿Cómo estás hoy?" for "hola"',
    );
  });

  it("passes on the Realtime API's error and asks for a new secret next time", async () => {
    const fetchMock = stubFetch({ [CLIENT_SECRETS]: secretFor() });
    stubWebSocket((message) =>
      message.type === "response.create" ? [{ type: "error", error: { message: "Client secret expired" } }] : [],
    );

    await expect(fetchChatGPTSpeech({ text: "hola", lang: "es", chatGPTApiKey: "sk-test" })).rejects.toThrow(
      "ChatGPT: Client secret expired",
    );
    await expect(fetchChatGPTSpeech({ text: "hola", lang: "es", chatGPTApiKey: "sk-test" })).rejects.toThrow();
    expect(secretRequests(fetchMock)).toHaveLength(2);
  });

  it("fails when the response doesn't complete", async () => {
    stubFetch({ [CLIENT_SECRETS]: secretFor() });
    stubWebSocket((message) =>
      message.type === "response.create"
        ? [{ type: "response.done", response: { status: "incomplete", status_details: { reason: "content_filter" } } }]
        : [],
    );

    await expect(fetchChatGPTSpeech({ text: "hola", lang: "es", chatGPTApiKey: "sk-test" })).rejects.toThrow(
      "ChatGPT: content_filter",
    );
  });

  it("fails when the session closes before the audio", async () => {
    stubFetch({ [CLIENT_SECRETS]: secretFor() });
    stubWebSocket(() => "close");

    await expect(fetchChatGPTSpeech({ text: "hola", lang: "es", chatGPTApiKey: "sk-test" })).rejects.toThrow(
      "ChatGPT: the Realtime API closed the session",
    );
  });

  it("needs an API key", async () => {
    const fetchMock = stubFetch({});

    await expect(fetchChatGPTSpeech({ text: "hola", lang: "es" })).rejects.toThrow("ChatGPT API key is required");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("explains a rejected key", async () => {
    stubFetch({ [CLIENT_SECRETS]: () => json({}, 401) });

    await expect(fetchChatGPTSpeech({ text: "hola", lang: "es", chatGPTApiKey: "wrong" })).rejects.toThrow(
      "Invalid OpenAI API key",
    );
  });

  it("passes on OpenAI's error", async () => {
    stubFetch({ [CLIENT_SECRETS]: () => json({ error: { message: "Rate limit reached" } }, 429) });

    await expect(fetchChatGPTSpeech({ text: "hola", lang: "es", chatGPTApiKey: "sk-test" })).rejects.toThrow(
      "ChatGPT: Rate limit reached",
    );
  });

  it("falls back to Google when ChatGPT fails", async () => {
    stubFetch({
      [CLIENT_SECRETS]: () => json({}, 401),
      "https://translate.google.com/translate_tts": () => audio([1, 2, 3]),
    });

    const speech = await fetchSpeech({ text: "hola", language: "es", service: "chatgpt", chatGPTApiKey: "wrong" });

    expect(speech).toEqual({ audio: "data:audio/mpeg;base64,AQID", service: "google" });
  });
});

describe("ChatGPT voice models", () => {
  beforeEach(() => forgetVoiceModels());

  it("lists the Realtime models that talk, newest first, and the newest mini one as the latest", () => {
    expect(
      voiceModels([
        { id: "gpt-4o-mini-tts", created: 5 },
        { id: "gpt-realtime-mini", created: 1 },
        { id: "gpt-realtime-2.1-mini", created: 4 },
        { id: "gpt-realtime-2.1-mini-2026-07-01", created: 4 },
        { id: "gpt-realtime-2.1", created: 3 },
        { id: "gpt-4o-transcribe", created: 6 },
        { id: "gpt-realtime-transcribe", created: 6 },
        { id: "gpt-4o-mini-realtime-preview", created: 0 },
      ]),
    ).toEqual({
      models: [
        "gpt-realtime-2.1-mini-2026-07-01",
        "gpt-realtime-2.1-mini",
        "gpt-realtime-2.1",
        "gpt-realtime-mini",
        "gpt-4o-mini-realtime-preview",
      ],
      latest: "gpt-realtime-2.1-mini",
    });
  });

  it("takes OpenAI's named replacement when the list has no mini model", () => {
    expect(voiceModels([{ id: "gpt-realtime-2.1", created: 3 }]).latest).toBe("gpt-realtime-2.1-mini");
  });

  it("reads the list once a day", async () => {
    const fetchMock = stubFetch({ [MODELS_URL]: () => json({ data: [{ id: "gpt-realtime-2.1-mini", created: 4 }] }) });

    await fetchVoiceModels("sk-test");
    await fetchVoiceModels("sk-test");

    expect(fetchMock).toHaveBeenCalledOnce();
    expect(fetchMock.mock.calls[0][1].headers).toMatchObject({ Authorization: "Bearer sk-test" });
  });

  it("explains a rejected key", async () => {
    stubFetch({ [MODELS_URL]: () => json({}, 401) });

    await expect(fetchVoiceModels("wrong")).rejects.toThrow("Invalid OpenAI API key");
  });

  it("falls back to the named replacement when the list can't be read", async () => {
    stubFetch({ [MODELS_URL]: () => json({ error: { message: "Server error" } }, 500) });

    await expect(resolveVoiceModel("sk-test", "latest")).resolves.toBe("gpt-realtime-2.1-mini");
  });
});

describe("ChatGPT audio", () => {
  it.each([
    ["hola", "Hola."],
    ["give up", "Give up!"],
    ["食べる", "たべる"],
    ["kick the bucket", "kick the bucket"],
  ])("takes %s read as %s", (text, transcript) => {
    expect(saidMoreThan(transcript, text)).toBe(false);
  });

  it.each([
    ["hola", "¡Hola! ¿En qué puedo ayudarte?"],
    ["keys", "Sure! The word is keys."],
  ])("refuses %s read as %s", (text, transcript) => {
    expect(saidMoreThan(transcript, text)).toBe(true);
  });

  it("decodes 16-bit PCM across deltas", () => {
    const samples = decodePcm([pcm([0, 0.5]), pcm([-0.5])]);

    expect([...samples].map((sample) => Math.round(sample * 100) / 100)).toEqual([0, 0.5, -0.5]);
  });

  it("leaves nothing of silence", () => {
    expect(trimSilence(new Float32Array(100))).toHaveLength(0);
  });
});

describe("fetchSpeech", () => {
  it("falls back to Google when the chosen service has no audio", async () => {
    stubFetch({
      [WIKTIONARY_API]: () => json({ batchcomplete: true }),
      "https://translate.google.com/translate_tts": () => audio([1, 2, 3]),
    });

    const speech = await fetchSpeech({ text: "keys", language: "en", service: "wiktionary" });

    expect(speech).toEqual({ audio: "data:audio/mpeg;base64,AQID", service: "google" });
  });

  it("asks Google once when Google is chosen", async () => {
    const fetchMock = stubFetch({ "https://translate.google.com/translate_tts": () => json({}, 503) });

    await expect(fetchSpeech({ text: "keys", language: "en", service: "google" })).rejects.toThrow(
      'Google has no pronunciation of "keys"',
    );
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("fails with Google's error when both services fail", async () => {
    stubFetch({
      "https://dict.youdao.com/dictvoice": () => json({}, 500),
      "https://translate.google.com/translate_tts": () => json({}, 503),
    });

    await expect(fetchSpeech({ text: "keys", language: "en", service: "youdao" })).rejects.toThrow(
      'Google has no pronunciation of "keys"',
    );
  });

  it("encodes long audio", () => {
    const bytes = Array.from({ length: 100_000 }, (_, index) => (index * 7) % 256);

    const dataUrl = toDataUrl({ type: "audio/mpeg", data: new Uint8Array(bytes).buffer });

    expect(dataUrl).toBe(`data:audio/mpeg;base64,${Buffer.from(bytes).toString("base64")}`);
  });
});
