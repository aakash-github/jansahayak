# JanSahayak: final demo deck

HTML slides that hold the real app and an X-ray of what happens inside each request. Everything works offline.

| File | What it is | Length |
|---|---|---|
| `index_v2.html` | **v2, the short deck (recommended):** 11 slides, no backup slides | about 8 min 20 s |
| `index.html` | v1, the full deck: 20 slides | about 10 min 20 s (9 min 30 s in short mode) |
| `index_script.html` | **the speaker script for v2:** for every slide and every click, what is on screen, what to say, and the idea behind it in simple words, with real snippets | read before the demo |
| `SCRIPT.md` | **the same script as plain markdown, easy to read on GitHub on a phone:** every slide, what to say, what you must know, and an explainer of every core idea at the end | rehearse with it |
| `index_help.html` | our internal guide: every part of the project in short, numbers to remember, likely questions | read before the demo |

Both decks share the same demo and the same engine. The difference is only how much comes after the demo.

## Open it

1. Double-click `index_v2.html` (or `index.html`). It opens in Chrome or Edge with no server and no internet. Keep the whole folder together.
2. Press **F** for full screen, then **→** to start.
3. Projecting? Set the display to *Extend*, press **P** to open the presenter window (allow pop-ups), and drag that window to the laptop screen.

The deck scales to any screen size. It is designed for 16:9. GitHub's website only shows the code: download or pull the folder to run it.

## Keys

| Key | What it does |
|---|---|
| → / Space / PgDn | next step (each slide builds in steps) |
| ← / PgUp | previous step |
| **P** | presenter window: notes for the current step, the next slide, time spent and pace |
| **N** | notes strip at the bottom of the main screen |
| **O** / Esc | overview of all slides (v1: backup included); click one to jump to it |
| **S** | v1 only: short mode, skips the 3 optional slides |
| **R** | restart the app demo on the current slide |
| **B** | black screen |
| **T** | reset the timers |
| digits + Enter | jump to a slide, e.g. `3` Enter for the demo |
| **H** | help |
| Home / End | first / last main slide |

You can also open a link with `#slide.step` at the end, e.g. `index_v2.html#3.8`.

## Run of show, v2 (about 8 min 20 s)

| # | Slide | Time | Speaker |
|---|---|---|---|
| 1 | Meet Ramesh: the problem | 0:40 | A |
| 2 | JanSahayak | 0:20 | A |
| 3 | Inside one request: the app + X-ray, 15 steps | 2:30 | B |
| 4 | Four hard messages: Hindi, Aadhaar, injection, off-topic | 0:50 | B |
| 5 | **The graded question:** reliable answers from a small 8B model (the rule, where the 7 steps run, the proof) | 0:45 | C |
| 6 | Could one big prompt do the whole job? (prompting + how the 8B broke) | 0:40 | C |
| 7 | How we find the evidence: rules, chunks, keywords, meaning, reranker | 0:50 | D |
| 8 | 79 gold questions, every change measured (evaluation + results) | 0:40 | D |
| 9 | Tracing in LangSmith: one request, step by step | 0:30 | D |
| 10 | Everything the Track B brief asked, and the evidence | 0:25 | A |
| 11 | Close | 0:10 | A |

v2 has no backup slides. For questions, use the Q&A in `index_help.html`, or open `index.html`, which still has them. The click-by-click script for these 11 slides is in `index_script.html`.

## Run of show, v1 (about 10 min 20 s)

| # | Slide | Time | Speaker |
|---|---|---|---|
| 1–2 | Meet Ramesh · JanSahayak | 1:05 | A |
| 3–4 | The demo (15 steps) · four hard messages | 3:20 | B |
| 5–9 | The graded question · architecture · one prompt vs agents · how an 8B breaks · structured output | 2:35 | C |
| 10–19 | Documents · chunk size *(optional)* · hybrid search · retrieval alone *(optional)* · gold set · results · observability · defence · privacy *(optional)* · limits | 3:10 | D |
| 20 | Close | 0:10 | A |
| 21–27 | Backup: the 7 small-model moves, brief map, robustness, rules engine, follow-ups, the 7 failures, key terms | – | any |

Why slide 5 matters: the brief says *"What did we do to compensate for a small model?" is a graded section*. We show the app first, then answer that question using what the audience just saw.

**Speakers.** A opens and closes, and drives the laptop for everyone, so nobody passes a clicker around. B runs the demo, the most important 3 minutes, so give it to whoever knows the app best. C covers the small-model lessons and D covers knowledge and proof. Swap the letters for names.

The script for every step is in the presenter window (**P**) and the notes strip (**N**). The `[n]` markers show which key press each line goes with.

## About the demo: what to say

The course AI endpoint (Qwen3-8B and the embedding API) stopped accepting connections on 10 December, from our laptops and from Render alike. So the app on slides 3–4 is our real React app replaying a **real recorded run from 27 November**. Say it plainly, once, at slide 3:

> "The course model server has been unreachable since Thursday, so this is our real app replaying a real run we recorded on 27 November. The answers, sources and trace numbers are exactly what the system produced then."

The pill at the top of the screen says the same thing. How the replay is made:

- `tools/make_replay.py` runs our real backend: router, rules engine, hybrid search with the reranker, critic and follow-up picker.
- Only the two AI calls are fed the outputs Qwen3-8B gave in the recording.
- The rebuilt result matches the recording exactly: the same cards, sources, search ranks and follow-ups.
- Timings, token counts and trace ids are the recorded ones.

The demo steps: 1 Ramesh sends his question · 2–10 the 7 steps inside (search takes 3 presses: lanes, fusion, rerank) · 11–12 what he sees · 13 he taps "Yes": intake needs no AI · 14 the one AI call writes the new answer · 15 a different farmer asks the same question: answered from the cache.

If the endpoint comes back before the demo, the live site still works as before, but stick to the deck: it can't time out on stage.

## Rebuild (only if something changes)

From the repo root:

```
py capstone/presentation/tools/get_fonts.py                        # once: fonts for offline use
backend/.venv/Scripts/python capstone/presentation/tools/make_replay.py   # data/replay.js from the backend
py capstone/presentation/tools/build_app.py                        # app/index.html from frontend/ (needs npm deps)
```

`index_v2.html` reuses most slides of `index.html` as copies: a change to a shared slide (demo notes, title, architecture…) must be made in both files.

## Files

| Path | What it is |
|---|---|
| `index_v2.html` / `index.html` | the slides and the presenter notes (`<aside class="notes">`) |
| `index_help.html` | the internal team guide |
| `index_script.html` | the speaker script for v2 |
| `deck.js` / `deck.css` | the slide engine: steps, keys, presenter window, overview, app bridge |
| `xray.js` / `xray.css` | the X-ray panel and the four stress-test cards |
| `slides.js` / `slides.css` | charts and animations for each slide |
| `v2.css` | the slides that only v2 has (merged lesson, knowledge, evaluation) |
| `app/index.html` | the real app, built into one file, plus the replay layer |
| `data/replay.js` | the recorded turns the app replays |
| `fonts/`, `img/` | local fonts; trace and LangSmith screenshots |
| `slides_v2.pdf` / `slides.pdf` | every slide fully built, as a backup if the laptop or browser fails |

## Demo-day checklist

- [ ] Copy this whole folder to the presenting laptop (it needs its subfolders) and open the deck there once.
- [ ] Chrome or Edge, zoom at 100%, notifications off, laptop on charge.
- [ ] Click through the whole deck once at the venue, including slide 3 with all 15 steps.
- [ ] Test **P** on the projector setup.
- [ ] If anything looks stuck, press **R** on the demo slide, or ← then →. Stepping back on the demo rebuilds that step's screen.
- [ ] The app inside the deck ignores mouse clicks and typing on purpose: the deck drives it, so a stray click can't take the keyboard away.
- [ ] Keep the PDF on a USB stick as the last resort.
