# JanSahayak: final demo deck

One HTML file that holds the slides, the real app and an X-ray of what happens inside each request. It works offline.

## Open it

1. Double-click `index.html`. It opens in Chrome or Edge with no server and no internet.
2. Press **F** for full screen, then **→** to start.
3. Projecting? Set the display to *Extend*, press **P** to open the presenter window (allow pop-ups), and drag that window to the laptop screen.

The deck scales to any screen size. It is designed for 16:9.

## Keys

| Key | What it does |
|---|---|
| → / Space / PgDn | next step (each slide builds in steps) |
| ← / PgUp | previous step |
| **P** | presenter window: notes for the current step, the next slide, time spent and pace |
| **N** | notes strip at the bottom of the main screen |
| **O** / Esc | overview of all slides; click one to jump to it |
| **S** | short mode: skips the 3 optional slides (about 9.5 min instead of 10.3) |
| **R** | restart the app demo on the current slide |
| **B** | black screen |
| **T** | reset the timers |
| digits + Enter | jump to a slide, e.g. `21` Enter for the backup slides |
| **H** | help |
| Home / End | first / last main slide |

You can also open a link with `#slide.step` at the end, e.g. `index.html#3.8`.

## Run of show (about 10 min 20 s, or about 9 min 30 s in short mode)

| # | Slide | Time | Speaker |
|---|---|---|---|
| 1 | Meet Ramesh: the problem | 0:40 | A |
| 2 | JanSahayak | 0:25 | A |
| 3 | Inside one request: the app + X-ray, 14 steps | 2:30 | B |
| 4 | Four hard messages: Hindi, Aadhaar, injection, off-topic | 0:50 | B |
| 5 | **The graded question:** how do you get reliable answers from a small 8B model? | 0:35 | C |
| 6 | The architecture | 0:25 | C |
| 7 | One prompt vs agents | 0:35 | C |
| 8 | How an 8B model breaks | 0:35 | C |
| 9 | Structured output | 0:25 | C |
| 10 | The documents | 0:20 | D |
| 11 | Chunk size experiment *(optional)* | 0:20 | D |
| 12 | Hybrid search | 0:25 | D |
| 13 | Measure retrieval alone *(optional)* | 0:15 | D |
| 14 | The gold set | 0:20 | D |
| 15 | Results | 0:25 | D |
| 16 | Observability | 0:15 | D |
| 17 | Defence in depth | 0:20 | D |
| 18 | Privacy, people, serving *(optional)* | 0:15 | D |
| 19 | Limits and next | 0:15 | D |
| 20 | Close | 0:10 | A |
| 21–27 | Backup for questions: the 7 small-model moves, brief map, robustness, rules engine, follow-ups, the 7 failures, key terms | – | any |

Why slide 5 matters: the brief says *"What did we do to compensate for a small model?" is a graded section*. We show the app first, then answer that question using what the audience just saw.

**Speakers.** A opens and closes, and drives the laptop for everyone, so nobody passes a clicker around. B runs the demo, the most important 3 minutes, so give it to whoever knows the app best. C covers the small-model lessons and D covers knowledge, proof and trust. Swap the letters for names. If we are told we have less than 10 minutes, press **S** before slide 1.

The script for every step is in the presenter window (**P**) and the notes strip (**N**). The `[n]` markers show which key press each line goes with.

## About the demo: what to say

The course AI endpoint (Qwen3-8B and the embedding API) stopped accepting connections on 10 December, from our laptops and from Render alike. So the app on slides 3–4 is our real React app replaying a **real recorded run from 27 November**. Say it plainly, once, at slide 3:

> "The course model server has been unreachable since Thursday, so this is our real app replaying a real run we recorded on 27 November. The answers, sources and trace numbers are exactly what the system produced then."

The pill at the top of the screen says the same thing. How the replay is made:

- `tools/make_replay.py` runs our real backend: router, rules engine, hybrid search with the reranker, critic and follow-up picker.
- Only the two AI calls are fed the outputs Qwen3-8B gave in the recording.
- The rebuilt result matches the recording exactly: the same cards, sources, search ranks and follow-ups.
- Timings, token counts and trace ids are the recorded ones.

If the endpoint comes back before the demo, the live site still works as before, but stick to the deck: it can't time out on stage.

## Rebuild (only if something changes)

From the repo root:

```
py capstone/presentation/tools/get_fonts.py                        # once: fonts for offline use
backend/.venv/Scripts/python capstone/presentation/tools/make_replay.py   # data/replay.js from the backend
py capstone/presentation/tools/build_app.py                        # app/index.html from frontend/ (needs npm deps)
```

## Files

| Path | What it is |
|---|---|
| `index.html` | all slides and the presenter notes (`<aside class="notes">`) |
| `deck.js` / `deck.css` | the slide engine: steps, keys, presenter window, overview, app bridge |
| `xray.js` / `xray.css` | the X-ray panel and the four stress-test cards |
| `slides.js` / `slides.css` | charts and animations for each slide |
| `app/index.html` | the real app, built into one file, plus the replay layer |
| `data/replay.js` | the recorded turns the app replays |
| `fonts/`, `img/` | local fonts; trace and LangSmith screenshots |
| `slides.pdf` | every slide fully built, as a backup if the laptop or browser fails |

## Demo-day checklist

- [ ] Copy this whole folder to the presenting laptop (it needs its subfolders) and open `index.html` there once.
- [ ] Chrome or Edge, zoom at 100%, notifications off, laptop on charge.
- [ ] Click through the whole deck once at the venue, including slide 3 with all 14 steps.
- [ ] Test **P** on the projector setup.
- [ ] If anything looks stuck, press **R** on the demo slide, or ← then →. Stepping back on the demo rebuilds that step's screen.
- [ ] The app inside the deck ignores mouse clicks and typing on purpose: the deck drives it, so a stray click can't take the keyboard away.
- [ ] Keep `slides.pdf` on a USB stick as the last resort.
