import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    getAllSaintsDay,
    getDaysUntilNextHoliday,
    getEasterSunday,
    getMidsummerDay,
    getNextHoliday,
    getPreviousHoliday,
    getSwedishNamedDays,
    getSwedishPublicHolidays,
    isSwedishRedDay
} from 'swedish-calendar';

test('holiday searches skip today even when multiple names share the date', () => {
    assert.equal(getNextHoliday('2008-04-30'), '2008-05-01');
    assert.equal(getPreviousHoliday('2008-05-02'), '2008-05-01');
    assert.equal(getNextHoliday('2008-05-01'), '2008-05-11');
    assert.equal(getPreviousHoliday('2008-05-01'), '2008-03-24');
    assert.equal(getDaysUntilNextHoliday('2008-05-01'), 10);
    assert.equal(getNextHoliday('2022-06-05'), '2022-06-06');
    assert.equal(getNextHoliday('2022-06-06'), '2022-06-25');
    assert.equal(getSwedishPublicHolidays(2008).filter((d) => d.date === '2008-05-01').length, 2);
});

test('holiday searches exclude ordinary Sundays, eves and observances', () => {
    assert.equal(getNextHoliday('2026-05-24'), '2026-06-06');
    assert.equal(getPreviousHoliday('2026-06-20'), '2026-06-06');
    assert.equal(getNextHoliday('2026-06-20'), '2026-10-31');
    assert.equal(getDaysUntilNextHoliday('2026-06-20'), 133);
});

test('holiday searches use UTC dates and handle year boundaries and leap days', () => {
    assert.equal(getDaysUntilNextHoliday(new Date('2024-02-29T23:59:59Z')), 29);
    assert.equal(getNextHoliday('2026-12-31'), '2027-01-01');
    assert.equal(getDaysUntilNextHoliday('2026-12-31'), 1);
    assert.equal(getPreviousHoliday('2027-01-01'), '2026-12-26');
    assert.equal(getPreviousHoliday('1583-01-02'), '1583-01-01');
    assert.throws(() => getPreviousHoliday('1583-01-01'), TypeError);
    assert.equal(getNextHoliday('9999-12-25'), '9999-12-26');
    assert.throws(() => getNextHoliday('9999-12-26'), TypeError);
    assert.throws(() => getDaysUntilNextHoliday('9999-12-31'), TypeError);
});

test('years sharing Easter keep their own weekdays, dates and translations', () => {
    // Easter was March 31 in both years, but only 2024 had a February 29.
    const days = getSwedishNamedDays(2002, { locale: 'en' });
    const easter = days.find((day) => day.key === 'easter_sunday');
    assert.equal(easter.date, '2002-03-31');
    easter.date = '2002-01-01';
    easter.nameSv = 'modified';
    const current = getSwedishNamedDays(2024);
    assert.ok(current.every((day) => day.date.startsWith('2024-')));
    assert.deepEqual(
        current.find((day) => day.key === 'easter_sunday'),
        {
            key: 'easter_sunday',
            nameSv: 'Påskdagen',
            date: '2024-03-31',
            kind: 'public_holiday'
        }
    );
    assert.equal(isSwedishRedDay('2002-01-13'), true);
    assert.equal(isSwedishRedDay('2024-01-13'), false);
    assert.equal(isSwedishRedDay('2024-02-29'), false);
    assert.equal(getNextHoliday('2002-03-31'), '2002-04-01');
    assert.equal(getPreviousHoliday('2024-04-01'), '2024-03-31');
});

test('named dates match independent year-specific calculations across the supported range', () => {
    const easters = new Set();
    for (let year = 1583; year <= 9999; year++) {
        const days = getSwedishNamedDays(year);
        const dateOf = (key) => days.find((day) => day.key === key).date;
        const easter = getEasterSunday(year);
        easters.add(easter.slice(4));
        assert.equal(dateOf('easter_sunday'), easter);
        assert.equal(dateOf('midsummer_day'), getMidsummerDay(year));
        assert.equal(dateOf('all_saints_day'), getAllSaintsDay(year));
    }
    assert.equal(easters.size, 35);
});
