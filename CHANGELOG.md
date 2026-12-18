# Changelog

## Unreleased

## 1.4.1 - 2026-12-18

### Fixed

- Browser bundlers can build the optional loader without a Node.js file system shim.
- The loader now applies the core calendar's option rules, including non-enumerable settings and inherited locale getters. It ignores unrelated metadata getters.
- Inline data is copied before asynchronous loading starts, so concurrent calendars keep their own values.
- Local JSON files can start with a UTF-8 BOM. File URL strings and ordinary data objects from other JavaScript realms also work.
- TypeScript catches missing tables, reserved plugin IDs, malformed keys and unknown fields. The JSON schema checks month lengths, year limits and leap days even without format validation.

### Performance

- Generate the optional name-day index at build time. For standalone browser downloads, use `namedays.min.mjs` with the new loader in place of `namedays.json`. Package imports stay the same.
- Reuse built-in loading promises across calendars and read each custom source once per load.
- Reuse validated dates in daily, weekly, monthly, annual and interval queries.

## 1.4.0 - 2026-12-18

### Added

- Load optional JSON plugins through `loadSwedishCalendar` from `swedish-calendar/extras`. The default import and standalone core scripts remain independent of plugins.
- Select `plugins: 'namedays'` for 620 Swedish personal names on 359 dates from the Swedish Academy calendar.
- Select `plugins: 'flagdays'` for Swedish general flag days, including elections and overlapping occasions under SFS 1982:270. Each built-in plugin loads independently.
- Combine recurring dates, changes by start year, exact date overrides and year metadata in custom plugins. Includes TypeScript declarations, a JSON schema and a separate minified browser module.

### Packaging

- Keep both quick-start guides in the package. The detailed English guide, generated API reference and change history are linked on GitHub to stay within the existing download budget.

## 1.3.3 - 2026-12-18

### Fixed

- Keep private language packs separate from their regional counterparts and preserve Unicode formatting preferences in `formatLocale`.
- Support direct use of single-input business and bridge day queries with `map`, `filter` and `Array.from`.
- Correct the TypeScript default export for ES modules and reject invalid translations in typed unions and explicit `undefined` values.

### Performance

- Filter holiday intervals before building and translating results, preserving date order and multiple holidays on one date.

### Documentation

- Explain package imports and copied `.cjs` and `.mjs` files in projects that use both CommonJS and ES modules.

## 1.3.2 - 2026-12-18

### Migration

- The package is now `swedish-calendar`. Update package imports and locale paths. The browser global and standalone filenames are unchanged.
- GitHub releases include the verified npm tarball alongside the scripts and source maps.

### Fixed

- Aligned package exports with ESM and CommonJS types, including minified imports and ESM-only dictionaries.
- Typed all 23 holiday keys and distinguished complete dictionaries from custom translations. TypeScript now checks for a non-empty custom dictionary and rejects extra keys visible at registration.
- Preserved regional tags in `formatLocale` and corrected standalone month names in custom languages such as Japanese.
- Allowed schedule metadata with a custom `Symbol.toStringTag` without invoking its getter.

### Performance

- Reused the 35 possible sets of named dates across years, including for scattered red-day queries. Added a performance check across 100 years.
- Reused time zone rules and localized labels across queries.
- Reduced the package size by referencing the included source files from both source maps. Standalone GitHub Release maps still embed the source.

## 1.3.1 - 2026-12-17

### Fixed

- Restored direct use of single-input calendar queries as callbacks for `Array.from()` and `Array.prototype.map()`.
- Preserved optional settings in TypeScript `Parameters<T>` for calendar queries and the calendar factory.
- Corrected TypeScript results when locale options may be undefined and supported class getters for locale selection.
- Kept regional translations separate per calendar and rejected empty or inherited holiday dictionaries.
- Clarified Swedish Midsummer labels in French, German and Icelandic.

### Performance

- Reused date formatters across regional queries with a bounded cache of 32 locales.

## 1.3.0 - 2026-12-17

### Added

- Swedish, English, Danish, Finnish, Icelandic, Norwegian Bokmål, French and German labels for all 23 named days, localized weekdays, months and regional date formatting.
- Optional per-call and per-calendar language selection, stable holiday keys and access to the original Swedish names. Calls without a locale retain the previous response format.
- Instance-specific custom translations with Swedish fallback, importable language packs and TypeScript declarations.

## 1.2.2 - 2026-12-17

### Added

- Standalone minified classic and ES module builds with versioned MIT license headers and source maps.
- Reproducible Terser builds, browser and package compatibility tests, and compressed size checks.
- Automatic attachment of the four distribution files when a GitHub Release is published.

## 1.2.1 - 2026-12-17

### Fixed

- Ignore inherited schedule settings and accept metadata alongside known options in JavaScript and TypeScript.
- Exclude skipped local dates from business day arithmetic, lists and bridge day checks.
- Identify invalid time zones, malformed option arrays and conflicting exception dates in error messages.

### Added

- Generated API reference, seeded schedule tests, international time zone cases and a full-range memory check.
- WebKit browser coverage and installed-package checks with TypeScript 5, 6 and 7.

## 1.2.0 - 2026-12-17

### Added

- Business day arithmetic, bridge days and reusable schedules with custom weekends, date exceptions and time zones.
- Annual, monthly and weekly calendars, holiday lists, date ranges and Stockholm date conversion.
- TypeScript declarations, Swedish documentation and automated checks for browsers, API compatibility, performance, package size and ISO weeks.

### Changed

- Share day classification, limit cached years and skip complete weeks and years in business day calculations.

### Fixed

- Validate Date years before UTC normalization and accept dates from other windows.
- Enforce calendar bounds for ISO week conversions and support CRLF in the ESM generator.

## 1.1.1 - 2026-10-08

### Fixed

- Browser ESM imports now use a standalone module with native default and named exports.
  CommonJS, classic browser scripts, and AMD remain supported.
- Added regression coverage for strict ESM linking and all API exports across module formats.

## 1.1.0 - 2026-06-11

### Fixed

- Named days that fall on the same date no longer overwrite each other.
  For example, in 2008 Kristi himmelsfärdsdag fell on Första maj — previously
  only one of them was returned. `getSwedishNamedDays()` now includes both,
  and flags like `isPublicHoliday` / `isEve` consider all named days on a date.
- `getSwedishDayInfo('9999-12-31')` and `getSwedishRedDays(9999)` no longer
  throw. The `nextDayIsWorkFree` lookup previously crashed at the upper edge
  of the supported year range.

### Added

- New `holidayNames` field on `getSwedishDayInfo()` results: an array of all
  named days on the date, ordered public holiday > eve > observance.
  `holidayName` and `holidayType` reflect the first (highest-priority) entry.
- ESM support: default and named
  imports now work via a new `exports` map and `src/swedish-calendar.mjs`.
- Test suite built on the Node.js built-in test runner (`npm test`).
- ESLint and Prettier configuration (`npm run lint`, `npm run format`).
- GitHub Actions CI running lint, format check, and tests on Node 18/20/22.

## 1.0.0 - 2026-04-21

- Initial release
- Swedish public holidays
- Red days
- Work-free days
- Holiday eves
- ISO week helpers
- Full API documentation in README
