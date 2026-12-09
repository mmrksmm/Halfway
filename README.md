# Halfway

**A few taps become a whole sentence, in your own style and a natural voice.**
Free, private AI that runs on the device, for people who lost their words after a stroke (aphasia).

**Try it:** https://mmrksmm.github.io/Halfway/ (latest Chrome or Edge)

![Halfway conversation screen](submission/screenshots/2-coffee-or-tea.png)

The other person speaks. The person taps one or two hint words (`bad` + `leg`). Halfway offers
three full sentences in different tones ("Badly. My leg hurt all night."). One tap speaks it aloud.

## Features

- **Instant suggestions** on any device, no download. Every reply uses every hint word.
- **On-device AI (optional):** Qwen 2.5 / Llama 3.2 through WebLLM and WebGPU, downloaded once,
  then free, private and offline. Streams each sentence; stale requests are interrupted.
- **Quality filter:** AI replies that ignore hints, ramble, repeat the question, narrate or swap
  roles are dropped and replaced by instant ones.
- **Natural voice:** Kokoro-82M runs in WebAssembly (~90 MB once). Phrases on screen, Yes/No and
  urgent phrases are prepared in advance and remembered between visits, so a tap plays at once.
- **Personal:** the person's style, sayings and the people around them shape every sentence.
- **Always there:** Yes / No / Wait, an Urgent screen, spelling a word.
- **Accessible:** 64 px+ targets, at most three choices, Fitzgerald-key colours, Atkinson
  Hyperlegible, light and dark themes, installable PWA, works offline.

## Run locally

```
py tools/serve.py 5173
```

Open http://localhost:5173 in the latest Chrome or Edge.

- Tests: http://localhost:5173/tests/ (68 tests, run in the browser)
- Model benchmark: http://localhost:5173/tests/bench.html?model=Qwen2.5-0.5B-Instruct-q4f16_1-MLC
- Demo links open a ready scene, e.g.
  `/?heard=How%20did%20you%20sleep%3F&hints=bad,leg&partner=Anna&tab=body` or `/?open=urgent`

## Deploy

It is a static site: no build step, no server code. Serve it with these two headers so the voice
model can use several CPU threads (about 1.4× faster):

```
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: credentialless
```

`_headers` (Netlify, Cloudflare Pages) and `vercel.json` (Vercel) already set them. Without them
(for example GitHub Pages) everything still works, the voice is just slower to prepare.

## Structure

| Path | What it is |
|---|---|
| `src/engine/fallback.js` | Instant sentence engine |
| `src/engine/context.js` | Prompt for the on-device model |
| `src/engine/parse.js`, `quality.js`, `merge.js` | Parse, filter and combine model replies |
| `src/engine/llm.js`, `llm-worker.js` | WebLLM in a web worker |
| `src/voice/` | Kokoro voice worker, audio queue/cache, persistent store |
| `src/app.js` | The interface |
| `tests/` | Browser test runner and benchmark |
| `submission/` | Devpost text, video script, screenshots |
| `video/` | The demo video as code ([Remotion](https://www.remotion.dev)): `cd video && npm install && npm run render` |
| `.claude/skills/` | Claude Code skills used to build it (grill-me, tdd, frontend-design, pitch-deck) |

## How this was built

Halfway was built by one person working with an AI coding assistant, Claude (Anthropic), in
Claude Code. We want to be clear about who did what:

- **Me:** chose to take part, picked aphasia from the options we explored, made the product and
  design decisions, reviewed every version, found problems while testing (for example, hint words
  being ignored and the robotic voice) and asked for them to be fixed, and prepared the submission.
- **Claude:** proposed and researched the idea, wrote most of the code, the tests and the
  documentation, and produced the demo video and the deck under my direction.

Commits carry a `Co-Authored-By: Claude` line for this reason. Work done during the FRONTIER//26
event (4–11 December 2026) is listed in the Devpost write-up.

## Credits and disclosure

Built with WebLLM (MLC AI), Qwen 2.5 and Llama 3.2 open models, kokoro-js and the Kokoro-82M voice
model, Transformers.js / ONNX Runtime Web, the Web Speech API and the Atkinson Hyperlegible font.
Code written with AI assistance (Claude by Anthropic). Halfway is a communication aid, not a
medical device. MIT licence.
