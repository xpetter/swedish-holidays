import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import c from 'swedish-calendar';
import { createRequire } from 'node:module';
const common = createRequire(import.meta.url)('swedish-calendar');

for (const [format, api] of [
    ['CommonJS', common],
    ['ESM', c]
]) {
    for (const name of [
        'isSwedishBusinessDay',
        'getNextBusinessDay',
        'getPreviousBusinessDay',
        'getSwedishBridgeDays',
        'isSwedishBridgeDay'
    ]) {
        test(format + ' ' + name + ' distinguishes callback indices from schedules', () => {
            const query = api[name];
            const inputs =
                name === 'getSwedishBridgeDays'
                    ? [2026, 2027]
                    : ['2026-05-14', '2026-05-15', '2026-05-16', '2026-05-18'];
            const expected = inputs.map((value) => query(value));
            const options = { daysOff: ['2026-05-15'] };
            const scheduled = inputs.map((value) => query(value, options));
            assert.notDeepEqual(scheduled, expected);
            assert.deepEqual(scheduled, inputs.map(api.createSwedishCalendar(options)[name]));
            for (const invalid of [-1, 0.5, Number.MAX_SAFE_INTEGER + 1, { weekends: [6, 7] }]) {
                assert.throws(() => query(inputs[0], invalid), TypeError);
            }
            assert.deepEqual(Array.from(new Set(inputs), query), expected);
            assert.deepEqual(inputs.map(query), expected);
            assert.deepEqual(
                inputs.filter(query),
                inputs.filter((_, i) => expected[i])
            );
        });
    }

    test(format + ' handles foreign dates and rejects invalid settings', () => {
        const foreign = runInNewContext("new Date('2026-12-24T23:00Z')");
        assert.equal(api.getStockholmDate(foreign), '2026-12-25');
        assert.equal(api.getSwedishDayInfo(foreign).date, '2026-12-24');
        for (const options of [
            null,
            [],
            new Date(),
            new Map(),
            new Set(),
            { bad: true },
            { daysOff: 42 },
            { timeZone: null },
            { timeZone: 'No/Such' },
            { weekendDays: [0] },
            { weekendDays: [1, 2, 3, 4, 5, 6, 7] },
            { workingDays: [foreign], daysOff: ['2026-12-24'] }
        ]) {
            assert.throws(() => api.createSwedishCalendar(options), TypeError);
        }
        assert.throws(() => api.getStockholmDate(new Date('0001-01-01')), TypeError);
        assert.throws(() => api.getSwedishDayInfo({ [Symbol.toStringTag]: 'Date' }), TypeError);
        assert.throws(() => api.getBusinessDays('2026-01-02', '2026-01-01'), TypeError);
        assert.throws(() => api.getSwedishMonth(2026, 13), TypeError);
        assert.throws(() => api.addBusinessDays('2026-01-01', 1.5), TypeError);
    });
    test(format + ' calendar snapshots exceptions, weekend and time zone', () => {
        const options = {
            weekendDays: [5, 6],
            timeZone: 'Europe/Stockholm',
            daysOff: ['2026-01-05'],
            workingDays: ['2026-01-02']
        };
        const cal = api.createSwedishCalendar(options);
        options.daysOff.length = 0;
        options.weekendDays.length = 0;
        assert.equal(cal.isSwedishBusinessDay('2026-01-02'), true);
        assert.equal(cal.isSwedishBusinessDay('2026-01-04'), true);
        assert.equal(cal.isSwedishBusinessDay('2026-01-05'), false);
        assert.equal(cal.isSwedishBusinessDay('2026-01-09'), false);
        assert.equal(cal.isSwedishBusinessDay(new Date('2026-01-04T23:01Z')), false);
        assert.equal(cal.getNextBusinessDay('2026-01-04'), '2026-01-07');
        assert.equal(cal.getPreviousBusinessDay('2026-01-07'), '2026-01-04');
        assert.equal(cal.isSwedishBridgeDay('2026-01-04'), true);
        assert.ok(cal.getSwedishBridgeDays(2026).includes('2026-01-04'));
        assert.deepEqual(cal.getBusinessDays('2026-01-01', '2026-01-07'), [
            '2026-01-02',
            '2026-01-04'
        ]);
        assert.equal(cal.countBusinessDays('2026-01-07', '2026-01-01'), -2);
        assert.equal(api.isSwedishBusinessDay('2026-01-04'), false);
    });
    test(format + ' long shifts and half-open counts match individual working dates', () => {
        const cal = api.createSwedishCalendar({
            workingDays: ['2024-12-25'],
            daysOff: ['2023-01-03']
        });
        const dates = cal.getBusinessDays('2019-01-01', '2030-01-01');
        assert.equal(cal.countBusinessDays('2019-01-01', '2030-01-01'), dates.length);
        assert.equal(cal.addBusinessDays('2018-12-31', dates.length), dates.at(-1));
        assert.equal(cal.addBusinessDays('2030-01-01', -dates.length), dates[0]);
        assert.equal(cal.countBusinessDays('2026-01-04', '2026-01-03'), 0);
        assert.equal(cal.getLastBusinessDayOfMonth(9999, 12), '9999-12-30');
        const closed = api.createSwedishCalendar({
            daysOff: api.getSwedishMonth(2024, 2).map((d) => d.date)
        });
        assert.equal(closed.getBusinessDaysInMonth(2024, 2), 0);
        assert.equal(closed.getLastBusinessDayOfMonth(2024, 2), null);
    });
}

test('calendar, week and month methods cover leap days and clipped boundary weeks', () => {
    assert.equal(c.getSwedishMonth(2024, 2).at(-1).date, '2024-02-29');
    assert.equal(c.getSwedishWeek(1, 2026)[0].date, '2025-12-29');
    assert.equal(c.getSwedishWeek(52, 1582).length, 2);
    assert.equal(c.getSwedishWeek(52, 9999).length, 5);
    assert.throws(() => c.getSwedishWeek(51, 1582), TypeError);
    assert.equal(c.getLastBusinessDayOfMonth(2026, 5), '2026-05-29');
    assert.equal(c.getBusinessDaysInMonth(2026, 5), 19);
    assert.equal(c.isSwedishBridgeDay('2026-05-15'), true);
    assert.deepEqual(c.getBusinessDays('2026-05-14', '2026-05-18'), ['2026-05-15']);
});

test('named holidays retain collisions and strict search direction', () => {
    assert.equal(c.getPreviousHoliday('2026-01-01'), '2025-12-26');
    assert.equal(c.getDaysUntilNextHoliday('2026-12-26'), 6);
    assert.equal(c.getHolidaysBetween('2008-05-01', '2008-05-02').length, 2);
    assert.deepEqual(c.getHolidaysBetween('2026-01-01', '2026-01-01'), []);
    assert.throws(() => c.getPreviousHoliday('1583-01-01'), TypeError);
    assert.throws(() => c.getDaysUntilNextHoliday('9999-12-26'), TypeError);
    assert.equal(c.getEasterSunday(2026), '2026-04-05');
    assert.equal(c.getMidsummerDay(2026), '2026-06-20');
    assert.equal(c.getAllSaintsDay(2026), '2026-10-31');
});

test('counting includes the earlier boundary, shifting excludes the starting date', () => {
    const saturday = '2026-01-03';
    const monday = c.addBusinessDays(saturday, 1);
    assert.equal(monday, '2026-01-05');
    assert.equal(c.countBusinessDays(saturday, monday), 0);
    assert.equal(c.countBusinessDays(saturday, '2026-01-06'), 1);
    assert.deepEqual(c.getBusinessDays(saturday, monday), []);
});
