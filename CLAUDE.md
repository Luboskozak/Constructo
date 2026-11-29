# Constructo – pravidla pro Claude

Constructo = software pro řízení stavby (první stavba: rekonstrukce Hybernská 1000/8, Praha 1).
Majitel a jediný uživatel GitHubu: **Luboš Kozák** (`Luboskozak`). Píše česky – odpovídej česky,
velmi jednoduše, krok po kroku („jako pro malé dítě“). Mac + iPhone doma, v práci Dell s Windows a Chrome.

## Nasazení (nejdůležitější)

- Úložiště je propojené s Netlify: **každý push na `main` = do minuty na webu** a stojí kredity
  (tarif Personal, cca 15 kreditů za nasazení). Změny **slučuj do co nejmenšího počtu nasazení**.
- U každé změny **nejdřív zkušební verze** (soubor/stránka `ZKOUSKA`, náhledy). Push na `main` **až když
  Luboš napíše „nasadit“**. Do té doby jen commit na pracovní větvi.
- Commity podepisuj jménem **Luboskozak** (`Luboskozak <69235424+Luboskozak@users.noreply.github.com>`),
  jinak je Netlify (jediný přispěvatel) odmítne.
- **Žádné pull requesty**, žádné odkazy na GitHub Lubošovi. Na GitHubu nemá nic dělat.
- Úložiště je **veřejné** – nikdy sem nedávej hesla, klíče, tokeny ani osobní data. Heslo skriptu
  je v `pc/skript.txt` jako zástupný text `@@HESLO@@`.
- Všechny změny se musí všem promítnout **automaticky**. Nikdo nesmí nic přeinstalovávat ani ručně nahrávat
  (zvyšuj verze a čísla cache v `sw.js`, aby se nová verze sama načetla).
- Ikona „Constructo“ na Ploše iMacu (`/Users/luboskozak/Desktop`) vede na
  `https://lovely-gumption-be0f29.netlify.app/pc/`. Po každém nasazení musí dál otevírat nejnovější verzi.
  Na Ploše je jen tato jedna ikona.
- Při souběhu více vláken: čísla verzí přečísluj podle aktuálního `main`.

## Struktura

| Cesta | Co to je | Verze |
|---|---|---|
| `pc/` | Management (počítač), hlavní aplikace – `index.html` + moduly `*.js` | `APP_VERSION` v `pc/index.html` |
| `/` (kořen: `index.html`, `sw.js`, `queue.js`) | Mobilní aplikace (jen sběr dat: hlášení, fotky, dotazy) | `VERSION` v `index.html`, `CACHE` v `sw.js` |
| `denik/` | Starý Deník (React build) – jen záloha `/denik/?stary=1`; nový Deník je uvnitř Managementu | – |
| `dochazka/` | Docházka pracovníků (CZ\|UA) | `VERZE` v `dochazka/index.html`, `CACHE` v `dochazka/sw.js` |
| `odpoved/`, `reakce/`, `potvrdit/` | Stránky pro odpověď firmy, reakce kolegů, potvrzení | – |
| `dokumentace/` | Prohlížeč výkresů (PDF.js, LibreDWG) | – |
| `pudorysy/` | Půdorysy pater | – |
| `pc/skript.txt` | Skript Google (Apps Script) – úložiště dat na Disku Google, e-maily | `SKRIPT_VERZE` (stejné číslo i v `pc/index.html`) |

- Číslo verze se zobrazuje dole v každé aplikaci – při každé změně ho zvyš.
- Skript Google aktualizuje **Claude sám** (skript se od verze 12 kontroluje a aktualizuje automaticky
  z `pc/skript.txt`; jinak přes Claude in Chrome na iMacu v editoru skriptu → Implementovat → Nová verze).
  Lubošovi návod jen tehdy, když to jinak opravdu nejde. Po změně skriptu zvyš `SKRIPT_VERZE` na obou místech.

## Data

- Všechno (Management, Deník, mobil, Docházka) je propojené a **data se propisují automaticky oběma směry**
  (synchronizace po několika sekundách). Při konfliktu vyhrává **novější změna** (čas s přesností na ms).
- Jedna data, propsaná všude: firmy a osoby jsou ve všech záložkách, upravit je jde kdekoli a oprava se propíše křížem.
- Firmy a data se nesmí ztratit – nikdy nemaž data bez zálohy.
- Více staveb: data každé stavby zvlášť; Hybernská beze změny.

## Lidé

- Tým řízení: Luboš Kozák, Jan (Honza) Žalud, Petr Kubů, Adam Kleňha, Ivan Homonai, Helena Tomková,
  Martin Heran, Jaroslav (Jarda) Hovorka. Křestní jména v zápisech = tito lidé.
- **Claude sám nikdy nezakládá osoby** (ani ze zápisu). Nového kolegu smí přidat jen uživatel vědomě v aplikaci.
  TDS / investor „jen na prohlížení“ do Lidí nepatří.
- Oprávnění: průběh stavby mění všichni zapisující. „Administrace“ (manažer projektu + vždy Luboš) hlídá jen
  mazání z harmonogramu, seznam podlaží, role a oprávnění, Správu stavby a nastavení.

## Vzhled a ovládání

- Klik na úkol kdekoli otevře **totéž okno** jako v Harmonogramu. Stejné principy práce s daty všude.
- Nové logo Constructo používej **všude** (ikony, web, mobil) se zachovanými poměry.
- Dělníci jsou Ukrajinci s telefony v češtině: jazyk přepínej tlačítkem **CZ|UA** (ne podle telefonu),
  návody **obrázkové, bez vysvětlujících textů**.
- App Store / Google Play až bude celé Constructo hotové; do té doby web.
