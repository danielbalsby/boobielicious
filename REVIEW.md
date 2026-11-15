# Gennemgang af Ammetid (v33)

Dato: 15. november 2026. Gennemgået: `main` på commit 91498aa, live på https://danielbalsby.github.io/boobielicious/.

Mærker brugt i rapporten:
- **[kørt]** = verificeret ved at køre appen lokalt (mobil viewport 390×844 og 375×667, lys og mørk)
- **[kode]** = verificeret ved at læse koden, ikke observeret
- **[antaget]** = kan kun bekræftes på Theas iPhone (test står ved fundet)

---

## 0. Det vigtigste først: appen er ikke længere det, briefen beskriver

Briefen beskriver en tæller: ét tryk pr. amning, "X af 8", fejring ved den 8. Det, der kører i dag, er en **ammetimer**:

- Tryk starter en amning, tryk igen sætter den på pause, og et langt tryk stopper den
- Klokker ved 10 og 15 minutter, alarmen "Er du vågen?" ved 25 og automatisk stop efter 90
- Push-server på Cloudflare, sidevalg med reglen 2× pr. side, historik med graf, statistik og udviklingstekst
- Rådsektion, introanimation, backup og Genveje-timer

Kodebasen er cirka 2.500 linjer.

Det er ikke en fejl i sig selv, for det meste har du selv bedt om undervejs. Men det betyder, at "tryk én gang" i dag er "tryk for at starte, og husk at stoppe". Det er en anden og tungere opgave kl. 03.

Jeg deler det i to, så du kan tage stilling:

**A. Bestilt af dig undervejs (behold, medmindre du siger andet):** timer med alarm, push-notifikationer, pause og sidereglen 2× pr. side.

**B. Strider mod briefens egne principper (din beslutning):**

| Hvad | Princip | Min anbefaling |
|---|---|---|
| **Råd-arket**, cirka 15 sundhedsråd fra Sundhedsstyrelsen, tilføjet i Cursor | "Ingen sundhedsråd i appen ud over målet" | **Fjern det.** Det er ren vejledning, og knappen "Råd" får 1/3 af bundmenuen. |
| **Push-serveren** (Cloudflare Worker) | "Ingen server" | **Behold.** Du bad selv om den, den er slået fra som standard og gemmer kun starttidspunktet under en amning. Men vær bevidst om, at den bryder princippet. |
| **Google Fonts** (Cormorant og Inter hentes fra Google) | "Ingen tracking" | **Læg skrifterne i repoet**, så Google ikke ser Theas IP ved første åbning og efter hver opdatering. |
| **Genveje-timeren** (skjult, medmindre den er slået til) | Enkelhed | **Fjern koden.** Notifikationerne har afløst den. |

---

## 1. Top 5: det jeg ville lave først

1. **Backup, der faktisk sker, og beskyttelse mod Safari-fanen** (kritisk, S)
   - Alt ligger kun i `localStorage` på én telefon. Data forsvinder, hvis appen fjernes fra hjemmeskærmen, ved telefonskift, og muligvis når telefonen mangler plads.
   - I dag minder appen kun om backup med en lille prik på "Indstillinger" efter 14 dage. Den er let at overse.
   - Hvis appen åbnes i en almindelig Safari-fane, har den et helt andet, tomt lager, og den slettes efter 7 dage uden brug.
   - Ændring:
     - En stille linje på forsiden, når backuppen er over 14 dage gammel. Ét tryk åbner delemenuen direkte.
     - En tydelig besked, når appen ikke er åbnet fra hjemmeskærmen.
2. **Et dobbelttryk sætter amningen på pause** (høj, S) [kørt]
   - Spærringen på 800 ms gælder kun start. Det andet tryk sætter derfor den nye amning på pause med det samme.
   - Følgerne: klokker, alarmen ved 25 minutter og notifikationerne er slået fra uden at Thea ser det. Efter en time gemmes amningen automatisk med en varighed på cirka 1 sekund [kode].
   - Ændring: ignorér tryk de første 1–2 sekunder efter en start.
3. **Et tryk under introen bliver slugt** (høj, S) [kørt]
   - Ved kold start dækker introen brystet i cirka 2,6 sekunder. Et tryk springer kun introen over og registrerer ikke amningen. Thea skal trykke igen eller vente.
   - Ændring: et tryk på det sted, hvor brystet lander, starter amningen og afslutter introen. Introen beholdes, men koster ingen tid.
4. **Service workeren venter på netværket uden tidsgrænse** (høj, S) [kode]
   - Ved hver åbning spørger den serveren først. Med dårligt mobilnet om natten kan opstarten hænge i flere sekunder, før den falder tilbage til den gemte version.
   - Uden net virker det fint, så længe telefonen hurtigt opdager, at der ikke er forbindelse [kørt med stoppet server].
   - Ændring: vis den gemte version med det samme og hent opdateringen i baggrunden. Alternativt en tidsgrænse på cirka 1 sekund.
5. **Nat: følg også iPhonens mørke tilstand, og tjek iOS' egen opstartsskærm** (middel, S)
   - "Automatisk" betyder i dag kun kl. 22–06 [kode]. Hvis Thea har mørk tilstand slået til, eller ammer kl. 21.30 i mørke, får hun den lyse skærm.
   - iOS' egen opstartsskærm og statuslinjen kan blinke lyst om natten [antaget, se afsnit 7].
   - Ændring: "Automatisk" = mørk tilstand på iPhonen **eller** kl. 22–06.

**Gør nu, uden kode:** gem `push/.vapid.json` et sikkert sted, fx i din adgangskode-manager.
- Filen er udelukket fra git, og den eneste kopi ligger i den mappe, Claude-appen lavede til denne session. Den mappe slettes sammen med sessionen.
- Uden filen kan push-serveren ikke opdateres, uden at alle skal slå notifikationer til igen.
- Det samme gælder mapperne `lydprøver/` og `skærmbilleder/`, hvis du vil beholde dem.

---

## 2. Fund pr. område

Alvorlighed: kritisk / høj / middel / lav. Indsats: S (under en time) / M (et par timer) / L (en dag eller mere).

### 2.1 Datasikkerhed og robusthed

| # | Fund | Alv. | Indsats | Ændring |
|---|---|---|---|---|
| D1 | Al historik ligger kun i `localStorage` på telefonen. Den slettes, hvis appen fjernes fra hjemmeskærmen [kode]. Om den kommer med i en iCloud-sikkerhedskopi ved telefonskift, er uvist [antaget, skal ikke tages for givet]. | kritisk | – | Backup er eneste sikring, så se D2. |
| D2 | Backup-påmindelsen er en 6 px prik på "Indstillinger" efter 14 dage og 20 amninger [kode/kørt]. | kritisk | S | Stille linje på forsiden ("Gem en backup · 23 dage siden"). Ét tryk åbner delemenuen, så filen kan gemmes i Filer eller sendes til dig. Vises ikke under en amning. |
| D3 | Åbnes adressen i Safari i stedet for fra hjemmeskærmen, er der et andet, tomt lager. ITP sletter det efter 7 dages Safari-brug uden besøg. Hjemmeskærms-apps har "deres egen tæller", og Apple ville kalde sletning der "en alvorlig fejl" (WebKit, *Full Third-Party Cookie Blocking and More*, 2020). Appen advarer ikke, når den kører i en fane [kode]. | høj | S | Lille fast linje i fanetilstand: "Åbn Ammetid fra hjemmeskærmen. Her i Safari gemmes historikken ikke sikkert." |
| D4 | `navigator.storage.persist()` kaldes [kode]. WebKit giver det "ud fra et skøn, fx om siden er åbnet som hjemmeskærms-app" (WebKit, *Updates to Storage Policy*, 2023), men uden garanti. Ved pladsmangel kan data uden persist ryddes. | middel | S | Vis resultatet i Indstillinger ("Beskyttet mod oprydning: ja/nej"), så det kan tjekkes på Theas telefon. |
| D5 | Dobbelttryk: start, og derefter pause med det samme [kørt]. Se Top 5 nr. 2. | høj | S | Ignorér tryk 1,5 s efter start. |
| D6 | Fejltryk opdaget efter 6 sekunder: fortryd er væk. Sletning kræver cirka 5 tryk: hold for at stoppe, Historik, dag, amning, "Slet" to gange [kørt]. | middel | S | Lad "Fortryd" blive stående, til amningen er 30 sekunder gammel. Det er sjældent et fejltryk derefter. |
| D7 | Døgnskift midt i en amning: kl. 00.05 med en amning startet 23.55 viser forsiden **"0 af 8"**, mens timeren kører [kørt]. Amningen tæller på startdagen, korrekt men forvirrende. | lav | S | Lad det være, eller vis tallet for gårsdagen indtil amningen er stoppet. Jeg anbefaler at lade det være. |
| D8 | "I dag" er kalenderdøgnet efter telefonens lokale tid. Sommer- og vintertid håndteres korrekt, fordi der bruges `setHours`/`setDate`, ikke 24-timers-plus [kode]. Men forsiden blander to døgnbegreber: tallet er siden midnat, mens "Seneste døgn" med prikker og samlet tid er rullende 24 timer [kørt: 7 i dag mod 8 prikker]. | lav | S | Behold kalenderdøgnet til tallet, som briefen siger. Omdøb evt. "Seneste døgn" til "Seneste 24 timer". |
| D9 | `store.set` sluger skrivefejl uden besked [kode]. Det sker praktisk talt aldrig, for data fylder få kB. | lav | S | Vis "Kunne ikke gemme" én gang, hvis det sker. |
| D10 | Den private push-nøgle findes kun i sessionsmappen (se Top 5, "Gør nu"). | høj | – | Gem den. |
| D11 | Glemt amning: automatisk stop efter 90 minutter, derefter "Amningen kl. 20.14 blev ikke stoppet · Ret den" [kørt]. Glemt pause: stop efter 60 minutter [kode]. | ok | – | Godt løst. |

### 2.2 Natbrug og én hånd

| # | Fund | Alv. | Indsats | Ændring |
|---|---|---|---|---|
| N1 | Nattilstand sættes før første billede, så der er intet lyst blink fra selve siden [kode/kørt]. Men "Automatisk" følger kun klokken 22–06, ikke iPhonens mørke tilstand [kode]. | middel | S | Automatisk = mørk tilstand på iPhonen eller 22–06. |
| N2 | iOS' egen opstartsskærm (før siden tegnes) og statuslinjen: manifestets baggrund er fast beige `#F7F2EC`, og statuslinjen står på `default` [kode]. Det kan give et lyst blink ved kold start om natten og en lys statuslinje [antaget]. | middel | S–M | Test først på telefonen. Mulige løsninger: statuslinje `black-translucent`, og evt. mørk opstartsskærm. |
| N3 | Brystet er stort (257 px), midt på skærmen og inden for tommelfingerens rækkevidde [kørt]. Kontrasten på den grå tekst er 5,2:1 om natten, over WCAG AA [kørt]. | ok | – | – |
| N4 | Små tekster om natten: dato 11 px, menu 11 px, tidsmærker 10 px [kørt]. Halvt vågne øjne. | lav | S | Hæv til 12–13 px. Hæv "Sidst ammet …" fra 13 til 15–16 px, for det er det vigtigste tal kl. 03 (se mockup). |
| N5 | Sideknapperne er 37 px høje (anbefalet 44) og sidder øverst, langt fra tommelfingeren [kørt]. Normalt behøver Thea ikke røre dem, fordi appen foreslår siden. | lav | S | Hæv til 44 px. Flyt dem ikke. |
| N6 | Haptik: tryk og milepæle giver vibration via iOS 18-tricket med en skjult kontakt [kode]. | ok | – | – |
| N7 | Fejringen om natten: 34 konfettistykker i 7–12 sekunder og en besked, der dækker sidevalget i 6,5 sekunder [kørt]. Den er rolig nok, men larmer mere end resten. | lav | S | Om natten kun teksten, uden konfetti. |
| N8 | Kan bruges uden at læse: ja, tryk på brystet. Pause og stop ("tryk for pause, hold for at stoppe") kræver, at man har lært forskellen [kørt]. | – | – | Se afsnit 4 om at forenkle. |

### 2.3 Hurtighed

| # | Fund | Alv. | Indsats | Ændring |
|---|---|---|---|---|
| H1 | Tryk under introen bliver slugt [kørt]. | høj | S | Se Top 5 nr. 3. |
| H2 | Service workeren venter på netværket uden tidsgrænse [kode]. | høj | S | Se Top 5 nr. 4. |
| H3 | Offline: virker, når alt er gemt første gang [kørt]. Skrifttyperne er gemt, men hentes igen fra Google efter hver ny version [kode]. | lav | S | Læg skrifterne i repoet (også et privatlivspunkt). |

Tryk og tid fra låst telefon til registreret amning:

| | Nu | Efter forbedringer |
|---|---|---|
| Kold start | Face ID og stryg op, tryk på ikonet, intro ~2,6 s (eller et ekstra tryk), tryk på brystet: **2–3 tryk, ~5–6 s** | Face ID og stryg op, tryk på ikonet, tryk på brystet (også under introen): **2 tryk, ~2,5–3 s** |
| Appen i baggrunden | Kort intro ~0,9 s, tryk: **2 tryk, ~3 s** | **2 tryk, ~2 s** |

Tiderne er estimater: iOS' egen opstart (~1 s) er antaget, introens varighed er målt i koden. Hurtigere end det kan en hjemmeskærms-app ikke blive. Der findes ingen widget eller knap på låseskærmen til en PWA (se afsnit 4).

### 2.4 Design og UI

| # | Skærm / element | Fund | Ændring |
|---|---|---|---|
| U1 | Forside / bundmenu | "Råd" fylder en tredjedel af menuen | Fjernes, hvis du godkender B. Menuen bliver så **Historik · Indstillinger**. |
| U2 | Forside / "Sidst ammet …" | Det vigtigste svar kl. 03 står i 13 px grå tekst under brystet | 15–16 px, tiden i fed, siden i normal vægt |
| U3 | Forside / "Seneste døgn" | Rullende 24 timer ved siden af et tal for kalenderdøgnet | Omdøb til "Seneste 24 timer" |
| U4 | Forside / backup | Kun en prik | Stille linje (se D2) |
| U5 | Nat / brystet | Skærmens lyseste flade (luminans 0,30). Du har selv dæmpet det to gange, så jeg rører det ikke | – |
| U6 | Fejring | Fin og varm tekst, konfetti om natten er lidt meget | Kun tekst om natten |
| U7 | Typografi | Cormorant til tal og overskrifter og Inter til tekst holder hele vejen igennem. Beige og rosa holder | Behold |
| U8 | Ikon og intro | Ikonet er det flade bryst, og introen bygger det op. Smukt, men introen må ikke koste tid (H1) | Behold, men lad brystet kunne trykkes med det samme |

Mockup af forsiden i lys og mørk tilstand med U1–U4: [`mockups/forside.html`](mockups/forside.html).

### 2.5 Kodekvalitet

| # | Fund | Alv. | Indsats | Ændring |
|---|---|---|---|---|
| K1 | Ingen afhængigheder ud over Google Fonts og intet byggetrin. Det er godt og nemt at vedligeholde [kode]. | ok | – | Behold |
| K2 | `app.js` er én funktion på 1.163 linjer med cirka 20 ansvarsområder, og `index.html` har ~700 linjer CSS inline [kode]. Det kan læses takket være gode danske kommentarer, men hver ny funktion gør det tungere. | middel | – | Vedligeholdelse løses bedst ved at fjerne: Råd (~85 linjer), Genveje (~40), evt. udviklingstekst og statistik (se afsnit 4). Ingen opdeling i moduler, for det giver flere filer at cache og versionere. |
| K3 | Versionen skal bumpes tre steder ved hver udgivelse (`sw.js`, to `?v=` i `index.html`). Glemmes det, kan telefonen få gammel HTML med ny JS [kode]. | middel | S | Kommentar øverst i `sw.js` med tjeklisten, eller en lille `npm`-fri `bump.sh`. |
| K4 | Push på `main` er lig med udgivelse til Thea med det samme, og der er ingen mellemstation [kode/git]. Cursor har skubbet 8 versioner direkte. | middel | – | Arbejd på en branch og flet til `main`, når den er testet på telefonen. |
| K5 | Ingen automatiske tests [kode]. | lav | M | Ikke værd at bygge. En kort manuel tjekliste i README er nok. |
| K6 | Indlæsning af backup er saneret, så en redigeret fil ikke kan smugle HTML ind [kode]. | ok | – | – |

### 2.6 Nye funktioner

Det meste fra listen **findes allerede**. Det ærlige svar er derfor mest "behold eller trim", ikke "byg".

**Gør det**
- **Tid siden sidste amning, tydeligere.** Findes, men er for lille (U2). Kun en CSS-ændring.
- **Fortryd sidste tryk, i længere tid.** Findes i 6 sekunder. 30 sekunder løser de reelle fejltryk (D6).

**Måske senere**
- **Simplere historik.** Den har nu 4 nøgletal, graf, udviklingstekst og dagsliste. Kl. 03 bruges kun "hvornår var sidst". Overvej at fjerne udviklingsteksten og 2 af nøgletallene.
- **Eksport til dig.** Findes som backupfil. Den kan allerede sendes via AirDrop eller Beskeder fra delemenuen, så der er intet at bygge.

**Lad være**
- **Live-deling med dig.** Kan ikke laves uden server og login. Backupfilen er den enkle udgave.
- **Widget.** Findes ikke for hjemmeskærms-apps, kun for rigtige apps.
- **iOS Genveje til at registrere en amning.** En genvej kan ikke skrive i appens lager. Den ville åbne Safari med et andet lager (D3).
- **Nye funktioner i det hele taget.** Appen er på grænsen af, hvad der kan bruges med én hånd. Det næste gode skridt er at fjerne noget.

---

## 3. Det, der virker godt

[kørt, medmindre andet står]
- **Alarmen ved 25 minutter:** den vises og ringer, og den overlever genåbning midt i en amning. Milepæle, der allerede er passeret, springes over, så klokkerne ikke ringer alle på én gang.
- **Ingen intro under en amning.** Appen åbner direkte på timeren.
- **Glemt stop og glemt pause** håndteres og markeres til retning.
- **Nattilstanden** har god kontrast og intet lyst blink fra selve siden.
- **Fortryd** inden for 6 sekunder sletter amningen helt.
- **Migrering** fra det gamle v1-format findes og kører automatisk [kode].

---

## 4. Forslag til at fjerne noget

Hver af disse gør appen lettere at bruge og vedligeholde. Du vælger:

1. **Råd-arket.** Princip B, og cirka 85 linjer.
2. **Genveje-timeren.** Afløst af notifikationer, cirka 40 linjer og en sektion i Indstillinger.
3. **Udviklingsteksten i Historik** ("Den seneste uge: …"). Den er pæn, men ingen har brug for den kl. 03.
4. **Pause.** Et ærligt spørgsmål: pause er den eneste grund til, at et tryk under en amning gør noget, og dermed til fejlen i Top 5 nr. 2. Hvis pause sjældent bruges, gør det at fjerne den hele timeren enklere: tryk = start, hold = stop. Du bad om pause for nylig, så det er din beslutning. Fejlen kan rettes uden at fjerne den.

---

## 5. Trinvis plan

Hvert trin er selvstændigt, testes i mobilvisning i lys og mørk tilstand og committes for sig på branchen `forbedringer`. Intet udgives til Thea, før du siger til.

| Trin | Indhold | Fund | Indsats |
|---|---|---|---|
| 1 | Dobbelttryk-spærring efter start | D5 | S |
| 2 | Tryk under introen starter amningen | H1 | S |
| 3 | Service worker: vis gemt version straks, opdatér i baggrunden | H2 | S |
| 4 | Backup-linje på forsiden og advarsel i Safari-fane | D2, D3 | S |
| 5 | Vis "beskyttet mod oprydning" i Indstillinger | D4 | S |
| 6 | "Automatisk" følger også iPhonens mørke tilstand | N1 | S |
| 7 | "Fortryd" i 30 sekunder efter start | D6 | S |
| 8 | Læsbarhed: "Sidst ammet" større, natteksten 12–13 px, sideknapper 44 px, "Seneste 24 timer" | U2, U3, N4, N5 | S |
| 9 | Fejring uden konfetti om natten | N7 | S |
| 10 | Skrifttyper i repoet (ingen Google) | B, H3 | S |
| 11 | **Kun hvis du godkender:** fjern Råd | B, U1 | S |
| 12 | **Kun hvis du godkender:** fjern Genveje-timeren | B | S |
| 13 | **Kun hvis du godkender:** fjern udviklingsteksten | 4.3 | S |
| 14 | Tjekliste for version i `sw.js` | K3 | S |

Ingen trin ændrer lagringsformatet, så der er ingen migrering nødvendig. Theas eksisterende data bliver ikke rørt.

---

## 6. Hvad jeg har kørt

Mobilvisning 390×844 og 375×667, lys og nat:
- Kold start
- Tryk og dobbelttryk
- Fortryd inden for 6 sekunder
- Fortryd efter 6 sekunder
- Genåbning midt i en amning ved 24:52, hvorefter alarmen ved 25 minutter kom
- Automatisk stop efter 90 minutter med "Ret den"
- Tryk under introen
- Døgnskift med falsk ur, kl. 00.05 og en amning startet 23.55
- Offline med serveren stoppet
- Fejring ved den 8. om natten på en lille skærm
- Kontrastmåling og målinger af trykflader

Alt er kørt med testdata i en lokal browser og rører ikke Theas telefon.

## 7. Skal testes på Theas iPhone

1. **Opstart om natten:** kl. 22–06, luk appen helt og åbn den. Kommer der et lyst blink før siden vises? Er statuslinjen lys? (N2)
2. **Beskyttet lager:** vises efter trin 5 i Indstillinger. Står der "nej", er backup endnu vigtigere. (D4)
3. **Skærmen slukker ikke under en amning** (wake lock, iOS 16.4+). (kode findes, ikke set på telefon)
4. **Spotify fortsætter**, når Ammetid åbnes (rettelsen fra 8. nov.).
