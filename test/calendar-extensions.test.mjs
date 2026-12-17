import { test } from 'node:test';
import assert from 'node:assert/strict';
import c from 'swedish-holidays';
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

test('rejects short Date years before Date.UTC can remap them', () => {
    for (const y of ['0000', '0001', '0099', '1582']) {
        const d = new Date(y + '-12-25T00:00Z');
        assert.throws(() => c.getSwedishDayInfo(d), TypeError);
        assert.throws(() => c.isSwedishRedDay(d), TypeError);
    }
});
test('ISO week limits use the resulting calendar date', () => {
    for (const fn of [c.getDateFromIsoWeek, c.getIsoDateFromWeek, c.getSwedishDayInfoByIsoWeek]) {
        for (const args of [
            [52, 5, 1582],
            [52, 6, 9999],
            [52, 7, 9999],
            [1, 1, 10000]
        ]) {
            assert.throws(() => fn(...args), TypeError);
        }
    }
    assert.equal(c.getIsoDateFromWeek(52, 5, 9999), '9999-12-31');
    assert.equal(c.getIsoDateFromWeek(52, 6, 1582), '1583-01-01');
    assert.equal(c.getSwedishDayInfoByIsoWeek(52, 7, 1582).date, '1583-01-02');
});
test('round-trips an entire Gregorian cycle, including leap centuries', () => {
    const end = Date.UTC(2400, 0, 1);
    for (let t = Date.UTC(2000, 0, 1); t < end; t += 86400000) {
        const date = new Date(t);
        const { isoWeek, isoDayOfWeek, isoWeekYear } = c.getSwedishDayInfo(date);
        assert.equal(c.getDateFromIsoWeek(isoWeek, isoDayOfWeek, isoWeekYear).getTime(), t);
    }
});
test('Stockholm dates respect both DST transitions without changing UTC input semantics', () => {
    for (const [stamp, expected] of [
        ['2026-03-28T22:30Z', '2026-03-28'],
        ['2026-03-29T22:30Z', '2026-03-30'],
        ['2026-10-24T22:30Z', '2026-10-25'],
        ['2026-10-25T22:30Z', '2026-10-25'],
        ['2026-12-24T23:00Z', '2026-12-25']
    ]) {
        const instant = new Date(stamp);
        assert.equal(c.getStockholmDate(instant), expected);
        assert.equal(c.getSwedishDayInfo(instant).date, stamp.slice(0, 10));
    }
    assert.throws(() => c.getStockholmDate(new Date(NaN)), TypeError);
});
test('business day arithmetic skips eves, holidays and weekends', () => {
    const start = '2026-12-23',
        end = '2026-12-28';
    assert.equal(c.getNextBusinessDay(start), end);
    assert.equal(c.getPreviousBusinessDay(end), start);
    assert.equal(c.addBusinessDays(start, 2), '2026-12-29');
    assert.equal(c.addBusinessDays(end, -2), '2026-12-22');
    assert.equal(c.addBusinessDays('2026-12-25', 0), '2026-12-25');
    assert.equal(c.countBusinessDays(start, end), 1);
    assert.equal(c.countBusinessDays(end, start), -1);
    assert.equal(c.countBusinessDays(start, start), 0);
    assert.equal(c.getNextBusinessDay('2026-12-30'), '2027-01-04');
    assert.equal(c.isSwedishBusinessDay('2026-12-24'), false);
    assert.equal(c.getNextHoliday('2026-12-26'), '2027-01-01');
    assert.equal(c.getNextHoliday('2026-12-23'), '2026-12-25');
});
test('bridge days and business day rules respect local exceptions', () => {
    const options = { daysOff: ['2026-05-15'], workingDays: ['2026-05-16'] };
    assert.ok(c.getSwedishBridgeDays(2026).includes('2026-05-15'));
    assert.ok(!c.getSwedishBridgeDays(2026, options).includes('2026-05-15'));
    assert.equal(c.getNextBusinessDay('2026-05-13', options), '2026-05-16');
    assert.equal(c.countBusinessDays('2026-05-14', '2026-05-16', options), 0);
    assert.equal(c.isSwedishBusinessDay('2026-05-16', options), true);
    assert.equal(c.isSwedishWorkFreeDay('2026-05-16'), true);
});
test('invalid overrides, offsets and searches beyond the range fail', () => {
    for (const options of [
        null,
        { daysOff: 42 },
        { holiday: true },
        { daysOff: ['2026-01-01'], workingDays: ['2026-01-01'] }
    ]) {
        assert.throws(() => c.isSwedishBusinessDay('2026-01-01', options), TypeError);
    }
    for (const n of [0.1, NaN, Infinity, Number.MAX_SAFE_INTEGER]) {
        assert.throws(() => c.addBusinessDays('2026-01-01', n), TypeError);
    }
    assert.throws(() => c.getNextHoliday('9999-12-26'), TypeError);
    assert.throws(() => c.getNextBusinessDay('9999-12-31'), TypeError);
    assert.throws(() => c.getPreviousBusinessDay('1583-01-01'), TypeError);
});
test('year lists agree with day flags and preserve named holiday collisions after cache eviction', () => {
    const first = c.getSwedishPublicHolidays(2008);
    assert.equal(first.filter((d) => d.date === '2008-05-01').length, 2);
    for (let y = 2009; y < 2050; y++) {
        c.getSwedishNamedDays(y);
    }
    assert.deepEqual(c.getSwedishPublicHolidays(2008), first);
    for (const [year, length] of [
        [2000, 366],
        [2100, 365],
        [9999, 365]
    ]) {
        const days = c.getSwedishCalendar(year);
        assert.equal(days.length, length);
        assert.deepEqual(
            days.filter((d) => d.isEve).map((d) => d.date),
            c.getSwedishHolidayEves(year).map((d) => d.date)
        );
        assert.deepEqual(
            days.filter((d) => d.isWorkFreeDay).map((d) => d.date),
            c.getSwedishWorkFreeDays(year)
        );
        assert.deepEqual(
            days.filter((d) => d.isRedDay).map((d) => d.date),
            c.getSwedishRedDays(year)
        );
    }
});
test('ESM generation and checking accept CRLF checkouts', () => {
    const dir = mkdtempSync(join(tmpdir(), 'calendar-crlf-'));
    try {
        for (const name of ['src', 'scripts']) {
            mkdirSync(join(dir, name));
        }
        for (const path of [
            'scripts/build-esm.mjs',
            'src/swedish-calendar.js',
            'src/swedish-calendar.mjs'
        ]) {
            writeFileSync(
                join(dir, path),
                readFileSync(new URL('../' + path, import.meta.url), 'utf8').replace(
                    /\r?\n/g,
                    '\r\n'
                )
            );
        }
        for (const args of [['--check'], [], ['--check']]) {
            execFileSync(process.execPath, ['scripts/build-esm.mjs', ...args], { cwd: dir });
        }
    } finally {
        rmSync(dir, { recursive: true, force: true });
    }
});
