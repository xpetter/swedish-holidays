import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { runInNewContext } from 'node:vm';
import { createSwedishCalendar } from 'swedish-calendar';
import { loadSwedishCalendar as load } from 'swedish-calendar/extras';

const date = '2026-01-09';

test('non-enumerable plugin and schedule settings apply to the local day', async () => {
    const options = Object.defineProperties(
        {},
        {
            plugins: { value: 'namedays' },
            timeZone: { value: 'Europe/Stockholm' },
            daysOff: { value: [date] }
        }
    );
    const calendar = await load(options);
    const instant = new Date('2026-01-08T23:30Z');
    const day = calendar.getSwedishDayInfo(instant);
    assert.equal(day.date, date);
    assert.equal(calendar.isSwedishBusinessDay(instant), false);
    assert.deepEqual(day.extra.namedays, ['Gunnar', 'Gunder']);
});

test('plugins alone allow metadata without reading its getters', async () => {
    const calendar = await load({
        plugins: 'namedays',
        name: 'Office',
        get cost() {
            throw Error('Read unrelated metadata');
        }
    });
    assert.deepEqual(calendar.getSwedishDayInfo(date).extra.namedays, ['Gunnar', 'Gunder']);
});

test('the loader rejects invalid options and inherits only locale getters', async () => {
    for (const invalid of [new Date(), new Map(), { weekends: [6, 7] }]) {
        await assert.rejects(load(invalid), TypeError);
    }
    assert.throws(() => createSwedishCalendar({ plugins: 'namedays' }), TypeError);
    const plain = await load(
        Object.assign(Object.create({ locale: 'de' }), { plugins: 'namedays' })
    );
    class Settings {
        #code = 'de';
        plugins = 'namedays';
        get locale() {
            return this.#code;
        }
    }
    const getter = await load(Object.freeze(new Settings()));
    assert.equal(plain.getSwedishDayInfo(date).locale, undefined);
    assert.equal(getter.getSwedishDayInfo(date).locale, 'de');
});

test('concurrent loads snapshot inline objects and arrays before the first await', async () => {
    const events = [{ title: 'A' }];
    const options = { plugins: { club: { annual: { '01-09': events } } } };
    const first = load(options);
    events[0].title = 'B';
    const second = load(options);
    events.push({ title: 'C' });
    const [a, b] = await Promise.all([first, second]);
    assert.deepEqual(a.getSwedishDayInfo(date).extra.club, [{ title: 'A' }]);
    assert.deepEqual(b.getSwedishDayInfo(date).extra.club, [{ title: 'B' }]);
});

test('local JSON with a UTF-8 BOM works as a native path, file URL and URL string', async (t) => {
    const dir = await mkdtemp(join(tmpdir(), 'swedish-calendar-bom-'));
    t.after(() => rm(dir, { recursive: true, force: true }));
    const file = join(dir, 'år #1.json');
    const url = pathToFileURL(file);
    await writeFile(file, '\uFEFF{"years":{"2026":"Årsmöte"}}');
    for (const source of [file, url, url.href]) {
        const calendar = await load({ plugins: { club: source } });
        assert.equal(calendar.getYearExtras(2026).club, 'Årsmöte');
    }
});

test('non-file URLs still use fetch in Node.js', async (t) => {
    const json = JSON.stringify({ years: { 2026: 'A' } });
    const data = new URL('data:application/json,' + encodeURIComponent(json));
    const blob = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    t.after(() => URL.revokeObjectURL(blob));
    const calendar = await load({ plugins: { club: data, team: new URL(blob) } });
    assert.deepEqual(calendar.getYearExtras(2026), { club: 'A', team: 'A' });
});

test('plain plugin records from another realm are valid, unlike Date instances', async () => {
    const plugins = runInNewContext('({club: {years: {2026: {members: ["A"]}}}})');
    const calendar = await load({ plugins });
    assert.deepEqual(calendar.getYearExtras(2026).club.members, ['A']);
    plugins.club.years[2026] = runInNewContext('new Date()');
    await assert.rejects(load({ plugins }), TypeError);
});

test('the same URL is fetched once per load and refreshed for the next calendar', async (t) => {
    const original = globalThis.fetch;
    t.after(() => {
        globalThis.fetch = original;
    });
    const url = new URL('https://example.test/events.json');
    let requests = 0;
    globalThis.fetch = async (source) => {
        assert.equal(String(source), url.href);
        const revision = ++requests;
        return { ok: true, json: async () => ({ years: { 2026: { revision } } }) };
    };
    const plugins = [{ club: url }, { school: url.href }];
    const first = await load({ plugins });
    const second = await load({ plugins });
    assert.equal(requests, 2);
    const { club, school } = first.getYearExtras(2026);
    assert.deepEqual(club, { revision: 1 });
    assert.equal(club, school);
    assert.ok(Object.isFrozen(club));
    assert.deepEqual(second.getYearExtras(2026).club, { revision: 2 });
});
