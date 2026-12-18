# swedish-calendar guide

[Installation](README.md) · [Svenska](README.sv.md) · [API](API.md)

## Plugins

```js
import { loadSwedishCalendar } from 'swedish-calendar/extras';

const calendar = await loadSwedishCalendar({
  timeZone: 'Europe/Stockholm',
  locale: 'en',
  plugins: ['namedays', 'flagdays', { club: './club.json' }]
});

const day = calendar.getSwedishDayInfo('2026-01-09');
console.log(day.extra.namedays); // ['Gunnar', 'Gunder']
console.log(day.extra.club); // 'Anniversary'
console.log(calendar.getYearExtras(2026).club); // { theme: 'Music' }
```

Save this as `club.json`. The optional schema path assumes a local installation under `node_modules`.

```json
{
  "$schema": "./node_modules/swedish-calendar/src/plugins/plugin.schema.json",
  "annual": { "01-09": "Club day" },
  "since": { "2025": { "01-09": "Open house" } },
  "dates": { "2026-01-09": "Anniversary", "2027-01-09": null },
  "years": { "2026": { "theme": "Music" } }
}
```

All four tables are optional. Supply at least one. Each value may be any JSON value. A top-level null removes the entry for that plugin. false, 0 and empty arrays are preserved. For a day, the exact date wins, then the latest change to that month and day effective by the requested year, then the annual value. Here the club resumes its open house in 2028. The key `02-29` applies only in leap years. Year metadata is queried separately.

Use a file path, URL, or inline data such as `plugins: { club: { annual: { '01-09': 'Meeting' } } }`. Use `new URL('./club.json', import.meta.url)` for a file relative to your own ES module. Choose a unique ID starting with an ASCII letter followed by letters, digits, underscores or hyphens. Relative paths use the working directory in Node.js and the document base URL in a browser. Use trusted configuration for URLs and paths. The built-in names `namedays` and `flagdays`, prototype keys and `prototype` are reserved. Unknown plugin names, invalid dates and unreadable files reject initialization. TypeScript users can check inline tables with `satisfies CalendarPlugin` from `swedish-calendar/extras`.

The loader adds `extra` to the fresh records returned by `getSwedishDayInfo`, `getSwedishDayInfoByIsoWeek`, `getSwedishWeek`, `getSwedishMonth` and `getSwedishCalendar`. It uses local calendar dates, including when ISO weeks cross years. Extras are immutable and can be shared across days. Inline data is copied before the loader returns its promise. Multiple IDs with the same file path or URL share a single read and immutable values within that calendar. Create a new calendar to reload files. Node.js accepts local UTF-8 JSON with or without a BOM and accepts both `file:` URL objects and their `.href` strings. Holiday lists, work schedules and the synchronous core API stay unchanged.

For browsers, serve `swedish-calendar.min.mjs`, `swedish-calendar.extras.min.mjs` and your chosen files (`namedays.min.mjs`, `flagdays.min.mjs`) in the same folder over HTTP. Import `loadSwedishCalendar` from `./swedish-calendar.extras.min.mjs`. For unminified use, retain the layout of `src/extras.mjs`, `src/swedish-calendar.mjs` and the selected files in `src/plugins/` (`namedays.mjs`, `flagdays.mjs`). When upgrading standalone files from 1.4.0, replace the name list JSON with the matching ES module. The package import and custom JSON format stay the same.

For an esbuild browser bundle, enable `--format=esm --splitting --outdir=dist` and deploy the emitted chunks together. Each built-in loads on first use and is shared by subsequent calendars. After a failed download the loader drops its cached promise. Browsers can cache failed module imports until the page reloads.

### Name list

The bundled [snapshot](src/plugins/namedays.json) uses the [Swedish Academy calendar](https://www.svenskaakademien.se/svenska-akademien/almanackan) as read on 2026-12-18. It repeats the same selection for every year. The source marks 630 entries with “Ja” under “Ingår i namnlängden”. Ten of these are calendar observances, including Nyårsdagen and Skottdagen. The plugin includes only the 620 personal names, on 359 dates, in source order. The table takes precedence over separate announcements. For example, it marks Samuel as included and Sam as excluded. The Swedish names are independent of the display language. No live request to the Academy is made.

### General flag days

```js
const flags = await loadSwedishCalendar({ plugins: 'flagdays' });
const dates = flags.getSwedishCalendar(2026).filter((d) => d.extra.flagdays);
console.log(dates.length); // 18
console.log(flags.getSwedishDayInfo('2049-06-06').extra.flagdays);
// ['Sveriges nationaldag och svenska flaggans dag', 'Pingstdagen']
```

The [Swedish flag day ordinance](https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/forordning-1982270-om-allmanna-flaggdagar_sfs-1982-270/) covers 14 fixed dates, Easter Sunday, Pentecost Sunday, Midsummer Day and two types of national election. The array contains all applicable reasons in Swedish, with fixed dates first. The key is absent on other days. A flag day alone has no effect on work schedules.

The plugin starts with calendar year 1982 and uses current Swedish labels. It includes Veterans Day from 2018 and the one-off commemorations on 17 December 2018 and 15 September 2023 under [past amendments](https://rkrattsbaser.gov.se/sfsr?bet=1982:270).

Ordinary Riksdag elections use the third Sunday in September through 2010 and the second from 2014 under the [Elections Act](https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/vallag-2005837_sfs-2005-837/). The interval changed from three to four years after 1994. The plugin includes the Swedish EU election on [9 June 2024](https://val.se/valresultat-och-statistik/eu-val/valresultat-2024). Future EU elections and any extraordinary national elections need confirmed dates in the special date table. The [2029 election date](https://val.se/kommande-val/eu-val-2029) remains undecided. The plugin makes no network request for election data.

## Direct download

For a classic browser script, keep the `.js` extension. For ES modules in Node.js or a browser, copy `src/swedish-calendar.mjs`.

### Browser

```html
<meta charset="utf-8" />
<script src="src/swedish-calendar.js"></script>
<script>
  const info = SwedishCalendar.getSwedishDayInfo('2026-12-24');
  console.log(info.holidayName); // "Julafton"
  console.log(info.isWorkFreeDay); // true
</script>
```

### Browser / ESM

```html
<script type="module">
  import SwedishCalendar, { isSwedishRedDay } from './src/swedish-calendar.mjs';

  console.log(isSwedishRedDay('2026-12-25')); // true
  console.log(SwedishCalendar.getSwedishDayInfo('2026-12-24').holidayName); // "Julafton"
</script>
```

Serve the module over HTTP with a JavaScript MIME type. No bundler or global variable is required.

### Node.js / CommonJS

If you copy the file directly into a project with `"type": "module"`, Node.js treats `.js` files as ES modules even when called from a `.cjs` file. Save a copy of `src/swedish-calendar.js` as `src/swedish-calendar.cjs` and load it with `require()`. The installed package needs no renaming.

```javascript
const SwedishCalendar = require('./src/swedish-calendar.cjs');

console.log(SwedishCalendar.isSwedishRedDay('2026-12-25')); // true
```

### Node.js / ESM

```javascript
import SwedishCalendar, { isSwedishRedDay } from './src/swedish-calendar.mjs';

console.log(isSwedishRedDay('2026-12-25')); // true
console.log(SwedishCalendar.getSwedishDayInfo('2026-12-24').holidayName); // "Julafton"
```

## Languages

All builds include Swedish (`sv`), English (`en`), Danish (`da`), Finnish (`fi`), Icelandic (`is`), Norwegian Bokmål (`nb`), French (`fr`) and German (`de`). The tag `no` also selects Bokmål. All languages use Swedish holiday rules. Omitting `locale` preserves the original Swedish response and field names. Pass a final options object to day, week, month, year and holiday list queries, or set a calendar default and override it for one call.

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

Language only affects labels. The calendar's `timeZone` determines which date an instant belongs to. Regional tags such as `en-GB` and `en-US` share translations and use `Intl` for regional formatting. Unrecognized language tags fall back to Swedish.

- Day records add `locale`, `dayName`, `monthName` and `dateLabel`. The selected language applies to `holidayName` and `holidayNames`. Swedish labels remain available as `dayNameSv`, `holidayNameSv` and `holidayNamesSv`.
- Use `holidayKey` or `holidayKeys` for language-independent comparisons. Named day lists add `name` and `locale` alongside `key` and `nameSv`.

For localized days and named entries, `locale` identifies the language and `formatLocale` holds the full canonical tag, including Unicode extensions and private-use suffixes. Pass `{ locale: day.formatLocale }` on the same calendar to reuse a regional pack or date format. For example, `en-US-u-nu-arab` requests Arabic digits. Dates always follow the Gregorian calendar. Unknown languages return Swedish for both fields.

Custom languages are local to one calendar and require `Intl` support. Register at least one translation. A pack for `es-ES-x-team` can coexist with `es-ES`. Lookup starts with the full tag, then tries the tag without extensions or private-use suffixes. For tags with an explicit script, the calendar tries a matching region if it implies the same script (for example `pt-Latn-BR` and `pt-BR`), then the language with its script (for example `zh-Hant`). The base language is the last fallback. Missing translations in the selected pack use Swedish. Built-in languages cannot be replaced. See the [English dictionary](src/locales/en.mjs) for all 23 keys. Each pack is available as an ES module, for example `swedish-calendar/locales/nb`.

Language packs use ES modules. In CommonJS, load a pack with `const { default: de } = await import('swedish-calendar/locales/de')` inside an async function. TypeScript exposes the 23 supported keys as `HolidayKey`, complete dictionaries as `BuiltInLocalePack` and partial user translations as `LocalePack`. A `HolidayTranslations` dictionary must contain at least one valid key. For a dictionary declared separately, use `satisfies HolidayTranslations` to check key names before registration.

## Array callbacks

A function that takes a single date or year and optional language or schedule settings can be used directly with `map`, `filter` and `Array.from`. These functions ignore a non-negative safe integer in the options position because JavaScript passes the index there.

```js
import { getNextBusinessDay, isSwedishBusinessDay } from 'swedish-calendar';

const dates = ['2026-03-15', '2026-03-16'];
dates.filter(isSwedishBusinessDay); // ['2026-03-16']
dates.map(getNextBusinessDay); // ['2026-03-16', '2026-03-17']
```

For custom settings, use a calendar instance or wrap the call, for example `dates.map(date => getSwedishDayInfo(date, { locale: 'en' }))`.

## Concepts

The library distinguishes between these types of named days:

- `public_holiday`
  Official Swedish public holidays such as `Juldagen` and `Långfredagen`.

- `eve`
  Named eves such as `Julafton`, `Midsommarafton`, and `Skärtorsdagen`.

- `observance`
  Named observances that are neither public holidays nor eves. Currently includes `Annandag pingst`.

The library also exposes two important boolean classifications:

- `isRedDay`
  All Sundays and all public holidays.

- `isWorkFreeDay`
  All red days, all Saturdays, and the following eves:
  - `Påskafton`
  - `Midsommarafton`
  - `Julafton`
  - `Nyårsafton`

### Colliding named days

Two named days can fall on the same date. For example, in 2008 `Kristi himmelsfärdsdag` fell on `Första maj`, and in 2049 `Pingstdagen` falls on `Sveriges nationaldag`. The library keeps all named days in such years:

- `getSwedishNamedDays()` returns one entry per named day, so a date can appear twice.
- `getSwedishDayInfo()` exposes all names in `holidayNames`, ordered by priority (`public_holiday` > `eve` > `observance`). `holidayName` and `holidayType` reflect the first entry.
- Boolean flags such as `isPublicHoliday` and `isEve` consider every named day on the date.

## API

### `getSwedishDayInfo(input)`

Returns full information for a single day.

Accepted input:

- JavaScript `Date`
- ISO date string in format `YYYY-MM-DD`

```javascript
const info = SwedishCalendar.getSwedishDayInfo('2026-12-24');
console.log(info);
```

Returned object:

```javascript
{
    date: '2026-12-24',
    year: 2026,
    month: 12,
    day: 24,
    isoWeekYear: 2026,
    isoWeek: 52,
    isoDayOfWeek: 4,
    dayOfWeek: 4,
    dayNameSv: 'Torsdag',
    isSaturday: false,
    isSunday: false,
    isWeekend: false,
    isPublicHoliday: false,
    isRedDay: false,
    isWorkFreeDay: true,
    isEve: true,
    holidayName: 'Julafton',
    holidayNames: ['Julafton'],
    holidayType: 'eve',
    nextDayIsWorkFree: true
}
```

Fields:

- `date` — ISO date string
- `year` — Gregorian year
- `month` — Month number `1-12`
- `day` — Day of month
- `isoWeekYear` — ISO week-numbering year
- `isoWeek` — ISO week number
- `isoDayOfWeek` — ISO weekday where `1 = Monday` and `7 = Sunday`
- `dayOfWeek` — JavaScript UTC weekday where `0 = Sunday` and `6 = Saturday`
- `dayNameSv` — Swedish weekday name
- `isSaturday` — `true` if Saturday
- `isSunday` — `true` if Sunday
- `isWeekend` — `true` if Saturday or Sunday
- `isPublicHoliday` — `true` if the day is a named public holiday
- `isRedDay` — `true` if Sunday or public holiday
- `isWorkFreeDay` — `true` if red day, Saturday, or one of the extra work-free eves
- `isEve` — `true` if the day is a named eve
- `holidayName` — Name of the highest-priority named day in the selected language (default Swedish), or `null`
- `holidayNames` — Array of all names in the selected language on the date (usually 0 or 1 entries, 2 when named days collide)
- `holidayType` — `'public_holiday' | 'eve' | 'observance' | 'none'`
- `nextDayIsWorkFree` — `true` if the following day is work-free

Notes:

- `holidayType` only reflects named days. A regular Sunday that is not otherwise named still has `isRedDay = true`.
- `nextDayIsWorkFree` is forward-looking only.

### `getSwedishDayInfoByIsoWeek(isoWeek, isoDayOfWeek, isoWeekYear)`

Returns the same object as `getSwedishDayInfo()`, but looked up from ISO week data.

```javascript
const info = SwedishCalendar.getSwedishDayInfoByIsoWeek(25, 5, 2026);
console.log(info.date); // "2026-06-19"
```

Arguments:

- `isoWeek` — ISO week number
- `isoDayOfWeek` — ISO weekday `1-7`
- `isoWeekYear` — ISO week-numbering year

### `getIsoDateFromWeek(isoWeek, isoDayOfWeek, isoWeekYear)`

Returns an ISO date string from ISO week input.

```javascript
const date = SwedishCalendar.getIsoDateFromWeek(44, 6, 2026);
console.log(date); // "2026-10-31"
```

### `getDateFromIsoWeek(isoWeek, isoDayOfWeek, isoWeekYear)`

Returns a UTC `Date` object from ISO week input.

```javascript
const date = SwedishCalendar.getDateFromIsoWeek(44, 6, 2026);
console.log(date.toISOString()); // 2026-10-31T00:00:00.000Z
```

### `getIsoWeeksInYear(year)`

Returns the number of ISO weeks in the given year.

```javascript
console.log(SwedishCalendar.getIsoWeeksInYear(2026)); // 53
```

Returns:

- `52` or `53`

### Boolean helper methods

#### `isSwedishPublicHoliday(input)`

```javascript
console.log(SwedishCalendar.isSwedishPublicHoliday('2026-12-25')); // true
```

#### `isSwedishRedDay(input)`

```javascript
console.log(SwedishCalendar.isSwedishRedDay('2026-12-25')); // true
```

#### `isSwedishWorkFreeDay(input)`

```javascript
console.log(SwedishCalendar.isSwedishWorkFreeDay('2026-12-24')); // true
```

#### `isSwedishHolidayEve(input)`

```javascript
console.log(SwedishCalendar.isSwedishHolidayEve('2026-12-24')); // true
```

All helper methods accept:

- JavaScript `Date`
- ISO date string `YYYY-MM-DD`

### `getSwedishNamedDays(year)`

Returns all named days for a year, sorted by date. In years where two named days fall on the same date, both are included.

```javascript
const days = SwedishCalendar.getSwedishNamedDays(2026);
console.log(days[0]);
```

Each array item has this shape:

```javascript
{
    key: 'new_years_day',
    nameSv: 'Nyårsdagen',
    date: '2026-01-01',
    kind: 'public_holiday'
}
```

### `getSwedishRedDays(year)`

Returns all red days in a year as sorted ISO date strings.

```javascript
const redDays = SwedishCalendar.getSwedishRedDays(2026);
console.log(redDays);
```

### `getSwedishWorkFreeDays(year)`

Returns all work-free days in a year as sorted ISO date strings.

```javascript
const workFreeDays = SwedishCalendar.getSwedishWorkFreeDays(2026);
console.log(workFreeDays);
```

## Supported input

Functions that accept a date input support:

- `Date`
- ISO string in format `YYYY-MM-DD`

Invalid input throws `TypeError`.

Supported year range:

- `1583` to `9999`

## Included named days

The current implementation includes:

- Nyårsdagen
- Trettondagsafton
- Trettondedag jul
- Skärtorsdagen
- Långfredagen
- Påskafton
- Påskdagen
- Annandag påsk
- Valborgsmässoafton
- Första maj
- Kristi himmelsfärdsdag
- Pingstafton
- Pingstdagen
- Annandag pingst
- Sveriges nationaldag
- Midsommarafton
- Midsommardagen
- Allhelgonaafton
- Alla helgons dag
- Julafton
- Juldagen
- Annandag jul
- Nyårsafton

## Business days and annual calendars

```js
import calendar from 'swedish-calendar';

const due = calendar.addBusinessDays('2026-12-23', 1); // 2026-12-28
calendar.countBusinessDays('2026-12-23', due); // 1
const schedule = { daysOff: ['2026-05-15'], workingDays: ['2026-05-16'] };
calendar.getNextBusinessDay('2026-05-13', schedule); // 2026-05-16
```

| Function                                   | Result                                                                                                        |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| `isSwedishBusinessDay(input, options?)`    | Boolean, defaults to the inverse of `isSwedishWorkFreeDay`                                                    |
| `getNextBusinessDay(input, options?)`      | First working date strictly after input                                                                       |
| `getPreviousBusinessDay(input, options?)`  | Last working date strictly before input                                                                       |
| `addBusinessDays(input, amount, options?)` | Shift by a signed integer, excluding input. Zero preserves input                                              |
| `countBusinessDays(start, end, options?)`  | Count from the earlier date inclusive to the later date exclusive. Reversed inputs negate the result          |
| `getSwedishBridgeDays(year, options?)`     | Single working dates between two days off, including across year boundaries when both neighbors are supported |
| `getNextHoliday(input)`                    | Next named public holiday date strictly after input                                                           |
| `getSwedishPublicHolidays(year)`           | Public holiday entries from `getSwedishNamedDays`, retaining collisions                                       |
| `getSwedishHolidayEves(year)`              | Eve entries from `getSwedishNamedDays`                                                                        |
| `getSwedishCalendar(year)`                 | Chronological array of full day information for every date                                                    |

Date results use `YYYY-MM-DD`. Optional `daysOff` and `workingDays` arrays accept the same inputs as `getSwedishDayInfo`. Exceptions apply only to that call. Conflicting exceptions and searches outside the supported range throw `TypeError`. Work schedules vary by agreement. The [Swedish Public Holidays Act](https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/lag-1989253-om-allmanna-helgdagar_sfs-1989-253/) includes Sundays, which the API covers through `isRedDay`.

### Reusable schedules

```js
const office = calendar.createSwedishCalendar({
  weekendDays: [6, 7],
  daysOff: ['2026-05-15'],
  workingDays: ['2026-05-16'],
  timeZone: 'Europe/Stockholm'
});
office.getNextBusinessDay('2026-05-13'); // 2026-05-16
office.getBusinessDays('2026-05-14', '2026-05-18'); // ['2026-05-16']
```

Reuse one calendar for repeated queries with the same settings, especially when converting instants in a time zone. The factory snapshots its settings and provides calendar queries alongside the ten business and bridge methods. Omit the options argument on business and bridge methods. The same settings are available as the final argument on their standalone equivalents. Schedule settings must be own properties. The language can also come from a class getter for `locale`. Objects with a recognized setting may carry additional metadata such as a schedule name. An empty object uses defaults. A nonempty object containing only unknown keys throws `TypeError`. TypeScript exports `BusinessDayOptions` and `BusinessCalendar`.

ISO weekdays run from 1 (Monday) to 7 (Sunday). The default weekend is Saturday and Sunday. At least one weekday must remain available. Named public holidays and work-free eves remain days off regardless of weekend settings. Explicit date overrides take precedence. The time zone defaults to UTC and affects Date objects, including exceptions. Date strings already represent civil dates. A schedule leaves the standard Swedish calendar flags unchanged.

Counting and listing use half-open ranges. For example, adding one working day to Saturday 2026-01-03 gives Monday 2026-01-05. Counting from that Saturday up to Monday yields zero because Monday is excluded. End on Tuesday to include Monday. Both list methods below reject reversed ranges.

| Function                                                                  | Result                                                             |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `getBusinessDays(start, end, options?)`                                   | Working dates in chronological order, excluding end                |
| `getBusinessDaysInMonth(year, month, options?)`                           | Number of working days in a month                                  |
| `getLastBusinessDayOfMonth(year, month, options?)`                        | Last working date, or `null` if the month has none                 |
| `isSwedishBridgeDay(input, options?)`                                     | Whether a working day has two adjacent days off                    |
| `getPreviousHoliday(input)`                                               | Named public holiday date strictly before input                    |
| `getDaysUntilNextHoliday(input)`                                          | Calendar days until the next named public holiday                  |
| `getHolidaysBetween(start, end)`                                          | Named public holiday entries including collisions, excluding end   |
| `getSwedishMonth(year, month)`                                            | Full day records for a month (1–12)                                |
| `getSwedishWeek(isoWeek, isoWeekYear)`                                    | Day records from Monday to Sunday, clipped at the supported limits |
| `getEasterSunday(year)`, `getMidsummerDay(year)`, `getAllSaintsDay(year)` | Respective holiday date as `YYYY-MM-DD`                            |

A working schedule excludes local dates skipped by date-line changes, including 2011-12-30 in Pacific/Apia. A skipped date can bound an interval, but cannot be a working day, a bridge day or an explicit override. A zero-day shift on a skipped date throws `TypeError`. Bridge checks use the nearest existing neighbors. The library checks known whole-day jumps (1844, 1993, 1994 and 2011) against the host time zone data. New date-line changes may require an update.

## Time zones and limits

Use a date string for a civil date. A `Date` selects its UTC day unless the work schedule sets a time zone. To use Swedish local time, convert the instant first with `getStockholmDate(instant)`, which uses `Intl` and the Europe/Stockholm time zone.

```js
const instant = new Date('2026-12-24T23:00:00Z');
calendar.getStockholmDate(instant); // 2026-12-25
calendar.getSwedishDayInfo(instant).date; // 2026-12-24
```

Modern conventions apply throughout the supported range. ISO week conversions accept week 52 of 1582 for January 1–2, 1583 only. Results after December 31, 9999 throw `TypeError`.

## Development

Use Node.js 26 (see `.nvmrc`) and npm 12 for development.

```bash
npm ci
npm test             # run the test suite (Node.js built-in test runner)
npm run lint         # ESLint
npm run format       # Prettier (write)
npm run format:check # Prettier (check only)
```

CI runs tests, lint, and format checks on Node.js 22, 24, and 26.
Node.js 18 and 20 run the dependency-free tests and generated module checks for backward compatibility.

Run `npm run coverage` for line, branch and function coverage. Run `npm run check:package` after the ESM check to install a temporary tarball offline and test ESM, CommonJS and TypeScript consumers. CI also runs on Windows. Pushing a version tag matching `package.json` (for example `v1.4.1` for version 1.4.1) builds a downloadable tarball after all checks pass. Publishing a GitHub Release triggers verification of the tagged package. A separate upload job attaches the tested tarball, both core builds and their maps, the optional module, flag days, name list and schema. To create that directory locally, run `PACK_DESTINATION=/tmp/calendar-assets npm run check:package` in a POSIX shell. Publishing to npm remains manual.

### Regression checks

- `npm run coverage` requires at least 95% line coverage on Node.js 26. The tests include public API fixtures from 1.1.1.
- `npm run check:reference` compares 400 years of ISO weeks against Python 3 (3.8 or later).
- `npm run check:performance` compares median counting and listing times for a 20-year interval and compares indexed holiday searches with day-by-day scans. It also checks 10,000 red-day queries in two different orders across 100 years and compares weekly holiday results with filtered annual lists. It reports first plugin load, repeated initialization and calendar generation separately.
- `npm run check:package` checks TypeScript 5, 6 and 7 consumers with and without `exactOptionalPropertyTypes` and enforces a 72 KiB compressed package limit including both source maps. It also checks the standalone plugin module (2 KiB gzip), flag days (1 KiB gzip) and name list (4 KiB gzip).
- `npm run check:dist` checks the generated files and limits each minified script to 27 KiB uncompressed and 8 KiB gzipped.
- `npm run check:memory` limits retained heap growth to 8 MiB after a full-range count with a 96 MiB old-space limit.
- `npm run build:docs` generates `API.md` from the public declarations and JSDoc. CI runs `npm run check:docs` to detect stale documentation.
- Run `npx playwright install chromium firefox webkit` then `npm run check:browser`. These checks include an esbuild browser bundle with lazy imports. For Chromium only, use `npm run check:browser -- chromium`.

## License

[MIT](LICENSE) © xpetter

## Maintaining module builds

`src/swedish-calendar.js` is the source of truth for the calendar implementation.
Edit built-in translations in `src/locales/*.mjs`. The build embeds them in the classic source before generating the other formats.
Edit names in `src/plugins/namedays.json` and run `npm run build:namedays`. Commit the generated `src/plugins/namedays.mjs`. Only the generated name module is included in the package.
After changing the source or package version, run `npm run build` and commit the generated standalone ESM file and the four files in `dist/`. Terser is a development dependency.
`npm test` checks the ESM source and compares the minified APIs with the originals. CI checks the generated files byte for byte. `npm pack` runs the full build before packaging.
The compatibility tests load the module graph as ESM without CommonJS interop and verify every
export against CommonJS, classic browser globals, and AMD.
