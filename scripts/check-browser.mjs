import { build } from 'esbuild';
import { basename } from 'node:path';
import { chromium, firefox, webkit } from 'playwright';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import { standaloneExtras } from './standalone-extras.mjs';

const assets = await standaloneExtras(process.cwd());

// Build a browser application against the package exports without Node polyfills.
const { outputFiles } = await build({
    stdin: {
        contents: `
            export { getSwedishDayInfo } from 'swedish-calendar';
            export { loadSwedishCalendar } from 'swedish-calendar/extras';
        `,
        resolveDir: process.cwd()
    },
    platform: 'browser',
    bundle: true,
    format: 'esm',
    splitting: true,
    entryNames: 'app',
    chunkNames: '[name]',
    outdir: 'bundle',
    write: false
});
const bundle = new Map(outputFiles.map((file) => ['/bundle/' + basename(file.path), file.text]));

async function checkExtras(page, requests, extras, namedays, flagdays, mainEntry = extras) {
    await page.evaluate(async (entry) => {
        await import(entry);
    }, extras);
    assert.deepEqual(requests.splice(0), [extras]);

    const easter = await page.evaluate(async (entry) => {
        const { loadSwedishCalendar } = await import(entry);
        const calendar = await loadSwedishCalendar({ plugins: 'flagdays' });
        return calendar.getSwedishDayInfo('2026-04-05').extra;
    }, extras);
    assert.deepEqual(requests.splice(0), [flagdays]);
    assert.deepEqual(easter, { flagdays: ['Påskdagen'] });

    const names = await page.evaluate(async (entry) => {
        const { loadSwedishCalendar } = await import(entry);
        const calendar = await loadSwedishCalendar({ plugins: 'namedays' });
        return calendar.getSwedishDayInfo('2026-01-09').extra.namedays;
    }, extras);
    assert.deepEqual(requests.splice(0), [namedays]);
    assert.deepEqual([...names].sort(), ['Gunder', 'Gunnar']);

    const combined = await page.evaluate(
        async ([entry, main]) => {
            const { loadSwedishCalendar } = await import(entry);
            const fromFrame = window.frames[0].JSON.parse('{"years":{"2026":["A"]}}');
            const calendar = await loadSwedishCalendar({
                plugins: [
                    'flagdays',
                    'namedays',
                    { club: './club.json', team: './club.json', fromFrame }
                ]
            });
            const core = await import(main);
            const date = '2026-01-28';
            return {
                year: calendar.getYearExtras(2026),
                january9: calendar.getSwedishDayInfo('2026-01-09').extra,
                extra: calendar.getSwedishDayInfo(date).extra,
                coreHasExtra: 'extra' in core.getSwedishDayInfo(date)
            };
        },
        [extras, mainEntry]
    );
    assert.deepEqual(requests.splice(0), ['/demo/club.json']);
    assert.deepEqual(combined.january9.namedays, names);
    assert.equal(combined.january9.club, 'Test');
    assert.equal(combined.january9.team, 'Test');
    assert.deepEqual(combined.year.fromFrame, ['A']);
    assert.deepEqual([...combined.extra.namedays].sort(), ['Karl', 'Karla']);
    assert.deepEqual(combined.extra.flagdays, ['Kung Carl XVI Gustafs namnsdag']);
    assert.equal(combined.extra.club, 'Test');
    assert.equal(combined.coreHasExtra, false);
}

const browsers = { chromium, firefox, webkit };
for (const name of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(browsers)) {
    const engine = browsers[name];
    const useSystem =
        name === 'chromium' &&
        !existsSync(engine.executablePath()) &&
        existsSync('/usr/bin/chromium');
    const browser = await engine.launch(useSystem ? { executablePath: '/usr/bin/chromium' } : {});
    try {
        for (const [directory, base] of [
            ['src', 'swedish-calendar'],
            ['dist', 'swedish-calendar.min']
        ]) {
            const page = await browser.newPage({ timezoneId: 'America/New_York' });
            const script = '/' + directory + '/' + base;
            const requests = [];
            const extras =
                directory === 'src' ? '/src/extras.mjs' : '/dist/swedish-calendar.extras.min.mjs';
            const namedays =
                directory === 'src' ? '/src/plugins/namedays.mjs' : '/dist/namedays.min.mjs';
            const flagdays =
                directory === 'src' ? '/src/plugins/flagdays.mjs' : '/dist/flagdays.min.mjs';
            const pluginFiles = [extras, namedays, flagdays];
            const files = [script + '.js', script + '.mjs', ...pluginFiles];
            await page.route('**/*', (route) => {
                const url = new URL(route.request().url());
                if (url.origin !== 'https://calendar.test') {
                    requests.push(url.href);
                    return route.abort();
                }
                const path = url.pathname;
                if (path === '/demo/') {
                    return route.fulfill({
                        contentType: 'text/html',
                        body: `<meta charset="utf-8"><script src="${script}.js"></script><iframe></iframe>`
                    });
                }
                if (path === '/favicon.ico') {
                    return route.fulfill({ status: 204 });
                }
                requests.push(path);
                if (path === '/demo/club.json') {
                    return route.fulfill({
                        json: { annual: { '01-09': 'Test', '01-28': 'Test' } }
                    });
                }
                if (bundle.has(path)) {
                    return route.fulfill({
                        contentType: 'text/javascript',
                        body: bundle.get(path)
                    });
                }
                if (!files.includes(path)) {
                    return route.abort();
                }
                return route.fulfill({
                    contentType: 'text/javascript',
                    ...(pluginFiles.includes(path) && directory === 'dist'
                        ? { body: assets[path.slice('/dist/'.length)] }
                        : { path: fileURLToPath(new URL('..' + path, import.meta.url)) })
                });
            });
            await page.goto('https://calendar.test/demo/');
            const results = await page.evaluate(async (entry) => {
                const module = await import(entry);
                const instant = new window.frames[0].Date('2026-12-24T23:00:00Z');
                function customLabels(api) {
                    const cal = api.createSwedishCalendar();
                    cal.registerLocale('es-ES', { holidays: { christmas_day: 'Navidad' } });
                    cal.registerLocale('es-ES-x-team', {
                        holidays: { christmas_day: 'Fiesta' }
                    });
                    return ['es-ES', 'es-ES-x-team'].map(
                        (locale) =>
                            cal.getHolidaysBetween('2026-12-25', '2026-12-26', { locale })[0].name
                    );
                }
                return [window.SwedishCalendar, module.default, module].map((api) => [
                    'extra' in api.getSwedishDayInfo('2026-01-09'),
                    customLabels(api),
                    ['2026-03-15', '2026-03-16'].filter(api.isSwedishBusinessDay),
                    api.getSwedishDayInfo('2026-12-24', { locale: 'en-GB' }).holidayName,
                    api.createSwedishCalendar({ locale: 'en' }).getSwedishDayInfo('2026-12-25')
                        .dayName,
                    ['da', 'fi', 'is', 'nb-NO', 'no', 'fr', 'de'].map(
                        (locale) => api.getSwedishDayInfo('2026-12-24', { locale }).holidayName
                    ),
                    api.getStockholmDate(instant),
                    api.getSwedishDayInfo(instant).date,
                    api
                        .createSwedishCalendar({ timeZone: 'Europe/Stockholm' })
                        .getNextBusinessDay(instant),
                    api.getSwedishWeek(1, 2026)[0].date,
                    api.getNextBusinessDay('2011-12-29', { timeZone: 'Pacific/Apia' }),
                    api.isSwedishBusinessDay(
                        '2026-12-25',
                        Object.create({ workingDays: ['2026-12-25'] })
                    )
                ]);
            }, script + '.mjs');
            assert.deepEqual(requests.splice(0), [script + '.js', script + '.mjs']);
            for (const result of results) {
                assert.deepEqual(result, [
                    false,
                    ['Navidad', 'Fiesta'],
                    ['2026-03-16'],
                    'Christmas Eve',
                    'Friday',
                    [
                        'Juleaften',
                        'Jouluaatto',
                        'Aðfangadagur',
                        'Julaften',
                        'Julaften',
                        'Réveillon de Noël',
                        'Heiligabend'
                    ],
                    '2026-12-25',
                    '2026-12-24',
                    '2026-12-28',
                    '2025-12-29',
                    '2012-01-02',
                    false
                ]);
            }
            await checkExtras(page, requests, extras, namedays, flagdays, script + '.mjs');
            if (directory === 'src') {
                await checkExtras(
                    page,
                    requests,
                    '/bundle/app.js',
                    '/bundle/namedays.js',
                    '/bundle/flagdays.js'
                );
                console.log(name, browser.version(), 'esbuild passed');
            }
            await page.close();
            console.log(name, browser.version(), base, 'passed');
        }
    } finally {
        await browser.close();
    }
}
