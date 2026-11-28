// Ultimate Guitar: read a chords page (tabs.ultimate-guitar.com/tab/<artist>/<song>-chords-<id>).
//
// The page keeps the song in a JSON block: <div class="js-store" data-content="{…}"> (HTML-escaped). The sheet is in
// store.page.data.tab_view.wiki_tab.content, written as text with [ch]G[/ch] around chords, [tab]…[/tab] around
// chord+lyric pairs and section labels like [Verse 1]. With the tags removed, the chord lines sit above the lyrics
// letter for letter, so the result goes through the same reader as pasted chord sheets (parseChordSheet).
import { parseChordSheet } from './chordsheet.js';

const UG_RE = /^(?:https?:\/\/)?(?:(?:www|tabs|m)\.)?ultimate-guitar\.com\/(tab\/[a-z0-9_.-]+\/[a-z0-9_.-]+-\d+|tab\/\d+)(?:[/?#].*)?$/i;

/** The page address in one form (https://tabs.ultimate-guitar.com/tab/…), or '' when it is not a UG tab page. */
export function normalizeUgUrl(u) {
  const m = UG_RE.exec(String(u ?? '').trim());
  return m ? 'https://tabs.ultimate-guitar.com/' + m[1].toLowerCase() : '';
}

/** A UG tab link anywhere in a text, or ''. */
export function findUgUrl(text) {
  const m = /(?:https?:\/\/)?(?:(?:www|tabs|m)\.)?ultimate-guitar\.com\/tab\/[^\s"'<>]+/i.exec(String(text ?? ''));
  return m ? normalizeUgUrl(m[0]) : '';
}

const ENT = { quot: '"', amp: '&', apos: "'", lt: '<', gt: '>', nbsp: ' ' };
const unescapeHtml = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) =>
  e[0] === '#' ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : +e.slice(1)) : (ENT[e.toLowerCase()] ?? m));

/** UG's [ch]/[tab] markup → a plain chord sheet (chord lines above lyric lines). Also used for pasted UG text. */
export function ugMarkupToText(content) {
  return String(content ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(/\[\/?tab\]/gi, '')
    .replace(/\[ch\]([^[\]]*)\[\/ch\]/gi, '$1');
}

function storeOf(html) {
  const m = /class="js-store"[^>]*\sdata-content="([^"]*)"/i.exec(html) || /data-content="([^"]*)"[^>]*class="js-store"/i.exec(html);
  if (!m) return null;
  try { return JSON.parse(unescapeHtml(m[1])); } catch { return null; }
}

/**
 * @returns {null | {title, artist, key, capo, lyrics, chords, versions: [], main: 0, source: {site, url}}}
 */
export function parseUgHtml(html, url = '') {
  const store = storeOf(String(html ?? ''));
  const data = store && store.store && store.store.page && store.store.page.data;
  const view = data && data.tab_view;
  const content = view && view.wiki_tab && view.wiki_tab.content;
  if (!content || !/\[ch\]/i.test(content)) return null;
  const tab = (data && data.tab) || {}, meta = (view && view.meta) || {};
  const sheet = parseChordSheet(ugMarkupToText(content));
  if (!sheet.chords.length) return null;
  const capo = parseInt(meta.capo ?? tab.capo ?? sheet.capo ?? 0, 10) || 0;
  return {
    title: String(tab.song_name || sheet.title || '').trim(),
    artist: String(tab.artist_name || sheet.artist || '').trim(),
    key: String(tab.tonality_name || meta.tonality || sheet.key || '').trim(),
    capo,
    lyrics: sheet.lyrics,
    chords: sheet.chords,
    versions: [],
    main: 0,
    source: { site: 'ultimate-guitar', url },
  };
}

/** What a UG page answered with, for debugging a failed read (no lyrics in it). */
export function describeUgHtml(html) {
  const s = String(html ?? '');
  return {
    bytes: s.length,
    jsStore: /class="js-store"/i.test(s),
    challenge: /cf-chl|challenge-platform|Just a moment|captcha/i.test(s),
  };
}
