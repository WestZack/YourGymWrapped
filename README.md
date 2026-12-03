# Gym Wrapped

Your year in the gym, as a Spotify Wrapped style story you tap through. By [@zack.sta](https://www.tiktok.com/@zack.sta).

It runs on your own computer. Nothing is uploaded.

<p align="center"><img src="examples/preview.gif" width="300" alt="Gym Wrapped demo">&nbsp;&nbsp;<img src="examples/share-card.png" width="300" alt="Gym Wrapped share card"></p>

![Every slide](examples/overview.jpg)

Everything above is **mock data**, made up for the demo. None of it is anyone's real numbers. Open `examples/demo.html` to tap through it yourself.

## Quick start: paste one line

You need [Claude Code](https://claude.com/claude-code) or Codex, the versions that can run things on your computer. The regular Claude and ChatGPT chat apps cannot run it.

Open Claude Code or Codex and paste this:

```
Download https://github.com/WestZack/YourGymWrapped and walk me through making my Gym Wrapped. Read its SKILL.md and follow it.
```

That is all you need. It then:

1. Tells you what Gym Wrapped is and shows you a short guide.
2. Asks how you track your workouts, your first name, and pounds or kilos.
3. Tells you exactly where to tap to export from your app.
4. Builds your Wrapped on your computer and opens it in your browser. Turn the sound on.

## Where to get your data

- **Strong:** Profile > Settings > Export Data
- **Hevy:** Profile > Settings > Export & Import Data > Export Workouts
- **Fitbod:** Log > Settings > Export Workout Data
- **Any other app:** any CSV with date, exercise, weight and reps columns
- **No app:** paste your notes or send photos of your gym notebook. It types them up, shows you, then runs it.

Leave the file in your Downloads folder, or drop it into the chat, and say "run my Gym Wrapped".

Built and tested on Strong exports. Hevy and Fitbod are read by their column names and have not been run on a real file yet, so if yours comes out wrong, open an issue.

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
