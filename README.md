# Halfway

After a stroke many people know exactly what they want to say but can't find the words. This is called aphasia. In Halfway you tap one or two words and get whole sentences to choose from. One more tap says the sentence out loud.

Try it: https://mmrksmm.github.io/Halfway/ (latest Chrome or Edge). There is also a [video](https://youtu.be/iJ58bLTCxU4).

![Conversation screen with the question "Coffee or tea?"](submission/screenshots/2-coffee-or-tea.png)

Someone asks "How did you sleep?". The person taps `bad` and `leg`. Halfway offers three sentences in different tones, for example "Badly. My leg hurt all night."

I made it for the FRONTIER//26 buildathon.

## How it works

The first suggestions come from a small set of rules in [`fallback.js`](src/engine/fallback.js). They need no download and appear as soon as a word is tapped, on any phone. No tapped word is dropped.

A language model (Qwen 2.5 or Llama 3.2) can be switched on as well. It runs on the device through WebGPU and adds variety. Small models make mistakes, and a person with aphasia can't easily correct a wrong sentence, so each reply goes through a filter. In a test on 30 everyday situations the model wrote 83 sentences and the filter dropped 57. Checked by hand, 49 of those were real errors and 8 were fine sentences that left out a tapped word.

The voice is Kokoro-82M. It also runs on the device and takes about 90 MB, once.

## Decisions

- The first card is always the rule-based one, because it always covers the tapped words.
- There are at most three choices on the screen, with large buttons, for people who use one hand or have a tremor.
- "Coffee or tea?" turns the Yes and No buttons into Coffee and Tea.
- If someone picks the same sentence twice for the same words, it comes first next time.
- There is no server. The conversation and the profile stay in the browser, and the app works offline after the first load.

## Run it

```
py tools/serve.py 5173
```

Then open http://localhost:5173. The 92 tests run in the browser at http://localhost:5173/tests/.

It is a static site with no build step. If the host sends the two headers from [`_headers`](_headers), the voice is prepared about 1.4 times faster. GitHub Pages can't send them, and everything still works there.

## Files

| Path | What it is |
|---|---|
| `src/engine/` | sentence rules, model prompt, filter, phrase memory |
| `src/voice/` | the voice, its queue and cache |
| `src/app.js` | the interface |
| `tests/` | tests and a model benchmark |
| `submission/` | the buildathon text and screenshots |
| `video/` | the demo video as code ([Remotion](https://www.remotion.dev)) |

## Credits

Made by Iana Marina. I directed the product and the design and tested the app. Most of the code and tests were written with Claude, an AI assistant, under my direction. The [buildathon text](submission/DEVPOST.md) has the details and the sources.

Halfway uses WebLLM, Qwen 2.5, Llama 3.2, kokoro-js with Kokoro-82M, Transformers.js, ONNX Runtime Web and the Atkinson Hyperlegible font. It is a communication aid, not a medical device. MIT licence.
