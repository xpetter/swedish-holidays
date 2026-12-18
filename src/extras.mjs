import { createSwedishCalendar } from './swedish-calendar.mjs';

const empty = Object.freeze({});
let nameDays;

async function readJSON(source) {
    // In Node, resolve local paths against the working directory. Browser fetch
    // resolves relative paths against the page, not this library's location.
    const local =
        source instanceof URL ? source.protocol === 'file:' : !/^https?:\/\//i.test(source);
    if (local && typeof process !== 'undefined' && process.versions?.node) {
        const { readFile } = await import(/* webpackIgnore: true */ 'node:fs/promises');
        return JSON.parse(await readFile(source, 'utf8'));
    }
    const response = await fetch(source);
    if (!response.ok) {
        throw new Error('Cannot load calendar plugin (HTTP ' + response.status + ')');
    }
    return response.json();
}

// Only this bundled, immutable index is shared across calendars. Drop failed
// requests so a later call can retry, even after a transient network failure.
function loadNames() {
    nameDays ??= readJSON(new URL('./plugins/namedays.json', import.meta.url))
        .then(({ annual }) => {
            const result = new Map();
            for (const [date, names] of Object.entries(annual)) {
                if (
                    !Array.isArray(names) ||
                    !names.length ||
                    !names.every((n) => typeof n === 'string' && n.trim())
                ) {
                    throw new TypeError('Invalid names for ' + date);
                }
                result.set(monthDay(date), Object.freeze({ namedays: Object.freeze(names) }));
            }
            return result;
        })
        .catch((error) => {
            nameDays = undefined;
            throw error;
        });
    return nameDays;
}

function entries(value) {
    if (
        !value ||
        typeof value !== 'object' ||
        (Object.getPrototypeOf(value) !== Object.prototype && Object.getPrototypeOf(value) !== null)
    ) {
        throw new TypeError('Expected a calendar plugin object.');
    }
    return Object.entries(value);
}

function checkYear(year) {
    if (!Number.isInteger(year) || year < 1583 || year > 9999) {
        throw new TypeError('Expected a year between 1583 and 9999.');
    }
    return year;
}

function parseYear(key) {
    return checkYear(/^\d{4}$/.test(key) ? Number(key) : NaN);
}

const lengths = [0, 31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
function monthDay(date, year = 2000) {
    const month = Number(date.slice(0, 2)),
        day = Number(date.slice(3));
    if (
        !/^\d\d-\d\d$/.test(date) ||
        month < 1 ||
        month > 12 ||
        day < 1 ||
        day > lengths[month] ||
        (month === 2 && day === 29 && (year % 4 !== 0 || (year % 100 === 0 && year % 400 !== 0)))
    ) {
        throw new TypeError('Invalid plugin date: ' + date);
    }
    return month * 100 + day;
}

function snapshot(value, parents) {
    if (
        value === null ||
        typeof value === 'string' ||
        typeof value === 'boolean' ||
        Number.isFinite(value)
    ) {
        return value;
    }
    parents ??= new Set();
    if (parents.has(value)) {
        throw new TypeError('Circular plugin value.');
    }
    parents.add(value);
    const copy = Array.isArray(value)
        ? value.map((child) => snapshot(child, parents))
        : Object.fromEntries(entries(value).map(([k, v]) => [k, snapshot(v, parents)]));
    parents.delete(value);
    return Object.freeze(copy);
}

function put(table, key, id, value) {
    if (!table.has(key)) {
        table.set(key, {});
    }
    table.get(key)[id] = snapshot(value);
}

function merge(base, patch) {
    const result = { ...base };
    for (const [key, value] of Object.entries(patch)) {
        if (value === null) {
            delete result[key];
        } else {
            result[key] = value;
        }
    }
    return Object.freeze(result);
}

function indexPlugins(names, plugins) {
    const annual = new Map(),
        since = new Map(),
        dates = new Map(),
        years = new Map();
    for (const [id, plugin] of plugins) {
        let hasData = false;
        for (const [field, data] of entries(plugin)) {
            if (field === '$schema' && typeof data === 'string') {
                continue;
            }
            if (!['annual', 'since', 'dates', 'years'].includes(field)) {
                throw new TypeError('Unknown plugin field: ' + field);
            }
            hasData = true;
            for (const [key, value] of entries(data)) {
                if (field === 'annual') {
                    put(annual, monthDay(key), id, value);
                } else if (field === 'years') {
                    put(years, parseYear(key), id, value);
                } else if (field === 'dates') {
                    if (key[4] !== '-') {
                        throw new TypeError('Expected YYYY-MM-DD.');
                    }
                    const year = parseYear(key.slice(0, 4));
                    put(dates, year * 10000 + monthDay(key.slice(5), year), id, value);
                } else {
                    const year = parseYear(key);
                    for (const [md, change] of entries(value)) {
                        const day = monthDay(md);
                        if (!since.has(day)) {
                            since.set(day, new Map());
                        }
                        put(since.get(day), year, id, change);
                    }
                }
            }
        }
        if (!hasData) {
            throw new TypeError('Missing data for plugin ' + id);
        }
    }

    // Merge once per affected date. Unchanged dates reuse the shared name index.
    for (const [key, patch] of annual) {
        annual.set(key, merge(names?.get(key), patch));
    }
    for (const [year, patch] of years) {
        years.set(year, merge(empty, patch));
    }
    const base = (key) => annual.get(key) ?? names?.get(key) ?? empty;
    for (const [key, changes] of since) {
        let current = base(key);
        const versions = [];
        for (const [start, patch] of [...changes].sort(([a], [b]) => a - b)) {
            current = merge(current, patch);
            versions.push({ start, current });
        }
        since.set(key, versions);
    }

    function recurring(year, key) {
        const versions = since.get(key);
        if (versions) {
            // Find the latest effective change without walking the intervening years.
            let lo = 0,
                hi = versions.length;
            while (lo < hi) {
                const mid = (lo + hi) >>> 1;
                if (versions[mid].start <= year) {
                    lo = mid + 1;
                } else {
                    hi = mid;
                }
            }
            if (lo) {
                return versions[lo - 1].current;
            }
        }
        return base(key);
    }
    for (const [date, patch] of dates) {
        dates.set(date, merge(recurring(Math.floor(date / 10000), date % 10000), patch));
    }

    return {
        years,
        lookup:
            dates.size || since.size
                ? (year, key) => dates.get(year * 10000 + key) ?? recurring(year, key)
                : (_, key) => base(key)
    };
}

async function prepare(plugins) {
    const custom = new Map();
    let includeNames = false,
        includeFlags = false;
    for (const spec of Array.isArray(plugins) ? plugins : [plugins]) {
        if (spec === 'namedays') {
            includeNames = true;
            continue;
        }
        if (spec === 'flagdays') {
            includeFlags = true;
            continue;
        }
        if (typeof spec === 'string') {
            throw new TypeError('Unknown calendar plugin: ' + spec);
        }
        const items = entries(spec);
        if (!items.length) {
            throw new TypeError('Expected a plugin name.');
        }
        for (const [id, source] of items) {
            if (
                !/^[a-zA-Z][a-zA-Z0-9_-]*$/.test(id) ||
                id in Object.prototype ||
                id === 'prototype' ||
                id === 'namedays' ||
                id === 'flagdays' ||
                custom.has(id)
            ) {
                throw new TypeError('Invalid or duplicate plugin name: ' + id);
            }
            custom.set(id, source);
        }
    }
    const [names, flags, data] = await Promise.all([
        includeNames ? loadNames() : null,
        includeFlags ? import('./plugins/flagdays.mjs') : null,
        Promise.all(
            Array.from(custom, async ([id, source]) => [
                id,
                typeof source === 'string' || source instanceof URL
                    ? await readJSON(source)
                    : source
            ])
        )
    ]);
    const index = custom.size
        ? indexPlugins(names, data)
        : { lookup: (_, key) => names?.get(key) ?? empty };
    return { ...index, flags: flags?.default };
}

/** Load selected JSON data once, then use the normal synchronous calendar API. */
export async function loadSwedishCalendar(options = {}) {
    if (!options || typeof options !== 'object' || Array.isArray(options)) {
        throw new TypeError('Expected calendar options.');
    }
    const settings = { ...options };
    const { plugins = [] } = settings;
    delete settings.plugins;
    if (!Object.hasOwn(settings, 'locale') && 'locale' in options) {
        settings.locale = options.locale;
    }
    const calendar = createSwedishCalendar(settings);
    const { lookup, years, flags } = await prepare(plugins);
    const result = {
        ...calendar,
        getYearExtras(year) {
            checkYear(year);
            return years?.get(year) ?? empty;
        }
    };
    // These five methods return fresh records with a normalized local date.
    function enrich(day) {
        const key = day.month * 100 + day.day;
        const extra = lookup(day.year, key);
        day.extra = flags ? flags(day, key, extra, empty) : extra;
        return day;
    }
    for (const name of ['getSwedishDayInfo', 'getSwedishDayInfoByIsoWeek']) {
        result[name] = (...args) => enrich(calendar[name](...args));
    }
    for (const name of ['getSwedishMonth', 'getSwedishWeek', 'getSwedishCalendar']) {
        result[name] = (...args) => {
            const days = calendar[name](...args);
            for (const day of days) {
                enrich(day);
            }
            return days;
        };
    }
    return Object.freeze(result);
}
