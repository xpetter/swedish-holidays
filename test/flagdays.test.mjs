import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSwedishCalendar } from 'swedish-calendar';
import { loadSwedishCalendar } from 'swedish-calendar/extras';

const calendar = await loadSwedishCalendar({ plugins: 'flagdays' });
const reasons = (date) => calendar.getSwedishDayInfo(date).extra.flagdays;
const parliament = 'Val till riksdagen';
const national = 'Sveriges nationaldag och svenska flaggans dag';

test('SFS 1982:270 covers the full set of general flag days in 2026', () => {
    const actual = calendar
        .getSwedishCalendar(2026)
        .filter((d) => d.extra.flagdays)
        .map((d) => [d.date, ...d.extra.flagdays]);
    assert.deepEqual(actual, [
        ['2026-01-01', 'Nyårsdagen'],
        ['2026-01-28', 'Kung Carl XVI Gustafs namnsdag'],
        ['2026-03-12', 'Kronprinsessan Victorias namnsdag'],
        ['2026-04-05', 'Påskdagen'],
        ['2026-04-30', 'Kung Carl XVI Gustafs födelsedag'],
        ['2026-05-01', 'Första maj'],
        ['2026-05-24', 'Pingstdagen'],
        ['2026-05-29', 'Veterandagen'],
        ['2026-06-06', national],
        ['2026-06-20', 'Midsommardagen'],
        ['2026-07-14', 'Kronprinsessan Victorias födelsedag'],
        ['2026-08-08', 'Drottning Silvias namnsdag'],
        ['2026-09-13', parliament],
        ['2026-10-24', 'FN-dagen'],
        ['2026-11-06', 'Gustav Adolfsdagen'],
        ['2026-12-10', 'Nobeldagen'],
        ['2026-12-23', 'Drottning Silvias födelsedag'],
        ['2026-12-25', 'Juldagen']
    ]);
});

test('movable dates preserve collisions across language and ISO week queries', async () => {
    const c = await loadSwedishCalendar({ plugins: 'flagdays', locale: 'de' });
    assert.deepEqual(c.getSwedishDayInfo('2039-05-29').extra.flagdays, [
        'Veterandagen',
        'Pingstdagen'
    ]);
    const day = c.getSwedishDayInfo('2049-06-06', { locale: 'en' });
    assert.deepEqual(day.extra.flagdays, [national, 'Pingstdagen']);
    assert.throws(() => day.extra.flagdays.push('X'), TypeError);
    assert.deepEqual(
        c.getSwedishDayInfoByIsoWeek(day.isoWeek, day.isoDayOfWeek, day.isoWeekYear).extra,
        day.extra
    );
    assert.deepEqual(c.getSwedishWeek(day.isoWeek, day.isoWeekYear)[6].extra, day.extra);
    assert.deepEqual(c.getSwedishMonth(2025, 6)[20].extra.flagdays, ['Midsommardagen']);
    assert.deepEqual(c.getSwedishDayInfo('2025-04-20').extra.flagdays, ['Påskdagen']);
    assert.equal(reasons('2025-06-20'), undefined);
    assert.deepEqual(reasons('2008-05-01'), ['Första maj']);
});

test('elections use the applicable Sunday and confirmed EU election dates', () => {
    for (const date of [
        '1982-09-19',
        '1985-09-15',
        '1994-09-18',
        '1998-09-20',
        '2010-09-19',
        '2014-09-14',
        '2018-09-09',
        '2022-09-11',
        '2026-09-13',
        '2030-09-08'
    ]) {
        assert.deepEqual(reasons(date), [parliament], date);
    }
    for (const date of [
        '1997-09-21',
        '2010-09-12',
        '2014-09-21',
        '2019-05-26',
        '2025-09-14',
        '2026-09-20',
        '2029-06-10'
    ]) {
        assert.equal(reasons(date), undefined, date);
    }
    assert.deepEqual(reasons('2024-06-09'), ['Sveriges val till Europaparlamentet']);
});

test('veterans day and anniversary amendments apply only in the specified years', () => {
    assert.equal(reasons('1981-12-25'), undefined);
    assert.equal(reasons('2017-05-29'), undefined);
    assert.deepEqual(reasons('2018-05-29'), ['Veterandagen']);
    assert.deepEqual(reasons('2018-12-17'), ['Minnesdag för demokratins genombrott']);
    assert.equal(reasons('2019-12-17'), undefined);
    assert.deepEqual(reasons('2023-09-15'), ['Minnesdag för Kung Carl XVI Gustafs trontillträde']);
    assert.equal(reasons('2024-09-15'), undefined);
});

test('flagging respects local dates and other plugins without changing holiday or work rules', async () => {
    const options = { timeZone: 'Europe/Stockholm' };
    const c = await loadSwedishCalendar({
        ...options,
        plugins: ['namedays', 'flagdays', { club: { annual: { '01-28': 'Dinner' } } }]
    });
    const instant = new Date('2026-01-27T23:15:00Z');
    const { extra, ...ordinary } = c.getSwedishDayInfo(instant);
    assert.deepEqual(extra, {
        namedays: ['Karl', 'Karla'],
        flagdays: ['Kung Carl XVI Gustafs namnsdag'],
        club: 'Dinner'
    });
    assert.ok(Object.isFrozen(extra));
    assert.deepEqual(ordinary, createSwedishCalendar(options).getSwedishDayInfo(instant));
    assert.equal(c.isSwedishBusinessDay(instant), true);
    assert.equal(calendar.getSwedishDayInfo(instant).extra.flagdays, undefined);
    assert.equal(calendar.getSwedishDayInfo('2026-01-28').extra.namedays, undefined);
    await assert.rejects(loadSwedishCalendar({ plugins: { flagdays: { annual: {} } } }), TypeError);
});
