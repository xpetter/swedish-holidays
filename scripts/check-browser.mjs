import { chromium, firefox, webkit } from 'playwright';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';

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
            await page.route('https://calendar.test/**', (route) => {
                const path = new URL(route.request().url()).pathname;
                if (path === '/') {
                    return route.fulfill({
                        contentType: 'text/html',
                        body: `<meta charset="utf-8"><script src="/${base}.js"></script><iframe></iframe>`
                    });
                }
                if (!['/' + base + '.js', '/' + base + '.mjs'].includes(path)) {
                    return route.abort();
                }
                return route.fulfill({
                    contentType: 'text/javascript',
                    path: fileURLToPath(new URL('../' + directory + path, import.meta.url))
                });
            });
            await page.goto('https://calendar.test/');
            const results = await page.evaluate(
                async (entry) => {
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
                                cal.getHolidaysBetween('2026-12-25', '2026-12-26', { locale })[0]
                                    .name
                        );
                    }
                    return [window.SwedishCalendar, module.default, module].map((api) => [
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
                },
                '/' + base + '.mjs'
            );
            for (const result of results) {
                assert.deepEqual(result, [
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
            await page.close();
            console.log(name, browser.version(), base, 'passed');
        }
    } finally {
        await browser.close();
    }
}
