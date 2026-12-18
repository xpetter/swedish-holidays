import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSwedishCalendar, getSwedishDayInfo } from 'swedish-calendar';
import { loadSwedishCalendar } from 'swedish-calendar/extras';

const date = '2026-01-09';
const settings = {
    locale: 'sv',
    timeZone: 'Europe/Stockholm',
    daysOff: [date],
    workingDays: ['2026-01-10']
};
const club = {
    annual: { '01-09': 'Y' },
    dates: { '2025-12-29': 'December', [date]: 'Z' },
    since: { 2027: { '01-09': null } },
    years: { 2026: 'Q' }
};

function load() {
    return loadSwedishCalendar({ ...settings, plugins: ['namedays', { club }] });
}

test('all five day queries attach the same extras after time zone and locale selection', async () => {
    const calendar = await load();
    const instant = new Date('2026-01-08T23:00:00Z');
    const options = { locale: 'en-GB' };
    const expected = getSwedishDayInfo(date, options);
    const days = [
        calendar.getSwedishDayInfo(instant, options),
        calendar.getSwedishDayInfoByIsoWeek(2, 5, 2026, options),
        calendar.getSwedishWeek(2, 2026, options)[4],
        calendar.getSwedishMonth(2026, 1, options)[8],
        calendar.getSwedishCalendar(2026, options)[8]
    ];
    for (const { extra, ...day } of days) {
        assert.deepEqual(day, expected);
        assert.deepEqual({ ...extra }, { namedays: ['Gunnar', 'Gunder'], club: 'Z' });
        assert.ok(Object.isFrozen(extra.namedays));
    }
    assert.throws(() => days[0].extra.namedays.push('Other'), TypeError);
    assert.equal(calendar.getSwedishDayInfo(date).locale, 'sv');
    assert.equal(calendar.getSwedishDayInfo('2026-01-08').extra.club, undefined);
});

test('calendar years determine extras across ISO week boundaries and array callbacks', async () => {
    const calendar = await load();
    const monday = calendar.getSwedishWeek(1, 2026)[0];
    assert.equal(monday.date, '2025-12-29');
    assert.equal(monday.extra.club, 'December');
    assert.deepEqual(calendar.getSwedishDayInfoByIsoWeek(1, 1, 2026), monday);
    const days = Array.from(['2025-01-09', date, '2027-01-09'], calendar.getSwedishDayInfo);
    assert.deepEqual(
        days.map((day) => day.extra.club),
        ['Y', 'Z', undefined]
    );
    const calendars = [2025, 2026].map(calendar.getSwedishCalendar);
    assert.deepEqual(
        calendars.map((year) => year[8]),
        days.slice(0, 2)
    );
    assert.deepEqual({ ...calendar.getYearExtras(2026) }, { club: 'Q' });
    assert.deepEqual({ ...calendar.getYearExtras(2027) }, {});
});

test('extras stay local to one calendar and preserve schedules and holiday lists', async () => {
    const calendar = await load();
    const core = createSwedishCalendar(settings);
    const other = await loadSwedishCalendar({
        plugins: { club: { annual: { '01-09': 'Other' } } }
    });
    assert.deepEqual({ ...other.getSwedishDayInfo(date).extra }, { club: 'Other' });
    assert.equal(calendar.getSwedishDayInfo(date).extra.club, 'Z');
    assert.equal('extra' in getSwedishDayInfo(date), false);
    assert.equal('extra' in core.getSwedishDayInfo(date), false);
    assert.equal(core.isSwedishBusinessDay(date), false);
    assert.equal(calendar.isSwedishBusinessDay(date), false);
    assert.equal(calendar.getNextBusinessDay('2026-01-08'), '2026-01-10');
    assert.deepEqual(calendar.getSwedishNamedDays(2026), core.getSwedishNamedDays(2026));
    assert.deepEqual(calendar.getSwedishBridgeDays(2026), core.getSwedishBridgeDays(2026));
});
