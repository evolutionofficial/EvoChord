// Nashville-number notes → chord-only Evo song.
//
// Input: a title line, then label lines ("Intro key sax", "Reff") and bar lines ("4.5. 3.6. 2.5#5 5...").
// One bar token is one 4/4 bar. Its slots are split by "." (hold) or a chord number 1-7 with an optional
// accidental, M/m, and /bass. A "-" inside a slot joins a second chord on the "and" (half beat) of that beat,
// e.g. "6-1". The key is always C. Pure string code, no DOM.

import { makeBeatLine } from './beats.js';

const ROOTS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

/** Quality of a number with no M or m letter (scale degrees 1-7 of the major scale). */
export const DEGREE_QUALITY = { 1: '', 2: 'm', 3: 'm', 4: '', 5: '', 6: 'm', 7: '' };

const CHORD_RE = /^([#b]?)([1-7])([Mm]?)(?:\/([#b]?)([1-7]))?/;
const ANNOTATION_RE = /^[A-Za-z]+$/;
// Letter chords such as Am, G7, Bb, C#m. Digit-only bar tokens never match.
const LETTER_CHORD_RE = /^[A-G][#b]?(?:$|[mM\d/]|maj|min|dim|aug|sus|add)/;

const noteName = (acc, deg) => ROOTS[Number(deg) - 1] + (acc || '');

/** Chord name for one regex match of a number, e.g. "2" -> Dm, "3M" -> E, "1/4" -> C/F. */
function chordName([, acc, deg, letter, bacc, bdeg]) {
  const quality = letter === 'M' ? '' : letter === 'm' ? 'm' : DEGREE_QUALITY[deg];
  const bass = bdeg ? '/' + noteName(bacc, bdeg) : '';
  return noteName(acc, deg) + quality + bass;
}

/** One part at the start of s: "." (hold, name null) or a chord. Returns [name, length], or null. */
function parsePart(s) {
  if (s[0] === '.') return [null, 1];
  const m = CHORD_RE.exec(s);
  return m ? [chordName(m), m[0].length] : null;
}

/**
 * Slots of one bar token. Each slot is [first, second]: chord names or null (a hold).
 * second is null unless the slot has "-" (half beat), e.g. "6-1" -> [[Am, C]].
 * Returns null if the token is not a bar.
 */
function parseBar(tok) {
  const slots = [];
  let i = 0;
  while (i < tok.length) {
    const first = parsePart(tok.slice(i));
    if (!first) return null;
    i += first[1];
    let second = null;
    if (tok[i] === '-') {
      const p = parsePart(tok.slice(i + 1)); // a "-" needs a part after it
      if (!p) return null;
      second = p[0];
      i += 1 + p[1];
    }
    slots.push([first[0], second]);
  }
  return slots.length ? slots : null;
}

/** 'bar' (with its tokens) or 'label', by the card's rules: every token is a bar or a word, and one is a bar. */
function classify(line) {
  const toks = line.split(/\s+/).filter(Boolean);
  // a line that starts with a word is a label ("Verse 2"); words are annotations only after the first bar ("... off ...")
  if (!toks.length || !parseBar(toks[0])) return { kind: 'label' };
  let bars = 0;
  for (const t of toks) {
    if (parseBar(t)) bars++;
    else if (!ANNOTATION_RE.test(t)) return { kind: 'label' };
  }
  return bars ? { kind: 'bar', toks } : { kind: 'label' };
}

const nonEmptyLines = (text) =>
  String(text ?? '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

/** True for Nashville notes: at least two bar lines and one label line, and no letter chords. */
export function looksLikeNashville(text) {
  const body = nonEmptyLines(text).slice(1); // the first line is the title
  if (body.some((l) => l.split(/\s+/).some((t) => LETTER_CHORD_RE.test(t)))) return false;
  let bars = 0;
  let labels = 0;
  for (const l of body) {
    if (classify(l).kind === 'bar') bars++;
    else labels++;
  }
  return bars >= 2 && labels >= 1;
}

/** Notes → {title, key, lyrics, chords}, the same shape as parseChordSheet. */
export function parseNashvilleSheet(text) {
  const lines = nonEmptyLines(text);
  const title = (lines.shift() || '').split(/[[{]/)[0].trim();
  const items = lines.map((text) => ({ text, ...classify(text) }));

  const out = []; // lyric lines
  const chords = [];
  let pendingNotes = []; // notes for the next section (a label followed by a label)
  let barNo = 0; // bars so far in the current section

  // Write one bar line: its bars go into beat rows, an annotation token ends the row.
  function barLine(toks) {
    let row = []; // bars of the open beat row
    const closeRow = () => {
      if (!row.length) return;
      const l = out.length;
      out.push(makeBeatLine(row.length));
      row.forEach((bar, k) =>
        bar.slots.forEach(([first, second], b) => {
          if (b >= 4) return;
          // the "and" of a beat is the next cell, 2 chars after the beat
          if (first) chords.push({ l, c: 16 * k + 4 * b, n: first });
          if (second) chords.push({ l, c: 16 * k + 4 * b + 2, n: second });
        }),
      );
      for (const bar of row) if (bar.slots.length !== 4) out.push(`{n:Cek bar ${bar.no}: ${bar.tok}}`);
      row = [];
    };
    for (const tok of toks) {
      const slots = parseBar(tok);
      if (!slots) {
        closeRow();
        out.push(`{n:${tok}}`);
        continue;
      }
      barNo++;
      row.push({ slots, tok, no: barNo });
    }
    closeRow();
  }

  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    if (it.kind === 'bar') {
      barLine(it.toks);
      continue;
    }
    if (items[i + 1]?.kind === 'label') {
      pendingNotes.push(`{n:${it.text}}`);
      continue;
    }
    if (out.length) out.push('');
    out.push(...pendingNotes, `[${it.text}]`);
    pendingNotes = [];
    barNo = 0;
  }

  chords.sort((a, b) => a.l - b.l || a.c - b.c);
  return { title, key: 'C', lyrics: out.join('\n'), chords };
}
