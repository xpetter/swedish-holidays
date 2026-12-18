import { test } from 'node:test';
import assert from 'node:assert/strict';
import c from 'swedish-calendar';

test('calendar settings ignore prototypes and metadata without reading getters', () => {
    const inherited = Object.create({
        workingDays: ['2026-12-25'],
        get timeZone() {
            throw Error('Inherited getter ran');
        }
    });
    assert.equal(c.isSwedishBusinessDay('2026-12-25', inherited), false);
    const form = {
        daysOff: ['2026-03-03'],
        name: 'Stockholm',
        get [Symbol.toStringTag]() {
            throw Error('Tag getter ran');
        },
        get other() {
            throw Error('Metadata getter ran');
        }
    };
    assert.equal(c.isSwedishBusinessDay('2026-03-03', form), false);
    const tagged = { [Symbol.toStringTag]: 'Schedule', workingDays: ['2026-12-25'] };
    assert.equal(c.isSwedishBusinessDay('2026-12-25', tagged), true);
    const settings = Object.create(null);
    settings.workingDays = ['2026-12-25'];
    assert.equal(c.isSwedishBusinessDay('2026-12-25', settings), true);
    assert.throws(() => c.createSwedishCalendar({ weekends: [6, 7] }), /Unknown calendar options/);
    assert.throws(() => c.createSwedishCalendar({ [Symbol('typo')]: 1 }), TypeError);
    assert.throws(() => c.createSwedishCalendar({ daysOff: '2026-03-03' }), /daysOff/);
    assert.throws(() => c.createSwedishCalendar({ timeZone: 'Invalid/Zone' }), /Invalid\/Zone/);
    assert.throws(
        () => c.createSwedishCalendar({ daysOff: ['2026-01-02'], workingDays: ['2026-01-02'] }),
        /2026-01-02/
    );
});

test('time zone rules are reused and evicted without sharing schedule overrides', () => {
    const original = Intl.DateTimeFormat;
    let created = 0,
        probes = 0;
    Intl.DateTimeFormat = new Proxy(original, {
        construct(target, args) {
            created++;
            const formatter = new target(...args);
            const format = formatter.formatToParts.bind(formatter);
            formatter.formatToParts = (time) => {
                probes++;
                return format(time);
            };
            return formatter;
        }
    });
    try {
        const timeZone = 'Europe/Stockholm';
        const holiday = '2026-12-25';
        const instant = new Date('2026-12-24T23:00Z');
        assert.equal(c.isSwedishBusinessDay(holiday, { timeZone }), false);
        const initial = probes;
        assert.equal(c.isSwedishBusinessDay(holiday, { timeZone, workingDays: [holiday] }), true);
        assert.equal(c.isSwedishBusinessDay(holiday, { timeZone }), false);
        assert.equal(probes, initial);
        assert.equal(c.getStockholmDate(instant), holiday);
        assert.equal(probes, initial + 1);
        assert.equal(created, 1);
        for (const zone of Intl.supportedValuesOf('timeZone').slice(0, 40)) {
            c.createSwedishCalendar({ timeZone: zone });
        }
        const before = created;
        assert.equal(c.getStockholmDate(instant), holiday);
        assert.equal(created, before + 1);
    } finally {
        Intl.DateTimeFormat = original;
    }
});

test('missing local dates are excluded from shifts, totals, lists and overrides', () => {
    for (const timeZone of ['Pacific/Apia', 'Pacific/Fakaofo']) {
        const cal = c.createSwedishCalendar({ timeZone });
        const before = '2011-12-29',
            missing = '2011-12-30',
            after = '2012-01-02';
        assert.equal(cal.isSwedishBusinessDay(missing), false);
        assert.equal(cal.getNextBusinessDay(before), after);
        assert.equal(cal.getPreviousBusinessDay(after), before);
        assert.equal(cal.getLastBusinessDayOfMonth(2011, 12), before);
        assert.equal(cal.countBusinessDays(before, after), 1);
        assert.equal(cal.countBusinessDays(after, before), -1);
        assert.deepEqual(cal.getBusinessDays(before, after), [before]);
        assert.equal(cal.getBusinessDaysInMonth(2011, 12), c.getBusinessDaysInMonth(2011, 12) - 1);
        assert.throws(() => cal.addBusinessDays(missing, 0), /does not exist/);
        assert.throws(
            () => c.createSwedishCalendar({ timeZone, workingDays: [missing] }),
            /does not exist/
        );
        assert.equal(cal.getNextBusinessDay(new Date('2011-12-30T09:59:59Z')), after);
    }
    const pacific = c.createSwedishCalendar({ timeZone: 'Pacific/Kwajalein', weekendDays: [] });
    assert.equal(pacific.getNextBusinessDay('1993-08-20'), '1993-08-22');
    assert.equal(pacific.isSwedishBridgeDay('1993-08-20'), false);
    const bridge = c.createSwedishCalendar({
        timeZone: 'Pacific/Apia',
        daysOff: ['2011-12-28'],
        workingDays: ['2011-12-31']
    });
    assert.equal(bridge.isSwedishBridgeDay('2011-12-29'), false);
    assert.equal(
        c.getNextBusinessDay('2011-12-29', { timeZone: 'Europe/Stockholm' }),
        '2011-12-30'
    );
});
test('local dates use the configured zone for instants, including non-hour offsets', () => {
    const instant = new Date('2026-01-01T18:20:00Z');
    for (const [timeZone, expected] of [
        ['Asia/Kathmandu', '2026-01-02'],
        ['Asia/Kolkata', '2026-01-01'],
        ['America/New_York', '2026-01-01'],
        ['Pacific/Kiritimati', '2026-01-02']
    ]) {
        assert.equal(c.addBusinessDays(instant, 0, { timeZone }), expected);
    }
    const ny = c.createSwedishCalendar({ timeZone: 'America/New_York' });
    for (const stamp of ['2026-11-01T05:30Z', '2026-11-01T06:30Z']) {
        assert.equal(ny.addBusinessDays(new Date(stamp), 0), '2026-11-01');
    }
});

test('seeded work schedules agree with a day-by-day reference across New Year', () => {
    let seed = 121;
    const draw = (limit) => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return Math.floor((seed / 4294967296) * limit);
    };
    const eves = new Set(['Julafton', 'Påskafton', 'Midsommarafton', 'Nyårsafton']);
    for (let trial = 0; trial < 32; trial++) {
        const year = 1990 + draw(80);
        const days = [...c.getSwedishCalendar(year), ...c.getSwedishCalendar(year + 1)];
        const weekendDays = [1, 2, 3, 4, 5, 6, 7].filter(() => draw(3) === 0);
        if (weekendDays.length === 7) {
            weekendDays.pop();
        }
        const daysOff = [],
            workingDays = [];
        const reference = [];
        for (const d of days) {
            const choice = draw(25);
            if (choice === 0) {
                daysOff.push(d.date);
            } else if (choice === 1) {
                workingDays.push(d.date);
                reference.push(d.date);
            } else if (
                !weekendDays.includes(d.isoDayOfWeek) &&
                !d.isPublicHoliday &&
                !d.holidayNames.some((name) => eves.has(name))
            ) {
                reference.push(d.date);
            }
        }
        const cal = c.createSwedishCalendar({ daysOff, workingDays, weekendDays });
        const end = year + 2 + '-01-01';
        assert.deepEqual(cal.getBusinessDays(days[0].date, end), reference);
        assert.equal(cal.countBusinessDays(days[0].date, end), reference.length);
        for (let i = 0; i < 30; i++) {
            const a = draw(reference.length),
                b = draw(reference.length);
            assert.equal(cal.addBusinessDays(reference[a], b - a), reference[b]);
            assert.equal(cal.countBusinessDays(reference[a], reference[b]), b - a);
        }
    }
});
