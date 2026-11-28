// Finding a chord page link in whatever was copied, as phones copy it:
//   - plain:            https://www.chordtela.com/2016/04/dewa-19-kirana.html
//   - Google redirect:  https://www.google.com/url?sa=t&url=https%3A%2F%2Fwww.chordtela.com%2F2016%2F04%2F...   (encoded)
//   - Google AMP:       https://www.google.com/amp/s/m.chordtela.com/2016/04/....html/amp
//   - AMP cache:        https://www-chordtela-com.cdn.ampproject.org/c/s/www.chordtela.com/...
//   - with a title:     "Kirana - Dewa 19 https://…" (Safari's Share → Copy)
//   - short links:      https://share.google/…, goo.gl, g.co, bit.ly, s.id … (resolved by the server, /api/resolve)
import { normalizeChordtelaUrl } from './chordsheet.js';
import { findUgUrl } from './ugsheet.js';

const CT_RE = /(?:https?:\/\/)?(?:(?:www|m|amp)\.)?chordtela\.com\/\d{4}\/\d{2}\/[a-z0-9-]+\.html(?:\/amp\/?)?/i;
export const SHORT_HOSTS = ['share.google', 'goo.gl', 'g.co', 'bit.ly', 's.id', 'tinyurl.com', 't.co', 'search.app', 'g.page'];
const SHORT_RE = new RegExp(String.raw`https?:\/\/(?:${SHORT_HOSTS.map((h) => h.replace(/\./g, '\\.')).join('|')})\/[^\s"'<>]+`, 'i');

// Undo percent-encoding (twice: Google sometimes encodes an encoded link). Bad sequences are left as they are.
function decode(s) {
  let t = String(s ?? '');
  for (let i = 0; i < 2; i++) t = t.replace(/(%[0-9a-f]{2})+/gi, (m) => { try { return decodeURIComponent(m); } catch { return m; } });
  return t;
}

/** @returns {{site:'chordtela'|'ug', url:string} | {short:string} | null} */
export function findChordLink(text) {
  const t = decode(text);
  const ug = findUgUrl(t);
  if (ug) return { site: 'ug', url: ug };
  const m = CT_RE.exec(t);
  if (m) {
    let u = m[0];
    if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
    const c = normalizeChordtelaUrl(u);
    if (c) return { site: 'chordtela', url: c };
  }
  const s = SHORT_RE.exec(String(text ?? ''));
  return s ? { short: s[0].replace(/[).,;]+$/, '') } : null;
}

/** True for a short-link host the server may follow. */
export function isShortHost(host) {
  return SHORT_HOSTS.includes(String(host ?? '').toLowerCase().replace(/^www\./, ''));
}
