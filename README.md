# Ammetid

En stille amme-tæller til iPhone, lagt på hjemmeskærmen fra Safari. Ren HTML, CSS og JavaScript uden byggetrin og uden afhængigheder.

Live: https://danielbalsby.github.io/boobielicious/ (GitHub Pages fra `main`)

## Filer

| Fil | Hvad |
|---|---|
| `index.html` | Opmærkning og al CSS |
| `app.js` | Al logik: amninger, timer, alarm, historik, indstillinger, backup, intro |
| `sound.js` | Klokkerne, syntetiseret i browseren, og haptik |
| `sw.js` | Service worker: offline, opdateringer og notifikationer |
| `manifest.json`, `icons/` | Hjemmeskærm og ikon |
| `fonts/` | Cormorant Garamond og Inter (SIL Open Font License, se `OFL-*.txt`) |
| `push/` | Cloudflare Worker, der sender notifikationer ved 10, 15 og 25 min |

## Data

Alt ligger i `localStorage` på telefonen under nøgler, der starter med `boobielicious.`. Det gamle navn er bevaret med vilje, så eksisterende data stadig findes.

- `boobielicious.v2.feeds`: `[{ t, d, s, u }]`
  - `t` er start i ms.
  - `d` er varigheden i sekunder eller `null`.
  - `s` er siden: `'L'`, `'R'`, `'LR'`, `'RL'` eller `''`.
  - `u: 1` betyder, at amningen ikke blev stoppet.
- `boobielicious.active`: amningen i gang, med `{ start, fired, paused?, pausedMs? }`.
- `boobielicious.settings`, `.push`, `.celebrated` og `.lastBackup`.

Ændres formatet, skal der skrives en migrering, der kører automatisk, og den skal testes med data i det gamle format.

## Udgivelse

Push til `main` er udgivelse. Thea får den nye version ved næste åbning af appen.

1. Arbejd på en branch, ikke på `main`.
2. Hæv versionen **tre steder** med samme tal:
   - `VERSION` i `sw.js`
   - `sound.js?v=` nederst i `index.html`
   - `app.js?v=` nederst i `index.html`

   Glemmes et af dem, kan en telefon få gammel HTML med ny JavaScript, og appen går ned.
3. Test lokalt:

   ```bash
   python3 -m http.server 8791
   ```

   Åbn http://localhost:8791 i mobilvisning, og gennemgå tjeklisten herunder.
4. Flet til `main`, og push.

## Tjekliste før udgivelse

Test i lys og mørk tilstand og på en lille skærm (375 × 667):

- [ ] Tryk på brystet starter en amning, også under introen
- [ ] Et dobbelttryk starter uden at sætte på pause
- [ ] Tryk sætter på pause og fortsætter, og et langt tryk stopper
- [ ] "Fortryd" efter en start sletter amningen, og "Fortryd" efter et stop fortsætter den
- [ ] Genåbning midt i en amning: ingen intro, og alarmen kommer ved 25 min
- [ ] Historik åbner, og en amning kan rettes og slettes
- [ ] Ingen fejl i konsollen

## Notifikationsserveren (`push/`)

Den kører på https://ammetid-push.danielbalsby.workers.dev. Den gemmer kun push-adressen, starttidspunktet og fx "Venstre 1/2", og kun indtil amningen slutter.

Den private nøgle (`push/.vapid.json`) er udelukket fra git. Der findes en kopi i `~/Documents/Projekter/Ammetid/vapid-noegle.json`. Uden nøglen kan serveren ikke opdateres, uden at alle skal slå notifikationer til igen.

Kommandoerne køres fra `push/`. Opdatér serveren:

```bash
npx wrangler@4 deploy
```

Læg nøglen op, hvis den skal lægges op igen:

```bash
npx wrangler@4 secret put VAPID_JWK < .vapid.json
```
