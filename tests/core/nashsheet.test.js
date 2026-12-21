import { describe, it, expect } from 'vitest';
import { looksLikeNashville, parseNashvilleSheet, DEGREE_QUALITY } from '../../src/core/nashsheet.js';
import { makeBeatLine, isBeatLine } from '../../src/core/beats.js';
import { parseChord } from '../../src/core/chord.js';

const EXAMPLE = `Negoro angin [judul{
Intro key sax
4.5. 3.6. 2.5#5 5...
Reff dangdut
1... 3M... 6... 5m.1. 4.5. 3.6. 2... 5...
Dangdut
Reff
1... 3M... 6... 5m.1. 4.5. 3.6. 2... 5... 1... off 1...
Coda
4.5. 1`;

/** Chord names of one bar token, parsed as the only bar of a section. */
const namesOf = (tok) => parseNashvilleSheet(`Title\nSec\n${tok}`).chords.map((c) => c.n);

describe('Nashville notes: example sheet', () => {
  const r = parseNashvilleSheet(EXAMPLE);
  const lines = r.lyrics.split('\n');

  it('takes the title without the junk and sets key C', () => {
    expect(r.title).toBe('Negoro angin');
    expect(r.key).toBe('C');
    expect(lines).not.toContain('[Negoro angin');
  });

  it('writes sections, beat rows and annotations', () => {
    expect(lines).toEqual([
      '[Intro key sax]',
      makeBeatLine(4),
      '',
      '[Reff dangdut]',
      makeBeatLine(8),
      '',
      '{n:Dangdut}',
      '[Reff]',
      makeBeatLine(9),
      '{n:off}',
      makeBeatLine(1),
      '',
      '[Coda]',
      makeBeatLine(2),
      '{n:Cek bar 2: 1}',
    ]);
  });

  it('places the first eight chords exactly', () => {
    expect(r.chords.slice(0, 8)).toEqual([
      { l: 1, c: 0, n: 'F' },
      { l: 1, c: 8, n: 'G' },
      { l: 1, c: 16, n: 'Em' },
      { l: 1, c: 24, n: 'Am' },
      { l: 1, c: 32, n: 'Dm' },
      { l: 1, c: 40, n: 'G' },
      { l: 1, c: 44, n: 'G#' },
      { l: 1, c: 48, n: 'G' },
    ]);
  });

  it('keeps the chord list sorted, on beat rows, with even offsets and valid names', () => {
    const sorted = [...r.chords].sort((a, b) => a.l - b.l || a.c - b.c);
    expect(r.chords).toEqual(sorted);
    for (const c of r.chords) {
      expect(isBeatLine(lines[c.l])).toBe(true);
      expect(c.c % 2).toBe(0);
      expect(parseChord(c.n)).not.toBeNull();
    }
  });
});

describe('Nashville notes: chord names', () => {
  it('uses the default quality of each degree, and M/m when written', () => {
    expect(DEGREE_QUALITY[7]).toBe('dim');
    expect(namesOf('3M')).toEqual(['E']);
    expect(namesOf('3')).toEqual(['Em']);
    expect(namesOf('5m')).toEqual(['Gm']);
    expect(namesOf('7')).toEqual(['Bdim']);
  });
  it('reads slashes, accidentals and holds by slot', () => {
    expect(namesOf('1/4')).toEqual(['C/F']);
    expect(namesOf('1.1/4.')).toEqual(['C', 'C/F']);
    expect(namesOf('2.5#5')).toEqual(['Dm', 'G', 'G#']);
    expect(namesOf('1/5.67')).toEqual(['C/G', 'Am', 'Bdim']);
  });
});

describe('Nashville notes: flags and annotations', () => {
  it('flags a bar with a slot count other than 4, and keeps its chords', () => {
    const r = parseNashvilleSheet('Title\nVerse\n1..61 4...\n4...');
    expect(r.lyrics.split('\n')).toEqual(['[Verse]', makeBeatLine(2), '{n:Cek bar 1: 1..61}', makeBeatLine(1)]);
    expect(r.chords.filter((c) => c.l === 1).map((c) => [c.c, c.n])).toEqual([
      [0, 'C'],
      [12, 'Am'],
      [16, 'F'],
    ]);
  });
  it('flags a lone dot and a lone number, but not a four-dot bar', () => {
    const lines = parseNashvilleSheet('Title\nVerse\n. 1 ....').lyrics.split('\n');
    expect(lines).toEqual(['[Verse]', makeBeatLine(3), '{n:Cek bar 1: .}', '{n:Cek bar 2: 1}']);
  });
  it('splits the beat row at an annotation and emits it as a note', () => {
    const r = parseNashvilleSheet('Title\nSec\n1... off 4...');
    expect(r.lyrics.split('\n')).toEqual(['[Sec]', makeBeatLine(1), '{n:off}', makeBeatLine(1)]);
    expect(r.chords).toEqual([
      { l: 1, c: 0, n: 'C' },
      { l: 3, c: 0, n: 'F' },
    ]);
  });
  it('turns a label followed by a label into a note before the next section', () => {
    const lines = parseNashvilleSheet(EXAMPLE).lyrics.split('\n');
    expect(lines[lines.indexOf('{n:Dangdut}') + 1]).toBe('[Reff]');
  });
});

describe('looksLikeNashville', () => {
  it('is true for Nashville notes', () => {
    expect(looksLikeNashville(EXAMPLE)).toBe(true);
  });
  it('is false for plain lyrics', () => {
    expect(looksLikeNashville('Judul lagu\nAku ingin kamu\nselalu ada di sini\n\nReff\nkamu adalah segalanya')).toBe(false);
  });
  it('is false for a letter-chord sheet', () => {
    expect(looksLikeNashville('Intro : C G Am F\n\nC    G\nhalo')).toBe(false);
  });
});

describe('labels that end in a number', () => {
  it('reads "Verse 2" as a section, not as a bar line', () => {
    const r = parseNashvilleSheet('Lagu\nVerse 2\n1... 2... 3... 4...\nReff 3\n5... 1... 4... 1...');
    const lines = r.lyrics.split('\n');
    expect(lines).toContain('[Verse 2]');
    expect(lines).toContain('[Reff 3]');
    expect(lines.some((l) => l.startsWith('{n:Verse'))).toBe(false);
    expect(r.chords.length).toBe(8);
  });
});
