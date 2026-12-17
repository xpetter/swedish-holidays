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
        const page = await browser.newPage({ timezoneId: 'America/New_York' });
        await page.route('https://calendar.test/**', (route) => {
            const path = new URL(route.request().url()).pathname;
            if (path === '/') {
                return route.fulfill({
                    contentType: 'text/html',
                    body: '<script src="/swedish-calendar.js"></script><iframe></iframe>'
                });
            }
            if (!['/swedish-calendar.js', '/swedish-calendar.mjs'].includes(path)) {
                return route.abort();
            }
            return route.fulfill({
                contentType: 'text/javascript',
                path: fileURLToPath(new URL('../src' + path, import.meta.url))
            });
        });
        await page.goto('https://calendar.test/');
        const results = await page.evaluate(async () => {
            const module = await import('/swedish-calendar.mjs');
            const instant = new window.frames[0].Date('2026-12-24T23:00:00Z');
            return [window.SwedishCalendar, module.default, module].map((api) => [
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
        });
        for (const result of results) {
            assert.deepEqual(result, [
                '2026-12-25',
                '2026-12-24',
                '2026-12-28',
                '2025-12-29',
                '2012-01-02',
                false
            ]);
        }
        console.log(name, browser.version(), 'passed');
    } finally {
        await browser.close();
    }
}
