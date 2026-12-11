# CLAUDE.md

Guidance for Claude Code in this repo.

## What this is

A personal, Brilliant-style math trainer for an adult learner who is a programmer and likes finance, and who uses it mostly on a phone. It's a static site for GitHub Pages: no build, no package manager, no dependencies. Plain ES5-style JavaScript in `js/`, CSS inline in `index.html`.

- `js/content.js`: `UNITS` → lessons → steps, and `SKILLS` with problem generators. Most changes go here.
- `js/app.js`: home, lesson player, keypad, spaced review, settings, interactive widgets (`WIDGETS`).
- `js/figs.js`: static figures (`MT.fig`) for any step's `fig` field. See Figures below.
- `js/sync.js`: optional sync through a private Google Sheet. `sync/Code.gs` is the Apps Script receiver, and `sync/SETUP.md` is the user's setup guide.
- `sw.js`: network-first offline cache. `manifest.webmanifest` and `icon-*.png` make it installable.
- `test/content-check.js`: run `node test/content-check.js` after any content change. It runs every generator hundreds of times.

Preview with `python3 -m http.server` from the repo root.

## Teaching approach

- Every idea is tied to money (prices, returns, fees, loans, inflation) and, where it helps, to code (the `code` field, shown by the </> toggle).
- Lessons are short: an explainer, something interactive or a "guess first" question, then questions. Each lesson ends with `{t:"gen"}` steps.
- Each wrong-answer hint (`hints` / `fb`) names the specific mistake (divided by the new price, added percents, used simple interest…). Add one for every common slip.
- Phone first: answers are tapped (choices, keypad, sliders), never typed as text. Questions that need hard arithmetic give the factor (for example "1.07¹⁰ ≈ 1.967").
- The nine planned units are built, plus taxes (Unit 10), bonds (Unit 11), options basics (Unit 12), index funds and fees (Unit 13), mortgages (Unit 14), retirement planning (Unit 15), reading financial statements (Unit 16), exponents and e (Unit 17), valuing a stock (Unit 18), Bayes and updating beliefs (Unit 19), Monte Carlo simulation (Unit 20), Big-O and growth rates (Unit 21), risk, return and the Sharpe ratio (Unit 22), budgeting and debt payoff (Unit 23), credit cards (Unit 24), rent vs. buy (Unit 25), insurance (Unit 26), currency and exchange rates (Unit 27), RESP, FHSA and RDSP (Unit 28), behavioural finance (Unit 29), retirement withdrawals (Unit 30), linear algebra lite (Unit 31), corporate finance (Unit 32), estate planning and wills (Unit 33) and mixed review (Unit 34). Unit 25 states Canadian down payment and default-insurance rules as current with a pointer to CMHC; update them if the rules change. CPP/OAS rules in Unit 15 are stated as current rules with a pointer to Canada.ca; update them if the rules change. Mortgage lessons use a simple monthly rate and say so (Canadian fixed-rate mortgages compound semi-annually). New units go at the end of `UNITS`.
- Tax content (Unit 10) uses made-up example brackets on purpose; never present them as real rates. Rules that change (like the capital gains inclusion rate) are stated as "currently" with a pointer to check current CRA rules.

## Figures

- Any step, hand-written or generated, can have `fig: {k: type, ...}`. It's drawn under the read text or the question. Types are in `js/figs.js`: `grid` (10×10 percent grid, or any size with `total` and `cols`; `on` lists exact cells to fill), `bars`, `split` (one bar in parts), `flows` (cash-flow timeline), `line`, `dots`, `numline` (with jump arcs), `payoff` (option), `table` (statements), `wf` (waterfall), `chain` (boxes joined by operations, with an optional undo arrow), `balance` (equation scale), `tree` (probability branches), `tree2` (two-level frequency tree), `pie`, `bell`, `tiles`, `hist` (vertical histogram), `paths` (many simulated paths, with `bad`, `hl` and `ref`), `rr` (risk-return chart with an optional dashed line). `note` adds a caption.
- A figure on a question must not give away the answer: show the inputs and mark the unknown with "?" (`wf` has `ask: true` for that; `split` has `nopct: true` to hide shares).
- Figures are plain data, so generators build them from their random numbers. The content check renders every one and fails on NaN or undefined.
- A step's `code` is the optional code version of an idea, hidden when the code view is off. `src` is code that is part of the question itself (Unit 21 asks about loops), so it always shows.
- Each step is its own screen, so a question that refers to a chart ("From the chart: ...") must carry that `fig` itself; the previous read step's figure is no longer visible. Don't reuse a figure that shows the answer.
- Mixed review (Unit 34): a skill with a `mix` list (built at the end of content.js from unit ids) draws each question from a member skill. `generate()` in app.js picks the member, weighted toward misses, due reviews and recent misses, from learned skills once there are 3. The question shows a "Unit N · title" tag, and its answer also grades the member skill (`sess.sub`), but only if that skill is already learned. Add a new unit's id to one of the themed mixes; `mix-all` takes every unit automatically.
- Figure text is SVG, so it can't use `<sup>`: use `sup(n)` in `content.js` for superscripts.
- Widgets can reuse figures: `MT.fig({...})` returns markup but drops `note`; use `figN(f)` in app.js to get the figure plus its note.
- Widget names in `WIDGETS` must be unique: a repeated key silently replaces the earlier widget. The content check fails on a duplicate name or a step naming a missing widget.
- Keypad keys act on `pointerdown` (with `click` only for keyboard use), and the page sets `touch-action: manipulation`, so fast repeated taps each count and never trigger double-tap zoom on phones. Keep that for any new tap-heavy controls.

## Ids are saved: don't break them

Unit, lesson and skill ids are stored in progress and in the Sheet. Never rename or reuse them. Add lessons at the end of a unit and units at the end of `UNITS`. Skill ids must match `/^[a-z0-9][a-z0-9-]{0,40}$/`, or the merge drops them. Steps inside a lesson can change freely. Their position only labels log rows.

## Versioning

Scripts load as `js/*.js?v=N`. When you change any of them, bump `N` in `index.html` **and** in `CORE` in `sw.js`, and bump `CACHE` in `sw.js`.

## Sync

- `mergeState()` is identical in `js/sync.js` and `sync/Code.gs`. Change both together. Merging must stay order-independent (per skill the newest `t` wins, lessons keep the earliest `done` and the best score, days take the max).
- The web app URL and `SYNC_KEY` are entered on each device and kept only in that browser. Never put them in the code: Pages sites are public.
- Log fields must match `WORD` in `Code.gs` (letters, digits, `_.:-`). Never log anything typed beyond numbers.
- After changing `Code.gs`, the user pastes it into Apps Script and redeploys as a new version of the same deployment, which keeps the URL.
- localStorage keys (`mt.v1`, `mt.prefs`, `mt.sync`, `mt.queue`, `mt.device`, `mt.sess`): renaming them loses progress on devices.
- `mt.sess` holds the session in progress (its generated steps, position and score so far), saved at every step, so leaving mid-lesson keeps your place. The home screen offers Resume, and tapping that lesson resumes it. `doneAt` marks a step whose answer was already counted, so resuming skips it rather than counting it twice. It is cleared when the session finishes.
- Every question has a "Stuck? Show me how" sheet: a worked example (the same generator with new numbers, or for a fixed lesson question a problem from the lesson's skill) and the lesson's explanation again. A generator's `why` is shown there as the worked solution, so write it as the full calculation, not just the result.
- Lesson style (Unit 1 onward, being rewritten unit by unit): one idea per read screen, terms defined in plain words, and a `we(question, [steps])` worked-example box before each new kind of question. Questions say plainly what they ask for. A generator's `why` lists the steps on separate lines (`<br>`). Don't let a figure or widget on the screen before a question show that question's answer. Rewriting a lesson changes its step positions, which only renames the Sheet's item ids for fixed steps (`lesson.index`); lesson and skill ids stay.
