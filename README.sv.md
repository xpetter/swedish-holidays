# swedish-holidays

[English documentation](README.md) · [API-referens](API.md)

Beräkna svenska helgdagar, arbetsdagar och ISO-veckor i JavaScript. Biblioteket har inga körningsberoenden. TypeScript-deklarationer ingår.

## Kom igång

Installera den byggda tarbollen med `npm install ./swedish-holidays-<version>.tgz` eller använd filerna i `src` direkt.

```js
import kalender from 'swedish-holidays';

const leverans = kalender.addBusinessDays('2026-12-23', 1);
// 2026-12-28
const dagar = kalender.countBusinessDays('2026-12-23', '2026-12-28');
// 1
```

I CommonJS används `const kalender = require('swedish-holidays')`. I webbläsaren kan du importera `./src/swedish-calendar.mjs` eller ladda `src/swedish-calendar.js` som ett vanligt skript och använda `SwedishCalendar`.

## Minifierade filer

Använd `dist/swedish-calendar.min.js` för vanliga skripttaggar och `dist/swedish-calendar.min.mjs` för ES-moduler. Båda fungerar fristående. För felsökning kan du lägga motsvarande `.map`-fil i samma katalog. Källkartan innehåller den läsbara källkoden.

```html
<script src="./dist/swedish-calendar.min.js"></script>
<script>
  console.log(SwedishCalendar.isSwedishRedDay('2026-12-25')); // true
</script>
```

```js
import { getEasterSunday } from './dist/swedish-calendar.min.mjs';
console.log(getEasterSunday(2026)); // 2026-04-05
```

När taggen finns på GitHub kan du hämta skriptet via `https://cdn.jsdelivr.net/gh/xpetter/swedish-holidays@v1.2.2/dist/swedish-calendar.min.js`. Byt till `.mjs` för ES-modulen. Filerna ingår även i npm-paketet. Kör `npm run build` för att generera dem lokalt och `npm run check:dist` för att kontrollera resultatet.

## Datum och tid

Ange helst kalenderdatum som `YYYY-MM-DD`. Ett JavaScript-objekt av typen `Date` läses i UTC. Vid svensk midnatt kan UTC-datumet vara dagen innan. Använd `getStockholmDate` när du vill tolka ett klockslag enligt svensk vinter- eller sommartid.

```js
const tid = new Date('2026-12-24T23:00:00Z');
const datum = kalender.getStockholmDate(tid);
kalender.getSwedishDayInfo(datum).holidayName; // Juldagen
kalender.getSwedishDayInfo(tid).holidayName; // Julafton
```

Kalenderdatum måste ligga mellan 1583-01-01 och 9999-12-31. Ogiltiga datum och beräkningar utanför intervallet ger `TypeError`. Moderna regler gäller för alla år.

## Kalender och veckor

- `getSwedishDayInfo(datum)` ger bland annat veckodag, ISO-vecka, helgdagsnamn och om nästa dag är arbetsfri. [Alla fält](README.md#api).
- `isSwedishPublicHoliday` avser namngivna helgdagar. `isSwedishRedDay` inkluderar också alla söndagar. `isSwedishHolidayEve` identifierar aftnar.
- `isSwedishWorkFreeDay` inkluderar röda dagar, lördagar, påskafton, midsommarafton, julafton och nyårsafton. Kontrollera alltid vilka regler som gäller på din arbetsplats.
- `getSwedishCalendar(år)` ger fullständig information för varje dag. `getSwedishRedDays` och `getSwedishWorkFreeDays` ger datumsträngar för ett år.
- `getSwedishNamedDays(år)`, `getSwedishPublicHolidays(år)` och `getSwedishHolidayEves(år)` ger objekt med nyckel, svenskt namn, datum och kategori. Flera namn kan ha samma datum.
- `getNextHoliday(datum)` ger datumet för nästa namngivna helgdag, strikt efter angivet datum.
- `getIsoWeeksInYear(år)` räknar ISO-veckor. `getIsoDateFromWeek`, `getDateFromIsoWeek` och `getSwedishDayInfoByIsoWeek` tar vecka, veckodag (måndag = 1) och veckoår. De ger datumsträng, Date i UTC respektive dagsinformation. De två första dagarna 1583 tillhör sista ISO-veckan 1582.

## Arbetsdagar och klämdagar

`isSwedishBusinessDay` är normalt motsatsen till `isSwedishWorkFreeDay`. `getNextBusinessDay` och `getPreviousBusinessDay` söker strikt efter respektive före datumet. `addBusinessDays` accepterar positiva och negativa heltal. Noll ger samma datum även på helgen.

`countBusinessDays` inkluderar det tidigare datumet och utesluter det senare. Omvänd ordning ger negativt antal. `getSwedishBridgeDays(år)` hittar enskilda arbetsdagar mellan två lediga dagar.

Alla sex funktioner accepterar undantag som sista argument. Samma datum får inte finnas i båda listorna. Undantagen påverkar bara det aktuella anropet.

```js
const schema = { daysOff: ['2026-05-15'], workingDays: ['2026-05-16'] };
kalender.getNextBusinessDay('2026-05-13', schema); // 2026-05-16
kalender.getSwedishBridgeDays(2026); // 2026-01-02, 2026-01-05, 2026-05-15
```

Se [lag (1989:253) om allmänna helgdagar](https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/lag-1989253-om-allmanna-helgdagar_sfs-1989-253/) och [utvecklingsanvisningarna](README.md#development).

## Återanvändbara arbetsscheman

```js
const kontor = kalender.createSwedishCalendar({
  weekendDays: [6, 7],
  daysOff: ['2026-05-15'],
  workingDays: ['2026-05-16'],
  timeZone: 'Europe/Stockholm'
});
kontor.getBusinessDays('2026-05-14', '2026-05-18'); // ['2026-05-16']
kontor.getLastBusinessDayOfMonth(2026, 5); // '2026-05-29'
```

Schemat kopierar inställningarna och har tio metoder för arbetsdagar och klämdagar. Samma inställningar kan skickas som sista argument till respektive fristående funktion. Kalendern läser enbart objektets egna inställningar. Ärvda värden ignoreras. Du kan ange metadata som ett schemanamn tillsammans med minst en giltig inställning. Ett tomt objekt ger standardvärden. Ett objekt med enbart okända nycklar ger `TypeError`. TypeScript-typerna heter `BusinessDayOptions` och `BusinessCalendar`.

`weekendDays` anger veckans lediga dagar enligt ISO (måndag = 1, söndag = 7). Minst en veckodag måste vara tillgänglig. Namngivna helgdagar och arbetsfria aftnar är fortfarande lediga. Datumundantag har högst prioritet. Tidszonen påverkar Date-objekt, även i undantagslistorna. Standardvärdet är UTC. Datumsträngar behåller sitt kalenderdatum.

- `getBusinessDays(start, slut)` ger alla arbetsdatum från och med start fram till men utan slutdatumet. En arbetsdag efter lördag 3 januari 2026 är måndag 5 januari. Intervallet från lördagen fram till måndagen innehåller därför noll arbetsdagar. Ange tisdagen som slutdatum för att inkludera måndagen.
- `getBusinessDaysInMonth(år, månad)` räknar arbetsdagarna och `getLastBusinessDayOfMonth(år, månad)` ger den sista eller `null` om hela månaden är ledig.
- `isSwedishBridgeDay(datum)` kontrollerar om en arbetsdag ligger mellan två lediga dagar.

Om en tidszon har hoppat över ett helt dygn, som 30 december 2011 i Pacific/Apia, utesluts datumet från arbetsdagar och klämdagar. Du kan använda det som intervallgräns. Ett datumundantag eller en förflyttning med noll dagar på det datumet ger `TypeError`. Klämdagar beräknas utifrån närmaste existerande grannar. Biblioteket kontrollerar kända dygnshopp 1844, 1993, 1994 och 2011 mot körmiljöns tidszonsdata. Nya ändringar av datumgränsen kan kräva en uppdatering.

## Fler kalenderfunktioner

- `getPreviousHoliday(datum)` ger den föregående namngivna helgdagen. `getDaysUntilNextHoliday(datum)` räknar kalenderdagar till nästa.
- `getHolidaysBetween(start, slut)` listar namngivna helgdagar inklusive sammanfallande namn. Slutdatumet ingår inte. Både denna funktion och `getBusinessDays` kräver att startdatumet ligger före eller på slutdatumet.
- `getSwedishMonth(år, månad)` och `getSwedishWeek(vecka, veckoår)` ger fullständig dagsinformation i datumordning. Månader numreras 1–12. Veckor vid årsgränserna 1583 och 9999 begränsas till de datum som stöds.
- `getEasterSunday(år)`, `getMidsummerDay(år)` och `getAllSaintsDay(år)` ger påskdagen, midsommardagen och alla helgons dag som datumsträngar.
