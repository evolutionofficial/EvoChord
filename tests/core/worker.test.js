import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { importChordtela } from '../../worker/index.js';

const html = readFileSync(new URL('./fixtures/chordtela-sample.html', import.meta.url), 'utf8');
const okFetch = async () => new Response(html, { status: 200 });

describe('/api/chordtela', () => {
  it('rejects other sites without fetching', async () => {
    let called = false;
    const r = await importChordtela('https://example.com/2021/07/a.html', { fetchImpl: async () => ((called = true), new Response('')) });
    expect(r.status).toBe(400);
    expect(called).toBe(false);
  });
  it('returns the parsed song', async () => {
    const r = await importChordtela('https://chordtela.com/2026/01/evo-band-lagu-contoh.html?x=1', { fetchImpl: okFetch });
    expect(r.status).toBe(200);
    const j = await r.json();
    expect(j.title).toBe('Lagu Contoh');
    expect(j.source.url).toBe('https://www.chordtela.com/2026/01/evo-band-lagu-contoh.html');
    expect(j.versions[0].chords.length).toBeGreaterThan(10);
    expect([j.main, j.chords.map((c) => c.n).join(' ')]).toEqual([1, 'D Bm A']); // opens on the original version
  });
  it('maps upstream failures', async () => {
    expect((await importChordtela('https://www.chordtela.com/2026/01/x.html', { fetchImpl: async () => new Response('', { status: 404 }) })).status).toBe(404);
    expect((await importChordtela('https://www.chordtela.com/2026/01/x.html', { fetchImpl: async () => new Response('', { status: 503 }) })).status).toBe(502);
    expect((await importChordtela('https://www.chordtela.com/2026/01/x.html', { fetchImpl: async () => { throw new Error('x'); } })).status).toBe(502);
    expect((await importChordtela('https://www.chordtela.com/2026/01/x.html', { fetchImpl: async () => new Response('<html>no pre</html>') })).status).toBe(404);
  });
});

describe('/api/chordtela diagnostics', () => {
  it('reports a bot challenge as blocked with debug info', async () => {
    const r = await importChordtela('https://www.chordtela.com/2026/01/x.html', { fetchImpl: async () => new Response('<title>Just a moment...</title>', { status: 403 }) });
    expect(r.status).toBe(502);
    const j = await r.json();
    expect(j.error).toBe('blocked');
    expect(j.debug.challenge).toBe(true);
  });
  it('explains what it received when no chords are found', async () => {
    const r = await importChordtela('https://www.chordtela.com/2026/01/x.html', { fetchImpl: async () => new Response('<title>Halaman</title><p>tanpa chord</p>') });
    const j = await r.json();
    expect(j.error).toBe('no_chords');
    expect(j.debug).toMatchObject({ title: 'Halaman', pre: 0, chordLinks: 0 });
  });
});

describe('/api/chordtela cache', () => {
  it('keys the cache by parser version', async () => {
    const keys = [];
    const cache = { match: async (k) => (keys.push(k.url), undefined), put: async () => {} };
    await importChordtela('https://www.chordtela.com/2026/01/evo-band-lagu-contoh.html', { fetchImpl: okFetch, cache });
    const { PARSER_VERSION } = await import('../../worker/index.js');
    expect(keys[0]).toBe(`https://evochord.cache/v${PARSER_VERSION}/chordtela/2026/01/evo-band-lagu-contoh.html`);
  });
});

import { importUg } from '../../worker/index.js';
describe('worker /api/ug', () => {
  const page = readFileSync(new URL('./fixtures/ug-sample.html', import.meta.url), 'utf8');
  it('returns the song', async () => {
    const fetchImpl = async () => new Response(page, { status: 200 });
    const r = await importUg('https://tabs.ultimate-guitar.com/tab/evo-band/lagu-contoh-chords-1234567', { fetchImpl });
    const j = await r.json();
    expect([r.status, j.title, j.capo, j.chords.length > 5]).toEqual([200, 'Lagu Contoh', 2, true]);
  });
  it('a refusal is "blocked"; a bad link is "bad_url"', async () => {
    const r = await importUg('https://tabs.ultimate-guitar.com/tab/x/y-chords-1', { fetchImpl: async () => new Response('Just a moment...', { status: 403 }) });
    expect([r.status, (await r.json()).error]).toEqual([502, 'blocked']);
    expect((await (await importUg('https://example.com/x')).json()).error).toBe('bad_url');
  });
});

import { resolveShort } from '../../worker/index.js';
describe('worker /api/resolve', () => {
  it('follows a short link to the chord page', async () => {
    const hops = { 'https://share.google/AbC': 'https://www.google.com/url?q=https%3A%2F%2Fwww.chordtela.com%2F2016%2F04%2Fdewa-19-kirana.html' };
    const fetchImpl = async (u) => (hops[u] ? new Response('', { status: 302, headers: { location: hops[u] } }) : new Response('x', { status: 200 }));
    const j = await (await resolveShort('https://share.google/AbC', { fetchImpl })).json();
    expect(j).toEqual({ site: 'chordtela', url: 'https://www.chordtela.com/2016/04/dewa-19-kirana.html' });
  });
  it('reads a link from an interstitial page; refuses other hosts', async () => {
    const fetchImpl = async () => new Response('<meta http-equiv="refresh" content="0;url=https://tabs.ultimate-guitar.com/tab/a/b-chords-1">', { status: 200 });
    expect((await (await resolveShort('https://g.co/x', { fetchImpl })).json()).site).toBe('ug');
    expect((await (await resolveShort('https://evil.example/x')).json()).error).toBe('bad_url');
  });
});
