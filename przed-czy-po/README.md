# Przed czy po?

Muzyczna gra na telefony. Jedno urządzenie (laptop, tablet) puszcza muzykę z odtwarzacza YouTube, a każdy gracz układa swoją oś czasu na własnym telefonie.

`serwer.mjs` podaje stronę i prowadzi przekaźnik wiadomości między telefonami.

Wdrożenie na fly.io: `fly launch --copy-config --yes --ha=false`. Kolejne wersje: `fly deploy --ha=false`.
Kontener buduje się z `Dockerfile`. Sama strona działa też bez serwera, na przykład na GitHub Pages: wtedy używa tylko publicznych przekaźników.

- `utwory.js`: talie. Wpis to `[rok, wykonawca, tytuł, [id filmów YouTube]]`; gdy pierwszy film nie działa, gra bierze następny.
- `gra.js`: zasady, bez DOM i sieci.
- `lata.js`: szukanie roku pierwszego wydania dla własnej playlisty (Wikidata, polska Wikipedia, MusicBrainz).
- `lacze.js`: łączność MQTT przez własny przekaźnik, z zapasem na publicznych serwerach EMQX i HiveMQ. Treść szyfrowana kluczem z kodu gry.
- `app.js`: ekran grajka i ekran telefonu.

Id filmów dobierane m.in. z [songseeker-hitster-playlists](https://github.com/andygruber/songseeker-hitster-playlists) (MIT). W `lib/`: mqtt.js (MIT), qrcode-generator (MIT), krój Rubik (OFL 1.1).
