import { createSwedishCalendar } from './swedish-calendar.mjs';

const empty = Object.freeze({});

async function readJSON(source) {
    // Defer Node resolution so browser bundlers can build the local-file branch.
    if (
        typeof process !== 'undefined' &&
        process.versions?.node &&
        !/^(?:https?:\/\/|data:|blob:)/i.test(source)
    ) {
        const fs = 'node:fs/promises';
        const { readFile } = await import(/* webpackIgnore: true */ fs);
        const path = /^file:/i.test(source) ? new URL(source) : source;
        return JSON.parse((await readFile(path, 'utf8')).replace(/^\uFEFF/, ''));
    }
    const response = await fetch(source);
    if (!response.ok) {
        throw new Error('Cannot load calendar plugin (HTTP ' + response.status + ')');
    }
    return response.json();
}

// Only built-ins are shared across calendars. Drop failed promises for retries.
function lazy(load) {
    let pending;
    return () =>
        (pending ??= load()
            .then((mod) => mod.default)
            .catch((error) => {
                pending = undefined;
                throw error;
            }));
}

const loadNames = lazy(() => import('./plugins/namedays.mjs'));
const loadFlags = lazy(() => import('./plugins/flagdays.mjs'));

function entries(value) {
    // An ordinary object from another realm has its own Object.prototype.
    const proto = value && typeof value === 'object' ? Object.getPrototypeOf(value) : undefined;
    if (proto !== null && (!proto || Object.getPrototypeOf(proto) !== null)) {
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
        ? Array.from(value, (child) => snapshot(child, parents))
        : Object.fromEntries(entries(value).map(([k, v]) => [k, snapshot(v, parents)]));
    parents.delete(value);
    return Object.freeze(copy);
}

function put(table, key, ids, value) {
    if (!table.has(key)) {
        table.set(key, {});
    }
    const copy = snapshot(value);
    const row = table.get(key);
    for (const id of ids) {
        row[id] = copy;
    }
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

function createTables() {
    const annual = new Map(),
        since = new Map(),
        dates = new Map(),
        years = new Map();
    function add(ids, plugin) {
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
                    put(annual, monthDay(key), ids, value);
                } else if (field === 'years') {
                    put(years, parseYear(key), ids, value);
                } else if (field === 'dates') {
                    if (key[4] !== '-') {
                        throw new TypeError('Expected YYYY-MM-DD.');
                    }
                    const year = parseYear(key.slice(0, 4));
                    put(dates, year * 10000 + monthDay(key.slice(5), year), ids, value);
                } else {
                    const year = parseYear(key);
                    for (const [md, change] of entries(value)) {
                        const day = monthDay(md);
                        if (!since.has(day)) {
                            since.set(day, new Map());
                        }
                        put(since.get(day), year, ids, change);
                    }
                }
            }
        }
        if (!hasData) {
            throw new TypeError('Missing data for plugin ' + ids);
        }
    }

    function finish(names) {
        // Merge once per affected date. Unchanged dates reuse the shared name index.
        for (const [key, patch] of annual) {
            annual.set(key, merge(names?.[key], patch));
        }
        for (const [year, patch] of years) {
            years.set(year, merge(empty, patch));
        }
        const base = (key) => annual.get(key) ?? names?.[key] ?? empty;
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

    const ids = new Set();
    const files = new Map();
    function collect(spec) {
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
                ids.has(id)
            ) {
                throw new TypeError('Invalid or duplicate plugin name: ' + id);
            }
            ids.add(id);
            if (typeof source === 'string' || source instanceof URL) {
                const url = String(source);
                if (!files.has(url)) {
                    files.set(url, []);
                }
                files.get(url).push(id);
            } else {
                // Capture inline data before the caller can change it.
                add([id], source);
            }
        }
    }

    async function readFiles() {
        // Index each file once in configuration order, regardless of completion order.
        const data = await Promise.all(Array.from(files.keys(), readJSON));
        let i = 0;
        for (const group of files.values()) {
            add(group, data[i++]);
        }
    }

    return { collect, readFiles, finish };
}

async function prepare(plugins = []) {
    let tables, includeNames, includeFlags;
    for (const spec of Array.isArray(plugins) ? plugins : [plugins]) {
        if (spec === 'namedays') {
            includeNames = true;
        } else if (spec === 'flagdays') {
            includeFlags = true;
        } else if (typeof spec === 'string') {
            throw new TypeError('Unknown calendar plugin: ' + spec);
        } else {
            tables ??= createTables();
            tables.collect(spec);
        }
    }
    const [names, flags] = await Promise.all([
        includeNames && loadNames(),
        includeFlags && loadFlags(),
        tables?.readFiles()
    ]);
    const index = tables ? tables.finish(names) : { lookup: (_, key) => names?.[key] ?? empty };
    return { ...index, flags };
}

/** Load selected plugins once, then use the normal synchronous calendar API. */
export async function loadSwedishCalendar(options = {}) {
    const calendar = createSwedishCalendar(options, 'plugins');
    const { lookup, years, flags } = await prepare(
        Object.hasOwn(options, 'plugins') ? options.plugins : undefined
    );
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
