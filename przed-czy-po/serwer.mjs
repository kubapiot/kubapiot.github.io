// Podaje pliki gry i prowadzi przekaźnik MQTT (WebSocket, /mqtt) dla telefonów i grajka.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, createWebSocketStream } from 'ws';
import { Aedes } from 'aedes';

const PUB = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public');
const TYPY = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2' };

// Daty nagrań z MusicBrainz: jedno pytanie na sekundę, z podpisem, wyniki w pamięci
const pamiec = new Map();
let kolejka = Promise.resolve(), czeka = 0;
const spij = ms => new Promise(r => setTimeout(r, ms));
function nagrania(t, a) {
  const k = t.toLowerCase() + '|' + a.toLowerCase();
  if (pamiec.has(k)) return pamiec.get(k);
  if (czeka >= 40) return Promise.reject(new Error('tłok'));
  czeka++;
  const w = kolejka.then(async () => {
    const q = `recording:"${t}" AND artist:"${a}" AND status:official`;
    for (let i = 0; i < 8; i++) { // bywa przeciążony, ale za którymś razem odpowiada
      const r = await fetch('https://musicbrainz.org/ws/2/recording?fmt=json&limit=100&query=' + encodeURIComponent(q), { headers: { 'user-agent': 'PrzedCzyPo/1.0 ( https://przed-czy-po.fly.dev )' }, signal: AbortSignal.timeout(9000) }).catch(() => null);
      if (r?.ok) return ((await r.json()).recordings || []).filter(x => x['first-release-date']).map(x => [x.title, (x['artist-credit'] || []).map(c => c.name), x['first-release-date']]);
      await spij(1200);
    }
    throw new Error('MusicBrainz nie odpowiada');
  });
  kolejka = w.catch(() => {}).then(() => { czeka--; return spij(1100); });
  pamiec.set(k, w); w.catch(() => pamiec.delete(k));
  if (pamiec.size > 3000) pamiec.delete(pamiec.keys().next().value);
  return w;
}

const serwer = http.createServer(async (req, res) => {
  let p, u;
  try { u = new URL(req.url, 'http://x'); p = decodeURIComponent(u.pathname); } catch { res.writeHead(400).end(); return; }
  if (p === '/mb') {
    const [t, a] = ['t', 'a'].map(k => (u.searchParams.get(k) || '').replace(/["\\\u0000-\u001f]/g, ' ').trim());
    if (!t || !a || t.length > 90 || a.length > 90) { res.writeHead(400).end(); return; }
    try { const w = await nagrania(t, a); res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'public, max-age=86400' }).end(JSON.stringify(w)); }
    catch { res.writeHead(503).end(); }
    return;
  }
  if (p === '/zdrowie') { res.writeHead(200).end('ok'); return; }
  if (p.endsWith('/')) p += 'index.html';
  const plik = path.join(PUB, p), typ = TYPY[path.extname(plik)];
  if (!plik.startsWith(PUB + path.sep) || !typ || !['GET', 'HEAD'].includes(req.method)) { res.writeHead(404).end('Nie ma takiej strony'); return; }
  try {
    const d = await readFile(plik);
    res.writeHead(200, { 'content-type': typ, 'content-length': d.length, 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'cache-control': p.startsWith('/lib/') ? 'public, max-age=86400' : 'no-cache' });
    res.end(req.method === 'HEAD' ? undefined : d);
  } catch { res.writeHead(404).end('Nie ma takiej strony'); }
});

// Tylko tematy gry, krótkie wiadomości, bez przechowywania
const nasz = t => /^pcp1\/[0-9a-f]{20}\/[gt]$/.test(t);
const mqtt = await Aedes.createBroker({
  authorizePublish: (k, p, cb) => cb(nasz(p.topic) && !p.retain && p.payload.length < 65536 ? null : new Error('nie')),
  authorizeSubscribe: (k, s, cb) => cb(null, nasz(s.topic) ? s : null),
});
mqtt.on('clientError', () => {}); mqtt.on('connectionError', () => {});
const ws = new WebSocketServer({ noServer: true, maxPayload: 131072, handleProtocols: p => (p.has('mqtt') ? 'mqtt' : false) });
serwer.on('upgrade', (req, gn, glowa) => {
  if (new URL(req.url, 'http://x').pathname !== '/mqtt') { gn.destroy(); return; }
  ws.handleUpgrade(req, gn, glowa, k => { const st = createWebSocketStream(k); st.on('error', () => {}); mqtt.handle(st, req); });
});
const port = process.env.PORT || 8080;
serwer.listen(port, '0.0.0.0', () => console.log('Gra działa na porcie ' + port));
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(0));
