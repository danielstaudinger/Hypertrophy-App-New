# FORGE 2

Hypertrophy training PWA — double progression, template-based plans, Liquid Glass UI. Local-first: all data lives in the browser, no accounts, no server.

## Deploy to GitHub Pages (once)

1. Push this folder to your **Hypertrophy-App** repo (replacing the old contents):
   ```bash
   git init && git add -A && git commit -m "FORGE 2"
   git remote add origin git@github.com:danielstaudinger/Hypertrophy-App.git
   git push -f origin main
   ```
2. In the repo: **Settings → Pages → Source → GitHub Actions**.
3. Done. Every push to `main` now runs the tests, builds, and deploys to
   `https://danielstaudinger.github.io/Hypertrophy-App/`.

> Renamed the repo? Change one line: `FORGE_BASE` default in `vite.config.ts` (or set the env var in the workflow).

Local dev: `npm install`, then `npm run dev`. Tests: `npm test`.

## How progression works

Simple **double progression**, per exercise:

- Every exercise has a rep window (e.g. bench 6–10) and a working weight.
- Log your reps per set. When **all sets hit the top of the window** at the target weight, the working weight goes up by the exercise's increment (+2.5 kg barbell, +2 kg dumbbells, +5–10 kg machines) for next time — and you build reps back up from the bottom.
- **Stall detection:** two completed sessions at the same weight without total-rep improvement → the exercise gets a "Stalled" badge with a one-tap **deload −10 %** that rounds to the increment. Rebuild from there.
- No fixed week blocks — progression is continuous and per-lift. A "round" is one pass through all plan days.

Extras: auto warm-up ramp on the first compound of the day, plate-per-side math for barbell lifts (20 kg bar), rest timer anchored to wall-clock timestamps (survives the iOS lock screen), est. 1RM via Epley on the Progress tab.

## Importing your FORGE v1 weights

localStorage is scoped per **origin**, not per path — and v1 lived on the same `danielstaudinger.github.io` origin. So on the phone that has your old data: open the deployed v2, create a plan, and in the **Starting weights** step tap **"Import week-1 weights from FORGE v1"**. It scans the old `forge_*` keys, fuzzy-matches exercise names against the new library, and pre-fills the steppers (everything stays editable). Old data is never modified or deleted.

## Data safety

- One versioned state key (`forge2.state`) with a **forward-migration map** — schema changes transform data instead of wiping it (the v1 lesson).
- **Settings → Export backup** downloads the full state as JSON; **Restore from backup** loads it on any device.

## Architecture

```
src/
  domain/      pure TypeScript, fully unit-tested (vitest)
    types.ts         data model
    exercises.ts     ~40-exercise library (ranges, increments, base weights)
    templates.ts     PPL / Upper-Lower / Full-Body, gender-aware slots
    progression.ts   level-ups, stalls, deloads, warm-ups, plates, e1RM
  data/        storage (versioned + migrations), v1 importer, store (reducer)
  ui/          shared components, rest-timer capsule
  screens/     Today · Plans (+ wizard) · Progress · Settings
  styles/      tokens.css (design tokens, dark/light) · app.css
```

No UI libraries, no chart libraries — system font stack (`ui-rounded` → SF Rounded on Apple devices), hand-rolled SVG charts, ~74 kB gzipped total.
