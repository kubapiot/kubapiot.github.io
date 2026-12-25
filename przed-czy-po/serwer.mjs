// Podaje pliki gry i prowadzi przekaźnik MQTT (WebSocket, /mqtt) dla telefonów i grajka.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, createWebSocketStream } from 'ws';
import { Aedes } from 'aedes';

const PUB = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public');
const TYPY = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2' };

const serwer = http.createServer(async (req, res) => {
  let p;
  try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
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
