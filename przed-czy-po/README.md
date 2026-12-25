# Przed czy po?

Muzyczna gra na telefony. Jedno urządzenie (laptop, tablet) puszcza muzykę z odtwarzacza YouTube, a każdy gracz układa swoją oś czasu na własnym telefonie.

Zwykła statyczna strona, bez serwera i bez budowania. Wystarczy wrzucić folder na dowolny hosting HTTPS.

- `utwory.js`: talie. Wpis to `[rok, wykonawca, tytuł, [id filmów YouTube]]`; gdy pierwszy film nie działa, gra bierze następny.
- `gra.js`: zasady, bez DOM i sieci.
- `lata.js`: szukanie roku pierwszego wydania dla własnej playlisty (Wikidata, polska Wikipedia, MusicBrainz).
- `lacze.js`: łączność przez dwa publiczne serwery MQTT (EMQX i HiveMQ), treść szyfrowana kluczem z kodu gry.
- `app.js`: ekran grajka i ekran telefonu.

Id filmów dobierane m.in. z [songseeker-hitster-playlists](https://github.com/andygruber/songseeker-hitster-playlists) (MIT). W `lib/`: mqtt.js (MIT), qrcode-generator (MIT), krój Rubik (OFL 1.1).
