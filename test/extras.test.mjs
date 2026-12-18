import assert from 'node:assert/strict';
import { copyFile, mkdir, readFile, mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { loadSwedishCalendar } from 'swedish-calendar/extras';
import { generateNames } from '../scripts/build-namedays.mjs';

const load = (plugins) => loadSwedishCalendar({ plugins });

test('bundled person names match the name-day snapshot on every day of a leap year', async () => {
    const { annual } = JSON.parse(
        await readFile(new URL('../src/plugins/namedays.json', import.meta.url), 'utf8')
    );
    const [a, b] = await Promise.all([load('namedays'), load(['namedays', 'namedays'])]);
    const days = a.getSwedishCalendar(2028);
    const names = days.flatMap((day) => day.extra.namedays ?? []);
    assert.equal(names.length, 620);
    assert.equal(new Set(names).size, 620);
    assert.equal(Object.keys(annual).length, 359);
    for (const day of days) {
        assert.deepEqual(day.extra.namedays, annual[day.date.slice(5)]);
        assert.equal(day.extra, b.getSwedishDayInfo(day.date).extra);
        assert.ok(Object.isFrozen(day.extra));
    }
    const namesOn = (md) => a.getSwedishDayInfo('2028-' + md).extra.namedays;
    assert.deepEqual(namesOn('01-06'), ['Kasper', 'Melker', 'Baltsar']);
    assert.deepEqual(namesOn('01-09'), ['Gunnar', 'Gunder']);
    assert.deepEqual(namesOn('01-13'), ['Knut']);
    assert.deepEqual(namesOn('02-28'), ['Maria', 'Maja']);
    assert.deepEqual(namesOn('09-01'), ['Samuel']);
    assert.deepEqual(namesOn('11-06'), ['Gustav Adolf']);
    assert.deepEqual(namesOn('12-28'), ['Benjamin']);
    assert.deepEqual(
        days.filter((d) => !d.extra.namedays).map((d) => d.date.slice(5)),
        ['01-01', '02-02', '02-29', '03-25', '06-24', '11-01', '12-25']
    );
});

test('each plugin resolves exact, persistent and annual values independently', async () => {
    const c = await load([
        'namedays',
        {
            club: {
                annual: { '01-02': 'A', '03-31': true },
                since: { 2031: { '01-02': null }, 2024: { '01-02': 'B' }, 2029: { '01-02': 'C' } },
                dates: { '2026-01-02': null, '2029-01-02': false, '2032-01-02': 0 }
            },
            school: {
                since: { 2025: { '01-02': 1 }, 2028: { '01-02': 2 } },
                dates: { '2029-01-02': 3 }
            }
        }
    ]);
    for (const [year, club, school] of [
        [1583, 'A', undefined],
        [2024, 'B', undefined],
        [2025, 'B', 1],
        [2026, undefined, 1],
        [2027, 'B', 1],
        [2028, 'B', 2],
        [2029, false, 3],
        [2030, 'C', 2],
        [2031, undefined, 2],
        [2032, 0, 2],
        [9999, undefined, 2]
    ]) {
        const { extra } = c.getSwedishDayInfo(year + '-01-02');
        assert.equal(extra.club, club);
        assert.equal(extra.school, school);
        assert.deepEqual(extra.namedays, ['Svea']);
        assert.equal(Object.hasOwn(extra, 'club'), club !== undefined);
    }
    assert.equal(c.getSwedishDayInfo('2034-03-31').extra.club, true);
});

test('values are copied and deeply frozen, including year metadata', async () => {
    const info = { events: [{ title: 'A', open: false }, null] };
    const c = await load({
        team: {
            annual: { '02-29': info },
            years: { 2020: info, 2024: null },
            dates: { '2000-02-29': 'Leap day' }
        }
    });
    info.events[0].title = 'B';
    const extra = c.getSwedishDayInfo('2020-02-29').extra;
    assert.equal(extra.team.events[0].title, 'A');
    assert.throws(() => extra.team.events.push(3), TypeError);
    assert.throws(() => {
        c.getYearExtras(2020).team.events[0].open = true;
    }, TypeError);
    assert.deepEqual(c.getYearExtras(2024), {});
    assert.equal(c.getSwedishDayInfo('2000-02-29').extra.team, 'Leap day');
    assert.equal(
        c.getSwedishCalendar(2100).some((d) => d.extra.team),
        false
    );
    for (const year of [1582, 10000, '2024', 2000.5]) {
        assert.throws(() => c.getYearExtras(year), TypeError);
    }
});

test('local paths and file URLs load JSON once per calendar and allow later updates', async (t) => {
    const dir = await mkdtemp(join(tmpdir(), 'swedish-calendar-plugin-'));
    t.after(() => rm(dir, { recursive: true, force: true }));
    const file = join(dir, 'club data.json');
    await writeFile(
        file,
        JSON.stringify({ $schema: './plugin.schema.json', annual: { '10-02': 'A' } })
    );
    const a = await load({ club: relative(process.cwd(), file) });
    await writeFile(file, JSON.stringify({ annual: { '10-02': 'B' } }));
    const b = await load({ club: pathToFileURL(file) });
    assert.equal(a.getSwedishDayInfo('2025-10-02').extra.club, 'A');
    assert.equal(b.getSwedishDayInfo('2025-10-02').extra.club, 'B');
    await writeFile(file, 'invalid');
    await assert.rejects(load({ club: file }), SyntaxError);
});

test('remote plugin failures propagate and a later request can succeed', async (t) => {
    const original = globalThis.fetch;
    t.after(() => {
        globalThis.fetch = original;
    });
    const url = new URL('https://example.test/events.json');
    globalThis.fetch = async () => ({ ok: false, status: 404 });
    await assert.rejects(load({ events: url }), /404/);
    globalThis.fetch = async (source) => {
        assert.equal(source, url.href);
        return { ok: true, json: async () => ({ years: { 2026: 'A' } }) };
    };
    const calendar = await load({ events: url.href });
    assert.deepEqual(calendar.getYearExtras(2026), { events: 'A' });
});

test('no plugins, custom locales and normal options still work', async () => {
    const a = await loadSwedishCalendar();
    assert.deepEqual(a.getSwedishDayInfo('2026-01-09').extra, {});
    assert.deepEqual(a.getYearExtras(2026), {});
    class Settings {
        get locale() {
            return 'es';
        }
    }
    const c = await loadSwedishCalendar(new Settings());
    c.registerLocale('es', { holidays: { christmas_day: 'Navidad' } });
    assert.equal(c.getSwedishDayInfo('2026-12-25').holidayName, 'Navidad');
    for (const settings of [null, [], 1, { plugins: 'namedays', weekendDays: [0] }]) {
        await assert.rejects(loadSwedishCalendar(settings), TypeError);
    }
});

test('reject invalid identifiers, calendar keys and non-JSON values on load', async () => {
    const circular = {};
    circular.self = circular;
    for (const spec of [
        'missing',
        {},
        null,
        { namedays: {} },
        { constructor: {} },
        { 'bad id': {} },
        [{ a: {} }, { a: {} }],
        { a: [] },
        { a: {} },
        { a: { annual: [] } },
        { a: { annually: {} } }
    ]) {
        await assert.rejects(load(spec), TypeError);
    }
    for (const plugin of [
        { annual: { '2-02': 1 } },
        { annual: { '04-31': 1 } },
        { annual: { '00-01': 1 } },
        { annual: { '02-00': 1 } },
        { dates: { '1900-02-29': 1 } },
        { dates: { '2100-02-29': 1 } },
        { dates: { '2025/03-20': 1 } },
        { dates: { '2026-02-29': 1 } },
        { since: { ' 2026': {} } },
        { years: { 10000: 0 } },
        { dates: { '1582-12-30': null } },
        { years: { 2025: circular } },
        ...[NaN, Infinity, undefined, () => {}, new Date(), 1n].map((x) => ({ years: { 2026: x } }))
    ]) {
        await assert.rejects(load({ club: plugin }), TypeError);
    }
});

test('the core works without plugins and missing built-ins can be retried', async (t) => {
    const dir = await mkdtemp(join(tmpdir(), 'swedish-calendar-retry-'));
    t.after(() => rm(dir, { recursive: true, force: true }));
    for (const file of ['swedish-calendar.mjs', 'extras.mjs']) {
        await copyFile(new URL('../src/' + file, import.meta.url), join(dir, file));
    }
    const base = await import(pathToFileURL(join(dir, 'swedish-calendar.mjs')));
    assert.equal(base.getSwedishDayInfo('2026-01-09').extra, undefined);
    const { loadSwedishCalendar: start } = await import(pathToFileURL(join(dir, 'extras.mjs')));
    assert.deepEqual((await start()).getSwedishDayInfo('2026-01-09').extra, {});
    const plugins = ['namedays', 'flagdays'];
    for (const id of plugins) {
        await assert.rejects(start({ plugins: id }), { code: 'ERR_MODULE_NOT_FOUND' });
    }
    await mkdir(join(dir, 'plugins'));
    for (const id of plugins) {
        const path = 'plugins/' + id + '.mjs';
        await copyFile(new URL('../src/' + path, import.meta.url), join(dir, path));
    }
    const a = await start({ plugins });
    assert.deepEqual(a.getSwedishDayInfo('2026-01-09').extra.namedays, ['Gunnar', 'Gunder']);
    assert.deepEqual(a.getSwedishDayInfo('2026-04-05').extra.flagdays, ['Påskdagen']);
});

test('reject invalid name lists and dates at build time', () => {
    for (const annual of [
        { '01-09': [''] },
        { '01-09': ['Knut', ' '] },
        { '01-09': [] },
        { '01-09': [1] },
        { '01-09': 'Gunnar' },
        { '02-30': ['Test'] },
        { '4-01': ['Test'] },
        { invalid: ['Test'] }
    ]) {
        assert.throws(() => generateNames({ annual }), /Invalid names or date/);
    }
    assert.match(generateNames({ annual: { '02-29': ['Test'] } }), /229/);
});
