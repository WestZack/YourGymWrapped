---
name: gym-wrapped
description: Use when someone says "gym wrapped", "/gym-wrapped", "run my Gym Wrapped", "my year in the gym", "my lifting wrapped", or drops in a workout export from Strong, Hevy, Fitbod or any workout log CSV and asks for a Spotify Wrapped style recap. Builds a tap-through story page with music, a quiz, a flip card for their top lift, PRs, a gym personality and a shareable 1080x1920 card. By @zack.sta. Nothing is uploaded.
argument-hint: [export.csv ...] [--year 2026] [--name Alex] [--unit lb|kg]
---

# Gym Wrapped

One command turns a workout log into a Spotify Wrapped style story, then a share card to post. It works the same in Claude Code and in Codex. Everything runs on their computer: no API key, no install, no upload.

## Walk them through it

Most people arrive by pasting one line that says to download this repo and make their Gym Wrapped. They may never have used a tool like this. Lead them, one step at a time, in plain words:

1. Say in one line what this is: their year in the gym as a story they tap through, like Spotify Wrapped, built on their own computer.
2. Show the short guide below, so they see what to hand over and how it works.
3. Ask how they track workouts (Strong, Hevy, Fitbod, another app, a notebook or notes), their first name, and lb or kg.
4. Tell them exactly where to tap to export from their app (the guide has it). If they use a notebook or notes, ask them to paste the notes or send photos, and follow "Notes or photos instead of an export" below.
5. When they say the file is ready, find it in Downloads, say which file you found, and confirm before using it.
6. Build it, then give the short teaser and the page path. Tell them to turn the sound on and tap through.

The short guide (it is also what `--guide` prints):

> **Gym Wrapped: your year in the gym.**
> 1. **Export your workouts** from your tracking app.
>    Strong: Profile > Settings > Export Data.
>    Hevy: Profile > Settings > Export & Import Data > Export Workouts.
>    Fitbod: Log > Settings > Export Workout Data.
>    Anything else: any CSV with date, exercise, weight and reps columns works.
>    No app: paste your notes or send photos of your notebook, and it gets typed up for you.
> 2. **Hand over the file.** Drop the CSV into this chat, or leave it in your Downloads folder.
> 3. **Say "run my Gym Wrapped".** The page is built on this computer and opens in your browser.
>
> Nothing is uploaded. Turn the sound on.

## Notes or photos instead of an export

Some people log in a notebook or a notes app. If they paste notes or attach photos, read them and write a CSV with the header `date,exercise,weight,reps`, one row per set (a line like "bench 135 3x8" is three rows). Use ISO dates. Leave weight at 0 for bodyweight moves. Ask for the year if the notes do not say, and ask lb or kg. Never guess a number you cannot read: list those lines and ask. Show them the row count and a few sample rows, get a yes, then run the script on that CSV.

## Run it

1. Check Node (18 or newer): `node --version`. If it is missing, tell them to install Node LTS from nodejs.org and stop.

2. Find the export. Use the file they attached or the path they gave. If they say it is in Downloads, look for the newest CSV with exercise and reps columns (Strong names it `strong.csv` or `strong_workouts.csv`, Hevy `workouts.csv`), say which file you found, and confirm before using it.

3. Build it:

   ```bash
   node "<this skill folder>/scripts/gym.mjs" "<export.csv>" --name <their first name>
   ```

   - `--year 2025` builds an earlier year. It defaults to the latest year in the log.
   - `--unit kg` or `--unit lb` when the file does not say (Strong does not). Ask them which they log in if you are unsure. The default is lb.
   - `--out <dir>` changes the output folder (default `~/gym-wrapped/`). `--no-open` skips opening the browser.
   - More than one file is fine, for people who switched apps mid-year.

4. Read `gym-wrapped-<year>.json` next to the page and give a short teaser without spoiling the reveals: workouts, hours, and that a gym personality is waiting at the end. Give the page path and tell them to turn the sound on and tap through.

5. If the script says it ignored the weight on some sets, pass that on in one line. Those are sets logged far above what that exercise normally sees (140 typed as 1400). The reps still count.

## What's in the story

Cover, first workout of the year, days active on twelve little calendars with the longest weekly streak, a guess-the-hours quiz, hours in the gym, sets and reps, top lift as a holographic card that flips, top five lifts, favorite muscle group, go-to workouts, personal records, biggest glow-up, the gym clock, biggest day, the receipts (heaviest set, leg days, chest Mondays and more), this year against last year, the share of weeks they showed up, gym personality, then the closer: total weight lifted as a count-up, turned into blue whales, and the share card in four colors.

Slides without data are skipped. Last year and PRs need history from before this year in the same file, which Strong and Hevy exports include.

Controls: tap right to go forward, left to go back, hold to pause. Arrow keys, space, `p` and `m` work on desktop. `?mute=1` starts muted. `?demo=1` plays sample data. `?slide=hours` (any slide name) opens on one slide and holds it, for filming.

## How the numbers work

- Weight lifted is weight times reps over every set. Bodyweight moves add reps, not weight.
- A PR is a set that beats their best estimated one-rep max on that exercise across the whole file, once they have done the exercise at least twice before.
- Estimated max uses the Epley formula on sets of 12 reps or fewer.
- Workouts left running past 4 hours get that person's typical length instead.
- Muscle groups come from the exercise name. Unusual names land in "Other".

## Privacy

Reads only the file they hand over. Read-only. Nothing leaves the computer. The page only reaches out for its fonts. The share card shows totals, top lifts and the heaviest set, nothing else.

## Files

- `scripts/gym.mjs`: reads the export, computes the stats, writes the JSON and the page. `--guide` prints the short guide.
- `assets/template.html`: the story player, music engine and share card. The data is inlined, so the output is one self-contained HTML file.
- `examples/`: demo page, stills, share card and a sample export to try it with.
