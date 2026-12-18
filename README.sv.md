# swedish-calendar

[English documentation](README.md) · [API-referens](https://github.com/xpetter/swedish-calendar/blob/v1.4.1/API.md)

Beräkna svenska helgdagar, arbetsdagar och ISO-veckor i JavaScript. Biblioteket har inga körningsberoenden. TypeScript-deklarationer ingår.

## Kom igång

Från version 1.3.2 heter paketet `swedish-calendar`. Byt namn i importer och sökvägar till språkpaket om du uppgraderar. Det tidigare namnet på npm tillhör ett annat projekt.

Hämta `swedish-calendar-1.4.1.tgz` från [GitHub-releasen](https://github.com/xpetter/swedish-calendar/releases/tag/v1.4.1) när den har publicerats. Du kan också bygga filen i en lokal kopia av projektet med `npm ci` följt av `npm pack`. Installera sedan filen i din applikation.

```sh
npm install ./swedish-calendar-1.4.1.tgz
```

```js
import kalender from 'swedish-calendar';

const leverans = kalender.addBusinessDays('2026-12-23', 1);
// 2026-12-28
const dagar = kalender.countBusinessDays('2026-12-23', '2026-12-28');
// 1
```

I en CommonJS-fil som `app.cjs` använder du `const kalender = require('swedish-calendar')`. Node.js väljer rätt fil via paketets `exports`, även i projekt med `"type": "module"`. Du behöver inte byta namn på filer i det installerade paketet.

### Kopiera enskilda filer

- För **CommonJS** i ett projekt med `"type": "module"` behövs filändelsen `.cjs`. Node.js tolkar kopierade `.js`-filer som ES-moduler även om du anropar dem från en `.cjs`-fil. Spara en kopia av `src/swedish-calendar.js` som `src/swedish-calendar.cjs` och använd `const kalender = require('./src/swedish-calendar.cjs')`.
- För **ES-moduler** kopierar du `src/swedish-calendar.mjs` och använder `import kalender from './src/swedish-calendar.mjs'` i Node.js eller webbläsaren.
- Med **vanliga skripttaggar** laddar du `src/swedish-calendar.js` och använder `SwedishCalendar`.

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

När taggen finns på GitHub kan du hämta skriptet via `https://cdn.jsdelivr.net/gh/xpetter/swedish-calendar@v1.4.1/dist/swedish-calendar.min.js`. Byt till `.mjs` för ES-modulen. Filerna ingår även i npm-paketet. Kör `npm run build` för att generera dem lokalt och `npm run check:dist` för att kontrollera resultatet.

## Namnsdagar, flaggdagar och egna plugin

```js
import { loadSwedishCalendar } from 'swedish-calendar/extras';

const kalender = await loadSwedishCalendar({ plugins: 'namedays' });
const dag = kalender.getSwedishDayInfo('2026-01-09');
console.log(dag.extra.namedays); // ['Gunnar', 'Gunder']
```

Namnsdagarna läses från paketet först när du väljer dem. Alla datumuppslag är sedan synkrona. Dag-, vecko-, månads- och årsvisningar får fältet `extra`. På dagar utan namnsdag saknas `extra.namedays`. Använd `dag.extra.namedays ?? []` för en lista som alltid går att iterera. Helgdagar och arbetsdagar påverkas inte.

Urvalet följer kolumnen ”Ingår i namnlängden” i [Svenska Akademiens almanacka](https://www.svenskaakademien.se/svenska-akademien/almanackan) den 18 december 2026. Vi tar med de 620 personnamnen på 359 datum och utelämnar dagbeteckningar som ”Juldagen”. Samma lista gäller alla år.

Välj `plugins: 'flagdays'` för allmänna flaggdagar enligt [förordning (1982:270)](https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/forordning-1982270-om-allmanna-flaggdagar_sfs-1982-270/). Kombinera med namnsdagar så här.

```js
const båda = await loadSwedishCalendar({ plugins: ['namedays', 'flagdays'] });
const info = båda.getSwedishDayInfo('2026-01-28');
console.log(info.extra.namedays); // ['Karl', 'Karla']
console.log(info.extra.flagdays); // ['Kung Carl XVI Gustafs namnsdag']
```

`extra.flagdays` innehåller alla anledningar på svenska och saknas övriga dagar. Pluginet utgår från kalenderåret 1982 och beräknar ordinarie riksdagsval. För EU-val används beslutade datum. Den 9 juni 2024 finns med. Datumet för [EU-valet 2029](https://val.se/kommande-val/eu-val-2029) är ännu inte fastställt.

Kombinera flera plugin med `plugins: ['namedays', { klubb: './klubb.json' }]`. Sökvägen utgår från arbetsmappen i Node.js eller sidans basadress i webbläsaren. Du kan även skriva objektet direkt i koden. Laddaren kopierar det direkt vid anropet. Flera plugin med samma filadress delar en läsning per kalender.

```json
{
  "annual": { "01-09": "Klubbdag" },
  "since": { "2025": { "01-09": "Öppet hus" } },
  "dates": { "2026-01-09": "Jubileum", "2027-01-09": null },
  "years": { "2026": { "tema": "Musik" } }
}
```

Använd bara de tabeller du behöver. Exakt datum har företräde framför senaste ändringen för dagen och därefter det årliga värdet. `null` tar bort uppgiften. Här ger `dag.extra.klubb` ”Jubileum” den 9 januari 2026 och ”Öppet hus” igen 2028. Hämta årsuppgifter med `kalender.getYearExtras(2026).klubb`.

För webbläsare placerar du `swedish-calendar.extras.min.mjs` och `swedish-calendar.min.mjs` i samma mapp som dina valda tillägg (`namedays.min.mjs` och/eller `flagdays.min.mjs`) på webbservern. Importera från `./swedish-calendar.extras.min.mjs`. Se även [JSON-schemat](src/plugins/plugin.schema.json) och [guiden](https://github.com/xpetter/swedish-calendar/blob/v1.4.1/GUIDE.md#plugins).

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

För dagar och listposter med språkval anger `locale` grundspråket. `formatLocale` innehåller hela den normaliserade språktaggen, inklusive Unicode-tillägg och privata suffix. Skicka `{ locale: day.formatLocale }` till samma kalender för att återanvända ett språkpaket eller datumformat. Med `en-US-u-nu-arab` kan du till exempel visa datum med arabiska siffror. Kalendern är alltid gregoriansk. Vid okänt språk blir båda fälten `sv`.

Egna språk gäller bara den aktuella kalendern och måste stödjas av `Intl`. Ange minst en översättning. Du kan registrera både `es-ES-x-team` och `es-ES`. Kalendern söker först efter hela språktaggen, sedan utan tillägg och privata suffix. Om du anger ett skriftsystem prövar kalendern regionen när dess vanliga skriftsystem stämmer (till exempel `pt-Latn-BR` och `pt-BR`), sedan språket med skriftsystemet (till exempel `zh-Hant`). Sist söker den efter grundspråket. Översättningar som saknas i det valda paketet visas på svenska. De inbyggda språken kan inte skrivas över. Se alla 23 nycklar i [det svenska språkpaketet](src/locales/sv.mjs). Varje språkpaket kan importeras som en egen ES-modul, exempelvis `swedish-calendar/locales/nb`.

I CommonJS kan du läsa in ett språkpaket med `const { default: de } = await import('swedish-calendar/locales/de')` i en asynkron funktion. TypeScript-typen `HolidayKey` innehåller alla 23 nycklar. `BuiltInLocalePack` har en fullständig ordlista och `LocalePack` tillåter egna delvisa översättningar. Typen `HolidayTranslations` kräver minst en giltig nyckel. Använd `satisfies HolidayTranslations` för att fånga stavfel direkt när du definierar en ordlista separat.

## Listmetoder

Funktioner som tar ett datum eller år och valfria inställningar för språk eller arbetsschema kan användas direkt med `map`, `filter` och `Array.from`. De ignorerar ett icke-negativt säkert heltal som andra argument eftersom JavaScript skickar indexet där.

```js
import { getNextBusinessDay, isSwedishBusinessDay } from 'swedish-calendar';

const datum = ['2026-03-15', '2026-03-16'];
datum.filter(isSwedishBusinessDay); // ['2026-03-16']
datum.map(getNextBusinessDay); // ['2026-03-16', '2026-03-17']
```

För egna inställningar kan du använda en kalenderinstans eller skriva exempelvis `datum.map(d => kalender.getSwedishDayInfo(d, { locale: 'en' }))`.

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

- `getSwedishDayInfo(datum)` ger bland annat veckodag, ISO-vecka, helgdagsnamn och om nästa dag är arbetsfri. [Alla fält](https://github.com/xpetter/swedish-calendar/blob/v1.4.1/GUIDE.md#api).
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
