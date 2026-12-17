import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { createSwedishCalendar } from 'swedish-holidays';

// A relative budget avoids relying on the clock speed of the runner.
const calendar = createSwedishCalendar();
const range = ['2000-01-01', '2020-01-01'];
const expected = calendar.getBusinessDays(...range).length;
function measure(operation) {
    const samples = [];
    for (let i = 0; i < 5; i++) {
        const start = performance.now();
        assert.equal(operation(), expected);
        samples.push(performance.now() - start);
    }
    return samples.sort((a, b) => a - b)[2];
}
const list = measure(() => calendar.getBusinessDays(...range).length);
const count = measure(() => calendar.countBusinessDays(...range));
console.log('Median milliseconds for 20 years', { list, count });
assert.ok(count < list / 2, 'Counting should take less than half the time of enumerating dates');
