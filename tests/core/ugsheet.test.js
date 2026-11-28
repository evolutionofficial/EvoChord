import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { normalizeUgUrl, findUgUrl, parseUgHtml, ugMarkupToText, describeUgHtml } from '../../src/core/ugsheet.js';

const HTML = readFileSync(new URL('./fixtures/ug-sample.html', import.meta.url), 'utf8');

describe('Ultimate Guitar links', () => {
  it('one form', () => {
    expect(normalizeUgUrl('https://tabs.ultimate-guitar.com/tab/evo-band/lagu-contoh-chords-1234567')).toBe('https://tabs.ultimate-guitar.com/tab/evo-band/lagu-contoh-chords-1234567');
    expect(normalizeUgUrl('ultimate-guitar.com/tab/Evo-Band/Lagu-Contoh-chords-1234567?app_utm=x')).toBe('https://tabs.ultimate-guitar.com/tab/evo-band/lagu-contoh-chords-1234567');
    expect(normalizeUgUrl('https://www.chordtela.com/2016/04/x.html')).toBe('');
    expect(findUgUrl('lihat https://tabs.ultimate-guitar.com/tab/evo-band/lagu-contoh-chords-1234567 ya')).toBe('https://tabs.ultimate-guitar.com/tab/evo-band/lagu-contoh-chords-1234567');
  });
});

describe('Ultimate Guitar page', () => {
  it('reads title, artist, key, capo, sections and chords above the right letters', () => {
    const r = parseUgHtml(HTML, 'u');
    expect([r.title, r.artist, r.key, r.capo]).toEqual(['Lagu Contoh', 'Evo Band', 'G', 2]);
    const lines = r.lyrics.split('\n');
    expect(lines).toContain('pagi datang perlahan');
    expect(lines).toContain('[Chorus]');
    const at = (txt) => lines.indexOf(txt);
    const on = (l) => r.chords.filter((x) => x.l === l).map((x) => `${x.c}:${x.n}`).join(' ');
    expect(on(at('pagi datang perlahan'))).toBe('0:G 12:D/F#');
    expect(on(at('kita bernyanyi lagi'))).toBe('0:C 12:D');
    expect(r.chords.some((x) => x.n === 'Em')).toBe(true);
    expect(/\[ch\]|\[tab\]/.test(r.lyrics)).toBe(false);
  });
  it('no js-store, no song; a challenge page is told apart', () => {
    expect(parseUgHtml('<html>Just a moment...</html>')).toBeNull();
    expect(describeUgHtml('<html>Just a moment... cf-chl</html>').challenge).toBe(true);
  });
  it('markup to text', () => {
    expect(ugMarkupToText('[tab][ch]G[/ch]  [ch]D[/ch]\r\nhalo[/tab]')).toBe('G  D\nhalo');
  });
});
