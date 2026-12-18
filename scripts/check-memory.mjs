import assert from 'node:assert/strict';
import { createSwedishCalendar } from 'swedish-calendar';

// Keep the calendar alive so an unbounded per-year cache is visible after GC.
const calendar = createSwedishCalendar({ timeZone: 'Pacific/Apia' });
calendar.countBusinessDays('2000-01-01', '2100-01-01');
globalThis.gc();
const before = process.memoryUsage().heapUsed;
const count = calendar.countBusinessDays('1583-01-01', '9999-12-31');
globalThis.gc();
const growth = process.memoryUsage().heapUsed - before;
assert.equal(calendar.isSwedishBusinessDay('2011-12-30'), false);
assert.ok(count > 2000000);
console.log('Retained heap growth in bytes', growth);
assert.ok(growth < 8 * 1024 * 1024, 'Calendar retained at least 8 MiB after a full-range count');

const { loadSwedishCalendar } = await import('swedish-calendar/extras');
const named = await loadSwedishCalendar({ plugins: 'namedays' });
const reference = named.getSwedishDayInfo('2026-01-09').extra;
for (let year = 1583; year <= 9999; year++) {
    assert.equal(named.getSwedishDayInfo(year + '-01-09').extra, reference);
}
const another = await loadSwedishCalendar({ plugins: 'namedays' });
assert.equal(another.getSwedishDayInfo('9999-01-09').extra, reference);

const flagged = await loadSwedishCalendar({ plugins: 'flagdays' });
const nationalDay = flagged.getSwedishDayInfo('2026-06-06').extra;
assert.equal(flagged.getSwedishDayInfo('2027-06-06').extra, nationalDay);
assert.notEqual(flagged.getSwedishDayInfo('2049-06-06').extra, nationalDay);
