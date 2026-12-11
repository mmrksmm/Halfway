# Halfway

**Tagline (Devpost "elevator pitch", max 200 characters):**
A few taps become a full sentence, in your own style and a natural voice. Free, private AI that runs on the device, for people who lost their words after a stroke.

**Track:** SHIP — The Buildathon

---

## Built during FRONTIER//26

The first prototype was built from 28 November to 1 December, before the event (details in the
Disclosure at the end). During the event I:

- tested it on a phone with random, unrelated word combinations and fixed everything that broke:
  the AI reading "hot" as flirting, asking the other person about the user's feelings, or answering
  like a chat assistant, and the instant engine dropping words;
- added **phrase memory**: Halfway learns the sentences a person chooses often and offers them first;
- added **one-tap choices**: "Coffee or tea?" turns Yes / No into Coffee / Tea;
- measured the engine on every word combination and the AI filter on a real model (numbers below);
- grew the test suite from 58 to 92 tests.

## Inspiration

Daniel understands every word his wife says. He just can't answer.

That is everyday life with **aphasia**, a language disorder that usually follows a stroke. More than
**2 million people in the US alone** live with it, about **180,000 more** every year, and roughly
**one in three strokes** causes it (National Aphasia Association). Thinking is intact; finding and
producing words is not.

The standard tools are picture grids and text-to-speech boards (AAC). They help, but they are slow:
AAC users typically communicate at **10–16 words per minute, versus 140–150 for speech**
(Yusufali et al., 2023). A conversation partner waits, the moment passes, and many people simply
stop trying. The best-known AAC app costs about **$250**.

Recent research prototypes show that language models can turn fragments into sentences for people
with aphasia (R-SPEAK, JMIR 2026; Aphasia-GPT, 2024). We wanted to make that idea something a family
can open in a browser tonight: **free, private, offline, and sounding like a real person.**

## What it does

Halfway meets the person halfway.

1. **Hear.** The other person speaks (or a carer types what they said).
2. **Hint.** The person taps one or two words, for example *bad* + *leg*. Words are grouped by the
   Fitzgerald colour key that speech therapists already use.
3. **Say it.** Halfway offers three complete sentences in different tones: direct, softer, and
   "like me" (in their own style and sayings). One tap speaks it aloud in a natural voice.

> Anna: "How did you sleep last night?"
> Daniel taps *bad* + *leg*
> Halfway: "Badly. My leg hurt all night." · "Not so well, my leg kept aching." · "My leg is giving me trouble again."

Also included:
- **Knows who you are talking to.** Pick Anna (wife), Max (son) or Dr. Lee and the tone adapts.
- **Personal.** Family describes how the person talks: jokes a lot, short and direct, favourite sayings.
- **Learns their words.** When someone chooses the same sentence twice for the same hints, Halfway
  remembers it on the device and offers it first next time, marked "Your usual". It can be forgotten
  in one tap in Settings.
- **Natural voice.** A neural voice runs on the device. Phrases on screen are prepared in advance,
  so a tap plays instantly, and they are remembered between visits.
- **Always there:** Yes / No / Wait a moment, an Urgent screen (pain, bathroom, hard to breathe…),
  and spelling a word when no tile fits.
- **One-tap choices.** When the other person asks "Coffee or tea?", Yes and No become Coffee and
  Tea, because neither yes nor no answers that question.
- **Accessible by design:** 64 px+ targets for one hand or tremor, at most three choices, no menus
  in the conversation screen, Atkinson Hyperlegible type, high contrast, light and dark themes.
- **Private and offline.** No account, no server. Profile, conversation, models and voice all stay
  in the browser. After the first load it works without internet.

## What makes it different

Many AAC tools now use AI to expand words into sentences. Halfway differs in five ways:

- **Nothing leaves the device, ever.** There is no cloud fallback and no server: the model, the
  voice, the profile and the conversation all stay in the browser.
- **It answers before any AI loads.** The instant engine needs no download and no GPU, so a
  reply is on screen the moment a word is tapped, on any phone.
- **It speaks as this person, to this person.** Replies depend on who they are talking to (wife,
  son, doctor) and on how they talk, including their own sayings.
- **It refuses to put words in their mouth.** Every AI sentence goes through a filter, and the first
  card is always a reply that is sure to use the words they tapped.
- **It learns their usual sentences**, on the device, and can forget them in one tap.

## How we built it

Halfway is a static web app (installable PWA) with no backend.

- **Instant mode (rule-based, any device).** A small engine composes sentences from the hint
  categories (feelings, body, actions, things, places, people). Every hint group adds its own clause,
  so no hint is ever dropped, and related hints become one idea: *sleep* + *go* is "I want to go to
  bed", *help* + *bathroom* is "Could you help me get to the bathroom, please?". It works
  immediately, with nothing to download.
- **On-device AI (optional).** [WebLLM](https://github.com/mlc-ai/web-llm) runs Qwen 2.5 (0.5B or
  1.5B) or Llama 3.2 3B on the GPU through WebGPU, in a Web Worker. We tuned for speed on modest
  hardware: a short prompt with one worked example, replies as three numbered lines instead of JSON
  (about half the tokens), streaming so each sentence appears as soon as its line is done, an early
  stop after the third line, a warm-up run when the model loads, a short pause so rapid taps become
  one request, and stale requests are interrupted. On our test laptop the model answers in about
  4 seconds (first sentence after about 3), while instant suggestions are on screen immediately.
  The voice queue pauses while the model thinks, because both compete for the CPU.
- **Quality filter.** Small models sometimes answer as the wrong person, ramble, or ignore a hint.
  For someone who cannot correct a sentence by speaking, a wrong sentence is worse than a plain one,
  so every AI reply is checked: it must use every hint (a feeling in its own word or a close one),
  stay short and finished, not repeat the question, not narrate, not speak as a chat assistant, not
  put the person's feelings on the other person ("Anna, are you bored?"), and not swap roles ("Would
  you like some tea?"). Rejected replies are replaced with instant ones, and the first card is always
  the instant reply that is sure to use every hint: AI adds variety below it.
- **Natural voice.** [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) via kokoro-js and
  ONNX Runtime Web (WebAssembly, multi-threaded where the host sends cross-origin isolation headers). A priority queue
  prepares the visible phrases first, a tapped phrase jumps the queue, stale phrases are dropped,
  and audio is persisted in Cache Storage so common phrases are instant next time.
- **Test-driven.** 92 automated tests cover the sentence engine, prompt building, output parsing,
  the quality filter and the audio queue, including real bad replies collected from the model. A
  benchmark page measures model latency and quality.

## Challenges we ran into

- **Small models, real stakes.** The 0.5B model is fast enough for conversation but often got the
  perspective wrong ("Anna, how did you sleep?"). Prompt work alone was not enough; the quality
  filter plus the instant engine as a safety net made the experience trustworthy.
- **Latency.** Our first AI version took 9–26 seconds per answer. Streaming, plain-line output, a
  shorter prompt, warm-up and coalescing taps brought it to about 4 seconds.
- **The voice is the person.** Mixing a robotic fallback voice with the natural one felt like two
  different people talking. We redesigned the audio pipeline so the same voice is always used, and
  prepared in advance where possible.
- **Random words, real people.** Testing on a phone with random, unrelated hints (*hot* + *bored*,
  *sleep* + *go*) showed the small model reading "hot" as flirting, asking the partner about the
  person's own feelings, or answering like a chat assistant, and the instant engine dropping hints.
  We collected those cases as tests and fixed them one by one.
- **Running in a browser.** WebGPU availability varies by device; multi-threaded WebAssembly needs
  cross-origin isolation headers. Everything degrades gracefully to instant mode and the device voice.

## Accomplishments that we're proud of

- A complete, working flow: hear, hint, speak, in three taps, with no account and no server.
- **Measured, not just claimed.** We ran the instant engine on all 56 board words and every pair of
  them (1,596 combinations): every combination gets three different sentences, in 0.06 ms on
  average and under 1 ms at worst. Of the 1,683 sentences built from content words (body, things,
  places, people), 96.5% use the exact word tapped; the rest say it in the person's own words
  ("I need the loo" for *bathroom*).
- **The filter earns its place.** We ran the default 0.5B model on 30 everyday situations. It wrote
  83 sentences and the filter rejected 57. Checked by hand, 49 of those were real errors: questions
  back to the other person ("How was your physio?"), the wrong person speaking, or nonsense ("Could
  we talk about the bed?"). The other 8 were fine sentences that left out a word the person had
  tapped. In 13 of the 30 situations nothing survived, and the person still got three instant
  sentences. The run also caught one filter bug ("I'd love to go" was read as a pet name), now fixed
  and covered by a test. Median time on our laptop: first sentence in 2.0 s, all three in 3.2 s.
- Natural voice that plays in a few milliseconds for prepared phrases.
- A design that treats the user as an adult: calm, legible, dignified.

## What we learned

- For assistive tech, **predictability beats cleverness**. A filter that says "no" to the AI is a feature.
- Perceived speed is a design problem: streaming the first sentence matters more than total time.
- Small open models in the browser are now genuinely usable, if the product is built around their limits.

## What's next

- Test with people with aphasia and speech and language therapists, and measure words per minute.
- More languages (the voice model and the open LLMs already support several).
- Picture symbols alongside words, and photos carers add (the real mug, the real garden).
- Switch scanning for people who cannot tap.
- Voice banking: let people use a voice close to their own.

## Built with

javascript · html · css · webgpu · webassembly · web-workers · webllm · qwen2.5 · llama-3.2 ·
kokoro-82m · kokoro-js · transformers.js · onnx-runtime-web · web-speech-api · service-worker · pwa

## Try it

- **Video:** https://youtu.be/mTdxhG4OAv0
- **Live demo:** https://mmrksmm.github.io/Halfway/
- **Source code:** https://github.com/mmrksmm/Halfway
- Works best in the latest Chrome or Edge on a laptop or Android tablet. Instant mode and the natural
  voice work without a GPU; the optional AI model needs WebGPU.

## Disclosure

- **When the work was done:** the first prototype (design concept, instant engine, on-device AI, interface, voice)
  was built between 28 November and 1 December 2026, before the event started on 4 December, together with the
  tests, the demo video, the deck and this write-up. During the event (9–10 December) I tested the
  app on my phone with random, unrelated hint combinations and had everything I found fixed: AI
  replies that read "hot" as flirting, asked the other person about the user's own feelings, used pet
  names, stopped mid-sentence or answered like a chat assistant are now filtered out; the first card
  is always an instant reply that uses every hint; the instant engine no longer drops hints and joins
  related ones into one sentence ("sleep + go" → "I want to go to bed", "help + rest" → "Could you help me lie down?"); the "they said" field no
  longer cuts off long questions on a phone. I also added a new feature: Halfway now learns the
  sentences a person chooses often and offers them first, on the device only, and they can be
  forgotten in one tap in Settings. Either-or questions ("Coffee or tea?") now turn Yes / No into
  the two options. Tests grew from 58 to 92. The commits dated 9–10 December in the repository
  show these changes.
- **AI assistance:** most of the code, the tests, this write-up, the deck and the demo video were produced
  with Claude (Anthropic) under my direction. I chose the problem from options Claude proposed, directed the product and design,
  tested the app and asked for fixes. The voices in the video are synthetic (Kokoro-82M); Daniel and
  his family are fictional.
- **Third-party components:** WebLLM (Apache-2.0), Qwen 2.5 (Apache-2.0) and Llama 3.2 (Llama 3.2
  Community License) models, kokoro-js and Kokoro-82M (Apache-2.0), Transformers.js / ONNX Runtime
  Web (Apache-2.0 / MIT), Atkinson Hyperlegible font (SIL OFL), Web Speech API.
- The app is a communication aid, not a medical device, and gives no medical advice.

## Sources

- National Aphasia Association — How common is aphasia? https://aphasia.org/faq-list/how-common-is-aphasia/
- Yusufali et al., 2023 — Bridging the communication rate gap (AAC 10–16 wpm vs 140–150 wpm speech).
  https://staffwww.dcs.shef.ac.uk/people/S.Goetze/papers/2023_Yusufali_HCII_Bridging_the_Communication_Rate_Gap_Enhancing_Text_Input_for_Augmentative_and_Alternative_Communication__AAC_.pdf
- Proloquo2Go price on the US App Store ($249.99, checked November 2026). https://apppricinglab.com/app/apple/308368164
- R-SPEAK, JMIR 2026. https://www.jmir.org/2026/1/e93518/PDF
- Aphasia-GPT, BYU 2024. https://scholarsarchive.byu.edu/facpub/8764

---

## Judging criteria map

| Criterion | Weight | Where it is shown |
|---|---|---|
| Problem identification and relevance | 15% | Inspiration (sourced numbers), video 0:00–0:40, deck slides 2–3 |
| Innovation and originality | 20% | What makes it different; on-device AI + personal style + natural voice in a browser; quality filter; deck slides 6 and 8 |
| Technical implementation and functionality | 25% | How we built it, measured results, 92 tests, benchmark page, live demo, deck slides 6–7 |
| Practical application and impact | 20% | Free, no account, offline, accessible design; What’s next; deck slides 9–10 |
| Presentation and demonstration | 20% | 1:41 video with captions, real screen recording, deck, screenshots, one-click live demo |
