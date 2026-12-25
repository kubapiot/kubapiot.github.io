// Łączność telefon <-> grajek przez kilka serwerów MQTT naraz.
// Jeśli jeden padnie, gra idzie dalej pozostałymi. Treść jest szyfrowana kluczem z kodu pokoju.
(function (root) {
  const lokalnie = ['localhost', '127.0.0.1'].includes(location.hostname);
  const test = lokalnie && new URLSearchParams(location.search).get('b');
  const publiczne = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
  // Na własnym serwerze (serwer.mjs) działa też własny przekaźnik; publiczne zostają jako zapas
  const swoj = location.hostname.endsWith('github.io') ? [] : [(location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/mqtt'];
  const SERWERY = test ? test.split(',') : [...swoj, ...publiczne];
  const enc = new TextEncoder(), dec = new TextDecoder();
  const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');

  async function polacz({ kod, ja, grajek, odbierz, stan }) {
    const skrot = await crypto.subtle.digest('SHA-256', enc.encode('przed-czy-po|temat|' + kod));
    const klucz = await crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', enc.encode('przed-czy-po|klucz|' + kod)), 'AES-GCM', false, ['encrypt', 'decrypt']);
    const baza = 'pcp1/' + hex(skrot).slice(0, 20) + '/';
    const wyslij = baza + (grajek ? 'g' : 't'), sluchaj = baza + (grajek ? 't' : 'g');
    const widziane = new Set();
    let nr = 0, koniec = false;

    const klienci = SERWERY.map(url => {
      const c = mqtt.connect(url, { clientId: 'pcp_' + Math.random().toString(36).slice(2, 12), keepalive: 20, reconnectPeriod: 1500, connectTimeout: 7000, clean: true });
      c.on('connect', () => c.subscribe(sluchaj, { qos: 0 }, () => glos()));
      c.on('close', glos); c.on('offline', glos); c.on('error', () => {});
      c.on('message', async (t, ladunek) => {
        try {
          const d = new Uint8Array(ladunek);
          const m = JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.slice(0, 12) }, klucz, d.slice(12))));
          if (widziane.has(m.id)) return;
          widziane.add(m.id);
          if (widziane.size > 600) for (const x of [...widziane].slice(0, 300)) widziane.delete(x);
          odbierz(m.d, m.od);
        } catch (e) { /* cudza albo uszkodzona wiadomość */ }
      });
      return c;
    });
    let bylo = null;
    function glos() { const jest = klienci.some(c => c.connected); if (jest !== bylo) { bylo = jest; if (!koniec) stan(jest); } }

    const sesja = Math.random().toString(36).slice(2, 8);
    return {
      async wyslij(d) {
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, klucz, enc.encode(JSON.stringify({ id: ja + sesja + (nr++), od: ja, d }))));
        const p = new Uint8Array(12 + c.length); p.set(iv); p.set(c, 12);
        for (const k of klienci) if (k.connected) k.publish(wyslij, p, { qos: 0 });
      },
      ile: () => klienci.filter(c => c.connected).length,
      obudz() { for (const c of klienci) if (!c.connected) try { c.reconnect(); } catch (e) {} },
      rozlacz() { koniec = true; for (const c of klienci) c.end(true); },
    };
  }
  root.Lacze = { polacz };
})(window);
