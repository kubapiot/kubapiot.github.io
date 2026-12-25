// Rok pierwszego wydania dla utworów z własnej playlisty.
// YouTube zna tylko datę wrzucenia filmu, więc pytamy trzy otwarte bazy:
// Wikidata (najpewniejsza, bo da się sprawdzić wykonawcę), polska Wikipedia i MusicBrainz.
(function (root) {
  const G = root.Gra || require('./gra.js');
  const z = G.zwin;
  const czekaj = ms => new Promise(r => setTimeout(r, ms));
  const TERAZ = new Date().getFullYear();
  const okRok = y => y >= 1900 && y <= TERAZ;

  async function json(url, proby = 3, pauza = 900) {
    for (let i = 0; i < proby; i++) {
      try {
        const r = await fetch(url, { credentials: 'omit' });
        if (r.ok) return await r.json();
        if (r.status === 404 || r.status === 400) return null;
      } catch (e) { /* sieć, spróbujmy jeszcze raz */ }
      await czekaj(pauza * (i + 1));
    }
    return null;
  }

  // "Perfect - Autobiografia (Official Video)" + kanał => {a, t}
  function rozbierz(tytul, kanal) {
    const smieci = /\b(official|oficjalny|oficjalne|music|video|teledysk|clip|clipe|audio|lyrics?|lyric|visuali[sz]er|remaster(ed)?|hd|hq|4k|uhd|tekst|napisy|m\/?v|version|wersja|explicit|full|original|radio edit|single|album|feat|ft)\b/i;
    let s = tytul.replace(/[“”„"]|\p{Extended_Pictographic}/gu, '').replace(/\s+/g, ' ').trim();
    s = s.replace(/[([{]([^)\]}]*)[)\]}]/g, (m, w) => smieci.test(w) || /\b(19|20)\d\d/.test(w) ? '' : m);
    const kr = s.split(/\s*[|•]\s*/);
    if (kr.length > 1 && z(kr[0]) && z(kanal).startsWith(z(kr[0]))) s = kr[0] + ' - ' + kr[1];
    s = s.replace(/\s*[|•].*$/, '').replace(/#\S+/g, '').replace(/\s+(ft\.?|feat\.?|featuring)\s.*$/i, '').trim();
    const k = (kanal || '').replace(/\s*-\s*Topic$/i, '').replace(/VEVO$/i, '').replace(/\s*(official|oficjalny|oficjalny kanał|music|tv)$/i, '').trim();
    const cz = s.split(/\s+-\s*|\s*-\s+|\s*[–—]\s*|:\s+/);
    if (cz.length >= 2) {
      let a = cz[0].trim(), t = cz.slice(1).join(' - ').trim();
      if (z(k) && z(t).startsWith(z(k)) && !z(a).startsWith(z(k))) [a, t] = [t, a];
      return { a, t: t.replace(/\s+(official|music|video|audio|lyrics?|letra|hd|hq|4k)\s*$/ig, '').trim() || t };
    }
    return { a: k.replace(/([a-ząćęłńóśźż])([A-ZĄĆĘŁŃÓŚŹŻ])/g, '$1 $2').replace(/\bMc (?=[A-Z])/g, 'Mc'), t: s };
  }
  const goly = t => t.replace(/\s*[([].*?[)\]]/g, '').replace(/\s+-\s+.*$/, '').trim() || t;
  const glowny = a => a.split(/,|\s&\s|\sfeat|\sft\.?\s|\sx\s|\si\s/i)[0].trim();
  const takiSam = (x, y) => { x = z(x); y = z(y); return x === y || (y.length > 4 && x.startsWith(y)) || (x.length > 4 && y.startsWith(x)); };

  const WD = 'https://www.wikidata.org/w/api.php?origin=*&format=json&';
  const wykonawcy = new Map();
  async function wikidata(t, a) {
    const s = await json(WD + 'action=query&list=search&srlimit=8&srsearch=' + encodeURIComponent(t + ' ' + a + ' haswbstatement:P175'));
    const ids = (s?.query?.search || []).map(x => x.title);
    if (!ids.length) return 0;
    const e = (await json(WD + 'action=wbgetentities&props=claims|labels|aliases&languages=en|pl|mul&ids=' + ids.join('|')))?.entities || {};
    const kto = [...new Set(Object.values(e).flatMap(x => (x.claims?.P175 || []).map(c => c.mainsnak?.datavalue?.value?.id)))].filter(q => q && !wykonawcy.has(q)).slice(0, 50);
    if (kto.length) {
      const k = (await json(WD + 'action=wbgetentities&props=labels|aliases&languages=en|pl|mul&ids=' + kto.join('|')))?.entities || {};
      for (const q of kto) wykonawcy.set(q, nazwy(k[q]));
    }
    let rok = 0;
    for (const x of Object.values(e)) {
      if (!nazwy(x).some(n => takiSam(n, t))) continue;
      if (!(x.claims?.P175 || []).some(c => (wykonawcy.get(c.mainsnak?.datavalue?.value?.id) || []).some(n => takiSam(n, a)))) continue;
      for (const c of x.claims?.P577 || []) {
        const y = +(c.mainsnak?.datavalue?.value?.time || '+0').slice(1, 5);
        if (okRok(y) && (!rok || y < rok)) rok = y;
      }
    }
    return rok;
  }
  const nazwy = x => [...Object.values(x?.labels || {}).map(l => l.value), ...Object.values(x?.aliases || {}).flat().map(l => l.value)];

  async function wikipedia(t, a) {
    const j = await json('https://pl.wikipedia.org/w/api.php?origin=*&format=json&action=query&generator=search&gsrlimit=5&prop=extracts&exintro=1&explaintext=1&exlimit=5&gsrsearch=' + encodeURIComponent('"' + t.replace(/"/g, '') + '" ' + a));
    for (const p of Object.values(j?.query?.pages || {}).sort((x, y) => x.index - y.index)) {
      const tyt = p.title.replace(/\s*\(.*\)$/, ''), op = (p.extract || '').slice(0, 500);
      if (!takiSam(tyt, t) || !/singel|singiel|utwór|piosenk|przebój/i.test(op) || !z(op).includes(z(a).slice(0, 6))) continue;
      const m = (op.match(/\b(19|20)\d\d\b/g) || []).map(Number).filter(okRok);
      if (m.length) return Math.min(...m);
    }
    return 0;
  }

  // Własny serwer (serwer.mjs) pyta MusicBrainz z podpisem i pilnuje tempa. Bez niego pytamy wprost, najwyżej raz na sekundę.
  const swoj = typeof location !== 'undefined' && !location.hostname.endsWith('github.io') && location.protocol.startsWith('http');
  let kolejkaMB = Promise.resolve();
  async function nagrania(t, a) {
    if (swoj) {
      const j = await json('/mb?t=' + encodeURIComponent(t) + '&a=' + encodeURIComponent(a), 2, 1500);
      if (j) return j;
    }
    const w = kolejkaMB.then(async () => {
      const c = t.replace(/["\\]/g, ' '), k = a.replace(/["\\]/g, ' ');
      const j = await json('https://musicbrainz.org/ws/2/recording?fmt=json&limit=100&query=' + encodeURIComponent(`recording:"${c}" AND artist:"${k}" AND status:official`), 2, 1200); // bywa przeciążony, wtedy odpuszczamy
      return (j?.recordings || []).map(r => [r.title, (r['artist-credit'] || []).map(x => x.name), r['first-release-date'] || '']);
    });
    kolejkaMB = w.then(() => czekaj(1100), () => czekaj(1100));
    return w;
  }
  async function musicbrainz(t, a) {
    const l = (await nagrania(t, a)).filter(([tyt, kto, d]) => d && takiSam(goly(tyt), t) && kto.some(n => takiSam(n, a)))
      .map(x => +x[2].slice(0, 4)).filter(okRok);
    return l.length ? Math.min(...l) : 0;
  }

  // Zwraca {y, pewny}; y = 0, gdy żadna baza nie zna utworu
  async function rok(u) {
    const t = goly(u.t), a = glowny(u.a);
    if (!z(t) || !z(a) || t.length > 70) return { y: 0, pewny: false }; // długie tytuły to składanki
    const [wd, wp] = await Promise.all([wikidata(t, a), wikipedia(t, a)]);
    if (wd && wd === wp) return { y: wd, pewny: true };
    if (!wd && !wp) {
      // część filmów ma w tytule kolejność odwrotną: "Zombie - The Cranberries"
      const t2 = goly(u.a), a2 = glowny(u.t);
      const [wd2, wp2] = await Promise.all([wikidata(t2, a2), wikipedia(t2, a2)]);
      if (wd2 || wp2) return { ...zdecyduj(wd2, wp2, 0), a: u.t, t: u.a };
    }
    return zdecyduj(wd, wp, await musicbrainz(t, a));
  }
  // Dwie zgodne bazy wygrywają. Dalej liczą się Wikidane, chyba że MusicBrainz zna wcześniejsze nagranie.
  // MusicBrainz bywa spóźniony (składanki, reedycje), więc jego późniejsza data niczego nie podważa.
  function zdecyduj(wd, wp, mb) {
    if (wp && wp === mb) return { y: wp, pewny: !wd || Math.abs(wd - wp) <= 1 };
    if (wd) return { y: wd, pewny: !mb || mb >= wd - 1 };
    return { y: wp || mb, pewny: !!(wp && mb && Math.abs(wp - mb) <= 1) };
  }

  async function opis(id) {
    const j = await json('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + id), 2, 600);
    return j ? { tytul: j.title, kanal: j.author_name } : null;
  }

  const api = { rok, opis, rozbierz, zdecyduj, wikidata, wikipedia, musicbrainz, goly, glowny };
  if (typeof module !== 'undefined') module.exports = api; else root.Lata = api;
})(typeof window === 'undefined' ? global : window);
