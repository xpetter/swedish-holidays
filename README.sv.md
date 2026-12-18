# swedish-calendar

[English documentation](README.md) · [API-referens](API.md)

Beräkna svenska helgdagar, arbetsdagar och ISO-veckor i JavaScript. Biblioteket har inga körningsberoenden. TypeScript-deklarationer ingår.

## Kom igång

Från version 1.3.2 heter paketet `swedish-calendar`. Byt namn i importer och sökvägar till språkpaket om du uppgraderar. Det tidigare namnet på npm tillhör ett annat projekt.

Hämta `swedish-calendar-1.3.2.tgz` från [GitHub-releasen](https://github.com/xpetter/swedish-calendar/releases/tag/v1.3.2) när den har publicerats. Du kan också bygga filen i en lokal kopia av projektet med `npm ci` följt av `npm pack`. Installera sedan filen i din applikation.

```sh
npm install ./swedish-calendar-1.3.2.tgz
```

```js
import kalender from 'swedish-calendar';

const leverans = kalender.addBusinessDays('2026-12-23', 1);
// 2026-12-28
const dagar = kalender.countBusinessDays('2026-12-23', '2026-12-28');
// 1
```

I CommonJS används `const kalender = require('swedish-calendar')`. I webbläsaren kan du importera `./src/swedish-calendar.mjs` eller ladda `src/swedish-calendar.js` som ett vanligt skript och använda `SwedishCalendar`.

## Minifierade filer

Använd `dist/swedish-calendar.min.js` för vanliga skripttaggar och `dist/swedish-calendar.min.mjs` för ES-moduler. Båda fungerar fristående. För felsökning kan du lägga motsvarande `.map`-fil i samma katalog. Källkartorna i paketet och i projektet pekar på filerna i `../src/`. De fristående källkartorna i GitHub-releasen innehåller källkoden så att du kan hämta enbart skriptet och dess karta.

```html
<meta charset="utf-8" />
<script src="./dist/swedish-calendar.min.js"></script>
<script>
  console.log(SwedishCalendar.isSwedishRedDay('2026-12-25')); // true
</script>
```

```js
import { getEasterSunday } from './dist/swedish-calendar.min.mjs';
console.log(getEasterSunday(2026)); // 2026-04-05
```

När taggen finns på GitHub kan du hämta skriptet via `https://cdn.jsdelivr.net/gh/xpetter/swedish-calendar@v1.3.2/dist/swedish-calendar.min.js`. Byt till `.mjs` för ES-modulen. Filerna ingår även i npm-paketet. Kör `npm run build` för att generera dem lokalt och `npm run check:dist` för att kontrollera resultatet.

## Språk

Alla versioner av biblioteket innehåller svenska (`sv`), engelska (`en`), danska (`da`), finska (`fi`), isländska (`is`), norskt bokmål (`nb`), franska (`fr`) och tyska (`de`). Även `no` ger bokmål. Alla språk följer svenska helgdagsregler. Utan språkval får du samma svenska svar och fält som tidigare. Ange `locale` när du hämtar en dag, vecka, månad, ett år eller en lista över helgdagar. Du kan också välja språk för en kalender och byta tillfälligt för ett anrop.

```javascript
import { createSwedishCalendar, getSwedishDayInfo } from 'swedish-calendar';

const day = getSwedishDayInfo('2026-12-24', { locale: 'en-GB' });
console.log(day.dayName, day.dateLabel); // Thursday 24 December 2026
console.log(day.holidayName, day.holidayNameSv); // Christmas Eve Julafton

const calendar = createSwedishCalendar({ locale: 'en', timeZone: 'Europe/Stockholm' });
calendar.registerLocale('es', { holidays: { christmas_eve: 'Nochebuena' } });
console.log(calendar.getSwedishDayInfo('2026-12-24', { locale: 'es' }).holidayName);
// Nochebuena
console.log(calendar.getSwedishDayInfo('2026-12-24').holidayName); // Christmas Eve
```

Språkvalet påverkar bara visningen. `timeZone` styr vilket datum ett klockslag tillhör. Regionala språkkoder som `en-GB` och `en-US` delar översättningar men kan ge olika datumformat via `Intl`. Okända språkkoder ger svenska.

- Dagar får `locale`, `dayName`, `monthName` och `dateLabel`. `holidayName` och `holidayNames` följer valt språk. De svenska namnen finns i `dayNameSv`, `holidayNameSv` och `holidayNamesSv`.
- Använd `holidayKey` eller `holidayKeys` för att identifiera högtider oavsett språk. Listor över namngivna dagar får `name` och `locale` och behåller `key` och `nameSv`.

Du kan använda `Array.from(dates, getSwedishDayInfo)` och `dates.map(getSwedishDayInfo)`. Funktioner som tar ett datum eller år följt av språkval ignorerar ett icke-negativt säkert heltal som andra argument eftersom JavaScript skickar indexet där. För att välja språk kan du skriva `dates.map(date => getSwedishDayInfo(date, { locale: 'en' }))`.

För dagar och listposter med språkval anger `locale` grundspråket och `formatLocale` den använda språktaggen, exempelvis `pt-BR`. Skicka `{ locale: day.formatLocale }` till samma kalender för att återanvända ett regionalt språkpaket eller datumformat. Vid okänt språk blir båda fälten `sv`.

Egna språk gäller bara den aktuella kalendern och måste stödjas av `Intl`. Ange minst en översättning. Ett regionalt paket som `pt-BR` har företräde framför `pt`. Om inget regionalt paket matchar söker kalendern efter grundspråket. Saknade översättningar visas på svenska. De inbyggda språken kan inte skrivas över. Se alla 23 nycklar i [det svenska språkpaketet](src/locales/sv.mjs). Varje språkpaket kan importeras som en egen ES-modul, exempelvis `swedish-calendar/locales/nb`.

I CommonJS kan du läsa in ett språkpaket med `const { default: de } = await import('swedish-calendar/locales/de')` i en asynkron funktion. TypeScript-typen `HolidayKey` innehåller alla 23 nycklar. `BuiltInLocalePack` har en fullständig ordlista och `LocalePack` tillåter egna delvisa översättningar. Typen `HolidayTranslations` kräver minst en giltig nyckel. Använd `satisfies HolidayTranslations` för att fånga stavfel direkt när du definierar en ordlista separat.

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

Återanvänd samma kalender vid upprepade anrop, särskilt vid tidszonsomvandlingar. Schemat kopierar inställningarna och har metoder för både kalenderuppslag och arbetsscheman. Samma inställningar kan skickas som sista argument till respektive fristående funktion. Schemainställningar måste vara objektets egna egenskaper. Språket kan även anges via en getter för `locale` på en klass. Du kan ange metadata som ett schemanamn tillsammans med minst en giltig inställning. Ett tomt objekt ger standardvärden. Ett objekt med enbart okända nycklar ger `TypeError`. TypeScript-typerna heter `BusinessDayOptions` och `BusinessCalendar`.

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
