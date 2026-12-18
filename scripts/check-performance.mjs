import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import {
    createSwedishCalendar,
    getNextHoliday,
    isSwedishPublicHoliday,
    isSwedishRedDay
} from 'swedish-calendar';

// A relative budget avoids relying on the clock speed of the runner.
const calendar = createSwedishCalendar();
const range = ['2000-01-01', '2020-01-01'];
function measure(operation, expected) {
    const samples = [];
    for (let i = 0; i < 5; i++) {
        const start = performance.now();
        const result = operation();
        samples.push(performance.now() - start);
        assert.deepEqual(result, expected);
    }
    return samples.sort((a, b) => a - b)[2];
}
const expected = calendar.getBusinessDays(...range).length;
const list = measure(() => calendar.getBusinessDays(...range).length, expected);
const count = measure(() => calendar.countBusinessDays(...range), expected);
console.log('Median milliseconds for 20 years', { list, count });
assert.ok(count < list / 2, 'Counting should take less than half the time of enumerating dates');

function scanNextHoliday(iso) {
    const date = new Date(iso);
    do {
        date.setUTCDate(date.getUTCDate() + 1);
    } while (!isSwedishPublicHoliday(date));
    return date.toISOString().slice(0, 10);
}

const dates = calendar.getSwedishCalendar(2026).map((day) => day.date);
const holidays = dates.map(scanNextHoliday);
const scan = measure(() => dates.map(scanNextHoliday), holidays);
const search = measure(() => dates.map(getNextHoliday), holidays);
console.log('Median milliseconds for 365 next-holiday queries', { scan, search });
assert.ok(search < scan / 2, 'Holiday search should take less than half the time of scanning days');

// The same 10,000 dates, grouped by year or cycling through more years than the cache holds.
const byYear = Array.from({ length: 100 }, (_, index) => {
    const year = 2000 + index;
    const publicDays = new Set(calendar.getSwedishPublicHolidays(year).map((day) => day.date));
    return Array.from({ length: 100 }, (_day, sample) => {
        const date = new Date(Date.UTC(year, 0, 1 + Math.floor((sample * 365) / 100)));
        const iso = date.toISOString().slice(0, 10);
        return { iso, red: date.getUTCDay() === 0 || publicDays.has(iso) };
    });
});
function measureRedDays(queries) {
    const inputs = queries.map((query) => query.iso);
    return measure(
        () => inputs.map(isSwedishRedDay),
        queries.map((query) => query.red)
    );
}
const grouped = measureRedDays(byYear.flat());
const scattered = measureRedDays(byYear[0].flatMap((_, i) => byYear.map((year) => year[i])));
console.log('Median milliseconds for 10,000 red-day queries', { grouped, scattered });
assert.ok(scattered < grouped * 6, 'Scattered queries should not rebuild a calendar per date');

// Compare short, localized queries with one independently filtered public list per year.
const localized = createSwedishCalendar({ locale: 'en-GB' });
const weeks = byYear.flatMap((queries, i) => {
    const year = 2000 + i;
    const annual = localized.getSwedishPublicHolidays(year);
    return queries.flatMap(({ iso }) => {
        const end = new Date(Date.parse(iso) + 7 * 86400000).toISOString().slice(0, 10);
        if (!end.startsWith(String(year))) {
            return [];
        }
        const entries = annual.filter((day) => day.date >= iso && day.date < end);
        return [{ iso, end, entries }];
    });
});
const weekly = measure(
    () => weeks.map(({ iso, end }) => localized.getHolidaysBetween(iso, end)),
    weeks.map(({ entries }) => entries)
);
console.log('Median milliseconds for', weeks.length, 'weekly holiday queries', weekly);

// Compare the same range after the selected plugins have loaded.
const { loadSwedishCalendar } = await import('swedish-calendar/extras');
const plugins = ['namedays', 'flagdays'];
const startLoad = performance.now();
const withBoth = await loadSwedishCalendar({ plugins });
const firstLoad = performance.now() - startLoad;
const repeated = [];
for (let sample = 0; sample < 5; sample++) {
    const start = performance.now();
    for (let i = 0; i < 1000; i++) {
        await loadSwedishCalendar({ plugins });
    }
    repeated.push(performance.now() - start);
}
console.log('Both plugins after importing extras', {
    firstLoadMs: firstLoad,
    medianMsPer1000Loads: repeated.sort((a, b) => a - b)[2]
});
const withNames = await loadSwedishCalendar({ plugins: 'namedays' });

function annualQueries(instance) {
    let countDays = 0;
    for (let year = 2020; year < 2050; year++) {
        countDays += instance.getSwedishCalendar(year).length;
    }
    return countDays;
}
const expectedDays = annualQueries(calendar);
assert.equal(annualQueries(withNames), expectedDays);
assert.equal(annualQueries(withBoth), expectedDays);
const plain = measure(() => annualQueries(calendar), expectedDays);
const namedays = measure(() => annualQueries(withNames), expectedDays);
const both = measure(() => annualQueries(withBoth), expectedDays);
console.log('Median milliseconds for 30 annual calendars', { plain, namedays, both });
assert.ok(namedays < plain * 2, 'Name days should not double calendar generation time');
assert.ok(both < plain * 2, 'Built-in plugins should not double calendar generation time');
