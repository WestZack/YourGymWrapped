# Gym Wrapped (instructions for Codex and other coding agents)

When the user says "run my Gym Wrapped", "gym wrapped", or hands you a workout export CSV (Strong, Hevy, Fitbod or similar), follow `SKILL.md` in this folder. In short:

1. If they attached nothing, show them the short guide first: `node scripts/gym.mjs --guide`.
2. Run `node scripts/gym.mjs "<export.csv>" --name <first name>`. Add `--unit kg` if they log in kilograms and the file does not say.
3. Read `gym-wrapped-<year>.json` in the output folder, give a short teaser without spoiling the reveals, and tell them the page path.

If they send notes or photos instead of a file, follow "Notes or photos instead of an export" in `SKILL.md`: turn them into a `date,exercise,weight,reps` CSV, confirm it with them, then run.

Rules: read-only, never upload their data anywhere, and confirm before using a file you found on your own.
