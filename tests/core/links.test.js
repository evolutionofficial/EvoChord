import { describe, it, expect } from 'vitest';
import { findChordLink, isShortHost } from '../../src/core/links.js';

const CT = 'https://www.chordtela.com/2016/04/dewa-19-kirana.html';
describe('findChordLink', () => {
  it('plain, with a title, mobile and AMP forms', () => {
    expect(findChordLink(CT)).toEqual({ site: 'chordtela', url: CT });
    expect(findChordLink('Kirana - Dewa 19\n' + CT)).toEqual({ site: 'chordtela', url: CT });
    expect(findChordLink('https://www.google.com/amp/s/m.chordtela.com/2016/04/dewa-19-kirana.html/amp')).toEqual({ site: 'chordtela', url: CT });
    expect(findChordLink('https://www-chordtela-com.cdn.ampproject.org/c/s/www.chordtela.com/2016/04/dewa-19-kirana.html/amp')).toEqual({ site: 'chordtela', url: CT });
  });
  it('Google redirect links with the address encoded', () => {
    expect(findChordLink('https://www.google.com/url?sa=t&source=web&url=https%3A%2F%2Fwww.chordtela.com%2F2016%2F04%2Fdewa-19-kirana.html&ved=x')).toEqual({ site: 'chordtela', url: CT });
    expect(findChordLink('https://www.google.com/url?q=https%253A%252F%252Fm.chordtela.com%252F2016%252F04%252Fdewa-19-kirana.html')).toEqual({ site: 'chordtela', url: CT });
  });
  it('Ultimate Guitar, also encoded', () => {
    const ug = 'https://tabs.ultimate-guitar.com/tab/dewa-19/kirana-chords-123456';
    expect(findChordLink(ug)).toEqual({ site: 'ug', url: ug });
    expect(findChordLink('https://www.google.com/url?url=https%3A%2F%2Ftabs.ultimate-guitar.com%2Ftab%2Fdewa-19%2Fkirana-chords-123456')).toEqual({ site: 'ug', url: ug });
  });
  it('short links are handed to the server', () => {
    expect(findChordLink('Lihat ini https://share.google/AbC123xyz')).toEqual({ short: 'https://share.google/AbC123xyz' });
    expect(isShortHost('share.google')).toBe(true);
    expect(isShortHost('evil.example')).toBe(false);
  });
  it('nothing', () => expect(findChordLink('kirana dewa 19')).toBeNull());
});
