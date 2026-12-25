(function () {
  const $ = s => document.querySelector(s);
  const scena = $('#scena'), ekranGrajka = $('#grajek'), pasek = $('#pasek');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const odm = (n, a, b, c) => n === 1 ? a : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) ? b : c;
  const kart = n => n + ' ' + odm(n, 'karta', 'karty', 'kart');
  const pamiec = {
    wez(k, d) { try { const v = localStorage.getItem('pcp-' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    zapisz(k, v) { try { v === null ? localStorage.removeItem('pcp-' + k) : localStorage.setItem('pcp-' + k, JSON.stringify(v)); } catch (e) {} },
  };
  const LITERY = 'ABCDEFGHJKLMNPRSTUWXYZ';
  const losowyKod = () => Array.from(crypto.getRandomValues(new Uint32Array(5)), x => LITERY[x % LITERY.length]).join('');
  const czystyKod = s => String(s || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5);
  const dekada = y => 'd' + Math.floor(Math.max(1920, Math.min(2029, y)) / 10);
  const inicjal = n => esc([...n][0].toUpperCase());

  let budzik = null;
  async function nieGas() { try { budzik = await navigator.wakeLock?.request('screen'); } catch (e) {} }

  function komunikat(t) { pasek.textContent = t || ''; pasek.hidden = !t; }

  const plyta = (kreci, znak) => `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="49" fill="#0c0f26"/><g class="${kreci ? 'kreci' : ''}"><circle cx="50" cy="50" r="42" fill="none" stroke="#2d3365" stroke-width="1.4"/><circle cx="50" cy="50" r="35" fill="none" stroke="#2d3365" stroke-width="1.4"/><path d="M50 12a38 38 0 0 1 27 11L62 38a17 17 0 0 0-12-5zM50 88a38 38 0 0 1-27-11l15-15a17 17 0 0 0 12 5z" fill="#3d4588" opacity=".75"/><circle cx="50" cy="50" r="19" fill="#ffdd2d"/>${znak ? `<text x="50" y="60" text-anchor="middle" font-family="Rubik,sans-serif" font-weight="900" font-size="28" fill="#14183a">${znak}</text>` : '<circle cx="50" cy="50" r="3.5" fill="#14183a"/>'}</g></svg>`;

  const obraz = `<svg class="obraz" viewBox="-12 0 572 500" role="img" aria-label="Płyta ze znakiem zapytania nad luką między kartami 1978 i 1991">
    <g font-family="Rubik,sans-serif" font-weight="900" text-anchor="middle" fill="#14183a">
      <rect x="-12" y="470" width="572" height="8" rx="4" fill="#1c32b8"/>
      <g transform="rotate(-3 70 400)"><rect x="0" y="322" width="146" height="146" rx="16" fill="#ffa24d"/><text x="73" y="412" font-size="48">1978</text></g>
      <g transform="rotate(3 420 400)"><rect x="362" y="320" width="146" height="146" rx="16" fill="#7ce7bd"/><text x="435" y="410" font-size="48">1991</text></g>
      <g transform="rotate(6 560 400)"><rect x="530" y="330" width="150" height="150" rx="16" fill="#9ad3ff"/></g>
      <rect x="170" y="322" width="168" height="146" rx="16" fill="none" stroke="#cfd6ff" stroke-width="4" stroke-dasharray="4 14" stroke-linecap="round"/>
    </g>
    <circle cx="268" cy="172" r="160" fill="#1c32b8"/>
    <g><circle cx="254" cy="160" r="158" fill="#0c0f26"/>
      <g class="kreci"><circle cx="254" cy="160" r="158" fill="none"/>
      <g fill="none" stroke="#2d3365" stroke-width="3"><circle cx="254" cy="160" r="142"/><circle cx="254" cy="160" r="126"/><circle cx="254" cy="160" r="110"/><circle cx="254" cy="160" r="94"/><circle cx="254" cy="160" r="78"/></g>
      <path d="M254 12a148 148 0 0 1 104 43L298 116a62 62 0 0 0-44-18zM254 308a148 148 0 0 1-104-43l60-61a62 62 0 0 0 44 18z" fill="#3d4588" opacity=".7"/>
      <circle cx="254" cy="160" r="60" fill="#ffdd2d"/>
      <text x="254" y="193" text-anchor="middle" font-family="Rubik,sans-serif" font-weight="900" font-size="92" fill="#14183a">?</text></g></g>
  </svg>`;

  /* ---------- start ---------- */
  function ekranStart() {
    komunikat(''); ekranGrajka.hidden = true; scena.hidden = false;
    const stara = pamiec.wez('gra', null);
    const wznow = stara && Date.now() - stara.kiedy < 6 * 3600e3 && stara.s.kol.length ? stara : null;
    scena.innerHTML = `<div class="start">
      <div><h1>Przed czy po?</h1><p class="lead">Leci piosenka. Wstawiasz ją na swoją oś czasu, przed albo po innych. Trafisz, karta zostaje. Kto pierwszy uzbiera komplet, wygrywa.</p></div>
      ${obraz}
      <div class="wybor">
        <button id="nowa">Nowa gra, muzyka z tego urządzenia</button>
        ${wznow ? `<button id="wznow" class="cichy">Wróć do gry ${esc(wznow.s.kod)}</button>` : ''}
        <form id="wejdz"><input type="text" id="kod" maxlength="5" autocomplete="off" autocapitalize="characters" placeholder="Kod gry" aria-label="Kod gry"><button class="cichy">Dołącz</button></form>
        <p class="dopisek">Laptop albo tablet gra muzykę. Każdy gracz ma własny telefon.</p>
      </div></div>`;
    $('#nowa').onclick = () => grajek(null);
    if (wznow) $('#wznow').onclick = () => grajek(wznow.s);
    $('#wejdz').onsubmit = e => { e.preventDefault(); const k = czystyKod($('#kod').value); if (k.length === 5) location.hash = k; else $('#kod').focus(); };
  }

  /* ---------- telefon ---------- */
  function telefon(kod) {
    ekranGrajka.hidden = true; scena.hidden = false;
    let ja = pamiec.wez('ja', null);
    if (!ja) { ja = 'g' + Math.random().toString(36).slice(2, 10); pamiec.zapisz('ja', ja); }
    const naKarcie = (() => { try { return sessionStorage.getItem('pcp-' + kod); } catch (e) { return null; } })();
    if (naKarcie) return start(naKarcie);
    scena.innerHTML = `<form class="wejscie" id="imie-form"><h2>Gra <span class="kod">${esc(kod)}</span></h2>
      <label for="imie">Jak masz na imię?</label><input type="text" id="imie" maxlength="14" autocomplete="given-name" value="${esc(pamiec.wez('imie', ''))}">
      <button>Wchodzę</button><button type="button" class="tekst" id="wroc">To nie ta gra</button></form>`;
    $('#wroc').onclick = () => { location.hash = ''; };
    $('#imie-form').onsubmit = e => {
      e.preventDefault(); const n = $('#imie').value.trim(); if (!n) return $('#imie').focus();
      pamiec.zapisz('imie', n); try { sessionStorage.setItem('pcp-' + kod, n); } catch (e) {}
      nieGas(); start(n);
    };

    async function start(imie) {
      let s = null, v = 0, ostatnio = 0, kiedy = Date.now(), poz = null, tekst = '', wysylaneZam = false, klucz = '', mnie = false, zakonczone = false;
      scena.innerHTML = `<div class="tel"><div class="gora" id="t-gora"></div><div id="t-srodek"><p class="czeka">Łączę z grą ${esc(kod)}…</p></div></div><div class="dol" id="t-dol" hidden><div></div></div>`;
      const gora = $('#t-gora'), srodek = $('#t-srodek'), dol = $('#t-dol');
      const l = await Lacze.polacz({ kod, ja, grajek: false, stan: ok => { if (ok) melduj(); }, odbierz: przyszlo });
      window.__lacze = l;
      const melduj = () => l?.wyslij({ t: 'jestem', n: imie });
      const slij = d => l.wyslij({ ...d, r: s?.runda });
      melduj();
      const puls = setInterval(() => {
        melduj();
        if (wysylaneZam && s?.faza === 'gra' && !s.gracze[ja]?.zam) slij({ t: 'poz', i: poz, x: tekst, z: true });
      }, 3000);
      const zegar = setInterval(() => {
        const cisza = Date.now() - ostatnio;
        if (zakonczone) return;
        if (!ostatnio && Date.now() - kiedy > 9000) komunikat(l.ile() ? 'Nie widzę gry ' + kod + '. Sprawdź kod i czy grajek ma otwartą stronę.' : 'Brak internetu. Próbuję dalej…');
        else if (ostatnio && cisza > 11000) { komunikat('Tracę kontakt z grajkiem. Próbuję dalej…'); l.obudz(); }
        else if (ostatnio) komunikat('');
        czas();
      }, 250);
      const widoczny = () => { if (document.visibilityState === 'visible') { l.obudz(); melduj(); nieGas(); } };
      document.addEventListener('visibilitychange', widoczny);
      window.addEventListener('hashchange', () => { zakonczone = true; clearInterval(puls); clearInterval(zegar); l.wyslij({ t: 'pa' }); setTimeout(() => l.rozlacz(), 300); document.removeEventListener('visibilitychange', widoczny); }, { once: true });

      function przyszlo(m) {
        if (m.t === 'pelno') { zakonczone = true; komunikat('Ta gra ma już komplet graczy.'); return; }
        if (m.t !== 'stan' || m.v <= v) { if (m.t === 'stan') ostatnio = Date.now(); return; }
        v = m.v; ostatnio = Date.now();
        const nowaRunda = !s || s.runda !== m.s.runda || (m.s.faza === 'szukam' && s.faza !== 'szukam');
        const stare = s; s = m.s; kiedy = Date.now(); mnie = !!s.gracze[ja];
        if (nowaRunda) { poz = null; tekst = ''; wysylaneZam = false; }
        if (s.faza === 'gra' && poz === null && s.gracze[ja]?.poz != null) poz = s.gracze[ja].poz;
        if (s.faza === 'wynik' && stare?.faza === 'gra' && mnie) navigator.vibrate?.(s.gracze[ja].wynik?.ok ? 60 : [40, 60, 40]);
        rysuj();
      }

      function czas() {
        const i = $('#t-czas'); if (!i || !s) return;
        if (s.faza !== 'gra' || s.zostalo === null) { i.style.transform = 'scaleX(' + (s.faza === 'gra' ? 1 : 0) + ')'; return; }
        const z = Math.max(0, s.zostalo - (Date.now() - kiedy));
        i.style.transform = `scaleX(${z / (s.czas * 1000)})`;
        i.parentNode.classList.toggle('malo', z < 10000);
      }

      function rysuj() {
        if (!mnie) return;
        const g = s.gracze[ja], szef = s.kap === ja;
        const k = JSON.stringify([s.faza, s.runda, g.os.length, g.zam, g.zt, s.wygrani, s.info]);
        const tablica = JSON.stringify([s.kol, s.gracze, s.kap, s.dzwiek, s.ileUtworow > 19]);
        gora.innerHTML = s.faza === 'lobby' ? `<div class="rzad"><strong class="kod">${esc(kod)}</strong></div>`
          : `<div class="rzad"><strong>${s.runda ? 'Utwór ' + s.runda : ''}</strong><span class="zetony"><i class="zeton"></i>${g.zt}</span><strong>${g.os.length} z ${s.cel}</strong></div><div class="licznik"><i id="t-czas"></i></div>`;
        czas();
        if (s.faza === 'gra') {
          if (k !== klucz) rysujOs(g);
          const c = $('#t-czekam'); if (c) c.textContent = czekamyNa();
        } else if (k + tablica !== klucz) {
          if (s.faza === 'lobby') lobby(szef);
          else if (s.faza === 'szukam') { srodek.innerHTML = `<div class="tajna zam">${plyta(true, '?')}<div><strong>${s.info ? esc(s.info) : 'Zaraz zagra…'}</strong></div></div>${osHtml(g)}`; ustawDol(szef && s.info ? '<button class="cichy" data-a="pomin">Pomiń ten utwór</button>' : ''); }
          else if (s.faza === 'wynik') wynik(g, szef);
          else koniec(szef);
          klucz = k + tablica; return;
        }
        klucz = s.faza === 'gra' ? k : k + tablica;
      }
      const czekamyNa = () => { const n = s.kol.filter(p => s.gracze[p].on && !s.gracze[p].zam).map(p => s.gracze[p].n); return n.length ? 'Czekamy: ' + n.join(', ') : 'Wszyscy gotowi'; };
      function ustawDol(h) { dol.hidden = !h; dol.firstElementChild.innerHTML = h; }
      dol.addEventListener('click', e => { const a = e.target.closest('[data-a]')?.dataset.a; if (a === 'zam') zatwierdz(); else if (a) { slij({ t: a }); if (a === 'dalej' || a === 'start') { e.target.disabled = true; setTimeout(() => { e.target.disabled = false; }, 2500); } } });
      srodek.addEventListener('click', e => { const a = e.target.closest('[data-a]')?.dataset.a; if (a) { slij({ t: a }); e.target.disabled = true; } });

      function lobby(szef) {
        const ilu = s.kol.length;
        srodek.innerHTML = `<div class="sekcja"><h2>Jesteś w grze</h2>
          <p>${szef ? (s.dzwiek ? 'Prowadzisz. Zacznij, gdy wszyscy wejdą.' : 'Prowadzisz. Najpierw sprawdźcie dźwięk na grajku.') : 'Zaczyna ' + esc(s.gracze[s.kap]?.n || 'prowadzący') + '.'}</p></div>
          <div class="sekcja"><h3>${ilu} ${odm(ilu, 'gracz', 'gracze', 'graczy')}</h3><ul class="gracze">${s.kol.map(p => chip(s.gracze[p])).join('')}</ul></div>
          <div class="sekcja"><h3>Jak grać</h3><p>Przeciągnij płytę ze znakiem zapytania tam, gdzie pasuje rok piosenki, i zatwierdź. Gdy rozpoznasz wykonawcę albo tytuł, wpisz go i zgarnij żeton. Trzy żetony to dodatkowa karta.</p></div>`;
        ustawDol(szef ? `<button data-a="start" ${s.dzwiek && s.ileUtworow > 19 ? '' : 'disabled'}>Zaczynamy</button>` : '');
      }

      function rysujOs(g) {
        srodek.innerHTML = `<ol class="os" id="os"></ol>`;
        const os = $('#os');
        if (poz === null) poz = Math.floor(g.os.length / 2) + (g.os.length === 1 ? 1 : 0);
        poz = Math.min(poz, g.os.length);
        const ruszalem = g.poz !== null || $('#os').dataset.r;
        const opis = i => g.os.length === 0 ? '' : i === 0 ? 'przed ' + g.os[0][0] : i === g.os.length ? 'po ' + g.os.at(-1)[0] : g.os[i - 1][0] === g.os[i][0] ? 'też ' + g.os[i][0] : `od ${g.os[i - 1][0]} do ${g.os[i][0]}`;
        const rys = () => {
          const zam = s.gracze[ja].zam || wysylaneZam;
          let h = '';
          for (let i = 0; i <= g.os.length; i++) {
            if (i === poz) h += `<li><div class="tajna ${zam ? 'zam' : ''}" id="tajna" ${zam ? '' : 'tabindex="0"'} role="group" aria-label="Twoje miejsce: ${opis(i)}">${plyta(true, '?')}<div><strong>${opis(i)}</strong><span>${zam ? 'zatwierdzone' : 'teraz leci, przeciągnij'}</span></div><div class="uchwyt"><i></i><i></i><i></i></div></div></li>`;
            else h += `<li><button type="button" class="szpara" data-i="${i}" ${zam ? 'disabled' : ''} aria-label="Wstaw ${opis(i)}"><span></span></button></li>`;
            if (i < g.os.length) h += karta(g.os[i]);
          }
          os.innerHTML = h;
          podepnij(zam);
        };
        const ustawPoz = i => { if (i === poz) return; poz = i; navigator.vibrate?.(8); rys(); wyslijPoz(); };
        let wysylka = null;
        const wyslijPoz = () => { clearTimeout(wysylka); wysylka = setTimeout(() => { if (s.faza === 'gra' && !wysylaneZam) slij({ t: 'poz', i: poz, x: tekst, z: false }); }, 250); };
        function podepnij(zam) {
          if (zam) return;
          os.querySelectorAll('.szpara').forEach(b => { b.onclick = () => ustawPoz(+b.dataset.i); });
          const t = $('#tajna');
          t.onkeydown = e => { const d = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0; if (d) { e.preventDefault(); ustawPoz(Math.max(0, Math.min(g.os.length, poz + d))); $('#tajna').focus(); } };
          t.onpointerdown = e => { e.preventDefault(); ciagnij(e); };
        }
        // przeciąganie: płyta wskakuje w lukę najbliższą palcowi
        function ciagnij(e0) {
          let y = e0.clientY, zyje = true;
          const krok = () => {
            if (!zyje) return;
            const dolna = innerHeight - dol.offsetHeight - 60;
            if (y > dolna) scrollBy(0, 9); else if (y < 130) scrollBy(0, -9);
            let i = 0;
            os.querySelectorAll('.karta').forEach(k => { const r = k.getBoundingClientRect(); if (r.top + r.height / 2 < y) i++; });
            ustawPoz(i);
            requestAnimationFrame(krok);
          };
          const ruch = e => { y = e.clientY; e.preventDefault(); };
          const stop = () => { zyje = false; removeEventListener('pointermove', ruch); removeEventListener('pointerup', stop); removeEventListener('pointercancel', stop); removeEventListener('touchmove', blok); };
          const blok = e => e.preventDefault();
          addEventListener('pointermove', ruch, { passive: false }); addEventListener('pointerup', stop); addEventListener('pointercancel', stop); addEventListener('touchmove', blok, { passive: false });
          requestAnimationFrame(krok);
        }
        rys();
        if (g.poz === null && !g.zam) wyslijPoz();
        rysujOs.odswiez = rys;
        if (g.zam || wysylaneZam) dolZam();
        else {
          ustawDol(`<input type="text" id="typ" maxlength="60" autocomplete="off" autocorrect="off" enterkeyhint="done" placeholder="Co teraz leci? Wpisz za żeton" aria-label="Wykonawca lub tytuł" value="${esc(tekst)}"><button data-a="zam">Zatwierdzam</button>${s.kap === ja ? '<button class="tekst" data-a="pomin">Pomiń ten utwór</button>' : ''}`);
          const t = $('#typ'); t.oninput = () => { tekst = t.value; wyslijPoz(); }; t.onkeydown = e => { if (e.key === 'Enter') t.blur(); };
        }
      }
      function dolZam() { ustawDol(`<p id="t-czekam">${esc(czekamyNa())}</p>${s.kap === ja ? '<button class="cichy" data-a="odslon">Odsłoń już teraz</button>' : ''}`); }
      function zatwierdz() {
        if (s.faza !== 'gra') return;
        wysylaneZam = true; slij({ t: 'poz', i: poz, x: tekst, z: true });
        rysujOs.odswiez(); dolZam(); navigator.vibrate?.(25);
      }

      const osHtml = (g, nowa) => `<ol class="os" style="gap:8px">${g.os.map((k, i) => karta(k, i === nowa)).join('')}</ol>`;
      const karta = (k, nowa) => `<li class="${nowa ? 'nowa' : ''}"><div class="karta"><b class="${dekada(k[0])}">${k[0]}</b><div><strong>${esc(k[1])}</strong><span>${esc(k[2])}</span></div></div></li>`;

      function wynik(g, szef) {
        const [y, t, a] = s.utwor, w = g.wynik || {};
        const rob = w.ok ? 'Trafione. Karta jest twoja.' : w.byl ? 'Pudło. Karta przepada.' : 'Bez odpowiedzi.';
        srodek.innerHTML = `<div class="odslona ${dekada(y)}"><b>${y}</b><strong>${esc(t)}</strong>${esc(a)}</div>
          <div class="werdykt ${w.ok ? '' : 'zle'}">${rob}${w.zeton ? '<p>Rozpoznane, masz żeton.</p>' : ''}</div>
          ${g.zt >= Gra.ZETONY && !s.wygrani.length ? `<button data-a="kup">Kup kartę za ${Gra.ZETONY} żetony</button>` : ''}
          <div class="sekcja"><h3>Tabela</h3>${tabela()}</div><div class="sekcja"><h3>Twoja oś czasu</h3>${osHtml(g, w.ok ? w.i : -1)}</div>`;
        scrollTo(0, 0);
        const n = s.wygrani.length ? 'Pokaż wyniki' : 'Następny utwór';
        ustawDol(szef ? `<button data-a="dalej">${n}</button>` : `<p>${s.wygrani.length ? 'Mamy zwycięzcę!' : 'Dalej puszcza ' + esc(s.gracze[s.kap]?.n || 'prowadzący') + '.'}</p>`);
      }
      const tabela = () => tabelaHtml(s, ja);
      function koniec(szef) {
        const ja2 = s.wygrani.includes(ja), kto = s.wygrani.map(p => s.gracze[p]?.n).filter(Boolean);
        srodek.innerHTML = `<div class="koniec"><h1>${ja2 ? (kto.length > 1 ? 'Remis!' : 'Wygrywasz!') : 'Koniec'}</h1><p>${kto.length > 1 ? 'Wygrywają: ' : 'Wygrywa '}${esc(kto.join(', '))}.</p>${tabela()}<div class="sekcja"><h3>Twoja oś czasu</h3>${osHtml(s.gracze[ja])}</div></div>`;
        scrollTo(0, 0);
        ustawDol(szef ? '<button data-a="jeszcze">Jeszcze raz</button>' : '');
      }
    }
  }
  const chip = g => `<li class="${g.on ? '' : 'niema'}"><span class="awatar k${g.k}">${inicjal(g.n)}</span>${esc(g.n)}</li>`;
  function tabelaHtml(s, ja) {
    const l = s.kol.map(p => [p, s.gracze[p]]).sort((a, b) => b[1].os.length - a[1].os.length || b[1].zt - a[1].zt);
    return `<ul class="tabela">${l.map(([p, g]) => `<li class="${g.on ? '' : 'niema'}"><span class="awatar k${g.k}">${inicjal(g.n)}</span><div><strong>${esc(g.n)}${p === ja ? ' (ty)' : ''}</strong><div class="slupek"><i style="width:${Math.min(100, g.os.length / s.cel * 100)}%"></i></div></div><em>${kart(g.os.length)}${g.zt ? ' + ' + g.zt + ' ' + odm(g.zt, 'żeton', 'żetony', 'żetonów') : ''}</em></li>`).join('')}</ul>`;
  }

  /* ---------- grajek ---------- */
  async function grajek(stary) {
    scena.hidden = true; ekranGrajka.hidden = false; komunikat(''); nieGas();
    const s = stary || Gra.nowa(losowyKod());
    const ust = pamiec.wez('ustawienia', null);
    const swieta = (d => (d.getMonth() === 11 && d.getDate() > 5) || (d.getMonth() === 0 && d.getDate() < 7))(new Date());
    if (!stary) {
      Object.assign(s, ust || {});
      if (!ust) s.talie = swieta ? ['pl', 'sw', 'xm'] : ['pl', 'sw'];
    }
    s.dzwiek = false;
    let wlasna = pamiec.wez('wlasna', null); // {nazwa, u:[{id,a,t,y,pewny}]}
    let sprawdzam = null, wersja = Date.now(), pokazLata = false, puszczanie = 0;
    const slyszany = {};
    const prawa = $('#prawa'), pod = $('#pod-filmem');

    const pula = () => {
      const l = s.talie.filter(k => TALIE[k]).flatMap(k => TALIE[k].u);
      if (s.talie.includes('wl') && wlasna) l.push(...wlasna.u.filter(u => u.y).map(u => ({ a: u.a, t: u.t, y: u.y, ids: [u.id] })));
      return l;
    };
    const l = await Lacze.polacz({ kod: s.kod, ja: 'grajek', grajek: true, stan: ok => { if (ok) nadaj(); rysuj(); }, odbierz: przyszlo });
    window.__gra = s;

    function nadaj() {
      s.ileUtworow = new Set(pula().map(Gra.klucz)).size;
      wersja = Math.max(wersja + 1, Date.now());
      l.wyslij({ t: 'stan', v: wersja, s: Gra.widok(s, Date.now()) });
    }
    function zmiana() {
      nadaj(); rysuj();
      pamiec.zapisz('gra', s.kol.length ? { kiedy: Date.now(), s } : null);
    }
    setInterval(() => {
      let zm = false;
      for (const p of s.kol) if (s.gracze[p].on && Date.now() - (slyszany[p] || 0) > 20000) { Gra.wyjdz(s, p); zm = true; }
      if (zm) { sprawdzGotowych(); zmiana(); } else nadaj();
      if (!l.ile()) l.obudz();
    }, 3000);
    setInterval(() => { if (s.faza === 'gra' && s.koniecZa && Date.now() > s.koniecZa + 400) odslon(); }, 250);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') nieGas(); });
    addEventListener('beforeunload', e => { if (s.faza !== 'lobby' && s.faza !== 'koniec') e.preventDefault(); });

    function przyszlo(m, od) {
      const byl = s.gracze[od]?.on;
      if (m.t === 'jestem') {
        slyszany[od] = Date.now();
        if (!byl) { if (Gra.dolacz(s, od, m.n)) zmiana(); else l.wyslij({ t: 'pelno' }); }
        return;
      }
      if (!s.gracze[od]) return;
      slyszany[od] = Date.now();
      const szef = s.kap === od;
      if (m.t === 'pa') { Gra.wyjdz(s, od, true); sprawdzGotowych(); zmiana(); }
      else if (m.t === 'poz') { if (Gra.ustaw(s, od, m.r, m.i, m.x, m.z)) { if (m.z) { if (!sprawdzGotowych()) zmiana(); } } }
      else if (m.t === 'kup') { if (Gra.kup(s, od) !== null) zmiana(); }
      else if (szef && m.t === 'start') zacznij();
      else if (szef && m.t === 'jeszcze') { if (s.faza === 'koniec') zacznij(); }
      else if (szef && m.t === 'dalej' && m.r === s.runda) dalej();
      else if (szef && m.t === 'pomin' && m.r === s.runda) pomin();
      else if (szef && m.t === 'odslon' && m.r === s.runda) odslon();
    }
    function sprawdzGotowych() { if (s.faza === 'gra' && Gra.wszyscy(s)) { odslon(); return true; } return false; }

    function zacznij() {
      if (!s.dzwiek || !Gra.obecni(s).length || !['lobby', 'koniec'].includes(s.faza) || pula().length < 20) return;
      Gra.rozdaj(s, pula(), new Set(pamiec.wez('grane', [])));
      puszczaj();
    }
    function dalej() {
      if (s.faza !== 'wynik') return;
      if (s.wygrani.length) { Gra.zakoncz(s); yt?.pauseVideo?.(); return zmiana(); }
      Gra.nastepny(s, true); puszczaj();
    }
    function pomin() { if (s.faza === 'gra' || s.faza === 'szukam') { Gra.nastepny(s, false); puszczaj(); } }
    function odslon() { if (s.faza !== 'gra') return; Gra.odslon(s); zmiana(); }

    async function puszczaj() {
      const nr = ++puszczanie; s.info = ''; zmiana();
      while (s.faza === 'szukam' && nr === puszczanie) {
        const u = s.utwor; let ok = false;
        for (const id of u.ids) { ok = await zagraj(id, s.start, nr); if (ok || nr !== puszczanie) break; }
        if (nr !== puszczanie) return;
        if (ok) {
          const grane = pamiec.wez('grane', []); grane.push(Gra.klucz(u)); pamiec.zapisz('grane', grane.slice(-250));
          s.info = ''; Gra.gra(s, Date.now()); return zmiana();
        }
        if (!Gra.nastepny(s, false)) return zmiana();
      }
      if (s.faza === 'koniec') zmiana();
    }

    /* odtwarzacz */
    let yt = null, naStan = null, naEkranieProbka = true;
    function zagraj(id, od, nr) {
      return new Promise(res => {
        let gotowe = false;
        const fin = ok => { if (gotowe) return; gotowe = true; clearTimeout(t1); clearTimeout(t2); clearInterval(t3); naStan = null; if (s.info) { s.info = ''; } res(ok); };
        const t1 = setTimeout(() => { s.info = 'Stuknij płytę na grajku'; zmiana(); }, 7000);
        const t2 = setTimeout(() => fin(false), 20000);
        const t3 = setInterval(() => { if (nr !== puszczanie) fin(false); }, 200);
        naStan = (co, v) => { if (co === 'blad') fin(false); else if (v === 1) fin(true); };
        if (naEkranieProbka) { naEkranieProbka = false; rysuj(); }
        yt.loadVideoById({ videoId: id, startSeconds: od });
      });
    }
    window.onYouTubeIframeAPIReady = () => {
      yt = new YT.Player('film', {
        videoId: probka(), playerVars: { playsinline: 1, rel: 0, origin: location.origin },
        events: {
          onReady: () => rysuj(),
          onStateChange: e => {
            naStan?.('stan', e.data);
            if (e.data === 1 && !s.dzwiek) { s.dzwiek = true; if (stary && naEkranieProbka && ['gra', 'szukam'].includes(s.faza)) { if (s.faza === 'gra') s.faza = 'szukam'; puszczaj(); } zmiana(); }
            if (e.data === 0 && (s.faza === 'gra' || s.faza === 'wynik')) { yt.seekTo(s.start); yt.playVideo(); }
            if (e.data === 5) naListe?.();
          },
          onError: e => { naStan?.('blad', e.data); naListe?.(true); },
        },
      });
    };
    const probka = () => (s.talie.includes('xm') ? TALIE.xm : TALIE.pl).u.find(u => /Last Christmas|Kiler/.test(u.t)).ids[0];
    if (!window.YT) { const j = document.createElement('script'); j.src = 'https://www.youtube.com/iframe_api'; j.onerror = () => komunikat('Nie mogę wczytać odtwarzacza YouTube. Sprawdź internet albo blokadę reklam.'); document.head.append(j); }
    else window.onYouTubeIframeAPIReady();

    /* własna playlista */
    let naListe = null;
    async function wczytajPlayliste(adres) {
      const id = (adres.match(/[?&]list=([\w-]+)/) || adres.match(/^([\w-]{13,})$/) || [])[1];
      if (!id) return stanListy('To nie wygląda na link do playlisty.');
      if (!yt?.cuePlaylist) return stanListy('Odtwarzacz jeszcze się wczytuje. Spróbuj za chwilę.');
      stanListy('Wczytuję playlistę…');
      const filmy = await new Promise(res => {
        const t = setTimeout(() => { naListe = null; res(yt.getPlaylist() || []); }, 9000);
        naListe = blad => { const p = yt.getPlaylist(); if (blad || p?.length) { clearTimeout(t); naListe = null; res(blad ? [] : p); } };
        yt.cuePlaylist({ listType: 'playlist', list: id });
      });
      naEkranieProbka = true; yt.cueVideoById(probka());
      if (!filmy?.length) return stanListy('Nie mogę otworzyć tej playlisty. Ustaw ją w YouTube jako publiczną albo niepubliczną, nie prywatną.');
      const znane = new Map((wlasna?.u || []).map(u => [u.id, u])), wynik = [];
      const ja = sprawdzam = { ile: filmy.length, zrobione: 0 };
      wlasna = { u: wynik }; if (!s.talie.includes('wl')) s.talie.push('wl');
      stanListy('');
      // Kto nie dostał pewnego roku za pierwszym razem, wraca raz na koniec kolejki
      const kolej = filmy.map(f => [f, false]);
      await Promise.all(Array.from({ length: 3 }, async () => {
        while (kolej.length && sprawdzam === ja) {
          const [f, drugi] = kolej.shift();
          let u = drugi ? wynik.find(x => x.id === f) : znane.get(f);
          if (!u || !u.y || !u.pewny) {
            const o = u?.o || await Lata.opis(f);
            if (o) {
              const r = Lata.rozbierz(o.tytul, o.kanal), y = await Lata.rok(r);
              if (sprawdzam !== ja) return;
              if (!u || y.y) { const n = { id: f, a: r.a, t: r.t, ...y, o }; if (u && drugi) Object.assign(u, n); else u = n; }
            }
          }
          if (u && !drugi) wynik.push(u);
          if (u && !drugi && !u.pewny && u.t.length <= 70) { kolej.push([f, true]); ja.ile++; }
          ja.zrobione++; pamiec.zapisz('wlasna', wlasna); if (s.faza === 'lobby') { nadaj(); rysuj(); }
        }
      }));
      if (sprawdzam === ja) sprawdzam = null;
      stanListy('');
    }
    let tekstListy = '';
    function stanListy(t) { tekstListy = t; rysuj(); }

    /* ekran */
    let qr = '';
    const adres = () => location.origin + location.pathname + location.search + '#' + s.kod;
    function kodQr() { if (!qr) { const q = qrcode(0, 'M'); q.addData(adres()); q.make(); qr = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); } return qr; }
    let stareP = '', stareL = '';
    function wstawHtml(el, h, stare) { if (h === stare) return h; const a = document.activeElement?.id, v = a && el.contains(document.activeElement) ? document.activeElement : null; const tr = v?.value, sc = el.querySelector('.lista-lat')?.scrollTop; el.innerHTML = h; if (v && $('#' + a)) { $('#' + a).focus(); if (v.type === 'text') $('#' + a).value = tr; } if (sc && el.querySelector('.lista-lat')) el.querySelector('.lista-lat').scrollTop = sc; return h; }

    function rysuj() {
      const o = Gra.obecni(s).length, gotowych = Gra.obecni(s).filter(p => s.gracze[p].zam).length;
      komunikat(l && !l.ile() ? 'Brak połączenia. Próbuję dalej…' : '');
      let P = '', L = '';
      const wejscie = `<div class="dolacz"><div class="qr">${kodQr()}</div><div><h2>Dołącz telefonem</h2><span class="kod">${esc(s.kod)}</span><p class="dopisek">Zeskanuj kod albo wejdź na ${esc((location.host + location.pathname).replace(/index\.html$/, ''))}</p></div></div>`;
      if (s.faza === 'lobby') {
        const n = new Set(pula().map(Gra.klucz)).size;
        L = `<div class="krok ${s.dzwiek ? 'ok' : ''}"><h3>${s.dzwiek ? 'Dźwięk działa' : 'Włącz film i ustaw głośność'}</h3><p>${s.dzwiek ? 'Zatrzymaj próbkę, kiedy chcesz.' : 'Bez tego przeglądarka nie pozwoli grać muzyki w trakcie gry.'}</p></div>
          <fieldset class="talie"><legend>Z czego gramy</legend>${Object.entries(TALIE).map(([k, t]) => `<label><input type="checkbox" id="talia-${k}" data-talia="${k}" ${s.talie.includes(k) ? 'checked' : ''}>${t.nazwa} (${t.u.length})</label>`).join('')}${wlasna ? `<label><input type="checkbox" id="talia-wl" data-talia="wl" ${s.talie.includes('wl') ? 'checked' : ''}>Własna (${wlasna.u.filter(u => u.y).length})</label>` : ''}</fieldset>
          <div class="ustawienia"><label>Gramy do<select id="u-cel" data-u="cel">${[5, 7, 10, 12].map(x => `<option value="${x}" ${x === s.cel ? 'selected' : ''}>${kart(x)}</option>`).join('')}</select></label>
          <label>Czas na utwór<select id="u-czas" data-u="czas">${[[30, '30 sekund'], [45, '45 sekund'], [60, '60 sekund'], [90, '90 sekund'], [0, 'bez limitu']].map(([x, t]) => `<option value="${x}" ${x === s.czas ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
          <label>Start utworu<select id="u-start" data-u="start">${[[0, 'od początku'], [40, 'od 40. sekundy']].map(([x, t]) => `<option value="${x}" ${x === s.start ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div>
          <div class="playlista"><h3>Własna playlista</h3><form id="pl-form"><input type="text" id="pl-adres" placeholder="Link z YouTube lub YouTube Music" aria-label="Link do playlisty"><button class="cichy">Dodaj</button></form>${opisListy()}</div>`;
        P = `${wejscie}<div class="sekcja" style="margin:0"><h3>${s.kol.length ? s.kol.length + ' ' + odm(s.kol.length, 'gracz', 'gracze', 'graczy') : 'Czekam na graczy'}</h3><ul class="gracze">${s.kol.map(p => chip(s.gracze[p])).join('')}</ul></div>
          <div class="rzad"><button id="h-start" ${s.dzwiek && o && n > 19 ? '' : 'disabled'}>Zaczynamy</button><span class="dopisek">${n < 20 ? 'Potrzeba co najmniej 20 utworów.' : !s.dzwiek ? 'Najpierw sprawdź dźwięk.' : n + ' ' + odm(n, 'utwór', 'utwory', 'utworów') + ' w puli.'}</span></div>`;
      } else if (s.faza === 'koniec') {
        const kto = s.wygrani.map(p => s.gracze[p]?.n).filter(Boolean);
        P = `<h2>${kto.length > 1 ? 'Remis' : 'Wygrywa'}</h2><h1>${esc(kto.join(' i '))}</h1>${tabelaHtml(s)}<div class="rzad"><button id="h-jeszcze">Jeszcze raz</button><button id="h-lobby" class="cichy">Zmień ustawienia</button></div>`;
      } else {
        const jawne = s.faza === 'wynik';
        L = jawne ? `<div class="odslona ${dekada(s.utwor.y)}" style="margin:0"><b>${s.utwor.y}</b><strong>${esc(s.utwor.t)}</strong>${esc(s.utwor.a)}</div>` : `<div class="krok"><h3>${s.info ? 'Muzyka czeka na stuknięcie w płytę' : 'Wstawcie piosenkę na oś czasu w telefonach'}</h3><p>${s.info ? 'Jeśli leci reklama, po prostu poczekaj.' : 'Tytuł, wykonawca i rok pokażą się dopiero po odsłonie.'}</p></div>`;
        P = `<div class="host-gora"><h2>Utwór ${s.runda}</h2><strong>${s.faza === 'gra' ? 'Gotowych: ' + gotowych + ' z ' + o : s.faza === 'szukam' ? 'Wczytuję…' : ''}</strong></div>${s.dzwiek ? '' : '<div class="krok"><h3>Włącz film, żeby wrócić do gry</h3></div>'}${tabelaHtml(s)}
          <div class="rzad">${jawne ? `<button id="h-dalej">${s.wygrani.length ? 'Pokaż wyniki' : 'Następny utwór'}</button>` : `<button id="h-odslon" ${s.faza === 'gra' ? '' : 'disabled'}>Odsłoń</button><button id="h-pomin" class="cichy">Pomiń utwór</button>`}<button id="h-stop" class="tekst">Zakończ grę</button></div>
          <p class="dopisek">Kod dla spóźnionych: <strong class="kod">${esc(s.kod)}</strong></p>`;
      }
      // Do odsłony nic nie zdradza, co leci: film jest zakryty, a stuknięcie przechodzi do niego tylko, gdy przeglądarka czeka na ▶
      const kryj = !naEkranieProbka && ['szukam', 'gra'].includes(s.faza), zas = $('#zaslona');
      zas.classList.toggle('przepusc', !!s.info);
      if (zas.hidden === kryj) { zas.hidden = !kryj; if (kryj) zas.innerHTML = plyta(true, '?') + '<span></span>'; }
      if (kryj) { const o = s.info ? 'Stuknij w płytę, żeby puścić muzykę' : 'Co to leci?'; if (zas.lastElementChild.textContent !== o) zas.lastElementChild.textContent = o; $('#film-ramka iframe')?.setAttribute('title', 'Muzyka'); }
      stareP = wstawHtml(prawa, P, stareP); stareL = wstawHtml(pod, L, stareL);
    }
    function opisListy() {
      if (tekstListy) return `<p>${esc(tekstListy)}</p>`;
      if (!wlasna) return '<p class="dopisek">Dla każdego utworu poszukam prawdziwego roku pierwszego wydania.</p>';
      const p = wlasna.u.filter(u => u.y && u.pewny).length, w = wlasna.u.filter(u => u.y && !u.pewny).length, b = wlasna.u.filter(u => !u.y).length;
      return `<p>${sprawdzam ? `Sprawdzam lata, zostało ${sprawdzam.ile - sprawdzam.zrobione}. ` : ''}Pewny rok: ${p}. Do sprawdzenia: ${w}. Bez roku, poza grą: ${b}.</p>
        <div class="rzad"><button type="button" class="tekst" id="pl-lata">${pokazLata ? 'Schowaj lata' : 'Popraw lata (zobaczysz odpowiedzi)'}</button><button type="button" class="tekst" id="pl-usun">Usuń playlistę</button></div>
        ${pokazLata ? `<div class="lista-lat">${wlasna.u.map((u, i) => [u, i]).sort((x, y) => (x[0].pewny ? 1 : 0) - (y[0].pewny ? 1 : 0)).map(([u, i]) => `<div class="${u.pewny ? '' : 'watpliwy'}"><input type="number" inputmode="numeric" id="rok-${i}" data-rok="${i}" min="1900" max="2030" value="${u.y || ''}" aria-label="Rok: ${esc(u.t)}"><span>${esc(u.t)}<br>${esc(u.a)}</span></div>`).join('')}</div>` : ''}`;
    }

    ekranGrajka.onclick = e => {
      const id = e.target.closest('button')?.id;
      if (id === 'h-start' || id === 'h-jeszcze') zacznij();
      else if (id === 'h-dalej') dalej();
      else if (id === 'h-odslon') odslon();
      else if (id === 'h-pomin') pomin();
      else if (id === 'h-stop') { puszczanie++; yt?.pauseVideo?.(); Gra.zakoncz(s); zmiana(); }
      else if (id === 'h-lobby') { s.faza = 'lobby'; zmiana(); }
      else if (id === 'pl-lata') { pokazLata = !pokazLata; rysuj(); }
      else if (id === 'pl-usun') { sprawdzam = null; wlasna = null; tekstListy = ''; pamiec.zapisz('wlasna', null); s.talie = s.talie.filter(k => k !== 'wl'); zmiana(); }
    };
    ekranGrajka.onsubmit = e => { e.preventDefault(); if (e.target.id === 'pl-form') { const a = $('#pl-adres').value.trim(); $('#pl-adres').value = ''; if (a) wczytajPlayliste(a); } };
    ekranGrajka.onchange = e => {
      const d = e.target.dataset;
      if (d.talia) s.talie = e.target.checked ? [...s.talie, d.talia] : s.talie.filter(k => k !== d.talia);
      else if (d.u) s[d.u] = +e.target.value;
      else if (d.rok) { const y = +e.target.value; Object.assign(wlasna.u[+d.rok], { y: y >= 1900 && y <= 2030 ? y : 0, pewny: true }); pamiec.zapisz('wlasna', wlasna); }
      else return;
      pamiec.zapisz('ustawienia', { cel: s.cel, czas: s.czas, start: s.start, talie: s.talie.filter(k => k !== 'xm' || swieta) });
      zmiana();
    };
    window.__host = { s, yt: () => yt, przyszlo };
    rysuj();
  }

  /* ---------- trasa ---------- */
  function trasa() { const k = czystyKod(location.hash.slice(1)); if (k.length === 5) telefon(k); else ekranStart(); }
  addEventListener('hashchange', trasa);
  trasa();
})();
