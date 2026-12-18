# swedish-calendar

[Svensk dokumentation](README.sv.md) · [Guide](https://github.com/xpetter/swedish-calendar/blob/v1.4.1/GUIDE.md) · [API reference](https://github.com/xpetter/swedish-calendar/blob/v1.4.1/API.md) · TypeScript declarations included for ESM and CommonJS.

Standalone JavaScript library for Swedish public holidays, red days, work-free days, eves, and ISO week utilities.

## Features

- Swedish public holidays
- Red days (`röda dagar`)
- Work-free days (`arbetsfria dagar`)
- Holiday eves (`aftnar`)
- ISO week helpers
- No dependencies
- Works in browser, Node.js (CommonJS and ESM), and AMD

## Installation

### Node.js package

From version 1.3.2, use `swedish-calendar` in imports and package subpaths. The old unscoped npm name belongs to a different project. Download `swedish-calendar-1.4.1.tgz` from the [GitHub release](https://github.com/xpetter/swedish-calendar/releases/tag/v1.4.1) once published, or run `npm ci` and `npm pack` in a checkout. Install the file in your application.

```sh
npm install ./swedish-calendar-1.4.1.tgz
```

Use the same package name in both module systems. Node.js selects the matching entry point through the package's `exports` map, including in projects with `"type": "module"`. The browser global remains `SwedishCalendar`.

```js
// ES module (app.mjs)
import calendar from 'swedish-calendar';
console.log(calendar.getEasterSunday(2026)); // 2026-04-05
```

```js
// CommonJS (app.cjs)
const calendar = require('swedish-calendar');
console.log(calendar.getEasterSunday(2026)); // 2026-04-05
```

### Minified browser builds

Use `dist/swedish-calendar.min.js` for a classic script or `dist/swedish-calendar.min.mjs` for native modules. Both files are standalone. For debugging, keep the matching `.map` file next to the script. Package and repository maps refer to the readable files in `../src/`. The standalone maps attached to a GitHub Release embed the source, so they also work when you download just the script and its map.

```html
<meta charset="utf-8" />
<script src="./dist/swedish-calendar.min.js"></script>
<script>
  console.log(SwedishCalendar.isSwedishRedDay('2026-12-25')); // true
</script>
```

```html
<script type="module">
  import { getEasterSunday } from './dist/swedish-calendar.min.mjs';
  console.log(getEasterSunday(2026)); // 2026-04-05
</script>
```

After the corresponding tag is pushed, the versioned jsDelivr URL for the classic build is `https://cdn.jsdelivr.net/gh/xpetter/swedish-calendar@v1.4.1/dist/swedish-calendar.min.js`. Use the `.mjs` extension for the module. For an installed package, use `swedish-calendar/dist/swedish-calendar.min.js` with require or `swedish-calendar/dist/swedish-calendar.min.mjs` with import. The default package entry points still use readable code.

For copying individual files, see the [browser and Node.js examples](https://github.com/xpetter/swedish-calendar/blob/v1.4.1/GUIDE.md#direct-download).

## Optional plugins

```js
import { loadSwedishCalendar } from 'swedish-calendar/extras';

const calendar = await loadSwedishCalendar({ plugins: ['namedays', 'flagdays'] });
const day = calendar.getSwedishDayInfo('2026-01-28');
console.log(day.extra.namedays); // ['Karl', 'Karla']
console.log(day.extra.flagdays); // ['Kung Carl XVI Gustafs namnsdag']
```

Use `plugins: 'flagdays'` or `plugins: 'namedays'` for just one plugin. The optional module loads only your selections. Queries then run synchronously. Missing entries have no key in `day.extra`. In CommonJS, use `await import('swedish-calendar/extras')` inside an async function.

For standalone browser downloads, use `namedays.min.mjs` with the 1.4.1 loader. The package import handles this automatically.

Combine built-ins with your own JSON files using `plugins: ['flagdays', { club: './club.json' }]`. See the [plugin guide](https://github.com/xpetter/swedish-calendar/blob/v1.4.1/GUIDE.md#plugins) for browser downloads, election rules and [custom data](src/plugins/plugin.schema.json).

## Languages

Use `calendar.getSwedishDayInfo('2026-12-24', { locale: 'en-GB' })` for localized labels. The calendar includes Swedish, English, Danish, Finnish, Icelandic, Norwegian Bokmål, French and German. See [languages and custom translations](https://github.com/xpetter/swedish-calendar/blob/v1.4.1/GUIDE.md#languages).

## API

Read the [calendar guide](https://github.com/xpetter/swedish-calendar/blob/v1.4.1/GUIDE.md) for all day fields, holiday rules, ISO weeks, time zones, work schedules and array callbacks. See the [API reference](https://github.com/xpetter/swedish-calendar/blob/v1.4.1/API.md) for types and method signatures.

## Development

[Build and regression checks](https://github.com/xpetter/swedish-calendar/blob/v1.4.1/GUIDE.md#development) · [Changelog](https://github.com/xpetter/swedish-calendar/blob/v1.4.1/CHANGELOG.md) · [MIT license](LICENSE)
