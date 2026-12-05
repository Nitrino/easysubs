<p align="center">
  <img height="80" src="./logo.png">
</p>
<p align="center">
  <h2 align="center">Learn languages with fun 🎉</h2>
</p>

Browser extension to learn languages by watching movies, TV shows and lectures. Hover a word in the subtitles to see
its meanings, click a line to translate it, add a second subtitle line in your own language, find subtitles online or
make them from the audio, and save the words you learn, with the line they came from, to Anki or your own word list.

Open source and free. Dictionaries, translation models and speech models can run right in the browser, without sending
the subtitles anywhere.

![Hovering a word pauses the video and shows its meanings](screenshots/word.webp)

## Installation

- **Chrome, Edge, Brave, Opera, Yandex Browser:** [Chrome Web Store](https://chrome.google.com/webstore/detail/easysubs/ocelmccppkcibiflhhepafdjjomimddf?utm_source=github&utm_medium=social&utm_campaign=github)
- **Firefox:** [Firefox Add-ons](https://addons.mozilla.org/firefox/addon/easysubs/)

<a href="https://chrome.google.com/webstore/detail/easysubs/ocelmccppkcibiflhhepafdjjomimddf?utm_source=github&utm_medium=social&utm_campaign=github" target="_blank">
  <img src="./chrome-store.png" alt="chrome store" width="220px">
</a>

### Manual install

1. Download and unzip the [latest version](https://github.com/Nitrino/easysubs/releases)
2. Open the extensions page in your browser:
   - For Chrome: `chrome://extensions/`
   - For Yandex browser: `browser://tune/`
3. Turn on developer mode (for all except Yandex browser)
4. Load the unpacked extension:
   - For Chrome and Opera: click `Load unpacked` and select the folder
   - For Firefox: click `Load temporary Add-on...` and select the folder
   - For Yandex browser: drag and drop the folder to the extensions page

## Supported sites

- [YouTube](https://www.youtube.com) (videos and originals)
- [Netflix](https://www.netflix.com)
- [Coursera](https://www.coursera.org)
- [KinoPub](https://kino.watch) (kino.watch, kinopub.net, kinopub.cc)
- [InOriginal](https://inoriginal.online)
- [Jellyfin](https://jellyfin.org): open your server's player and press **Enable on this site** in the extension's popup
- [Prime Video](https://www.primevideo.com)\*
- [Udemy](https://www.udemy.com)\*
- [Plex](https://app.plex.tv)\*
- [Kinopoisk](https://hd.kinopoisk.ru)\*

\* The extension has integrations for these services, but they are turned off in the current version.

To watch on a streaming service you need your own subscription to it. More services will be added at the request of
users.

## Features

### Word translation

Move the cursor over a word to see its meanings with parts of speech. The video pauses while you read and plays again
when the cursor leaves the subtitles. The popover also plays the word's pronunciation, shows how common the word is
("A2 · Top 1k"), lets you mark it as learning or known and opens it in Cambridge, Forvo, Urban Dictionary or YouGlish.

### Phrasal verbs, idioms and set phrases

Words that belong together are translated together: "pick up", "look after", "run out of" or "give up" in English, and
idioms, set phrases and separable verbs in German, Spanish, French, Italian, Portuguese, Russian and Dutch. The lists
come from Wiktionary and match an expression even when other words stand between its parts ("pick the box up").
Shift+click words of a line to translate any group of them together.

![The phrasal verb pick up highlighted with its meanings](screenshots/phrasal.webp)

### Line translation

Click a line to translate the whole sentence.

![The whole line translated above the subtitle](screenshots/line.webp)

### Second subtitle line and transcript

Show a second line in your own language under the subtitles, above them or at the top of the player. It comes from
another subtitle track of the video when there is one (YouTube's auto-translation counts), from a file you found or
opened, or from the translator, which works about two minutes ahead of the video. Keep it visible, or show it only on
hover or when paused, to check yourself. Press `V` to hide it for the current video.

![English subtitles with the Russian translation as a second line](screenshots/second-line.webp)

The transcript (`Shift+T`) lists every line of the video with its translation. Click a line to play from it, or search
in both languages.

![The transcript sidebar next to the video](screenshots/transcript.webp)

### Translation services, online or on your device

The translation service (lines and the second line) and the dictionary (hovered words) are chosen separately in the
General tab.

| Service              | Where           | What it does                                                                                        |
| -------------------- | --------------- | --------------------------------------------------------------------------------------------------- |
| Wiktionary (default) | On device       | Meanings with parts of speech for hovered words, in 20 language pairs, downloaded once              |
| Bergamot             | On device       | The engine of Firefox Translations: translates whole lines offline, and words as used in their line |
| Chrome's translator  | On device       | Chrome's built-in Translator API, where the browser has it                                          |
| Ollama               | Your own server | Your own model translates lines, words and expressions in context                                   |
| Google Translate     | Online          | Words, lines and the second line, with no setup                                                     |
| DeepL                | Online          | Words, lines and the second line                                                                    |
| ChatGPT              | Online          | Lines, words with their meanings, and phrasal verbs and idioms in the context of their line         |
| Bing, Yandex         | Online          | Words and lines                                                                                     |

Pronunciation comes from Google, Youdao, Wiktionary, ChatGPT or the browser's own speech. The Downloaded row of the
General tab shows what's kept on the device and deletes it.

![The General tab of the settings](screenshots/settings-general.webp)

### Subtitles found online

No subtitles, or not in the language you need? Search for them right in the player and load them as the main line or
the second line:

- [OpenSubtitles](https://www.opensubtitles.com) works with no setup; signing in gives more downloads a day
- [Addic7ed](https://www.addic7ed.com) (through Gestdown)
- [SubDL](https://subdl.com), [SubSource](https://subsource.net) and [Jimaku](https://jimaku.cc) (anime) with your own free key

The extension finds the title, season and episode of what's playing, puts the service's own release first and syncs
the file to the video's track automatically (shifts up to a minute and the 25 ↔ 23.976 fps difference). The file is
kept on the device, so it loads again without a download, and on the next episode of a show the extension offers the file from the same source and release group.

You can also open your own `.srt`, `.vtt`, `.ass` or `.ssa` file in the settings or drop it on the player (with
`Shift` for the second line).

![The Find subtitles sheet with three releases of an episode](screenshots/find-subtitles.webp)

### AI subtitles

For videos without subtitles, pick **AI subtitles** in "Subtitles from": Whisper writes them from the video's audio
right in the browser, ahead of playback. The speech model is downloaded on first use. For DRM-protected video, press
**Listen to this tab** in the extension's popup.

### Known words

Set your level (a CEFR level, a one-minute check, or "I'll mark words myself") and the subtitles color the words you're
learning orange and underline the ones that are new to you. The Words tab shows how much of the episode you already
know; press "All are known" when you finish an episode. Words are counted by their dictionary form ("went" → "go"),
with frequency lists for English, Russian, Spanish, German, French, Italian, Portuguese and Dutch.

![A learning word in orange and the popover of a new word with its level](screenshots/words-popover.webp)

Saved words keep their meaning and the lines they were said in, linked back to the moment in the video. Review the due
ones as flashcards, export them to CSV or import a list of words you already know.

![The Words tab: you know 88% of this episode](screenshots/words-tab.webp)

### Export words to learning services

- [Anki](https://apps.ankiweb.net/) (through [AnkiConnect](https://ankiweb.net/shared/info/2055492159))
- [LinguaLeo](https://lingualeo.com)
- [Puzzle English](https://puzzle-english.com)

Pick the service in the settings and press ➕ next to a translation. For LinguaLeo and Puzzle English you need to be
signed in to the service in the same browser.

An Anki card keeps the word with its translation and part of speech, and can also keep the line it came from with the
word in bold, the line's translation, the frame on screen, the line's sound cut from the video and a link back to the
moment. Adding the word again from another line puts the new line on the card and keeps earlier ones as examples.
"Read from Anki" marks words Anki shows 21 days apart or more as known.

### Navigation

| Key                        | Action                                                                |
| -------------------------- | --------------------------------------------------------------------- |
| `←` / `→`                  | Previous / next line, or 5 seconds when the next line is further away |
| `Alt` (`Option`) + `←`/`→` | Previous / next line, however far it is                               |
| `↓`                        | Repeat the current line                                               |
| `G` / `H`                  | Show subtitles 0.25 s earlier / later (`Shift` for a whole second)    |
| `Shift+T`                  | Transcript                                                            |
| `V`                        | Hide or show the second line                                          |
| Hold `R`                   | Reveal a second line hidden until hover or pause                      |
| `Shift` + click            | Pick words to translate together                                      |

The subtitle progress bar under the player shows where every line is; click it to jump there.

### Subtitle settings

Change the size, background and delay of the subtitles, drag them anywhere on the player, turn on auto pause at the end
of every line, and pick where they come from: the player, a file found online, your own file or AI subtitles.

![The Subtitles tab of the settings](screenshots/settings-subtitles.webp)

### Highlight spoken word (experimental)

The word being said lights up in the subtitles. Its timing comes from the subtitles themselves (YouTube's
auto-generated captions, timed WebVTT), the video's auto-generated captions, Yandex, Whisper or wav2vec2 run on the
device, or an estimate fitted to the speech. Turn it on at the end of the Subtitles tab.

### Netflix

All audio tracks and subtitles of a title are shown, regardless of your region.

## Build

1. Install node 20+
2. Clone repo `git clone git@github.com:Nitrino/easysubs.git`
3. Go to folder and install dependencies `cd easysubs && pnpm i`
4. Build extension `pnpm build` (`pnpm build:firefox` for Firefox)

## Playground and tests

`pnpm playground` opens http://localhost:5180: a local video player with sample subtitles that runs the extension code
from `src/` with hot reload, so features can be tried without building the extension or opening a streaming service.
The Inspector window switches between live translation services and an offline mock, loads your own video and subtitle files,
and logs every message sent to the background script.

Its Screenshot section makes marketing images with a transparent background: pick a size (player only, Chrome Web
Store, marquee, website, social), a window or full-bleed frame, the scale and whether to show the player controls, then press Capture or ⌥S. ⌥S keeps
a hovered word's translation open. The dev server renders the page in headless Chromium at the exact size and saves
the PNG to `playground/screenshots/`. The screenshots in this README were made there.

For screenshots on real footage, `pnpm playground:movies` downloads the open movie
[Sprite Fright](https://studio.blender.org/films/sprite-fright/) with English, Russian, Spanish and German subtitles;
pick it in the Inspector's Video menu. It's licensed CC BY 4.0: credit "Sprite Fright © Blender Studio, CC BY 4.0"
next to published images.

The offline mock translates the playground's subtitles from `playground/fixtures/translations` (every direction
between English, Russian, Spanish and German), so screenshots and tests show real translations without network access.
After subtitles change, `pnpm playground:translations --write-missing` lists the words and lines to translate.

`pnpm test:e2e` runs the Playwright tests from `e2e/` against the playground (offline mock, no build needed);
`pnpm test:e2e:ui` opens them in Playwright's UI mode. Run `pnpm exec playwright install chromium` once beforehand.
`pnpm test` runs the Vitest unit tests of the models, utils, learning services and background script. See
[TESTING.md](TESTING.md) for both suites.

## Contributing

We are open to community help.  
To report a bug or suggest a feature, create an [issue](https://github.com/Nitrino/easysubs/issues) and describe it in detail.

You can also implement the feature you want and send a [pull request](https://github.com/Nitrino/easysubs/pulls). We recommend discussing the feature in the issue tracker before implementation. This will help reduce your time.

## Credits

- Dictionaries, phrasal verbs and idioms: [Wiktionary](https://www.wiktionary.org) through [kaikki.org](https://kaikki.org) (CC BY-SA 4.0)
- Word frequency lists: [hermitdave/FrequencyWords](https://github.com/hermitdave/FrequencyWords) (CC BY-SA 4.0)
- On-device translation: [Bergamot](https://browser.mt) and Mozilla's [Firefox Translations models](https://github.com/mozilla/firefox-translations-models) (MPL-2.0)
