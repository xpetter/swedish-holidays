import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    createSwedishCalendar,
    getHolidaysBetween,
    getSwedishPublicHolidays
} from 'swedish-calendar';

test('holiday intervals include the start and exclude the end even at year boundaries', () => {
    assert.deepEqual(getHolidaysBetween('2026-12-26', '2027-01-01'), [
        { date: '2026-12-26', key: 'boxing_day', nameSv: 'Annandag jul', kind: 'public_holiday' }
    ]);
    assert.deepEqual(getHolidaysBetween('2026-12-31', '2027-01-01'), []);
    assert.deepEqual(getHolidaysBetween('2027-01-01', '2027-01-01'), []);
    assert.throws(() => getHolidaysBetween('2027-01-01', '2026-12-31'), TypeError);
    assert.throws(() => getHolidaysBetween('2026-02-29', '2026-02-29'), TypeError);
});

test('holiday intervals preserve both public names in order and omit other kinds', () => {
    const days = getHolidaysBetween('2008-05-01', '2008-05-02', { locale: 'en-GB' });
    assert.deepEqual(
        days.map(({ key, name, nameSv }) => [key, name, nameSv]),
        [
            ['may_day', 'May Day', 'Första maj'],
            ['ascension_day', 'Ascension Day', 'Kristi himmelsfärdsdag']
        ]
    );
    assert.deepEqual(getHolidaysBetween('2008-04-30', '2008-05-01'), []);
    // Whit Monday coincides with National Day, but is only an observance.
    assert.deepEqual(
        getHolidaysBetween('2022-06-06', '2022-06-07').map((day) => day.key),
        ['national_day']
    );
});

test('short and multi-year intervals match the annual public lists at both range limits', () => {
    for (const [start, end] of [
        ['1583-01-01', '1583-01-02'],
        ['2024-02-29', '2024-04-01'],
        ['2026-06-21', '2026-10-31'],
        ['2002-03-31', '2049-06-07'],
        ['9998-12-25', '9999-12-31']
    ]) {
        for (const options of [undefined, { locale: 'fr-CA' }]) {
            const annual = [];
            for (let year = Number(start.slice(0, 4)); year <= Number(end.slice(0, 4)); year++) {
                annual.push(...getSwedishPublicHolidays(year, options));
            }
            assert.deepEqual(
                getHolidaysBetween(start, end, options),
                annual.filter((day) => day.date >= start && day.date < end)
            );
        }
    }
});

test('calendar intervals convert both instants and isolate translations from schedule overrides', () => {
    const start = new Date('2026-12-24T23:00:00Z');
    const end = new Date('2026-12-25T23:00:00Z');
    const calendar = createSwedishCalendar({
        timeZone: 'Europe/Stockholm',
        locale: 'es',
        workingDays: ['2026-12-25']
    });
    calendar.registerLocale('es', { holidays: { christmas_day: 'Navidad' } });
    assert.deepEqual(getHolidaysBetween(start, end), []);
    const days = calendar.getHolidaysBetween(start, end);
    assert.equal(days.length, 1);
    assert.equal(days[0].name, 'Navidad');
    days[0].name = 'modified';
    days[0].nameSv = 'modified';
    days.length = 0;
    const [day] = calendar.getHolidaysBetween('2026-12-25', '2026-12-26', { locale: 'en-GB' });
    assert.equal(day.nameSv, 'Juldagen');
    assert.equal(day.name, 'Christmas Day');
    assert.equal(day.formatLocale, 'en-GB');
    assert.equal(calendar.getHolidaysBetween(start, end)[0].name, 'Navidad');
});
