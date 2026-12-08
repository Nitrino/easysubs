import { FC, HTMLProps, useEffect, useState } from "react";
import { useUnit } from "effector-react";

import {
  $chatGPTApiKey,
  $chatGPTVoiceModel,
  $ttsService,
  chatGPTVoiceModelChanged,
  ttsServiceChanged,
} from "@src/models/settings";
import { TTtsService } from "@src/models/types";
import { DEFAULT_VOICE_MODEL, LATEST_VOICE_MODEL, TVoiceModels } from "@src/utils/tts/realtimeModels";
import { Select } from "../ui/Select";

const getServiceOption = (service: string) => {
  return services.find((option) => option.value === service);
};

export const TtsService: FC<HTMLProps<HTMLSelectElement>> = () => {
  const [ttsService, handleTtsServiceChanged, apiKey] = useUnit([$ttsService, ttsServiceChanged, $chatGPTApiKey]);

  return (
    <>
      <div className="es-settings-content__element">
        <div className="es-settings-content__element__left">Pronunciation</div>
        <div className="es-settings-content__element__right">
          <Select
            value={getServiceOption(ttsService)}
            onChange={(option: { value: TTtsService }) => handleTtsServiceChanged(option.value)}
            options={services}
          />
        </div>
      </div>
      {ttsService === "chatgpt" && apiKey && <ChatGPTVoiceModel apiKey={apiKey} />}
    </>
  );
};

const services = [
  { label: "Google Translate", value: "google" },
  { label: "Youdao", value: "youdao" },
  { label: "Wiktionary", value: "wiktionary" },
  { label: "ChatGPT", value: "chatgpt" },
  { label: "Browser voice", value: "browser" },
];

type TModelOption = { label: string; value: string };

// The Realtime models the key can use, newest first. "Latest" follows OpenAI's newest mini model, so a retired model
// doesn't silence the words; a picked model stays until it's changed here.
export const voiceModelOptions = (picked: string, list: TVoiceModels | null): TModelOption[] => {
  const latest = list?.latest ?? DEFAULT_VOICE_MODEL;
  const options = [
    { label: `Latest (${latest})`, value: LATEST_VOICE_MODEL },
    ...(list?.models ?? []).map((model) => ({ label: model, value: model })),
  ];
  if (picked !== LATEST_VOICE_MODEL && !options.some((option) => option.value === picked)) {
    options.push({ label: list ? `${picked} (not available)` : picked, value: picked });
  }
  return options;
};

const ChatGPTVoiceModel: FC<{ apiKey: string }> = ({ apiKey }) => {
  const [picked, handleChanged] = useUnit([$chatGPTVoiceModel, chatGPTVoiceModelChanged]);
  const [list, setList] = useState<TVoiceModels | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    chrome.runtime
      .sendMessage({ type: "chatGPTVoiceModels", chatGPTApiKey: apiKey })
      .catch((reason: Error) => ({ error: reason.message }))
      .then((answer?: Partial<TVoiceModels> & { error?: string }) => {
        if (!active) return;
        if (answer?.models && answer.latest) {
          setList({ models: answer.models, latest: answer.latest });
          setError(null);
        } else {
          setError(answer?.error ?? "OpenAI didn't answer");
        }
      });
    return () => {
      active = false;
    };
  }, [apiKey]);

  const options = voiceModelOptions(picked, list);
  const missing = list && picked !== LATEST_VOICE_MODEL && !list.models.includes(picked);

  return (
    <>
      <div className="es-settings-content__element">
        <div className="es-settings-content__element__left">Voice model</div>
        <div className="es-settings-content__element__right">
          <Select
            value={options.find((option) => option.value === picked)}
            onChange={(option: TModelOption) => handleChanged(option.value)}
            options={options}
            formatOptionLabel={(option: TModelOption, { context }: { context: string }) =>
              context === "value" && option.value === LATEST_VOICE_MODEL ? "Latest" : option.label
            }
            menuWidth={260}
          />
        </div>
      </div>
      {picked === LATEST_VOICE_MODEL && list && (
        <p className="es-settings-content__status">Speaks with {list.latest}, OpenAI&apos;s newest mini voice model.</p>
      )}
      {error && (
        <p className="es-settings-content__status es-settings-content__status--warning">
          Can&apos;t read OpenAI&apos;s models: {error}
        </p>
      )}
      {missing && (
        <p className="es-settings-content__status es-settings-content__status--warning">
          Your key can&apos;t use {picked}, so Google pronounces the words. Pick another model or Latest.
        </p>
      )}
    </>
  );
};
