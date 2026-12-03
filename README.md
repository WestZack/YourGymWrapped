# Gym Wrapped

Your year in the gym, as a Spotify Wrapped style story you tap through. By [@zack.sta](https://www.tiktok.com/@zack.sta).

It runs on your own computer. Nothing is uploaded.

<p align="center"><img src="examples/preview.gif" width="300" alt="Gym Wrapped demo">&nbsp;&nbsp;<img src="examples/share-card.png" width="300" alt="Gym Wrapped share card"></p>

![Every slide](examples/overview.jpg)

Everything above is **mock data**, made up for the demo. None of it is anyone's real numbers. Open `examples/demo.html` to tap through it yourself.

## What to do

First, download this repo (green Code button > Download ZIP) and unzip it. Then:

1. **Export your workouts** from your tracking app.
   - Strong: Profile > Settings > Export Data
   - Hevy: Profile > Settings > Export & Import Data > Export Workouts
   - Fitbod: Log > Settings > Export Workout Data
   - Anything else: any CSV with date, exercise, weight and reps columns

   Built and tested on Strong exports. Hevy and Fitbod are read by their column names and have not been run on a real file yet, so if yours comes out wrong, open an issue.
   - No app? Send Claude Code or Codex your notes or photos of your gym notebook. It types them into that CSV for you, shows you, then runs it.
2. **Hand over the file.** Open Claude Code or Codex in this folder and drop the CSV into the chat (or leave it in Downloads).
3. **Say "run my Gym Wrapped".** The page is built on your computer and opens in your browser. Turn the sound on.

## Paste this into Claude Code or Codex

```
Download https://github.com/WestZack/YourGymWrapped and run my Gym Wrapped: read its SKILL.md and follow it.
My workout export is in my Downloads folder. My name is ____.
```

## Or run it yourself

Needs Node 18 or newer.

```
node scripts/gym.mjs "path/to/strong.csv" --name Alex
```

`node scripts/gym.mjs --guide` prints the short guide. `--year 2025`, `--unit kg`, `--out <folder>` and `--no-open` do what they say. Output lands in `~/gym-wrapped/` as one HTML file you can open anywhere.

No export yet? Try it on the sample: `node scripts/gym.mjs examples/sample-strong-export.csv --name Alex`

## What you get

Your first workout of the year, days active, a guess-the-hours quiz, hours in the gym, sets and reps, your top lift on a card that flips, top lifts, favorite muscle group, go-to workouts, personal records, your biggest glow-up, your gym clock, your biggest day, the receipts, this year against last year, how many weeks you showed up, a gym personality, your total weight lifted turned into blue whales, and a 1080x1920 share card in four colors.

## Examples

- `examples/demo.html`: the full story with sample data.
- `examples/slides/`: a still of every slide.
- `examples/share-card.png`: the card people post.
- `examples/guide-message.txt`: the short guide people see when they run it.
- `examples/sample-strong-export.csv`: a made-up log to test with.
- `node examples/make-examples.mjs` rebuilds the stills.

Add `?slide=hours` (or any slide name) to the page address to open straight on one slide and hold it there, which is handy for filming.

## Install as a Claude Code skill

Copy this folder to `~/.claude/skills/gym-wrapped`, then type `/gym-wrapped` in Claude Code.

## Copyright

© 2026 Zack ([@zack.sta](https://www.tiktok.com/@zack.sta)). The Gym Wrapped name, design, slide text and share card are his. The code is MIT licensed, so you can use and change it, but keep the copyright notice and the LICENSE file with any copy. See COPYRIGHT.

## Credit

Made by [@zack.sta](https://www.tiktok.com/@zack.sta). MIT licensed, see LICENSE. An unofficial fan project, not affiliated with Strong, Hevy, Fitbod or Spotify.
