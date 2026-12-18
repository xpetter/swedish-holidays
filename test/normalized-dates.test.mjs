import { test } from 'node:test';
import assert from 'node:assert/strict';
import calendar from 'swedish-calendar';

test('calendar lookups convert instants once and preserve civil dates in lists', () => {
    const office = calendar.createSwedishCalendar({
        timeZone: 'America/New_York',
        locale: 'es'
    });
    office.registerLocale('es', { holidays: { christmas_day: 'Navidad' } });
    const instant = new Date('2026-12-26T02:00:00Z');
    const day = office.getSwedishDayInfo(instant);
    assert.equal(day.date, '2026-12-25');
    assert.equal(day.holidayName, 'Navidad');
    assert.deepEqual(day, office.getSwedishDayInfo('2026-12-25'));
    assert.deepEqual(day, office.getSwedishMonth(2026, 12)[24]);
    assert.deepEqual(day, office.getSwedishCalendar(2026)[358]);
    assert.deepEqual(day, office.getSwedishWeek(52, 2026)[4]);
    assert.deepEqual(day, office.getSwedishDayInfoByIsoWeek(52, 5, 2026));
    const until = new Date('2026-12-27T02:00:00Z');
    assert.deepEqual(
        office.getHolidaysBetween(instant, until).map((d) => d.name),
        ['Navidad']
    );
    assert.equal(calendar.getSwedishDayInfo(instant).date, '2026-12-26');
    assert.equal(instant.toISOString(), '2026-12-26T02:00:00.000Z');
});

test('ISO weeks agree with single-day queries at leap days and clipped year boundaries', () => {
    const options = { locale: 'fr-CA' };
    for (const [week, year, first, length] of [
        [52, 1582, '1583-01-01', 2],
        [9, 2000, '2000-02-28', 7],
        [53, 2020, '2020-12-28', 7],
        [1, 2026, '2025-12-29', 7],
        [52, 9999, '9999-12-27', 5]
    ]) {
        const days = calendar.getSwedishWeek(week, year, options);
        assert.equal(days.length, length);
        const date = new Date(first);
        for (const day of days) {
            assert.deepEqual(day, calendar.getSwedishDayInfo(date, options));
            date.setUTCDate(date.getUTCDate() + 1);
        }
    }
});

test('single-day and interval inputs still reject invalid external dates and ISO weeks', () => {
    const office = calendar.createSwedishCalendar({ timeZone: 'Europe/Stockholm' });
    const valid = '2026-01-01';
    for (const api of [calendar, office]) {
        for (const value of ['2026-02-29', '1582-12-31', new Date(NaN), 0, { getTime: () => 0 }]) {
            assert.throws(() => api.getSwedishDayInfo(value), TypeError);
            assert.throws(() => api.getHolidaysBetween(valid, value), TypeError);
            assert.throws(() => api.getHolidaysBetween(value, valid), TypeError);
        }
        assert.throws(() => api.getHolidaysBetween('2026-01-02', valid), TypeError);
        assert.throws(() => api.getSwedishWeek(53, 2021), TypeError);
        assert.throws(() => api.getSwedishDayInfoByIsoWeek(52, 6, 9999), TypeError);
        assert.throws(() => api.getSwedishMonth(2000, 13), TypeError);
    }
});
