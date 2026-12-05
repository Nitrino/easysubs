import type { subTitleType } from "subtitle";

export type TMoveDirection = "next" | "prev" | "current";

export type TSubItem = {
  text: string;
  cleanedText: string;
  tag: "span" | "b" | "i" | "u";
  // The color the subtitle file gives the word (<font color>, WebVTT's <c.yellow>)
  color?: string;
  type: "word" | "phrasal-verb" | "punctuation";
};

export type TSub = {
  id: number;
  start: number;
  end: number;
  text: string;
  cleanedText: string;
  items: TSubItem[];
  // When each item is said, from the subtitles themselves; absent when they don't tell
  words?: (TWordTime | null)[];
};

type FullTranslationItemDefinition = {
  meaning: string;
  example: string;
  synonyms: string[];
};

type FullTranslationItem = {
  word: string;
  translations: string[];
  popularity: number;
  definitions: FullTranslationItemDefinition[];
};

type FullTranslation = {
  part_of_speech: string;
  items: FullTranslationItem[];
};

export type TTranslateAlternativeItem = [string, null, string[], number, boolean];
export type TTranslateAlternative = [string, TTranslateAlternativeItem[], string, string, number];
export type TPartOfSpeach =
  | "noun"
  | "pronoun"
  | "verb"
  | "adjective"
  | "adverb"
  | "preposition"
  | "conjunction"
  | "interjection"
  | "abbreviation"
  | "prefix"
  | "article"
  | "numeral"
  | "auxiliary verb"
  | "particle"
  | "determiner"
  | "phrase"
  | "name"
  | "unknown";

return `unknown number ${val}`;

export type TWordTranslationItem = {
  word: string;
  partOfSpeech: TPartOfSpeach;
  synonyms: string[];
  popularity: number;
  // Which meaning it is, from a dictionary that tells: "To collect a passenger."
  note?: string;
};

export type TWordTranslation = {
  source: string;
  mainTranslation: string;
  targetLanguage: string;
  translations: TWordTranslationItem[];
  transcription: string;
  // The dictionary form the meanings are of, when the word is an inflected form of it: "go" for "went"
  lemma?: string;
  // Why there's no translation, shown in its place
  error?: string;
  // The word's translation in the line it was hovered in, from Bergamot (src/utils/wordInLine.ts), besides the meanings
  inLine?: string;
  // "cueId:index" of the line and word a translation in the line is for: it isn't the word's translation elsewhere
  context?: string;
};

export type TGoogleTranslation = unknown;

export type TLearningService = "anki" | "lingualeo" | "puzzle-english" | "disabled";
// What Anki cards get from the subtitle line a word was added from
export type TAnkiContext = { sentence: boolean; translation: boolean; picture: boolean; audio: boolean };

export type TTranslationService = "google" | "deepl" | "bing" | "yandex" | "chatgpt" | "chrome" | "bergamot" | "ollama";

// Where hovered words are looked up: Google's dictionary, a Wiktionary dictionary on the device (src/utils/dictionary),
// alone or with Bergamot's translation of the word in its line, ChatGPT or the user's Ollama give a word's meanings;
// the translators give one translation (src/utils/dictionaries.ts)
export type TDictionaryService =
  | "google"
  | "wiktionary"
  | "wiktionary-bergamot"
  | "chatgpt"
  | "ollama"
  | "deepl"
  | "bing"
  | "yandex"
  | "chrome"
  | "bergamot";

export type TTtsService = "google" | "youdao" | "wiktionary" | "chatgpt" | "browser";

// A word and when it's said, in ms. In Captions the times are relative to the cue's start, so whatever moves a cue
// (the delay buttons, auto-sync, Netflix's ad breaks) moves its words too; everywhere else they're in video time.
export type TTimedWord = { text: string; start: number; end: number };

export type Captions = (subTitleType & { words?: TTimedWord[] })[];

// When a word of a cue is said, in video ms: TSub.items[i] has times[i], null where a source can't tell
export type TWordTime = { start: number; end: number };

// Where word times come from, see src/models/spokenWord:
// file — the subtitles themselves (YouTube's auto-generated captions, WebVTT word timestamps)
// captions — the auto-generated captions of the video in the same language, matched to the cues by their words
// yandex — Yandex's speech recognition of the video, matched the same way
// whisper — Whisper's recognition of the audio in the browser, matched the same way
// aligned — the cue's text aligned to its audio by wav2vec2 in the browser (English)
// speech — the estimate fitted into the speech heard in the audio
// estimate — the cue's text spread over its time
export type TWordTimingSource = "file" | "captions" | "yandex" | "whisper" | "aligned" | "speech" | "estimate";
export type TSpokenWordSource = "auto" | TWordTimingSource;
// Where the audio comes from: the <video> element while it plays, or also what the player has buffered ahead
export type TSpokenWordAudio = "off" | "element" | "ahead";
export type TSpeechDetector = "energy" | "silero";

// A subtitle track a service can load besides the one its player shows, see Service.getSubsTracks()
export type TSubsTrackKind = "subtitles" | "cc" | "forced" | "machine";
export type TSubsTrack = {
  // What the service's getSubs() takes: "en[cc]" on Netflix, a track name on KinoPub
  label: string;
  // A language code: "en", "pt-BR", "zh-Hans"
  language: string;
  kind: TSubsTrackKind;
  // How the player names the track, when it has a name of its own
  name?: string;
};

// The second subtitle line picked in the settings: "off", "same" (the translation language) or a language code; the
// kind of track when one was picked from the video's own tracks, or `translate` when the language was picked to be
// translated even where the video has a track in it
export type TSecondaryChoice = { language: string; kind?: TSubsTrackKind; translate?: boolean };

export type TSecondaryTranslator = "google" | "deepl" | "chatgpt" | "chrome" | "bergamot" | "ollama";
export type TSecondaryPosition = "below" | "above" | "top";
export type TSecondaryReveal = "always" | "hover" | "paused";

// Where the second line comes from for the current video
export type TSecondarySource =
  | { type: "off" }
  // The main subtitles are already in the chosen language
  | { type: "same"; language: string }
  | { type: "track"; language: string; track: TSubsTrack }
  // A file found online or opened by the user for this video, see src/models/foundSubs
  | { type: "found"; language: string; result: TFoundResult }
  // Translated by the extension: ahead of the playhead, or line by line on services that show one line at a time.
  // `instead` when the video has a track in the language, but translation was picked.
  | { type: "translate"; language: string; mode: "window" | "line"; instead?: boolean };

// ---- Subtitles found online (src/subsSources, src/models/foundSubs) ----

// Where a found file comes from; "file" is one the user opened or dropped on the player
export type TFoundSource = "opensubtitles" | "stremio" | "gestdown" | "subdl" | "subsource" | "jimaku" | "file";

// What a service knows about the title playing, see Service.getTitle()
export type TTitleInfo = {
  title: string;
  year?: number;
  type: "movie" | "episode";
  season?: number;
  episode?: number;
  // "tt0133093"; for an episode, the show's id
  imdbId?: string;
};

// One subtitle file in the search results
export type TFoundResult = {
  source: TFoundSource;
  // The file's id at its source: OpenSubtitles' file_id, Gestdown's subtitleId…
  id: string;
  language: string;
  // The release the file was timed for: "The.Night.Train.S01E02.1080p.NF.WEB-DL.DDP5.1.H.264"
  release: string;
  fps?: number;
  downloads?: number;
  hearingImpaired?: boolean;
  // OpenSubtitles marks machine and AI translations
  machineTranslated?: boolean;
  trusted?: boolean;
  // Where download() fetches the file when the source gives a direct link
  url?: string;
  // The episode to take out of an archive that holds a whole season
  episode?: number;
};

// Which line a found file is loaded on
export type TFoundRole = "main" | "second";

// What happens when an episode starts after one that had a found file
export type TNextEpisodeMode = "off" | "ask" | "load";

export type TOpenSubtitlesSession = {
  username: string;
  // Kept in chrome.storage.local only, to renew the token that lasts 24 hours
  password: string;
  token: string;
  // ms since the epoch
  expiresAt: number;
  // The API host /login returned: vip-api.opensubtitles.com for VIP accounts
  baseUrl: string;
};

// Downloads left today, as the last OpenSubtitles answer said
export type TOpenSubtitlesQuota = { remaining: number; allowed: number; resetAt: string };

// A found file loaded on a line: where it's from, and how it was moved to fit the video
export type TFoundChoice = { result: TFoundResult; shift: number; rate: number };

// What was loaded on a video, saved under "service:page"
export type TFoundVideo = { main?: TFoundChoice; second?: TFoundChoice; at: number };

// The last found file of a show, for its next episode
export type TFoundShow = {
  title: string;
  imdbId?: string;
  season: number;
  episode: number;
  language: string;
  role: TFoundRole;
  source: TFoundSource;
  // The release group of the last file, preferred for the next one ("NTb")
  group?: string;
};

// A multi-word expression found in a cue, see src/utils/expressions
// "selection" is words the user picked to translate together, see $selectedWords in src/models/expressions
export type TExpressionKind = "phrasal verb" | "idiom" | "separable verb" | "expression" | "selection";
export type TExpressionMatch = {
  // The expression as the dictionary writes it: "pick up" for "picked it up", "anrufen" for "rief … an"
  expression: string;
  kind: TExpressionKind;
  // The cue's words that make it up
  indexes: number[];
};

// An expression's translation: the main one and others, with their part of speech when the service gives one, and
// whether it's Bergamot's translation of it in its cue
export type TExpressionTranslation = {
  main: string;
  alternatives: { text: string; partOfSpeech?: TPartOfSpeach }[];
  inLine?: boolean;
};

// A word of the subtitles to the user (src/models/words): new until it's saved as learning or marked known
export type TWordStatus = "new" | "learning" | "known";
// A line a word was saved from, where that's from and a link back to the moment (YouTube's has the time)
export type TWordLine = { line: string; source?: string; url?: string; time?: number };
// A word the user learns or knows, kept on the device under its language and dictionary form ("key" for "keys")
export type TSavedWord = {
  word: string;
  language: string;
  status: Exclude<TWordStatus, "new">;
  // The meaning the user saved it with, and its part of speech
  translation?: string;
  partOfSpeech?: string;
  // The lines it was saved from, the latest first (MAX_LINES in src/utils/words.ts)
  lines?: TWordLine[];
  added: number;
  // The review schedule of a learning word (src/utils/words.ts, reviewWord): the step of REVIEW_INTERVALS and when
  // it's due; none until it's first reviewed
  review?: { step: number; due: number };
  // Read from the user's Anki cards, which review it there
  anki?: boolean;
};
// Which words the subtitles color: none, the learning ones, or new ones too
export type TWordColoring = "off" | "learning" | "all";
