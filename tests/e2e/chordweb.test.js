/* EvoChord: "Search online" looks for chords on Chordtela (through Google) instead of LRCLIB lyrics.
   Same flow and screens as EvoLyric's Web Lyric: Google → come back → one tap → temporary song → Save to Library. */
const path = require('path'), fs = require('fs');
const FIX = path.join(__dirname, '../core/fixtures/chordtela-sample.html');
const LINK = 'https://www.chordtela.com/2026/01/evo-band-lagu-contoh.html';
let API = null;
const api = async () => {
  if (!API) {
    const { parseChordtelaHtml } = await import(path.join(__dirname, '../../src/core/chordsheet.js'));
    API = { ...parseChordtelaHtml(fs.readFileSync(FIX, 'utf8'), LINK), ms: 12 };
  }
  return API;
};
const route = async (t, fn) => {
  const hits = [];
  await t.ctx.route('**/api/chordtela**', async (r) => {
    hits.push(decodeURIComponent(r.request().url()));
    return fn(r);
  });
  return hits;
};
const ok = async (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(await api()) });
const pages = (t) => { const a = []; t.ctx.on('page', (pg) => a.push(pg)); return a; };
const vis = (p, hidden) => p.evaluate((h) => {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => h });
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (h ? 'hidden' : 'visible') });
  document.dispatchEvent(new Event('visibilitychange'));
}, hidden);
const sheet = (p) => p.evaluate(() => ($('#ctx').classList.contains('on') ? [...$('#csheet').children].map((e) => e.textContent) : null));

module.exports = ({ test, assert, eq, open }) => {
  test('Chord search: no match in the Library → Search online opens Google for Chordtela; coming back, Get chords reads the copied link and opens a temporary song with chords', async () => {
    const t = await open(), p = t.page; const pg = pages(t); const hits = await route(t, ok);
    await t.ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
    await t.ctx.route('https://www.google.com/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: 'google' }));
    await p.fill('#q', 'lagu contoh'); await p.waitForTimeout(700); await p.click('#items .ewb'); await p.waitForTimeout(600);
    eq(pg.length, 1, 'Google opened');
    assert(pg[0].url().includes('google.com/search?q=lagu%20contoh%20chord%20site%3Achordtela.com'), 'query: ' + pg[0].url());
    await vis(p, true);
    await p.evaluate((l) => navigator.clipboard.writeText('Lihat ini ' + l), LINK.replace('https://www.', 'm.'));
    await vis(p, false); await p.bringToFront(); await p.waitForTimeout(500);
    const sh = await sheet(p); eq([sh[0], sh[3], sh[4]], ['Copied the link?', 'Get chords', 'Back'], 'return question (with a paste box)');
    await p.click('#csheet .wlok'); await p.waitForTimeout(800);
    eq(hits.length, 1, 'asked the EvoChord server once'); assert(hits[0].includes('url=' + LINK), 'normalised link: ' + hits[0]);
    const r = await p.evaluate(() => [$('#play').classList.contains('on'), isTemp(cur), cur.title, cur.artist, cur.src, cur.capo, cur.chords.length > 5, songs.length]);
    eq(r, [true, true, 'Lagu Contoh', 'Evo Band', 'chordtela', 0, false, 5], 'temporary chord song, library untouched');
    eq(await p.evaluate(() => [cur.srcId, cur.chords.map((c) => c.n).join(' ')]), [1, 'D Bm A'], 'the original version opens first');
    eq(await p.evaluate(() => document.querySelectorAll('#txt .chd').length), 3, 'chords drawn');
    eq(t.errors, [], 'no page errors'); await t.close();
  });

  test('Chord search: two versions on the page → the versions button lists Chord dasar / Versi original; Save to Library keeps chords, key and capo', async () => {
    const t = await open(), p = t.page; await route(t, ok);
    await t.ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
    await p.evaluate((l) => navigator.clipboard.writeText(l), LINK);
    await p.evaluate(() => chordIn('', 'x')); await p.evaluate(async () => { await chordIn(await navigator.clipboard.readText(), 'x'); }); await p.waitForTimeout(800);
    eq(await p.evaluate(() => [getComputedStyle($('#vsb')).display, $('#vsbv').textContent]), ['flex', '2'], 'versions button shows 2');
    await p.click('#vsb'); await p.waitForTimeout(250);
    eq(await p.evaluate(() => [...document.querySelectorAll('#vsl .wlv b')].map((b) => b.textContent)), ['Chord dasar', 'Versi original'], 'version names');
    eq(await p.evaluate(() => document.querySelector('#vsl .wlv[aria-current]').textContent.includes('Versi original')), true, 'original is the current one');
    await p.click('#vsl .wlv >> nth=0'); await p.waitForTimeout(500);
    eq(await p.evaluate(() => [isTemp(cur), cur.chords[0].n, cur.capo]), [true, 'C', 2], 'easy version shown, still temporary');
    await p.click('#vsb'); await p.waitForTimeout(250); await p.click('#vsl .wlv >> nth=1'); await p.waitForTimeout(500);
    eq(await p.evaluate(() => [isTemp(cur), cur.chords.map((c) => c.n).join(' ')]), [true, 'D Bm A'], 'original version again, still temporary');
    await p.evaluate(() => saveTemp(true)); await p.waitForTimeout(200);
    const s = await p.evaluate(() => { const x = songs[songs.length - 1]; return [isTemp(cur), x.title, x.chords.length, x.capo, !!x.key, songs.length]; });
    eq(s, [false, 'Lagu Contoh', 3, 0, true, 6], 'saved with its chords');
    eq(t.errors, [], 'no page errors'); await t.close();
  });

  test('Chord search: copied chord text (no link) opens as a temporary song with chords, read on the device', async () => {
    const t = await open(), p = t.page; const hits = await route(t, ok);
    await p.evaluate(() => chordIn('Intro : C G\n\nC        Am\nkita bernyanyi\nF    G\nsampai pagi', 'Judul'));
    await p.waitForTimeout(500);
    const r = await p.evaluate(() => [isTemp(cur), cur.src, cur.title, cur.lyrics.split('\n')[1].startsWith('|•'), cur.chords.map((c) => c.n).join(' ')]);
    eq(r, [true, 'paste', 'Judul', true, 'C G C Am F G'], 'chords read from the text; intro becomes a beat row');
    eq(hits.length, 0, 'no server call'); await t.close();
  });

  test('Chord search: offline or an unreadable page says so and stays put', async () => {
    const t = await open(), p = t.page;
    await route(t, (r) => r.abort('internetdisconnected'));
    await p.evaluate((l) => chordIn(l, 'x'), LINK); await p.waitForTimeout(500);
    eq(await p.evaluate(() => [$('#list').classList.contains('on'), !!cur && isTemp(cur)]), [true, false], 'stays on Home');
    await t.ctx.unroute('**/api/chordtela**');
    await route(t, (r) => r.fulfill({ status: 404, contentType: 'application/json', body: '{"error":"no_chords"}' }));
    await p.evaluate((l) => chordIn(l, 'x'), LINK); await p.waitForTimeout(500);
    eq(await p.evaluate(() => $('#list').classList.contains('on')), true, 'still Home');
    eq(t.errors, [], 'no page errors'); await t.close();
  });

  test('Chord search: Share / Paste as new song with a Chordtela link imports the chords', async () => {
    const t = await open(), p = t.page; await route(t, ok);
    await p.evaluate((l) => textIn('Coba lagu ini ' + l, []), LINK); await p.waitForTimeout(800);
    eq(await p.evaluate(() => [isTemp(cur), cur.title, cur.chords.length]), [true, 'Lagu Contoh', 3], 'opened with chords');
    await t.close();
  });
  test('Chord search: intro beat rows show the short form, one token per beat ("C . . . | G/B . . . |"), and follow the key', async () => {
    const t = await open(), p = t.page; await route(t, ok);
    await p.evaluate((l) => chordIn(l, 'x'), LINK); await p.waitForTimeout(800);
    await p.click('#vsb'); await p.waitForTimeout(250); await p.click('#vsl .wlv >> nth=0'); await p.waitForTimeout(500); // the intro is in the easy version
    const row = () => p.evaluate(() => { const v = document.querySelector('#txt .ln.bshort .bview'); return v ? [...v.querySelectorAll('.bbar')].map((b) => [...b.children].map((x) => x.dataset.t).join(' ')) : null; });
    eq((await row())[0], 'C . . . |', 'first bar');
    eq(await p.evaluate(() => { const d = document.querySelector('#txt .ln.bshort'); return [EvoCore.beats.isBeatLine(d.textContent), getComputedStyle(d.querySelector('.braw')).display]; }), [true, 'none'], 'the dot row stays in the text, hidden');
    await p.evaluate(() => tpSet(2)); await p.waitForTimeout(300);
    eq((await row())[0], 'D . . . |', 'transposed');
    eq(t.errors, [], 'no page errors'); await t.close();
  });
  test('Chord search: an Ultimate Guitar link opens the same way (server /api/ug); a refusal asks for the text; pasted UG markup is read', async () => {
    const t = await open(), p = t.page; const hits = [];
    await t.ctx.route('**/api/ug**', async (r) => { hits.push(decodeURIComponent(r.request().url()));
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ title: 'Lagu UG', artist: 'Evo Band', key: 'G', capo: 2,
        lyrics: '[Verse 1]\npagi datang perlahan', chords: [{ l: 1, c: 0, n: 'G' }, { l: 1, c: 12, n: 'D/F#' }], versions: [], main: 0,
        source: { site: 'ultimate-guitar', url: 'https://tabs.ultimate-guitar.com/tab/evo-band/lagu-ug-chords-123' } }) }); });
    await p.evaluate(() => chordIn('cek ini https://tabs.ultimate-guitar.com/tab/Evo-Band/lagu-ug-chords-123?app=1', 'x'));
    await p.waitForTimeout(600);
    eq(hits.length, 1, 'asked /api/ug once'); assert(hits[0].includes('url=https://tabs.ultimate-guitar.com/tab/evo-band/lagu-ug-chords-123'), 'normalised: ' + hits[0]);
    eq(await p.evaluate(() => [isTemp(cur), cur.title, cur.src, cur.capo, cur.chords.map((c) => c.n).join(' ')]), [true, 'Lagu UG', 'ug', 2, 'G D/F#'], 'temporary song');
    await t.ctx.unroute('**/api/ug**');
    await t.ctx.route('**/api/ug**', (r) => r.fulfill({ status: 502, contentType: 'application/json', body: '{"error":"blocked"}' }));
    await p.evaluate(() => { show('list'); });
    await p.evaluate(() => chordIn('https://tabs.ultimate-guitar.com/tab/x/y-chords-9', 'x')); await p.waitForTimeout(400);
    eq(await p.evaluate(() => [$('#note').textContent.includes('Ultimate Guitar'), $('#list').classList.contains('on')]), [true, true], 'says UG refused; stays');
    await p.evaluate(() => chordIn('[Verse]\n[tab][ch]C[/ch]       [ch]Am[/ch]\nkita bernyanyi[/tab]', 'Tempel UG')); await p.waitForTimeout(400);
    eq(await p.evaluate(() => [isTemp(cur), cur.title, cur.chords.map((c) => c.n).join(' '), /\[ch\]/.test(cur.lyrics)]), [true, 'Tempel UG', 'C Am', false], 'pasted UG markup');
    eq(t.errors, [], 'no page errors'); await t.close();
  });

  test('Chord search: the search card has an Ultimate Guitar button that searches UG on Google', async () => {
    const t = await open(), p = t.page; const pg = []; t.ctx.on('page', (x) => pg.push(x));
    await t.ctx.route('https://www.google.com/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: 'google' }));
    await p.fill('#q', 'lagu contoh'); await p.waitForTimeout(700); await p.click('#items .ewug'); await p.waitForTimeout(600);
    eq(pg.length, 1, 'Google opened'); assert(pg[0].url().includes('chords%20site%3Atabs.ultimate-guitar.com'), 'query: ' + pg[0].url());
    await t.close();
  });
  test('Chord search (iPhone): the paste sheet opens right away after Google, and an encoded Google link pasted in it works', async () => {
    const t = await open({ ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1' });
    const p = t.page; const hits = await route(t, ok);
    await t.ctx.route('https://www.google.com/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: 'google' }));
    eq(await p.evaluate(() => isIOS()), true, 'seen as iPhone');
    await p.fill('#q', 'lagu contoh'); await p.waitForTimeout(700); await p.click('#items .ewb'); await p.waitForTimeout(900);
    eq(await p.evaluate(() => !!document.querySelector('#csheet .wlta') && $('#ctx').classList.contains('on')), true, 'paste sheet is open without coming back');
    await p.fill('#csheet .wlta', 'https://www.google.com/url?sa=t&url=https%3A%2F%2Fwww.chordtela.com%2F2026%2F01%2Fevo-band-lagu-contoh.html&ved=1');
    await p.click('#csheet .wlok'); await p.waitForTimeout(800);
    eq(hits.length, 1, 'fetched'); eq(await p.evaluate(() => [isTemp(cur), cur.title]), [true, 'Lagu Contoh'], 'opened');
    await t.close();
  });

  test('Chord search: a link pasted into the search box opens it; a short link is followed by the server', async () => {
    const t = await open(), p = t.page; const hits = await route(t, ok);
    await p.fill('#q', 'Kirana https://www.chordtela.com/2026/01/evo-band-lagu-contoh.html'); await p.waitForTimeout(800);
    eq(await p.evaluate(() => [isTemp(cur), cur.title, $('#q').value]), [true, 'Lagu Contoh', ''], 'opened from the search box');
    await t.ctx.route('**/api/resolve**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ site: 'chordtela', url: 'https://www.chordtela.com/2026/01/evo-band-lagu-contoh.html' }) }));
    await p.evaluate(() => show('list'));
    await p.evaluate(() => chordIn('https://share.google/AbC123', 'x')); await p.waitForTimeout(800);
    eq(hits.length, 2, 'the page was fetched after resolving'); eq(await p.evaluate(() => isTemp(cur)), true, 'opened');
    eq(t.errors, [], 'no page errors'); await t.close();
  });
};
