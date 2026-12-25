// Zasady gry. Czysta logika, bez DOM i sieci, żeby dało się ją testować.
// Utwór: {a: wykonawca, t: tytuł, y: rok, ids: [id filmów YouTube]}
(function (root) {
  const bez = s => (s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ł/g, 'l').replace(/&/g, ' and ');
  const zwin = s => bez(s).replace(/[^a-z0-9]/g, '');

  // Odległość edycyjna, do wybaczania literówek
  function lev(a, b) {
    let p = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const c = [i];
      for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      p = c;
    }
    return p[b.length];
  }
  function warianty(s) {
    const w = new Set();
    const dodaj = x => {
      const z = zwin(x), bezThe = z.replace(/^the/, '');
      if (z.length > 1) w.add(z);
      if (bezThe.length > 2) w.add(bezThe);
    };
    dodaj(s); dodaj(s.replace(/\(.*?\)|\[.*?\]/g, ''));
    for (const m of s.matchAll(/\((.*?)\)/g)) if (zwin(m[1]).length > 5) dodaj(m[1]);
    return [...w];
  }
  const podobne = (x, y) => lev(x, y) <= (y.length < 5 ? 0 : y.length < 9 ? 1 : Math.floor(y.length / 5));

  // Czy wpisany tekst trafia w wykonawcę albo tytuł
  function trafiony(tekst, u) {
    const g = zwin(tekst);
    if (g.length < 2) return false;
    const cele = [...warianty(u.t), ...warianty(u.a)];
    for (const cz of u.a.split(/,| & | feat\.? | i /)) cele.push(...warianty(cz));
    // samo nazwisko też się liczy
    const slowa = bez(u.a).split(/[^a-z0-9]+/).filter(Boolean);
    if (slowa.length > 1 && slowa.length < 4 && slowa.at(-1).length > 4) cele.push(slowa.at(-1));
    const kawalki = [g, ...tekst.split(/\s[-–,/]\s|,/).map(zwin).filter(x => x.length > 1)];
    return cele.some(c => kawalki.some(k => podobne(k, c)) || (c.length > 6 && g.includes(c)));
  }

  const dobrze = (os, i, y) => (i === 0 || os[i - 1].y <= y) && (i === os.length || y <= os[i].y);
  function wstaw(os, u) {
    let i = os.findIndex(k => k.y > u.y);
    if (i < 0) i = os.length;
    os.splice(i, 0, { a: u.a, t: u.t, y: u.y });
    return i;
  }
  function tasuj(t, los = Math.random) {
    t = t.slice();
    for (let i = t.length - 1; i > 0; i--) { const j = Math.floor(los() * (i + 1)); [t[i], t[j]] = [t[j], t[i]]; }
    return t;
  }
  const klucz = u => zwin(u.a) + '|' + zwin(u.t);

  const KOLORY = 10, MAX = 12, ZETONY = 3;

  function nowa(kod) {
    return { kod, faza: 'lobby', runda: 0, gracze: {}, kol: [], kap: null, talia: [], poz: 0, utwor: null,
      cel: 10, czas: 60, start: 40, talie: ['pl', 'sw'], koniecZa: null, wygrani: [], dzwiek: false, info: '' };
  }
  const obecni = s => s.kol.filter(p => s.gracze[p].on);

  function dolacz(s, pid, imie) {
    imie = String(imie || '').replace(/\s+/g, ' ').trim().slice(0, 14) || 'Gracz';
    let g = s.gracze[pid];
    if (!g) {
      if (s.kol.length >= MAX) return false;
      const zajete = new Set(s.kol.map(p => s.gracze[p].k));
      let k = 0; while (zajete.has(k)) k++;
      const inni = new Set(s.kol.map(p => s.gracze[p].n.toLowerCase()));
      let n = imie, i = 2; while (inni.has(n.toLowerCase())) n = imie.slice(0, 12) + ' ' + i++;
      g = s.gracze[pid] = { n, k: k % KOLORY, os: [], zt: 0, on: true, zam: false, poz: null, tekst: '', wynik: null };
      s.kol.push(pid);
      if (s.faza !== 'lobby' && s.faza !== 'koniec') {
        // spóźniony dostaje tyle kart, ile ma ostatni w stawce
        const ile = Math.max(1, Math.min(...s.kol.filter(p => p !== pid).map(p => s.gracze[p].os.length)));
        for (let j = 0; j < ile; j++) { const u = zTalii(s); if (u) wstaw(g.os, u); }
      }
    }
    g.on = true;
    if (!s.kap || !s.gracze[s.kap] || !s.gracze[s.kap].on) s.kap = pid;
    return true;
  }
  function wyjdz(s, pid, naStale) {
    const g = s.gracze[pid]; if (!g) return;
    g.on = false;
    if (naStale && s.faza === 'lobby') { delete s.gracze[pid]; s.kol = s.kol.filter(p => p !== pid); }
    if (s.kap === pid) s.kap = obecni(s)[0] || null;
  }

  function zTalii(s) {
    if (s.poz >= s.talia.length) return null;
    return s.talia[s.poz++];
  }
  // utwory: pula do gry, grane: Set kluczy z poprzednich gier (idą na koniec talii)
  function rozdaj(s, utwory, grane = new Set(), los) {
    const juz = new Set(), pula = [];
    for (const u of utwory) if (!juz.has(klucz(u))) { juz.add(klucz(u)); pula.push(u); }
    const t = tasuj(pula, los);
    s.talia = [...t.filter(u => !grane.has(klucz(u))), ...t.filter(u => grane.has(klucz(u)))];
    s.poz = 0; s.runda = 0; s.wygrani = []; s.utwor = null;
    for (const p of s.kol) {
      const g = s.gracze[p];
      Object.assign(g, { os: [], zt: 0, zam: false, poz: null, tekst: '', wynik: null });
      const u = zTalii(s); if (u) wstaw(g.os, u);
    }
    return nastepny(s, true);
  }
  function nastepny(s, nowaRunda) {
    const u = zTalii(s);
    if (!u) { zakoncz(s); return null; }
    s.utwor = u; s.faza = 'szukam'; s.koniecZa = null;
    if (nowaRunda) s.runda++;
    for (const p of s.kol) Object.assign(s.gracze[p], { zam: false, poz: null, tekst: '', wynik: null });
    return u;
  }
  function gra(s, teraz) { s.faza = 'gra'; s.koniecZa = s.czas ? teraz + s.czas * 1000 : null; }

  function ustaw(s, pid, runda, poz, tekst, zam) {
    const g = s.gracze[pid];
    if (!g || s.faza !== 'gra' || runda !== s.runda || g.zam) return false;
    if (Number.isInteger(poz) && poz >= 0 && poz <= g.os.length) g.poz = poz;
    g.tekst = String(tekst || '').slice(0, 60);
    if (zam && g.poz !== null) g.zam = true;
    return true;
  }
  const wszyscy = s => { const o = obecni(s); return o.length > 0 && o.every(p => s.gracze[p].zam); };

  function odslon(s) {
    if (s.faza !== 'gra') return;
    s.faza = 'wynik'; s.koniecZa = null;
    const u = s.utwor;
    for (const p of s.kol) {
      const g = s.gracze[p];
      const ok = g.poz !== null && dobrze(g.os, g.poz, u.y);
      const zeton = trafiony(g.tekst, u);
      if (zeton) g.zt++;
      const i = ok ? wstaw(g.os, u) : null;
      g.wynik = { ok, zeton, i, byl: g.poz !== null };
    }
    sprawdzKoniec(s);
  }
  function kup(s, pid) {
    const g = s.gracze[pid];
    if (!g || s.faza !== 'wynik' || g.zt < ZETONY || s.wygrani.length) return null;
    const u = zTalii(s); if (!u) return null;
    g.zt -= ZETONY;
    const i = wstaw(g.os, u);
    sprawdzKoniec(s);
    return i;
  }
  function sprawdzKoniec(s) {
    const m = s.kol.filter(p => s.gracze[p].os.length >= s.cel);
    if (m.length) s.wygrani = najlepsi(s, m);
  }
  function najlepsi(s, kto) {
    const w = p => s.gracze[p].os.length * 100 + s.gracze[p].zt;
    const max = Math.max(...kto.map(w));
    return kto.filter(p => w(p) === max);
  }
  function zakoncz(s) {
    s.faza = 'koniec'; s.koniecZa = null;
    if (!s.wygrani.length && s.kol.length) s.wygrani = najlepsi(s, s.kol);
  }

  // To, co wolno wysłać na telefony: przed odsłoną ani słowa o utworze
  function widok(s, teraz) {
    const jawne = s.faza === 'wynik' || s.faza === 'koniec';
    const gracze = {};
    for (const p of s.kol) {
      const g = s.gracze[p];
      gracze[p] = { n: g.n, k: g.k, on: g.on, zt: g.zt, zam: g.zam, poz: g.poz, wynik: jawne ? g.wynik : null, os: g.os.map(k => [k.y, k.t, k.a]) };
    }
    return { faza: s.faza, runda: s.runda, kol: s.kol, gracze, kap: s.kap, cel: s.cel, czas: s.czas, start: s.start, talie: s.talie,
      zostalo: s.koniecZa === null ? null : Math.max(0, s.koniecZa - teraz), wygrani: s.wygrani, dzwiek: s.dzwiek, info: s.info,
      ileUtworow: s.ileUtworow, wlasna: s.wlasna || null, utwor: jawne && s.utwor ? [s.utwor.y, s.utwor.t, s.utwor.a] : null };
  }

  const api = { nowa, dolacz, wyjdz, rozdaj, nastepny, gra, ustaw, wszyscy, odslon, kup, zakoncz, widok, trafiony, dobrze, wstaw, tasuj, klucz, zwin, obecni, ZETONY, MAX };
  if (typeof module !== 'undefined') module.exports = api; else root.Gra = api;
})(this);
