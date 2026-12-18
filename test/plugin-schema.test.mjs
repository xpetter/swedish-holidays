import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { loadSwedishCalendar } from 'swedish-calendar/extras';

const schema = JSON.parse(
    readFileSync(new URL('../src/plugins/plugin.schema.json', import.meta.url))
);
const rules = schema.properties.dates.propertyNames;

// Exercise the date constraints even when "format" is only an annotation.
const exactDate = new RegExp(rules.pattern);
const leapDay = new RegExp(rules.if.pattern);
const leapYear = new RegExp(rules.then.pattern);
function accepts(date) {
    return (
        date.length <= rules.maxLength &&
        exactDate.test(date) &&
        (!leapDay.test(date) || leapYear.test(date))
    );
}

test('exact dates respect Gregorian month lengths and the supported year range', () => {
    for (const year of [1582, 1583, 1900, 2000, 2026, 9999, 10000]) {
        for (let month = 0; month <= 13; month++) {
            for (let day = 0; day <= 32; day++) {
                const key = [year, month, day].map((n) => String(n).padStart(2, '0')).join('-');
                const iso = new Date(Date.UTC(year, month - 1, day)).toISOString().slice(0, 10);
                assert.equal(accepts(key), year >= 1583 && year <= 9999 && iso === key, key);
            }
        }
    }
});

test('the schema accepts February 29 exactly in Gregorian leap years', () => {
    for (let year = 1583; year <= 9999; year++) {
        const key = year + '-02-29';
        assert.equal(accepts(key), new Date(Date.UTC(year, 1, 29)).getUTCMonth() === 1, key);
    }
});

test('plugin loader and schema agree on malformed, boundary and leap dates', async () => {
    assert.equal(rules.format, 'date');
    for (const date of [
        '1582-12-31',
        '1583-01-01',
        '1900-02-29',
        '2000-02-29',
        '2026-04-31',
        '2026-99-99',
        '2026-1-01',
        '2026-01-01\n',
        '2026-01-01T00:00Z',
        '9999-12-31'
    ]) {
        const loaded = loadSwedishCalendar({ plugins: { club: { dates: { [date]: true } } } });
        if (accepts(date)) {
            assert.equal((await loaded).getSwedishDayInfo(date).extra.club, true);
        } else {
            await assert.rejects(loaded, TypeError);
        }
    }
});
