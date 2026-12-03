#!/usr/bin/env node
// Gym Wrapped. Copyright (c) 2026 Zack (@zack.sta). MIT licensed, see LICENSE.
// Gym Wrapped by @zack.sta: turns a workout log export into a tap-through story page.
//
//   node gym.mjs <export.csv ...> [--year 2026] [--name Alex] [--unit lb|kg] [--out <dir>] [--no-open]
//
// Reads CSV exports from Strong, Hevy, Fitbod and anything else with date / exercise / weight / reps
// columns. Everything runs on this computer. Nothing is uploaded. MIT licensed, see LICENSE.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const argv = process.argv.slice(2);
const arg = (name, def) => { const i = argv.indexOf('--' + name); return i === -1 ? def : (argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : true); };
const VALUE_FLAGS = new Set(['--year', '--name', '--out', '--unit']);
const FILES = [];
for (let i = 0; i < argv.length; i++) { if (VALUE_FLAGS.has(argv[i])) { i++; continue; } if (!argv[i].startsWith('--')) FILES.push(argv[i]); }
const OPEN = !argv.includes('--no-open');
const OUT_DIR = path.resolve(String(arg('out', path.join(os.homedir(), 'gym-wrapped'))));
const log = (...a) => process.stderr.write(a.join(' ') + '\n');

const GUIDE = `
Gym Wrapped: your year in the gym, as a story you can tap through.

  1. Export your workouts from your tracking app.
       Strong:  Profile > Settings > Export Data
       Hevy:    Profile > Settings > Export & Import Data > Export Workouts
       Fitbod:  Log > Settings > Export Workout Data
       Other:   any CSV with date, exercise, weight and reps columns works
       No app:  paste your notes or send photos of your notebook, and it gets typed up for you
  2. Hand over the file. Drop the CSV into this chat, or leave it in your Downloads folder.
  3. Say "run my Gym Wrapped". The page is built on this computer and opens in your browser.

  Nothing is uploaded. Turn the sound on.
`;
if (argv.includes('--guide') || argv.includes('--help')) { console.log(GUIDE); process.exit(0); }
if (!FILES.length) { log(GUIDE); process.exit(1); }

// ---------- CSV ----------
function parseCSV(text) {
  if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
  const first = text.slice(0, text.indexOf('\n') === -1 ? text.length : text.indexOf('\n'));
  const delim = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : (first.match(/\t/g) || []).length > (first.match(/,/g) || []).length ? '\t' : ',';
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; continue; }
    if (c === '"') q = true;
    else if (c === delim) { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.length > 1 || (r[0] || '').trim());
}
const num = v => { if (v == null) return 0; const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? n : 0; };
function parseDuration(v) {
  if (v == null || v === '') return 0; const s = String(v).trim();
  if (/^\d+(\.\d+)?$/.test(s)) return Math.round(parseFloat(s) / 60); // plain number: seconds
  let m = 0; const h = s.match(/(\d+)\s*h/i), mi = s.match(/(\d+)\s*m(?!s)/i), se = s.match(/(\d+)\s*s/i);
  if (h) m += +h[1] * 60; if (mi) m += +mi[1]; if (se && !h && !mi) m += Math.round(+se[1] / 60);
  if (!h && !mi && !se) { const p = s.split(':').map(Number); if (p.length === 3) m = p[0] * 60 + p[1]; else if (p.length === 2) m = p[0]; }
  return m;
}
const MON = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
function parseDate(v) {
  if (!v) return null; const s = String(v).trim(); let m;
  if ((m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?/))) return new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 12), +(m[5] || 0), +(m[6] || 0));
  if ((m = s.match(/^(\d{1,2}) ([A-Za-z]{3})[a-z]* (\d{4}),? (\d{1,2}):(\d{2})/))) return new Date(+m[3], MON[m[2].toLowerCase()], +m[1], +m[4], +m[5]);
  if ((m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[ ,]+(\d{1,2}):(\d{2}))?/))) return new Date(+m[3], +m[1] - 1, +m[2], +(m[4] || 12), +(m[5] || 0));
  const d = new Date(s); return isNaN(d) ? null : d;
}

// ---------- read any export into flat set rows ----------
function readExport(file, unitFlag) {
  const rows = parseCSV(fs.readFileSync(file, 'utf8'));
  if (rows.length < 2) throw new Error('no rows');
  const head = rows[0].map(h => h.trim()); const low = head.map(h => h.toLowerCase());
  const find = (...res) => { for (const re of res) { const i = low.findIndex(h => re.test(h)); if (i !== -1) return i; } return -1; };
  const col = {
    date: find(/^date$/, /^start_time$/, /start.*time|^date|time$/),
    end: find(/^end_time$/),
    workout: find(/^workout name$/, /^title$/, /workout.*name|routine|session/),
    duration: find(/^duration/, /workout.*duration/),
    exercise: find(/^exercise name$/, /^exercise_title$/, /^exercise$/, /exercise/),
    weight: find(/^weight/, /weight/),
    reps: find(/^reps$/, /reps/),
    distance: find(/^distance/, /distance/),
    seconds: find(/^seconds$/, /^duration_seconds$/, /^duration\(s\)$/),
    rpe: find(/^rpe$/),
    setType: find(/^set_type$/, /iswarmup/),
  };
  if (col.date === -1 || col.exercise === -1) throw new Error('could not find date and exercise columns');
  const app = low.includes('exercise_title') ? 'Hevy' : low.includes('workout name') ? 'Strong' : low.some(h => /multiplier|iswarmup/.test(h)) ? 'Fitbod' : 'your log';
  if (app === 'Fitbod') col.duration = -1; // Fitbod's Duration(s) is per set, not per workout
  const wh = col.weight !== -1 ? low[col.weight] : '';
  const unit = /kg/.test(wh) ? 'kg' : /lb/.test(wh) ? 'lb' : (unitFlag || 'lb');
  const out = [];
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i]; const d = parseDate(r[col.date]); const ex = (r[col.exercise] || '').trim();
    if (!d || !ex) continue;
    if (/rest timer/i.test(r[col.reps === -1 ? 0 : col.reps] || '') || /^rest timer$/i.test(r[col.setType] || '')) continue;
    let dur = col.duration !== -1 ? parseDuration(r[col.duration]) : 0;
    if (!dur && col.end !== -1) { const e = parseDate(r[col.end]); if (e) dur = Math.max(0, Math.round((e - d) / 60000)); }
    const warm = col.setType !== -1 && /warm|true/i.test(r[col.setType] || '');
    out.push({ ts: d.getTime(), workout: col.workout !== -1 ? (r[col.workout] || '').trim() : '', dur, ex, weight: num(r[col.weight]), reps: num(r[col.reps]),
      distance: col.distance !== -1 ? num(r[col.distance]) : 0, seconds: col.seconds !== -1 && col.seconds !== col.duration ? num(r[col.seconds]) : 0, rpe: col.rpe !== -1 ? num(r[col.rpe]) : 0, warm });
  }
  return { sets: out, unit, app };
}

// ---------- muscle groups ----------
const GROUPS = [
  ['Cardio', /\b(run|running|treadmill|cycling|bike|elliptical|stair|walk|rowing machine|jump rope|swim)/i],
  ['Core', /\b(ab |abs\b|ab$|crunch|plank|sit.?up|leg raise|knee raise|russian twist|woodchop|oblique|rollout|hollow|v.?up|toes to bar)/i],
  ['Legs', /(squat|leg |lunge|calf|hip thrust|glute|romanian|\brdl\b|hamstring|quad|hack|step.?up|adduct|abduct|deadlift|good morning|box jump|split squat)/i],
  ['Chest', /(bench|chest|\bfly\b|flye|push.?up|\bdip|pec)/i],
  ['Back', /(\brow\b|pull.?up|chin.?up|pulldown|pull down|\blat\b|lat pull|back extension|pullover|t.?bar|rack pull|shrug)/i],
  ['Shoulders', /(shoulder|overhead press|military|lateral raise|front raise|face pull|arnold|rear delt|reverse fly|upright row|\bohp\b|delt)/i],
  ['Arms', /(curl|tricep|pushdown|push down|skull|extension|bicep|kickback|close grip|preacher|hammer)/i],
];
const groupOf = name => { for (const [g, re] of GROUPS) if (re.test(name)) return g; return 'Other'; };

// ---------- load ----------
const all = []; let unit = null, app = null;
for (const f of FILES) {
  try { const r = readExport(path.resolve(f), arg('unit', null)); all.push(...r.sets); unit ||= r.unit; app ||= r.app; log(`${r.app} export: ${r.sets.length.toLocaleString('en-US')} sets read`); }
  catch (e) { log(`Could not read ${path.basename(f)}: ${e.message}`); }
}
if (!all.length) { log('No workouts found in that file.'); log(GUIDE); process.exit(1); }
if (typeof arg('unit', null) === 'string') unit = arg('unit');
all.sort((a, b) => a.ts - b.ts);
// Typos happen (140 logged as 1400). A set far above what that exercise normally sees keeps its reps but loses its weight.
{ const byEx = new Map(); for (const s of all) if (s.weight > 0) (byEx.get(s.ex) || byEx.set(s.ex, []).get(s.ex)).push(s.weight);
  const med = new Map(); for (const [ex, w] of byEx) { w.sort((a, b) => a - b); med.set(ex, w[Math.floor(w.length / 2)]); }
  let fixed = 0; for (const s of all) { const m = med.get(s.ex); if (m && byEx.get(s.ex).length >= 5 && s.weight > m * 3) { s.weight = 0; s.typo = true; fixed++; } }
  if (fixed) log(`Ignored the weight on ${fixed} set${fixed === 1 ? '' : 's'} that looked like typos.`); }
const lastYear = new Date(all[all.length - 1].ts).getFullYear();
const YEAR = Number(arg('year', lastYear));
const NAME = typeof arg('name', null) === 'string' ? arg('name') : null;

const pad = n => String(n).padStart(2, '0');
const dayKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const e1rm = (w, r) => (w > 0 && r > 0 && r <= 12 ? w * (1 + r / 30) : 0);
const round = (n, p = 0) => { const k = 10 ** p; return Math.round(n * k) / k; };

// ---------- workouts (all years, so PRs and last year are real) ----------
const wmap = new Map();
for (const s of all) {
  const d = new Date(s.ts); const key = s.ts + '|' + s.workout;
  let w = wmap.get(key); if (!w) { w = { ts: s.ts, date: dayKey(d), year: d.getFullYear(), name: s.workout || 'Workout', dur: 0, sets: [], volume: 0, reps: 0 }; wmap.set(key, w); }
  w.dur = Math.max(w.dur, s.dur); w.sets.push(s);
  if (!s.warm) { w.volume += s.weight * s.reps; w.reps += s.reps; }
}
const workouts = [...wmap.values()].sort((a, b) => a.ts - b.ts);
// A workout left running overnight is not a 96 hour session. Anything past 4 hours gets the typical length instead.
{ const ok = workouts.map(w => w.dur).filter(d => d > 0 && d <= 240).sort((a, b) => a - b); const typical = ok.length ? ok[Math.floor(ok.length / 2)] : 60;
  for (const w of workouts) if (w.dur > 240) { w.dur = typical; w.durFixed = true; } }
const W = workouts.filter(w => w.year === YEAR);
if (!W.length) { log(`No workouts in ${YEAR}. Your log covers ${workouts[0].year} to ${lastYear}. Try --year ${lastYear}.`); process.exit(1); }

// ---------- PRs: walk the whole history in order ----------
const best = new Map(); // exercise -> { w, r, e, sessions }
const prEvents = []; const exYear = new Map();
for (const w of workouts) {
  const byEx = new Map();
  for (const s of w.sets) { if (s.warm) continue; (byEx.get(s.ex) || byEx.set(s.ex, []).get(s.ex)).push(s); }
  for (const [ex, sets] of byEx) {
    const b = best.get(ex) || { w: 0, r: 0, e: 0, sessions: 0 };
    let top = null, topE = 0, heavy = null;
    for (const s of sets) { const e = e1rm(s.weight, s.reps); if (e > topE) { topE = e; top = s; } if (s.weight > 0 && s.reps > 0 && (!heavy || s.weight > heavy.weight || (s.weight === heavy.weight && s.reps > heavy.reps))) heavy = s; }
    if (w.year === YEAR) {
      const y = exYear.get(ex) || exYear.set(ex, { name: ex, sets: 0, reps: 0, volume: 0, sessions: 0, firstE: 0, bestE: 0, heavy: null, bestSet: null, maxReps: 0, prevBestW: b.w, group: groupOf(ex) }).get(ex);
      y.sessions++; for (const s of sets) { y.sets++; y.reps += s.reps; y.volume += s.weight * s.reps; if (s.reps > y.maxReps) y.maxReps = s.reps; }
      if (topE && !y.firstE) y.firstE = topE;
      if (topE > y.bestE) { y.bestE = topE; y.bestSet = { weight: top.weight, reps: top.reps, date: w.date }; }
      if (heavy && (!y.heavy || heavy.weight > y.heavy.weight)) y.heavy = { weight: heavy.weight, reps: heavy.reps, date: w.date };
      if (b.sessions >= 2 && topE > b.e * 1.001 && top) prEvents.push({ name: ex, weight: top.weight, reps: top.reps, date: w.date, e: topE, prevE: b.e });
    }
    if (topE > b.e) { b.e = topE; } if (heavy && heavy.weight > b.w) { b.w = heavy.weight; b.r = heavy.reps; }
    b.sessions++; best.set(ex, b);
  }
}

// ---------- totals ----------
const sum = (a, f) => a.reduce((t, x) => t + f(x), 0);
const workSets = W.flatMap(w => w.sets.filter(s => !s.warm));
const minutes = sum(W, w => w.dur);
const volume = sum(W, w => w.volume);
const days = new Set(W.map(w => w.date));
const heat = {}; for (const w of W) heat[w.date] = (heat[w.date] || 0) + w.sets.length;
// week streak (ISO-ish weeks starting Monday)
const weekOf = ts => { const d = new Date(ts); const day = (d.getDay() + 6) % 7; d.setDate(d.getDate() - day); d.setHours(0, 0, 0, 0); return Math.round(d.getTime() / 864e5 / 7); };
const weeks = [...new Set(W.map(w => weekOf(w.ts)))].sort((a, b) => a - b);
let streak = 0, bestStreak = 0, prev = null; for (const k of weeks) { streak = prev != null && k === prev + 1 ? streak + 1 : 1; bestStreak = Math.max(bestStreak, streak); prev = k; }
const yearStart = new Date(YEAR, 0, 1).getTime(); const now = Date.now();
const yearEnd = Math.min(new Date(YEAR + 1, 0, 1).getTime(), YEAR === new Date().getFullYear() ? now : Infinity);
const firstWeek = weekOf(Math.max(yearStart, W[0].ts)), lastWeek = weekOf(yearEnd - 1);
const weeksElapsed = Math.max(1, lastWeek - firstWeek + 1);
const weekGrid = []; for (let k = weekOf(yearStart); k <= weekOf(new Date(YEAR, 11, 31).getTime()); k++) weekGrid.push(W.filter(w => weekOf(w.ts) === k).length);

// ---------- exercises, muscles, splits ----------
const exList = [...exYear.values()].sort((a, b) => b.sets - a.sets);
const lifts = exList.filter(e => e.group !== 'Cardio');
const exOut = lifts.slice(0, 8).map(e => ({ name: e.name, group: e.group, sets: e.sets, reps: e.reps, sessions: e.sessions, volume: Math.round(e.volume), best: e.heavy, e1rm: Math.round(e.bestE), share: e.sets / Math.max(1, workSets.length) }));
const gm = new Map(); for (const e of exList) { const g = gm.get(e.group) || gm.set(e.group, { name: e.group, sets: 0, volume: 0 }).get(e.group); g.sets += e.sets; g.volume += e.volume; }
const muscles = [...gm.values()].filter(g => g.name !== 'Other' || gm.size === 1).sort((a, b) => b.sets - a.sets); const mTot = sum(muscles, g => g.sets) || 1;
muscles.forEach(g => { g.share = g.sets / mTot; g.volume = Math.round(g.volume); });
const sm = new Map(); for (const w of W) { const s = sm.get(w.name) || sm.set(w.name, { name: w.name, count: 0, minutes: 0 }).get(w.name); s.count++; s.minutes += w.dur; }
const splits = [...sm.values()].sort((a, b) => b.count - a.count);

// ---------- PR lists ----------
const prByEx = new Map(); for (const p of prEvents) { const c = prByEx.get(p.name); if (!c || p.e > c.e) prByEx.set(p.name, { ...p, count: (c?.count || 0) + 1 }); else c.count++; }
const prs = [...prByEx.values()].sort((a, b) => b.weight - a.weight).slice(0, 5).map(p => ({ name: p.name, weight: p.weight, reps: p.reps, date: p.date, times: p.count }));
const progress = lifts.filter(e => e.sessions >= 4 && e.firstE > 0 && e.bestE > e.firstE * 1.02 && e.heavy && e.heavy.weight >= 20)
  .map(e => ({ name: e.name, from: Math.round(e.firstE), to: Math.round(e.bestE), pct: e.bestE / e.firstE - 1, sessions: e.sessions }))
  .sort((a, b) => b.pct - a.pct).slice(0, 5);

// ---------- clock, big day ----------
const hoursArr = Array(24).fill(0), weekdays = Array(7).fill(0);
for (const w of W) { const d = new Date(w.ts); hoursArr[d.getHours()]++; weekdays[d.getDay()]++; }
const peakHour = hoursArr.indexOf(Math.max(...hoursArr));
const hl = h => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`;
const clockLabel = peakHour < 5 ? 'Graveyard Lifter' : peakHour < 9 ? 'Dawn Patrol' : peakHour < 12 ? 'Morning Mover' : peakHour < 14 ? 'Lunch Break Lifter' : peakHour < 17 ? 'Afternoon Grinder' : peakHour < 21 ? 'After-Work Regular' : 'Night Shift Lifter';
const big = W.reduce((b, w) => (!b || w.volume > b.volume ? w : b), null);
const longest = W.reduce((b, w) => (!b || w.dur > b.dur ? w : b), null);
const heaviest = lifts.reduce((b, e) => (e.heavy && (!b || e.heavy.weight > b.weight) ? { ...e.heavy, name: e.name } : b), null);
const mostReps = exList.filter(e => e.group !== 'Cardio').reduce((b, e) => (!b || e.maxReps > b.reps ? { reps: e.maxReps, name: e.name } : b), null);
const has = (w, g) => w.sets.some(s => groupOf(s.ex) === g);
const legDays = W.filter(w => /leg|lower/i.test(w.name) || w.sets.filter(s => groupOf(s.ex) === 'Legs').length >= w.sets.length * 0.5).length;
const chestMondays = W.filter(w => new Date(w.ts).getDay() === 1 && has(w, 'Chest')).length;
const weekendWorkouts = W.filter(w => [0, 6].includes(new Date(w.ts).getDay())).length;
const bodyweightReps = sum(workSets.filter(s => s.weight === 0 && s.reps > 0 && groupOf(s.ex) !== 'Cardio'), s => s.reps);
const cardioMin = Math.round(sum(workSets.filter(s => groupOf(s.ex) === 'Cardio'), s => s.seconds) / 60);
const first = W[0];
const firstEx = [...new Set(first.sets.map(s => s.ex))];

// ---------- what the weight adds up to ----------
const lb = unit === 'kg' ? volume * 2.20462 : volume;
const EQUIV = [[330000, 'blue whales', 'blue whale'], [90000, 'space shuttles', 'space shuttle'], [13000, 'elephants', 'elephant'], [4000, 'cars', 'car'], [1200, 'grand pianos', 'grand piano'], [400, 'vending machines', 'vending machine']];
// Blue whales are always the headline. Under one whale, a smaller thing rides along so the number still lands.
const whales = lb / EQUIV[0][0];
const alt = EQUIV.slice(1).find(e => lb / e[0] >= 3) || EQUIV[EQUIV.length - 1];
const equiv = { n: round(whales, whales < 10 ? 1 : 0), plural: 'blue whales', single: 'blue whale',
  pct: Math.round(whales * 100), alt: whales < 1 ? { n: Math.round(lb / alt[0]), plural: alt[1] } : null };

// ---------- last year ----------
const P = workouts.filter(w => w.year === YEAR - 1);
const cutoff = YEAR === new Date().getFullYear() ? new Date(YEAR - 1, new Date().getMonth(), new Date().getDate(), 23, 59).getTime() : Infinity;
const Pc = P.filter(w => w.ts <= cutoff);
const vsLast = Pc.length >= 5 ? { year: YEAR - 1, sameDate: cutoff !== Infinity, workouts: Pc.length, volume: Math.round(sum(Pc, w => w.volume)), minutes: sum(Pc, w => w.dur),
  dWorkouts: W.length / Pc.length - 1, dVolume: sum(Pc, w => w.volume) ? volume / sum(Pc, w => w.volume) - 1 : null } : null;
const yearsOut = [...new Set(workouts.map(w => w.year))].map(y => ({ year: y, workouts: workouts.filter(w => w.year === y).length }));

// ---------- personality ----------
const avgReps = workSets.length ? sum(workSets, s => s.reps) / workSets.filter(s => s.reps > 0).length : 0;
const avgDur = W.length ? minutes / W.filter(w => w.dur > 0).length || 0 : 0;
const setsPer = workSets.length / W.length;
const consistency = Math.min(1, weeks.length / weeksElapsed);
const topGroup = muscles[0];
const clamp = x => Math.max(0, Math.min(1, x));
const traits = {
  heavy: clamp((12 - avgReps) / 7), volume: clamp((setsPer - 10) / 16), consistent: clamp((consistency - .35) / .6),
  pr: clamp(prEvents.length / Math.max(8, W.length * .6)), marathon: clamp((avgDur - 40) / 50), early: clamp(sum(hoursArr.slice(4, 10), x => x) / W.length * 1.4),
  specialist: clamp(((topGroup?.share || 0) - .22) / .25), night: clamp(sum(hoursArr.slice(19), x => x) / W.length * 1.5),
};
const TYPES = [
  { k: 'pr', name: 'The PR Hunter', tagline: 'If it is not a record, why are we here?', desc: 'You walk in looking for a number to beat, and most weeks you find one. The logbook is your scoreboard.', colors: ['#FF4D5E', '#F1C96B'] },
  { k: 'consistent', name: 'The Iron Regular', tagline: 'Rain, shine, or leg day.', desc: 'You just keep showing up. Week after week, the streak does the talking. The front desk knows your name.', colors: ['#3F5BFF', '#45D9CB'] },
  { k: 'heavy', name: 'The Powerhouse', tagline: 'Low reps. Loud plates.', desc: 'You like it heavy. Fewer reps, more weight, long rests. The bar bends a little when you are around.', colors: ['#B5121B', '#FF7A3C'] },
  { k: 'volume', name: 'The Volume Machine', tagline: 'One more set. Then one more.', desc: 'Your workouts are long lists. Set after set after set, and you somehow still add a finisher.', colors: ['#6C4BFF', '#FF7AB8'] },
  { k: 'marathon', name: 'The Marathoner', tagline: 'In no rush to leave.', desc: 'Your sessions run long. You warm up properly, you take your time, and you leave nothing undone.', colors: ['#0E8F6A', '#CDF564'] },
  { k: 'early', name: 'The Dawn Patrol', tagline: 'Done before most alarms go off.', desc: 'You train while the world sleeps. Empty racks, quiet gym, and the whole day still ahead of you.', colors: ['#FF9A3C', '#FFD86B'] },
  { k: 'night', name: 'The Night Shift', tagline: 'The gym is better after dark.', desc: 'You lift late. The crowd has gone home, the music is yours, and the last set ends near closing time.', colors: ['#2A1A8A', '#A99BFF'] },
  { k: 'specialist', name: 'The Specialist', tagline: 'You have a favorite, and it shows.', desc: `One muscle group gets the love. ${topGroup ? topGroup.name + ' took ' + Math.round(topGroup.share * 100) + '% of your sets.' : ''} Everything else gets what is left.`, colors: ['#C2185B', '#FF8A65'] },
];
const ranked = TYPES.map(t => ({ ...t, score: traits[t.k] * (t.k === 'consistent' ? .92 : 1) })).sort((a, b) => b.score - a.score);
const pt = ranked[0];
const legend = [avgReps < 8.5 ? { letter: 'H', word: 'Heavy' } : { letter: 'V', word: 'Volume' }, consistency >= .7 ? { letter: 'L', word: 'Locked in' } : { letter: 'F', word: 'Free spirit' },
  peakHour < 12 ? { letter: 'D', word: 'Dawn' } : peakHour < 18 ? { letter: 'A', word: 'Afternoon' } : { letter: 'N', word: 'Night' }, avgDur >= 65 ? { letter: 'M', word: 'Marathon' } : { letter: 'S', word: 'Sprint' }];
const personality = { name: pt.name, tagline: pt.tagline, desc: pt.desc, colors: pt.colors, legend, runnerUp: ranked[1].name,
  traits: [{ label: 'Heavy', value: traits.heavy }, { label: 'Volume', value: traits.volume }, { label: 'Consistency', value: consistency }, { label: 'PR hunting', value: traits.pr }] };

// ---------- output ----------
const data = {
  version: 1, kind: 'gym', year: YEAR, name: NAME, unit, app, generatedAt: new Date().toISOString(),
  totals: { workouts: W.length, sets: workSets.length, reps: Math.round(sum(workSets, s => s.reps)), volume: Math.round(volume), minutes, hours: round(minutes / 60), activeDays: days.size,
    exercises: exList.length, avgMinutes: Math.round(avgDur), avgSets: round(setsPer), avgReps: round(avgReps, 1), weekStreak: bestStreak, weeksActive: weeks.length, weeksElapsed, consistency: round(consistency, 3), prs: prEvents.length, prExercises: prByEx.size },
  equiv, heat, weekGrid,
  first: { date: first.date, name: first.name, exercises: firstEx.slice(0, 4), more: Math.max(0, firstEx.length - 4) },
  exercises: exOut, muscles, splits: splits.slice(0, 6), prs, progress,
  clock: { hours: hoursArr, peakHour, peakLabel: hl(peakHour), label: clockLabel }, weekdays,
  biggestDay: big ? { date: big.date, name: big.name, volume: Math.round(big.volume), sets: big.sets.length, reps: Math.round(big.reps), minutes: big.dur } : null,
  longest: longest && longest.dur ? { minutes: longest.dur, date: longest.date, name: longest.name } : null,
  receipts: { heaviest, mostReps, legDays, chestMondays, weekendWorkouts, bodyweightReps, cardioMin },
  vsLast, years: yearsOut, personality,
};
fs.mkdirSync(OUT_DIR, { recursive: true });
const jsonPath = path.join(OUT_DIR, `gym-wrapped-${YEAR}.json`), htmlPath = path.join(OUT_DIR, `gym-wrapped-${YEAR}.html`);
fs.writeFileSync(jsonPath, JSON.stringify(data, null, 1));
const tpl = fs.readFileSync(path.join(ROOT, 'assets', 'template.html'), 'utf8');
fs.writeFileSync(htmlPath, tpl.replace('/*__WRAPPED_DATA__*/null', () => JSON.stringify(data).replace(/</g, '\\u003c')));
const f = n => Math.round(n).toLocaleString('en-US');
log(`\nDone. ${f(W.length)} workouts, ${f(data.totals.hours)} hours, ${f(volume)} ${unit} lifted, ${f(workSets.length)} sets, ${prEvents.length} PRs, top lift ${exOut[0]?.name || 'n/a'}, personality ${pt.name}.`);
console.log(htmlPath);
if (OPEN) { const cmd = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', htmlPath]] : process.platform === 'darwin' ? ['open', [htmlPath]] : ['xdg-open', [htmlPath]]; try { spawn(cmd[0], cmd[1], { detached: true, stdio: 'ignore' }).unref(); } catch {} }
